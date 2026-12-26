import type { Clip, MidiNote, Project, StepPattern, Tick, Track, TrackKind } from '../types/studio.ts'
import { PPQ } from '../types/studio.ts'
import { createId } from './uuid.ts'

export type SynthVoiceKind = 'sawtooth' | 'triangle' | 'sine'

export interface BuiltinDrumHit {
  readonly step: number // 0-based 16th-note index
  readonly padIndex: number // 0..15 mapped to synthPrimitives drum pads
  readonly velocity?: number
}

export interface BuiltinAudioRecipe {
  readonly bpm: number
  readonly bars: number
  readonly voice?: SynthVoiceKind
  readonly filterHz?: number
  readonly gain?: number
  readonly notes?: readonly MidiNote[]
  readonly drums?: readonly BuiltinDrumHit[]
}

const Q = PPQ
const E = PPQ / 2
const S = PPQ / 4
const B = 4 * PPQ

export const DEFAULT_SEED_MIDI_NOTES: Readonly<Record<string, readonly MidiNote[]>> = {
  'seed-mg-clip-midi-1': [
    // 4-bar C minor sub bass pocket
    { id: 'seed-mg-note-01', startTick: 0, durationTicks: E + S, pitch: 36, velocity: 0.9 },
    { id: 'seed-mg-note-02', startTick: Q + E, durationTicks: E, pitch: 36, velocity: 0.72 },
    { id: 'seed-mg-note-03', startTick: 2 * Q, durationTicks: Q, pitch: 39, velocity: 0.82 },
    { id: 'seed-mg-note-04', startTick: 3 * Q + E, durationTicks: E, pitch: 34, velocity: 0.78 },
    { id: 'seed-mg-note-05', startTick: B, durationTicks: E + S, pitch: 36, velocity: 0.88 },
    { id: 'seed-mg-note-06', startTick: B + Q + E, durationTicks: E, pitch: 43, velocity: 0.74 },
    { id: 'seed-mg-note-07', startTick: B + 2 * Q, durationTicks: Q, pitch: 41, velocity: 0.82 },
    { id: 'seed-mg-note-08', startTick: B + 3 * Q, durationTicks: Q - S, pitch: 39, velocity: 0.75 },
    { id: 'seed-mg-note-09', startTick: 2 * B, durationTicks: E + S, pitch: 32, velocity: 0.9 },
    { id: 'seed-mg-note-10', startTick: 2 * B + Q + E, durationTicks: E, pitch: 32, velocity: 0.72 },
    { id: 'seed-mg-note-11', startTick: 2 * B + 2 * Q, durationTicks: Q, pitch: 34, velocity: 0.82 },
    { id: 'seed-mg-note-12', startTick: 2 * B + 3 * Q + E, durationTicks: E, pitch: 36, velocity: 0.78 },
    { id: 'seed-mg-note-13', startTick: 3 * B, durationTicks: Q, pitch: 31, velocity: 0.88 },
    { id: 'seed-mg-note-14', startTick: 3 * B + Q, durationTicks: Q, pitch: 34, velocity: 0.8 },
    { id: 'seed-mg-note-15', startTick: 3 * B + 2 * Q, durationTicks: E, pitch: 36, velocity: 0.85 },
    { id: 'seed-mg-note-16', startTick: 3 * B + 2 * Q + E, durationTicks: E, pitch: 39, velocity: 0.76 },
    { id: 'seed-mg-note-17', startTick: 3 * B + 3 * Q, durationTicks: Q - S, pitch: 43, velocity: 0.72 },
  ],
  'seed-ah-clip-midi-1': [
    // 4-bar poly synth chord progression (Am7 -> Fmaj7 -> Cmaj7 -> G6)
    { id: 'seed-ah-note-01', startTick: 0, durationTicks: 3 * Q + E, pitch: 57, velocity: 0.55 },
    { id: 'seed-ah-note-02', startTick: 0, durationTicks: 3 * Q + E, pitch: 60, velocity: 0.5 },
    { id: 'seed-ah-note-03', startTick: 0, durationTicks: 3 * Q + E, pitch: 64, velocity: 0.5 },
    { id: 'seed-ah-note-04', startTick: 0, durationTicks: 3 * Q + E, pitch: 67, velocity: 0.48 },
    { id: 'seed-ah-note-05', startTick: B, durationTicks: 3 * Q + E, pitch: 53, velocity: 0.55 },
    { id: 'seed-ah-note-06', startTick: B, durationTicks: 3 * Q + E, pitch: 57, velocity: 0.5 },
    { id: 'seed-ah-note-07', startTick: B, durationTicks: 3 * Q + E, pitch: 60, velocity: 0.5 },
    { id: 'seed-ah-note-08', startTick: B, durationTicks: 3 * Q + E, pitch: 64, velocity: 0.48 },
    { id: 'seed-ah-note-09', startTick: 2 * B, durationTicks: 3 * Q + E, pitch: 60, velocity: 0.55 },
    { id: 'seed-ah-note-10', startTick: 2 * B, durationTicks: 3 * Q + E, pitch: 64, velocity: 0.5 },
    { id: 'seed-ah-note-11', startTick: 2 * B, durationTicks: 3 * Q + E, pitch: 67, velocity: 0.5 },
    { id: 'seed-ah-note-12', startTick: 2 * B, durationTicks: 3 * Q + E, pitch: 71, velocity: 0.48 },
    { id: 'seed-ah-note-13', startTick: 3 * B, durationTicks: 3 * Q + E, pitch: 55, velocity: 0.55 },
    { id: 'seed-ah-note-14', startTick: 3 * B, durationTicks: 3 * Q + E, pitch: 59, velocity: 0.5 },
    { id: 'seed-ah-note-15', startTick: 3 * B, durationTicks: 3 * Q + E, pitch: 62, velocity: 0.5 },
    { id: 'seed-ah-note-16', startTick: 3 * B, durationTicks: 3 * Q + E, pitch: 64, velocity: 0.48 },
  ],
}

