import type {
  AmpDistortionMode,
  AmpModel,
  CabinetModel,
  FxSyncDivision,
  PhaserStages,
  ReverbMode,
  TrackAutoWahParams,
  TrackChorusParams,
  TrackDelayParams,
  TrackFlangerParams,
  TrackFxSummary,
  TrackNoiseGateParams,
  TrackPhaserParams,
  TrackReverbParams,
  TrackTremoloParams,
  TremoloWaveform,
} from '../types/studio.ts'

export const VALID_AMP_MODELS: readonly AmpModel[] = [
  'clean_jc',
  'american_twin',
  'vintage_tweed',
  'british_vox',
  'british_plexi',
  'modern_metal',
  'mesa_boogie',
  'vintage_fuzz',
  'bass_svt',
  'nam_custom',
]

export const VALID_CABINET_MODELS: readonly CabinetModel[] = [
  'off',
  '1x12_combo',
  '2x12_open',
  '4x12_v30',
  '4x10_bass',
  'custom_ir',
]

export const VALID_FX_SYNC_DIVISIONS: readonly FxSyncDivision[] = [
  'free',
  '1/4',
  '1/8',
  '1/8d',
  '1/16',
]

export const VALID_TREMOLO_WAVEFORMS: readonly TremoloWaveform[] = [
  'sine',
  'triangle',
  'square',
]

export const VALID_PHASER_STAGES: readonly PhaserStages[] = [4, 6, 8]

export const VALID_REVERB_MODES: readonly ReverbMode[] = [
  'room',
  'hall',
  'plate',
  'spring',
  'cathedral',
]

export const DEFAULT_NOISE_GATE_PARAMS: TrackNoiseGateParams = {
  enabled: false,
  thresholdDb: -45,
  attackMs: 2,
  holdMs: 40,
  releaseMs: 120,
  rangeDb: -60,
}

export const DEFAULT_AUTO_WAH_PARAMS: TrackAutoWahParams = {
  enabled: false,
  sensitivity: 65,
  baseHz: 280,
  maxHz: 2600,
  q: 4.5,
  attackMs: 8,
  releaseMs: 140,
  mix: 85,
}

export const DEFAULT_CHORUS_PARAMS: TrackChorusParams = {
  enabled: false,
  rateHz: 0.8,
  depthMs: 4.5,
  delayMs: 14,
  mix: 40,
}

export const DEFAULT_FLANGER_PARAMS: TrackFlangerParams = {
  enabled: false,
  rateHz: 0.35,
  depthMs: 2.2,
  delayMs: 3.5,
  feedback: 45,
  mix: 50,
}

export const DEFAULT_PHASER_PARAMS: TrackPhaserParams = {
  enabled: false,
  stages: 4,
  rateHz: 0.5,
  depth: 70,
  baseHz: 420,
  feedback: 35,
  mix: 50,
}

export const DEFAULT_TREMOLO_PARAMS: TrackTremoloParams = {
  enabled: false,
  rateHz: 4.5,
  syncDivision: 'free',
  depth: 60,
  waveform: 'sine',
  stereoPhaseDeg: 0,
}

export const DEFAULT_DELAY_PARAMS: TrackDelayParams = {
  enabled: false,
  timeMs: 320,
  syncDivision: 'free',
  feedback: 35,
  toneHz: 4800,
  pingPong: false,
  mix: 28,
}

export const DEFAULT_REVERB_PARAMS: TrackReverbParams = {
  enabled: false,
  mode: 'hall',
  preDelayMs: 18,
  decaySec: 1.8,
  dampingHz: 6200,
  mix: 25,
}

export interface AmpModelProfile {
  readonly id: AmpModel
  readonly label: string
  readonly hpfHz: number
  readonly midContourHz: number
  readonly midContourDb: number
  readonly midContourQ: number
  readonly preGainScale: number
  readonly makeupDb: number
  readonly shaperMode: AmpDistortionMode
  readonly asymmetry: number
  readonly stageDriveBias: number
  readonly defaultCabinet: CabinetModel
}

