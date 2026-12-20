import type {
  AutoPitchScale,
  TrackAmpParams,
  TrackAutoPitchParams,
  TrackCompressorParams,
  TrackEqParams,
  TrackFxSummary,
} from '../types/studio.ts'

export const EQ_LOW_HZ = 120 as const
export const EQ_MID_HZ = 1000 as const
export const EQ_MID_Q = 1.0 as const
export const EQ_HIGH_HZ = 6000 as const
export const EQ_MIN_DB = -24 as const
export const EQ_MAX_DB = 24 as const

export const COMP_MIN_THRESHOLD_DB = -60 as const
export const COMP_MAX_THRESHOLD_DB = 0 as const
export const COMP_MIN_RATIO = 1 as const
export const COMP_MAX_RATIO = 20 as const
export const COMP_KNEE_DB = 6 as const
export const COMP_ATTACK_SEC = 0.005 as const
export const COMP_RELEASE_SEC = 0.15 as const

export const AMP_HPF_HZ = 80 as const
export const AMP_HPF_Q = 0.707 as const
export const AMP_CAB_Q = 0.707 as const
export const AMP_CURVE_SAMPLES = 2048 as const

export const VALID_AUTOPITCH_SCALES: readonly AutoPitchScale[] = [
  'chromatic',
  'major',
  'minor',
  'minor_pentatonic',
]

export const DEFAULT_EQ_PARAMS: TrackEqParams = {
  enabled: false,
  lowDb: 0,
  midDb: 0,
  highDb: 0,
}

export const DEFAULT_COMP_PARAMS: TrackCompressorParams = {
  enabled: false,
  thresholdDb: -18,
  ratio: 4,
}

export const DEFAULT_AMP_PARAMS: TrackAmpParams = {
  enabled: false,
  drive: 30,
  tone: 60,
}

export const DEFAULT_AUTOPITCH_PARAMS: TrackAutoPitchParams = {
  key: 0,
  scale: 'chromatic',
  amount: 50,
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isAutoPitchScale(value: unknown): value is AutoPitchScale {
  return (
    typeof value === 'string' &&
    (VALID_AUTOPITCH_SCALES as readonly string[]).includes(value)
  )
}

export function resolveTrackEqParams(fx: TrackFxSummary): TrackEqParams {
  return fx.eq ?? DEFAULT_EQ_PARAMS
}

export function resolveTrackCompressorParams(fx: TrackFxSummary): TrackCompressorParams {
  return fx.compressor ?? DEFAULT_COMP_PARAMS
}

export function resolveTrackAmpParams(fx: TrackFxSummary): TrackAmpParams {
  return fx.amp ?? DEFAULT_AMP_PARAMS
}

export function resolveTrackAutoPitchParams(fx: TrackFxSummary): TrackAutoPitchParams {
  return fx.autoPitch ?? DEFAULT_AUTOPITCH_PARAMS
}

export function sanitizeTrackEqParams(raw: unknown): TrackEqParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  return {
    enabled: raw.enabled === true,
    lowDb: Math.round(clampOrDefault(raw.lowDb, EQ_MIN_DB, EQ_MAX_DB, DEFAULT_EQ_PARAMS.lowDb) * 10) / 10,
    midDb: Math.round(clampOrDefault(raw.midDb, EQ_MIN_DB, EQ_MAX_DB, DEFAULT_EQ_PARAMS.midDb) * 10) / 10,
    highDb: Math.round(clampOrDefault(raw.highDb, EQ_MIN_DB, EQ_MAX_DB, DEFAULT_EQ_PARAMS.highDb) * 10) / 10,
  }
}

