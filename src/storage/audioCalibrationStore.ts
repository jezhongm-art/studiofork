import { clampManualLatencyOffsetMs } from '../audio/wavCodec.ts'
import type { StorageLike } from '../types/studio.ts'

export const AUDIO_CALIBRATION_STORAGE_KEY = 'studiofork:v1:audio_calibration'

export interface AudioCalibrationData {
  readonly manualLatencyOffsetMs: number
  readonly updatedAt: number
}

function resolveDefaultStorage(): StorageLike | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function loadManualLatencyOffsetMs(injectedStorage?: StorageLike): number {
  const storage = injectedStorage ?? resolveDefaultStorage()
  if (!storage) {
    return 0
  }
  try {
    const raw = storage.getItem(AUDIO_CALIBRATION_STORAGE_KEY)
    if (!raw) {
      return 0
    }
    const parsed = JSON.parse(raw) as { manualLatencyOffsetMs?: unknown } | null
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.manualLatencyOffsetMs === 'number'
    ) {
      return clampManualLatencyOffsetMs(parsed.manualLatencyOffsetMs)
    }
    return 0
  } catch {
    return 0
  }
}

export function saveManualLatencyOffsetMs(
  offsetMs: number,
  injectedStorage?: StorageLike,
): number {
  const clamped = clampManualLatencyOffsetMs(offsetMs)
  const storage = injectedStorage ?? resolveDefaultStorage()
  if (!storage) {
    return clamped
  }
  const payload: AudioCalibrationData = {
    manualLatencyOffsetMs: clamped,
    updatedAt: Date.now(),
  }
  try {
    storage.setItem(AUDIO_CALIBRATION_STORAGE_KEY, JSON.stringify(payload))
  } catch {
    // Non-fatal if storage quota/security blocks write
  }
  return clamped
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