export const AMP_MODEL_PROFILES: Record<AmpModel, AmpModelProfile> = {
  clean_jc: {
    id: 'clean_jc',
    label: 'Clean JC',
    hpfHz: 65,
    midContourHz: 2400,
    midContourDb: 1.5,
    midContourQ: 0.9,
    preGainScale: 0.55,
    makeupDb: 2.0,
    shaperMode: 'tube',
    asymmetry: 0.05,
    stageDriveBias: 0.65,
    defaultCabinet: '2x12_open',
  },
  american_twin: {
    id: 'american_twin',
    label: 'American Twin',
    hpfHz: 70,
    midContourHz: 450,
    midContourDb: -2.5,
    midContourQ: 1.1,
    preGainScale: 0.9,
    makeupDb: 1.0,
    shaperMode: 'tube',
    asymmetry: 0.14,
    stageDriveBias: 0.85,
    defaultCabinet: '2x12_open',
  },
  vintage_tweed: {
    id: 'vintage_tweed',
    label: 'Vintage Tweed',
    hpfHz: 85,
    midContourHz: 580,
    midContourDb: 3.0,
    midContourQ: 1.0,
    preGainScale: 1.35,
    makeupDb: 0.0,
    shaperMode: 'tube',
    asymmetry: 0.25,
    stageDriveBias: 1.15,
    defaultCabinet: '1x12_combo',
  },
  british_vox: {
    id: 'british_vox',
    label: 'British Vox',
    hpfHz: 95,
    midContourHz: 1800,
    midContourDb: 3.5,
    midContourQ: 1.2,
    preGainScale: 1.45,
    makeupDb: 0.0,
    shaperMode: 'overdrive',
    asymmetry: 0.18,
    stageDriveBias: 1.2,
    defaultCabinet: '2x12_open',
  },
  british_plexi: {
    id: 'british_plexi',
    label: 'British Plexi',
    hpfHz: 100,
    midContourHz: 950,
    midContourDb: 4.0,
    midContourQ: 1.0,
    preGainScale: 2.1,
    makeupDb: -1.0,
    shaperMode: 'overdrive',
    asymmetry: 0.28,
    stageDriveBias: 1.55,
    defaultCabinet: '4x12_v30',
  },
  modern_metal: {
    id: 'modern_metal',
    label: 'Modern Metal',
    hpfHz: 125,
    midContourHz: 1650,
    midContourDb: 4.5,
    midContourQ: 1.3,
    preGainScale: 3.4,
    makeupDb: -2.5,
    shaperMode: 'rectify',
    asymmetry: 0.32,
    stageDriveBias: 2.1,
    defaultCabinet: '4x12_v30',
  },
  mesa_boogie: {
    id: 'mesa_boogie',
    label: 'Mesa Boogie',
    hpfHz: 95,
    midContourHz: 750,
    midContourDb: -4.5,
    midContourQ: 1.3,
    preGainScale: 3.4,
    makeupDb: -2.0,
    shaperMode: 'rectify',
    asymmetry: 0.34,
    stageDriveBias: 1.55,
    defaultCabinet: '4x12_v30',
  },
  vintage_fuzz: {
    id: 'vintage_fuzz',
    label: 'Vintage Fuzz',
    hpfHz: 75,
    midContourHz: 380,
    midContourDb: 3.0,
    midContourQ: 0.9,
    preGainScale: 3.8,
    makeupDb: -2.0,
    shaperMode: 'fuzz',
    asymmetry: 0.38,
    stageDriveBias: 2.3,
    defaultCabinet: '4x12_v30',
  },
  bass_svt: {
    id: 'bass_svt',
    label: 'Bass SVT',
    hpfHz: 32,
    midContourHz: 220,
    midContourDb: 3.0,
    midContourQ: 0.85,
    preGainScale: 1.15,
    makeupDb: 1.0,
    shaperMode: 'tube',
    asymmetry: 0.16,
    stageDriveBias: 0.95,
    defaultCabinet: '4x10_bass',
  },
  nam_custom: {
    id: 'nam_custom',
    label: 'NAM Custom (Reserved)',
    hpfHz: 70,
    midContourHz: 1000,
    midContourDb: 0,
    midContourQ: 1.0,
    preGainScale: 1.0,
    makeupDb: 0,
    shaperMode: 'tube',
    asymmetry: 0.15,
    stageDriveBias: 1.0,
    defaultCabinet: '4x12_v30',
  },
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function clampOrDefault(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback
  }
  return Math.min(max, Math.max(min, value))
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export function isAmpModel(value: unknown): value is AmpModel {
  return typeof value === 'string' && (VALID_AMP_MODELS as readonly string[]).includes(value)
}

export function isCabinetModel(value: unknown): value is CabinetModel {
  return typeof value === 'string' && (VALID_CABINET_MODELS as readonly string[]).includes(value)
}

export function isFxSyncDivision(value: unknown): value is FxSyncDivision {
  return typeof value === 'string' && (VALID_FX_SYNC_DIVISIONS as readonly string[]).includes(value)
}

export function isTremoloWaveform(value: unknown): value is TremoloWaveform {
  return (
    typeof value === 'string' && (VALID_TREMOLO_WAVEFORMS as readonly string[]).includes(value)
  )
}

export function isPhaserStages(value: unknown): value is PhaserStages {
  return value === 4 || value === 6 || value === 8
}

export function isReverbMode(value: unknown): value is ReverbMode {
  return typeof value === 'string' && (VALID_REVERB_MODES as readonly string[]).includes(value)
}

export function sanitizeTrackNoiseGateParams(raw: unknown): TrackNoiseGateParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  return {
    enabled: raw.enabled === true,
    thresholdDb: round1(clampOrDefault(raw.thresholdDb, -96, 0, DEFAULT_NOISE_GATE_PARAMS.thresholdDb)),
    attackMs: round1(clampOrDefault(raw.attackMs, 0.1, 200, DEFAULT_NOISE_GATE_PARAMS.attackMs)),
    holdMs: round1(clampOrDefault(raw.holdMs, 0, 1000, DEFAULT_NOISE_GATE_PARAMS.holdMs)),
    releaseMs: round1(clampOrDefault(raw.releaseMs, 5, 2000, DEFAULT_NOISE_GATE_PARAMS.releaseMs)),
    rangeDb: round1(clampOrDefault(raw.rangeDb, -96, 0, DEFAULT_NOISE_GATE_PARAMS.rangeDb)),
  }
}

