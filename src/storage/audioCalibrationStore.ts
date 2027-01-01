import { clampManualLatencyOffsetMs } from '../audio/wavCodec.ts'
import type { InputChannelMode, StorageLike } from '../types/studio.ts'

export const AUDIO_CALIBRATION_STORAGE_KEY = 'studiofork:v1:audio_calibration'
export const DEFAULT_INPUT_CHANNEL_MODE: InputChannelMode = 'auto-mono'
export const DEFAULT_LOW_LATENCY_MONITOR_MODE = true as const
export const DEFAULT_METRONOME_VOLUME = 0.7 as const
export const DEFAULT_OUTPUT_DEVICE_ID = '' as const
export type NativeBufferSize = 64 | 128 | 256
export const DEFAULT_PREFERRED_BUFFER_SIZE: NativeBufferSize = 128 as const
export type NativeMonitorMode = 'fx' | 'direct'
export const DEFAULT_NATIVE_MONITOR_MODE: NativeMonitorMode = 'fx' as const
export const DEFAULT_INPUT_GAIN_DB = 0 as const
export const MIN_INPUT_GAIN_DB = -24 as const
export const MAX_INPUT_GAIN_DB = 36 as const
export const AUTO_GAIN_TARGET_DBFS = -12 as const

const DEFAULT_GAIN_DEVICE_KEY = '__default__'
const MAX_SAVED_DEVICE_GAINS = 16

export interface AudioCalibrationData {
  readonly manualLatencyOffsetMs: number
  readonly inputChannelMode: InputChannelMode
  readonly inputDeviceId: string
  readonly outputDeviceId: string
  readonly lowLatencyMonitorMode: boolean
  readonly metronomeVolume: number
  readonly inputGainDb: number
  readonly inputGainByDevice: Readonly<Record<string, number>>
  readonly preferredBufferSize: NativeBufferSize
  readonly nativeMonitorMode: NativeMonitorMode
  readonly updatedAt: number
}

export type AudioCalibrationPatch = Partial<Omit<AudioCalibrationData, 'updatedAt'>>

export function sanitizeInputChannelMode(value: unknown): InputChannelMode {
  if (
    value === 'auto-mono' ||
    value === 'ch1' ||
    value === 'ch2' ||
    value === 'ch3' ||
    value === 'ch4' ||
    value === 'ch3-4'
  ) {
    return value
  }
  return DEFAULT_INPUT_CHANNEL_MODE
}

export function sanitizeInputDeviceId(value: unknown): string {
  if (typeof value !== 'string') {
    return ''
  }
  return value.trim().slice(0, 256)
}

export function sanitizeLowLatencyMonitorMode(value: unknown): boolean {
  return typeof value === 'boolean' ? value : DEFAULT_LOW_LATENCY_MONITOR_MODE
}

export function sanitizeMetronomeVolume(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_METRONOME_VOLUME
  }
  const clamped = Math.min(1, Math.max(0, value))
  return Math.round(clamped * 100) / 100
}

export function sanitizeOutputDeviceId(value: unknown): string {
  if (typeof value !== 'string') {
    return DEFAULT_OUTPUT_DEVICE_ID
  }
  return value.trim().slice(0, 256)
}

export function sanitizePreferredBufferSize(value: unknown): NativeBufferSize {
  return value === 64 || value === 128 || value === 256 ? value : DEFAULT_PREFERRED_BUFFER_SIZE
}

export function sanitizeNativeMonitorMode(value: unknown): NativeMonitorMode {
  return value === 'fx' || value === 'direct' ? value : DEFAULT_NATIVE_MONITOR_MODE
}

export function sanitizeInputGainDb(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_INPUT_GAIN_DB
  }
  const clamped = Math.min(MAX_INPUT_GAIN_DB, Math.max(MIN_INPUT_GAIN_DB, value))
  const rounded = Math.round(clamped * 2) / 2
  return Object.is(rounded, -0) ? 0 : rounded
}

function sanitizeInputGainByDevice(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }
  const result: Record<string, number> = {}
  let count = 0
  for (const [rawKey, rawVal] of Object.entries(value as Record<string, unknown>)) {
    if (count >= MAX_SAVED_DEVICE_GAINS) break
    const key = rawKey.trim().slice(0, 256)
    if (!key || typeof rawVal !== 'number' || !Number.isFinite(rawVal)) continue
    const existed = Object.prototype.hasOwnProperty.call(result, key)
    result[key] = sanitizeInputGainDb(rawVal)
    if (!existed) count += 1
  }
  return result
}

function resolveGainDeviceKey(deviceId: string): string {
  return deviceId || DEFAULT_GAIN_DEVICE_KEY
}