export function sanitizeTrackCompressorParams(raw: unknown): TrackCompressorParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  return {
    enabled: raw.enabled === true,
    thresholdDb:
      Math.round(
        clampOrDefault(
          raw.thresholdDb,
          COMP_MIN_THRESHOLD_DB,
          COMP_MAX_THRESHOLD_DB,
          DEFAULT_COMP_PARAMS.thresholdDb,
        ) * 10,
      ) / 10,
    ratio:
      Math.round(
        clampOrDefault(raw.ratio, COMP_MIN_RATIO, COMP_MAX_RATIO, DEFAULT_COMP_PARAMS.ratio) * 10,
      ) / 10,
  }
}

export function sanitizeTrackAmpParams(raw: unknown): TrackAmpParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  return {
    enabled: raw.enabled === true,
    drive: Math.round(clampOrDefault(raw.drive, 0, 100, DEFAULT_AMP_PARAMS.drive)),
    tone: Math.round(clampOrDefault(raw.tone, 0, 100, DEFAULT_AMP_PARAMS.tone)),
  }
}

export function sanitizeTrackAutoPitchParams(raw: unknown): TrackAutoPitchParams | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  const rawKey = typeof raw.key === 'number' && Number.isFinite(raw.key) ? Math.round(raw.key) : DEFAULT_AUTOPITCH_PARAMS.key
  const normalizedKey = ((rawKey % 12) + 12) % 12
  return {
    key: normalizedKey,
    scale: isAutoPitchScale(raw.scale) ? raw.scale : DEFAULT_AUTOPITCH_PARAMS.scale,
    amount: Math.round(clampOrDefault(raw.amount, 0, 100, DEFAULT_AUTOPITCH_PARAMS.amount)),
  }
}

export function sanitizeTrackFxSummary(raw: unknown): TrackFxSummary {
  if (!isRecord(raw)) {
    return { fxEnabled: false, autoPitchEnabled: false }
  }
  const eq = sanitizeTrackEqParams(raw.eq)
  const compressor = sanitizeTrackCompressorParams(raw.compressor)
  const amp = sanitizeTrackAmpParams(raw.amp)
  const autoPitch = sanitizeTrackAutoPitchParams(raw.autoPitch)
  return {
    fxEnabled: raw.fxEnabled === true,
    autoPitchEnabled: raw.autoPitchEnabled === true,
    ...(eq ? { eq } : {}),
    ...(compressor ? { compressor } : {}),
    ...(amp ? { amp } : {}),
    ...(autoPitch ? { autoPitch } : {}),
  }
}

export interface TrackFxPatch {
  readonly fxEnabled?: boolean
  readonly autoPitchEnabled?: boolean
  readonly eq?: Partial<TrackEqParams>
  readonly compressor?: Partial<TrackCompressorParams>
  readonly amp?: Partial<TrackAmpParams>
  readonly autoPitch?: Partial<TrackAutoPitchParams>
}

