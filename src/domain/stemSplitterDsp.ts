export const STEM_SPLITTER_FFT_SIZE = 2048 as const
export const STEM_SPLITTER_HOP_SIZE = 512 as const
export const STEM_SPLITTER_MEDIAN_KERNEL = 11 as const
export const STEM_SPLITTER_MAX_DURATION_SEC = 180 as const

export type StemSplitMode = '4stems' | '2stems'

export type StemId = 'vocals' | 'drums' | 'bass' | 'other' | 'instrumental'

export interface StemDescriptor {
  readonly id: StemId
  readonly label: string
  readonly color: string
}

export const FOUR_STEM_DESCRIPTORS: readonly StemDescriptor[] = [
  { id: 'vocals', label: 'Vocals', color: '#fb7185' },
  { id: 'drums', label: 'Drums', color: '#f59e0b' },
  { id: 'bass', label: 'Bass', color: '#34d399' },
  { id: 'other', label: 'Other', color: '#38bdf8' },
] as const

export const TWO_STEM_DESCRIPTORS: readonly StemDescriptor[] = [
  { id: 'vocals', label: 'Vocals', color: '#fb7185' },
  { id: 'instrumental', label: 'Instrumental', color: '#38bdf8' },
] as const

export interface StemSplitOptions {
  readonly left: Float32Array
  readonly right?: Float32Array | null
  readonly sampleRate: number
  readonly mode: StemSplitMode
  readonly onProgress?: (ratio: number) => void
}

export interface StemSplitResult {
  readonly mode: StemSplitMode
  readonly sampleRate: number
  readonly durationSec: number
  readonly stems: Readonly<Record<string, Float32Array<ArrayBuffer>>>
}

const EPS = 1e-10
const HALF_KERNEL = (STEM_SPLITTER_MEDIAN_KERNEL - 1) >> 1 // 5
const NUM_BINS = (STEM_SPLITTER_FFT_SIZE >> 1) + 1 // 1025
// 75% overlap (N=2048, H=512) with squared periodic Hann window yields exact COLA sum = 1.5
const OLA_NORM = 1 / 1.5

let cachedHann: Float32Array | null = null
let cachedBitRev: Uint32Array | null = null
let cachedCosTable: Float32Array | null = null
let cachedSinTable: Float32Array | null = null

function getHannWindow(): Float32Array {
  if (cachedHann) return cachedHann
  const n = STEM_SPLITTER_FFT_SIZE
  const win = new Float32Array(n)
  const factor = (2 * Math.PI) / n
  for (let i = 0; i < n; i++) {
    win[i] = 0.5 * (1 - Math.cos(factor * i))
  }
  cachedHann = win
  return win
}

function ensureFftTables(n: number): {
  readonly bitRev: Uint32Array
  readonly cos: Float32Array
  readonly sin: Float32Array
} {
  if (n === STEM_SPLITTER_FFT_SIZE && cachedBitRev && cachedCosTable && cachedSinTable) {
    return { bitRev: cachedBitRev, cos: cachedCosTable, sin: cachedSinTable }
  }
  const bits = Math.round(Math.log2(n))
  const bitRev = new Uint32Array(n)
  for (let i = 0; i < n; i++) {
    let x = i
    let r = 0
    for (let b = 0; b < bits; b++) {
      r = (r << 1) | (x & 1)
      x >>= 1
    }
    bitRev[i] = r
  }
  const half = n >> 1
  const cos = new Float32Array(half)
  const sin = new Float32Array(half)
  const angleStep = (-2 * Math.PI) / n
  for (let i = 0; i < half; i++) {
    const angle = angleStep * i
    cos[i] = Math.cos(angle)
    sin[i] = Math.sin(angle)
  }
  if (n === STEM_SPLITTER_FFT_SIZE) {
    cachedBitRev = bitRev
    cachedCosTable = cos
    cachedSinTable = sin
  }
  return { bitRev, cos, sin }
}