function createDefaultCalibration(): AudioCalibrationData {
  return {
    manualLatencyOffsetMs: 0,
    inputChannelMode: DEFAULT_INPUT_CHANNEL_MODE,
    inputDeviceId: '',
    outputDeviceId: DEFAULT_OUTPUT_DEVICE_ID,
    lowLatencyMonitorMode: DEFAULT_LOW_LATENCY_MONITOR_MODE,
    metronomeVolume: DEFAULT_METRONOME_VOLUME,
    inputGainDb: DEFAULT_INPUT_GAIN_DB,
    inputGainByDevice: {},
    preferredBufferSize: DEFAULT_PREFERRED_BUFFER_SIZE,
    nativeMonitorMode: DEFAULT_NATIVE_MONITOR_MODE,
    updatedAt: 0,
  }
}

function resolveDefaultStorage(): StorageLike | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function loadAudioCalibration(injectedStorage?: StorageLike): AudioCalibrationData {
  const fallback = createDefaultCalibration()
  const storage = injectedStorage ?? resolveDefaultStorage()
  if (!storage) {
    return fallback
  }
  try {
    const raw = storage.getItem(AUDIO_CALIBRATION_STORAGE_KEY)
    if (!raw) {
      return fallback
    }
    const parsed = JSON.parse(raw) as Record<string, unknown> | null
    if (!parsed || typeof parsed !== 'object') {
      return fallback
    }
    return {
      manualLatencyOffsetMs:
        typeof parsed.manualLatencyOffsetMs === 'number'
          ? clampManualLatencyOffsetMs(parsed.manualLatencyOffsetMs)
          : 0,
      inputChannelMode: sanitizeInputChannelMode(parsed.inputChannelMode),
      inputDeviceId: sanitizeInputDeviceId(parsed.inputDeviceId),
      outputDeviceId: sanitizeOutputDeviceId(parsed.outputDeviceId),
      lowLatencyMonitorMode: sanitizeLowLatencyMonitorMode(parsed.lowLatencyMonitorMode),
      metronomeVolume: sanitizeMetronomeVolume(parsed.metronomeVolume),
      inputGainDb: sanitizeInputGainDb(parsed.inputGainDb),
      inputGainByDevice: sanitizeInputGainByDevice(parsed.inputGainByDevice),
      preferredBufferSize: sanitizePreferredBufferSize(parsed.preferredBufferSize),
      nativeMonitorMode: sanitizeNativeMonitorMode(parsed.nativeMonitorMode),
      updatedAt:
        typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)
          ? parsed.updatedAt
          : 0,
    }
  } catch {
    return fallback
  }
}

