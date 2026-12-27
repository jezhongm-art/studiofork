import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isTrackAudible } from '../src/domain/audible.ts'
import { formatVolumeDb, peakToMeterRatio } from '../src/domain/automation.ts'
import { forkProject } from '../src/domain/fork.ts'
import { initialProjectsState, projectReducer } from '../src/domain/projectReducer.ts'
import {
  createBlankProject,
  createSeedProjects,
  DEFAULT_SEED_MIDI_NOTES,
  SEED_DEMO_IDS,
} from '../src/domain/seedProjects.ts'
import {
  assertValidTick,
  getEffectiveClipDurationTicks,
  rebaseAnchor,
  rebaseAudioAnchor,
  ticksToBarBeatTick,
  wrapLoopTick,
} from '../src/domain/timebase.ts'
import {
  CORRUPT_BACKUP_KEY,
  createLocalProjectStore,
  STORE_KEY,
} from '../src/storage/projectStore.ts'
import {
  MIN_CLIP_TICKS,
  PPQ,
  STORAGE_SCHEMA_VERSION,
  type Clip,
  type LoopRange,
  type StorageLike,
  type Track,
} from '../src/types/studio.ts'

function createMemoryStorage(
  initial: Record<string, string> = {},
  hooks?: {
    onSetItem?: (key: string, value: string) => void
  },
): StorageLike & { readonly map: Map<string, string> } {
  const map = new Map<string, string>(Object.entries(initial))
  return {
    map,
    getItem(key: string) {
      return map.has(key) ? (map.get(key) ?? null) : null
    },
    setItem(key: string, value: string) {
      hooks?.onSetItem?.(key, value)
      map.set(key, value)
    },
    removeItem(key: string) {
      map.delete(key)
    },
  }
}

describe('timebase', () => {
  it('formats 4/4 ticksToBarBeatTick with 16th-note subdivisions', () => {
    assert.equal(ticksToBarBeatTick(0), '1.1.1')
    assert.equal(ticksToBarBeatTick(120), '1.1.2')
    assert.equal(ticksToBarBeatTick(360), '1.1.4')
    assert.equal(ticksToBarBeatTick(480), '1.2.1')
    assert.equal(ticksToBarBeatTick(1920), '2.1.1')
  })

  it('rebases anchor across BPM change without position warp', () => {
    // At 120 BPM (2 beats/sec = 960 ticks/sec), after 1000ms playhead is at 960 ticks
    const rebased = rebaseAnchor(0, 1000, 2000, 120)
    assert.equal(rebased.anchorTick, 2 * PPQ)
    assert.equal(rebased.anchorPerfMs, 2000)

    // Switch to 180 BPM (3 beats/sec = 1440 ticks/sec) at t=2000ms:
    // At t=2000ms position remains 960 (no jump), and 1000ms later reaches 960 + 1440 = 2400
    const atSwitch = rebaseAnchor(rebased.anchorTick, rebased.anchorPerfMs, 2000, 180)
    assert.equal(atSwitch.anchorTick, 2 * PPQ)

    const afterNextSec = rebaseAnchor(rebased.anchorTick, rebased.anchorPerfMs, 3000, 180)
    assert.equal(afterNextSec.anchorTick, 5 * PPQ)
  })

  it('wraps loop ticks only when enabled and tick >= endTick', () => {
    const disabledLoop: LoopRange = { enabled: false, startTick: 0, endTick: 1920 }
    assert.equal(wrapLoopTick(2400, disabledLoop), 2400)

    const invalidLoop: LoopRange = { enabled: true, startTick: 1920, endTick: 1920 }
    assert.equal(wrapLoopTick(2400, invalidLoop), 2400)

    const reversedLoop: LoopRange = { enabled: true, startTick: 3840, endTick: 1920 }
    assert.equal(wrapLoopTick(4000, reversedLoop), 4000)

    const activeLoop: LoopRange = { enabled: true, startTick: 1920, endTick: 3840 }
    // Pre-loop tick (< startTick) must pass through untouched
    assert.equal(wrapLoopTick(480, activeLoop), 480)
    // Within loop
    assert.equal(wrapLoopTick(2400, activeLoop), 2400)
    // At and beyond endTick wraps by modulo
    assert.equal(wrapLoopTick(3840, activeLoop), 1920)
    assert.equal(wrapLoopTick(3840 + 480, activeLoop), 1920 + 480)
    assert.equal(wrapLoopTick(3840 + 1920 + 120, activeLoop), 1920 + 120)
  })

  it('validates non-negative integer ticks via assertValidTick', () => {
    assert.equal(assertValidTick(0), 0)
    assert.equal(assertValidTick(1920), 1920)
    assert.throws(() => assertValidTick(-1), RangeError)
    assert.throws(() => assertValidTick(12.5), RangeError)
    assert.throws(() => assertValidTick(Number.NaN), RangeError)
  })

  it('computes effective clip duration ticks for recorded vs tempo-synced clips', () => {
    const recordedClip: Clip = {
      id: 'rec-1',
      kind: 'audio',
      name: 'Take 1',
      startTick: 0,
      durationTicks: 1920,
      assetId: 'asset:rec:1',
      durationSec: 2.0,
      recordedBpm: 120,
    }
    // 2s at 120 BPM = 4 beats = 1920 ticks; at 60 BPM = 2 beats = 960 ticks; at 180 BPM = 6 beats = 2880 ticks
    assert.equal(getEffectiveClipDurationTicks(recordedClip, 120), 4 * PPQ)
    assert.equal(getEffectiveClipDurationTicks(recordedClip, 60), 2 * PPQ)
    assert.equal(getEffectiveClipDurationTicks(recordedClip, 180), 6 * PPQ)

    const tinyRecorded: Clip = { ...recordedClip, durationSec: 0.01 }
    assert.equal(getEffectiveClipDurationTicks(tinyRecorded, 120), MIN_CLIP_TICKS)

    const demoLoopClip: Clip = {
      id: 'loop-1',
      kind: 'audio',
      name: 'Loop',
      startTick: 0,
      durationTicks: 8 * PPQ,
      assetId: 'asset:loop:bass-sub-v1',
      durationSec: 4.0,
      sourceBpm: 120,
    }
    // sourceBpm present -> keeps fixed musical durationTicks regardless of BPM
    assert.equal(getEffectiveClipDurationTicks(demoLoopClip, 90), 8 * PPQ)
    assert.equal(getEffectiveClipDurationTicks(demoLoopClip, 160), 8 * PPQ)

    const midiClip: Clip = {
      id: 'midi-1',
      kind: 'midi',
      name: 'Bass',
      startTick: 0,
      durationTicks: 4 * PPQ,
      assetId: null,
    }
    assert.equal(getEffectiveClipDurationTicks(midiClip, 160), 4 * PPQ)
  })

  it('rebases audio clock anchor across BPM change without position warp', () => {
    const rebased = rebaseAudioAnchor(0, 1.0, 2.0, 120)
    assert.equal(rebased.anchorTick, 2 * PPQ)
    assert.equal(rebased.anchorAudioSec, 2.0)

    const atSwitch = rebaseAudioAnchor(rebased.anchorTick, rebased.anchorAudioSec, 2.0, 180)
    assert.equal(atSwitch.anchorTick, 2 * PPQ)

    const afterNextSec = rebaseAudioAnchor(rebased.anchorTick, rebased.anchorAudioSec, 3.0, 180)
    assert.equal(afterNextSec.anchorTick, 5 * PPQ)
  })
})

