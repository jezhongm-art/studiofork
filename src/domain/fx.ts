import type {
  AmpDistortionMode,
  AmpModel,
  AutoPitchScale,
  CabinetModel,
  TrackAmpParams,
  TrackAutoPitchParams,
  TrackAutoWahParams,
  TrackChorusParams,
  TrackCompressorParams,
  TrackDelayParams,
  TrackEqParams,
  TrackFlangerParams,
  TrackFxSummary,
  TrackNoiseGateParams,
  TrackPhaserParams,
  TrackReverbParams,
  TrackTremoloParams,
} from '../types/studio.ts'
import {
  DEFAULT_AUTO_WAH_PARAMS,
  DEFAULT_CHORUS_PARAMS,
  DEFAULT_DELAY_PARAMS,
  DEFAULT_FLANGER_PARAMS,
  DEFAULT_NOISE_GATE_PARAMS,
  DEFAULT_PHASER_PARAMS,
  DEFAULT_REVERB_PARAMS,
  DEFAULT_TREMOLO_PARAMS,
  isAmpModel,
  isAutoWahActive,
  isCabinetModel,
  isChorusActive,
  isDelayActive,
  isFlangerActive,
  isNoiseGateActive,
  isPhaserActive,
  isReverbActive,
  isTremoloActive,
  resolveTrackDelayParams,
  resolveTrackPhaserParams,
  resolveTrackReverbParams,
  sanitizeTrackAutoWahParams,
  sanitizeTrackChorusParams,
  sanitizeTrackDelayParams,
  sanitizeTrackFlangerParams,
  sanitizeTrackNoiseGateParams,
  sanitizeTrackPhaserParams,
  sanitizeTrackReverbParams,
  sanitizeTrackTremoloParams,
} from './fxExtended.ts'

export const EQ_LOW_HZ = 120 as const
export const EQ_MID_HZ = 1000 as const
export const EQ_MID_Q = 1.0 as const
export const EQ_HIGH_HZ = 6000 as const
export const EQ_HPF_HZ = 80 as const
export const EQ_LPF_HZ = 18000 as const
export const EQ_HPF_LPF_Q = 0.707 as const
export const EQ_MIN_DB = -24 as const
export const EQ_MAX_DB = 24 as const

export const MIN_FILTER_HZ = 1 as const
export const MAX_FILTER_HZ = 22000 as const
export const MIN_FILTER_Q = 0.01 as const
export const MAX_FILTER_Q = 1000 as const

export const COMP_MIN_THRESHOLD_DB = -100 as const
export const COMP_MAX_THRESHOLD_DB = 0 as const
export const COMP_MIN_RATIO = 1 as const
export const COMP_MAX_RATIO = 20 as const
export const COMP_KNEE_DB = 6 as const
export const COMP_MIN_KNEE_DB = 0 as const
export const COMP_MAX_KNEE_DB = 40 as const
export const COMP_ATTACK_MS = 5 as const
export const COMP_RELEASE_MS = 150 as const
export const COMP_ATTACK_SEC = 0.005 as const
export const COMP_RELEASE_SEC = 0.15 as const

export const AMP_HPF_HZ = 80 as const
export const AMP_HPF_Q = 0.707 as const
export const AMP_DC_BLOCK_HZ = 20 as const
export const AMP_CAB_Q = 0.707 as const
export const AMP_CURVE_SAMPLES = 2048 as const
export const MAX_AMP_CURVE_CACHE = 256 as const

export const AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES = -48 as const
export const AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES = 48 as const

export const VALID_AUTOPITCH_SCALES: readonly AutoPitchScale[] = [
  'chromatic',
  'major',
  'minor',
  'minor_pentatonic',
]

export const VALID_AMP_MODES: readonly AmpDistortionMode[] = [
  'tube',
  'overdrive',
  'fuzz',
  'rectify',
]

export interface ResolvedTrackEqParams {
  readonly enabled: boolean
  readonly lowDb: number
  readonly midDb: number
  readonly highDb: number
  readonly lowHz: number
  readonly midHz: number
  readonly midQ: number
  readonly highHz: number
  readonly hpfEnabled: boolean
  readonly hpfHz: number
  readonly lpfEnabled: boolean
  readonly lpfHz: number
}

export interface ResolvedTrackCompressorParams {
  readonly enabled: boolean
  readonly thresholdDb: number
  readonly ratio: number
  readonly kneeDb: number
  readonly attackMs: number
  readonly releaseMs: number
  readonly autoMakeup: boolean
  readonly makeupDb: number
}

export interface ResolvedTrackAmpParams {
  readonly enabled: boolean
  readonly drive: number
  readonly tone: number
  readonly mode: AmpDistortionMode
  readonly toneHz: number
  readonly cabSimEnabled: boolean
  readonly mix: number
  readonly outputGainDb: number
  readonly ampModel: AmpModel | undefined
  readonly cabinetModel: CabinetModel
  readonly bassDb: number
  readonly midDb: number
  readonly trebleDb: number
  readonly namModelId: string | null
  readonly namModelName: string | null
  readonly customIrId: string | null
  readonly customIrName: string | null
}

