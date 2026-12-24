import type {
  MasteringAnalysis,
  MasteringPreset,
  ProjectMasteringSettings,
} from '../types/studio.ts'

export interface MixdownAnalysis {
  readonly inputLufs: number
  readonly inputPeakDb: number
  readonly lowRatio: number
  readonly midRatio: number
  readonly highRatio: number
}

export interface MasteringPresetProfile {
  readonly id: MasteringPreset
  readonly label: string
  readonly targetLufs: number
  readonly compThresholdBase: number
  readonly compRatio: number
  readonly saturationDrive: number
  readonly ceilingDb: number
  readonly eqBias: {
    readonly low: number
    readonly mid: number
    readonly high: number
  }
}

export const MASTERING_PRESETS: Readonly<Record<MasteringPreset, MasteringPresetProfile>> = {
  streaming: {
    id: 'streaming',
    label: 'Streaming (-14 LUFS)',
    targetLufs: -14,
    compThresholdBase: -16,
    compRatio: 2.2,
    saturationDrive: 0,
    ceilingDb: -1.0,
    eqBias: { low: 0, mid: 0, high: 0.3 },
  },
  club: {
    id: 'club',
    label: 'Club (-9 LUFS)',
    targetLufs: -9,
    compThresholdBase: -14,
    compRatio: 3.2,
    saturationDrive: 12,
    ceilingDb: -1.0,
    eqBias: { low: 1.5, mid: -0.3, high: 0.8 },
  },
  warm_tape: {
    id: 'warm_tape',
    label: 'Warm Tape (-12 LUFS)',
    targetLufs: -12,
    compThresholdBase: -15,
    compRatio: 2.6,
    saturationDrive: 38,
    ceilingDb: -1.0,
    eqBias: { low: 1.0, mid: 0.3, high: -0.8 },
  },
  clarity: {
    id: 'clarity',
    label: 'Clarity (-13 LUFS)',
    targetLufs: -13,
    compThresholdBase: -16,
    compRatio: 2.0,
    saturationDrive: 0,
    ceilingDb: -1.0,
    eqBias: { low: -0.5, mid: 0.5, high: 1.5 },
  },
}

export const MASTERING_PRESET_LIST: readonly MasteringPresetProfile[] = [
  MASTERING_PRESETS.streaming,
  MASTERING_PRESETS.club,
  MASTERING_PRESETS.warm_tape,
  MASTERING_PRESETS.clarity,
]

const SILENCE_FLOOR_DB = -70
const SILENCE_THRESHOLD_LUFS = -55
const IDEAL_LOW_RATIO = 0.36
const IDEAL_MID_RATIO = 0.44
const IDEAL_HIGH_RATIO = 0.2

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Pure stereo mixdown analyzer: estimates integrated LUFS (K-weighted approximation),
 * sample peak dBFS, and 3-band (<250Hz / 250Hz-4kHz / >4kHz) energy ratios.
 */
