import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildExportFilename } from '../src/audio/exportCodec.ts'
import { exportProjectToMidi } from '../src/audio/midiExport.ts'
import { computeProjectEndTick } from '../src/audio/offlineMixdown.ts'
import { computePeaksFromSamples, MAX_PEAK_BINS } from '../src/audio/peaks.ts'
import { collectScheduledEvents, type AudioScheduledEvent, type MetronomeEvent } from '../src/audio/scheduler.ts'
import {
  cloneClipForPaste,
  computeMagneticDragTick,
  getAudioClipWaveformRange,
  moveClipToTick,
  splitClipAtTick,
} from '../src/domain/clipEdit.ts'
import { forkProject } from '../src/domain/fork.ts'
import { initialProjectsState, projectReducer } from '../src/domain/projectReducer.ts'
import { createDefaultStepPattern } from '../src/domain/seedProjects.ts'
import {
  canRedoProject,
  canUndoProject,
  EMPTY_UNDO_HISTORY,
  MAX_UNDO_STEPS,
  popRedo,
  popUndo,
  pushUndoSnapshot,
} from '../src/domain/undoHistory.ts'
import {
  getStepsPerBar,
  getTicksPerBar,
  getTicksPerBeat,
  isSupportedTimeSignature,
  sanitizeTimeSignature,
  SUPPORTED_TIME_SIGNATURES,
  ticksToBarBeatTick,
} from '../src/domain/timebase.ts'
import { sanitizeProject } from '../src/storage/projectStore.ts'
import {
  clampDockHeightPx,
  clampDrawerWidthPx,
  clampMobileSheetHeightDvh,
  clampTrackHeaderWidthPx,
  clampTrackRowHeightPx,
  DEFAULT_MOBILE_SHEET_HEIGHT_DVH,
  DEFAULT_STUDIO_LAYOUT,
  loadStudioLayout,
  saveStudioLayout,
  STUDIO_LAYOUT_STORAGE_KEY,
} from '../src/storage/studioLayoutStore.ts'
import {
  MAX_PROJECT_TICKS,
  MIN_CLIP_TICKS,
  PPQ,
  type Clip,
  type Project,
  type StorageLike,
  type TimeSignature,
  type Track,
} from '../src/types/studio.ts'

function makeTestProject(
  tracks: readonly Track[],
  timeSignature: TimeSignature = { numerator: 4, denominator: 4 },
  bpm = 120,
): Project {
  return {
    id: 'proj-p7b',
    title: 'Phase 7B Test',
    bpm,
    timeSignature,
    loop: { enabled: false, startTick: 0, endTick: getTicksPerBar(timeSignature) * 4 },
    tracks,
    isSeedDemo: false,
    forkedFromId: null,
    forkedFromTitle: null,
    forkedAt: null,
    createdAt: 1_000,
    updatedAt: 1_000,
  }
}

function makeSeqIdFactory(prefix = 'id'): () => string {
  let n = 0
  return () => {
    n += 1
    return `${prefix}-${n}`
  }
}

function findTimeSigMeta(smf: Uint8Array): readonly [number, number, number, number] | null {
  for (let i = 0; i <= smf.length - 7; i++) {
    if (smf[i] === 0xff && smf[i + 1] === 0x58 && smf[i + 2] === 0x04) {
      return [smf[i + 3], smf[i + 4], smf[i + 5], smf[i + 6]]
    }
  }
  return null
}

function readUint16BE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1]
}