export interface ResolvedTrackAutoPitchParams {
  readonly key: number
  readonly scale: AutoPitchScale
  readonly amount: number
  readonly pitchShiftSemitones: number
  readonly mix: number
  readonly bypassDurationLimit: boolean
}

export const DEFAULT_EQ_PARAMS: ResolvedTrackEqParams = {
  enabled: false,
  lowDb: 0,
  midDb: 0,
  highDb: 0,
  lowHz: EQ_LOW_HZ,
  midHz: EQ_MID_HZ,
  midQ: EQ_MID_Q,
  highHz: EQ_HIGH_HZ,
  hpfEnabled: false,
  hpfHz: EQ_HPF_HZ,
  lpfEnabled: false,
  lpfHz: EQ_LPF_HZ,
}

export const DEFAULT_COMP_PARAMS: ResolvedTrackCompressorParams = {
  enabled: false,
  thresholdDb: -18,
  ratio: 4,
  kneeDb: COMP_KNEE_DB,
  attackMs: COMP_ATTACK_MS,
  releaseMs: COMP_RELEASE_MS,
  autoMakeup: true,
  makeupDb: 0,
}

export const DEFAULT_AMP_PARAMS: ResolvedTrackAmpParams = {
  enabled: false,
  drive: 30,
  tone: 60,
  mode: 'tube',
  toneHz: Math.round(500 * Math.pow(20, 60 / 100)),
  cabSimEnabled: true,
  mix: 100,
  outputGainDb: 0,
  ampModel: undefined,
  cabinetModel: '4x12_v30',
  bassDb: 0,
  midDb: 0,
  trebleDb: 0,
  namModelId: null,
  namModelName: null,
  customIrId: null,
  customIrName: null,
}

export const DEFAULT_AUTOPITCH_PARAMS: ResolvedTrackAutoPitchParams = {
  key: 0,
  scale: 'chromatic',
  amount: 50,
  pitchShiftSemitones: 0,
  mix: 100,
  bypassDurationLimit: false,
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min
  }
  return Math.min(max, Math.max(min, value))
}

function clampOrDefault(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback
  }
  return Math.min(max, Math.max(min, value))
}

function finiteOrDefault(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback
  }
  return value
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isAutoPitchScale(value: unknown): value is AutoPitchScale {
  return (
    typeof value === 'string' &&
    (VALID_AUTOPITCH_SCALES as readonly string[]).includes(value)
  )
}

function isAmpDistortionMode(value: unknown): value is AmpDistortionMode {
  return (
    typeof value === 'string' &&
    (VALID_AMP_MODES as readonly string[]).includes(value)
  )
}

/**
 * Physical Web Audio guard: clamps filter frequency into (0, Nyquist) to prevent invalid biquad state.
 */
export function clampFilterHz(hz: number, sampleRate?: number): number {
  const maxHz =
    typeof sampleRate === 'number' && Number.isFinite(sampleRate) && sampleRate > 0
      ? Math.min(MAX_FILTER_HZ, Math.max(MIN_FILTER_HZ, sampleRate * 0.495))
      : MAX_FILTER_HZ
  if (!Number.isFinite(hz)) {
    return Math.min(maxHz, 1000)
  }
  return Math.min(maxHz, Math.max(MIN_FILTER_HZ, hz))
}

/**
 * Converts arbitrary dB to finite linear gain (guarded only against float overflow).
 */
export function dbToLinearGain(db: number): number {
  if (!Number.isFinite(db)) {
    return 1
  }
  const safeDb = Math.min(200, Math.max(-200, db))
  return Math.pow(10, safeDb / 20)
}

export function resolveTrackEqParams(fx: TrackFxSummary): ResolvedTrackEqParams {
  const eq = fx.eq
  if (!eq) {
    return DEFAULT_EQ_PARAMS
  }
  return {
    enabled: eq.enabled,
    lowDb: finiteOrDefault(eq.lowDb, DEFAULT_EQ_PARAMS.lowDb),
    midDb: finiteOrDefault(eq.midDb, DEFAULT_EQ_PARAMS.midDb),
    highDb: finiteOrDefault(eq.highDb, DEFAULT_EQ_PARAMS.highDb),
    lowHz: clampOrDefault(eq.lowHz, MIN_FILTER_HZ, MAX_FILTER_HZ, DEFAULT_EQ_PARAMS.lowHz),
    midHz: clampOrDefault(eq.midHz, MIN_FILTER_HZ, MAX_FILTER_HZ, DEFAULT_EQ_PARAMS.midHz),
    midQ: clampOrDefault(eq.midQ, MIN_FILTER_Q, MAX_FILTER_Q, DEFAULT_EQ_PARAMS.midQ),
    highHz: clampOrDefault(eq.highHz, MIN_FILTER_HZ, MAX_FILTER_HZ, DEFAULT_EQ_PARAMS.highHz),
    hpfEnabled: eq.hpfEnabled === true,
    hpfHz: clampOrDefault(eq.hpfHz, MIN_FILTER_HZ, MAX_FILTER_HZ, DEFAULT_EQ_PARAMS.hpfHz),
    lpfEnabled: eq.lpfEnabled === true,
    lpfHz: clampOrDefault(eq.lpfHz, MIN_FILTER_HZ, MAX_FILTER_HZ, DEFAULT_EQ_PARAMS.lpfHz),
  }
}

