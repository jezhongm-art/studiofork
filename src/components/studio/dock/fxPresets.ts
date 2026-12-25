import {
  DEFAULT_AMP_PARAMS,
  DEFAULT_COMP_PARAMS,
  DEFAULT_EQ_PARAMS,
  type TrackFxPatch,
} from '../../../domain/fx.ts'
import {
  DEFAULT_AUTO_WAH_PARAMS,
  DEFAULT_CHORUS_PARAMS,
  DEFAULT_DELAY_PARAMS,
  DEFAULT_FLANGER_PARAMS,
  DEFAULT_NOISE_GATE_PARAMS,
  DEFAULT_PHASER_PARAMS,
  DEFAULT_REVERB_PARAMS,
  DEFAULT_TREMOLO_PARAMS,
} from '../../../domain/fxExtended.ts'
import type {
  AmpDistortionMode,
  AmpModel,
  AutoPitchScale,
  CabinetModel,
  FxSyncDivision,
  PhaserStages,
  ReverbMode,
  TremoloWaveform,
} from '../../../types/studio.ts'

export const SCALE_OPTIONS: readonly { readonly value: AutoPitchScale; readonly label: string }[] = [
  { value: 'chromatic', label: 'Chromatic' },
  { value: 'major', label: 'Major' },
  { value: 'minor', label: 'Minor' },
  { value: 'minor_pentatonic', label: 'Minor Pentatonic' },
]

export const AMP_MODE_OPTIONS: readonly { readonly value: AmpDistortionMode; readonly label: string }[] = [
  { value: 'tube', label: 'Tube' },
  { value: 'overdrive', label: 'Overdrive' },
  { value: 'fuzz', label: 'Fuzz' },
  { value: 'rectify', label: 'Rectify' },
]

export const AMP_MODEL_OPTIONS: readonly { readonly value: AmpModel; readonly label: string }[] = [
  { value: 'clean_jc', label: 'Clean JC' },
  { value: 'american_twin', label: 'American Twin' },
  { value: 'vintage_tweed', label: 'Vintage Tweed' },
  { value: 'british_vox', label: 'British Vox' },
  { value: 'british_plexi', label: 'British Plexi' },
  { value: 'modern_metal', label: 'Modern Metal' },
  { value: 'mesa_boogie', label: 'Mesa Boogie（メサブギー）' },
  { value: 'vintage_fuzz', label: 'Vintage Fuzz' },
  { value: 'bass_svt', label: 'Bass SVT' },
  { value: 'nam_custom', label: 'NAM Custom (.nam)' },
]

export const CABINET_MODEL_OPTIONS: readonly { readonly value: CabinetModel; readonly label: string }[] = [
  { value: 'off', label: 'Cab OFF' },
  { value: '1x12_combo', label: '1x12 Combo' },
  { value: '2x12_open', label: '2x12 Open' },
  { value: '4x12_v30', label: '4x12 V30' },
  { value: '4x10_bass', label: '4x10 Bass' },
  { value: 'custom_ir', label: 'Custom IR (.wav)' },
]

export const SYNC_DIVISION_OPTIONS: readonly { readonly value: FxSyncDivision; readonly label: string }[] = [
  { value: 'free', label: 'Free' },
  { value: '1/4', label: '1/4' },
  { value: '1/8', label: '1/8' },
  { value: '1/8d', label: '1/8d' },
  { value: '1/16', label: '1/16' },
]

export const TREMOLO_WAVEFORM_OPTIONS: readonly { readonly value: TremoloWaveform; readonly label: string }[] = [
  { value: 'sine', label: 'Sine' },
  { value: 'triangle', label: 'Triangle' },
  { value: 'square', label: 'Square' },
]

export const PHASER_STAGE_OPTIONS: readonly PhaserStages[] = [4, 6, 8]

export const REVERB_MODE_OPTIONS: readonly { readonly value: ReverbMode; readonly label: string }[] = [
  { value: 'room', label: 'Room' },
  { value: 'hall', label: 'Hall' },
  { value: 'plate', label: 'Plate' },
  { value: 'spring', label: 'Spring' },
  { value: 'cathedral', label: 'Cathedral' },
]

export interface FxPreset {
  readonly id: string
  readonly label: string
  readonly patch: TrackFxPatch
}