describe('Phase 7B: Time signature calculations, metronome & SMF export', () => {
  it('computes ticksPerBeat, ticksPerBar, stepsPerBar, and ticksToBarBeatTick for all supported signatures', () => {
    const cases: readonly {
      readonly ts: TimeSignature
      readonly beat: number
      readonly bar: number
      readonly steps: number
      readonly bar2Tick: number
      readonly midTick: number
      readonly midLabel: string
    }[] = [
      { ts: { numerator: 4, denominator: 4 }, beat: 480, bar: 1920, steps: 16, bar2Tick: 1920, midTick: 600, midLabel: '1.2.2' },
      { ts: { numerator: 3, denominator: 4 }, beat: 480, bar: 1440, steps: 12, bar2Tick: 1440, midTick: 960, midLabel: '1.3.1' },
      { ts: { numerator: 6, denominator: 8 }, beat: 240, bar: 1440, steps: 12, bar2Tick: 1440, midTick: 1200, midLabel: '1.6.1' },
      { ts: { numerator: 2, denominator: 4 }, beat: 480, bar: 960, steps: 8, bar2Tick: 960, midTick: 480, midLabel: '1.2.1' },
      { ts: { numerator: 5, denominator: 4 }, beat: 480, bar: 2400, steps: 20, bar2Tick: 2400, midTick: 1920, midLabel: '1.5.1' },
      { ts: { numerator: 7, denominator: 8 }, beat: 240, bar: 1680, steps: 14, bar2Tick: 1680, midTick: 1440, midLabel: '1.7.1' },
    ]

    assert.equal(SUPPORTED_TIME_SIGNATURES.length, 6)
    for (const c of cases) {
      assert.equal(isSupportedTimeSignature(c.ts), true)
      assert.equal(getTicksPerBeat(c.ts), c.beat)
      assert.equal(getTicksPerBar(c.ts), c.bar)
      assert.equal(getStepsPerBar(c.ts), c.steps)
      assert.equal(ticksToBarBeatTick(0, c.ts), '1.1.1')
      assert.equal(ticksToBarBeatTick(c.midTick, c.ts), c.midLabel)
      assert.equal(ticksToBarBeatTick(c.bar2Tick, c.ts), '2.1.1')
    }

    // Default omitted ts stays 100% compatible with 4/4
    assert.equal(ticksToBarBeatTick(1920), '2.1.1')
    assert.equal(isSupportedTimeSignature({ numerator: 9, denominator: 8 }), false)
    assert.deepEqual(sanitizeTimeSignature({ numerator: 9, denominator: 8 }), {
      numerator: 4,
      denominator: 4,
    })
  })

  it('schedules metronome beats and bar accents according to timeSignature', () => {
    const proj34 = makeTestProject([], { numerator: 3, denominator: 4 }, 120)
    const events34 = collectScheduledEvents(proj34, 0, 1440 * 2, {
      bpm: 120,
      metronomeEnabled: true,
    }).filter((e): e is MetronomeEvent => e.kind === 'metronome')

    assert.deepEqual(
      events34.map((e) => [e.tick, e.isAccent]),
      [
        [0, true],
        [480, false],
        [960, false],
        [1440, true],
        [1920, false],
        [2400, false],
      ],
    )

    const proj68 = makeTestProject([], { numerator: 6, denominator: 8 }, 120)
    const events68 = collectScheduledEvents(proj68, 0, 1440 + 240, {
      bpm: 120,
      metronomeEnabled: true,
    }).filter((e): e is MetronomeEvent => e.kind === 'metronome')

    assert.deepEqual(
      events68.map((e) => [e.tick, e.isAccent]),
      [
        [0, true],
        [240, false],
        [480, false],
        [720, false],
        [960, false],
        [1200, false],
        [1440, true],
      ],
    )
  })

  it('emits dynamic SMF FF 58 04 time signature meta event', () => {
    const smf34 = exportProjectToMidi(makeTestProject([], { numerator: 3, denominator: 4 }))
    assert.deepEqual(findTimeSigMeta(smf34), [3, 2, 0x18, 0x08])

    const smf68 = exportProjectToMidi(makeTestProject([], { numerator: 6, denominator: 8 }))
    assert.deepEqual(findTimeSigMeta(smf68), [6, 3, 0x18, 0x08])

    const smf78 = exportProjectToMidi(makeTestProject([], { numerator: 7, denominator: 8 }))
    assert.deepEqual(findTimeSigMeta(smf78), [7, 3, 0x18, 0x08])
  })
})

describe('Phase 7B: Reducer DELETE_TRACK / RENAME_TRACK / SET_TIME_SIGNATURE', () => {
  const baseTrack: Track = {
    id: 'tr-1',
    name: 'Drums',
    kind: 'drum',
    color: '#f59e0b',
    volume: 0.8,
    pan: 0,
    muted: false,
    solo: false,
    armed: false,
    fx: { fxEnabled: false, autoPitchEnabled: false },
    clips: [
      {
        id: 'clip-pat-1',
        kind: 'pattern',
        name: 'Beat',
        startTick: 0,
        durationTicks: 1920,
        assetId: null,
        pattern: createDefaultStepPattern(16),
      },
    ],
  }

  it('renames track with trim and 48-char limit, ignores blank names', () => {
    const proj = makeTestProject([baseTrack])
    let state = projectReducer(initialProjectsState, {
      type: 'UPSERT_PROJECT',
      project: proj,
    })

    const untouched = projectReducer(state, {
      type: 'RENAME_TRACK',
      projectId: proj.id,
      trackId: 'tr-1',
      name: '   ',
      now: 2_000,
    })
    assert.equal(untouched.projects[proj.id].tracks[0].name, 'Drums')

    const longName = `  ${'A'.repeat(60)}  `
    state = projectReducer(state, {
      type: 'RENAME_TRACK',
      projectId: proj.id,
      trackId: 'tr-1',
      name: longName,
      now: 2_100,
    })
    assert.equal(state.projects[proj.id].tracks[0].name, 'A'.repeat(48))
  })

  it('deletes track cleanly down to 0 tracks', () => {
    const proj = makeTestProject([baseTrack])
    let state = projectReducer(initialProjectsState, {
      type: 'UPSERT_PROJECT',
      project: proj,
    })

    state = projectReducer(state, {
      type: 'DELETE_TRACK',
      projectId: proj.id,
      trackId: 'tr-1',
      now: 3_000,
    })
    assert.equal(state.projects[proj.id].tracks.length, 0)
  })

  it('updates time signature and syncs pattern stepsPerBar, rejecting unsupported values', () => {
    const proj = makeTestProject([baseTrack])
    let state = projectReducer(initialProjectsState, {
      type: 'UPSERT_PROJECT',
      project: proj,
    })

    const rejected = projectReducer(state, {
      type: 'SET_TIME_SIGNATURE',
      projectId: proj.id,
      timeSignature: { numerator: 11, denominator: 8 },
      now: 4_000,
    })
    assert.deepEqual(rejected.projects[proj.id].timeSignature, { numerator: 4, denominator: 4 })

    state = projectReducer(state, {
      type: 'SET_TIME_SIGNATURE',
      projectId: proj.id,
      timeSignature: { numerator: 3, denominator: 4 },
      now: 4_100,
    })
    assert.deepEqual(state.projects[proj.id].timeSignature, { numerator: 3, denominator: 4 })
    const pat = state.projects[proj.id].tracks[0].clips[0].pattern
    assert.ok(pat)
    assert.equal(pat.stepsPerBar, 12)
    assert.equal(pat.rows[0].steps.length, 12)
  })
})