export function resolveTrackCompressorParams(fx: TrackFxSummary): ResolvedTrackCompressorParams {
  const comp = fx.compressor
  if (!comp) {
    return DEFAULT_COMP_PARAMS
  }
  return {
    enabled: comp.enabled,
    thresholdDb: clampOrDefault(
      comp.thresholdDb,
      COMP_MIN_THRESHOLD_DB,
      COMP_MAX_THRESHOLD_DB,
      DEFAULT_COMP_PARAMS.thresholdDb,
    ),
    ratio: Math.max(COMP_MIN_RATIO, finiteOrDefault(comp.ratio, DEFAULT_COMP_PARAMS.ratio)),
    kneeDb: clampOrDefault(comp.kneeDb, COMP_MIN_KNEE_DB, COMP_MAX_KNEE_DB, DEFAULT_COMP_PARAMS.kneeDb),
    attackMs: clampOrDefault(comp.attackMs, 0, 1000, DEFAULT_COMP_PARAMS.attackMs),
    releaseMs: clampOrDefault(comp.releaseMs, 0, 1000, DEFAULT_COMP_PARAMS.releaseMs),
    autoMakeup: comp.autoMakeup !== false,
    makeupDb: finiteOrDefault(comp.makeupDb, DEFAULT_COMP_PARAMS.makeupDb),
  }
}

export function resolveTrackAmpParams(fx: TrackFxSummary): ResolvedTrackAmpParams {
  const amp = fx.amp
  if (!amp) {
    return DEFAULT_AMP_PARAMS
  }
  const tone = clampOrDefault(amp.tone, 0, 100, DEFAULT_AMP_PARAMS.tone)
  const fallbackToneHz = Math.round(computeAmpCabinetCutoffHz(tone))
  const cabSimEnabled = amp.cabSimEnabled !== false
  const resolvedCab: CabinetModel = isCabinetModel(amp.cabinetModel)
    ? amp.cabinetModel
    : cabSimEnabled
      ? '4x12_v30'
      : 'off'
  return {
    enabled: amp.enabled,
    drive: Math.max(0, finiteOrDefault(amp.drive, DEFAULT_AMP_PARAMS.drive)),
    tone,
    mode: isAmpDistortionMode(amp.mode) ? amp.mode : DEFAULT_AMP_PARAMS.mode,
    toneHz: clampOrDefault(amp.toneHz, MIN_FILTER_HZ, MAX_FILTER_HZ, fallbackToneHz),
    cabSimEnabled: cabSimEnabled && resolvedCab !== 'off',
    mix: clampOrDefault(amp.mix, 0, 100, DEFAULT_AMP_PARAMS.mix),
    outputGainDb: finiteOrDefault(amp.outputGainDb, DEFAULT_AMP_PARAMS.outputGainDb),
    ampModel: isAmpModel(amp.ampModel) ? amp.ampModel : undefined,
    cabinetModel: resolvedCab,
    bassDb: finiteOrDefault(amp.bassDb, 0),
    midDb: finiteOrDefault(amp.midDb, 0),
    trebleDb: finiteOrDefault(amp.trebleDb, 0),
    namModelId: typeof amp.namModelId === 'string' && amp.namModelId.length > 0 ? amp.namModelId : null,
    namModelName:
      typeof amp.namModelName === 'string' && amp.namModelName.length > 0 ? amp.namModelName : null,
    customIrId: typeof amp.customIrId === 'string' && amp.customIrId.length > 0 ? amp.customIrId : null,
    customIrName:
      typeof amp.customIrName === 'string' && amp.customIrName.length > 0 ? amp.customIrName : null,
  }
}

export function resolveTrackAutoPitchParams(fx: TrackFxSummary): ResolvedTrackAutoPitchParams {
  const ap = fx.autoPitch
  if (!ap) {
    return DEFAULT_AUTOPITCH_PARAMS
  }
  const rawKey = typeof ap.key === 'number' && Number.isFinite(ap.key) ? Math.round(ap.key) : 0
  return {
    key: ((rawKey % 12) + 12) % 12,
    scale: isAutoPitchScale(ap.scale) ? ap.scale : DEFAULT_AUTOPITCH_PARAMS.scale,
    amount: clampOrDefault(ap.amount, 0, 100, DEFAULT_AUTOPITCH_PARAMS.amount),
    pitchShiftSemitones: clampOrDefault(
      ap.pitchShiftSemitones,
      AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES,
      AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES,
      DEFAULT_AUTOPITCH_PARAMS.pitchShiftSemitones,
    ),
    mix: clampOrDefault(ap.mix, 0, 100, DEFAULT_AUTOPITCH_PARAMS.mix),
    bypassDurationLimit: ap.bypassDurationLimit === true,
  }
}

