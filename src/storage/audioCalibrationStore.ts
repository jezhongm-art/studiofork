import { clampManualLatencyOffsetMs } from '../audio/wavCodec.ts'
import type { InputChannelMode, StorageLike } from '../types/studio.ts'

export const AUDIO_CALIBRATION_STORAGE_KEY = 'studiofork:v1:audio_calibration'
export const DEFAULT_INPUT_CHANNEL_MODE: InputChannelMode = 'auto-mono'
export const DEFAULT_LOW_LATENCY_MONITOR_MODE = true as const

export interface AudioCalibrationData {
  readonly manualLatencyOffsetMs: number
  readonly inputChannelMode: InputChannelMode
  readonly inputDeviceId: string
  readonly lowLatencyMonitorMode: boolean
  readonly updatedAt: number
}

export type AudioCalibrationPatch = Partial<Omit<AudioCalibrationData, 'updatedAt'>>

export function sanitizeInputChannelMode(value: unknown): InputChannelMode {
  if (value === 'ch1' || value === 'ch2' || value === 'auto-mono') {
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

function createDefaultCalibration(): AudioCalibrationData {
  return {
    manualLatencyOffsetMs: 0,
    inputChannelMode: DEFAULT_INPUT_CHANNEL_MODE,
    inputDeviceId: '',
    lowLatencyMonitorMode: DEFAULT_LOW_LATENCY_MONITOR_MODE,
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
      lowLatencyMonitorMode: sanitizeLowLatencyMonitorMode(parsed.lowLatencyMonitorMode),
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
  const next: AudioCalibrationData = {
    manualLatencyOffsetMs:
      patch.manualLatencyOffsetMs !== undefined
        ? clampManualLatencyOffsetMs(patch.manualLatencyOffsetMs)
        : current.manualLatencyOffsetMs,
    inputChannelMode:
      patch.inputChannelMode !== undefined
        ? sanitizeInputChannelMode(patch.inputChannelMode)
        : current.inputChannelMode,
    inputDeviceId:
      patch.inputDeviceId !== undefined
        ? sanitizeInputDeviceId(patch.inputDeviceId)
        : current.inputDeviceId,
    lowLatencyMonitorMode:
      patch.lowLatencyMonitorMode !== undefined
        ? sanitizeLowLatencyMonitorMode(patch.lowLatencyMonitorMode)
        : current.lowLatencyMonitorMode,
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