export function sanitizeTrackAutoWahParams(raw: unknown): TrackAutoWahParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  const baseHz = Math.round(clampOrDefault(raw.baseHz, 40, 8000, DEFAULT_AUTO_WAH_PARAMS.baseHz))
  const rawMaxHz = Math.round(clampOrDefault(raw.maxHz, 80, 16000, DEFAULT_AUTO_WAH_PARAMS.maxHz))
  return {
    enabled: raw.enabled === true,
    sensitivity: round1(clampOrDefault(raw.sensitivity, 0, 200, DEFAULT_AUTO_WAH_PARAMS.sensitivity)),
    baseHz,
    maxHz: Math.max(baseHz + 20, rawMaxHz),
    q: round2(clampOrDefault(raw.q, 0.5, 20, DEFAULT_AUTO_WAH_PARAMS.q)),
    attackMs: round1(clampOrDefault(raw.attackMs, 0.5, 200, DEFAULT_AUTO_WAH_PARAMS.attackMs)),
    releaseMs: round1(clampOrDefault(raw.releaseMs, 5, 1000, DEFAULT_AUTO_WAH_PARAMS.releaseMs)),
    mix: Math.round(clampOrDefault(raw.mix, 0, 100, DEFAULT_AUTO_WAH_PARAMS.mix)),
  }
}

export function sanitizeTrackChorusParams(raw: unknown): TrackChorusParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  return {
    enabled: raw.enabled === true,
    rateHz: round2(clampOrDefault(raw.rateHz, 0.05, 15, DEFAULT_CHORUS_PARAMS.rateHz)),
    depthMs: round2(clampOrDefault(raw.depthMs, 0, 20, DEFAULT_CHORUS_PARAMS.depthMs)),
    delayMs: round1(clampOrDefault(raw.delayMs, 2, 40, DEFAULT_CHORUS_PARAMS.delayMs)),
    mix: Math.round(clampOrDefault(raw.mix, 0, 100, DEFAULT_CHORUS_PARAMS.mix)),
  }
}

export function sanitizeTrackFlangerParams(raw: unknown): TrackFlangerParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  return {
    enabled: raw.enabled === true,
    rateHz: round2(clampOrDefault(raw.rateHz, 0.05, 15, DEFAULT_FLANGER_PARAMS.rateHz)),
    depthMs: round2(clampOrDefault(raw.depthMs, 0, 12, DEFAULT_FLANGER_PARAMS.depthMs)),
    delayMs: round2(clampOrDefault(raw.delayMs, 0.2, 20, DEFAULT_FLANGER_PARAMS.delayMs)),
    feedback: round1(clampOrDefault(raw.feedback, -95, 95, DEFAULT_FLANGER_PARAMS.feedback)),
    mix: Math.round(clampOrDefault(raw.mix, 0, 100, DEFAULT_FLANGER_PARAMS.mix)),
  }
}

export function sanitizeTrackPhaserParams(raw: unknown): TrackPhaserParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  return {
    enabled: raw.enabled === true,
    stages: isPhaserStages(raw.stages) ? raw.stages : DEFAULT_PHASER_PARAMS.stages,
    rateHz: round2(clampOrDefault(raw.rateHz, 0.05, 15, DEFAULT_PHASER_PARAMS.rateHz)),
    depth: Math.round(clampOrDefault(raw.depth, 0, 100, DEFAULT_PHASER_PARAMS.depth)),
    baseHz: Math.round(clampOrDefault(raw.baseHz, 80, 5000, DEFAULT_PHASER_PARAMS.baseHz)),
    feedback: round1(clampOrDefault(raw.feedback, -95, 95, DEFAULT_PHASER_PARAMS.feedback)),
    mix: Math.round(clampOrDefault(raw.mix, 0, 100, DEFAULT_PHASER_PARAMS.mix)),
  }
}