export function sanitizeTrackEqParams(raw: unknown): TrackEqParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  const result: {
    enabled: boolean
    lowDb: number
    midDb: number
    highDb: number
    lowHz?: number
    midHz?: number
    midQ?: number
    highHz?: number
    hpfEnabled?: boolean
    hpfHz?: number
    lpfEnabled?: boolean
    lpfHz?: number
  } = {
    enabled: raw.enabled === true,
    lowDb: round1(finiteOrDefault(raw.lowDb, DEFAULT_EQ_PARAMS.lowDb)),
    midDb: round1(finiteOrDefault(raw.midDb, DEFAULT_EQ_PARAMS.midDb)),
    highDb: round1(finiteOrDefault(raw.highDb, DEFAULT_EQ_PARAMS.highDb)),
  }
  if (raw.lowHz !== undefined) {
    result.lowHz = Math.round(clampOrDefault(raw.lowHz, MIN_FILTER_HZ, MAX_FILTER_HZ, EQ_LOW_HZ))
  }
  if (raw.midHz !== undefined) {
    result.midHz = Math.round(clampOrDefault(raw.midHz, MIN_FILTER_HZ, MAX_FILTER_HZ, EQ_MID_HZ))
  }
  if (raw.midQ !== undefined) {
    result.midQ = round2(clampOrDefault(raw.midQ, MIN_FILTER_Q, MAX_FILTER_Q, EQ_MID_Q))
  }
  if (raw.highHz !== undefined) {
    result.highHz = Math.round(clampOrDefault(raw.highHz, MIN_FILTER_HZ, MAX_FILTER_HZ, EQ_HIGH_HZ))
  }
  if (raw.hpfEnabled !== undefined) {
    result.hpfEnabled = raw.hpfEnabled === true
  }
  if (raw.hpfHz !== undefined) {
    result.hpfHz = Math.round(clampOrDefault(raw.hpfHz, MIN_FILTER_HZ, MAX_FILTER_HZ, EQ_HPF_HZ))
  }
  if (raw.lpfEnabled !== undefined) {
    result.lpfEnabled = raw.lpfEnabled === true
  }
  if (raw.lpfHz !== undefined) {
    result.lpfHz = Math.round(clampOrDefault(raw.lpfHz, MIN_FILTER_HZ, MAX_FILTER_HZ, EQ_LPF_HZ))
  }
  return result
}

export function sanitizeTrackCompressorParams(raw: unknown): TrackCompressorParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  const result: {
    enabled: boolean
    thresholdDb: number
    ratio: number
    kneeDb?: number
    attackMs?: number
    releaseMs?: number
    autoMakeup?: boolean
    makeupDb?: number
  } = {
    enabled: raw.enabled === true,
    thresholdDb: round1(
      clampOrDefault(
        raw.thresholdDb,
        COMP_MIN_THRESHOLD_DB,
        COMP_MAX_THRESHOLD_DB,
        DEFAULT_COMP_PARAMS.thresholdDb,
      ),
    ),
    ratio: round1(Math.max(COMP_MIN_RATIO, finiteOrDefault(raw.ratio, DEFAULT_COMP_PARAMS.ratio))),
  }
  if (raw.kneeDb !== undefined) {
    result.kneeDb = round1(clampOrDefault(raw.kneeDb, COMP_MIN_KNEE_DB, COMP_MAX_KNEE_DB, COMP_KNEE_DB))
  }
  if (raw.attackMs !== undefined) {
    result.attackMs = round1(clampOrDefault(raw.attackMs, 0, 1000, COMP_ATTACK_MS))
  }
  if (raw.releaseMs !== undefined) {
    result.releaseMs = round1(clampOrDefault(raw.releaseMs, 0, 1000, COMP_RELEASE_MS))
  }
  if (raw.autoMakeup !== undefined) {
    result.autoMakeup = raw.autoMakeup !== false
  }
  if (raw.makeupDb !== undefined) {
    result.makeupDb = round1(finiteOrDefault(raw.makeupDb, 0))
  }
  return result
}

