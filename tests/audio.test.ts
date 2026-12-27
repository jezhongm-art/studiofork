import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createStereoMeterTap,
  disconnectMeterTap,
  METER_CLIP_THRESHOLD,
  readMonoMeterLevel,
  readStereoMeterLevel,
  ZERO_METER_LEVEL,
  type MeterAnalyserLike,
  type MeterNodeLike,
} from '../src/audio/meterAnalyser.ts'
import { computePeaksFromSamples } from '../src/audio/peaks.ts'
import { collectScheduledEvents } from '../src/audio/scheduler.ts'
import {
  computeLatencyCompensation,
  computeMaxRecordingSamples,
  computePeaksFromInt16Chunks,
  createWavHeader,
  float32ToInt16,
  MAX_RECORDING_BYTES,
  trimInt16Chunks,
  WAV_HEADER_BYTES,
} from '../src/audio/wavCodec.ts'
import { forkProject } from '../src/domain/fork.ts'
import { createDefaultStepPattern } from '../src/domain/seedProjects.ts'
import { TICKS_PER_BAR, TICKS_PER_SIXTEENTH, ticksToSeconds } from '../src/domain/timebase.ts'
import {
  collectReferencedAssetIds,
  DEFAULT_GC_GRACE_MS,
  selectOrphanRecAssets,
} from '../src/storage/assetGc.ts'
import { MIN_CLIP_TICKS, PPQ, type Project, type RecordingAssetMeta } from '../src/types/studio.ts'

function makeTestProject(overrides?: Partial<Project>): Project {
  return {
    id: 'test-proj',
    title: 'Test Project',
    bpm: 120,
    timeSignature: { numerator: 4, denominator: 4 },
    loop: { enabled: true, startTick: 0, endTick: 2 * TICKS_PER_BAR },
    isSeedDemo: false,
    forkedFromId: null,
    forkedFromTitle: null,
    forkedAt: null,
    createdAt: 0,
    updatedAt: 0,
    tracks: [
      {
        id: 't-drum',
        name: 'Drums',
        kind: 'drum',
        color: '#f59e0b',
        volume: 0.85,
        pan: 0,
        muted: false,
        solo: false,
        armed: false,
        fx: { fxEnabled: false, autoPitchEnabled: false },
        clips: [
          {
            id: 'c-pat',
            kind: 'pattern',
            name: 'Beat',
            startTick: 0,
            durationTicks: 2 * TICKS_PER_BAR,
            assetId: null,
            pattern: createDefaultStepPattern(),
          },
        ],
      },
      {
        id: 't-midi',
        name: 'Synth',
        kind: 'midi',
        color: '#34d399',
        volume: 0.8,
        pan: 0,
        muted: false,
        solo: false,
        armed: false,
        fx: { fxEnabled: false, autoPitchEnabled: false },
        clips: [
          {
            id: 'c-midi',
            kind: 'midi',
            name: 'Lead',
            startTick: 0,
            durationTicks: TICKS_PER_BAR,
            assetId: null,
            notes: [
              { startTick: 0, durationTicks: PPQ, pitch: 60, velocity: 0.9 },
              { startTick: 3 * PPQ, durationTicks: 2 * PPQ, pitch: 67 },
            ],
          },
        ],
      },
      {
        id: 't-audio-loop',
        name: 'Loop',
        kind: 'audio',
        color: '#38bdf8',
        volume: 0.8,
        pan: 0,
        muted: false,
        solo: false,
        armed: false,
        fx: { fxEnabled: false, autoPitchEnabled: false },
        clips: [
          {
            id: 'c-loop',
            kind: 'audio',
            name: 'Sub Loop',
            startTick: 0,
            durationTicks: 2 * TICKS_PER_BAR,
            assetId: 'asset:loop:bass-sub-v1',
            sourceBpm: 120,
          },
        ],
      },
      {
        id: 't-audio-rec',
        name: 'Vocal',
        kind: 'audio',
        color: '#fb7185',
        volume: 0.8,
        pan: 0,
        muted: false,
        solo: false,
        armed: false,
        fx: { fxEnabled: false, autoPitchEnabled: false },
        clips: [
          {
            id: 'c-rec',
            kind: 'audio',
            name: 'Take 1',
            startTick: PPQ,
            durationTicks: 2 * PPQ,
            assetId: 'asset:rec:take-1',
            durationSec: 2.0,
            recordedBpm: 120,
          },
        ],
      },
    ],
    ...overrides,
  }
}