describe('fork', () => {
  it('re-issues all Project/Track/Clip IDs, keeps assetId, sets lineage, and preserves source', () => {
    const seeds = createSeedProjects(1_700_000_000_000)
    const source = seeds[SEED_DEMO_IDS[0]]
    const sourceSnapshot = JSON.stringify(source)

    const now = 1_700_000_500_000
    const forked = forkProject(source, now)

    assert.notEqual(forked.id, source.id)
    assert.equal(forked.title, `${source.title} (Fork)`)
    assert.equal(forked.isSeedDemo, false)
    assert.equal(forked.forkedFromId, source.id)
    assert.equal(forked.forkedFromTitle, source.title)
    assert.equal(forked.forkedAt, now)
    assert.equal(forked.tracks.length, source.tracks.length)

    for (let t = 0; t < source.tracks.length; t++) {
      const srcTrack = source.tracks[t]
      const dstTrack = forked.tracks[t]
      assert.notEqual(dstTrack.id, srcTrack.id)
      assert.equal(dstTrack.clips.length, srcTrack.clips.length)

      for (let c = 0; c < srcTrack.clips.length; c++) {
        const srcClip = srcTrack.clips[c]
        const dstClip = dstTrack.clips[c]
        assert.notEqual(dstClip.id, srcClip.id)
        assert.equal(dstClip.assetId, srcClip.assetId)
      }
    }

    // Mutating forked pattern copy must not touch source
    const forkedPatternClip = forked.tracks[0].clips[0]
    const sourcePatternClip = source.tracks[0].clips[0]
    assert.ok(forkedPatternClip.pattern && sourcePatternClip.pattern)
    assert.notEqual(forkedPatternClip.pattern, sourcePatternClip.pattern)
    assert.equal(JSON.stringify(source), sourceSnapshot)
  })

  it('deep-copies MIDI notes and preserves durationSec, recordedBpm, and sourceBpm', () => {
    const seeds = createSeedProjects(1_700_000_000_000)
    const base = seeds[SEED_DEMO_IDS[0]]
    const source = {
      ...base,
      tracks: base.tracks.map((track, idx) =>
        idx === 2
          ? {
              ...track,
              clips: [
                ...track.clips,
                {
                  id: 'rec-clip-1',
                  kind: 'audio' as const,
                  name: 'Vocal Take',
                  startTick: 0,
                  durationTicks: 1920,
                  assetId: 'asset:rec:shared-1',
                  durationSec: 2.5,
                  recordedBpm: 118,
                },
              ],
            }
          : track,
      ),
    }

    const forked = forkProject(source, 1_700_000_123_000)
    const srcMidi = source.tracks[1].clips[0]
    const dstMidi = forked.tracks[1].clips[0]
    assert.ok(srcMidi.notes && dstMidi.notes)
    assert.notEqual(dstMidi.notes, srcMidi.notes)
    assert.notEqual(dstMidi.notes[0], srcMidi.notes[0])
    assert.equal(dstMidi.notes.length, srcMidi.notes.length)
    // M2 Phase 2: fork re-issues MidiNote IDs while preserving musical note fields
    for (let i = 0; i < srcMidi.notes.length; i++) {
      assert.ok(dstMidi.notes[i].id && dstMidi.notes[i].id!.length > 0)
      assert.notEqual(dstMidi.notes[i].id, srcMidi.notes[i].id)
      assert.equal(dstMidi.notes[i].startTick, srcMidi.notes[i].startTick)
      assert.equal(dstMidi.notes[i].durationTicks, srcMidi.notes[i].durationTicks)
      assert.equal(dstMidi.notes[i].pitch, srcMidi.notes[i].pitch)
      assert.equal(dstMidi.notes[i].velocity, srcMidi.notes[i].velocity)
    }

    const dstDemoAudio = forked.tracks[2].clips[0]
    assert.equal(dstDemoAudio.sourceBpm, 118)
    assert.equal(dstDemoAudio.assetId, 'asset:demo:mg-vocal-02')

    const dstRecAudio = forked.tracks[2].clips[2]
    assert.equal(dstRecAudio.assetId, 'asset:rec:shared-1')
    assert.equal(dstRecAudio.durationSec, 2.5)
    assert.equal(dstRecAudio.recordedBpm, 118)
  })

  it('deep-copies track automation and re-issues automation point IDs on forkProject', () => {
    const now = 1_700_000_000_000
    const base = createSeedProjects(now)[SEED_DEMO_IDS[0]]
    const source = {
      ...base,
      tracks: base.tracks.map((track, idx) =>
        idx === 1
          ? {
              ...track,
              automation: {
                volume: {
                  enabled: true,
                  points: [
                    { id: 'pt-v1', tick: 0, value: 0.4 },
                    { id: 'pt-v2', tick: 1920, value: 1 },
                  ],
                },
                pan: {
                  enabled: true,
                  points: [{ id: 'pt-p1', tick: 480, value: -0.5 }],
                },
              },
            }
          : track,
      ),
    }

    const forked = forkProject(source, now + 900)
    const srcAuto = source.tracks[1].automation
    const dstAuto = forked.tracks[1].automation
    assert.ok(srcAuto?.volume && dstAuto?.volume)
    assert.ok(srcAuto?.pan && dstAuto?.pan)
    assert.notEqual(dstAuto, srcAuto)
    assert.notEqual(dstAuto.volume, srcAuto.volume)
    assert.notEqual(dstAuto.volume.points[0].id, srcAuto.volume.points[0].id)
    assert.equal(dstAuto.volume.points[0].tick, 0)
    assert.equal(dstAuto.volume.points[0].value, 0.4)
    assert.notEqual(dstAuto.pan.points[0].id, srcAuto.pan.points[0].id)
    assert.equal(dstAuto.pan.points[0].value, -0.5)
  })
})