describe('Phase 7B: Clip split, move, paste & audio sourceOffsetSec scheduling', () => {
  it('splits audio clip non-destructively with sourceOffsetSec, sourceTotalDurationSec, and waveform ratios', () => {
    const audioClip: Clip = {
      id: 'clip-aud-1',
      kind: 'audio',
      name: 'Vocal Take',
      startTick: 0,
      durationTicks: 1920,
      assetId: 'asset:rec:v1',
      durationSec: 2.0,
      recordedBpm: 120,
    }
    const idFactory = makeSeqIdFactory('split')
    const split = splitClipAtTick(audioClip, 960, 120, idFactory)
    assert.ok(split)
    const [left, right] = split

    assert.equal(left.assetId, 'asset:rec:v1')
    assert.equal(right.assetId, 'asset:rec:v1')
    assert.equal(left.startTick, 0)
    assert.equal(left.durationTicks, 960)
    assert.equal(left.sourceOffsetSec, 0)
    assert.equal(left.sourceTotalDurationSec, 2.0)
    assert.ok(Math.abs((left.durationSec ?? 0) - 1.0) < 1e-6)

    assert.notEqual(right.id, left.id)
    assert.equal(right.startTick, 960)
    assert.equal(right.durationTicks, 960)
    assert.ok(Math.abs((right.sourceOffsetSec ?? 0) - 1.0) < 1e-6)
    assert.equal(right.sourceTotalDurationSec, 2.0)
    assert.ok(Math.abs((right.durationSec ?? 0) - 1.0) < 1e-6)

    const leftRange = getAudioClipWaveformRange(left, 120)
    const rightRange = getAudioClipWaveformRange(right, 120)
    assert.ok(Math.abs(leftRange.startRatio - 0) < 1e-6)
    assert.ok(Math.abs(leftRange.endRatio - 0.5) < 1e-6)
    assert.ok(Math.abs(rightRange.startRatio - 0.5) < 1e-6)
    assert.ok(Math.abs(rightRange.endRatio - 1.0) < 1e-6)

    // Scheduler adds sourceOffsetSec on trigger and mid-clip seek
    const audioTrack: Track = {
      id: 'tr-aud',
      name: 'Vocal',
      kind: 'audio',
      color: '#38bdf8',
      volume: 0.8,
      pan: 0,
      muted: false,
      solo: false,
      armed: false,
      fx: { fxEnabled: false, autoPitchEnabled: false },
      clips: [right],
    }
    const proj = makeTestProject([audioTrack], { numerator: 4, denominator: 4 }, 120)
    const startEv = collectScheduledEvents(proj, 960, 1440, {
      bpm: 120,
      metronomeEnabled: false,
    }).find((e): e is AudioScheduledEvent => e.kind === 'audio')
    assert.ok(startEv)
    assert.ok(Math.abs(startEv.audioOffsetSec - 1.0) < 1e-6)

    const midEv = collectScheduledEvents(proj, 1440, 1920, {
      bpm: 120,
      metronomeEnabled: false,
      includeMidClipAudio: true,
    }).find((e): e is AudioScheduledEvent => e.kind === 'audio')
    assert.ok(midEv)
    assert.ok(Math.abs(midEv.audioOffsetSec - 1.5) < 1e-6)

    // Persistence sanitize & fork preserve sourceOffsetSec / sourceTotalDurationSec
    const sanitized = sanitizeProject(proj)
    assert.ok(sanitized)
    assert.ok(Math.abs((sanitized.tracks[0].clips[0].sourceOffsetSec ?? 0) - 1.0) < 1e-6)
    assert.equal(sanitized.tracks[0].clips[0].sourceTotalDurationSec, 2.0)

    const forked = forkProject(proj, 5_000)
    assert.ok(Math.abs((forked.tracks[0].clips[0].sourceOffsetSec ?? 0) - 1.0) < 1e-6)
    assert.equal(forked.tracks[0].clips[0].sourceTotalDurationSec, 2.0)
  })

  it('splits MIDI clip including straddling notes with trimmed left and shifted right new IDs', () => {
    const midiClip: Clip = {
      id: 'clip-midi-1',
      kind: 'midi',
      name: 'Lead',
      startTick: 480,
      durationTicks: 1920,
      assetId: null,
      notes: [
        { id: 'n1', startTick: 0, durationTicks: 240, pitch: 60, velocity: 0.8 },
        { id: 'n2', startTick: 360, durationTicks: 480, pitch: 64, velocity: 0.85 }, // straddles relCut=480 (360..840)
        { id: 'n3', startTick: 960, durationTicks: 240, pitch: 67, velocity: 0.9 },
      ],
    }

    const split = splitClipAtTick(midiClip, 960, 120, makeSeqIdFactory('m'))
    assert.ok(split)
    const [left, right] = split

    assert.equal(left.durationTicks, 480)
    assert.equal(left.notes?.length, 2)
    assert.equal(left.notes?.[0].durationTicks, 240)
    assert.equal(left.notes?.[1].startTick, 360)
    assert.equal(left.notes?.[1].durationTicks, 120)

    assert.equal(right.startTick, 960)
    assert.equal(right.durationTicks, 1440)
    assert.equal(right.notes?.length, 2)
    assert.equal(right.notes?.[0].startTick, 0)
    assert.equal(right.notes?.[0].durationTicks, 360)
    assert.notEqual(right.notes?.[0].id, 'n2')
    assert.equal(right.notes?.[1].startTick, 480)
    assert.equal(right.notes?.[1].durationTicks, 240)
    assert.notEqual(right.notes?.[1].id, 'n3')
  })

  it('splits Pattern clip with deep copy and rejects out-of-range splitTick', () => {
    const patClip: Clip = {
      id: 'clip-pat-1',
      kind: 'pattern',
      name: 'Drums',
      startTick: 0,
      durationTicks: 1920,
      assetId: null,
      pattern: createDefaultStepPattern(16),
    }

    assert.equal(splitClipAtTick(patClip, 0, 120, makeSeqIdFactory('p')), null)
    assert.equal(splitClipAtTick(patClip, MIN_CLIP_TICKS - 1, 120, makeSeqIdFactory('p')), null)
    assert.equal(splitClipAtTick(patClip, 1920 - MIN_CLIP_TICKS + 1, 120, makeSeqIdFactory('p')), null)

    const split = splitClipAtTick(patClip, 960, 120, makeSeqIdFactory('p'))
    assert.ok(split)
    const [left, right] = split
    assert.equal(left.durationTicks, 960)
    assert.equal(right.startTick, 960)
    assert.equal(right.durationTicks, 960)
    assert.notEqual(left.pattern, right.pattern)
    assert.notEqual(left.pattern?.rows[0].steps, right.pattern?.rows[0].steps)
  })

  it('clamps moveClipToTick and deep-clones clip & note IDs on cloneClipForPaste', () => {
    const clip: Clip = {
      id: 'clip-orig',
      kind: 'midi',
      name: 'Chords',
      startTick: 480,
      durationTicks: 1920,
      assetId: null,
      notes: [{ id: 'note-orig', startTick: 0, durationTicks: 480, pitch: 60 }],
    }

    assert.equal(moveClipToTick(clip, -500, 120).startTick, 0)
    assert.equal(moveClipToTick(clip, MAX_PROJECT_TICKS + 1000, 120).startTick, MAX_PROJECT_TICKS - 1920)
    assert.equal(moveClipToTick(clip, 1920, 120).startTick, 1920)

    const pasted = cloneClipForPaste(clip, 3840, makeSeqIdFactory('paste'))
    assert.notEqual(pasted.id, clip.id)
    assert.equal(pasted.startTick, 3840)
    assert.equal(pasted.notes?.length, 1)
    assert.notEqual(pasted.notes?.[0].id, 'note-orig')
  })
})

