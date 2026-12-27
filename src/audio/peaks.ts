export const DEFAULT_PEAK_BINS = 512 as const
export const MAX_PEAK_BINS = 2048 as const

/**
 * Downsample mono PCM samples into normalized [0, 1] peak bins.
 * Pure function safe for both offline synthesis caches and mic recordings.
 */
export function computePeaksFromSamples(
  samples: Float32Array | readonly number[],
  targetBins: number = DEFAULT_PEAK_BINS,
): number[] {
  const length = samples.length
  if (length === 0) {
    return []
  }

  const safeBins = Math.min(
    MAX_PEAK_BINS,
    Math.max(1, Number.isFinite(targetBins) ? Math.floor(targetBins) : DEFAULT_PEAK_BINS),
  )

  const rawPeaks = new Array<number>(safeBins).fill(0)
  let globalMax = 0

  for (let bin = 0; bin < safeBins; bin++) {
    const start = Math.floor((bin * length) / safeBins)
    const end = Math.max(start + 1, Math.floor(((bin + 1) * length) / safeBins))
    let maxAbs = 0
    for (let i = start; i < end && i < length; i++) {
      const value = samples[i]
      if (!Number.isFinite(value)) {
        continue
      }
      const abs = value < 0 ? -value : value
      if (abs > maxAbs) {
        maxAbs = abs
      }
    }
    rawPeaks[bin] = maxAbs
    if (maxAbs > globalMax) {
      globalMax = maxAbs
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
