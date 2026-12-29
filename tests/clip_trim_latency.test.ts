import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { exportProjectToMidi } from '../src/audio/midiExport.ts'
import { collectScheduledEvents, type MidiScheduledEvent } from '../src/audio/scheduler.ts'
import {
  computeClipTrimBounds,
  computeMagneticTrimTick,
  computeManualLatencyOffsetFromClipNudge,
  nudgeAudioClipTimingMs,
  trimClipEdge,
} from '../src/domain/clipEdit.ts'
import { initialProjectsState, projectReducer } from '../src/domain/projectReducer.ts'
import {
  computeMedianDeltaMs,
  computeNoiseFloorFromSamples,
  computeOnsetThreshold,
  detectOnsetDeltasFromPeaks,
  type InputPeakSample,
} from '../src/storage/audioCalibrationStore.ts'
import { sanitizeProject } from '../src/storage/projectStore.ts'
import {
  MIN_CLIP_TICKS,
  type Clip,
  type Project,
  type Track,
} from '../src/types/studio.ts'

function makeProjectWithClip(trackKind: Track['kind'], clip: Clip, bpm = 120): Project {
  return {
    id: 'proj-trim-latency',
    title: 'Trim & Latency Test',
    bpm,
    timeSignature: { numerator: 4, denominator: 4 },
    loop: { enabled: false, startTick: 0, endTick: 7680 },
    tracks: [
      {
        id: 'tr-1',
        name: 'Track 1',
        kind: trackKind,
        color: '#22d3ee',
        volume: 0.8,
        pan: 0,
        muted: false,
        solo: false,
        armed: false,
        fx: { fxEnabled: false, autoPitchEnabled: false },
        clips: [clip],
      },
    ],
    isSeedDemo: false,
    forkedFromId: null,
    forkedFromTitle: null,
    forkedAt: null,
    createdAt: 1000,
    updatedAt: 1000,
  }
}

