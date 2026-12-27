import { clampTick, secondsToTicks, ticksToSeconds } from '../domain/timebase.ts'
import { MIN_CLIP_TICKS, type Tick } from '../types/studio.ts'
import { DEFAULT_PEAK_BINS } from './peaks.ts'

export const WAV_HEADER_BYTES = 44 as const
export const MAX_LATENCY_COMPENSATION_SEC = 0.25 as const
export const MAX_TOTAL_LATENCY_COMPENSATION_SEC = 0.5 as const
export const MIN_MANUAL_LATENCY_OFFSET_MS = -200 as const
export const MAX_MANUAL_LATENCY_OFFSET_MS = 300 as const
export const MAX_RECORDING_DURATION_SEC = 600 as const
export const MAX_RECORDING_BYTES = (100 * 1024 * 1024) as number
export const DEFAULT_SILENCE_THRESHOLD_DB = -48 as const
export const DEFAULT_SILENCE_PAD_SEC = 0.12 as const
export const DEFAULT_SILENCE_MIN_KEEP_SEC = 0.25 as const

export function clampManualLatencyOffsetMs(offsetMs: number): number {
  if (!Number.isFinite(offsetMs)) {
    return 0
  }
  return Math.round(
    Math.min(MAX_MANUAL_LATENCY_OFFSET_MS, Math.max(MIN_MANUAL_LATENCY_OFFSET_MS, offsetMs)),
  )
}

export interface TrimmedInt16Chunks {
  readonly chunks: Int16Array<ArrayBuffer>[]
  readonly totalSamples: number
}

export interface TrimSilenceOptions {
  readonly thresholdDb?: number
  readonly padSec?: number
  readonly minKeepSec?: number
}

export interface TrimSilenceResult {
  readonly chunks: Int16Array<ArrayBuffer>[]
  readonly totalSamples: number
  readonly trimmedLeadingSamples: number
  readonly trimmedTrailingSamples: number
  readonly trimmedLeadingSec: number
  readonly wasTrimmed: boolean
}

export interface LatencyCompensationResult {
  readonly clampedLatencySec: number
  readonly latencyTicks: Tick
  readonly shiftTicks: Tick
  readonly adjustedStartTick: Tick
  readonly remainingLatencySec: number
  readonly trimSamples: number
  readonly remainingSamples: number
  readonly durationSec: number
  readonly durationTicks: Tick
  readonly isTooShort: boolean
}

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i))
  }
}

/**
 * Quantize mono Float32 PCM samples into signed 16-bit PCM Int16Array.
 * Non-finite samples become 0; values outside [-1, 1] are hard-clipped.
 */
export function float32ToInt16(samples: Float32Array | readonly number[]): Int16Array<ArrayBuffer> {
  const length = samples.length
  const out = new Int16Array(new ArrayBuffer(length * 2))
  for (let i = 0; i < length; i++) {
    const raw = samples[i]
    if (!Number.isFinite(raw)) {
      out[i] = 0
      continue
    }
    const clamped = raw < -1 ? -1 : raw > 1 ? 1 : raw
    out[i] = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767)
  }
  return out
}

/**
 * Build a standard 44-byte RIFF/WAVE header for 16/24-bit PCM or 32-bit IEEE Float.
 */
export function createWavHeader(
  dataByteLength: number,
  sampleRate: number,
  channels = 1,
  bitDepth: 16 | 24 | 32 = 16,
): Uint8Array<ArrayBuffer> {
  const safeDataBytes = Math.max(0, Math.floor(Number.isFinite(dataByteLength) ? dataByteLength : 0))
  const safeChannels = Math.max(1, Math.floor(Number.isFinite(channels) ? channels : 1))
  const safeSampleRate = Math.max(1, Math.floor(Number.isFinite(sampleRate) ? sampleRate : 48000))
  const formatTag = bitDepth === 32 ? 3 : 1 // 1 = PCM, 3 = IEEE Float
  const blockAlign = safeChannels * (bitDepth / 8)
  const byteRate = safeSampleRate * blockAlign

  const buffer = new ArrayBuffer(WAV_HEADER_BYTES)
  const view = new DataView(buffer)

  writeAscii(view, 0, 'RIFF')
  view.setUint32(4, 36 + safeDataBytes, true)
  writeAscii(view, 8, 'WAVE')
  writeAscii(view, 12, 'fmt ')
  view.setUint32(16, 16, true) // fmt chunk size
  view.setUint16(20, formatTag, true)
  view.setUint16(22, safeChannels, true)
  view.setUint32(24, safeSampleRate, true)
  view.setUint32(28, byteRate, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bitDepth, true)
  writeAscii(view, 36, 'data')
  view.setUint32(40, safeDataBytes, true)

  return new Uint8Array(buffer)
}