export function mergeTrackFxPatch(current: TrackFxSummary, patch: TrackFxPatch): TrackFxSummary {
  const nextEq = patch.eq
    ? sanitizeTrackEqParams({ ...resolveTrackEqParams(current), ...patch.eq })
    : current.eq
  const nextComp = patch.compressor
    ? sanitizeTrackCompressorParams({ ...resolveTrackCompressorParams(current), ...patch.compressor })
    : current.compressor
  const nextAmp = patch.amp
    ? sanitizeTrackAmpParams({ ...resolveTrackAmpParams(current), ...patch.amp })
    : current.amp
  const nextAutoPitch = patch.autoPitch
    ? sanitizeTrackAutoPitchParams({ ...resolveTrackAutoPitchParams(current), ...patch.autoPitch })
    : current.autoPitch

  return {
    fxEnabled: patch.fxEnabled ?? current.fxEnabled,
    autoPitchEnabled: patch.autoPitchEnabled ?? current.autoPitchEnabled,
    ...(nextEq ? { eq: nextEq } : {}),
    ...(nextComp ? { compressor: nextComp } : {}),
    ...(nextAmp ? { amp: nextAmp } : {}),
    ...(nextAutoPitch ? { autoPitch: nextAutoPitch } : {}),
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
  return eq.lowDb !== 0 || eq.midDb !== 0 || eq.highDb !== 0
}

export function isCompressorActive(fx: TrackFxSummary): boolean {
  return fx.fxEnabled && fx.compressor?.enabled === true
}

export function isAmpActive(fx: TrackFxSummary): boolean {
  return fx.fxEnabled && fx.amp?.enabled === true
}

export function isTrackFxNeutral(fx: TrackFxSummary): boolean {
  return !isEqActive(fx) && !isCompressorActive(fx) && !isAmpActive(fx)
}

export function computeFxTopologyKey(fx: TrackFxSummary): string {
  const eq = isEqActive(fx) ? 1 : 0
  const comp = isCompressorActive(fx) ? 1 : 0
  const amp = isAmpActive(fx) ? 1 : 0
  return `${eq}:${comp}:${amp}`
}

export function computeCompressorMakeupDb(thresholdDb: number, ratio: number): number {
  const safeThreshold = clamp(thresholdDb, COMP_MIN_THRESHOLD_DB, COMP_MAX_THRESHOLD_DB)
  const safeRatio = clamp(ratio, COMP_MIN_RATIO, COMP_MAX_RATIO)
  return Math.min(16, Math.max(0, -safeThreshold * (1 - 1 / safeRatio) * 0.3))
}

export function computeCompressorMakeupGain(thresholdDb: number, ratio: number): number {
  const db = computeCompressorMakeupDb(thresholdDb, ratio)
  return Math.pow(10, db / 20)
}

/**
 * Exponential pre-gain (1x..25x / 0..+28 dB) driving the asymmetric guitar amp stage.
 */
export function computeAmpPreGain(drive: number): number {
  const safeDrive = clamp(drive, 0, 100)
  return Math.pow(25, safeDrive / 100)
}

/**
 * Logarithmic cabinet LPF cutoff (500 Hz .. 10,000 Hz) for perceptual tone sweep.
 */
export function computeAmpCabinetCutoffHz(tone: number): number {
  const safeTone = clamp(tone, 0, 100)
  return 500 * Math.pow(20, safeTone / 100)
}

export function computeAmpMakeupGain(drive: number): number {
  const safeDrive = clamp(drive, 0, 100)
  return 1 / (1 + Math.pow(safeDrive / 100, 0.75) * 1.4)
}

const ampCurveCache = new Map<number, Float32Array<ArrayBuffer>>()

/**
 * 2048-point asymmetric tanh soft->hard clipping curve cached per integer drive (0..100).
 * Strictly bounded to [-1, 1] with exact zero-crossing at x=0 to prevent DC clicks.
 */
export function createGuitarAmpCurve(drive: number): Float32Array<ArrayBuffer> {
  const intDrive = Math.round(clamp(drive, 0, 100))
  const cached = ampCurveCache.get(intDrive)
  if (cached) {
    return cached
  }
  const d = intDrive / 100
  const kPos = 1.2 + Math.pow(d, 1.4) * 10.8
  const kNeg = 1.2 + Math.pow(d, 1.4) * 7.2
  const normPos = Math.tanh(kPos)
  const normNeg = Math.tanh(kNeg)
  const hardBoost = 1 + Math.max(0, (d - 0.5) * 2) * 0.65
  const curve = new Float32Array(new ArrayBuffer(AMP_CURVE_SAMPLES * 4))
  for (let i = 0; i < AMP_CURVE_SAMPLES; i++) {
    const x = (i * 2) / (AMP_CURVE_SAMPLES - 1) - 1
    const y = x >= 0 ? Math.tanh(kPos * x) / normPos : Math.tanh(kNeg * x) / normNeg
    curve[i] = Math.max(-1, Math.min(1, y * hardBoost))
  }
  ampCurveCache.set(intDrive, curve)
  return curve
}