describe('Non-destructive clip edge trimming (trimClipEdge)', () => {
  it('trims and re-extends an audio clip right edge within source duration and clamps to MIN_CLIP_TICKS', () => {
    const bpm = 120 // 1 beat (480 ticks) = 0.5s, 4 beats (1920 ticks) = 2.0s
    const audioClip: Clip = {
      id: 'aud-1',
      kind: 'audio',
      name: 'Guitar Take',
      startTick: 480,
      durationTicks: 1920,
      assetId: 'asset-guitar',
      durationSec: 2.0,
      sourceOffsetSec: 0,
      sourceTotalDurationSec: 2.0,
      fadeInSec: 0.4,
      fadeOutSec: 0.4,
    }

    // Shrink right edge to 1 beat (480 ticks -> 0.5s); fades must be normalized so fadeIn + fadeOut <= 0.5s
    const shrunk = trimClipEdge(audioClip, 'right', 960, bpm)
    assert.equal(shrunk.startTick, 480)
    assert.equal(shrunk.durationTicks, 480)
    assert.ok((shrunk.durationSec ?? 0) <= 0.51 && (shrunk.durationSec ?? 0) >= 0.49)
    assert.ok((shrunk.fadeInSec ?? 0) + (shrunk.fadeOutSec ?? 0) <= 0.501)

    // Attempt to shrink below MIN_CLIP_TICKS (120) -> clamped to 120
    const minClamped = trimClipEdge(shrunk, 'right', 480 + 30, bpm)
    assert.equal(minClamped.durationTicks, MIN_CLIP_TICKS)

    // Re-extend right edge past original source end -> clamped at original source end (2.0s = 1920 ticks)
    const restored = trimClipEdge(minClamped, 'right', 480 + 4000, bpm)
    assert.equal(restored.startTick, 480)
    assert.equal(restored.durationTicks, 1920)
    assert.equal(restored.durationSec, 2.0)
    assert.equal(restored.sourceOffsetSec, 0)
  })

  it('trims and re-extends an audio clip left edge via sourceOffsetSec without crossing 0 or source start', () => {
    const bpm = 120
    const audioClip: Clip = {
      id: 'aud-2',
      kind: 'audio',
      name: 'Vocal Take',
      startTick: 960,
      durationTicks: 1920,
      assetId: 'asset-vox',
      durationSec: 2.0,
      sourceOffsetSec: 0,
      sourceTotalDurationSec: 2.0,
    }

    // Cannot extend left when sourceOffsetSec is already 0
    const blockedLeft = trimClipEdge(audioClip, 'left', 480, bpm)
    assert.equal(blockedLeft.startTick, 960)
    assert.equal(blockedLeft.durationTicks, 1920)
    assert.equal(blockedLeft.sourceOffsetSec ?? 0, 0)

    // Shrink left edge by 1 beat (+480 ticks = +0.5s)
    const trimmedLeft = trimClipEdge(audioClip, 'left', 1440, bpm)
    assert.equal(trimmedLeft.startTick, 1440)
    assert.equal(trimmedLeft.durationTicks, 1440)
    assert.equal(trimmedLeft.sourceOffsetSec, 0.5)
    assert.equal(trimmedLeft.durationSec, 1.5)

    // Clamp minimum duration when dragging left edge too far right
    const minLeft = trimClipEdge(trimmedLeft, 'left', 960 + 1920 - 10, bpm)
    assert.equal(minLeft.durationTicks, MIN_CLIP_TICKS)
    assert.equal(minLeft.startTick, 960 + 1920 - MIN_CLIP_TICKS)

    // Re-extend left edge back to original start -> sourceOffsetSec returns to 0 and audio restores
    const restored = trimClipEdge(trimmedLeft, 'left', 0, bpm)
    assert.equal(restored.startTick, 960)
    assert.equal(restored.durationTicks, 1920)
    assert.equal(restored.sourceOffsetSec, 0)
    assert.equal(restored.durationSec, 2.0)
  })

  it('non-destructively trims and restores MIDI clips via trimStartTicks and scheduler/SMF filtering', () => {
    const midiClip: Clip = {
      id: 'midi-1',
      kind: 'midi',
      name: 'Synth Lead',
      startTick: 480,
      durationTicks: 1920,
      assetId: null,
      notes: [
        { id: 'n1', startTick: 0, durationTicks: 240, pitch: 60, velocity: 0.8 },
        { id: 'n2', startTick: 480, durationTicks: 240, pitch: 64, velocity: 0.8 },
        { id: 'n3', startTick: 1440, durationTicks: 240, pitch: 67, velocity: 0.8 },
      ],
    }

    // Shrink right edge to exclude n3 (at rel 1440)
    const shrunkRight = trimClipEdge(midiClip, 'right', 480 + 960, 120)
    assert.equal(shrunkRight.durationTicks, 960)
    assert.equal(shrunkRight.notes?.length, 3) // non-destructive: original notes preserved

    const rightEvents = collectScheduledEvents(
      makeProjectWithClip('midi', shrunkRight),
      0,
      4000,
      { bpm: 120, metronomeEnabled: false },
    ).filter((e): e is MidiScheduledEvent => e.kind === 'midi')
    assert.deepEqual(
      rightEvents.map((e) => [e.pitch, e.tick]),
      [
        [60, 480],
        [64, 960],
      ],
    )

    // Re-extend right edge -> n3 revives
    const restoredRight = trimClipEdge(shrunkRight, 'right', 480 + 1920, 120)
    const restoredRightEvents = collectScheduledEvents(
      makeProjectWithClip('midi', restoredRight),
      0,
      4000,
      { bpm: 120, metronomeEnabled: false },
    ).filter((e): e is MidiScheduledEvent => e.kind === 'midi')
    assert.deepEqual(
      restoredRightEvents.map((e) => [e.pitch, e.tick]),
      [
        [60, 480],
        [64, 960],
        [67, 1920],
      ],
    )

    // Shrink left edge by 480 ticks -> n1 hidden, n2 stays at absolute tick 960, n3 at 1920
    const shrunkLeft = trimClipEdge(midiClip, 'left', 960, 120)
    assert.equal(shrunkLeft.startTick, 960)
    assert.equal(shrunkLeft.durationTicks, 1440)
    assert.equal(shrunkLeft.trimStartTicks, 480)
    assert.equal(shrunkLeft.notes?.length, 3)

    const leftEvents = collectScheduledEvents(
      makeProjectWithClip('midi', shrunkLeft),
      0,
      4000,
      { bpm: 120, metronomeEnabled: false },
    ).filter((e): e is MidiScheduledEvent => e.kind === 'midi')
    assert.deepEqual(
      leftEvents.map((e) => [e.pitch, e.tick]),
      [
        [64, 960],
        [67, 1920],
      ],
    )

    // Exported SMF should succeed and remain valid for trimmed MIDI clip
    const smf = exportProjectToMidi(makeProjectWithClip('midi', shrunkLeft))
    assert.ok(smf.length > 20)

    // Re-extend left edge back to 480 -> trimStartTicks cleared and n1 revives
    const restoredLeft = trimClipEdge(shrunkLeft, 'left', 0, 120)
    assert.equal(restoredLeft.startTick, 480)
    assert.equal(restoredLeft.durationTicks, 1920)
    assert.equal(restoredLeft.trimStartTicks, undefined)

    // Backwards-compatible sanitizeProject preserves valid trimStartTicks and strips invalid values
    const sanitizedValid = sanitizeProject(makeProjectWithClip('midi', shrunkLeft))
    assert.equal(sanitizedValid?.tracks[0].clips[0].trimStartTicks, 480)

    const legacyProject = makeProjectWithClip('midi', midiClip)
    const sanitizedLegacy = sanitizeProject(legacyProject)
    assert.equal(sanitizedLegacy?.tracks[0].clips[0].trimStartTicks, undefined)

    const badTrimProject = makeProjectWithClip('midi', { ...midiClip, trimStartTicks: -120 })
    const sanitizedBad = sanitizeProject(badTrimProject)
    assert.equal(sanitizedBad?.tracks[0].clips[0].trimStartTicks, undefined)
  })

  it('records TRIM_CLIP as a single undoable step in projectReducer and snaps trim edges magnetically', () => {
    const audioClip: Clip = {
      id: 'aud-undo',
      kind: 'audio',
      name: 'Bass',
      startTick: 0,
      durationTicks: 1920,
      assetId: 'asset-bass',
      durationSec: 2.0,
      sourceOffsetSec: 0,
      sourceTotalDurationSec: 2.0,
    }
    const project = makeProjectWithClip('audio', audioClip, 120)
    let state = projectReducer(initialProjectsState, {
      type: 'UPSERT_PROJECT',
      project,
    })

    state = projectReducer(state, {
      type: 'TRIM_CLIP',
      projectId: project.id,
      trackId: 'tr-1',
      clipId: 'aud-undo',
      edge: 'right',
      nextEdgeTick: 960,
      now: 2000,
    })
    assert.equal(state.projects[project.id].tracks[0].clips[0].durationTicks, 960)

    state = projectReducer(state, {
      type: 'UNDO_PROJECT',
      projectId: project.id,
      now: 2100,
    })
    assert.equal(state.projects[project.id].tracks[0].clips[0].durationTicks, 1920)

    state = projectReducer(state, {
      type: 'REDO_PROJECT',
      projectId: project.id,
      now: 2200,
    })
    assert.equal(state.projects[project.id].tracks[0].clips[0].durationTicks, 960)

    // Magnetic snap respects playhead & clip bounds
    const bounds = computeClipTrimBounds(audioClip, 'right', 120)
    const snap = computeMagneticTrimTick({
      rawEdgeTick: 952,
      minTick: bounds.minTick,
      maxTick: bounds.maxTick,
      pxPerBeat: 64,
      playheadTick: 960,
      siblingClips: [],
      magneticEnabled: true,
    })
    assert.equal(snap.tick, 960)
    assert.equal(snap.snappedKind, 'playhead')
  })
})