export function sanitizeTrackAmpParams(raw: unknown): TrackAmpParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  const tone = Math.round(clampOrDefault(raw.tone, 0, 100, DEFAULT_AMP_PARAMS.tone))
  const result: {
    enabled: boolean
    drive: number
    tone: number
    mode?: AmpDistortionMode
    toneHz?: number
    cabSimEnabled?: boolean
    mix?: number
    outputGainDb?: number
    ampModel?: AmpModel
    cabinetModel?: CabinetModel
    bassDb?: number
    midDb?: number
    trebleDb?: number
    namModelId?: string | null
    namModelName?: string | null
    customIrId?: string | null
    customIrName?: string | null
  } = {
    enabled: raw.enabled === true,
    drive: round1(Math.max(0, finiteOrDefault(raw.drive, DEFAULT_AMP_PARAMS.drive))),
    tone,
  }
  if (raw.mode !== undefined) {
    result.mode = isAmpDistortionMode(raw.mode) ? raw.mode : DEFAULT_AMP_PARAMS.mode
  }
  if (raw.toneHz !== undefined) {
    result.toneHz = Math.round(
      clampOrDefault(raw.toneHz, MIN_FILTER_HZ, MAX_FILTER_HZ, computeAmpCabinetCutoffHz(tone)),
    )
  }
  if (raw.cabSimEnabled !== undefined) {
    result.cabSimEnabled = raw.cabSimEnabled !== false
  }
  if (raw.mix !== undefined) {
    result.mix = Math.round(clampOrDefault(raw.mix, 0, 100, 100))
  }
  if (raw.outputGainDb !== undefined) {
    result.outputGainDb = round1(finiteOrDefault(raw.outputGainDb, 0))
  }
  if (raw.ampModel !== undefined) {
    if (isAmpModel(raw.ampModel)) {
      result.ampModel = raw.ampModel
    }
  }
  if (raw.cabinetModel !== undefined) {
    if (isCabinetModel(raw.cabinetModel)) {
      result.cabinetModel = raw.cabinetModel
    }
  }
  if (raw.bassDb !== undefined) {
    result.bassDb = round1(finiteOrDefault(raw.bassDb, 0))
  }
  if (raw.midDb !== undefined) {
    result.midDb = round1(finiteOrDefault(raw.midDb, 0))
  }
  if (raw.trebleDb !== undefined) {
    result.trebleDb = round1(finiteOrDefault(raw.trebleDb, 0))
  }
  if (raw.namModelId !== undefined) {
    result.namModelId = typeof raw.namModelId === 'string' && raw.namModelId.length > 0 ? raw.namModelId : null
  }
  if (raw.namModelName !== undefined) {
    result.namModelName =
      typeof raw.namModelName === 'string' && raw.namModelName.length > 0 ? raw.namModelName : null
  }
  if (raw.customIrId !== undefined) {
    result.customIrId = typeof raw.customIrId === 'string' && raw.customIrId.length > 0 ? raw.customIrId : null
  }
  if (raw.customIrName !== undefined) {
    result.customIrName =
      typeof raw.customIrName === 'string' && raw.customIrName.length > 0 ? raw.customIrName : null
  }
  return result
}

export function sanitizeTrackAutoPitchParams(raw: unknown): TrackAutoPitchParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  const rawKey =
    typeof raw.key === 'number' && Number.isFinite(raw.key)
      ? Math.round(raw.key)
      : DEFAULT_AUTOPITCH_PARAMS.key
  const normalizedKey = ((rawKey % 12) + 12) % 12
  const result: {
    key: number
    scale: AutoPitchScale
    amount: number
    pitchShiftSemitones?: number
    mix?: number
    bypassDurationLimit?: boolean
  } = {
    key: normalizedKey,
    scale: isAutoPitchScale(raw.scale) ? raw.scale : DEFAULT_AUTOPITCH_PARAMS.scale,
    amount: Math.round(clampOrDefault(raw.amount, 0, 100, DEFAULT_AUTOPITCH_PARAMS.amount)),
  }
  if (raw.pitchShiftSemitones !== undefined) {
    result.pitchShiftSemitones = round1(
      clampOrDefault(
        raw.pitchShiftSemitones,
        AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES,
        AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES,
        0,
      ),
    )
  }
  if (raw.mix !== undefined) {
    result.mix = Math.round(clampOrDefault(raw.mix, 0, 100, 100))
  }
  if (raw.bypassDurationLimit !== undefined) {
    result.bypassDurationLimit = raw.bypassDurationLimit === true
  }
  return result
}

export function sanitizeTrackFxSummary(raw: unknown): TrackFxSummary {
  if (!isRecord(raw)) {
    return { fxEnabled: false, autoPitchEnabled: false }
  }
  const eq = sanitizeTrackEqParams(raw.eq)
  const compressor = sanitizeTrackCompressorParams(raw.compressor)
  const amp = sanitizeTrackAmpParams(raw.amp)
  const autoPitch = sanitizeTrackAutoPitchParams(raw.autoPitch)
  const noiseGate = sanitizeTrackNoiseGateParams(raw.noiseGate)
  const autoWah = sanitizeTrackAutoWahParams(raw.autoWah)
  const chorus = sanitizeTrackChorusParams(raw.chorus)
  const flanger = sanitizeTrackFlangerParams(raw.flanger)
  const phaser = sanitizeTrackPhaserParams(raw.phaser)
  const tremolo = sanitizeTrackTremoloParams(raw.tremolo)
  const delay = sanitizeTrackDelayParams(raw.delay)
  const reverb = sanitizeTrackReverbParams(raw.reverb)
  return {
    fxEnabled: raw.fxEnabled === true,
    autoPitchEnabled: raw.autoPitchEnabled === true,
    ...(eq ? { eq } : {}),
    ...(compressor ? { compressor } : {}),
    ...(amp ? { amp } : {}),
    ...(autoPitch ? { autoPitch } : {}),
    ...(noiseGate ? { noiseGate } : {}),
    ...(autoWah ? { autoWah } : {}),
    ...(chorus ? { chorus } : {}),
    ...(flanger ? { flanger } : {}),
    ...(phaser ? { phaser } : {}),
    ...(tremolo ? { tremolo } : {}),
    ...(delay ? { delay } : {}),
    ...(reverb ? { reverb } : {}),
  }
}

