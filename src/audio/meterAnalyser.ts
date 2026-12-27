import type { MeterLevel } from '../types/studio.ts'

export const METER_CLIP_THRESHOLD = 0.995
export const ZERO_METER_LEVEL: MeterLevel = { peak: 0, clipped: false }
const METER_FFT_SIZE = 256

export interface MeterAnalyserLike {
  fftSize: number
  smoothingTimeConstant: number
  getFloatTimeDomainData?(array: Float32Array<ArrayBuffer>): void
  disconnect?(): void
}

export interface MeterNodeLike {
  connect(destination: unknown, outputIndex?: number, inputIndex?: number): unknown
  disconnect?(): void
}

export interface MeterAudioContextLike {
  createAnalyser?(): MeterAnalyserLike
  createChannelSplitter?(numberOfOutputs?: number): MeterNodeLike
}

export interface StereoMeterTap {
  readonly splitter: MeterNodeLike | null
  readonly analyserL: MeterAnalyserLike
  readonly analyserR: MeterAnalyserLike | null
}

function createConfiguredAnalyser(audioCtx: MeterAudioContextLike): MeterAnalyserLike | null {
  if (typeof audioCtx.createAnalyser !== 'function') {
    return null
  }
  const analyser = audioCtx.createAnalyser()
  analyser.fftSize = METER_FFT_SIZE
  analyser.smoothingTimeConstant = 0
  return analyser
}

export function createStereoMeterTap(
  audioCtx: MeterAudioContextLike,
  sourceNode: MeterNodeLike,
): StereoMeterTap | null {
  if (typeof audioCtx.createAnalyser !== 'function') {
    return null
  }
  if (typeof audioCtx.createChannelSplitter === 'function') {
    const splitter = audioCtx.createChannelSplitter(2)
    const analyserL = createConfiguredAnalyser(audioCtx)
    const analyserR = createConfiguredAnalyser(audioCtx)
    if (!analyserL || !analyserR) {
      return null
    }
    sourceNode.connect(splitter)
    splitter.connect(analyserL, 0, 0)
    splitter.connect(analyserR, 1, 0)
    return { splitter, analyserL, analyserR }
  }
  const analyserL = createConfiguredAnalyser(audioCtx)
  if (!analyserL) {
    return null
  }
  sourceNode.connect(analyserL)
  return { splitter: null, analyserL, analyserR: null }
}

function readAnalyserPeak(
  analyser: MeterAnalyserLike | null,
  scratch: Float32Array<ArrayBuffer>,
): number {
  if (!analyser || typeof analyser.getFloatTimeDomainData !== 'function') {
    return 0
  }
  analyser.getFloatTimeDomainData(scratch)
  const len = Math.min(analyser.fftSize, scratch.length)
  let peak = 0
  for (let i = 0; i < len; i += 1) {
    const abs = Math.abs(scratch[i])
    if (abs > peak) {
      peak = abs
    }
  }
  return Number.isFinite(peak) && peak > 0 ? peak : 0
}

export function readStereoMeterLevel(
  ctxState: string | undefined,
  tap: StereoMeterTap | null,
  scratch: Float32Array<ArrayBuffer>,
): MeterLevel {
  if (ctxState !== 'running' || !tap) {
    return ZERO_METER_LEVEL
  }
  const peakL = readAnalyserPeak(tap.analyserL, scratch)
  const peakR = tap.analyserR ? readAnalyserPeak(tap.analyserR, scratch) : 0
  const peak = Math.max(peakL, peakR)
  if (!Number.isFinite(peak) || peak <= 0) {
    return ZERO_METER_LEVEL
  }
  return {
    peak,
    clipped: peak >= METER_CLIP_THRESHOLD,
  }
}

// shortcut: per-track meter sums channels to mono for lower node overhead; upgrade to createStereoMeterTap if per-track hard-pan clipping detection is needed
export function readMonoMeterLevel(
  ctxState: string | undefined,
  analyser: MeterAnalyserLike | null,
  scratch: Float32Array<ArrayBuffer>,
): MeterLevel {
  if (ctxState !== 'running' || !analyser) {
    return ZERO_METER_LEVEL
  }
  const peak = readAnalyserPeak(analyser, scratch)
  if (!Number.isFinite(peak) || peak <= 0) {
    return ZERO_METER_LEVEL
  }
  return {
    peak,
    clipped: peak >= METER_CLIP_THRESHOLD,
  }
}

export function disconnectMeterTap(tap: StereoMeterTap | null): void {
  if (!tap) return
  try {
    tap.splitter?.disconnect?.()
  } catch {
    // ignore
  }
  try {
    tap.analyserL.disconnect?.()
  } catch {
    // ignore
  }
  try {
    tap.analyserR?.disconnect?.()
  } catch {
    // ignore
  }
}