describe('Audio clip timing nudge & manualLatencyOffsetMs conversion (Plan A)', () => {
  it('advances sourceOffsetSec on negative deltaMs (-10ms / -5ms) and reverses/shifts startTick on positive deltaMs (+5ms / +10ms)', () => {
    const bpm = 120 // 1 tick = 60000 / (120 * 480) = 1.0416667 ms
    const clip: Clip = {
      id: 'rec-1',
      kind: 'audio',
      name: 'Recorded Guitar',
      startTick: 480,
      durationTicks: 1920,
      assetId: 'asset-rec',
      durationSec: 2.0,
      sourceOffsetSec: 0,
      sourceTotalDurationSec: 2.0,
    }

    // -10ms (earlier): sourceOffsetSec increases by +0.010s, startTick stays 480
    const step1 = nudgeAudioClipTimingMs(clip, -10, bpm)
    assert.equal(step1.appliedDeltaMs, -10)
    assert.equal(step1.clip.startTick, 480)
    assert.equal(step1.clip.sourceOffsetSec, 0.01)
    assert.equal(step1.clip.durationSec, 1.99)

    // Another -5ms (earlier): total sourceOffsetSec = 0.015s
    const step2 = nudgeAudioClipTimingMs(step1.clip, -5, bpm)
    assert.equal(step2.appliedDeltaMs, -5)
    assert.equal(step2.clip.startTick, 480)
    assert.equal(step2.clip.sourceOffsetSec, 0.015)

    // +5ms (later): reduces sourceOffsetSec from 0.015s to 0.010s, startTick unchanged
    const step3 = nudgeAudioClipTimingMs(step2.clip, 5, bpm)
    assert.equal(step3.appliedDeltaMs, 5)
    assert.equal(step3.clip.startTick, 480)
    assert.equal(step3.clip.sourceOffsetSec, 0.01)

    // +10ms (later): consumes remaining 0.010s offset back to 0 without moving startTick
    const step4 = nudgeAudioClipTimingMs(step3.clip, 10, bpm)
    assert.equal(step4.appliedDeltaMs, 10)
    assert.equal(step4.clip.startTick, 480)
    assert.equal(step4.clip.sourceOffsetSec, 0)

    // Another +10ms when sourceOffsetSec is 0: shifts startTick later (~10 ticks at 120 BPM)
    const step5 = nudgeAudioClipTimingMs(step4.clip, 10, bpm)
    assert.ok(step5.appliedDeltaMs > 0)
    assert.equal(step5.clip.sourceOffsetSec, 0)
    assert.equal(step5.clip.startTick, 480 + 10)
  })

  it('converts accumulated clip timing delta to manualLatencyOffsetMs with inverted sign and clamps range', () => {
    // Nudged clip -15ms (earlier) => recording was 15ms late => manualLatencyOffsetMs increases by +15ms
    assert.equal(computeManualLatencyOffsetFromClipNudge(0, -15), 15)
    assert.equal(computeManualLatencyOffsetFromClipNudge(10, -15), 25)
    // Nudged clip +10ms (later) => recording was 10ms early => manualLatencyOffsetMs decreases by -10ms
    assert.equal(computeManualLatencyOffsetFromClipNudge(20, 10), 10)
    // Clamps to [-200, 300]
    assert.equal(computeManualLatencyOffsetFromClipNudge(295, -20), 300)
    assert.equal(computeManualLatencyOffsetFromClipNudge(-195, 20), -200)
  })

  it('supports NUDGE_AUDIO_CLIP_TIMING with undo/redo in projectReducer', () => {
    const clip: Clip = {
      id: 'rec-undo',
      kind: 'audio',
      name: 'Take',
      startTick: 0,
      durationTicks: 1920,
      assetId: 'asset-take',
      durationSec: 2.0,
      sourceOffsetSec: 0,
      sourceTotalDurationSec: 2.0,
    }
    const project = makeProjectWithClip('audio', clip, 120)
    let state = projectReducer(initialProjectsState, {
      type: 'UPSERT_PROJECT',
      project,
    })
    state = projectReducer(state, {
      type: 'NUDGE_AUDIO_CLIP_TIMING',
      projectId: project.id,
      trackId: 'tr-1',
      clipId: 'rec-undo',
      deltaMs: -10,
      now: 3000,
    })
    assert.equal(state.projects[project.id].tracks[0].clips[0].sourceOffsetSec, 0.01)

    state = projectReducer(state, {
      type: 'UNDO_PROJECT',
      projectId: project.id,
      now: 3100,
    })
    assert.equal(state.projects[project.id].tracks[0].clips[0].sourceOffsetSec, 0)
  })
})