describe('scheduler', () => {
  it('emits metronome beats with accent on beat 1 and omits when disabled', () => {
    const project = makeTestProject()
    const enabledEvents = collectScheduledEvents(project, 0, TICKS_PER_BAR, {
      bpm: 120,
      metronomeEnabled: true,
    }).filter((e) => e.kind === 'metronome')

    assert.equal(enabledEvents.length, 4)
    assert.deepEqual(
      enabledEvents.map((e) => ({ tick: e.tick, isAccent: e.isAccent })),
      [
        { tick: 0, isAccent: true },
        { tick: PPQ, isAccent: false },
        { tick: 2 * PPQ, isAccent: false },
        { tick: 3 * PPQ, isAccent: false },
      ],
    )

    const disabledEvents = collectScheduledEvents(project, 0, TICKS_PER_BAR, {
      bpm: 120,
      metronomeEnabled: false,
    }).filter((e) => e.kind === 'metronome')
    assert.equal(disabledEvents.length, 0)
  })

  it('loops 16-step pattern clips cleanly across bar boundaries', () => {
    const project = makeTestProject()
    const bar2Events = collectScheduledEvents(
      project,
      TICKS_PER_BAR,
      TICKS_PER_BAR + TICKS_PER_SIXTEENTH,
      { bpm: 120, metronomeEnabled: false },
    ).filter((e) => e.kind === 'drum')

    // Bar 2 step 0 matches default pattern step 0 (Kick + Hi-Hat)
    assert.equal(bar2Events.length, 2)
    assert.deepEqual(
      bar2Events.map((e) => e.rowLabel),
      ['Kick', 'Hi-Hat'],
    )
    assert.equal(bar2Events[0].stepIndex, 0)
  })

  it('clamps MIDI note duration to clip end and defaults velocity', () => {
    const project = makeTestProject()
    const midiEvents = collectScheduledEvents(project, 0, TICKS_PER_BAR, {
      bpm: 120,
      metronomeEnabled: false,
    }).filter((e) => e.kind === 'midi')

    assert.equal(midiEvents.length, 2)
    assert.equal(midiEvents[0].pitch, 60)
    assert.equal(midiEvents[0].velocity, 0.9)
    assert.equal(midiEvents[0].durationTicks, PPQ)
    // Second note starts at beat 4 with duration 2 beats, clamped to 1 beat at clip end
    assert.equal(midiEvents[1].pitch, 67)
    assert.equal(midiEvents[1].velocity, 0.8)
    assert.equal(midiEvents[1].durationTicks, PPQ)
  })

  it('handles mid-clip seek offsetSec and playbackRate separation for loops vs recordings', () => {
    const project = makeTestProject({ bpm: 180 })
    const events = collectScheduledEvents(project, 2 * PPQ, 2 * PPQ + 120, {
      bpm: 180,
      metronomeEnabled: false,
      includeMidClipAudio: true,
    }).filter((e) => e.kind === 'audio')

    const loopEvt = events.find((e) => e.clipId === 'c-loop')
    const recEvt = events.find((e) => e.clipId === 'c-rec')
    assert.ok(loopEvt)
    assert.ok(recEvt)

    // Loop sourceBpm=120 at project bpm=180 => playbackRate=1.5
    assert.equal(loopEvt.playbackRate, 1.5)
    assert.ok(Math.abs(loopEvt.audioOffsetSec - ticksToSeconds(2 * PPQ, 180) * 1.5) < 1e-6)

    // Recorded clip keeps playbackRate=1.0
    assert.equal(recEvt.playbackRate, 1.0)
    assert.ok(Math.abs(recEvt.audioOffsetSec - ticksToSeconds(PPQ, 180)) < 1e-6)
  })

  it('wraps lookahead windows across loop boundary and disables wrap while recording', () => {
    const project = makeTestProject({
      loop: { enabled: true, startTick: 0, endTick: TICKS_PER_BAR },
    })
    const wrapped = collectScheduledEvents(project, TICKS_PER_BAR - 60, TICKS_PER_BAR + 60, {
      bpm: 120,
      metronomeEnabled: true,
    })
    const wrappedBeat = wrapped.find((e) => e.kind === 'metronome')
    assert.ok(wrappedBeat)
    assert.equal(wrappedBeat.tick, 0)
    assert.equal(wrappedBeat.offsetTicks, 60)
    assert.equal(wrappedBeat.isAccent, true)

    const recording = collectScheduledEvents(project, TICKS_PER_BAR - 60, TICKS_PER_BAR + 60, {
      bpm: 120,
      metronomeEnabled: true,
      isRecording: true,
    })
    const recBeat = recording.find((e) => e.kind === 'metronome')
    assert.ok(recBeat)
    assert.equal(recBeat.tick, TICKS_PER_BAR)
  })

  it('excludes muted and non-soloed tracks', () => {
    const base = makeTestProject()
    const soloProject = makeTestProject({
      tracks: base.tracks.map((t) => ({ ...t, solo: t.id === 't-midi' })),
    })
    const events = collectScheduledEvents(soloProject, 0, TICKS_PER_BAR, {
      bpm: 120,
      metronomeEnabled: false,
    })
    assert.ok(events.length > 0)
    assert.ok(events.every((e) => e.kind === 'midi' && e.trackId === 't-midi'))
  })
})

