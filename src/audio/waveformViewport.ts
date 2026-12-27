export interface VisibleWaveformSliceParams {
  readonly clipLeftPx: number
  readonly clipWidthPx: number
  readonly viewportLeftPx: number
  readonly viewportWidthPx: number
  readonly overscanPx: number
  readonly startRatio: number
  readonly endRatio: number
}

export interface VisibleWaveformSlice {
  readonly isVisible: boolean
  readonly offsetPx: number
  readonly drawWidthPx: number
  readonly sliceStartRatio: number
  readonly sliceEndRatio: number
}

export interface PcmColumnMetrics {
  readonly peaks: Float32Array
  readonly rms: Float32Array
}

function clamp01(value: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback
  }
  return Math.max(0, Math.min(1, value))
}

export function computeVisibleWaveformSlice(
  params: VisibleWaveformSliceParams,
): VisibleWaveformSlice {
  const safeStartRatio = clamp01(params.startRatio, 0)
  const safeEndRatio = Math.max(safeStartRatio, clamp01(params.endRatio, 1))

  if (
    !Number.isFinite(params.clipLeftPx) ||
    !Number.isFinite(params.clipWidthPx) ||
    params.clipWidthPx <= 0 ||
    !Number.isFinite(params.viewportLeftPx) ||
    !Number.isFinite(params.viewportWidthPx) ||
    params.viewportWidthPx <= 0
  ) {
    return {
      isVisible: false,
      offsetPx: 0,
      drawWidthPx: 0,
      sliceStartRatio: safeStartRatio,
      sliceEndRatio: safeStartRatio,
    }
  }

  const safeOverscanPx = Math.max(0, Number.isFinite(params.overscanPx) ? params.overscanPx : 0)
  const visibleLeft = params.viewportLeftPx - safeOverscanPx
  const visibleRight = params.viewportLeftPx + params.viewportWidthPx + safeOverscanPx
  const clipLeft = params.clipLeftPx
  const clipRight = params.clipLeftPx + params.clipWidthPx

  const overlapLeft = Math.max(clipLeft, visibleLeft)
  const overlapRight = Math.min(clipRight, visibleRight)

  if (overlapRight <= overlapLeft) {
    return {
      isVisible: false,
      offsetPx: 0,
      drawWidthPx: 0,
      sliceStartRatio: safeStartRatio,
      sliceEndRatio: safeStartRatio,
    }
  }

  const offsetPx = overlapLeft - clipLeft
  const drawWidthPx = overlapRight - overlapLeft
  const ratioSpan = safeEndRatio - safeStartRatio
  const sliceStartRatio = safeStartRatio + (offsetPx / params.clipWidthPx) * ratioSpan
  const sliceEndRatio =
    safeStartRatio + ((offsetPx + drawWidthPx) / params.clipWidthPx) * ratioSpan

  return {
    isVisible: true,
    offsetPx,
    drawWidthPx,
    sliceStartRatio,
    sliceEndRatio,
  }
}

export function computeChannelPeak(channelData: Float32Array | readonly number[]): number {
  const len = channelData.length
  if (len === 0) {
    return 0
  }
  const step = len > 200_000 ? Math.floor(len / 200_000) : 1
  let maxAbs = 0
  for (let i = 0; i < len; i += step) {
    const sample = channelData[i] ?? 0
    const abs = sample < 0 ? -sample : sample
    if (abs > maxAbs) {
      maxAbs = abs
    }
  }
  return maxAbs > 1 ? 1 : maxAbs
}

export function computePcmColumnMetrics(
  channelData: Float32Array | readonly number[],
  sliceStartRatio: number,
  sliceEndRatio: number,
  columnCount: number,
  normalizePeak = 1,
): PcmColumnMetrics {
  const cols = Math.max(0, Math.floor(Number.isFinite(columnCount) ? columnCount : 0))
  const peaks = new Float32Array(cols)
  const rms = new Float32Array(cols)

  const totalSamples = channelData.length
  if (cols === 0 || totalSamples === 0) {
    return { peaks, rms }
  }

  const safeStart = clamp01(sliceStartRatio, 0)
  const safeEnd = Math.max(safeStart, clamp01(sliceEndRatio, 1))
  const rangeStart = Math.min(totalSamples - 1, Math.floor(safeStart * totalSamples))
  const rangeEnd = Math.max(
    rangeStart + 1,
    Math.min(totalSamples, Math.ceil(safeEnd * totalSamples)),
  )
  const rangeLength = Math.max(1, rangeEnd - rangeStart)

  const safeNorm =
    Number.isFinite(normalizePeak) && normalizePeak > 0
      ? Math.max(0.125, Math.min(1, normalizePeak))
      : 1

  let globalMaxPeak = 0

  for (let i = 0; i < cols; i++) {
    const s0 = rangeStart + Math.min(rangeLength - 1, Math.floor((i * rangeLength) / cols))
    const s1 = Math.min(
      rangeEnd,
      Math.max(s0 + 1, rangeStart + Math.floor(((i + 1) * rangeLength) / cols)),
    )
    const span = Math.max(1, s1 - s0)
    const step = span <= 512 ? 1 : Math.max(1, Math.floor(span / 128))

    let maxAbs = 0
    let sumSq = 0
    let count = 0

    for (let s = s0; s < s1; s += step) {
      const sample = channelData[s] ?? 0
      const abs = sample < 0 ? -sample : sample
      if (abs > maxAbs) {
        maxAbs = abs
      }
      sumSq += sample * sample
      count += 1
    }

    const peakVal = maxAbs > 1 ? 1 : maxAbs
    if (peakVal > globalMaxPeak) {
      globalMaxPeak = peakVal
    }
    const rawRms = count > 0 ? Math.sqrt(sumSq / count) : 0
    const peak = Math.min(1, peakVal / safeNorm)
    peaks[i] = peak
    rms[i] = Math.min(peak, (rawRms / safeNorm) * 1.45)
  }

  if (globalMaxPeak < 0.001) {
    peaks.fill(0)
    rms.fill(0)
  }

  return { peaks, rms }
}