export function sanitizeTrackTremoloParams(raw: unknown): TrackTremoloParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  return {
    enabled: raw.enabled === true,
    rateHz: round2(clampOrDefault(raw.rateHz, 0.1, 30, DEFAULT_TREMOLO_PARAMS.rateHz)),
    ...(raw.syncDivision !== undefined
      ? {
          syncDivision: isFxSyncDivision(raw.syncDivision)
            ? raw.syncDivision
            : DEFAULT_TREMOLO_PARAMS.syncDivision,
        }
      : {}),
    depth: Math.round(clampOrDefault(raw.depth, 0, 100, DEFAULT_TREMOLO_PARAMS.depth)),
    waveform: isTremoloWaveform(raw.waveform) ? raw.waveform : DEFAULT_TREMOLO_PARAMS.waveform,
    stereoPhaseDeg: Math.round(
      clampOrDefault(raw.stereoPhaseDeg, 0, 180, DEFAULT_TREMOLO_PARAMS.stereoPhaseDeg),
    ),
  }
}

export function sanitizeTrackDelayParams(raw: unknown): TrackDelayParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  return {
    enabled: raw.enabled === true,
    timeMs: Math.round(clampOrDefault(raw.timeMs, 1, 2000, DEFAULT_DELAY_PARAMS.timeMs)),
    ...(raw.syncDivision !== undefined
      ? {
          syncDivision: isFxSyncDivision(raw.syncDivision)
            ? raw.syncDivision
            : DEFAULT_DELAY_PARAMS.syncDivision,
        }
      : {}),
    feedback: round1(clampOrDefault(raw.feedback, 0, 95, DEFAULT_DELAY_PARAMS.feedback)),
    toneHz: Math.round(clampOrDefault(raw.toneHz, 200, 18000, DEFAULT_DELAY_PARAMS.toneHz)),
    pingPong: raw.pingPong === true,
    mix: Math.round(clampOrDefault(raw.mix, 0, 100, DEFAULT_DELAY_PARAMS.mix)),
  }
}

export function sanitizeTrackReverbParams(raw: unknown): TrackReverbParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  return {
    enabled: raw.enabled === true,
    mode: isReverbMode(raw.mode) ? raw.mode : DEFAULT_REVERB_PARAMS.mode,
    preDelayMs: round1(clampOrDefault(raw.preDelayMs, 0, 250, DEFAULT_REVERB_PARAMS.preDelayMs)),
    decaySec: round2(clampOrDefault(raw.decaySec, 0.1, 12, DEFAULT_REVERB_PARAMS.decaySec)),
    dampingHz: Math.round(clampOrDefault(raw.dampingHz, 400, 18000, DEFAULT_REVERB_PARAMS.dampingHz)),
    mix: Math.round(clampOrDefault(raw.mix, 0, 100, DEFAULT_REVERB_PARAMS.mix)),
  }
}

export function resolveTrackNoiseGateParams(fx: TrackFxSummary): TrackNoiseGateParams {
  return fx.noiseGate
    ? sanitizeTrackNoiseGateParams(fx.noiseGate) ?? DEFAULT_NOISE_GATE_PARAMS
    : DEFAULT_NOISE_GATE_PARAMS
}

export function resolveTrackAutoWahParams(fx: TrackFxSummary): TrackAutoWahParams {
  return fx.autoWah
    ? sanitizeTrackAutoWahParams(fx.autoWah) ?? DEFAULT_AUTO_WAH_PARAMS
    : DEFAULT_AUTO_WAH_PARAMS
}

export function resolveTrackChorusParams(fx: TrackFxSummary): TrackChorusParams {
  return fx.chorus
    ? sanitizeTrackChorusParams(fx.chorus) ?? DEFAULT_CHORUS_PARAMS
    : DEFAULT_CHORUS_PARAMS
}

export function resolveTrackFlangerParams(fx: TrackFxSummary): TrackFlangerParams {
  return fx.flanger
    ? sanitizeTrackFlangerParams(fx.flanger) ?? DEFAULT_FLANGER_PARAMS
    : DEFAULT_FLANGER_PARAMS
}

export function resolveTrackPhaserParams(fx: TrackFxSummary): TrackPhaserParams {
  return fx.phaser
    ? sanitizeTrackPhaserParams(fx.phaser) ?? DEFAULT_PHASER_PARAMS
    : DEFAULT_PHASER_PARAMS
}

export function resolveTrackTremoloParams(fx: TrackFxSummary): Required<TrackTremoloParams> {
  const base = fx.tremolo
    ? sanitizeTrackTremoloParams(fx.tremolo) ?? DEFAULT_TREMOLO_PARAMS
    : DEFAULT_TREMOLO_PARAMS
  return {
    ...base,
    syncDivision: base.syncDivision ?? 'free',
  }
}

export function resolveTrackDelayParams(fx: TrackFxSummary): Required<TrackDelayParams> {
  const base = fx.delay
    ? sanitizeTrackDelayParams(fx.delay) ?? DEFAULT_DELAY_PARAMS
    : DEFAULT_DELAY_PARAMS
  return {
    ...base,
    syncDivision: base.syncDivision ?? 'free',
  }
}