const ALL_OFF_PATCH: TrackFxPatch = {
  fxEnabled: false,
  eq: { ...DEFAULT_EQ_PARAMS },
  compressor: { ...DEFAULT_COMP_PARAMS },
  amp: { ...DEFAULT_AMP_PARAMS },
  noiseGate: { ...DEFAULT_NOISE_GATE_PARAMS },
  autoWah: { ...DEFAULT_AUTO_WAH_PARAMS },
  chorus: { ...DEFAULT_CHORUS_PARAMS },
  flanger: { ...DEFAULT_FLANGER_PARAMS },
  phaser: { ...DEFAULT_PHASER_PARAMS },
  tremolo: { ...DEFAULT_TREMOLO_PARAMS },
  delay: { ...DEFAULT_DELAY_PARAMS },
  reverb: { ...DEFAULT_REVERB_PARAMS },
}

export const FX_PRESETS: readonly FxPreset[] = [
  {
    id: 'flat',
    label: 'Flat',
    patch: ALL_OFF_PATCH,
  },
  {
    id: 'crystal-clean',
    label: 'Crystal Clean',
    patch: {
      ...ALL_OFF_PATCH,
      fxEnabled: true,
      compressor: { ...DEFAULT_COMP_PARAMS, enabled: true, thresholdDb: -20, ratio: 3, attackMs: 10, releaseMs: 120 },
      amp: {
        ...DEFAULT_AMP_PARAMS,
        enabled: true,
        ampModel: 'clean_jc',
        cabinetModel: '2x12_open',
        drive: 18,
        bassDb: 1,
        midDb: -1,
        trebleDb: 3,
        toneHz: 7200,
        cabSimEnabled: true,
      },
      chorus: { ...DEFAULT_CHORUS_PARAMS, enabled: true, rateHz: 0.7, depthMs: 4.5, delayMs: 14, mix: 35 },
      reverb: { ...DEFAULT_REVERB_PARAMS, enabled: true, mode: 'plate', preDelayMs: 14, decaySec: 1.5, dampingHz: 7500, mix: 22 },
    },
  },
  {
    id: 'british-crunch',
    label: 'British Crunch',
    patch: {
      ...ALL_OFF_PATCH,
      fxEnabled: true,
      amp: {
        ...DEFAULT_AMP_PARAMS,
        enabled: true,
        ampModel: 'british_plexi',
        cabinetModel: '4x12_v30',
        drive: 85,
        bassDb: 1.5,
        midDb: 3,
        trebleDb: 2,
        toneHz: 5200,
        cabSimEnabled: true,
        outputGainDb: -1,
      },
      delay: { ...DEFAULT_DELAY_PARAMS, enabled: true, syncDivision: '1/8', feedback: 24, toneHz: 3600, pingPong: false, mix: 18 },
      reverb: { ...DEFAULT_REVERB_PARAMS, enabled: true, mode: 'room', preDelayMs: 8, decaySec: 0.9, dampingHz: 5200, mix: 16 },
    },
  },
  {
    id: 'djent-gate-metal',
    label: 'Djent Gate Metal',
    patch: {
      ...ALL_OFF_PATCH,
      fxEnabled: true,
      noiseGate: { ...DEFAULT_NOISE_GATE_PARAMS, enabled: true, thresholdDb: -34, attackMs: 1, holdMs: 20, releaseMs: 45, rangeDb: -80 },
      eq: { ...DEFAULT_EQ_PARAMS, enabled: true, hpfEnabled: true, hpfHz: 95, lowDb: 2, midDb: -2, midHz: 700, highDb: 3.5 },
      amp: {
        ...DEFAULT_AMP_PARAMS,
        enabled: true,
        ampModel: 'modern_metal',
        cabinetModel: '4x12_v30',
        drive: 180,
        bassDb: -1,
        midDb: 2.5,
        trebleDb: 3,
        toneHz: 4600,
        cabSimEnabled: true,
        outputGainDb: -2.5,
      },
    },
  },
  {
    id: 'mesa-rectifier-high-gain',
    label: 'Mesa Rectifier High-Gain',
    patch: {
      ...ALL_OFF_PATCH,
      fxEnabled: true,
      noiseGate: { ...DEFAULT_NOISE_GATE_PARAMS, enabled: true, thresholdDb: -38, attackMs: 1, holdMs: 25, releaseMs: 60, rangeDb: -72 },
      amp: {
        ...DEFAULT_AMP_PARAMS,
        enabled: true,
        ampModel: 'mesa_boogie',
        cabinetModel: '4x12_v30',
        drive: 145,
        bassDb: 2,
        midDb: -2.5,
        trebleDb: 3,
        toneHz: 4900,
        cabSimEnabled: true,
        outputGainDb: -2,
      },
    },
  },
  {
    id: 'funk-auto-wah',
    label: 'Funk Auto-Wah',
    patch: {
      ...ALL_OFF_PATCH,
      fxEnabled: true,
      autoWah: { ...DEFAULT_AUTO_WAH_PARAMS, enabled: true, sensitivity: 95, baseHz: 260, maxHz: 3200, q: 5.5, attackMs: 5, releaseMs: 110, mix: 90 },
      compressor: { ...DEFAULT_COMP_PARAMS, enabled: true, thresholdDb: -22, ratio: 4.5, attackMs: 6, releaseMs: 80 },
      amp: {
        ...DEFAULT_AMP_PARAMS,
        enabled: true,
        ampModel: 'american_twin',
        cabinetModel: '2x12_open',
        drive: 25,
        bassDb: 0,
        midDb: 1,
        trebleDb: 2.5,
        toneHz: 6800,
        cabSimEnabled: true,
      },
    },
  },
  {
    id: '80s-stereo-chorus',
    label: '80s Stereo Chorus',
    patch: {
      ...ALL_OFF_PATCH,
      fxEnabled: true,
      amp: {
        ...DEFAULT_AMP_PARAMS,
        enabled: true,
        ampModel: 'clean_jc',
        cabinetModel: '2x12_open',
        drive: 22,
        trebleDb: 2,
        toneHz: 7500,
        cabSimEnabled: true,
      },
      chorus: { ...DEFAULT_CHORUS_PARAMS, enabled: true, rateHz: 1.15, depthMs: 6.5, delayMs: 16, mix: 62 },
      delay: { ...DEFAULT_DELAY_PARAMS, enabled: true, syncDivision: '1/8d', feedback: 38, toneHz: 4500, pingPong: true, mix: 30 },
      reverb: { ...DEFAULT_REVERB_PARAMS, enabled: true, mode: 'plate', preDelayMs: 22, decaySec: 2.2, dampingHz: 6800, mix: 28 },
    },
  },
  {
    id: 'ambient-hall',
    label: 'Ambient Hall',
    patch: {
      ...ALL_OFF_PATCH,
      fxEnabled: true,
      phaser: { ...DEFAULT_PHASER_PARAMS, enabled: true, stages: 6, rateHz: 0.25, depth: 55, baseHz: 520, feedback: 25, mix: 35 },
      delay: { ...DEFAULT_DELAY_PARAMS, enabled: true, syncDivision: '1/8d', feedback: 52, toneHz: 3400, pingPong: true, mix: 42 },
      reverb: { ...DEFAULT_REVERB_PARAMS, enabled: true, mode: 'cathedral', preDelayMs: 32, decaySec: 5.5, dampingHz: 4800, mix: 55 },
    },
  },
  {
    id: 'punchy-bass',
    label: 'Punchy Bass',
    patch: {
      ...ALL_OFF_PATCH,
      fxEnabled: true,
      compressor: { ...DEFAULT_COMP_PARAMS, enabled: true, thresholdDb: -22, ratio: 5, attackMs: 10, releaseMs: 90, autoMakeup: true },
      amp: {
        ...DEFAULT_AMP_PARAMS,
        enabled: true,
        ampModel: 'bass_svt',
        cabinetModel: '4x10_bass',
        drive: 42,
        bassDb: 3,
        midDb: 2,
        trebleDb: -1,
        toneHz: 3400,
        cabSimEnabled: true,
      },
      eq: { ...DEFAULT_EQ_PARAMS, enabled: true, hpfEnabled: true, hpfHz: 36, lowDb: 2.5, lowHz: 90, midDb: 1.5, midHz: 750, highDb: 0 },
    },
  },
]