describe('storage & demo reset', () => {
  it('backs up corrupt JSON and recovers with seed demos', async () => {
    const corruptRaw = '{not valid json'
    const mem = createMemoryStorage({ [STORE_KEY]: corruptRaw })
    const store = createLocalProjectStore(mem)

    const result = await store.load()
    assert.equal(result.status, 'recovered-corrupt')
    assert.equal(mem.map.get(CORRUPT_BACKUP_KEY), corruptRaw)
    assert.ok(result.projects[SEED_DEMO_IDS[0]])
  })

  it('latches read-only mode on future schemaVersion without overwriting existing data', async () => {
    const futurePayload = JSON.stringify({
      schemaVersion: 99,
      updatedAt: 1_700_000_000_000,
      projects: {},
    })
    const mem = createMemoryStorage({ [STORE_KEY]: futurePayload })
    const store = createLocalProjectStore(mem)

    const loaded = await store.load()
    assert.equal(loaded.status, 'future-schema-readonly')
    assert.equal(mem.map.get(STORE_KEY), futurePayload)

    const saved = await store.save(createSeedProjects(1_700_000_000_000))
    assert.deepEqual(saved, { ok: false, errorCode: 'readonly' })
    assert.equal(mem.map.get(STORE_KEY), futurePayload)
  })

  it('peek() is side-effect-free on empty, corrupt, and future-schema storage', async () => {
    let setItemCalls = 0
    const onSetItem = () => {
      setItemCalls += 1
    }

    // Empty storage: no seed written
    const emptyMem = createMemoryStorage({}, { onSetItem })
    const emptyStore = createLocalProjectStore(emptyMem)
    assert.equal((await emptyStore.peek?.())?.status, 'seeded')
    assert.equal(setItemCalls, 0)
    assert.equal(emptyMem.map.has(STORE_KEY), false)

    // Corrupt JSON: no backup/overwrite written
    const corruptRaw = '{broken'
    const corruptMem = createMemoryStorage({ [STORE_KEY]: corruptRaw }, { onSetItem })
    const corruptStore = createLocalProjectStore(corruptMem)
    assert.equal((await corruptStore.peek?.())?.status, 'recovered-corrupt')
    assert.equal(setItemCalls, 0)
    assert.equal(corruptMem.map.get(STORE_KEY), corruptRaw)
    assert.equal(corruptMem.map.has(CORRUPT_BACKUP_KEY), false)

    // Future schema: no write and does NOT latch readOnlyLatch on the store instance
    const futureRaw = JSON.stringify({ schemaVersion: 99, updatedAt: 0, projects: {} })
    const futureMem = createMemoryStorage({ [STORE_KEY]: futureRaw }, { onSetItem })
    const futureStore = createLocalProjectStore(futureMem)
    assert.equal((await futureStore.peek?.())?.status, 'future-schema-readonly')
    assert.equal(setItemCalls, 0)
    const saveAfterPeek = await futureStore.save(createSeedProjects(1_700_000_000_000))
    assert.deepEqual(saveAfterPeek, { ok: true })
  })

  it('reports quota and security errors cleanly from save()', async () => {
    const quotaStorage = createMemoryStorage({}, {
      onSetItem() {
        const err = new Error('Quota exceeded')
        err.name = 'QuotaExceededError'
        throw err
      },
    })
    const quotaStore = createLocalProjectStore(quotaStorage)
    const quotaResult = await quotaStore.save(createSeedProjects(1_700_000_000_000))
    assert.deepEqual(quotaResult, { ok: false, errorCode: 'quota' })

    const securityStorage = createMemoryStorage({}, {
      onSetItem() {
        const err = new Error('Storage denied')
        err.name = 'SecurityError'
        throw err
      },
    })
    const securityStore = createLocalProjectStore(securityStorage)
    const securityResult = await securityStore.save(createSeedProjects(1_700_000_000_000))
    assert.deepEqual(securityResult, { ok: false, errorCode: 'security' })
  })

  it('preserves user-created and forked projects on RESET_SEED_DEMOS', () => {
    const now = 1_700_000_000_000
    const seeds = createSeedProjects(now)
    const userProject = createBlankProject('user-proj-1', 'user-track-1', now)
    const forkedProject = forkProject(seeds[SEED_DEMO_IDS[0]], now + 1000)

    let state = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: {
        ...seeds,
        [userProject.id]: userProject,
        [forkedProject.id]: forkedProject,
      },
      loadStatus: 'ok',
    })

    // Edit one seed demo BPM
    state = projectReducer(state, {
      type: 'SET_BPM',
      projectId: SEED_DEMO_IDS[0],
      bpm: 180,
      now: now + 2000,
    })
    assert.equal(state.projects[SEED_DEMO_IDS[0]].bpm, 180)

    // Reset seed demos only
    const freshSeeds = createSeedProjects(now + 3000)
    state = projectReducer(state, {
      type: 'RESET_SEED_DEMOS',
      seedProjects: freshSeeds,
    })

    // Demo restored to initial BPM, user & forked projects preserved
    assert.equal(state.projects[SEED_DEMO_IDS[0]].bpm, freshSeeds[SEED_DEMO_IDS[0]].bpm)
    assert.equal(state.projects[userProject.id]?.title, '無題プロジェクト')
    assert.equal(state.projects[forkedProject.id]?.forkedFromId, SEED_DEMO_IDS[0])
  })

  it('backfills M0 seed MIDI notes, sanitizes optional fields, and normalizes legacy armed flags', async () => {
    const seeds = createSeedProjects(1_700_000_000_000)
    const legacySeed = seeds[SEED_DEMO_IDS[0]]
    // Simulate M0 localStorage payload: no MIDI notes, no sourceBpm, multiple armed tracks including non-audio
    const legacyProject = {
      ...legacySeed,
      tracks: [
        { ...legacySeed.tracks[0], armed: true }, // drum (must normalize to false)
        {
          ...legacySeed.tracks[1],
          armed: true, // midi (must normalize to false)
          clips: legacySeed.tracks[1].clips.map((clip) => {
            const { notes: _n, ...rest } = clip
            void _n
            return rest
          }),
        },
        {
          ...legacySeed.tracks[2],
          armed: true, // first audio (kept true)
          clips: legacySeed.tracks[2].clips.map((clip, idx) => {
            if (idx === 0) {
              const { sourceBpm: _s, ...rest } = clip
              void _s
              return { ...rest, durationSec: -3, recordedBpm: 999 }
            }
            return clip
          }),
        },
        {
          id: 'extra-audio-2',
          name: 'Audio 2',
          kind: 'audio',
          color: '#38bdf8',
          volume: 0.8,
          pan: 0,
          muted: false,
          solo: false,
          armed: true, // second audio (must normalize to false)
          fx: { fxEnabled: false, autoPitchEnabled: false },
          clips: [],
        },
      ],
    }

    const payload = JSON.stringify({
      schemaVersion: STORAGE_SCHEMA_VERSION,
      updatedAt: 1_700_000_000_000,
      projects: { [legacyProject.id]: legacyProject },
    })
    const mem = createMemoryStorage({ [STORE_KEY]: payload })
    const store = createLocalProjectStore(mem)
    const loaded = await store.load()
    assert.equal(loaded.status, 'ok')

    const sanitized = loaded.projects[legacyProject.id]
    assert.ok(sanitized)
    // Legacy seed MIDI notes backfilled non-destructively
    assert.deepEqual(
      sanitized.tracks[1].clips[0].notes,
      DEFAULT_SEED_MIDI_NOTES['seed-mg-clip-midi-1'],
    )
    // Invalid optional fields removed; built-in demo sourceBpm backfilled
    assert.equal(sanitized.tracks[2].clips[0].durationSec, undefined)
    assert.equal(sanitized.tracks[2].clips[0].recordedBpm, undefined)
    assert.equal(sanitized.tracks[2].clips[0].sourceBpm, 118)
    // Arm normalization (M2 Phase 2): drum false, first armable (audio|midi) stays true, subsequent false
    assert.equal(sanitized.tracks[0].armed, false)
    assert.equal(sanitized.tracks[1].armed, true)
    assert.equal(sanitized.tracks[2].armed, false)
    assert.equal(sanitized.tracks[3].armed, false)
  })

  it('backfills missing MidiNote.id once and sanitizes corrupt automation per-item without recoverCorrupt', async () => {
    const now = 1_700_000_000_000
    const base = createSeedProjects(now)[SEED_DEMO_IDS[0]]
    const legacyPayload = JSON.stringify({
      schemaVersion: STORAGE_SCHEMA_VERSION,
      updatedAt: now,
      projects: {
        [base.id]: {
          ...base,
          tracks: base.tracks.map((track, idx) =>
            idx === 1
              ? {
                  ...track,
                  clips: [
                    {
                      ...track.clips[0],
                      notes: [
                        { startTick: 0, durationTicks: 240, pitch: 60 },
                        { id: 'keep-me', startTick: 480, durationTicks: 240, pitch: 64 },
                      ],
                    },
                  ],
                  automation: {
                    volume: {
                      enabled: true,
                      points: [
                        { id: 'p2', tick: 960, value: 1.8 },
                        { id: 'p1', tick: 0, value: 0.5 },
                        { id: 'p1-override', tick: 0, value: 0.75 },
                        { id: 'bad', tick: 'nope', value: 0.5 },
                      ],
                    },
                    pan: {
                      enabled: 'yes',
                      points: [{ tick: 480, value: -2 }],
                    },
                  },
                }
              : track,
          ),
        },
      },
    })
    const mem = createMemoryStorage({ [STORE_KEY]: legacyPayload })
    const store = createLocalProjectStore(mem)
    const loaded = await store.load()
    assert.equal(loaded.status, 'ok')
    assert.equal(mem.map.has(CORRUPT_BACKUP_KEY), false)

    const midiTrack = loaded.projects[base.id].tracks[1]
    const notes = midiTrack.clips[0].notes
    assert.ok(notes && notes.length === 2)
    assert.ok(typeof notes[0].id === 'string' && notes[0].id.length > 0)
    assert.equal(notes[1].id, 'keep-me')

    // Re-loading preserves the assigned IDs
    await store.save(loaded.projects)
    const reloaded = await store.load()
    assert.equal(reloaded.projects[base.id].tracks[1].clips[0].notes?.[0].id, notes[0].id)

    // Automation sanitized per-item: sorted, clamped, duplicate tick last-write-wins
    assert.equal(midiTrack.automation?.volume?.enabled, true)
    assert.equal(midiTrack.automation?.volume?.points.length, 2)
    assert.equal(midiTrack.automation?.volume?.points[0].tick, 0)
    assert.equal(midiTrack.automation?.volume?.points[0].value, 0.75)
    assert.equal(midiTrack.automation?.volume?.points[1].tick, 960)
    assert.equal(midiTrack.automation?.volume?.points[1].value, 1)
    assert.equal(midiTrack.automation?.pan?.enabled, false)
    assert.equal(midiTrack.automation?.pan?.points[0].value, -1)
  })
})