export function saveAudioCalibration(
  patch: AudioCalibrationPatch,
  injectedStorage?: StorageLike,
): AudioCalibrationData {
  const current = loadAudioCalibration(injectedStorage)
  const nextInputDeviceId =
    patch.inputDeviceId !== undefined
      ? sanitizeInputDeviceId(patch.inputDeviceId)
      : current.inputDeviceId
  const gainMap: Record<string, number> =
    patch.inputGainByDevice !== undefined
      ? sanitizeInputGainByDevice(patch.inputGainByDevice)
      : { ...current.inputGainByDevice }
  const deviceKey = resolveGainDeviceKey(nextInputDeviceId)

  let nextInputGainDb = current.inputGainDb
  if (patch.inputGainDb !== undefined) {
    nextInputGainDb = sanitizeInputGainDb(patch.inputGainDb)
    delete gainMap[deviceKey]
    gainMap[deviceKey] = nextInputGainDb
    const keys = Object.keys(gainMap)
    while (keys.length > MAX_SAVED_DEVICE_GAINS) {
      delete gainMap[keys.shift()!]
    }
  } else if (patch.inputDeviceId !== undefined && nextInputDeviceId !== current.inputDeviceId) {
    nextInputGainDb = Object.prototype.hasOwnProperty.call(gainMap, deviceKey)
      ? gainMap[deviceKey]
      : DEFAULT_INPUT_GAIN_DB
  }

  const next: AudioCalibrationData = {
    manualLatencyOffsetMs:
      patch.manualLatencyOffsetMs !== undefined
        ? clampManualLatencyOffsetMs(patch.manualLatencyOffsetMs)
        : current.manualLatencyOffsetMs,
    inputChannelMode:
      patch.inputChannelMode !== undefined
        ? sanitizeInputChannelMode(patch.inputChannelMode)
        : current.inputChannelMode,
    inputDeviceId: nextInputDeviceId,
    outputDeviceId:
      patch.outputDeviceId !== undefined
        ? sanitizeOutputDeviceId(patch.outputDeviceId)
        : current.outputDeviceId,
    lowLatencyMonitorMode:
      patch.lowLatencyMonitorMode !== undefined
        ? sanitizeLowLatencyMonitorMode(patch.lowLatencyMonitorMode)
        : current.lowLatencyMonitorMode,
    metronomeVolume:
      patch.metronomeVolume !== undefined
        ? sanitizeMetronomeVolume(patch.metronomeVolume)
        : current.metronomeVolume,
    inputGainDb: nextInputGainDb,
    inputGainByDevice: gainMap,
    preferredBufferSize:
      patch.preferredBufferSize !== undefined
        ? sanitizePreferredBufferSize(patch.preferredBufferSize)
        : current.preferredBufferSize,
    nativeMonitorMode:
      patch.nativeMonitorMode !== undefined
        ? sanitizeNativeMonitorMode(patch.nativeMonitorMode)
        : current.nativeMonitorMode,
    updatedAt: Date.now(),
  }
  const storage = injectedStorage ?? resolveDefaultStorage()
  if (storage) {
    try {
      storage.setItem(AUDIO_CALIBRATION_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Non-fatal if storage quota/security blocks write
    }
  }
  return next
}

export function loadManualLatencyOffsetMs(injectedStorage?: StorageLike): number {
  return loadAudioCalibration(injectedStorage).manualLatencyOffsetMs
}

export function saveManualLatencyOffsetMs(
  offsetMs: number,
  injectedStorage?: StorageLike,
): number {
  return saveAudioCalibration({ manualLatencyOffsetMs: offsetMs }, injectedStorage)
    .manualLatencyOffsetMs
}

export interface RecommendedInputGainResult {
  readonly recommendedGainDb: number
  readonly status: 'ok' | 'too-quiet' | 'clipping'
  readonly rawPeakDb: number | null
}

export function computeRecommendedInputGainDb(
  measuredRawPeak: number,
  currentGainDb = 0,
): RecommendedInputGainResult {
  if (!Number.isFinite(measuredRawPeak) || measuredRawPeak <= 0.0001) {
    return {
      recommendedGainDb: sanitizeInputGainDb(currentGainDb),
      status: 'too-quiet',
      rawPeakDb: null,
    }
  }
  const rawPeakDb = 20 * Math.log10(measuredRawPeak)
  const recommendedGainDb = sanitizeInputGainDb(Math.round(AUTO_GAIN_TARGET_DBFS - rawPeakDb))
  if (rawPeakDb < -55) {
    return { recommendedGainDb, status: 'too-quiet', rawPeakDb }
  }
  if (rawPeakDb >= -1.0) {
    return { recommendedGainDb, status: 'clipping', rawPeakDb }
  }
  return { recommendedGainDb, status: 'ok', rawPeakDb }
}

/**
 * Compute recommended manual latency offset (ms) from click-vs-tap deltas (tapTime - clickTime).
 * Positive average delta means user tapped late due to output latency; apply as positive compensation.
 */
export function computeTapCalibrationOffsetMs(tapDeltasMs: readonly number[]): number | null {
  const finite = tapDeltasMs.filter((v) => Number.isFinite(v))
  if (finite.length === 0) {
    return null
  }
  const mean = finite.reduce((sum, v) => sum + v, 0) / finite.length
  return clampManualLatencyOffsetMs(mean)
}

export const ONSET_CALIBRATION_BEATS = 4 as const
export const ONSET_CALIBRATION_COUNT_IN_BEATS = 2 as const
export const ONSET_CALIBRATION_BEAT_MS = 600 as const // 100 BPM
export const ONSET_NOISE_FLOOR_WINDOW_MS = 400 as const
export const ONSET_SEARCH_PRE_MS = -40 as const
export const ONSET_SEARCH_POST_MS = 350 as const
export const ONSET_REFRACTORY_MS = 250 as const
export const ONSET_MIN_THRESHOLD = 0.08 as const
export const ONSET_NOISE_MULTIPLIER = 3.5 as const
export const ONSET_MIN_VALID_BEATS = 3 as const

export interface InputPeakSample {
  readonly timeMs: number
  readonly peak: number
}

export interface OnsetBeatResult {
  readonly beatIndex: number
  readonly clickTimeMs: number
  readonly onsetTimeMs: number | null
  readonly deltaMs: number | null
}

export interface OnsetCalibrationResult {
  readonly threshold: number
  readonly beats: readonly OnsetBeatResult[]
  readonly validDeltasMs: readonly number[]
  readonly medianDeltaMs: number | null
  readonly autoLatencyMs: number
  readonly recommendedOffsetMs: number | null
}

export function computeOnsetThreshold(noiseFloorPeak: number): number {
  const safeFloor =
    Number.isFinite(noiseFloorPeak) && noiseFloorPeak > 0 ? noiseFloorPeak : 0
  return Math.max(ONSET_MIN_THRESHOLD, safeFloor * ONSET_NOISE_MULTIPLIER)
}

/**
 * Estimate ambient noise floor from peak samples collected during the initial ~400ms window.
 * Uses the 90th percentile so a single stray transient does not blind onset detection.
 */
export function computeNoiseFloorFromSamples(samples: readonly InputPeakSample[]): number {
  const peaks: number[] = []
  for (const s of samples) {
    if (Number.isFinite(s.peak) && s.peak >= 0) {
      peaks.push(s.peak)
    }
  }
  if (peaks.length === 0) {
    return 0
  }
  peaks.sort((a, b) => a - b)
  const idx = Math.min(peaks.length - 1, Math.floor((peaks.length - 1) * 0.9))
  return peaks[idx]
}

export function computeMedianDeltaMs(deltasMs: readonly number[]): number | null {
  const finite = deltasMs.filter((v) => Number.isFinite(v))
  if (finite.length === 0) {
    return null
  }
  const sorted = [...finite].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) {
    return Math.round(sorted[mid])
  }
  return Math.round((sorted[mid - 1] + sorted[mid]) / 2)
}