/**
 * Drop `trimSamples` samples from the start across chunk boundaries without flattening into one array.
 */
export function trimInt16Chunks(
  chunks: readonly Int16Array<ArrayBuffer>[],
  trimSamples: number,
): TrimmedInt16Chunks {
  let remaining = Math.max(0, Math.floor(Number.isFinite(trimSamples) ? trimSamples : 0))
  const out: Int16Array<ArrayBuffer>[] = []
  let totalSamples = 0

  for (const chunk of chunks) {
    if (chunk.length === 0) {
      continue
    }
    if (remaining >= chunk.length) {
      remaining -= chunk.length
      continue
    }
    if (remaining > 0) {
      const sliced = chunk.slice(remaining)
      remaining = 0
      if (sliced.length > 0) {
        out.push(sliced)
        totalSamples += sliced.length
      }
      continue
    }
    out.push(chunk)
    totalSamples += chunk.length
  }

  return { chunks: out, totalSamples }
}

/**
 * Trim leading and trailing silence from Int16 PCM chunks while preserving a safety pad
 * and minimum duration. If the entire recording is below threshold, returns the original
 * chunks untouched so silent takes are never destructively collapsed.
 */
export function trimSilenceFromInt16Chunks(
  chunks: readonly Int16Array<ArrayBuffer>[],
  sampleRate: number,
  options?: TrimSilenceOptions,
): TrimSilenceResult {
  const nonEmptyChunks: Int16Array<ArrayBuffer>[] = []
  let totalSamples = 0
  for (const chunk of chunks) {
    if (chunk.length > 0) {
      nonEmptyChunks.push(chunk)
      totalSamples += chunk.length
    }
  }

  if (totalSamples <= 0) {
    return {
      chunks: [],
      totalSamples: 0,
      trimmedLeadingSamples: 0,
      trimmedTrailingSamples: 0,
      trimmedLeadingSec: 0,
      wasTrimmed: false,
    }
  }

  const safeSampleRate = Math.max(1, Math.floor(Number.isFinite(sampleRate) ? sampleRate : 48000))
  const thresholdDb =
    options?.thresholdDb !== undefined && Number.isFinite(options.thresholdDb)
      ? options.thresholdDb
      : DEFAULT_SILENCE_THRESHOLD_DB
  const padSec =
    options?.padSec !== undefined && Number.isFinite(options.padSec)
      ? Math.max(0, options.padSec)
      : DEFAULT_SILENCE_PAD_SEC
  const minKeepSec =
    options?.minKeepSec !== undefined && Number.isFinite(options.minKeepSec)
      ? Math.max(0, options.minKeepSec)
      : DEFAULT_SILENCE_MIN_KEEP_SEC

  const thresholdAmp = Math.pow(10, thresholdDb / 20)
  const padSamples = Math.round(padSec * safeSampleRate)
  const minKeepSamples = Math.round(minKeepSec * safeSampleRate)

  let firstActiveIdx = -1
  let lastActiveIdx = -1
  let globalIdx = 0

  for (const chunk of nonEmptyChunks) {
    for (let i = 0; i < chunk.length; i++) {
      const raw = chunk[i]
      const absNorm = raw < 0 ? -raw / 32768 : raw / 32767
      if (absNorm >= thresholdAmp) {
        if (firstActiveIdx === -1) {
          firstActiveIdx = globalIdx
        }
        lastActiveIdx = globalIdx
      }
      globalIdx += 1
    }
  }

  // All-silence recording: safely preserve original data without collapsing
  if (firstActiveIdx === -1) {
    return {
      chunks: nonEmptyChunks,
      totalSamples,
      trimmedLeadingSamples: 0,
      trimmedTrailingSamples: 0,
      trimmedLeadingSec: 0,
      wasTrimmed: false,
    }
  }

  let startIdx = Math.max(0, firstActiveIdx - padSamples)
  let endIdx = Math.min(totalSamples, lastActiveIdx + 1 + padSamples)

  if (endIdx - startIdx < minKeepSamples) {
    if (totalSamples <= minKeepSamples) {
      startIdx = 0
      endIdx = totalSamples
    } else {
      const deficit = minKeepSamples - (endIdx - startIdx)
      const addLeft = Math.min(startIdx, Math.floor(deficit / 2))
      startIdx -= addLeft
      const remainingDeficit = deficit - addLeft
      const addRight = Math.min(totalSamples - endIdx, remainingDeficit)
      endIdx += addRight
      const stillNeeded = remainingDeficit - addRight
      if (stillNeeded > 0) {
        startIdx = Math.max(0, startIdx - stillNeeded)
      }
    }
  }

  if (startIdx === 0 && endIdx === totalSamples) {
    return {
      chunks: nonEmptyChunks,
      totalSamples,
      trimmedLeadingSamples: 0,
      trimmedTrailingSamples: 0,
      trimmedLeadingSec: 0,
      wasTrimmed: false,
    }
  }

  const out: Int16Array<ArrayBuffer>[] = []
  let chunkStart = 0
  for (const chunk of nonEmptyChunks) {
    const chunkEnd = chunkStart + chunk.length
    if (chunkEnd > startIdx && chunkStart < endIdx) {
      const sliceStart = Math.max(0, startIdx - chunkStart)
      const sliceEnd = Math.min(chunk.length, endIdx - chunkStart)
      if (sliceStart === 0 && sliceEnd === chunk.length) {
        out.push(chunk)
      } else {
        out.push(chunk.slice(sliceStart, sliceEnd))
      }
    }
    chunkStart = chunkEnd
    if (chunkStart >= endIdx) {
      break
    }
  }

  const trimmedTotal = endIdx - startIdx
  return {
    chunks: out,
    totalSamples: trimmedTotal,
    trimmedLeadingSamples: startIdx,
    trimmedTrailingSamples: totalSamples - endIdx,
    trimmedLeadingSec: startIdx / safeSampleRate,
    wasTrimmed: startIdx > 0 || endIdx < totalSamples,
  }
}