describe('audible', () => {
  function makeTrack(id: string, muted: boolean, solo: boolean): Track {
    return {
      id,
      name: id,
      kind: 'audio',
      color: '#38bdf8',
      volume: 0.8,
      pan: 0,
      muted,
      solo,
      armed: false,
      fx: { fxEnabled: false, autoPitchEnabled: false },
      clips: [],
    }
  }

  it('evaluates mute when no track is soloed', () => {
    const t1 = makeTrack('t1', false, false)
    const t2 = makeTrack('t2', true, false)
    const tracks = [t1, t2]

    assert.equal(isTrackAudible(t1, tracks), true)
    assert.equal(isTrackAudible(t2, tracks), false)
  })

  it('applies additive solo priority across multiple soloed tracks', () => {
    const t1 = makeTrack('t1', false, true)
    const t2 = makeTrack('t2', false, true)
    const t3 = makeTrack('t3', false, false)
    const tracks = [t1, t2, t3]

    assert.equal(isTrackAudible(t1, tracks), true)
    assert.equal(isTrackAudible(t2, tracks), true)
    assert.equal(isTrackAudible(t3, tracks), false)
  })

  it('prioritizes solo over mute on the same track', () => {
    const soloAndMuted = makeTrack('t1', true, true)
    const normal = makeTrack('t2', false, false)
    const tracks = [soloAndMuted, normal]

    assert.equal(isTrackAudible(soloAndMuted, tracks), true)
    assert.equal(isTrackAudible(normal, tracks), false)
  })
})