export interface TrackFxPatch {
  readonly fxEnabled?: boolean
  readonly autoPitchEnabled?: boolean
  readonly eq?: Partial<TrackEqParams>
  readonly compressor?: Partial<TrackCompressorParams>
  readonly amp?: Partial<TrackAmpParams>
  readonly autoPitch?: Partial<TrackAutoPitchParams>
  readonly noiseGate?: Partial<TrackNoiseGateParams>
  readonly autoWah?: Partial<TrackAutoWahParams>
  readonly chorus?: Partial<TrackChorusParams>
  readonly flanger?: Partial<TrackFlangerParams>
  readonly phaser?: Partial<TrackPhaserParams>
  readonly tremolo?: Partial<TrackTremoloParams>
  readonly delay?: Partial<TrackDelayParams>
  readonly reverb?: Partial<TrackReverbParams>
}

export function mergeTrackFxPatch(current: TrackFxSummary, patch: TrackFxPatch): TrackFxSummary {
  const baseEq: TrackEqParams = current.eq ?? {
    enabled: DEFAULT_EQ_PARAMS.enabled,
    lowDb: DEFAULT_EQ_PARAMS.lowDb,
    midDb: DEFAULT_EQ_PARAMS.midDb,
    highDb: DEFAULT_EQ_PARAMS.highDb,
  }
  const baseComp: TrackCompressorParams = current.compressor ?? {
    enabled: DEFAULT_COMP_PARAMS.enabled,
    thresholdDb: DEFAULT_COMP_PARAMS.thresholdDb,
    ratio: DEFAULT_COMP_PARAMS.ratio,
  }
  const baseAmp: TrackAmpParams = current.amp ?? {
    enabled: DEFAULT_AMP_PARAMS.enabled,
    drive: DEFAULT_AMP_PARAMS.drive,
    tone: DEFAULT_AMP_PARAMS.tone,
  }
  const baseAutoPitch: TrackAutoPitchParams = current.autoPitch ?? {
    key: DEFAULT_AUTOPITCH_PARAMS.key,
    scale: DEFAULT_AUTOPITCH_PARAMS.scale,
    amount: DEFAULT_AUTOPITCH_PARAMS.amount,
  }

  const nextEq = patch.eq ? sanitizeTrackEqParams({ ...baseEq, ...patch.eq }) : current.eq
  const nextComp = patch.compressor
    ? sanitizeTrackCompressorParams({ ...baseComp, ...patch.compressor })
    : current.compressor
  const nextAmp = patch.amp ? sanitizeTrackAmpParams({ ...baseAmp, ...patch.amp }) : current.amp
  const nextAutoPitch = patch.autoPitch
    ? sanitizeTrackAutoPitchParams({ ...baseAutoPitch, ...patch.autoPitch })
    : current.autoPitch
  const nextNoiseGate = patch.noiseGate
    ? sanitizeTrackNoiseGateParams({ ...(current.noiseGate ?? DEFAULT_NOISE_GATE_PARAMS), ...patch.noiseGate })
    : current.noiseGate
  const nextAutoWah = patch.autoWah
    ? sanitizeTrackAutoWahParams({ ...(current.autoWah ?? DEFAULT_AUTO_WAH_PARAMS), ...patch.autoWah })
    : current.autoWah
  const nextChorus = patch.chorus
    ? sanitizeTrackChorusParams({ ...(current.chorus ?? DEFAULT_CHORUS_PARAMS), ...patch.chorus })
    : current.chorus
  const nextFlanger = patch.flanger
    ? sanitizeTrackFlangerParams({ ...(current.flanger ?? DEFAULT_FLANGER_PARAMS), ...patch.flanger })
    : current.flanger
  const nextPhaser = patch.phaser
    ? sanitizeTrackPhaserParams({ ...(current.phaser ?? DEFAULT_PHASER_PARAMS), ...patch.phaser })
    : current.phaser
  const nextTremolo = patch.tremolo
    ? sanitizeTrackTremoloParams({ ...(current.tremolo ?? DEFAULT_TREMOLO_PARAMS), ...patch.tremolo })
    : current.tremolo
  const nextDelay = patch.delay
    ? sanitizeTrackDelayParams({ ...(current.delay ?? DEFAULT_DELAY_PARAMS), ...patch.delay })
    : current.delay
  const nextReverb = patch.reverb
    ? sanitizeTrackReverbParams({ ...(current.reverb ?? DEFAULT_REVERB_PARAMS), ...patch.reverb })
    : current.reverb

  return {
    fxEnabled: patch.fxEnabled ?? current.fxEnabled,
    autoPitchEnabled: patch.autoPitchEnabled ?? current.autoPitchEnabled,
    ...(nextEq ? { eq: nextEq } : {}),
    ...(nextComp ? { compressor: nextComp } : {}),
    ...(nextAmp ? { amp: nextAmp } : {}),
    ...(nextAutoPitch ? { autoPitch: nextAutoPitch } : {}),
    ...(nextNoiseGate ? { noiseGate: nextNoiseGate } : {}),
    ...(nextAutoWah ? { autoWah: nextAutoWah } : {}),
    ...(nextChorus ? { chorus: nextChorus } : {}),
    ...(nextFlanger ? { flanger: nextFlanger } : {}),
    ...(nextPhaser ? { phaser: nextPhaser } : {}),
    ...(nextTremolo ? { tremolo: nextTremolo } : {}),
    ...(nextDelay ? { delay: nextDelay } : {}),
    ...(nextReverb ? { reverb: nextReverb } : {}),
  }
}