function makePatternHits(padIndex: number, steps: readonly number[], velocity = 0.85): BuiltinDrumHit[] {
  return steps.map((step) => ({ step, padIndex, velocity }))
}

function cloneMidiNotes(notes: readonly MidiNote[]): MidiNote[] {
  return notes.map((note) => ({ ...note }))
}

export const BUILTIN_AUDIO_RECIPES: Readonly<Record<string, BuiltinAudioRecipe>> = {
  // Demo audio clips (4)
  'asset:demo:mg-vocal-02': {
    bpm: 118,
    bars: 2,
    voice: 'triangle',
    filterHz: 2400,
    gain: 0.42,
    notes: [
      { startTick: 0, durationTicks: E, pitch: 67, velocity: 0.72 },
      { startTick: E, durationTicks: S, pitch: 70, velocity: 0.65 },
      { startTick: Q + E, durationTicks: Q, pitch: 72, velocity: 0.8 },
      { startTick: 3 * Q, durationTicks: E, pitch: 70, velocity: 0.68 },
      { startTick: B, durationTicks: E, pitch: 67, velocity: 0.72 },
      { startTick: B + Q, durationTicks: E, pitch: 63, velocity: 0.66 },
      { startTick: B + 2 * Q, durationTicks: Q + E, pitch: 65, velocity: 0.76 },
      { startTick: B + 3 * Q + E, durationTicks: E, pitch: 67, velocity: 0.7 },
    ],
  },
  'asset:demo:mg-pad-01': {
    bpm: 118,
    bars: 2,
    voice: 'sine',
    filterHz: 1100,
    gain: 0.34,
    notes: [
      { startTick: 0, durationTicks: B - S, pitch: 48, velocity: 0.55 },
      { startTick: 0, durationTicks: B - S, pitch: 55, velocity: 0.45 },
      { startTick: 0, durationTicks: B - S, pitch: 63, velocity: 0.42 },
      { startTick: 0, durationTicks: B - S, pitch: 70, velocity: 0.4 },
      { startTick: B, durationTicks: B - S, pitch: 46, velocity: 0.55 },
      { startTick: B, durationTicks: B - S, pitch: 53, velocity: 0.45 },
      { startTick: B, durationTicks: B - S, pitch: 62, velocity: 0.42 },
      { startTick: B, durationTicks: B - S, pitch: 67, velocity: 0.4 },
    ],
  },
  'asset:demo:ah-guitar-01': {
    bpm: 126,
    bars: 2,
    voice: 'triangle',
    filterHz: 2600,
    gain: 0.4,
    notes: [
      { startTick: 0, durationTicks: E, pitch: 64, velocity: 0.68 },
      { startTick: E, durationTicks: E, pitch: 69, velocity: 0.62 },
      { startTick: Q, durationTicks: E, pitch: 72, velocity: 0.7 },
      { startTick: Q + E, durationTicks: E, pitch: 69, velocity: 0.58 },
      { startTick: 2 * Q, durationTicks: E, pitch: 67, velocity: 0.68 },
      { startTick: 2 * Q + E, durationTicks: E, pitch: 71, velocity: 0.6 },
      { startTick: 3 * Q, durationTicks: Q, pitch: 64, velocity: 0.64 },
      { startTick: B, durationTicks: E, pitch: 60, velocity: 0.68 },
      { startTick: B + E, durationTicks: E, pitch: 64, velocity: 0.6 },
      { startTick: B + Q, durationTicks: E, pitch: 67, velocity: 0.7 },
      { startTick: B + Q + E, durationTicks: E, pitch: 64, velocity: 0.58 },
      { startTick: B + 2 * Q, durationTicks: E, pitch: 62, velocity: 0.68 },
      { startTick: B + 2 * Q + E, durationTicks: E, pitch: 67, velocity: 0.6 },
      { startTick: B + 3 * Q, durationTicks: Q, pitch: 69, velocity: 0.66 },
    ],
  },
  'asset:demo:ts-rhodes-01': {
    bpm: 92,
    bars: 4,
    voice: 'sine',
    filterHz: 1500,
    gain: 0.36,
    notes: [
      { startTick: 0, durationTicks: 3 * Q + E, pitch: 53, velocity: 0.55 },
      { startTick: 0, durationTicks: 3 * Q + E, pitch: 57, velocity: 0.45 },
      { startTick: 0, durationTicks: 3 * Q + E, pitch: 60, velocity: 0.45 },
      { startTick: 0, durationTicks: 3 * Q + E, pitch: 64, velocity: 0.42 },
      { startTick: B, durationTicks: 3 * Q + E, pitch: 50, velocity: 0.55 },
      { startTick: B, durationTicks: 3 * Q + E, pitch: 53, velocity: 0.45 },
      { startTick: B, durationTicks: 3 * Q + E, pitch: 57, velocity: 0.45 },
      { startTick: B, durationTicks: 3 * Q + E, pitch: 60, velocity: 0.42 },
      { startTick: 2 * B, durationTicks: 3 * Q + E, pitch: 48, velocity: 0.55 },
      { startTick: 2 * B, durationTicks: 3 * Q + E, pitch: 52, velocity: 0.45 },
      { startTick: 2 * B, durationTicks: 3 * Q + E, pitch: 55, velocity: 0.45 },
      { startTick: 2 * B, durationTicks: 3 * Q + E, pitch: 59, velocity: 0.42 },
      { startTick: 3 * B, durationTicks: 3 * Q + E, pitch: 43, velocity: 0.55 },
      { startTick: 3 * B, durationTicks: 3 * Q + E, pitch: 50, velocity: 0.45 },
      { startTick: 3 * B, durationTicks: 3 * Q + E, pitch: 55, velocity: 0.45 },
      { startTick: 3 * B, durationTicks: 3 * Q + E, pitch: 59, velocity: 0.42 },
    ],
  },
  // MOCK_LOOPS (7)
  'asset:loop:drums-909-v1': {
    bpm: 120,
    bars: 1,
    gain: 0.65,
    drums: [
      ...makePatternHits(0, [0, 4, 8, 12], 0.92),
      ...makePatternHits(2, [4, 12], 0.8),
      ...makePatternHits(5, [0, 2, 4, 6, 8, 10, 12, 14], 0.55),
      ...makePatternHits(4, [12], 0.65),
    ],
  },
  'asset:loop:drums-break-v1': {
    bpm: 110,
    bars: 2,
    gain: 0.62,
    drums: [
      ...makePatternHits(0, [0, 7, 10, 16, 23, 26, 28], 0.9),
      ...makePatternHits(2, [4, 12, 15, 20, 28, 30], 0.78),
      ...makePatternHits(5, [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30], 0.5),
    ],
  },
  'asset:loop:bass-sub-v1': {
    bpm: 120,
    bars: 2,
    voice: 'sine',
    filterHz: 520,
    gain: 0.6,
    notes: [
      { startTick: 0, durationTicks: Q + E, pitch: 36, velocity: 0.9 },
      { startTick: 2 * Q, durationTicks: Q, pitch: 36, velocity: 0.8 },
      { startTick: 3 * Q, durationTicks: E, pitch: 39, velocity: 0.78 },
      { startTick: B, durationTicks: Q + E, pitch: 34, velocity: 0.88 },
      { startTick: B + 2 * Q, durationTicks: Q, pitch: 31, velocity: 0.84 },
      { startTick: B + 3 * Q, durationTicks: E, pitch: 34, velocity: 0.76 },
    ],
  },
  'asset:loop:bass-funk-v1': {
    bpm: 116,
    bars: 2,
    voice: 'sawtooth',
    filterHz: 950,
    gain: 0.38,
    notes: [
      { startTick: 0, durationTicks: S, pitch: 40, velocity: 0.88 },
      { startTick: E, durationTicks: S, pitch: 52, velocity: 0.72 },
      { startTick: Q, durationTicks: E, pitch: 40, velocity: 0.82 },
      { startTick: 2 * Q - S, durationTicks: S, pitch: 43, velocity: 0.74 },
      { startTick: 2 * Q, durationTicks: S, pitch: 45, velocity: 0.85 },
      { startTick: 3 * Q, durationTicks: E, pitch: 47, velocity: 0.8 },
      { startTick: B, durationTicks: S, pitch: 40, velocity: 0.88 },
      { startTick: B + Q, durationTicks: E, pitch: 43, velocity: 0.82 },
      { startTick: B + 2 * Q, durationTicks: E, pitch: 45, velocity: 0.84 },
      { startTick: B + 3 * Q, durationTicks: S, pitch: 50, velocity: 0.76 },
      { startTick: B + 3 * Q + E, durationTicks: S, pitch: 47, velocity: 0.78 },
    ],
  },
  'asset:loop:synth-pad-v1': {
    bpm: 120,
    bars: 4,
    voice: 'triangle',
    filterHz: 1400,
    gain: 0.32,
    notes: [
      { startTick: 0, durationTicks: B - S, pitch: 57, velocity: 0.5 },
      { startTick: 0, durationTicks: B - S, pitch: 60, velocity: 0.45 },
      { startTick: 0, durationTicks: B - S, pitch: 64, velocity: 0.45 },
      { startTick: B, durationTicks: B - S, pitch: 53, velocity: 0.5 },
      { startTick: B, durationTicks: B - S, pitch: 57, velocity: 0.45 },
      { startTick: B, durationTicks: B - S, pitch: 60, velocity: 0.45 },
      { startTick: 2 * B, durationTicks: B - S, pitch: 60, velocity: 0.5 },
      { startTick: 2 * B, durationTicks: B - S, pitch: 64, velocity: 0.45 },
      { startTick: 2 * B, durationTicks: B - S, pitch: 67, velocity: 0.45 },
      { startTick: 3 * B, durationTicks: B - S, pitch: 55, velocity: 0.5 },
      { startTick: 3 * B, durationTicks: B - S, pitch: 59, velocity: 0.45 },
      { startTick: 3 * B, durationTicks: B - S, pitch: 62, velocity: 0.45 },
    ],
  },
  'asset:loop:synth-arp-v1': {
    bpm: 124,
    bars: 2,
    voice: 'sawtooth',
    filterHz: 2200,
    gain: 0.28,
    notes: [60, 64, 67, 72, 67, 64, 60, 67, 57, 60, 64, 69, 64, 60, 57, 64].map((pitch, idx) => ({
      startTick: idx * E,
      durationTicks: S + 20,
      pitch,
      velocity: idx % 4 === 0 ? 0.78 : 0.62,
    })),
  },
  'asset:loop:guitar-clean-v1': {
    bpm: 118,
    bars: 2,
    voice: 'triangle',
    filterHz: 2000,
    gain: 0.36,
    notes: [
      { startTick: 0, durationTicks: S, pitch: 64, velocity: 0.72 },
      { startTick: E, durationTicks: S, pitch: 64, velocity: 0.6 },
      { startTick: Q + S, durationTicks: S, pitch: 67, velocity: 0.72 },
      { startTick: 2 * Q, durationTicks: S, pitch: 69, velocity: 0.76 },
      { startTick: 3 * Q + E, durationTicks: S, pitch: 67, velocity: 0.64 },
      { startTick: B, durationTicks: S, pitch: 62, velocity: 0.72 },
      { startTick: B + E, durationTicks: S, pitch: 62, velocity: 0.6 },
      { startTick: B + Q + E, durationTicks: S, pitch: 64, velocity: 0.72 },
      { startTick: B + 2 * Q, durationTicks: E, pitch: 60, velocity: 0.76 },
      { startTick: B + 3 * Q, durationTicks: S, pitch: 62, velocity: 0.64 },
    ],
  },
}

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