/**
 * In-place Radix-2 Cooley-Tukey FFT / IFFT.
 * Length must be a power of 2.
 */
export function fftRadix2(re: Float32Array, im: Float32Array, inverse = false): void {
  const n = re.length
  if (n === 0 || (n & (n - 1)) !== 0 || im.length !== n) {
    throw new Error(`FFT size must be a power of 2 (got ${n})`)
  }
  const { bitRev, cos, sin } = ensureFftTables(n)

  for (let i = 0; i < n; i++) {
    const j = bitRev[i]
    if (j > i) {
      const tr = re[i]
      re[i] = re[j]
      re[j] = tr
      const ti = im[i]
      im[i] = im[j]
      im[j] = ti
    }
  }

  const sign = inverse ? -1 : 1
  for (let size = 2; size <= n; size <<= 1) {
    const halfSize = size >> 1
    const tableStep = n / size
    for (let i = 0; i < n; i += size) {
      for (let j = 0; j < halfSize; j++) {
        const idx = j * tableStep
        const wr = cos[idx]
        const wi = sign * sin[idx]
        const even = i + j
        const odd = even + halfSize
        const oddRe = re[odd]
        const oddIm = im[odd]
        const tRe = wr * oddRe - wi * oddIm
        const tIm = wr * oddIm + wi * oddRe
        re[odd] = re[even] - tRe
        im[odd] = im[even] - tIm
        re[even] += tRe
        im[even] += tIm
      }
    }
  }

  if (inverse) {
    const invN = 1 / n
    for (let i = 0; i < n; i++) {
      re[i] *= invN
      im[i] *= invN
    }
  }
}

/**
 * Fixed-length 11-element median via in-place insertion sort (zero allocations).
 */
function median11(buf: Float32Array): number {
  for (let i = 1; i < STEM_SPLITTER_MEDIAN_KERNEL; i++) {
    const key = buf[i]
    let j = i - 1
    while (j >= 0 && buf[j] > key) {
      buf[j + 1] = buf[j]
      j--
    }
    buf[j + 1] = key
  }
  return buf[HALF_KERNEL]
}

function buildBandWeights(sampleRate: number): {
  readonly bassWeight: Float32Array
  readonly vocalWeight: Float32Array
} {
  const bassWeight = new Float32Array(NUM_BINS)
  const vocalWeight = new Float32Array(NUM_BINS)
  const binHz = sampleRate / STEM_SPLITTER_FFT_SIZE

  for (let k = 0; k < NUM_BINS; k++) {
    const freq = k * binHz

    // Bass: full up to 160 Hz, cosine roll-off centered at 220 Hz (160..280 Hz)
    if (freq <= 160) {
      bassWeight[k] = 1
    } else if (freq < 280) {
      bassWeight[k] = 0.5 * (1 + Math.cos((Math.PI * (freq - 160)) / 120))
    } else {
      bassWeight[k] = 0
    }

    // Vocals: 180 Hz .. 6500 Hz, emphasized plateau across 300 Hz .. 3500 Hz
    if (freq <= 180 || freq >= 6500) {
      vocalWeight[k] = 0
    } else if (freq < 300) {
      vocalWeight[k] = 0.5 * (1 - Math.cos((Math.PI * (freq - 180)) / 120))
    } else if (freq <= 3500) {
      vocalWeight[k] = 1
    } else {
      vocalWeight[k] = 0.5 * (1 + Math.cos((Math.PI * (freq - 3500)) / 3000))
    }
  }

  return { bassWeight, vocalWeight }
}

