import type { Project, StepPattern, Track, TrackKind } from '../types/studio.ts'
import { PPQ } from '../types/studio.ts'

export const SEED_DEMO_IDS = [
  'demo-midnight-groove',
  'demo-analog-horizon',
  'demo-tokyo-sketch',
] as const

export const TRACK_COLORS: Record<TrackKind, string> = {
  audio: '#38bdf8',
  midi: '#34d399',
  drum: '#f59e0b',
}

export interface MockLoopItem {
  readonly id: string
  readonly name: string
  readonly category: 'Drums' | 'Bass' | 'Synth' | 'Guitar'
  readonly bpm: number
  readonly durationTicks: number
  readonly assetId: string
}

export const MOCK_LOOPS: readonly MockLoopItem[] = [
  {
    id: 'loop-drums-909',
    name: '909 Tight Kit 01',
    category: 'Drums',
    bpm: 120,
    durationTicks: 4 * PPQ,
    assetId: 'asset:loop:drums-909-v1',
  },
  {
    id: 'loop-drums-break',
    name: 'Dusty Breakbeat 110',
    category: 'Drums',
    bpm: 110,
    durationTicks: 8 * PPQ,
    assetId: 'asset:loop:drums-break-v1',
  },
  {
    id: 'loop-bass-sub',
    name: 'Warm Sub Pulse',
    category: 'Bass',
    bpm: 120,
    durationTicks: 8 * PPQ,
    assetId: 'asset:loop:bass-sub-v1',
  },
  {
    id: 'loop-bass-funk',
    name: 'Slap Pocket Line',
    category: 'Bass',
    bpm: 116,
    durationTicks: 8 * PPQ,
    assetId: 'asset:loop:bass-funk-v1',
  },
  {
    id: 'loop-synth-pad',
    name: 'Glass Juno Chords',
    category: 'Synth',
    bpm: 120,
    durationTicks: 16 * PPQ,
    assetId: 'asset:loop:synth-pad-v1',
  },
  {
    id: 'loop-synth-arp',
    name: 'Pulse Arp 16th',
    category: 'Synth',
    bpm: 124,
    durationTicks: 8 * PPQ,
    assetId: 'asset:loop:synth-arp-v1',
  },
  {
    id: 'loop-guitar-clean',
    name: 'Clean Mute Riff',
    category: 'Guitar',
    bpm: 118,
    durationTicks: 8 * PPQ,
    assetId: 'asset:loop:guitar-clean-v1',
  },
]

function makeSteps(activeIndices: readonly number[]): readonly boolean[] {
  const activeSet = new Set(activeIndices)
  return Array.from({ length: 16 }, (_, idx) => activeSet.has(idx))
}

export function createDefaultStepPattern(): StepPattern {
  return {
    stepsPerBar: 16,
    rows: [
      { id: 'row-kick', label: 'Kick', steps: makeSteps([0, 4, 8, 12]) },
      { id: 'row-snare', label: 'Snare', steps: makeSteps([4, 12]) },
      { id: 'row-hihat', label: 'Hi-Hat', steps: makeSteps([0, 2, 4, 6, 8, 10, 12, 14]) },
      { id: 'row-clap', label: 'Clap', steps: makeSteps([12]) },
    ],
  }
}

export function createEmptyTrack(id: string, kind: TrackKind, name: string): Track {
  return {
    id,
    name,
    kind,
    color: TRACK_COLORS[kind],
    volume: 0.8,
    pan: 0,
    muted: false,
    solo: false,
    armed: false,
    fx: {
      fxEnabled: false,
      autoPitchEnabled: false,
    },
    clips: [],
  }
}

export function createBlankProject(projectId: string, trackId: string, now: number): Project {
  return {
    id: projectId,
    title: '無題プロジェクト',
    bpm: 120,
    timeSignature: { numerator: 4, denominator: 4 },
    loop: {
      enabled: true,
      startTick: 0,
      endTick: 16 * PPQ, // 4 bars = 7680 ticks
    },
    tracks: [createEmptyTrack(trackId, 'audio', 'Audio 1')],
    isSeedDemo: false,
    forkedFromId: null,
    forkedFromTitle: null,
    forkedAt: null,
    createdAt: now,
    updatedAt: now,
  }
}