describe('peaks', () => {
  it('handles empty input, silence, full-scale, and non-finite values safely', () => {
    assert.deepEqual(computePeaksFromSamples([]), [])
    assert.deepEqual(computePeaksFromSamples(new Float32Array([0, 0, 0, 0]), 4), [0, 0, 0, 0])

    const peaks = computePeaksFromSamples(
      new Float32Array([0.25, -0.5, Number.NaN, 1.0, Number.POSITIVE_INFINITY, -0.25]),
      3,
    )
    assert.equal(peaks.length, 3)
    assert.ok(peaks.every((v) => v >= 0 && v <= 1))
    assert.equal(peaks[0], 0.5)
    assert.equal(peaks[1], 1.0)
    assert.equal(peaks[2], 0.25)
  })

  it('respects target bin count and normalizes relative to max peak', () => {
    const samples = new Float32Array(100)
    samples[10] = 0.2
    samples[90] = -0.4
    const peaks = computePeaksFromSamples(samples, 10)
    assert.equal(peaks.length, 10)
    assert.equal(peaks[1], 0.5)
    assert.equal(peaks[9], 1.0)
    assert.equal(peaks[5], 0)
  })
})

describe('wavCodec', () => {
  it('quantizes Float32 samples to Int16 with clipping and non-finite safety', () => {
    const out = float32ToInt16(
      new Float32Array([-1.5, -1.0, 0.0, 1.0, 2.5, Number.NaN, Number.POSITIVE_INFINITY]),
    )
    assert.deepEqual(Array.from(out), [-32768, -32768, 0, 32767, 32767, 0, 0])
  })

  it('creates canonical 44-byte mono 16-bit PCM RIFF/WAVE headers', () => {
    const dataByteLength = 48000 * 2
    const header = createWavHeader(dataByteLength, 48000, 1)
    assert.equal(header.byteLength, WAV_HEADER_BYTES)

    const view = new DataView(header.buffer, header.byteOffset, header.byteLength)
    const ascii = (offset: number, length: number) =>
      String.fromCharCode(...header.subarray(offset, offset + length))

    assert.equal(ascii(0, 4), 'RIFF')
    assert.equal(view.getUint32(4, true), 36 + dataByteLength)
    assert.equal(ascii(8, 4), 'WAVE')
    assert.equal(ascii(12, 4), 'fmt ')
    assert.equal(view.getUint32(16, true), 16)
    assert.equal(view.getUint16(20, true), 1)
    assert.equal(view.getUint16(22, true), 1)
    assert.equal(view.getUint32(24, true), 48000)
    assert.equal(view.getUint32(28, true), 96000)
    assert.equal(view.getUint16(32, true), 2)
    assert.equal(view.getUint16(34, true), 16)
    assert.equal(ascii(36, 4), 'data')
    assert.equal(view.getUint32(40, true), dataByteLength)
  })

  it('trims leading samples cleanly across chunk boundaries', () => {
    const c1 = new Int16Array(new ArrayBuffer(6))
    c1.set([1, 2, 3])
    const c2 = new Int16Array(new ArrayBuffer(8))
    c2.set([4, 5, 6, 7])
    const c3 = new Int16Array(new ArrayBuffer(4))
    c3.set([8, 9])

    const trimmed = trimInt16Chunks([c1, c2, c3], 5)
    assert.equal(trimmed.totalSamples, 4)
    assert.equal(trimmed.chunks.length, 2)
    assert.deepEqual(Array.from(trimmed.chunks[0]), [6, 7])
    assert.deepEqual(Array.from(trimmed.chunks[1]), [8, 9])

    const overTrimmed = trimInt16Chunks([c1, c2], 99)
    assert.equal(overTrimmed.totalSamples, 0)
    assert.equal(overTrimmed.chunks.length, 0)

    const zeroTrimmed = trimInt16Chunks([c1], 0)
    assert.equal(zeroTrimmed.totalSamples, 3)
    assert.deepEqual(Array.from(zeroTrimmed.chunks[0]), [1, 2, 3])
  })

  it('caps max recording samples by min(600s, 100MB)', () => {
    // At 48kHz, 600s = 28,800,000 samples (~57.6 MB) -> time cap wins
    assert.equal(computeMaxRecordingSamples(48000), 600 * 48000)

    // At 96kHz, 600s = 57,600,000 samples (~115.2 MB) -> 100 MB byte cap wins
    const expectedByBytes = Math.floor((MAX_RECORDING_BYTES - WAV_HEADER_BYTES) / 2)
    assert.equal(computeMaxRecordingSamples(96000), expectedByBytes)
  })

  it('computes normalized peaks directly from Int16 chunks', () => {
    const c1 = new Int16Array([0, 16383, 0, 0])
    const c2 = new Int16Array([0, -32768, 0, 0])
    const peaks = computePeaksFromInt16Chunks([c1, c2], 8, 4)
    assert.equal(peaks.length, 4)
    assert.ok(Math.abs(peaks[0] - 0.5) < 0.01)
    assert.equal(peaks[1], 0)
    assert.equal(peaks[2], 1.0)
    assert.equal(peaks[3], 0)
    assert.deepEqual(computePeaksFromInt16Chunks([], 0, 4), [])
  })

  it('clamps latency to [0, 250ms], shifts startTick earlier, and trims remaining at tick 0', () => {
    // Latency > 250ms clamps to 0.25s; at 120 BPM (960 ticks/sec), 0.25s = 240 ticks
    const midSong = computeLatencyCompensation(480, 0.8, 120, 48000, 96000)
    assert.equal(midSong.clampedLatencySec, 0.25)
    assert.equal(midSong.latencyTicks, 240)
    assert.equal(midSong.shiftTicks, 240)
    assert.equal(midSong.adjustedStartTick, 240)
    assert.equal(midSong.trimSamples, 0)
    assert.equal(midSong.isTooShort, false)

    // Recording at tick 0 cannot shift earlier -> trims full 0.25s = 12000 samples
    const atZero = computeLatencyCompensation(0, 0.25, 120, 48000, 96000)
    assert.equal(atZero.shiftTicks, 0)
    assert.equal(atZero.adjustedStartTick, 0)
    assert.equal(atZero.trimSamples, 12000)
    assert.equal(atZero.remainingSamples, 84000)
    assert.equal(atZero.isTooShort, false)

    // Partial shift when rawStartTick (100) < latencyTicks (240)
    const partial = computeLatencyCompensation(100, 0.25, 120, 48000, 96000)
    assert.equal(partial.shiftTicks, 100)
    assert.equal(partial.adjustedStartTick, 0)
    assert.ok(partial.trimSamples > 0)

    // Negative / NaN latency clamps to 0
    const neg = computeLatencyCompensation(480, -0.5, 120, 48000, 48000)
    assert.equal(neg.clampedLatencySec, 0)
    assert.equal(neg.trimSamples, 0)

    // Ultra-short recording after trim is discarded
    const tooShort = computeLatencyCompensation(0, 0.25, 120, 48000, 12000 + 100)
    assert.ok(tooShort.durationTicks < MIN_CLIP_TICKS)
    assert.equal(tooShort.isTooShort, true)
  })
})