/**
 * Compute maximum mono 16-bit PCM sample count allowed by min(maxDurationSec, maxBytes).
 */
export function computeMaxRecordingSamples(
  sampleRate: number,
  maxDurationSec: number = MAX_RECORDING_DURATION_SEC,
  maxBytes: number = MAX_RECORDING_BYTES,
): number {
  const safeRate = Math.max(1, Math.floor(Number.isFinite(sampleRate) ? sampleRate : 48000))
  const safeDuration = Math.max(0, Number.isFinite(maxDurationSec) ? maxDurationSec : MAX_RECORDING_DURATION_SEC)
  const safeMaxBytes = Math.max(WAV_HEADER_BYTES, Math.floor(Number.isFinite(maxBytes) ? maxBytes : MAX_RECORDING_BYTES))
  const byDuration = Math.floor(safeDuration * safeRate)
  const byBytes = Math.floor((safeMaxBytes - WAV_HEADER_BYTES) / 2)
  return Math.max(0, Math.min(byDuration, byBytes))
}

/**
 * Downsample Int16 PCM chunks directly into normalized [0, 1] peak bins without allocating a contiguous buffer.
 */
export function computePeaksFromInt16Chunks(
  chunks: readonly Int16Array[],
  totalSamples: number,
  targetBins: number = DEFAULT_PEAK_BINS,
): number[] {
  if (totalSamples <= 0 || chunks.length === 0) {
    return []
  }

  const safeBins = Math.min(
    1024,
    Math.max(1, Number.isFinite(targetBins) ? Math.floor(targetBins) : DEFAULT_PEAK_BINS),
  )

  const rawPeaks = new Array<number>(safeBins).fill(0)
  let globalMax = 0
  let globalIdx = 0

  for (const chunk of chunks) {
    for (let i = 0; i < chunk.length; i++) {
      if (globalIdx >= totalSamples) {
        break
      }
      const bin = Math.min(safeBins - 1, Math.floor((globalIdx * safeBins) / totalSamples))
      const raw = chunk[i]
      const abs = raw < 0 ? -raw / 32768 : raw / 32767
      if (abs > rawPeaks[bin]) {
        rawPeaks[bin] = abs
        if (abs > globalMax) {
          globalMax = abs
        }
      }
      globalIdx++
    }
    if (globalIdx >= totalSamples) {
      break
    }
  }

  if (globalMax <= 0) {
    return rawPeaks
  }

  for (let bin = 0; bin < safeBins; bin++) {
    const normalized = rawPeaks[bin] / globalMax
    rawPeaks[bin] = normalized > 1 ? 1 : normalized < 0 ? 0 : normalized
  }

  return rawPeaks
}

