import { clampManualLatencyOffsetMs } from '../audio/wavCodec.ts'
import type { InputChannelMode, StorageLike } from '../types/studio.ts'

export const AUDIO_CALIBRATION_STORAGE_KEY = 'studiofork:v1:audio_calibration'
export const DEFAULT_INPUT_CHANNEL_MODE: InputChannelMode = 'auto-mono'
export const DEFAULT_LOW_LATENCY_MONITOR_MODE = true as const
export const DEFAULT_METRONOME_VOLUME = 0.7 as const
export const DEFAULT_OUTPUT_DEVICE_ID = '' as const

export interface AudioCalibrationData {
  readonly manualLatencyOffsetMs: number
  readonly inputChannelMode: InputChannelMode
  readonly inputDeviceId: string
  readonly outputDeviceId: string
  readonly lowLatencyMonitorMode: boolean
  readonly metronomeVolume: number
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

function createDefaultCalibration(): AudioCalibrationData {
  return {
    manualLatencyOffsetMs: 0,
    inputChannelMode: DEFAULT_INPUT_CHANNEL_MODE,
    inputDeviceId: '',
    outputDeviceId: DEFAULT_OUTPUT_DEVICE_ID,
    lowLatencyMonitorMode: DEFAULT_LOW_LATENCY_MONITOR_MODE,
    metronomeVolume: DEFAULT_METRONOME_VOLUME,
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