describe('assetGc', () => {
  it('collects referenced assetIds across projects including forks', () => {
    const base = makeTestProject()
    const forked = forkProject(base, 1000)
    const referenced = collectReferencedAssetIds({ [base.id]: base, [forked.id]: forked })
    assert.equal(referenced.has('asset:loop:bass-sub-v1'), true)
    assert.equal(referenced.has('asset:rec:take-1'), true)
    assert.equal(referenced.has('asset:rec:orphan'), false)
  })

  it('selects only unreferenced, non-pending, grace-elapsed asset:rec:* records', () => {
    const now = 500_000
    const oldCreatedAt = now - DEFAULT_GC_GRACE_MS - 1000
    const freshCreatedAt = now - DEFAULT_GC_GRACE_MS + 1000

    const records: RecordingAssetMeta[] = [
      { assetId: 'asset:rec:orphan-old', durationSec: 1, sampleRate: 48000, byteLength: 96044, createdAt: oldCreatedAt },
      { assetId: 'asset:rec:orphan-fresh', durationSec: 1, sampleRate: 48000, byteLength: 96044, createdAt: freshCreatedAt },
      { assetId: 'asset:rec:fork-shared', durationSec: 1, sampleRate: 48000, byteLength: 96044, createdAt: oldCreatedAt },
      { assetId: 'asset:rec:pending-write', durationSec: 1, sampleRate: 48000, byteLength: 96044, createdAt: oldCreatedAt },
      { assetId: 'asset:demo:mg-vocal-02', durationSec: 1, sampleRate: 48000, byteLength: 96044, createdAt: oldCreatedAt },
      { assetId: 'asset:loop:bass-sub-v1', durationSec: 1, sampleRate: 48000, byteLength: 96044, createdAt: oldCreatedAt },
    ]

    const base = makeTestProject({
      tracks: [
        {
          ...makeTestProject().tracks[3],
          clips: [
            {
              id: 'c-shared',
              kind: 'audio',
              name: 'Shared',
              startTick: 0,
              durationTicks: PPQ,
              assetId: 'asset:rec:fork-shared',
            },
          ],
        },
      ],
    })
    const forked = forkProject(base, now)
    const referencedIds = collectReferencedAssetIds({ [forked.id]: forked })
    const pendingIds = new Set<string>(['asset:rec:pending-write'])

    const orphans = selectOrphanRecAssets(records, referencedIds, pendingIds, now, DEFAULT_GC_GRACE_MS)
    assert.deepEqual(orphans, ['asset:rec:orphan-old'])
  })
})

