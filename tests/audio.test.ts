import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { computePeaksFromSamples } from '../src/audio/peaks.ts'
import { collectScheduledEvents } from '../src/audio/scheduler.ts'
import { createDefaultStepPattern } from '../src/domain/seedProjects.ts'
import { TICKS_PER_BAR, TICKS_PER_SIXTEENTH, ticksToSeconds } from '../src/domain/timebase.ts'
import { PPQ, type Project } from '../src/types/studio.ts'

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
