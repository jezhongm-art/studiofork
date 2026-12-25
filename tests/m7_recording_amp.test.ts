import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  clampManualLatencyOffsetMs,
  computeLatencyCompensation,
} from '../src/audio/wavCodec.ts'
import { forkProject } from '../src/domain/fork.ts'
import { mergeTrackFxPatch, sanitizeTrackFxSummary } from '../src/domain/fx.ts'
import { AMP_MODEL_PROFILES, createAmpModelCurve } from '../src/domain/fxExtended.ts'
import { initialProjectsState, projectReducer } from '../src/domain/projectReducer.ts'
import { createSeedProjects, SEED_DEMO_IDS } from '../src/domain/seedProjects.ts'
import {
  AUDIO_CALIBRATION_STORAGE_KEY,
  computeTapCalibrationOffsetMs,
  loadManualLatencyOffsetMs,
  saveManualLatencyOffsetMs,
} from '../src/storage/audioCalibrationStore.ts'
import { sanitizeProject } from '../src/storage/projectStore.ts'
import type { StorageLike } from '../src/types/studio.ts'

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

describe('Phase 7A: Mesa Boogie Amp, Latency Calibration, Per-Track Live Monitor', () => {
  it('sanitizes, forks, and generates non-zero bounded curve for mesa_boogie amp', () => {
    const profile = AMP_MODEL_PROFILES.mesa_boogie
    assert.equal(profile.hpfHz, 95)
    assert.equal(profile.midContourHz, 750)
    assert.equal(profile.midContourDb, -4.5)
    assert.equal(profile.midContourQ, 1.3)
    assert.equal(profile.preGainScale, 3.4)
    assert.equal(profile.stageDriveBias, 1.55)
    assert.equal(profile.asymmetry, 0.34)
    assert.equal(profile.shaperMode, 'rectify')
    assert.equal(profile.makeupDb, -2.0)
    assert.equal(profile.defaultCabinet, '4x12_v30')

    const sanitizedFx = sanitizeTrackFxSummary({
      fxEnabled: true,
      autoPitchEnabled: false,
      amp: {
        enabled: true,
        drive: 145,
        tone: 60,
        ampModel: 'mesa_boogie',
        cabinetModel: '4x12_v30',
      },
    })
    assert.equal(sanitizedFx.amp?.ampModel, 'mesa_boogie')
    assert.equal(sanitizedFx.amp?.cabinetModel, '4x12_v30')

    const curve = createAmpModelCurve(145, 'mesa_boogie')
    assert.equal(curve.length, 2048)
    let energy = 0
    for (let i = 0; i < curve.length; i++) {
      assert.equal(Number.isFinite(curve[i]), true)
      assert.ok(curve[i] >= -1 && curve[i] <= 1)
      energy += curve[i] * curve[i]
    }
    assert.ok(energy > 100, 'mesa_boogie waveshaper curve should have non-zero output energy')
    assert.ok(Math.abs((curve[1023] + curve[1024]) / 2) < 0.05)

    const seed = createSeedProjects(1_700_000_000_000)[SEED_DEMO_IDS[0]]
    const withMesa = {
      ...seed,
      tracks: seed.tracks.map((track, idx) =>
        idx === 0
          ? {
              ...track,
              fx: mergeTrackFxPatch(track.fx, {
                fxEnabled: true,
                amp: { enabled: true, ampModel: 'mesa_boogie', cabinetModel: '4x12_v30', drive: 145 },
              }),
            }
          : track,
      ),
    }
    const forked = forkProject(withMesa, 1_700_000_010_000)
    assert.equal(forked.tracks[0].fx.amp?.ampModel, 'mesa_boogie')
    const persisted = sanitizeProject(JSON.parse(JSON.stringify(forked)))
    assert.ok(persisted)
    assert.equal(persisted.tracks[0].fx.amp?.ampModel, 'mesa_boogie')
  })

  it('computes latency compensation with manual offset (positive head trim, negative shift, clamp bounds)', () => {
    const sr = 48000
    const bpm = 120
    const recordedSamples = sr * 2 // 2.0s

    // Positive manual offset at song head (tick 0): auto 50ms + manual +100ms = 150ms trimmed from PCM
    const headPos = computeLatencyCompensation(0, 0.05, bpm, sr, recordedSamples, 100)
    assert.equal(headPos.adjustedStartTick, 0)
    assert.ok(Math.abs(headPos.clampedLatencySec - 0.15) < 1e-6)
    assert.equal(headPos.trimSamples, Math.round(0.15 * sr))
    assert.equal(headPos.remainingSamples, recordedSamples - headPos.trimSamples)
    assert.equal(headPos.isTooShort, false)

    // Positive manual offset mid-song (tick 960): shifts startTick earlier with 0 trim
    const midPos = computeLatencyCompensation(960, 0.05, bpm, sr, recordedSamples, 100)
    assert.ok(midPos.adjustedStartTick < 960)
    assert.equal(midPos.trimSamples, 0)

    // Negative manual offset exceeding auto latency: shifts startTick later with 0 trim
    const negResult = computeLatencyCompensation(480, 0.02, bpm, sr, recordedSamples, -120)
    assert.ok(Math.abs(negResult.clampedLatencySec - -0.1) < 1e-6)
    assert.ok(negResult.adjustedStartTick > 480)
    assert.equal(negResult.trimSamples, 0)
    assert.equal(negResult.remainingSamples, recordedSamples)

    // Clamp bounds: manual +999ms clamps to +300ms, auto 0.4s clamps to 0.25s, total clamps to 500ms (0.5s)
    const upperClamp = computeLatencyCompensation(0, 0.4, bpm, sr, recordedSamples, 999)
    assert.equal(clampManualLatencyOffsetMs(999), 300)
    assert.ok(Math.abs(upperClamp.clampedLatencySec - 0.5) < 1e-6)
    assert.equal(upperClamp.trimSamples, Math.round(0.5 * sr))

    // Lower clamp: manual -999ms clamps to -200ms
    const lowerClamp = computeLatencyCompensation(0, 0, bpm, sr, recordedSamples, -999)
    assert.equal(clampManualLatencyOffsetMs(-999), -200)
    assert.ok(Math.abs(lowerClamp.clampedLatencySec - -0.2) < 1e-6)
    assert.ok(lowerClamp.adjustedStartTick > 0)
    assert.equal(lowerClamp.trimSamples, 0)

    // Calibration storage persistence & tap calibration average
    const storage = createMemoryStorage()
    assert.equal(loadManualLatencyOffsetMs(storage), 0)
    assert.equal(saveManualLatencyOffsetMs(85, storage), 85)
    assert.equal(loadManualLatencyOffsetMs(storage), 85)
    assert.ok(storage.getItem(AUDIO_CALIBRATION_STORAGE_KEY)?.includes('85'))
    assert.equal(saveManualLatencyOffsetMs(500, storage), 300)
    assert.equal(loadManualLatencyOffsetMs(storage), 300)
    assert.equal(computeTapCalibrationOffsetMs([40, 50, 44, 46]), 45)
    assert.equal(computeTapCalibrationOffsetMs([]), null)
  })

  it('toggles monitorEnabled only for audio tracks in projectReducer and preserves backward compat', () => {
    const seed = createSeedProjects(1_700_000_000_000)[SEED_DEMO_IDS[0]]
    const audioTrack = seed.tracks.find((t) => t.kind === 'audio')
    const midiTrack = seed.tracks.find((t) => t.kind === 'midi')
    const drumTrack = seed.tracks.find((t) => t.kind === 'drum')
    assert.ok(audioTrack && midiTrack && drumTrack)

    let state = projectReducer(initialProjectsState, {
      type: 'UPSERT_PROJECT',
      project: seed,
    })

    // Audio track toggles ON -> OFF
    state = projectReducer(state, {
      type: 'TOGGLE_MONITOR',
      projectId: seed.id,
      trackId: audioTrack.id,
      now: 100,
    })
    assert.equal(
      state.projects[seed.id].tracks.find((t) => t.id === audioTrack.id)?.monitorEnabled,
      true,
    )

    // Fork preserves audio monitorEnabled, sanitizeProject strips non-audio monitorEnabled
    const forked = forkProject(state.projects[seed.id], 200)
    assert.equal(
      forked.tracks.find((t) => t.kind === 'audio' && t.name === audioTrack.name)?.monitorEnabled,
      true,
    )

    state = projectReducer(state, {
      type: 'TOGGLE_MONITOR',
      projectId: seed.id,
      trackId: audioTrack.id,
      now: 101,
    })
    const offTrack = state.projects[seed.id].tracks.find((t) => t.id === audioTrack.id)
    assert.ok(offTrack)
    assert.equal(offTrack.monitorEnabled, undefined)
    assert.equal('monitorEnabled' in offTrack, false)

    // MIDI and Drum tracks ignore TOGGLE_MONITOR
    const beforeNonAudio = state
    state = projectReducer(state, {
      type: 'TOGGLE_MONITOR',
      projectId: seed.id,
      trackId: midiTrack.id,
      now: 102,
    })
    state = projectReducer(state, {
      type: 'TOGGLE_MONITOR',
      projectId: seed.id,
      trackId: drumTrack.id,
      now: 103,
    })
    assert.equal(state, beforeNonAudio)

    // Backward compat: project JSON without monitorEnabled sanitizes cleanly
    const rawWithInvalid = JSON.parse(JSON.stringify(seed)) as {
      tracks: Array<Record<string, unknown>>
    }
    for (const t of rawWithInvalid.tracks) {
      if (t.kind === 'midi' || t.kind === 'drum') {
        t.monitorEnabled = true
      } else {
        delete t.monitorEnabled
      }
    }
    const sanitized = sanitizeProject(rawWithInvalid)
    assert.ok(sanitized)
    for (const t of sanitized.tracks) {
      assert.equal(t.monitorEnabled, undefined)
    }
  })
})
