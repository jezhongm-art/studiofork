import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isTrackAudible } from '../src/domain/audible.ts'
import { forkProject } from '../src/domain/fork.ts'
import { initialProjectsState, projectReducer } from '../src/domain/projectReducer.ts'
import {
  createBlankProject,
  createSeedProjects,
  SEED_DEMO_IDS,
} from '../src/domain/seedProjects.ts'
import {
  assertValidTick,
  rebaseAnchor,
  ticksToBarBeatTick,
  wrapLoopTick,
} from '../src/domain/timebase.ts'
import {
  CORRUPT_BACKUP_KEY,
  createLocalProjectStore,
  STORE_KEY,
} from '../src/storage/projectStore.ts'
import {
  PPQ,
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