export function resolveTrackReverbParams(fx: TrackFxSummary): TrackReverbParams {
  return fx.reverb
    ? sanitizeTrackReverbParams(fx.reverb) ?? DEFAULT_REVERB_PARAMS
    : DEFAULT_REVERB_PARAMS
}

export function isNoiseGateActive(fx: TrackFxSummary): boolean {
  return fx.fxEnabled && fx.noiseGate?.enabled === true
}

export function isAutoWahActive(fx: TrackFxSummary): boolean {
  return fx.fxEnabled && fx.autoWah?.enabled === true
}

export function isChorusActive(fx: TrackFxSummary): boolean {
  return fx.fxEnabled && fx.chorus?.enabled === true
}

export function isFlangerActive(fx: TrackFxSummary): boolean {
  return fx.fxEnabled && fx.flanger?.enabled === true
}

export function isPhaserActive(fx: TrackFxSummary): boolean {
  return fx.fxEnabled && fx.phaser?.enabled === true
}

export function isTremoloActive(fx: TrackFxSummary): boolean {
  return fx.fxEnabled && fx.tremolo?.enabled === true
}

export function isDelayActive(fx: TrackFxSummary): boolean {
  return fx.fxEnabled && fx.delay?.enabled === true
}

export function isReverbActive(fx: TrackFxSummary): boolean {
  return fx.fxEnabled && fx.reverb?.enabled === true
}

/**
 * Pure BPM-synced duration calculation for Delay and Tremolo.
 */
export function syncDivisionToSeconds(
  bpm: number,
  division: FxSyncDivision | undefined,
  fallbackMs: number,
): number {
  const safeBpm = Number.isFinite(bpm) && bpm > 0 ? Math.min(300, Math.max(20, bpm)) : 120
  const safeFallbackSec =
    Number.isFinite(fallbackMs) && fallbackMs > 0 ? Math.max(0.001, fallbackMs / 1000) : 0.32
  switch (division) {
    case '1/4':
      return 60 / safeBpm
    case '1/8':
      return 30 / safeBpm
    case '1/8d':
      return 45 / safeBpm
    case '1/16':
      return 15 / safeBpm
    case 'free':
    default:
      return safeFallbackSec
  }
}

export function syncDivisionToHz(
  bpm: number,
  division: FxSyncDivision | undefined,
  fallbackHz: number,
): number {
  if (!division || division === 'free') {
    return Number.isFinite(fallbackHz) && fallbackHz > 0 ? fallbackHz : 4.5
  }
  const sec = syncDivisionToSeconds(bpm, division, 250)
  return Math.min(30, Math.max(0.1, 1 / sec))
}

const modelCurveCache = new Map<string, Float32Array<ArrayBuffer>>()
const MODEL_CURVE_SAMPLES = 2048
const MAX_MODEL_CURVE_CACHE = 256

/**
 * Multi-stage nonlinear waveshaper curve tailored to each of the 8 amp models.
 */
export function createAmpModelCurve(
  drive: number,
  ampModel: AmpModel,
): Float32Array<ArrayBuffer> {
  const safeDrive = Number.isFinite(drive) && drive >= 0 ? drive : 0
  const quantizedDrive = Math.round(safeDrive * 10) / 10
  const profile = AMP_MODEL_PROFILES[ampModel]
  const cacheKey = `${ampModel}:${quantizedDrive}`
  const cached = modelCurveCache.get(cacheKey)
  if (cached) {
    return cached
  }

  const d = (quantizedDrive / 100) * profile.stageDriveBias
  const curve = new Float32Array(new ArrayBuffer(MODEL_CURVE_SAMPLES * 4))
  const asym = profile.asymmetry

  for (let i = 0; i < MODEL_CURVE_SAMPLES; i++) {
    const x = (i * 2) / (MODEL_CURVE_SAMPLES - 1) - 1
    let y = x

    if (ampModel === 'clean_jc') {
      const k = 1.0 + d * 2.2
      y = Math.tanh(k * x) / (Math.tanh(k) || 1)
    } else if (ampModel === 'modern_metal' || ampModel === 'mesa_boogie') {
      // Cascaded 2-stage tight high-gain saturation with smooth amplitude-dependent asymmetry
      const localAsym = asym * Math.min(1, Math.abs(x) * 8)
      const k1 = 2.2 + Math.pow(d, 1.2) * 14
      const s1 = Math.tanh(k1 * (x >= 0 ? x * (1 + localAsym) : x * (1 - localAsym * 0.4)))
      const k2 = 1.6 + Math.pow(d, 1.1) * 8
      y = Math.tanh(k2 * s1) / (Math.tanh(k2) || 1)
    } else if (ampModel === 'vintage_fuzz') {
      const k = 3.0 + Math.pow(d, 1.25) * 26
      const s1 = Math.tanh(k * x)
      const s2 = x >= 0 ? s1 : s1 * 0.85 - 0.12 * Math.tanh(k * x * x)
      y = Math.max(-1, Math.min(1, s2 * (1.1 + Math.log1p(d) * 0.6)))
    } else {
      // Tube / British asymmetric triode cascade (symmetric near 0 to prevent DC click)
      const localAsym = asym * Math.min(1, Math.abs(x) * 8)
      const kPos = 1.4 + Math.pow(d, 1.3) * (10 + localAsym * 18)
      const kNeg = 1.4 + Math.pow(d, 1.3) * (8 - localAsym * 6)
      const normPos = Math.tanh(kPos) || 1
      const normNeg = Math.tanh(kNeg) || 1
      const stage1 = x >= 0 ? Math.tanh(kPos * x) / normPos : Math.tanh(kNeg * x) / normNeg
      const k2 = 1.1 + Math.min(4, d * 1.4)
      y = Math.tanh(k2 * stage1) / (Math.tanh(k2) || 1)
    }

    curve[i] = Math.max(-1, Math.min(1, y))
  }

  if (modelCurveCache.size >= MAX_MODEL_CURVE_CACHE) {
    const oldest = modelCurveCache.keys().next().value
    if (oldest !== undefined) {
      modelCurveCache.delete(oldest)
    }
  }
  modelCurveCache.set(cacheKey, curve)
  return curve
}

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface BiquadCoeffs {
  readonly b0: number
  readonly b1: number
  readonly b2: number
  readonly a1: number
  readonly a2: number
}