export function analyzeMixdownAudio(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
): MixdownAnalysis {
  const length = Math.min(left.length, right.length)
  if (length <= 0 || !Number.isFinite(sampleRate) || sampleRate <= 0) {
    return {
      inputLufs: SILENCE_FLOOR_DB,
      inputPeakDb: SILENCE_FLOOR_DB,
      lowRatio: 0.333,
      midRatio: 0.334,
      highRatio: 0.333,
    }
  }

  const sr = Math.max(8000, sampleRate)
  const alphaLow = 1 - Math.exp((-2 * Math.PI * 250) / sr)
  const alphaHigh = 1 - Math.exp((-2 * Math.PI * 4000) / sr)

  let peakAbs = 0
  let lpLowL = 0
  let lpHighL = 0
  let lpLowR = 0
  let lpHighR = 0
  let kwSumSqL = 0
  let kwSumSqR = 0
  let lowEnergy = 0
  let midEnergy = 0
  let highEnergy = 0

  for (let i = 0; i < length; i++) {
    const l = Number.isFinite(left[i]) ? left[i] : 0
    const r = Number.isFinite(right[i]) ? right[i] : 0
    const absL = Math.abs(l)
    const absR = Math.abs(r)
    if (absL > peakAbs) peakAbs = absL
    if (absR > peakAbs) peakAbs = absR

    // 1-pole crossover per channel for 3-band energy & K-weighting approximation
    lpLowL += alphaLow * (l - lpLowL)
    lpHighL += alphaHigh * (l - lpHighL)
    const lowL = lpLowL
    const midL = lpHighL - lpLowL
    const highL = l - lpHighL

    lpLowR += alphaLow * (r - lpLowR)
    lpHighR += alphaHigh * (r - lpHighR)
    const lowR = lpLowR
    const midR = lpHighR - lpLowR
    const highR = r - lpHighR

    // Approximate BS.1770 K-weighting: mild low roll-off + mild high shelf boost
    const kwL = lowL * 0.78 + midL + highL * 1.18
    const kwR = lowR * 0.78 + midR + highR * 1.18
    kwSumSqL += kwL * kwL
    kwSumSqR += kwR * kwR

    const lowMono = (lowL + lowR) * 0.5
    const midMono = (midL + midR) * 0.5
    const highMono = (highL + highR) * 0.5
    lowEnergy += lowMono * lowMono
    midEnergy += midMono * midMono
    highEnergy += highMono * highMono
  }

  const inputPeakDb =
    peakAbs > 1e-7
      ? clamp(20 * Math.log10(peakAbs), SILENCE_FLOOR_DB, 0)
      : SILENCE_FLOOR_DB

  const meanKwPower = (kwSumSqL + kwSumSqR) / length
  const inputLufs =
    meanKwPower > 1e-10
      ? clamp(-0.691 + 10 * Math.log10(meanKwPower), SILENCE_FLOOR_DB, 0)
      : SILENCE_FLOOR_DB

  const totalBand = lowEnergy + midEnergy + highEnergy
  if (totalBand <= 1e-12) {
    return {
      inputLufs: round1(inputLufs),
      inputPeakDb: round1(inputPeakDb),
      lowRatio: 0.333,
      midRatio: 0.334,
      highRatio: 0.333,
    }
  }

  return {
    inputLufs: round1(inputLufs),
    inputPeakDb: round1(inputPeakDb),
    lowRatio: round3(lowEnergy / totalBand),
    midRatio: round3(midEnergy / totalBand),
    highRatio: round3(highEnergy / totalBand),
  }
}

/**
 * Compute conservative, safe AI mastering parameters from measured mixdown analysis and target preset.
 */
export function computeAiMasteringSettings(
  analysis: MixdownAnalysis,
  preset: MasteringPreset,
  now: number = Date.now(),
): ProjectMasteringSettings {
  const profile = MASTERING_PRESETS[preset] ?? MASTERING_PRESETS.streaming
  const isSilent = analysis.inputLufs <= SILENCE_THRESHOLD_LUFS

  const eqLowDb = isSilent
    ? round1(profile.eqBias.low)
    : round1(clamp((IDEAL_LOW_RATIO - analysis.lowRatio) * 8 + profile.eqBias.low, -4.5, 4.5))
  const eqMidDb = isSilent
    ? round1(profile.eqBias.mid)
    : round1(clamp((IDEAL_MID_RATIO - analysis.midRatio) * 6 + profile.eqBias.mid, -3.5, 3.5))
  const eqHighDb = isSilent
    ? round1(profile.eqBias.high)
    : round1(clamp((IDEAL_HIGH_RATIO - analysis.highRatio) * 9 + profile.eqBias.high, -4.5, 4.5))

  const crestDb = Math.max(0, analysis.inputPeakDb - analysis.inputLufs)
  const compThresholdDb = round1(
    clamp(profile.compThresholdBase - (crestDb > 12 ? 2 : 0), -30, -4),
  )
  const compRatio = round1(clamp(profile.compRatio, 1.2, 8))
  const saturationDrive = round1(clamp(profile.saturationDrive, 0, 100))

  const rawDeltaLufs = profile.targetLufs - analysis.inputLufs
  const makeupGainDb = isSilent ? 0 : round1(clamp(rawDeltaLufs, -6, 12))

  const estimatedOutputLufs = isSilent
    ? round1(analysis.inputLufs)
    : round1(clamp(analysis.inputLufs + makeupGainDb * 0.92, SILENCE_FLOOR_DB, profile.targetLufs + 0.5))

  const storedAnalysis: MasteringAnalysis = {
    inputLufs: round1(analysis.inputLufs),
    outputLufs: estimatedOutputLufs,
    inputPeakDb: round1(analysis.inputPeakDb),
    lowRatio: round3(clamp(analysis.lowRatio, 0, 1)),
    midRatio: round3(clamp(analysis.midRatio, 0, 1)),
    highRatio: round3(clamp(analysis.highRatio, 0, 1)),
    analyzedAt: now,
  }

  return {
    enabled: true,
    preset: profile.id,
    eqLowDb,
    eqMidDb,
    eqHighDb,
    compThresholdDb,
    compRatio,
    saturationDrive,
    makeupGainDb,
    ceilingDb: profile.ceilingDb,
    analysis: storedAnalysis,
  }
}

