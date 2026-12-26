import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { collectScheduledEvents } from '../src/audio/scheduler.ts'
import { applyClipFadeEnvelope } from '../src/audio/synthPrimitives.ts'
import { cloneClipForPaste, splitClipAtTick } from '../src/domain/clipEdit.ts'
import { forkProject } from '../src/domain/fork.ts'
import { initialProjectsState, projectReducer } from '../src/domain/projectReducer.ts'
import { createSeedProjects, TRACK_COLOR_PALETTE } from '../src/domain/seedProjects.ts'
import {
  AUDIO_CALIBRATION_STORAGE_KEY,
  DEFAULT_METRONOME_VOLUME,
  DEFAULT_OUTPUT_DEVICE_ID,
  loadAudioCalibration,
  saveAudioCalibration,
} from '../src/storage/audioCalibrationStore.ts'
import { sanitizeProject } from '../src/storage/projectStore.ts'
import {
  MIN_ANTICLICK_FADE_SEC,
  PPQ,
  STORAGE_SCHEMA_VERSION,
  type Clip,
  type StorageLike,
} from '../src/types/studio.ts'

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
    removeItem: (key) => {
      map.delete(key)
    },
  }
}

describe('Wave 2: Clip fades (SET_CLIP_FADES, split inheritance, fork, sanitize, envelope)', () => {
  it('sets, clamps to clip duration, and clears clip fadeInSec / fadeOutSec', () => {
    const seeds = createSeedProjects(1_700_000_000_000)
    const project = Object.values(seeds)[0]
    const audioTrack = project.tracks.find((t) => t.kind === 'audio')!
    const audioClip = audioTrack.clips[0]
    // At 118 BPM, 2 bars (8 beats = 3840 ticks) ≈ 4.0678s
    let state = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: seeds,
      loadStatus: 'ok',
    })

    state = projectReducer(state, {
      type: 'SET_CLIP_FADES',
      projectId: project.id,
      trackId: audioTrack.id,
      clipId: audioClip.id,
      fadeInSec: 0.5,
      fadeOutSec: 1.0,
      now: 100,
    })

    const updated1 = state.projects[project.id].tracks
      .find((t) => t.id === audioTrack.id)!
      .clips.find((c) => c.id === audioClip.id)!
    assert.equal(updated1.fadeInSec, 0.5)
    assert.equal(updated1.fadeOutSec, 1.0)

    // Exceeding clip duration auto-clamps and keeps fadeIn + fadeOut <= clipDurationSec
    state = projectReducer(state, {
      type: 'SET_CLIP_FADES',
      projectId: project.id,
      trackId: audioTrack.id,
      clipId: audioClip.id,
      fadeInSec: 9.5,
      fadeOutSec: 9.5,
      now: 200,
    })

    const updated2 = state.projects[project.id].tracks
      .find((t) => t.id === audioTrack.id)!
      .clips.find((c) => c.id === audioClip.id)!
    assert.ok((updated2.fadeInSec ?? 0) > 0)
    assert.ok((updated2.fadeOutSec ?? 0) > 0)
    assert.ok((updated2.fadeInSec ?? 0) + (updated2.fadeOutSec ?? 0) <= 4.1)

    // Setting back to 0 clears optional fields cleanly
    state = projectReducer(state, {
      type: 'SET_CLIP_FADES',
      projectId: project.id,
      trackId: audioTrack.id,
      clipId: audioClip.id,
      fadeInSec: 0,
      fadeOutSec: 0,
      now: 300,
    })
    const cleared = state.projects[project.id].tracks
      .find((t) => t.id === audioTrack.id)!
      .clips.find((c) => c.id === audioClip.id)!
    assert.equal(cleared.fadeInSec, undefined)
    assert.equal(cleared.fadeOutSec, undefined)
  })

  it('inherits original fadeInSec on left clip and fadeOutSec on right clip in splitClipAtTick', () => {
    const clip: Clip = {
      id: 'clip-audio-1',
      kind: 'audio',
      name: 'Vocal Take',
      startTick: 0,
      durationTicks: 8 * PPQ, // 4.0s at 120 BPM
      assetId: 'asset:rec:take1',
      durationSec: 4.0,
      fadeInSec: 0.5,
      fadeOutSec: 0.8,
    }
    const split = splitClipAtTick(clip, 4 * PPQ, 120, () => 'clip-audio-2')
    assert.ok(split)
    const [left, right] = split
    assert.equal(left.fadeInSec, 0.5)
    assert.equal(left.fadeOutSec, undefined)
    assert.equal(right.fadeInSec, undefined)
    assert.equal(right.fadeOutSec, 0.8)

    // Clamps inherited fade when split creates a shorter piece
    const shortSplit = splitClipAtTick(
      { ...clip, fadeInSec: 1.5, fadeOutSec: 1.5 },
      PPQ, // 0.5s left, 3.5s right at 120 BPM
      120,
      () => 'clip-audio-3',
    )
    assert.ok(shortSplit)
    assert.equal(shortSplit[0].fadeInSec, 0.5)
    assert.equal(shortSplit[0].fadeOutSec, undefined)
    assert.equal(shortSplit[1].fadeInSec, undefined)
    assert.equal(shortSplit[1].fadeOutSec, 1.5)
  })

  it('preserves fades through forkProject, cloneClipForPaste, and sanitizeProject (schema v1)', () => {
    assert.equal(STORAGE_SCHEMA_VERSION, 1)
    const seeds = createSeedProjects(1_700_000_000_000)
    const base = Object.values(seeds)[0]
    const withFades = {
      ...base,
      tracks: base.tracks.map((t) =>
        t.kind === 'audio'
          ? {
              ...t,
              clips: t.clips.map((c) => ({ ...c, fadeInSec: 0.2, fadeOutSec: 0.5 })),
            }
          : t,
      ),
    }

    const forked = forkProject(withFades, 1_700_000_005_000)
    const forkedAudio = forked.tracks.find((t) => t.kind === 'audio')!.clips[0]
    assert.equal(forkedAudio.fadeInSec, 0.2)
    assert.equal(forkedAudio.fadeOutSec, 0.5)

    const pasted = cloneClipForPaste(forkedAudio, PPQ, () => 'pasted-1', 120)
    assert.equal(pasted.fadeInSec, 0.2)
    assert.equal(pasted.fadeOutSec, 0.5)

    const sanitized = sanitizeProject({
      ...withFades,
      tracks: withFades.tracks.map((t) =>
        t.kind === 'audio'
          ? {
              ...t,
              clips: t.clips.map((c) => ({ ...c, fadeInSec: 99, fadeOutSec: -2 })),
            }
          : t,
      ),
    })
    assert.ok(sanitized)
    const sanitizedClip = sanitized.tracks.find((t) => t.kind === 'audio')!.clips[0]
    assert.equal(sanitizedClip.fadeInSec, 10)
    assert.equal(sanitizedClip.fadeOutSec, undefined)
  })

  it('schedules anti-click 4ms minimum ramps and passes fade durations in AudioScheduledEvent', () => {
    const ops: { kind: 'set' | 'ramp'; value: number; time: number }[] = []
    const fakeParam = {
      setValueAtTime(value: number, time: number) {
        ops.push({ kind: 'set', value, time })
      },
      linearRampToValueAtTime(value: number, time: number) {
        ops.push({ kind: 'ramp', value, time })
      },
    } as unknown as AudioParam

    // Zero user fades -> still applies 4ms anti-click ramps at start & end
    applyClipFadeEnvelope(fakeParam, 1.0, 2.0, { fadeInSec: 0, fadeOutSec: 0 })
    assert.deepEqual(ops, [
      { kind: 'set', value: 0, time: 1.0 },
      { kind: 'ramp', value: 1, time: 1.0 + MIN_ANTICLICK_FADE_SEC },
      { kind: 'set', value: 1, time: 3.0 - MIN_ANTICLICK_FADE_SEC },
      { kind: 'ramp', value: 0, time: 3.0 },
    ])

    // Explicit fades from scheduler event
    const seeds = createSeedProjects(1_700_000_000_000)
    const base = Object.values(seeds)[0]
    const withFades = {
      ...base,
      tracks: base.tracks.map((t) =>
        t.kind === 'audio'
          ? {
              ...t,
              clips: t.clips.map((c) => ({ ...c, fadeInSec: 0.25, fadeOutSec: 0.5 })),
            }
          : t,
      ),
    }
    const events = collectScheduledEvents(withFades, 0, 8 * PPQ, {
      bpm: withFades.bpm,
      metronomeEnabled: false,
    })
    const audioEv = events.find((e) => e.kind === 'audio')
    assert.ok(audioEv && audioEv.kind === 'audio')
    assert.equal(audioEv.fadeInSec, 0.25)
    assert.equal(audioEv.fadeOutSec, 0.5)
  })

  it('handles mid-fade seek, loop truncation, and short-clip fade envelopes without jumps', () => {
    const recordEnvelope = (
      startWhen: number,
      playDurSec: number,
      options: Parameters<typeof applyClipFadeEnvelope>[3],
    ) => {
      const ops: { kind: 'set' | 'ramp'; value: number; time: number }[] = []
      const param = {
        setValueAtTime(value: number, time: number) {
          ops.push({ kind: 'set', value, time })
        },
        linearRampToValueAtTime(value: number, time: number) {
          ops.push({ kind: 'ramp', value, time })
        },
      } as unknown as AudioParam
      applyClipFadeEnvelope(param, startWhen, playDurSec, options)
      // Timestamps must be strictly non-decreasing and no discontinuous jump on setValueAtTime
      for (let i = 1; i < ops.length; i++) {
        assert.ok(
          ops[i].time >= ops[i - 1].time,
          `Timestamps must be monotonic: ${JSON.stringify(ops)}`,
        )
        if (ops[i].kind === 'set') {
          assert.ok(
            Math.abs(ops[i].value - ops[i - 1].value) < 1e-6,
            `Unexpected gain jump at op ${i}: ${JSON.stringify(ops)}`,
          )
        }
      }
      assert.equal(ops[0].value, 0)
      assert.equal(ops[ops.length - 1].value, 0)
      return ops
    }

    // 1) Mid-fade-in seek (clipElapsed=1.0 inside fadeInSec=2.0): 2-stage ramp 0 -> 0.5 (4ms) -> 1.0
    const seekOps = recordEnvelope(5.0, 3.0, {
      fadeInSec: 2.0,
      fadeOutSec: 0,
      clipElapsedSec: 1.0,
      clipTotalDurationSec: 4.0,
    })
    assert.equal(seekOps[1].kind, 'ramp')
    assert.ok(Math.abs(seekOps[1].time - (5.0 + MIN_ANTICLICK_FADE_SEC)) < 1e-9)
    assert.ok(Math.abs(seekOps[1].value - 0.5) < 1e-9)
    assert.equal(seekOps[2].kind, 'ramp')
    assert.ok(Math.abs(seekOps[2].time - 6.0) < 1e-9)
    assert.equal(seekOps[2].value, 1)

    // 2) Loop truncation mid-fade-in (fadeIn=0.5, playDur=0.3): peak stays <= 0.6, never jumps to 1.0
    const loopCutOps = recordEnvelope(1.0, 0.3, {
      fadeInSec: 0.5,
      fadeOutSec: 0,
      clipElapsedSec: 0,
      clipTotalDurationSec: 4.0,
    })
    for (const op of loopCutOps) {
      assert.ok(op.value < 0.65, `Loop-truncated fade-in must not jump to 1.0: ${op.value}`)
    }

    // 3) Short clip where fadeIn + fadeOut > playDurSec (0.5 + 0.5 > 0.2)
    const shortOps = recordEnvelope(2.0, 0.2, {
      fadeInSec: 0.5,
      fadeOutSec: 0.5,
      clipElapsedSec: 0,
      clipTotalDurationSec: 0.2,
    })
    assert.ok(shortOps.length >= 3)
    assert.ok(Math.abs(shortOps[1].time - 2.1) < 1e-9)
    assert.ok(shortOps[1].value <= 0.25)
  })

  it('ignores SET_CLIP_FADES and strips fades for non-audio (midi/pattern) clips', () => {
    const seeds = createSeedProjects(1_700_000_000_000)
    const project = Object.values(seeds)[0]
    const midiTrack = project.tracks.find((t) => t.kind === 'midi')!
    const midiClip = midiTrack.clips[0]
    const initial = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: seeds,
      loadStatus: 'ok',
    })

    const after = projectReducer(initial, {
      type: 'SET_CLIP_FADES',
      projectId: project.id,
      trackId: midiTrack.id,
      clipId: midiClip.id,
      fadeInSec: 0.5,
      fadeOutSec: 0.5,
      now: 100,
    })
    assert.equal(after, initial)

    const sanitized = sanitizeProject({
      ...project,
      tracks: project.tracks.map((t) =>
        t.kind === 'midi'
          ? { ...t, clips: t.clips.map((c) => ({ ...c, fadeInSec: 0.5, fadeOutSec: 0.5 })) }
          : t,
      ),
    })
    assert.ok(sanitized)
    const sanitizedMidi = sanitized.tracks.find((t) => t.kind === 'midi')!.clips[0]
    assert.equal(sanitizedMidi.fadeInSec, undefined)
    assert.equal(sanitizedMidi.fadeOutSec, undefined)
  })
})