describe('meterAnalyser', () => {
  function makeMockAnalyser(samples: readonly number[]) {
    let disconnected = false
    const node: MeterAnalyserLike = {
      fftSize: 256,
      smoothingTimeConstant: 1,
      getFloatTimeDomainData(out) {
        out.fill(0)
        for (let i = 0; i < samples.length && i < out.length; i += 1) {
          out[i] = samples[i]
        }
      },
      disconnect() {
        disconnected = true
      },
    }
    return {
      node,
      isDisconnected: () => disconnected,
    }
  }

  function makeMockStereoCtx(left: readonly number[], right: readonly number[]) {
    const l = makeMockAnalyser(left)
    const r = makeMockAnalyser(right)
    const analysers = [l.node, r.node]
    let createCount = 0
    let splitterDisconnected = false
    const splitterConnections: Array<{ dest: unknown; outIdx?: number; inIdx?: number }> = []
    const splitter: MeterNodeLike = {
      connect(dest, outIdx, inIdx) {
        splitterConnections.push({ dest, outIdx, inIdx })
        return dest
      },
      disconnect() {
        splitterDisconnected = true
      },
    }
    const sourceConnections: unknown[] = []
    const source: MeterNodeLike = {
      connect(dest) {
        sourceConnections.push(dest)
        return dest
      },
    }
    const ctx = {
      createAnalyser: () => analysers[createCount++],
      createChannelSplitter: () => splitter,
    }
    return {
      ctx,
      source,
      l,
      r,
      splitter,
      sourceConnections,
      splitterConnections,
      isSplitterDisconnected: () => splitterDisconnected,
    }
  }

  it('returns zero for silence and detects normal peak accurately', () => {
    const scratch = new Float32Array(256)
    const silent = makeMockStereoCtx([0, 0], [0, 0])
    const silentTap = createStereoMeterTap(silent.ctx, silent.source)
    assert.deepEqual(readStereoMeterLevel('running', silentTap, scratch), ZERO_METER_LEVEL)

    const normal = makeMockStereoCtx([0.25, -0.5], [0.1, 0.3])
    const normalTap = createStereoMeterTap(normal.ctx, normal.source)
    const level = readStereoMeterLevel('running', normalTap, scratch)
    assert.equal(level.peak, 0.5)
    assert.equal(level.clipped, false)
  })

  it('detects hard-panned full-scale clipping without 6 dB drop', () => {
    const scratch = new Float32Array(256)
    const hardPan = makeMockStereoCtx([1.0], [0.0])
    const tap = createStereoMeterTap(hardPan.ctx, hardPan.source)
    assert.ok(tap)
    assert.equal(hardPan.splitterConnections.length, 2)
    assert.equal(hardPan.splitterConnections[0].outIdx, 0)
    assert.equal(hardPan.splitterConnections[1].outIdx, 1)

    const level = readStereoMeterLevel('running', tap, scratch)
    assert.equal(level.peak, 1.0)
    assert.equal(level.clipped, true)
    assert.equal(METER_CLIP_THRESHOLD, 0.995)
  })

  it('returns ZERO_METER_LEVEL immediately when ctxState is not running', () => {
    const scratch = new Float32Array(256)
    const hot = makeMockStereoCtx([1.0], [1.0])
    const tap = createStereoMeterTap(hot.ctx, hot.source)
    assert.deepEqual(readStereoMeterLevel('suspended', tap, scratch), ZERO_METER_LEVEL)
    assert.deepEqual(readStereoMeterLevel('interrupted', tap, scratch), ZERO_METER_LEVEL)
    assert.deepEqual(readStereoMeterLevel(undefined, tap, scratch), ZERO_METER_LEVEL)
    assert.deepEqual(readMonoMeterLevel('suspended', hot.l.node, scratch), ZERO_METER_LEVEL)
    assert.deepEqual(readMonoMeterLevel('interrupted', hot.l.node, scratch), ZERO_METER_LEVEL)
    assert.deepEqual(readMonoMeterLevel('running', hot.l.node, scratch), {
      peak: 1.0,
      clipped: true,
    })
  })

  it('falls back safely when createAnalyser or createChannelSplitter is unavailable', () => {
    const scratch = new Float32Array(256)
    const source: MeterNodeLike = { connect: (d) => d }
    assert.equal(createStereoMeterTap({}, source), null)

    const mono = makeMockAnalyser([0.5])
    const tap = createStereoMeterTap({ createAnalyser: () => mono.node }, source)
    assert.ok(tap)
    assert.equal(tap.splitter, null)
    assert.equal(tap.analyserR, null)
    assert.deepEqual(readStereoMeterLevel('running', tap, scratch), {
      peak: 0.5,
      clipped: false,
    })
  })

  it('disconnects splitter and both analyser nodes on disconnectMeterTap', () => {
    const mock = makeMockStereoCtx([0], [0])
    const tap = createStereoMeterTap(mock.ctx, mock.source)
    assert.ok(tap)
    disconnectMeterTap(tap)
    assert.equal(mock.isSplitterDisconnected(), true)
    assert.equal(mock.l.isDisconnected(), true)
    assert.equal(mock.r.isDisconnected(), true)
    assert.doesNotThrow(() => disconnectMeterTap(null))
  })
})