export function isEqActive(fx: TrackFxSummary): boolean {
  if (!fx.fxEnabled) {
    return false
  }
  const eq = fx.eq
  if (!eq || !eq.enabled) {
    return false
  }
  return (
    eq.lowDb !== 0 ||
    eq.midDb !== 0 ||
    eq.highDb !== 0 ||
    eq.hpfEnabled === true ||
    eq.lpfEnabled === true
  )
}

export function isCompressorActive(fx: TrackFxSummary): boolean {
  return fx.fxEnabled && fx.compressor?.enabled === true
}

export function isAmpActive(fx: TrackFxSummary): boolean {
  return fx.fxEnabled && fx.amp?.enabled === true
}

export function isTrackFxNeutral(fx: TrackFxSummary): boolean {
  return (
    !isEqActive(fx) &&
    !isCompressorActive(fx) &&
    !isAmpActive(fx) &&
    !isNoiseGateActive(fx) &&
    !isAutoWahActive(fx) &&
    !isChorusActive(fx) &&
    !isFlangerActive(fx) &&
    !isPhaserActive(fx) &&
    !isTremoloActive(fx) &&
    !isDelayActive(fx) &&
    !isReverbActive(fx)
  )
}

export function computeFxTopologyKey(fx: TrackFxSummary): string {
  const eqOn = isEqActive(fx)
  const compOn = isCompressorActive(fx)
  const ampOn = isAmpActive(fx)
  const eqResolved = eqOn ? resolveTrackEqParams(fx) : null
  const ampResolved = ampOn ? resolveTrackAmpParams(fx) : null

  const eqPart = eqOn
    ? eqResolved && (eqResolved.hpfEnabled || eqResolved.lpfEnabled)
      ? `1(h${eqResolved.hpfEnabled ? 1 : 0}l${eqResolved.lpfEnabled ? 1 : 0})`
      : '1'
    : '0'
  const compPart = compOn ? '1' : '0'
  const ampPart = ampOn
    ? ampResolved && (!ampResolved.cabSimEnabled || ampResolved.cabinetModel === 'off')
      ? ampResolved.ampModel === 'nam_custom'
        ? `1(nocab,nam:${ampResolved.namModelId ?? 'none'})`
        : '1(nocab)'
      : fx.amp?.cabinetModel || ampResolved?.ampModel === 'nam_custom'
        ? (() => {
            const cab =
              ampResolved?.cabinetModel === 'custom_ir'
                ? `custom_ir:${ampResolved.customIrId ?? 'none'}`
                : (fx.amp?.cabinetModel ?? ampResolved?.cabinetModel ?? '4x12_v30')
            const namSuffix =
              ampResolved?.ampModel === 'nam_custom'
                ? `,nam:${ampResolved.namModelId ?? 'none'}`
                : ''
            return `1(cab:${cab}${namSuffix})`
          })()
        : '1'
    : '0'

  const base = `${eqPart}:${compPart}:${ampPart}`
  const extParts: string[] = []
  if (isNoiseGateActive(fx)) extParts.push('ng')
  if (isAutoWahActive(fx)) extParts.push('aw')
  if (isPhaserActive(fx)) extParts.push(`ph${resolveTrackPhaserParams(fx).stages}`)
  if (isFlangerActive(fx)) extParts.push('fl')
  if (isChorusActive(fx)) extParts.push('ch')
  if (isTremoloActive(fx)) extParts.push('tr')
  if (isDelayActive(fx)) extParts.push(resolveTrackDelayParams(fx).pingPong ? 'dl(pp)' : 'dl')
  if (isReverbActive(fx)) extParts.push(`rv(${resolveTrackReverbParams(fx).mode})`)

  return extParts.length > 0 ? `${base}|${extParts.join('|')}` : base
}

export function computeCompressorMakeupDb(thresholdDb: number, ratio: number): number {
  const safeThreshold = clamp(thresholdDb, -60, COMP_MAX_THRESHOLD_DB)
  const safeRatio = clamp(ratio, COMP_MIN_RATIO, COMP_MAX_RATIO)
  return Math.min(16, Math.max(0, -safeThreshold * (1 - 1 / safeRatio) * 0.3))
}

export function computeCompressorMakeupGain(thresholdDb: number, ratio: number): number {
  const db = computeCompressorMakeupDb(thresholdDb, ratio)
  return Math.pow(10, db / 20)
}

export function computeCompressorEffectiveMakeupGain(comp: ResolvedTrackCompressorParams): number {
  if (comp.autoMakeup) {
    return computeCompressorMakeupGain(comp.thresholdDb, comp.ratio)
  }
  return dbToLinearGain(comp.makeupDb)
}

/**
 * Continuous pre-gain driving the guitar amp stage:
 * - 0..100%: exponential 1x..25x (0..+28 dB)
 * - >100%: quadratic high-gain / fuzz extension (e.g. 400% -> 400x, 1000% -> 2500x)
 */