/**
 * Compensate audio I/O latency by clamping auto latency to [0, 250ms], adding clamped manualOffsetMs
 * [-200ms, +300ms], shifting clip startTick earlier (positive total up to 500ms) or later (negative total),
 * and trimming any remaining leading latency (such as when recording starts at tick 0) from PCM samples.
 */
export function computeLatencyCompensation(
  rawStartTick: Tick,
  rawLatencySec: number,
  bpm: number,
  sampleRate: number,
  recordedSamples: number,
  manualOffsetMs = 0,
): LatencyCompensationResult {
  const safeStartTick = clampTick(rawStartTick)
  const safeSampleRate = Math.max(1, Math.floor(Number.isFinite(sampleRate) ? sampleRate : 48000))
  const safeRecorded = Math.max(0, Math.floor(Number.isFinite(recordedSamples) ? recordedSamples : 0))
  const finiteLatency = Number.isFinite(rawLatencySec) ? rawLatencySec : 0
  const autoLatencySec = Math.min(MAX_LATENCY_COMPENSATION_SEC, Math.max(0, finiteLatency))
  const manualOffsetSec = clampManualLatencyOffsetMs(manualOffsetMs) / 1000
  const totalSec = autoLatencySec + manualOffsetSec

  if (totalSec < 0) {
    const clampedLatencySec = Math.max(MIN_MANUAL_LATENCY_OFFSET_MS / 1000, totalSec)
    const backwardTicks = secondsToTicks(-clampedLatencySec, bpm)
    const adjustedStartTick = clampTick(safeStartTick + backwardTicks)
    const durationSec = safeRecorded / safeSampleRate
    const durationTicks = secondsToTicks(durationSec, bpm)
    const isTooShort = safeRecorded <= 0 || durationTicks < MIN_CLIP_TICKS

    return {
      clampedLatencySec,
      latencyTicks: -backwardTicks,
      shiftTicks: -backwardTicks,
      adjustedStartTick,
      remainingLatencySec: 0,
      trimSamples: 0,
      remainingSamples: safeRecorded,
      durationSec,
      durationTicks,
      isTooShort,
    }
  }

  const clampedLatencySec = Math.min(MAX_TOTAL_LATENCY_COMPENSATION_SEC, totalSec)
  const latencyTicks = secondsToTicks(clampedLatencySec, bpm)
  const shiftTicks = Math.min(safeStartTick, latencyTicks)
  const adjustedStartTick = safeStartTick - shiftTicks
  const remainingLatencySec = Math.max(0, clampedLatencySec - ticksToSeconds(shiftTicks, bpm))
  const trimSamples = Math.max(0, Math.round(remainingLatencySec * safeSampleRate))
  const remainingSamples = Math.max(0, safeRecorded - trimSamples)
  const durationSec = remainingSamples / safeSampleRate
  const durationTicks = secondsToTicks(durationSec, bpm)
  const isTooShort = remainingSamples <= 0 || durationTicks < MIN_CLIP_TICKS

  return {
    clampedLatencySec,
    latencyTicks,
    shiftTicks,
    adjustedStartTick,
    remainingLatencySec,
    trimSamples,
    remainingSamples,
    durationSec,
    durationTicks,
    isTooShort,
  }
}