describe('Acoustic 4-beat onset auto-calibration pure helpers (Plan B)', () => {
  it('computes onset threshold as max(0.08, noiseFloor * 3.5) and resists single noise spikes', () => {
    assert.equal(computeOnsetThreshold(0.01), 0.08)
    assert.ok(Math.abs(computeOnsetThreshold(0.04) - 0.14) < 1e-9)

    const noiseSamples: InputPeakSample[] = [
      { timeMs: 0, peak: 0.01 },
      { timeMs: 50, peak: 0.012 },
      { timeMs: 100, peak: 0.011 },
      { timeMs: 150, peak: 0.015 },
      { timeMs: 200, peak: 0.013 },
      { timeMs: 250, peak: 0.014 },
      { timeMs: 300, peak: 0.012 },
      { timeMs: 350, peak: 0.011 },
      { timeMs: 380, peak: 0.016 },
      { timeMs: 400, peak: 0.5 }, // single stray spike ignored by P90
    ]
    const floor = computeNoiseFloorFromSamples(noiseSamples)
    assert.ok(floor < 0.02)
    assert.equal(computeOnsetThreshold(floor), 0.08)
  })

  it('detects rising-edge onsets, suppresses refractory double-triggers, and uses outlier-resistant median', () => {
    const clicks = [1000, 1600, 2200, 2800]
    const samples: InputPeakSample[] = [
      // Beat 1: onset at 1032ms (+32ms), plus a rebound spike 100ms later (must be ignored by 250ms refractory)
      { timeMs: 990, peak: 0.01 },
      { timeMs: 1032, peak: 0.45 },
      { timeMs: 1060, peak: 0.02 },
      { timeMs: 1130, peak: 0.35 },
      { timeMs: 1200, peak: 0.01 },
      // Beat 2: onset at 1628ms (+28ms)
      { timeMs: 1590, peak: 0.01 },
      { timeMs: 1628, peak: 0.5 },
      { timeMs: 1700, peak: 0.01 },
      // Beat 3: outlier late pluck at 2460ms (+260ms)
      { timeMs: 2190, peak: 0.01 },
      { timeMs: 2460, peak: 0.4 },
      { timeMs: 2500, peak: 0.01 },
      // Beat 4: onset at 2830ms (+30ms)
      { timeMs: 2790, peak: 0.01 },
      { timeMs: 2830, peak: 0.48 },
      { timeMs: 2900, peak: 0.01 },
    ]

    const result = detectOnsetDeltasFromPeaks(clicks, samples, 0.01)
    assert.deepEqual(result.validDeltasMs, [32, 28, 260, 30])
    // Sorted: [28, 30, 32, 260] -> median = (30 + 32) / 2 = 31 (resistant to +260ms outlier)
    assert.equal(result.medianDeltaMs, 31)
    assert.equal(result.recommendedOffsetMs, 31)
    assert.equal(computeMedianDeltaMs([28, 30, 32, 260]), 31)
  })

  it('requires at least 3 valid beats before emitting a recommendation', () => {
    const clicks = [1000, 1600, 2200, 2800]
    const samples: InputPeakSample[] = [
      { timeMs: 990, peak: 0.01 },
      { timeMs: 1025, peak: 0.3 },
      { timeMs: 1590, peak: 0.01 },
      { timeMs: 1627, peak: 0.3 },
      { timeMs: 2190, peak: 0.01 },
      { timeMs: 2220, peak: 0.04 }, // below 0.08 threshold
      { timeMs: 2820, peak: 0.03 }, // below threshold
    ]
    const result = detectOnsetDeltasFromPeaks(clicks, samples, 0.01)
    assert.equal(result.validDeltasMs.length, 2)
    assert.equal(result.medianDeltaMs, null)
    assert.equal(result.recommendedOffsetMs, null)
  })
})