function computePeakingCoeffs(
  freqHz: number,
  q: number,
  gainDb: number,
  sampleRate: number,
): BiquadCoeffs {
  const safeFreq = Math.min(sampleRate * 0.45, Math.max(20, freqHz))
  const a = Math.pow(10, gainDb / 40)
  const w0 = (2 * Math.PI * safeFreq) / sampleRate
  const cosW0 = Math.cos(w0)
  const alpha = Math.sin(w0) / (2 * Math.max(0.1, q))
  const a0 = 1 + alpha / a
  return {
    b0: (1 + alpha * a) / a0,
    b1: (-2 * cosW0) / a0,
    b2: (1 - alpha * a) / a0,
    a1: (-2 * cosW0) / a0,
    a2: (1 - alpha / a) / a0,
  }
}

function computeLowpassCoeffs(freqHz: number, q: number, sampleRate: number): BiquadCoeffs {
  const safeFreq = Math.min(sampleRate * 0.45, Math.max(20, freqHz))
  const w0 = (2 * Math.PI * safeFreq) / sampleRate
  const cosW0 = Math.cos(w0)
  const alpha = Math.sin(w0) / (2 * Math.max(0.1, q))
  const a0 = 1 + alpha
  return {
    b0: ((1 - cosW0) * 0.5) / a0,
    b1: (1 - cosW0) / a0,
    b2: ((1 - cosW0) * 0.5) / a0,
    a1: (-2 * cosW0) / a0,
    a2: (1 - alpha) / a0,
  }
}

function computeHighpassCoeffs(freqHz: number, q: number, sampleRate: number): BiquadCoeffs {
  const safeFreq = Math.min(sampleRate * 0.45, Math.max(20, freqHz))
  const w0 = (2 * Math.PI * safeFreq) / sampleRate
  const cosW0 = Math.cos(w0)
  const alpha = Math.sin(w0) / (2 * Math.max(0.1, q))
  const a0 = 1 + alpha
  return {
    b0: ((1 + cosW0) * 0.5) / a0,
    b1: -(1 + cosW0) / a0,
    b2: ((1 + cosW0) * 0.5) / a0,
    a1: (-2 * cosW0) / a0,
    a2: (1 - alpha) / a0,
  }
}

function applyBiquadInPlace(samples: Float32Array, c: BiquadCoeffs): void {
  let x1 = 0
  let x2 = 0
  let y1 = 0
  let y2 = 0
  for (let i = 0; i < samples.length; i++) {
    const x0 = samples[i]
    const y0 = c.b0 * x0 + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2
    x2 = x1
    x1 = x0
    y2 = y1
    y1 = y0
    samples[i] = y0
  }
}

export interface CabinetSpec {
  readonly hpfHz: number
  readonly resHz: number
  readonly resDb: number
  readonly resQ: number
  readonly midHz: number
  readonly midDb: number
  readonly midQ: number
  readonly notchHz: number
  readonly notchDb: number
  readonly lpfHz: number
  readonly lpfQ: number
  readonly reflDelayMs: number
  readonly reflGain: number
  readonly seed: number
}