/**
 * Soft tape saturation transfer curve shared by live WebAudio engine and offline mixdown.
 */
export function createSoftTapeSaturationCurve(drive: number): Float32Array<ArrayBuffer> {
  const samples = 1024
  const curve = new Float32Array(new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT))
  const safeDrive = clamp(Number.isFinite(drive) ? drive : 0, 0, 100)
  const k = 1 + (safeDrive / 100) * 2.5
  const norm = Math.tanh(k)
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1
    curve[i] = safeDrive <= 0.1 ? x : Math.tanh(k * x) / norm
  }
  return curve
}

function isMasteringPreset(value: unknown): value is MasteringPreset {
  return (
    value === 'streaming' ||
    value === 'club' ||
    value === 'warm_tape' ||
    value === 'clarity'
  )
}

function finiteOr(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback
  }
  return clamp(value, min, max)
}

export function sanitizeProjectMastering(raw: unknown): ProjectMasteringSettings | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  const preset: MasteringPreset = isMasteringPreset(raw.preset) ? raw.preset : 'streaming'
  const profile = MASTERING_PRESETS[preset]

  let analysis: MasteringAnalysis | undefined
  if (isRecord(raw.analysis)) {
    const a = raw.analysis
    if (
      typeof a.inputLufs === 'number' &&
      Number.isFinite(a.inputLufs) &&
      typeof a.outputLufs === 'number' &&
      Number.isFinite(a.outputLufs)
    ) {
      analysis = {
        inputLufs: clamp(a.inputLufs, SILENCE_FLOOR_DB, 0),
        outputLufs: clamp(a.outputLufs, SILENCE_FLOOR_DB, 0),
        inputPeakDb: finiteOr(a.inputPeakDb, -6, SILENCE_FLOOR_DB, 0),
        lowRatio: finiteOr(a.lowRatio, 0.333, 0, 1),
        midRatio: finiteOr(a.midRatio, 0.334, 0, 1),
        highRatio: finiteOr(a.highRatio, 0.333, 0, 1),
        analyzedAt:
          typeof a.analyzedAt === 'number' && Number.isFinite(a.analyzedAt)
            ? a.analyzedAt
            : 0,
      }
    }
  }

  return {
    enabled: raw.enabled === true,
    preset,
    eqLowDb: finiteOr(raw.eqLowDb, 0, -12, 12),
    eqMidDb: finiteOr(raw.eqMidDb, 0, -12, 12),
    eqHighDb: finiteOr(raw.eqHighDb, 0, -12, 12),
    compThresholdDb: finiteOr(raw.compThresholdDb, profile.compThresholdBase, -40, 0),
    compRatio: finiteOr(raw.compRatio, profile.compRatio, 1, 20),
    saturationDrive: finiteOr(raw.saturationDrive, profile.saturationDrive, 0, 100),
    makeupGainDb: finiteOr(raw.makeupGainDb, 0, -12, 18),
    ceilingDb: finiteOr(raw.ceilingDb, -1.0, -6, 0),
    ...(analysis ? { analysis } : {}),
  }
}