describe('projectReducer (Phase 2: Arm exclusivity & DELETE_CLIP)', () => {
  it('allows TOGGLE_ARM on audio and midi tracks with single exclusivity and rejects drum', () => {
    const now = 1_700_000_000_000
    const seeds = createSeedProjects(now)
    const base = seeds[SEED_DEMO_IDS[0]]
    const extraAudio: Track = {
      id: 'extra-audio-arm-test',
      name: 'Audio Extra',
      kind: 'audio',
      color: '#38bdf8',
      volume: 0.8,
      pan: 0,
      muted: false,
      solo: false,
      armed: false,
      fx: { fxEnabled: false, autoPitchEnabled: false },
      clips: [],
    }
    const projectWithTwoAudio = {
      ...base,
      tracks: [
        ...base.tracks.map((track) => ({ ...track, armed: false })),
        extraAudio,
      ],
    }

    let state = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: { [projectWithTwoAudio.id]: projectWithTwoAudio },
      loadStatus: 'ok',
    })

    const drumTrack = projectWithTwoAudio.tracks[0]
    const midiTrack = projectWithTwoAudio.tracks[1]
    const firstAudioTrack = projectWithTwoAudio.tracks[2]
    assert.equal(drumTrack.kind, 'drum')
    assert.equal(midiTrack.kind, 'midi')
    assert.equal(firstAudioTrack.kind, 'audio')

    // Drum track must ignore TOGGLE_ARM
    state = projectReducer(state, {
      type: 'TOGGLE_ARM',
      projectId: projectWithTwoAudio.id,
      trackId: drumTrack.id,
      now: now + 10,
    })
    assert.equal(state.projects[projectWithTwoAudio.id].tracks[0].armed, false)

    // MIDI track can be armed
    state = projectReducer(state, {
      type: 'TOGGLE_ARM',
      projectId: projectWithTwoAudio.id,
      trackId: midiTrack.id,
      now: now + 20,
    })
    assert.equal(state.projects[projectWithTwoAudio.id].tracks[1].armed, true)

    // Arm first audio track -> MIDI automatically disarms
    state = projectReducer(state, {
      type: 'TOGGLE_ARM',
      projectId: projectWithTwoAudio.id,
      trackId: firstAudioTrack.id,
      now: now + 30,
    })
    assert.equal(state.projects[projectWithTwoAudio.id].tracks[1].armed, false)
    assert.equal(state.projects[projectWithTwoAudio.id].tracks[2].armed, true)
    assert.equal(state.projects[projectWithTwoAudio.id].tracks[3].armed, false)

    // Arm second audio track -> first automatically disarms
    state = projectReducer(state, {
      type: 'TOGGLE_ARM',
      projectId: projectWithTwoAudio.id,
      trackId: extraAudio.id,
      now: now + 40,
    })
    assert.equal(state.projects[projectWithTwoAudio.id].tracks[2].armed, false)
    assert.equal(state.projects[projectWithTwoAudio.id].tracks[3].armed, true)

    // Toggle armed track again -> turns off
    state = projectReducer(state, {
      type: 'TOGGLE_ARM',
      projectId: projectWithTwoAudio.id,
      trackId: extraAudio.id,
      now: now + 50,
    })
    assert.equal(state.projects[projectWithTwoAudio.id].tracks[3].armed, false)
  })

  it('deletes only the targeted clip via DELETE_CLIP and ignores missing clip IDs', () => {
    const now = 1_700_000_000_000
    const seeds = createSeedProjects(now)
    const base = seeds[SEED_DEMO_IDS[0]]
    const audioTrack = base.tracks[2]
    assert.ok(audioTrack.clips.length >= 2)
    const [targetClip, keptClip] = audioTrack.clips

    const initial = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: { [base.id]: base },
      loadStatus: 'ok',
    })

    const unchanged = projectReducer(initial, {
      type: 'DELETE_CLIP',
      projectId: base.id,
      trackId: audioTrack.id,
      clipId: 'non-existent-clip',
      now: now + 10,
    })
    assert.equal(unchanged, initial)

    const deleted = projectReducer(initial, {
      type: 'DELETE_CLIP',
      projectId: base.id,
      trackId: audioTrack.id,
      clipId: targetClip.id,
      now: now + 20,
    })
    const updatedAudioClips = deleted.projects[base.id].tracks[2].clips
    assert.equal(updatedAudioClips.length, audioTrack.clips.length - 1)
    assert.equal(updatedAudioClips.some((c) => c.id === targetClip.id), false)
    assert.equal(updatedAudioClips.some((c) => c.id === keptClip.id), true)
    // Other tracks untouched
    assert.equal(deleted.projects[base.id].tracks[0].clips.length, base.tracks[0].clips.length)
  })
})