function applyMaskAndSynthesize(
  srcRe: Float32Array,
  srcIm: Float32Array,
  mask: Float32Array,
  workRe: Float32Array,
  workIm: Float32Array,
  hann: Float32Array,
  outBuf: Float32Array,
  frameOffset: number,
): void {
  const n = STEM_SPLITTER_FFT_SIZE
  const half = n >> 1

  workRe[0] = srcRe[0] * mask[0]
  workIm[0] = 0
  workRe[half] = srcRe[half] * mask[half]
  workIm[half] = 0

  for (let k = 1; k < half; k++) {
    const m = mask[k]
    const re = srcRe[k] * m
    const im = srcIm[k] * m
    workRe[k] = re
    workIm[k] = im
    workRe[n - k] = re
    workIm[n - k] = -im
  }

  fftRadix2(workRe, workIm, true)

  for (let i = 0; i < n; i++) {
    outBuf[frameOffset + i] += workRe[i] * hann[i] * OLA_NORM
  }
}

/**
 * Separate mono or stereo audio into 4 stems (vocals/drums/bass/other) or 2 stems
 * (vocals/instrumental) using STFT + HPSS + Mid/Side center masking.
 *
 * Reconstruction invariant:
 * - 4 stems (mono / side = 0): vocals + drums + bass + other === mid (< 1e-4)
 * - 4 stems (stereo): vocals + drums + bass + other === mid + side === left (< 1e-4)
 * - 2 stems: vocals + instrumental === mid (exact phase-preserving residual)
 */