export const CABINET_SPECS: Record<Exclude<CabinetModel, 'off' | 'custom_ir'>, CabinetSpec> = {
  '1x12_combo': {
    hpfHz: 85,
    resHz: 135,
    resDb: 4.5,
    resQ: 2.1,
    midHz: 1450,
    midDb: 3.5,
    midQ: 1.4,
    notchHz: 3100,
    notchDb: -4.0,
    lpfHz: 4800,
    lpfQ: 0.9,
    reflDelayMs: 1.9,
    reflGain: -0.18,
    seed: 1012,
  },
  '2x12_open': {
    hpfHz: 75,
    resHz: 112,
    resDb: 3.8,
    resQ: 1.8,
    midHz: 2250,
    midDb: 3.0,
    midQ: 1.3,
    notchHz: 3900,
    notchDb: -3.0,
    lpfHz: 5800,
    lpfQ: 0.8,
    reflDelayMs: 2.6,
    reflGain: 0.22,
    seed: 2012,
  },
  '4x12_v30': {
    hpfHz: 90,
    resHz: 105,
    resDb: 5.5,
    resQ: 2.4,
    midHz: 2150,
    midDb: 5.0,
    midQ: 1.7,
    notchHz: 3400,
    notchDb: -5.5,
    lpfHz: 4400,
    lpfQ: 1.1,
    reflDelayMs: 1.4,
    reflGain: 0.16,
    seed: 4012,
  },
  '4x10_bass': {
    hpfHz: 38,
    resHz: 68,
    resDb: 5.0,
    resQ: 1.7,
    midHz: 520,
    midDb: 3.2,
    midQ: 1.1,
    notchHz: 1900,
    notchDb: -3.5,
    lpfHz: 3800,
    lpfQ: 0.85,
    reflDelayMs: 2.2,
    reflGain: 0.14,
    seed: 4010,
  },
}

/**
 * Deterministic procedural speaker cabinet FIR impulse response.
 */
export function generateCabinetIrSamples(
  model: CabinetModel,
  sampleRate: number,
): Float32Array<ArrayBuffer> {
  if (model === 'off' || model === 'custom_ir') {
    return new Float32Array(new ArrayBuffer(0))
  }
  const sr = Number.isFinite(sampleRate) && sampleRate >= 8000 ? sampleRate : 44100
  const spec = CABINET_SPECS[model]
  const length = Math.max(256, Math.round(sr * 0.024)) // 24ms tight cabinet IR
  const ir = new Float32Array(new ArrayBuffer(length * 4))
  const rng = createMulberry32(spec.seed)

  // Unit impulse + cabinet internal reflection + subtle mic-room micro-diffusion
  ir[0] = 1.0
  const reflIdx = Math.min(length - 1, Math.max(2, Math.round((spec.reflDelayMs / 1000) * sr)))
  ir[reflIdx] += spec.reflGain
  const reflIdx2 = Math.min(length - 1, Math.round(reflIdx * 1.73))
  ir[reflIdx2] += -spec.reflGain * 0.45

  const diffEnd = Math.min(length, Math.round(sr * 0.012))
  for (let i = 4; i < diffEnd; i++) {
    const env = Math.exp(-i / (sr * 0.0025))
    ir[i] += (rng() * 2 - 1) * 0.045 * env
  }

  // Cascade speaker enclosure + cone filters
  applyBiquadInPlace(ir, computeHighpassCoeffs(spec.hpfHz, 0.707, sr))
  applyBiquadInPlace(ir, computePeakingCoeffs(spec.resHz, spec.resQ, spec.resDb, sr))
  applyBiquadInPlace(ir, computePeakingCoeffs(spec.midHz, spec.midQ, spec.midDb, sr))
  applyBiquadInPlace(ir, computePeakingCoeffs(spec.notchHz, 2.5, spec.notchDb, sr))
  applyBiquadInPlace(ir, computeLowpassCoeffs(spec.lpfHz, spec.lpfQ, sr))
  applyBiquadInPlace(ir, computeLowpassCoeffs(spec.lpfHz * 1.15, 0.707, sr))

  // Smooth fade-out tail on last 15% to prevent truncation ripple
  const fadeStart = Math.floor(length * 0.85)
  for (let i = fadeStart; i < length; i++) {
    const t = (i - fadeStart) / Math.max(1, length - fadeStart)
    ir[i] *= 0.5 * (1 + Math.cos(Math.PI * t))
  }

  // Energy-normalize so ConvolverNode maintains consistent output level
  let sumSq = 0
  for (let i = 0; i < length; i++) {
    sumSq += ir[i] * ir[i]
  }
  const norm = sumSq > 1e-12 ? 0.85 / Math.sqrt(sumSq) : 1
  for (let i = 0; i < length; i++) {
    ir[i] = Math.max(-1, Math.min(1, ir[i] * norm))
  }

  return ir
}

interface ReverbModeSpec {
  readonly seedL: number
  readonly seedR: number
  readonly earlyTapsMs: readonly number[]
  readonly earlyGain: number
  readonly decayScale: number
  readonly modHz: number
  readonly modDepth: number
}