export const TRACK_COLOR_PALETTE = [
  { value: '#38bdf8', label: 'シアン' },
  { value: '#f59e0b', label: 'アンバー' },
  { value: '#34d399', label: 'エメラルド' },
  { value: '#fb7185', label: 'コーラル' },
  { value: '#60a5fa', label: 'ブルー' },
  { value: '#2dd4bf', label: 'ティール' },
] as const

const TRACK_COLOR_VALUE_SET: ReadonlySet<string> = new Set(
  TRACK_COLOR_PALETTE.map((item) => item.value),
)

export function normalizeTrackColor(color: unknown): string | null {
  if (typeof color !== 'string') {
    return null
  }
  const normalized = color.trim().toLowerCase()
  return TRACK_COLOR_VALUE_SET.has(normalized) ? normalized : null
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

function makeSteps(activeIndices: readonly number[], length = 16): readonly boolean[] {
  const activeSet = new Set(activeIndices)
  return Array.from({ length }, (_, idx) => activeSet.has(idx))
}

export function createDefaultStepPattern(stepsPerBar = 16): StepPattern {
  const safeSteps = Math.max(4, Math.min(32, Math.round(stepsPerBar)))
  const kickIndices: number[] = []
  for (let i = 0; i < safeSteps; i += 4) {
    kickIndices.push(i)
  }
  const hihatIndices: number[] = []
  for (let i = 0; i < safeSteps; i += 2) {
    hihatIndices.push(i)
  }
  const snareIndices = safeSteps >= 12 ? [4, 12].filter((i) => i < safeSteps) : [4].filter((i) => i < safeSteps)
  const clapIndices = safeSteps >= 13 ? [12] : safeSteps >= 8 ? [safeSteps - 4] : []
  return {
    stepsPerBar: safeSteps,
    rows: [
      { id: 'row-kick', label: 'Kick', steps: makeSteps(kickIndices, safeSteps) },
      { id: 'row-snare', label: 'Snare', steps: makeSteps(snareIndices, safeSteps) },
      { id: 'row-hihat', label: 'Hi-Hat', steps: makeSteps(hihatIndices, safeSteps) },
      { id: 'row-clap', label: 'Clap', steps: makeSteps(clapIndices, safeSteps) },
    ],
  }
}

export function createDefaultMidiClip(
  name: string,
  startTick: Tick,
  id?: string,
  ticksPerBar = 4 * PPQ,
): Clip {
  return {
    id: id ?? createId(),
    kind: 'midi',
    name,
    startTick: Math.max(0, Math.round(startTick)),
    durationTicks: 2 * ticksPerBar,
    assetId: null,
    notes: [],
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
            notes: cloneMidiNotes(DEFAULT_SEED_MIDI_NOTES['seed-mg-clip-midi-1'] ?? []),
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
            sourceBpm: 118,
          },
          {
            id: 'seed-mg-clip-audio-2',
            kind: 'audio',
            name: 'Atmosphere Pad',
            startTick: 4 * bar,
            durationTicks: 2 * bar,
            assetId: 'asset:demo:mg-pad-01',
            sourceBpm: 118,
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
            notes: cloneMidiNotes(DEFAULT_SEED_MIDI_NOTES['seed-ah-clip-midi-1'] ?? []),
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
            sourceBpm: 126,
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
            sourceBpm: 92,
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