describe('Wave 2: Track color change (SET_TRACK_COLOR) & reorder (REORDER_TRACK)', () => {
  it('changes track color only for valid 6-palette colors and ignores invalid values', () => {
    const seeds = createSeedProjects(1_700_000_000_000)
    const project = Object.values(seeds)[0]
    const targetTrack = project.tracks[0]
    let state = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: seeds,
      loadStatus: 'ok',
    })

    const coral = TRACK_COLOR_PALETTE.find((p) => p.value === '#fb7185')!
    state = projectReducer(state, {
      type: 'SET_TRACK_COLOR',
      projectId: project.id,
      trackId: targetTrack.id,
      color: coral.value.toUpperCase(),
      now: 100,
    })
    assert.equal(state.projects[project.id].tracks[0].color, '#fb7185')

    // Invalid color is ignored (state reference unchanged)
    const beforeInvalid = state
    state = projectReducer(state, {
      type: 'SET_TRACK_COLOR',
      projectId: project.id,
      trackId: targetTrack.id,
      color: '#123456',
      now: 200,
    })
    assert.equal(state, beforeInvalid)
  })

  it('reorders tracks up and down safely and no-ops at boundaries', () => {
    const seeds = createSeedProjects(1_700_000_000_000)
    const project = Object.values(seeds)[0]
    assert.ok(project.tracks.length >= 3)
    const originalIds = project.tracks.map((t) => t.id)

    let state = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: seeds,
      loadStatus: 'ok',
    })

    // Boundary up no-op
    const atTop = projectReducer(state, {
      type: 'REORDER_TRACK',
      projectId: project.id,
      trackId: originalIds[0],
      direction: 'up',
      now: 10,
    })
    assert.equal(atTop, state)

    // Move first track down -> swaps index 0 and 1
    state = projectReducer(state, {
      type: 'REORDER_TRACK',
      projectId: project.id,
      trackId: originalIds[0],
      direction: 'down',
      now: 20,
    })
    assert.deepEqual(
      state.projects[project.id].tracks.map((t) => t.id).slice(0, 2),
      [originalIds[1], originalIds[0]],
    )

    // Move it back up -> restores original order
    state = projectReducer(state, {
      type: 'REORDER_TRACK',
      projectId: project.id,
      trackId: originalIds[0],
      direction: 'up',
      now: 30,
    })
    assert.deepEqual(
      state.projects[project.id].tracks.map((t) => t.id),
      originalIds,
    )

    // Boundary down no-op
    const lastId = originalIds[originalIds.length - 1]
    const atBottom = projectReducer(state, {
      type: 'REORDER_TRACK',
      projectId: project.id,
      trackId: lastId,
      direction: 'down',
      now: 40,
    })
    assert.equal(atBottom, state)
  })
})