const REVERB_MODE_SPECS: Record<ReverbMode, ReverbModeSpec> = {
  room: {
    seedL: 7101,
    seedR: 7102,
    earlyTapsMs: [4.2, 8.7, 13.5, 19.1, 24.8],
    earlyGain: 0.45,
    decayScale: 0.7,
    modHz: 0,
    modDepth: 0,
  },
  hall: {
    seedL: 7201,
    seedR: 7202,
    earlyTapsMs: [11.3, 18.9, 27.4, 38.2, 51.6],
    earlyGain: 0.35,
    decayScale: 1.0,
    modHz: 0.6,
    modDepth: 0.08,
  },
  plate: {
    seedL: 7301,
    seedR: 7302,
    earlyTapsMs: [2.1, 4.9, 7.8, 11.2],
    earlyGain: 0.55,
    decayScale: 0.95,
    modHz: 1.1,
    modDepth: 0.12,
  },
  spring: {
    seedL: 7401,
    seedR: 7402,
    earlyTapsMs: [6.5, 13.0, 19.5, 26.0, 32.5],
    earlyGain: 0.65,
    decayScale: 0.8,
    modHz: 18.0,
    modDepth: 0.28,
  },
  cathedral: {
    seedL: 7501,
    seedR: 7502,
    earlyTapsMs: [17.4, 29.8, 44.1, 63.5, 84.2, 108.0],
    earlyGain: 0.3,
    decayScale: 1.35,
    modHz: 0.35,
    modDepth: 0.14,
  },
}

/**
 * Deterministic stereo decorrelated procedural reverb IR with damping lowpass.
 */
export function generateReverbIrSamples(
  mode: ReverbMode,
  decaySec: number,
  dampingHz: number,
  sampleRate: number,
): { readonly left: Float32Array<ArrayBuffer>; readonly right: Float32Array<ArrayBuffer> } {
  const sr = Number.isFinite(sampleRate) && sampleRate >= 8000 ? sampleRate : 44100
  const spec = REVERB_MODE_SPECS[mode]
  const safeDecay = Math.min(12, Math.max(0.1, Number.isFinite(decaySec) ? decaySec : 1.8))
  const effectiveDecay = Math.min(14, safeDecay * spec.decayScale)
  const length = Math.max(512, Math.min(Math.round(sr * 10), Math.round(sr * effectiveDecay)))
  const safeDamp = Math.min(sr * 0.45, Math.max(400, Number.isFinite(dampingHz) ? dampingHz : 6200))

  // One-pole lowpass damping coefficient
  const lpAlpha = Math.exp((-2 * Math.PI * safeDamp) / sr)

  const buildChannel = (seed: number, channelOffsetMs: number): Float32Array<ArrayBuffer> => {
    const out = new Float32Array(new ArrayBuffer(length * 4))
    const rng = createMulberry32(seed)

    // Exponential decay constant so tail reaches -60dB at end of effectiveDecay
    const tauSamples = Math.max(64, (effectiveDecay * sr) / 6.907755)
    let lpState = 0
    for (let i = 0; i < length; i++) {
      const noise = rng() * 2 - 1
      const env = Math.exp(-i / tauSamples)
      const mod =
        spec.modDepth > 0
          ? 1 + spec.modDepth * Math.sin((2 * Math.PI * spec.modHz * i) / sr)
          : 1
      const sample = noise * env * mod
      lpState = (1 - lpAlpha) * sample + lpAlpha * lpState
      out[i] = lpState
    }

    // Add early reflection taps
    for (let t = 0; t < spec.earlyTapsMs.length; t++) {
      const tapMs = spec.earlyTapsMs[t] + channelOffsetMs * (t % 2 === 0 ? 1 : -0.6)
      const idx = Math.min(length - 1, Math.max(1, Math.round((tapMs / 1000) * sr)))
      const sign = t % 2 === 0 ? 1 : -1
      const tapAmp = spec.earlyGain * Math.pow(0.76, t)
      out[idx] += sign * tapAmp
    }

    // Smooth fade-out at tail end
    const fadeStart = Math.floor(length * 0.92)
    for (let i = fadeStart; i < length; i++) {
      const ratio = (i - fadeStart) / Math.max(1, length - fadeStart)
      out[i] *= 0.5 * (1 + Math.cos(Math.PI * ratio))
    }

    // RMS normalize so reverb wet level stays balanced across decay times
    let sumSq = 0
    for (let i = 0; i < length; i++) {
      sumSq += out[i] * out[i]
    }
    const norm = sumSq > 1e-12 ? 0.65 / Math.sqrt(sumSq) : 1
    for (let i = 0; i < length; i++) {
      out[i] = Math.max(-1, Math.min(1, out[i] * norm))
    }
    return out
  }

  return {
    left: buildChannel(spec.seedL, 0),
    right: buildChannel(spec.seedR, 1.3),
  }
}