describe('M2 Phase 1: FX reducer, fork deep copy, and backward-compatible sanitize', () => {
  it('updates and clamps track FX parameters via UPDATE_TRACK_FX', () => {
    const now = 1_700_000_000_000
    const base = createSeedProjects(now)[SEED_DEMO_IDS[0]]
    const trackId = base.tracks[2].id
    let state = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: { [base.id]: base },
      loadStatus: 'ok',
    })
    state = projectReducer(state, {
      type: 'UPDATE_TRACK_FX',
      projectId: base.id,
      trackId,
      patch: {
        fxEnabled: true,
        eq: { enabled: true, lowDb: 36, midDb: -3 },
        compressor: { enabled: true, thresholdDb: -24, ratio: 0.5 },
        amp: { enabled: true, drive: 400, tone: 150 },
        autoPitch: { key: 9, scale: 'minor', amount: 95 },
      },
      now: now + 100,
    })
    const fx = state.projects[base.id].tracks[2].fx
    assert.deepEqual(fx.eq, { enabled: true, lowDb: 36, midDb: -3, highDb: 0 })
    assert.deepEqual(fx.compressor, { enabled: true, thresholdDb: -24, ratio: 1 })
    assert.deepEqual(fx.amp, { enabled: true, drive: 400, tone: 100 })
    assert.deepEqual(fx.autoPitch, { key: 9, scale: 'minor', amount: 95 })
  })

  it('deep-copies FX details on forkProject without sharing references', () => {
    const now = 1_700_000_000_000
    const base = createSeedProjects(now)[SEED_DEMO_IDS[0]]
    const source = {
      ...base,
      tracks: base.tracks.map((track, idx) =>
        idx === 2
          ? {
              ...track,
              fx: {
                fxEnabled: true,
                autoPitchEnabled: true,
                eq: { enabled: true, lowDb: 3, midDb: -1, highDb: 2 },
                compressor: { enabled: true, thresholdDb: -20, ratio: 4 },
                amp: { enabled: true, drive: 40, tone: 55 },
                autoPitch: { key: 0, scale: 'minor' as const, amount: 80 },
              },
            }
          : track,
      ),
    }
    const forked = forkProject(source, now + 500)
    const srcFx = source.tracks[2].fx
    const dstFx = forked.tracks[2].fx
    assert.deepEqual(dstFx, srcFx)
    assert.notEqual(dstFx.eq, srcFx.eq)
    assert.notEqual(dstFx.compressor, srcFx.compressor)
    assert.notEqual(dstFx.amp, srcFx.amp)
    assert.notEqual(dstFx.autoPitch, srcFx.autoPitch)
  })

  it('sanitizes corrupt FX fields per-item without triggering recoverCorrupt', async () => {
    const now = 1_700_000_000_000
    const base = createSeedProjects(now)[SEED_DEMO_IDS[0]]
    const payload = JSON.stringify({
      schemaVersion: STORAGE_SCHEMA_VERSION,
      updatedAt: now,
      projects: {
        [base.id]: {
          ...base,
          tracks: base.tracks.map((track, idx) =>
            idx === 2
              ? {
                  ...track,
                  fx: {
                    fxEnabled: true,
                    autoPitchEnabled: true,
                    eq: { enabled: true, lowDb: 99, midDb: 'bad', highDb: -2 },
                    autoPitch: { key: 13, scale: 'unknown', amount: 120 },
                  },
                }
              : track,
          ),
        },
      },
    })
    const mem = createMemoryStorage({ [STORE_KEY]: payload })
    const store = createLocalProjectStore(mem)
    const loaded = await store.load()
    assert.equal(loaded.status, 'ok')
    assert.equal(mem.map.has(CORRUPT_BACKUP_KEY), false)
    const fx = loaded.projects[base.id].tracks[2].fx
    assert.deepEqual(fx.eq, { enabled: true, lowDb: 99, midDb: 0, highDb: -2 })
    assert.deepEqual(fx.autoPitch, { key: 1, scale: 'chromatic', amount: 100 })
  })
})