describe('Phase 7B: Per-track MIDI export & export filename track suffix', () => {
  it('exports only the specified track via onlyTrackId regardless of mute/solo', () => {
    const midiTrackA: Track = {
      id: 'tr-midi-a',
      name: 'Lead',
      kind: 'midi',
      color: '#34d399',
      volume: 0.8,
      pan: 0,
      muted: true, // muted, yet must export when explicitly targeted by onlyTrackId
      solo: false,
      armed: false,
      fx: { fxEnabled: false, autoPitchEnabled: false },
      clips: [
        {
          id: 'c-a',
          kind: 'midi',
          name: 'Lead Clip',
          startTick: 0,
          durationTicks: PPQ * 2,
          assetId: null,
          notes: [{ id: 'na1', startTick: 0, durationTicks: PPQ, pitch: 64 }],
        },
      ],
    }
    const midiTrackB: Track = {
      id: 'tr-midi-b',
      name: 'Bass',
      kind: 'midi',
      color: '#60a5fa',
      volume: 0.8,
      pan: 0,
      muted: false,
      solo: true,
      armed: false,
      fx: { fxEnabled: false, autoPitchEnabled: false },
      clips: [
        {
          id: 'c-b',
          kind: 'midi',
          name: 'Bass Clip',
          startTick: 0,
          durationTicks: PPQ * 2,
          assetId: null,
          notes: [{ id: 'nb1', startTick: 0, durationTicks: PPQ, pitch: 40 }],
        },
      ],
    }
    const audioTrack: Track = {
      id: 'tr-aud',
      name: 'Vocal',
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

    const project = makeTestProject([midiTrackA, midiTrackB, audioTrack])

    // OnlyTrackId targets muted midiTrackA -> Track 0 + Track 1 = 2 tracks
    const singleSmf = exportProjectToMidi(project, { onlyTrackId: 'tr-midi-a' })
    assert.equal(readUint16BE(singleSmf, 10), 2)
    const decodedText = new TextDecoder().decode(singleSmf)
    assert.ok(decodedText.includes('Lead'))
    assert.ok(!decodedText.includes('Bass'))

    // Audio track yields meta track only (1 track)
    const audioSmf = exportProjectToMidi(project, { onlyTrackId: 'tr-aud' })
    assert.equal(readUint16BE(audioSmf, 10), 1)
  })

  it('appends sanitized track name suffix in buildExportFilename when provided', () => {
    assert.equal(
      buildExportFilename('Midnight Groove', 118, 'wav', 'Vocal Chop'),
      'Midnight_Groove_Vocal_Chop_118bpm.wav',
    )
    assert.equal(
      buildExportFilename('Midnight Groove', 118, 'mp3', 'Drum/Kit:909'),
      'Midnight_Groove_Drum_Kit_909_118bpm.mp3',
    )
    assert.equal(
      buildExportFilename('Midnight Groove', 118, 'mid', '   '),
      'Midnight_Groove_118bpm.mid',
    )
  })

  it('computes identical full-song endTick from project.tracks for aligned stem export', () => {
    const shortTrack: Track = {
      id: 'tr-short',
      name: 'Short Intro',
      kind: 'midi',
      color: '#38bdf8',
      volume: 0.8,
      pan: 0,
      muted: false,
      solo: false,
      armed: false,
      fx: { fxEnabled: false, autoPitchEnabled: false },
      clips: [
        {
          id: 'clip-short',
          kind: 'midi',
          name: 'Intro',
          startTick: 0,
          durationTicks: 1920,
          assetId: null,
          notes: [],
        },
      ],
    }
    const longTrack: Track = {
      id: 'tr-long',
      name: 'Full Drums',
      kind: 'midi',
      color: '#f59e0b',
      volume: 0.8,
      pan: 0,
      muted: false,
      solo: false,
      armed: false,
      fx: { fxEnabled: false, autoPitchEnabled: false },
      clips: [
        {
          id: 'clip-long',
          kind: 'midi',
          name: 'Main',
          startTick: 0,
          durationTicks: 7680,
          assetId: null,
          notes: [],
        },
      ],
    }
    const project = makeTestProject([shortTrack, longTrack])
    assert.equal(computeProjectEndTick(project, 120, project.tracks), 7680)
    assert.equal(computeProjectEndTick(project, 120, [shortTrack]), 1920)
  })
})

describe('Phase 8: Clip rename & per-project Undo/Redo history', () => {
  it('handles RENAME_CLIP with trim, 64-char limit, and ignores blank names', () => {
    const track: Track = {
      id: 'tr-voc',
      name: 'Vocal',
      kind: 'audio',
      color: '#38bdf8',
      volume: 0.85,
      pan: 0,
      muted: false,
      solo: false,
      armed: false,
      fx: { fxEnabled: false, autoPitchEnabled: false },
      clips: [
        {
          id: 'clip-1',
          kind: 'audio',
          name: 'Recording 1',
          startTick: 0,
          durationTicks: 1920,
          assetId: 'asset-1',
        },
        {
          id: 'clip-2',
          kind: 'audio',
          name: 'Recording 2',
          startTick: 1920,
          durationTicks: 1920,
          assetId: 'asset-2',
        },
      ],
    }

    const proj = makeTestProject([track])
    let state = projectReducer(initialProjectsState, {
      type: 'UPSERT_PROJECT',
      project: proj,
    })

    // Blank name is ignored
    const afterBlank = projectReducer(state, {
      type: 'RENAME_CLIP',
      projectId: proj.id,
      trackId: track.id,
      clipId: 'clip-1',
      name: '   ',
      now: 2_000,
    })
    assert.equal(afterBlank.projects[proj.id].tracks[0].clips[0].name, 'Recording 1')

    // Valid rename trims and leaves sibling clips untouched
    state = projectReducer(state, {
      type: 'RENAME_CLIP',
      projectId: proj.id,
      trackId: track.id,
      clipId: 'clip-1',
      name: '  サビ ボーカル Take2  ',
      now: 2_100,
    })
    assert.equal(state.projects[proj.id].tracks[0].clips[0].name, 'サビ ボーカル Take2')
    assert.equal(state.projects[proj.id].tracks[0].clips[1].name, 'Recording 2')

    // Caps at 64 chars
    state = projectReducer(state, {
      type: 'RENAME_CLIP',
      projectId: proj.id,
      trackId: track.id,
      clipId: 'clip-1',
      name: 'Z'.repeat(80),
      now: 2_200,
    })
    assert.equal(state.projects[proj.id].tracks[0].clips[0].name.length, 64)
  })

  it('enforces 30-step cap, clears Redo on new edit, and isolates Undo/Redo per project', () => {
    const makeProjWithBpm = (id: string, bpm: number): Project => ({
      ...makeTestProject([], { numerator: 4, denominator: 4 }, bpm),
      id,
    })

    // 1. Cap at MAX_UNDO_STEPS (30)
    let history = EMPTY_UNDO_HISTORY
    for (let i = 0; i < MAX_UNDO_STEPS + 5; i++) {
      history = pushUndoSnapshot(history, 'proj-a', makeProjWithBpm('proj-a', 80 + i))
    }
    assert.equal(history['proj-a'].past.length, MAX_UNDO_STEPS)
    assert.equal(history['proj-a'].past[0].bpm, 85) // oldest 5 dropped

    // 2. Per-project isolation
    history = pushUndoSnapshot(history, 'proj-b', makeProjWithBpm('proj-b', 100))
    assert.equal(canUndoProject(history, 'proj-a'), true)
    assert.equal(canUndoProject(history, 'proj-b'), true)
    assert.equal(canRedoProject(history, 'proj-a'), false)

    // Pop undo on proj-a does not mutate proj-b
    const undoA = popUndo(history, 'proj-a', makeProjWithBpm('proj-a', 140))
    assert.equal(undoA.restored?.bpm, 80 + MAX_UNDO_STEPS + 4)
    assert.equal(canRedoProject(undoA.history, 'proj-a'), true)
    assert.equal(undoA.history['proj-b'].past.length, 1)
    assert.equal(canRedoProject(undoA.history, 'proj-b'), false)

    // Redo on proj-a restores 140
    const redoA = popRedo(undoA.history, 'proj-a', undoA.restored!)
    assert.equal(redoA.restored?.bpm, 140)
    assert.equal(canRedoProject(redoA.history, 'proj-a'), false)

    // 3. New edit after undo discards Redo stack
    const undoAgain = popUndo(redoA.history, 'proj-a', makeProjWithBpm('proj-a', 140))
    assert.equal(canRedoProject(undoAgain.history, 'proj-a'), true)
    const afterBranchEdit = pushUndoSnapshot(
      undoAgain.history,
      'proj-a',
      undoAgain.restored!,
    )
    assert.equal(canRedoProject(afterBranchEdit, 'proj-a'), false)

    // 4. Reducer integration: edit -> UNDO_PROJECT -> REDO_PROJECT
    const projA = makeProjWithBpm('proj-a', 120)
    const projB = makeProjWithBpm('proj-b', 95)
    let state = projectReducer(initialProjectsState, { type: 'UPSERT_PROJECT', project: projA })
    state = projectReducer(state, { type: 'UPSERT_PROJECT', project: projB })
    state = projectReducer(state, { type: 'SET_BPM', projectId: 'proj-a', bpm: 132, now: 3_000 })
    state = projectReducer(state, { type: 'SET_BPM', projectId: 'proj-b', bpm: 110, now: 3_100 })

    state = projectReducer(state, { type: 'UNDO_PROJECT', projectId: 'proj-a', now: 3_200 })
    assert.equal(state.projects['proj-a'].bpm, 120)
    assert.equal(state.projects['proj-b'].bpm, 110)

    state = projectReducer(state, { type: 'REDO_PROJECT', projectId: 'proj-a', now: 3_300 })
    assert.equal(state.projects['proj-a'].bpm, 132)
    assert.equal(state.projects['proj-b'].bpm, 110)
  })
})

describe('DAW QOL: computeMagneticDragTick priority, free micro-positioning & clamping', () => {
  // At pxPerBeat = 80 and PPQ = 480: 1px = 6 ticks.
  // Playhead ±10px = ±60 ticks, clip-edge ±8px = ±48 ticks, grid ±5px = ±30 ticks.
  const pxPerBeat = 80
  const ts44: TimeSignature = { numerator: 4, denominator: 4 }

  it('snaps clip left edge and right edge to playhead with highest priority over sibling & grid', () => {
    // Left edge near playhead (1000), while sibling ends at 1005 and beat grid is at 960
    const leftSnap = computeMagneticDragTick({
      rawTick: 1054, // +9px from playhead 1000 (within ±10px)
      effectiveDurationTicks: 960,
      pxPerBeat,
      playheadTick: 1000,
      siblingClips: [{ startTick: 0, endTick: 1005 }],
      timeSignature: ts44,
      magneticEnabled: true,
    })
    assert.deepEqual(leftSnap, {
      tick: 1000,
      snappedKind: 'playhead',
      guideTick: 1000,
    })

    // Right edge near playhead (2000) -> clip duration 960 -> right-aligned start is 1040
    const rightSnap = computeMagneticDragTick({
      rawTick: 1000, // right edge at 1960, -40 ticks = -6.67px from playhead 2000
      effectiveDurationTicks: 960,
      pxPerBeat,
      playheadTick: 2000,
      siblingClips: [{ startTick: 0, endTick: 995 }],
      timeSignature: ts44,
      magneticEnabled: true,
    })
    assert.deepEqual(rightSnap, {
      tick: 1040,
      snappedKind: 'playhead',
      guideTick: 2000,
    })
  })

  it('snaps gaplessly to sibling clip edges (±8px) with priority over beat grid', () => {
    // Sibling ends at 1900 (20 ticks from bar 2 at 1920); rawTick = 1918 is within ±8px of sibling AND ±5px of beat 1920
    const abuttingRight = computeMagneticDragTick({
      rawTick: 1918,
      effectiveDurationTicks: 480,
      pxPerBeat,
      playheadTick: 0,
      siblingClips: [{ startTick: 960, endTick: 1900 }],
      timeSignature: ts44,
      magneticEnabled: true,
    })
    assert.deepEqual(abuttingRight, {
      tick: 1900,
      snappedKind: 'clip-edge',
      guideTick: 1900,
    })

    // Right edge of dragged clip (dur 480) abuts sibling start (2500) -> start = 2020
    const abuttingLeft = computeMagneticDragTick({
      rawTick: 2062, // +42 ticks = +7px from 2020 (within ±8px)
      effectiveDurationTicks: 480,
      pxPerBeat,
      playheadTick: 0,
      siblingClips: [{ startTick: 2500, endTick: 3500 }],
      timeSignature: ts44,
      magneticEnabled: true,
    })
    assert.deepEqual(abuttingLeft, {
      tick: 2020,
      snappedKind: 'clip-edge',
      guideTick: 2500,
    })
  })

  it('applies light grid snap (±5px) and allows unrounded pixel-precise positioning outside thresholds', () => {
    // Within ±5px (±30 ticks) of beat 960 -> snaps to grid
    const nearBeat = computeMagneticDragTick({
      rawTick: 984, // +4px from 960
      effectiveDurationTicks: 960,
      pxPerBeat,
      playheadTick: 0,
      siblingClips: [],
      timeSignature: ts44,
      magneticEnabled: true,
    })
    assert.deepEqual(nearBeat, {
      tick: 960,
      snappedKind: 'grid',
      guideTick: 960,
    })

    // Outside ±5px (e.g. 697 ticks, NOT rounded to 1/16 = 720) -> free pixel positioning
    const freeMicro = computeMagneticDragTick({
      rawTick: 697,
      effectiveDurationTicks: 960,
      pxPerBeat,
      playheadTick: 0,
      siblingClips: [],
      timeSignature: ts44,
      magneticEnabled: true,
    })
    assert.deepEqual(freeMicro, {
      tick: 697,
      snappedKind: 'none',
      guideTick: null,
    })

    // Works with 6/8 time signature (beat = 240 ticks)
    const nearBeat68 = computeMagneticDragTick({
      rawTick: 738, // +3px from beat 720
      effectiveDurationTicks: 480,
      pxPerBeat,
      playheadTick: 0,
      siblingClips: [],
      timeSignature: { numerator: 6, denominator: 8 },
      magneticEnabled: true,
    })
    assert.deepEqual(nearBeat68, {
      tick: 720,
      snappedKind: 'grid',
      guideTick: 720,
    })
  })

  it('disables all snapping when magneticEnabled is false and clamps out-of-range ticks', () => {
    // Shift held right next to playhead & beat grid
    const shiftFree = computeMagneticDragTick({
      rawTick: 962,
      effectiveDurationTicks: 960,
      pxPerBeat,
      playheadTick: 960,
      siblingClips: [{ startTick: 0, endTick: 960 }],
      timeSignature: ts44,
      magneticEnabled: false,
    })
    assert.deepEqual(shiftFree, {
      tick: 962,
      snappedKind: 'none',
      guideTick: null,
    })

    // Negative clamp to 0
    const negClamp = computeMagneticDragTick({
      rawTick: -300,
      effectiveDurationTicks: 960,
      pxPerBeat,
      playheadTick: 5000,
      siblingClips: [],
      timeSignature: ts44,
      magneticEnabled: false,
    })
    assert.equal(negClamp.tick, 0)
    assert.equal(negClamp.snappedKind, 'none')

    // Upper clamp to MAX_PROJECT_TICKS - effectiveDurationTicks
    const upperClamp = computeMagneticDragTick({
      rawTick: MAX_PROJECT_TICKS + 5000,
      effectiveDurationTicks: 1920,
      pxPerBeat,
      playheadTick: 0,
      siblingClips: [],
      timeSignature: ts44,
      magneticEnabled: false,
    })
    assert.equal(upperClamp.tick, MAX_PROJECT_TICKS - 1920)
    assert.equal(upperClamp.snappedKind, 'none')
  })
})

describe('DAW QOL: studioLayoutStore clamping, persistence & safe fallback', () => {
  it('enforces static and dynamic viewport clamp bounds for all layout dimensions', () => {
    // Dock height: 180..560, dynamically capped at floor(vh * 0.68)
    assert.equal(clampDockHeightPx(100, 900), 180)
    assert.equal(clampDockHeightPx(700, 900), 560)
    assert.equal(clampDockHeightPx(500, 600), Math.floor(600 * 0.68)) // 408px

    // Drawer width: 260..540, dynamically leaving >=320px for timeline
    assert.equal(clampDrawerWidthPx(120, 1440), 260)
    assert.equal(clampDrawerWidthPx(800, 1440), 540)
    assert.equal(clampDrawerWidthPx(500, 720), 400) // 720 - 320 = 400px
    assert.equal(clampDrawerWidthPx(500, 500), 260) // never below minimum 260

    // Track header width: 180..360
    assert.equal(clampTrackHeaderWidthPx(100), 180)
    assert.equal(clampTrackHeaderWidthPx(280), 280)
    assert.equal(clampTrackHeaderWidthPx(500), 360)

    // Track row height: 64..140
    assert.equal(clampTrackRowHeightPx(20), 64)
    assert.equal(clampTrackRowHeightPx(104), 104)
    assert.equal(clampTrackRowHeightPx(300), 140)

    // Mobile sheet height dvh: 36..74
    assert.equal(clampMobileSheetHeightDvh(10), 36)
    assert.equal(clampMobileSheetHeightDvh(62), 62)
    assert.equal(clampMobileSheetHeightDvh(95), 74)
  })

  it('persists, restores, sanitizes corrupt data, and tolerates storage write failures', () => {
    const map = new Map<string, string>()
    const memStorage: StorageLike = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => {
        map.set(k, v)
      },
      removeItem: (k) => {
        map.delete(k)
      },
    }

    assert.deepEqual(loadStudioLayout(memStorage), DEFAULT_STUDIO_LAYOUT)

    const saved = saveStudioLayout(
      {
        dockHeightPx: 999,
        drawerWidthPx: 100,
        trackHeaderWidthPx: 320,
        trackRowHeightPx: null,
        mobileSheetHeightDvh: 88,
      },
      memStorage,
      { width: 1440, height: 900 },
    )
    assert.deepEqual(saved, {
      dockHeightPx: 560,
      drawerWidthPx: 260,
      trackHeaderWidthPx: 320,
      trackRowHeightPx: null,
      mobileSheetHeightDvh: 74,
    })

    const restored = loadStudioLayout(memStorage, { width: 1440, height: 900 })
    assert.deepEqual(restored, saved)

    // Corrupt JSON recovers cleanly
    map.set(STUDIO_LAYOUT_STORAGE_KEY, '{broken json')
    assert.deepEqual(loadStudioLayout(memStorage), {
      ...DEFAULT_STUDIO_LAYOUT,
      mobileSheetHeightDvh: DEFAULT_MOBILE_SHEET_HEIGHT_DVH,
    })

    // Throwing storage never crashes save or load
    const throwingStorage: StorageLike = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    }
    assert.deepEqual(loadStudioLayout(throwingStorage), DEFAULT_STUDIO_LAYOUT)
    const fallbackSaved = saveStudioLayout(
      {
        dockHeightPx: 300,
        drawerWidthPx: 400,
        trackHeaderWidthPx: 260,
        trackRowHeightPx: 100,
        mobileSheetHeightDvh: 50,
      },
      throwingStorage,
    )
    assert.equal(fallbackSaved.dockHeightPx, 300)
  })
})