/**
 * Detect rising-edge acoustic onsets against scheduled click timestamps.
 * - Threshold = max(0.08, noiseFloorPeak * 3.5)
 * - Match window per click: [clickTimeMs - 40ms, clickTimeMs + 350ms]
 * - Refractory period: 250ms after any detected onset to suppress double-triggers
 * - Computes median & clamped recommendedOffsetMs when >= 3 valid beats are detected.
 */
export function detectOnsetDeltasFromPeaks(
  clickTimesMs: readonly number[],
  samples: readonly InputPeakSample[],
  noiseFloorPeak: number,
  autoLatencyMs = 0,
): OnsetCalibrationResult {
  const threshold = computeOnsetThreshold(noiseFloorPeak)
  const sortedSamples = [...samples]
    .filter((s) => Number.isFinite(s.timeMs) && Number.isFinite(s.peak))
    .sort((a, b) => a.timeMs - b.timeMs)

  // Extract rising-edge onset candidates respecting the 250ms refractory period
  const onsetTimes: number[] = []
  let prevAbove = false
  let lastOnsetTimeMs = -Infinity
  for (const sample of sortedSamples) {
    const isAbove = sample.peak >= threshold
    if (isAbove && !prevAbove && sample.timeMs - lastOnsetTimeMs >= ONSET_REFRACTORY_MS) {
      onsetTimes.push(sample.timeMs)
      lastOnsetTimeMs = sample.timeMs
    }
    prevAbove = isAbove
  }

  const beats: OnsetBeatResult[] = []
  const validDeltasMs: number[] = []
  let nextOnsetIdx = 0

  for (let i = 0; i < clickTimesMs.length; i++) {
    const clickTimeMs = clickTimesMs[i]
    if (!Number.isFinite(clickTimeMs)) {
      beats.push({ beatIndex: i, clickTimeMs, onsetTimeMs: null, deltaMs: null })
      continue
    }
    const winStart = clickTimeMs + ONSET_SEARCH_PRE_MS
    const winEnd = clickTimeMs + ONSET_SEARCH_POST_MS

    while (nextOnsetIdx < onsetTimes.length && onsetTimes[nextOnsetIdx] < winStart) {
      nextOnsetIdx += 1
    }

    if (nextOnsetIdx < onsetTimes.length && onsetTimes[nextOnsetIdx] <= winEnd) {
      const onsetTimeMs = onsetTimes[nextOnsetIdx]
      nextOnsetIdx += 1
      const deltaMs = Math.round(onsetTimeMs - clickTimeMs)
      beats.push({ beatIndex: i, clickTimeMs, onsetTimeMs, deltaMs })
      validDeltasMs.push(deltaMs)
    } else {
      beats.push({ beatIndex: i, clickTimeMs, onsetTimeMs: null, deltaMs: null })
    }
  }

  const safeAutoLatencyMs =
    Number.isFinite(autoLatencyMs) && autoLatencyMs > 0 ? Math.round(autoLatencyMs) : 0
  const hasEnough = validDeltasMs.length >= ONSET_MIN_VALID_BEATS
  const medianDeltaMs = hasEnough ? computeMedianDeltaMs(validDeltasMs) : null
  const recommendedOffsetMs =
    medianDeltaMs !== null ? clampManualLatencyOffsetMs(medianDeltaMs - safeAutoLatencyMs) : null

  return {
    threshold,
    beats,
    validDeltasMs,
    medianDeltaMs,
    autoLatencyMs: safeAutoLatencyMs,
    recommendedOffsetMs,
  }
}