export function computeAmpPreGain(drive: number): number {
  if (!Number.isFinite(drive) || drive <= 0) {
    return 1
  }
  if (drive <= 100) {
    return Math.pow(25, drive / 100)
  }
  const scaled = drive / 100
  return Math.min(1e6, 25 * scaled * scaled)
}

/**
 * Logarithmic cabinet LPF cutoff (500 Hz .. 10,000 Hz) for legacy 0..100 tone knob.
 */
export function computeAmpCabinetCutoffHz(tone: number): number {
  const safeTone = clamp(tone, 0, 100)
  return 500 * Math.pow(20, safeTone / 100)
}

export function computeAmpMakeupGain(drive: number): number {
  if (!Number.isFinite(drive) || drive <= 0) {
    return 1
  }
  if (drive <= 100) {
    return 1 / (1 + Math.pow(drive / 100, 0.75) * 1.4)
  }
  return Math.max(0.15, 1 / (1 + Math.pow(drive / 100, 0.75) * 1.4))
}

const ampCurveCache = new Map<string, Float32Array<ArrayBuffer>>()

/**
 * 2048-point distortion curve cached per (mode, drive).
 * Supports tube / overdrive / fuzz / rectify and unrestricted >100% high-gain drive.
 * Strictly bounded to [-1, 1] with exact zero-crossing at x=0 to prevent DC clicks.
 */
export function createGuitarAmpCurve(
  drive: number,
  mode: AmpDistortionMode = 'tube',
): Float32Array<ArrayBuffer> {
  const safeDrive = Number.isFinite(drive) && drive >= 0 ? drive : 0
  const quantizedDrive = Math.round(safeDrive * 10) / 10
  const safeMode: AmpDistortionMode = isAmpDistortionMode(mode) ? mode : 'tube'
  const cacheKey = `${safeMode}:${quantizedDrive}`
  const cached = ampCurveCache.get(cacheKey)
  if (cached) {
    return cached
  }

  const d = quantizedDrive / 100
  const curve = new Float32Array(new ArrayBuffer(AMP_CURVE_SAMPLES * 4))

  if (safeMode === 'tube') {
    const kPos = d <= 1 ? 1.2 + Math.pow(d, 1.4) * 10.8 : 12 + (d - 1) * 22
    const kNeg = d <= 1 ? 1.2 + Math.pow(d, 1.4) * 7.2 : 8.4 + (d - 1) * 16
    const normPos = Math.tanh(kPos) || 1
    const normNeg = Math.tanh(kNeg) || 1
    const hardBoost =
      d <= 1 ? 1 + Math.max(0, (d - 0.5) * 2) * 0.65 : 1.65 + Math.log1p(d - 1) * 1.2
    for (let i = 0; i < AMP_CURVE_SAMPLES; i++) {
      const x = (i * 2) / (AMP_CURVE_SAMPLES - 1) - 1
      const y = x >= 0 ? Math.tanh(kPos * x) / normPos : Math.tanh(kNeg * x) / normNeg
      curve[i] = Math.max(-1, Math.min(1, y * hardBoost))
    }
  } else if (safeMode === 'overdrive') {
    const k = 1.5 + Math.pow(d, 1.25) * 14
    const norm = Math.atan(k) || 1
    const boost = 1 + Math.log1p(d) * 0.75
    for (let i = 0; i < AMP_CURVE_SAMPLES; i++) {
      const x = (i * 2) / (AMP_CURVE_SAMPLES - 1) - 1
      const y = (Math.atan(k * x) / norm) * boost
      curve[i] = Math.max(-1, Math.min(1, y))
    }
  } else if (safeMode === 'fuzz') {
    const k = 2.5 + Math.pow(d, 1.35) * 35
    const boost = 1.15 + Math.log1p(d) * 1.35
    for (let i = 0; i < AMP_CURVE_SAMPLES; i++) {
      const x = (i * 2) / (AMP_CURVE_SAMPLES - 1) - 1
      const raw =
        x >= 0
          ? Math.tanh(k * x)
          : Math.tanh(k * 0.82 * x) - 0.1 * Math.tanh(k * x * x)
      curve[i] = Math.max(-1, Math.min(1, raw * boost))
    }
  } else {
    // rectify: full-wave octave-up rectifier blend (DC offset cleaned by post-shaper DC blocker)
    const k = 2 + Math.pow(d, 1.3) * 24
    const rectMix = Math.min(0.95, 0.45 + d * 0.35)
    for (let i = 0; i < AMP_CURVE_SAMPLES; i++) {
      const x = (i * 2) / (AMP_CURVE_SAMPLES - 1) - 1
      const rectified = Math.abs(x) * rectMix + x * (1 - rectMix * 0.6)
      const y = Math.tanh(k * rectified)
      curve[i] = Math.max(-1, Math.min(1, y))
    }
  }

  if (ampCurveCache.size >= MAX_AMP_CURVE_CACHE) {
    const oldest = ampCurveCache.keys().next().value
    if (oldest !== undefined) {
      ampCurveCache.delete(oldest)
    }
  }
  ampCurveCache.set(cacheKey, curve)
  return curve
}