export function createSeedProjects(now: number): Record<string, Project> {
  const bar = 4 * PPQ // 1920 ticks

  const midnightGroove: Project = {
    id: SEED_DEMO_IDS[0],
    title: 'Midnight Groove',
    bpm: 118,
    timeSignature: { numerator: 4, denominator: 4 },
    loop: { enabled: true, startTick: 0, endTick: 4 * bar },
    isSeedDemo: true,
    forkedFromId: null,
    forkedFromTitle: null,
    forkedAt: null,
    createdAt: now - 86_400_000 * 3,
    updatedAt: now - 3_600_000 * 5,
    tracks: [
      {
        id: 'seed-mg-track-drum',
        name: 'Drum Kit 909',
        kind: 'drum',
        color: '#f59e0b',
        volume: 0.85,
        pan: 0,
        muted: false,
        solo: false,
        armed: false,
        fx: { fxEnabled: true, autoPitchEnabled: false },
        clips: [
          {
            id: 'seed-mg-clip-pat-1',
            kind: 'pattern',
            name: 'Main Groove',
            startTick: 0,
            durationTicks: 2 * bar,
            assetId: null,
            pattern: createDefaultStepPattern(),
          },
          {
            id: 'seed-mg-clip-pat-2',
            kind: 'pattern',
            name: 'Fill Variation',
            startTick: 2 * bar,
            durationTicks: 2 * bar,
            assetId: null,
            pattern: {
              stepsPerBar: 16,
              rows: [
                { id: 'row-kick', label: 'Kick', steps: makeSteps([0, 4, 8, 10, 14]) },
                { id: 'row-snare', label: 'Snare', steps: makeSteps([4, 12, 15]) },
                { id: 'row-hihat', label: 'Hi-Hat', steps: makeSteps([0, 2, 4, 6, 8, 10, 12, 14]) },
                { id: 'row-clap', label: 'Clap', steps: makeSteps([4, 12]) },
              ],
            },
          },
        ],
      },
      {
        id: 'seed-mg-track-bass',
        name: 'Analog Bass',
        kind: 'midi',
        color: '#34d399',
        volume: 0.78,
        pan: -0.1,
        muted: false,
        solo: false,
        armed: false,
        fx: { fxEnabled: false, autoPitchEnabled: false },
        clips: [
          {
            id: 'seed-mg-clip-midi-1',
            kind: 'midi',
            name: 'Sub Line A',
            startTick: 0,
            durationTicks: 4 * bar,
            assetId: null,
          },
        ],
      },
      {
        id: 'seed-mg-track-vocal',
        name: 'Vocal Chop',
        kind: 'audio',
        color: '#38bdf8',
        volume: 0.72,
        pan: 0.15,
        muted: false,
        solo: false,
        armed: true,
        fx: { fxEnabled: true, autoPitchEnabled: true },
        clips: [
          {
            id: 'seed-mg-clip-audio-1',
            kind: 'audio',
            name: 'Hook Take 02',
            startTick: bar,
            durationTicks: 2 * bar,
            assetId: 'asset:demo:mg-vocal-02',
          },
          {
            id: 'seed-mg-clip-audio-2',
            kind: 'audio',
            name: 'Atmosphere Pad',
            startTick: 4 * bar,
            durationTicks: 2 * bar,
            assetId: 'asset:demo:mg-pad-01',
          },
        ],
      },
    ],
  }

  const analogHorizon: Project = {
    id: SEED_DEMO_IDS[1],
    title: 'Analog Horizon',
    bpm: 126,
    timeSignature: { numerator: 4, denominator: 4 },
    loop: { enabled: true, startTick: 0, endTick: 4 * bar },
    isSeedDemo: true,
    forkedFromId: null,
    forkedFromTitle: null,
    forkedAt: null,
    createdAt: now - 86_400_000 * 2,
    updatedAt: now - 3_600_000 * 12,
    tracks: [
      {
        id: 'seed-ah-track-synth',
        name: 'Poly Synth',
        kind: 'midi',
        color: '#60a5fa',
        volume: 0.8,
        pan: -0.2,
        muted: false,
        solo: false,
        armed: false,
        fx: { fxEnabled: true, autoPitchEnabled: false },
        clips: [
          {
            id: 'seed-ah-clip-midi-1',
            kind: 'midi',
            name: 'Chord Progression',
            startTick: 0,
            durationTicks: 4 * bar,
            assetId: null,
          },
        ],
      },
      {
        id: 'seed-ah-track-drum',
        name: 'Pulse Drums',
        kind: 'drum',
        color: '#f59e0b',
        volume: 0.86,
        pan: 0,
        muted: false,
        solo: false,
        armed: false,
        fx: { fxEnabled: false, autoPitchEnabled: false },
        clips: [
          {
            id: 'seed-ah-clip-pat-1',
            kind: 'pattern',
            name: 'Four on the Floor',
            startTick: 0,
            durationTicks: 4 * bar,
            assetId: null,
            pattern: createDefaultStepPattern(),
          },
        ],
      },
      {
        id: 'seed-ah-track-guitar',
        name: 'Clean Guitar',
        kind: 'audio',
        color: '#2dd4bf',
        volume: 0.74,
        pan: 0.25,
        muted: false,
        solo: false,
        armed: false,
        fx: { fxEnabled: false, autoPitchEnabled: false },
        clips: [
          {
            id: 'seed-ah-clip-audio-1',
            kind: 'audio',
            name: 'Arp Guitar Loop',
            startTick: 2 * bar,
            durationTicks: 2 * bar,
            assetId: 'asset:demo:ah-guitar-01',
          },
        ],
      },
    ],
  }

  const tokyoSketch: Project = {
    id: SEED_DEMO_IDS[2],
    title: 'Tokyo Lo-Fi Sketch',
    bpm: 92,
    timeSignature: { numerator: 4, denominator: 4 },
    loop: { enabled: true, startTick: 0, endTick: 4 * bar },
    isSeedDemo: true,
    forkedFromId: null,
    forkedFromTitle: null,
    forkedAt: null,
    createdAt: now - 86_400_000,
    updatedAt: now - 3_600_000 * 2,
    tracks: [
      {
        id: 'seed-ts-track-drum',
        name: 'Dusty Kit',
        kind: 'drum',
        color: '#f59e0b',
        volume: 0.82,
        pan: 0,
        muted: false,
        solo: false,
        armed: false,
        fx: { fxEnabled: false, autoPitchEnabled: false },
        clips: [
          {
            id: 'seed-ts-clip-pat-1',
            kind: 'pattern',
            name: 'Boom Bap 92',
            startTick: 0,
            durationTicks: 4 * bar,
            assetId: null,
            pattern: {
              stepsPerBar: 16,
              rows: [
                { id: 'row-kick', label: 'Kick', steps: makeSteps([0, 7, 10]) },
                { id: 'row-snare', label: 'Snare', steps: makeSteps([4, 12]) },
                { id: 'row-hihat', label: 'Hi-Hat', steps: makeSteps([0, 2, 4, 6, 8, 10, 12, 14]) },
                { id: 'row-clap', label: 'Clap', steps: makeSteps([]) },
              ],
            },
          },
        ],
      },
      {
        id: 'seed-ts-track-keys',
        name: 'Electric Piano',
        kind: 'audio',
        color: '#fb7185',
        volume: 0.76,
        pan: -0.15,
        muted: false,
        solo: false,
        armed: false,
        fx: { fxEnabled: true, autoPitchEnabled: false },
        clips: [
          {
            id: 'seed-ts-clip-audio-1',
            kind: 'audio',
            name: 'Rhodes Chords',
            startTick: 0,
            durationTicks: 4 * bar,
            assetId: 'asset:demo:ts-rhodes-01',
          },
        ],
      },
    ],
  }

  return {
    [midnightGroove.id]: midnightGroove,
    [analogHorizon.id]: analogHorizon,
    [tokyoSketch.id]: tokyoSketch,
  }
}