export function splitAudioStems(options: StemSplitOptions): StemSplitResult {
  const { left, right, sampleRate, mode, onProgress } = options

  if (!Number.isFinite(sampleRate) || sampleRate <= 0) {
    throw new Error('無効なサンプルレートです。')
  }
  const numSamples = left.length
  if (numSamples === 0) {
    throw new Error('入力音声が空です。')
  }

  const maxSamples = Math.floor(sampleRate * STEM_SPLITTER_MAX_DURATION_SEC)
  if (numSamples > maxSamples) {
    throw new Error(
      `入力音声が上限の ${STEM_SPLITTER_MAX_DURATION_SEC} 秒を超えています。${STEM_SPLITTER_MAX_DURATION_SEC} 秒以内の音声を選択してください。`,
    )
  }

  const hasStereo = right !== undefined && right !== null && right.length === numSamples
  const mid = new Float32Array(numSamples)
  const side = hasStereo ? new Float32Array(numSamples) : null

  if (hasStereo && side) {
    for (let i = 0; i < numSamples; i++) {
      const l = Number.isFinite(left[i]) ? left[i] : 0
      const r = Number.isFinite(right[i]) ? right[i] : 0
      mid[i] = (l + r) * 0.5
      side[i] = (l - r) * 0.5
    }
  } else {
    for (let i = 0; i < numSamples; i++) {
      mid[i] = Number.isFinite(left[i]) ? left[i] : 0
    }
  }

  const n = STEM_SPLITTER_FFT_SIZE
  const hop = STEM_SPLITTER_HOP_SIZE
  const pad = n
  const numFrames = Math.ceil((numSamples + pad) / hop) + 1
  const paddedLen = (numFrames - 1) * hop + n

  const hann = getHannWindow()
  const { bassWeight, vocalWeight } = buildBandWeights(sampleRate)

  // Sliding ring buffer of 11 STFT frames (~180 KB total even for 180s audio)
  const ringSize = STEM_SPLITTER_MEDIAN_KERNEL
  const ringMidRe = Array.from({ length: ringSize }, () => new Float32Array(NUM_BINS))
  const ringMidIm = Array.from({ length: ringSize }, () => new Float32Array(NUM_BINS))
  const ringMidMag = Array.from({ length: ringSize }, () => new Float32Array(NUM_BINS))
  const ringSideMag = hasStereo
    ? Array.from({ length: ringSize }, () => new Float32Array(NUM_BINS))
    : null

  const fftRe = new Float32Array(n)
  const fftIm = new Float32Array(n)
  const workRe = new Float32Array(n)
  const workIm = new Float32Array(n)
  const medianBuf = new Float32Array(STEM_SPLITTER_MEDIAN_KERNEL)

  const maskVocals = new Float32Array(NUM_BINS)
  const maskDrums = mode === '4stems' ? new Float32Array(NUM_BINS) : null
  const maskBass = mode === '4stems' ? new Float32Array(NUM_BINS) : null
  const maskOther = mode === '4stems' ? new Float32Array(NUM_BINS) : null

  const outVocalsPadded = new Float32Array(paddedLen)
  const outDrumsPadded = mode === '4stems' ? new Float32Array(paddedLen) : null
  const outBassPadded = mode === '4stems' ? new Float32Array(paddedLen) : null
  const outOtherPadded = mode === '4stems' ? new Float32Array(paddedLen) : null

  function analyzeFrameIntoSlot(frameIndex: number, slot: number): void {
    const clampedFrame = frameIndex < 0 ? 0 : frameIndex >= numFrames ? numFrames - 1 : frameIndex
    const start = clampedFrame * hop - pad

    for (let i = 0; i < n; i++) {
      const idx = start + i
      fftRe[i] = idx >= 0 && idx < numSamples ? mid[idx] * hann[i] : 0
      fftIm[i] = 0
    }
    fftRadix2(fftRe, fftIm, false)

    const dstRe = ringMidRe[slot]
    const dstIm = ringMidIm[slot]
    const dstMag = ringMidMag[slot]
    for (let k = 0; k < NUM_BINS; k++) {
      const re = fftRe[k]
      const im = fftIm[k]
      dstRe[k] = re
      dstIm[k] = im
      dstMag[k] = Math.hypot(re, im)
    }

    if (hasStereo && side && ringSideMag) {
      for (let i = 0; i < n; i++) {
        const idx = start + i
        fftRe[i] = idx >= 0 && idx < numSamples ? side[idx] * hann[i] : 0
        fftIm[i] = 0
      }
      fftRadix2(fftRe, fftIm, false)
      const dstSideMag = ringSideMag[slot]
      for (let k = 0; k < NUM_BINS; k++) {
        dstSideMag[k] = Math.hypot(fftRe[k], fftIm[k])
      }
    }
  }

  // Prime ring buffer with frames [-HALF_KERNEL .. +HALF_KERNEL]
  for (let offset = -HALF_KERNEL; offset <= HALF_KERNEL; offset++) {
    const slot = ((offset % ringSize) + ringSize) % ringSize
    analyzeFrameIntoSlot(offset, slot)
  }

  let lastReportedProgress = -1
  const reportStep = Math.max(1, Math.floor(numFrames / 40))

  for (let t = 0; t < numFrames; t++) {
    const centerSlot = t % ringSize
    const centerRe = ringMidRe[centerSlot]
    const centerIm = ringMidIm[centerSlot]
    const centerMag = ringMidMag[centerSlot]
    const centerSideMag = ringSideMag ? ringSideMag[centerSlot] : null

    for (let k = 0; k < NUM_BINS; k++) {
      // Time-axis median (11 frames) -> Harmonic estimate H
      for (let r = 0; r < ringSize; r++) {
        medianBuf[r] = ringMidMag[r][k]
      }
      const h = median11(medianBuf)

      // Frequency-axis median (11 bins) -> Percussive estimate P
      for (let d = -HALF_KERNEL; d <= HALF_KERNEL; d++) {
        const fk = k + d
        const clampedK = fk < 0 ? 0 : fk >= NUM_BINS ? NUM_BINS - 1 : fk
        medianBuf[d + HALF_KERNEL] = centerMag[clampedK]
      }
      const p = median11(medianBuf)

      const h2 = h * h
      const p2 = p * p
      const hpDen = h2 + p2 + EPS
      const mHarm = h2 / hpDen
      const mPerc = p2 / hpDen

      let centerMask = 1
      if (centerSideMag) {
        const mMag = centerMag[k]
        const sMag = centerSideMag[k]
        const m2 = mMag * mMag
        const s2 = sMag * sMag
        centerMask = m2 / (m2 + s2 + EPS)
      }

      const bw = bassWeight[k]
      const vw = vocalWeight[k]

      if (mode === '4stems' && maskDrums && maskBass && maskOther) {
        let wb = bw * mHarm * (0.5 + 0.5 * centerMask)
        let wv = vw * mHarm * centerMask * (1 - bw)
        let wd = mPerc
        const sum = wv + wd + wb
        if (sum > 1) {
          const inv = 1 / sum
          wv *= inv
          wd *= inv
          wb *= inv
        }
        const wo = Math.max(0, 1 - (wv + wd + wb))
        maskVocals[k] = wv
        maskDrums[k] = wd
        maskBass[k] = wb
        maskOther[k] = wo
      } else {
        const wv = vw * mHarm * centerMask * (1 - bw)
        maskVocals[k] = wv < 0 ? 0 : wv > 1 ? 1 : wv
      }
    }

    const frameOffset = t * hop
    applyMaskAndSynthesize(
      centerRe,
      centerIm,
      maskVocals,
      workRe,
      workIm,
      hann,
      outVocalsPadded,
      frameOffset,
    )

    if (
      mode === '4stems' &&
      maskDrums &&
      maskBass &&
      maskOther &&
      outDrumsPadded &&
      outBassPadded &&
      outOtherPadded
    ) {
      applyMaskAndSynthesize(
        centerRe,
        centerIm,
        maskDrums,
        workRe,
        workIm,
        hann,
        outDrumsPadded,
        frameOffset,
      )
      applyMaskAndSynthesize(
        centerRe,
        centerIm,
        maskBass,
        workRe,
        workIm,
        hann,
        outBassPadded,
        frameOffset,
      )
      applyMaskAndSynthesize(
        centerRe,
        centerIm,
        maskOther,
        workRe,
        workIm,
        hann,
        outOtherPadded,
        frameOffset,
      )
    }

    // Advance ring buffer: overwrite slot that just left the left edge with t + HALF_KERNEL + 1
    if (t + 1 < numFrames) {
      const nextFrame = t + HALF_KERNEL + 1
      const nextSlot = nextFrame % ringSize
      analyzeFrameIntoSlot(nextFrame, nextSlot)
    }

    if (onProgress && (t % reportStep === 0 || t === numFrames - 1)) {
      const ratio = (t + 1) / numFrames
      if (ratio !== lastReportedProgress) {
        lastReportedProgress = ratio
        onProgress(ratio)
      }
    }
  }

  const vocals = new Float32Array(new ArrayBuffer(numSamples * 4))
  for (let i = 0; i < numSamples; i++) {
    vocals[i] = outVocalsPadded[pad + i]
  }

  if (mode === '2stems') {
    const instrumental = new Float32Array(new ArrayBuffer(numSamples * 4))
    for (let i = 0; i < numSamples; i++) {
      instrumental[i] = mid[i] - vocals[i]
    }
    return {
      mode,
      sampleRate,
      durationSec: numSamples / sampleRate,
      stems: {
        vocals,
        instrumental,
      },
    }
  }

  const drums = new Float32Array(new ArrayBuffer(numSamples * 4))
  const bass = new Float32Array(new ArrayBuffer(numSamples * 4))
  const other = new Float32Array(new ArrayBuffer(numSamples * 4))

  for (let i = 0; i < numSamples; i++) {
    drums[i] = outDrumsPadded![pad + i]
    bass[i] = outBassPadded![pad + i]
    other[i] = outOtherPadded![pad + i] + (side ? side[i] : 0)
  }

  return {
    mode,
    sampleRate,
    durationSec: numSamples / sampleRate,
    stems: {
      vocals,
      drums,
      bass,
      other,
    },
  }
}