describe('Wave 2: metronomeVolume & outputDeviceId persistence', () => {
  it('provides defaults, clamps/sanitizes, and preserves legacy calibration records', () => {
    const storage = createMemoryStorage()

    // Defaults on empty storage
    const defaults = loadAudioCalibration(storage)
    assert.equal(defaults.metronomeVolume, DEFAULT_METRONOME_VOLUME)
    assert.equal(defaults.outputDeviceId, DEFAULT_OUTPUT_DEVICE_ID)

    // Save valid values
    const saved = saveAudioCalibration(
      { metronomeVolume: 0.45, outputDeviceId: '  sink-usb-dac-01  ' },
      storage,
    )
    assert.equal(saved.metronomeVolume, 0.45)
    assert.equal(saved.outputDeviceId, 'sink-usb-dac-01')

    const reloaded = loadAudioCalibration(storage)
    assert.equal(reloaded.metronomeVolume, 0.45)
    assert.equal(reloaded.outputDeviceId, 'sink-usb-dac-01')

    // Clamping out-of-range volume
    const clampedHigh = saveAudioCalibration({ metronomeVolume: 3.5 }, storage)
    assert.equal(clampedHigh.metronomeVolume, 1)
    const clampedLow = saveAudioCalibration({ metronomeVolume: -0.5 }, storage)
    assert.equal(clampedLow.metronomeVolume, 0)

    // Legacy stored payload without metronomeVolume / outputDeviceId
    storage.setItem(
      AUDIO_CALIBRATION_STORAGE_KEY,
      JSON.stringify({
        manualLatencyOffsetMs: 15,
        inputChannelMode: 'ch1',
        inputDeviceId: 'mic-1',
        lowLatencyMonitorMode: false,
        updatedAt: 12345,
      }),
    )
    const migrated = loadAudioCalibration(storage)
    assert.equal(migrated.manualLatencyOffsetMs, 15)
    assert.equal(migrated.metronomeVolume, DEFAULT_METRONOME_VOLUME)
    assert.equal(migrated.outputDeviceId, '')
  })
})