describe('Long WAV regression: right-shift room & high-res peaks', () => {
  it('allows shifting a 300s audio clip right to leave leading blank space', () => {
    const durationSec = 300
    const durationTicks = durationSec * 2 * 480 // 120 BPM
    const longClip: Clip = {
      id: 'long-wav-1',
      kind: 'audio',
      name: 'Long Stem',
      startTick: 0,
      durationTicks,
      durationSec,
      sourceOffsetSec: 0,
      sourceTotalDurationSec: durationSec,
      assetId: 'asset-long-wav-1',
    }
    const targetTick = 7680 // 4 bars at 4/4

    assert.equal(moveClipToTick(longClip, targetTick, 120).startTick, targetTick)

    const dragged = computeMagneticDragTick({
      rawTick: targetTick,
      effectiveDurationTicks: durationTicks,
      pxPerBeat: 40,
      playheadTick: 0,
      siblingClips: [],
      timeSignature: { numerator: 4, denominator: 4 },
      magneticEnabled: false,
    })
    assert.equal(dragged.tick, targetTick)
  })

  it('generates 2048 normalized peak bins for long audio', () => {
    assert.equal(MAX_PEAK_BINS, 2048)
    const sampleCount = 4096
    const samples = new Float32Array(sampleCount)
    for (let i = 0; i < sampleCount; i++) {
      samples[i] = i === 2048 ? 0.5 : 0.25 * Math.sin(i / 10)
    }
    const peaks = computePeaksFromSamples(samples, 2048)
    assert.equal(peaks.length, 2048)
    assert.equal(Math.max(...peaks), 1)
    assert.ok(peaks.every((p) => Number.isFinite(p) && p >= 0 && p <= 1))
  })
})