describe('projectReducer (DELETE_PROJECT)', () => {
  it('deletes only the target project, preserves others, and is idempotent for missing IDs', () => {
    const now = 1_700_000_000_000
    const p1 = createBlankProject('proj-delete-1', 'track-1', now)
    const p2 = createBlankProject('proj-keep-2', 'track-2', now)
    const initial = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: {
        [p1.id]: p1,
        [p2.id]: p2,
      },
      loadStatus: 'ok',
    })

    const unchanged = projectReducer(initial, {
      type: 'DELETE_PROJECT',
      projectId: 'non-existent-project',
    })
    assert.equal(unchanged, initial)

    const deleted = projectReducer(initial, {
      type: 'DELETE_PROJECT',
      projectId: p1.id,
    })
    assert.equal(p1.id in deleted.projects, false)
    assert.equal(deleted.projects[p2.id], p2)
    assert.equal(Object.keys(deleted.projects).length, 1)

    const deletedAgain = projectReducer(deleted, {
      type: 'DELETE_PROJECT',
      projectId: p1.id,
    })
    assert.equal(deletedAgain, deleted)
  })
})

describe('projectReducer (CLEAR_ALL_SOLO, CLEAR_ALL_MUTE, DUPLICATE_TRACK) & dB helpers', () => {
  it('clears all solos and mutes idempotently and supports undo', () => {
    const now = 1_700_000_000_000
    const base = createSeedProjects(now)[SEED_DEMO_IDS[0]]
    let state = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: { [base.id]: base },
      loadStatus: 'ok',
    })

    // Idempotent when nothing is soloed or muted
    const noSoloChange = projectReducer(state, {
      type: 'CLEAR_ALL_SOLO',
      projectId: base.id,
      now: now + 1,
    })
    assert.equal(noSoloChange, state)

    const noMuteChange = projectReducer(state, {
      type: 'CLEAR_ALL_MUTE',
      projectId: base.id,
      now: now + 2,
    })
    assert.equal(noMuteChange, state)

    // Solo two tracks and mute two tracks
    state = projectReducer(state, {
      type: 'TOGGLE_SOLO',
      projectId: base.id,
      trackId: base.tracks[0].id,
      now: now + 10,
    })
    state = projectReducer(state, {
      type: 'TOGGLE_SOLO',
      projectId: base.id,
      trackId: base.tracks[1].id,
      now: now + 20,
    })
    state = projectReducer(state, {
      type: 'TOGGLE_MUTE',
      projectId: base.id,
      trackId: base.tracks[1].id,
      now: now + 30,
    })
    state = projectReducer(state, {
      type: 'TOGGLE_MUTE',
      projectId: base.id,
      trackId: base.tracks[2].id,
      now: now + 40,
    })

    const clearedSolo = projectReducer(state, {
      type: 'CLEAR_ALL_SOLO',
      projectId: base.id,
      now: now + 50,
    })
    assert.equal(clearedSolo.projects[base.id].tracks.some((t) => t.solo), false)
    assert.equal(clearedSolo.projects[base.id].tracks.filter((t) => t.muted).length, 2)

    const clearedMute = projectReducer(clearedSolo, {
      type: 'CLEAR_ALL_MUTE',
      projectId: base.id,
      now: now + 60,
    })
    assert.equal(clearedMute.projects[base.id].tracks.some((t) => t.muted), false)

    // Undo restores muted tracks
    const undoneMute = projectReducer(clearedMute, {
      type: 'UNDO_PROJECT',
      projectId: base.id,
      now: now + 70,
    })
    assert.equal(undoneMute.projects[base.id].tracks.filter((t) => t.muted).length, 2)
  })

  it('duplicates a track directly below with deep-copied FX/AutoPitch/color and fresh clip IDs sharing assetId', () => {
    const now = 1_700_000_000_000
    const base = createSeedProjects(now)[SEED_DEMO_IDS[0]]
    const sourceTrack = base.tracks[2]
    const customized = {
      ...base,
      tracks: base.tracks.map((track, idx) =>
        idx === 2
          ? {
              ...track,
              color: '#f43f5e',
              volume: 0.65,
              pan: -0.35,
              armed: true,
              monitorEnabled: true,
              fx: {
                fxEnabled: true,
                autoPitchEnabled: true,
                eq: { enabled: true, lowDb: 2.5, midDb: -1.5, highDb: 3 },
                autoPitch: { key: 2, scale: 'minor' as const, amount: 85 },
              },
            }
          : track,
      ),
    }

    let state = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: { [customized.id]: customized },
      loadStatus: 'ok',
    })

    // Missing trackId is a no-op
    const unchanged = projectReducer(state, {
      type: 'DUPLICATE_TRACK',
      projectId: customized.id,
      trackId: 'missing-track-id',
      now: now + 10,
    })
    assert.equal(unchanged, state)

    let seq = 0
    state = projectReducer(state, {
      type: 'DUPLICATE_TRACK',
      projectId: customized.id,
      trackId: sourceTrack.id,
      newTrackId: 'dup-track-1',
      idFactory: () => `dup-id-${++seq}`,
      now: now + 20,
    })

    const nextTracks = state.projects[customized.id].tracks
    assert.equal(nextTracks.length, customized.tracks.length + 1)
    const orig = nextTracks[2]
    const copy = nextTracks[3]
    assert.equal(copy.id, 'dup-track-1')
    assert.equal(copy.name, `${orig.name} (Copy)`)
    assert.equal(copy.color, '#f43f5e')
    assert.equal(copy.volume, 0.65)
    assert.equal(copy.pan, -0.35)
    assert.equal(copy.armed, false)
    assert.equal(copy.monitorEnabled, undefined)
    assert.deepEqual(copy.fx, orig.fx)
    assert.notEqual(copy.fx, orig.fx)
    assert.notEqual(copy.fx.eq, orig.fx.eq)
    assert.notEqual(copy.fx.autoPitch, orig.fx.autoPitch)
    assert.equal(copy.clips.length, orig.clips.length)
    for (let i = 0; i < orig.clips.length; i += 1) {
      assert.notEqual(copy.clips[i].id, orig.clips[i].id)
      assert.equal(copy.clips[i].assetId, orig.clips[i].assetId)
      assert.equal(copy.clips[i].startTick, orig.clips[i].startTick)
    }
  })

  it('formats volume in dB and maps peak amplitudes to meter ratios', () => {
    assert.equal(formatVolumeDb(1), '0.0 dB')
    assert.equal(formatVolumeDb(0.5), '-6.0 dB')
    assert.equal(formatVolumeDb(0), '-∞ dB')
    assert.equal(formatVolumeDb(0.00005), '-∞ dB')
    assert.equal(peakToMeterRatio(0), 0)
    assert.equal(peakToMeterRatio(1), 1)
    assert.equal(peakToMeterRatio(1.4), 1)
    assert.ok(peakToMeterRatio(0.25) > 0.7 && peakToMeterRatio(0.25) < 0.8)
  })
})
