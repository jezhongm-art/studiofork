import type { AutoPitchScale, AutoPitchTrackStatus, TrackAutoPitchParams } from '../types/studio.ts'

export const MAX_AUTOPITCH_DURATION_SEC = 90 as const
export const AUTOPITCH_CACHE_MAX_BYTES = 48 * 1024 * 1024
export const AUTOPITCH_CLARITY_THRESHOLD = 0.75 as const
export const AUTOPITCH_MAX_SHIFT_SEMITONES = 6 as const
export const AUTOPITCH_F0_MIN_HZ = 75 as const
export const AUTOPITCH_F0_MAX_HZ = 1100 as const
export const AUTOPITCH_HOP_SEC = 0.01 as const
export const AUTOPITCH_CROSSFADE_SEC = 0.005 as const
export const AUTOPITCH_TARGET_ANALYSIS_SR = 12000 as const
const SILENCE_RMS_THRESHOLD = 0.004

export const AUTOPITCH_NOTE_NAMES: readonly string[] = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
]

export const AUTOPITCH_SCALE_INTERVALS: Readonly<Record<AutoPitchScale, readonly number[]>> = {
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  minor_pentatonic: [0, 3, 5, 7, 10],
}

export interface PitchAnalysis {
  readonly sampleRate: number
  readonly hopSamples: number
  readonly numFrames: number
  readonly f0Hz: Float32Array
  readonly clarity: Float32Array
  readonly pitchMarks: Int32Array
}

export function buildAutoPitchCacheKey(
  assetId: string,
  params: TrackAutoPitchParams,
  sampleRate: number,
): string {
  const shift =
    typeof params.pitchShiftSemitones === 'number' && Number.isFinite(params.pitchShiftSemitones)
      ? Math.round(params.pitchShiftSemitones * 10) / 10
      : 0
  const mix =
    typeof params.mix === 'number' && Number.isFinite(params.mix)
      ? Math.round(Math.min(100, Math.max(0, params.mix)))
      : 100
  const base = `${assetId}|${params.key}|${params.scale}|${params.amount}|${sampleRate}`
  if (shift === 0 && mix === 100) {
    return base
  }
  return `${base}|s${shift}|m${mix}`
}

export function isWithinAutoPitchDurationLimit(
  durationSec: number,
  bypassDurationLimit = false,
): boolean {
  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    return false
  }
  if (bypassDurationLimit) {
    return true
  }
  return durationSec <= MAX_AUTOPITCH_DURATION_SEC
}

export function computeAnalysisDecimation(sampleRate: number): number {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0) {
    return 1
  }
  return Math.max(1, Math.round(sampleRate / AUTOPITCH_TARGET_ANALYSIS_SR))
}

export function hzToMidi(hz: number): number {
  return 69 + 12 * Math.log2(hz / 440)
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

/**
 * Snaps a continuous MIDI note number to the nearest scale degree for the given root key (0..11).
 */
export function snapMidiPitchToScale(
  midiFloat: number,
  key: number,
  scale: AutoPitchScale,
): number {
  if (!Number.isFinite(midiFloat)) {
    return 60
  }
  const normalizedKey = ((Math.round(key) % 12) + 12) % 12
  if (scale === 'chromatic') {
    return Math.round(midiFloat)
  }
  const intervals = AUTOPITCH_SCALE_INTERVALS[scale]
  const baseOctave = Math.floor((midiFloat - normalizedKey) / 12)
  let bestMidi = Math.round(midiFloat)
  let bestDist = Number.POSITIVE_INFINITY

  for (let oct = baseOctave - 1; oct <= baseOctave + 1; oct++) {
    for (const degree of intervals) {
      const candidate = oct * 12 + normalizedKey + degree
      const dist = Math.abs(candidate - midiFloat)
      if (dist < bestDist) {
        bestDist = dist
        bestMidi = candidate
      }
    }
  }
  return bestMidi
}

function downsampleBoxcar(samples: Float32Array, factor: number): Float32Array {
  if (factor <= 1) {
    return samples
  }
  const outLen = Math.floor(samples.length / factor)
  const out = new Float32Array(outLen)
  const inv = 1 / factor
  for (let i = 0; i < outLen; i++) {
    let sum = 0
    const base = i * factor
    for (let k = 0; k < factor; k++) {
      sum += samples[base + k]
    }
    out[i] = sum * inv
  }
  return out
}

function extractPitchMarks(
  samples: Float32Array,
  sampleRate: number,
  hopSamples: number,
  f0Hz: Float32Array,
  clarity: Float32Array,
): Int32Array {
  const n = samples.length
  const marks: number[] = []
  let pos = 0

  while (pos < n) {
    const frameIdx = Math.min(f0Hz.length - 1, Math.floor(pos / hopSamples))
    const f0 = f0Hz[frameIdx]
    const clr = clarity[frameIdx]

    if (clr < AUTOPITCH_CLARITY_THRESHOLD || f0 <= 0) {
      pos = (frameIdx + 1) * hopSamples
      continue
    }

    const period = sampleRate / f0
    if (marks.length === 0 || pos - marks[marks.length - 1] > period * 1.8) {
      // Find initial positive peak within one period window
      const searchEnd = Math.min(n - 1, Math.floor(pos + period))
      let peakIdx = pos
      let peakVal = -Infinity
      for (let i = pos; i <= searchEnd; i++) {
        if (samples[i] > peakVal) {
          peakVal = samples[i]
          peakIdx = i
        }
      }
      marks.push(peakIdx)
      pos = peakIdx + Math.max(1, Math.round(period))
      continue
    }

    // Search ±0.2 * T0 around predicted pitch-mark position
    const radius = Math.max(2, Math.round(period * 0.2))
    const searchStart = Math.max(marks[marks.length - 1] + Math.max(1, Math.round(period * 0.5)), pos - radius)
    const searchEnd = Math.min(n - 1, pos + radius)
    if (searchStart > searchEnd) {
      pos += Math.max(1, Math.round(period))
      continue
    }

    let peakIdx = Math.min(n - 1, Math.max(0, pos))
    let peakVal = -Infinity
    for (let i = searchStart; i <= searchEnd; i++) {
      if (samples[i] > peakVal) {
        peakVal = samples[i]
        peakIdx = i
      }
    }
    marks.push(peakIdx)
    pos = peakIdx + Math.max(1, Math.round(period))
  }

  return Int32Array.from(marks)
}

/**
 * Stage A: Boxcar decimation (~12kHz) + YIN CMNDF monophonic pitch tracking + time-domain pitch marks.
 */
export function analyzeMonophonicPitch(
  samples: Float32Array,
  sampleRate: number,
): PitchAnalysis {
  const safeSr = Number.isFinite(sampleRate) && sampleRate > 0 ? sampleRate : 44100
  const hopSamples = Math.max(1, Math.round(safeSr * AUTOPITCH_HOP_SEC))
  const numFrames = Math.max(1, Math.ceil(samples.length / hopSamples))
  const f0Hz = new Float32Array(numFrames)
  const clarity = new Float32Array(numFrames)

  if (samples.length < 32) {
    return {
      sampleRate: safeSr,
      hopSamples,
      numFrames,
      f0Hz,
      clarity,
      pitchMarks: new Int32Array(0),
    }
  }

  const decim = computeAnalysisDecimation(safeSr)
  const ds = downsampleBoxcar(samples, decim)
  const dsSr = safeSr / decim
  const dsHop = Math.max(1, Math.round(dsSr * AUTOPITCH_HOP_SEC))

  const minLag = Math.max(2, Math.floor(dsSr / AUTOPITCH_F0_MAX_HZ))
  const maxLag = Math.min(Math.floor(ds.length / 2) - 1, Math.ceil(dsSr / AUTOPITCH_F0_MIN_HZ))
  if (maxLag <= minLag) {
    return {
      sampleRate: safeSr,
      hopSamples,
      numFrames,
      f0Hz,
      clarity,
      pitchMarks: new Int32Array(0),
    }
  }

  const windowSize = Math.min(Math.max(180, maxLag + 24), ds.length - maxLag)
  if (windowSize <= 16) {
    return {
      sampleRate: safeSr,
      hopSamples,
      numFrames,
      f0Hz,
      clarity,
      pitchMarks: new Int32Array(0),
    }
  }

  const yinDiff = new Float32Array(maxLag + 1)
  const cmndf = new Float32Array(maxLag + 1)

  for (let frame = 0; frame < numFrames; frame++) {
    const start = frame * dsHop
    if (start + windowSize + maxLag >= ds.length) {
      break
    }

    // Fast silence rejection
    let energy = 0
    for (let i = 0; i < windowSize; i++) {
      const s = ds[start + i]
      energy += s * s
    }
    if (energy / windowSize < SILENCE_RMS_THRESHOLD * SILENCE_RMS_THRESHOLD) {
      continue
    }

    // Difference function d(tau)
    yinDiff[0] = 0
    cmndf[0] = 1
    let runningSum = 0
    for (let tau = 1; tau <= maxLag; tau++) {
      let diffSum = 0
      for (let i = 0; i < windowSize; i++) {
        const delta = ds[start + i] - ds[start + i + tau]
        diffSum += delta * delta
      }
      yinDiff[tau] = diffSum
      runningSum += diffSum
      cmndf[tau] = runningSum > 0 ? (diffSum * tau) / runningSum : 1
    }

    // First local dip below YIN threshold (0.25), else global minimum in [minLag, maxLag]
    let bestTau = minLag
    let bestVal = cmndf[minLag]
    const dipThreshold = 1 - AUTOPITCH_CLARITY_THRESHOLD

    let foundDip = false
    for (let tau = minLag; tau < maxLag; tau++) {
      const v = cmndf[tau]
      if (v < dipThreshold) {
        let localTau = tau
        while (localTau + 1 <= maxLag && cmndf[localTau + 1] < cmndf[localTau]) {
          localTau += 1
        }
        bestTau = localTau
        bestVal = cmndf[localTau]
        foundDip = true
        break
      }
      if (v < bestVal) {
        bestVal = v
        bestTau = tau
      }
    }

    if (!foundDip) {
      // Check final tau boundary
      if (cmndf[maxLag] < bestVal) {
        bestVal = cmndf[maxLag]
        bestTau = maxLag
      }
    }

    const frameClarity = Math.max(0, Math.min(1, 1 - bestVal))
    clarity[frame] = frameClarity

    if (frameClarity >= 0.45 && bestTau >= minLag && bestTau <= maxLag) {
      // Parabolic interpolation around bestTau
      let refinedTau = bestTau
      if (bestTau > minLag && bestTau < maxLag) {
        const s0 = cmndf[bestTau - 1]
        const s1 = cmndf[bestTau]
        const s2 = cmndf[bestTau + 1]
        const denom = 2 * (s0 - 2 * s1 + s2)
        if (Math.abs(denom) > 1e-12) {
          const shift = (s0 - s2) / denom
          if (Math.abs(shift) < 1) {
            refinedTau = bestTau + shift
          }
        }
      }
      const hz = dsSr / refinedTau
      if (hz >= AUTOPITCH_F0_MIN_HZ && hz <= AUTOPITCH_F0_MAX_HZ) {
        f0Hz[frame] = hz
      }
    }
  }

  const pitchMarks = extractPitchMarks(samples, safeSr, hopSamples, f0Hz, clarity)
  return {
    sampleRate: safeSr,
    hopSamples,
    numFrames,
    f0Hz,
    clarity,
    pitchMarks,
  }
}

function findNearestMarkIndex(marks: Int32Array, pos: number): number {
  let lo = 0
  let hi = marks.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (marks[mid] < pos) {
      lo = mid + 1
    } else {
      hi = mid
    }
  }
  if (lo > 0 && Math.abs(marks[lo - 1] - pos) < Math.abs(marks[lo] - pos)) {
    return lo - 1
  }
  return lo
}

/**
 * Stage B: Clarity-gated monophonic TD-PSOLA synthesis with 5ms voiced/unvoiced crossfade.
 * Uses a cosine recurrence for Hann weights and normalizes in-place to minimize memory churn.
 */
export function synthesizeAutoPitch(
  samples: Float32Array,
  analysis: PitchAnalysis,
  params: TrackAutoPitchParams,
): Float32Array<ArrayBuffer> {
  const n = samples.length
  const out = new Float32Array(new ArrayBuffer(n * 4))
  if (n === 0) {
    return out
  }

  const amount = Math.max(0, Math.min(100, params.amount))
  const manualShift =
    typeof params.pitchShiftSemitones === 'number' && Number.isFinite(params.pitchShiftSemitones)
      ? Math.max(-48, Math.min(48, params.pitchShiftSemitones))
      : 0
  const userMix =
    typeof params.mix === 'number' && Number.isFinite(params.mix)
      ? Math.max(0, Math.min(100, params.mix)) / 100
      : 1
  if ((amount <= 0 && manualShift === 0) || userMix <= 0 || analysis.pitchMarks.length < 2) {
    out.set(samples)
    return out
  }

  const strength = amount / 100
  const isHardTune = amount >= 90
  const emaAlpha = 0.2 + strength * 0.7
  const hopSamples = analysis.hopSamples
  const numFrames = analysis.numFrames
  const ratios = new Float32Array(numFrames)
  ratios.fill(1)

  let smoothedShift = 0
  let hasVoicedPrev = false

  for (let i = 0; i < numFrames; i++) {
    const f0 = analysis.f0Hz[i]
    const clr = analysis.clarity[i]
    if (clr < AUTOPITCH_CLARITY_THRESHOLD || f0 <= 0) {
      hasVoicedPrev = false
      smoothedShift = 0
      ratios[i] = 1
      continue
    }

    if (amount > 0) {
      const midi = hzToMidi(f0)
      const snappedMidi = snapMidiPitchToScale(midi, params.key, params.scale)
      const rawShift = snappedMidi - midi
      const clampedShift = Math.max(
        -AUTOPITCH_MAX_SHIFT_SEMITONES,
        Math.min(AUTOPITCH_MAX_SHIFT_SEMITONES, rawShift),
      )

      if (isHardTune) {
        smoothedShift = clampedShift
      } else if (!hasVoicedPrev) {
        smoothedShift = clampedShift * strength
      } else {
        smoothedShift = smoothedShift + (clampedShift * strength - smoothedShift) * emaAlpha
      }
    } else {
      smoothedShift = 0
    }
    hasVoicedPrev = true
    const totalShift = Math.max(-48, Math.min(48, smoothedShift + manualShift))
    ratios[i] = Math.pow(2, totalShift / 12)
  }

  // TD-PSOLA overlap-add
  const wet = new Float32Array(new ArrayBuffer(n * 4))
  const weightSum = new Float32Array(new ArrayBuffer(n * 4))
  const marks = analysis.pitchMarks
  const sr = analysis.sampleRate

  // Precompute frame voiced state (extended by ±1 frame for clean boundary crossfade)
  const frameVoiced = new Uint8Array(numFrames)
  for (let i = 0; i < numFrames; i++) {
    if (analysis.clarity[i] >= AUTOPITCH_CLARITY_THRESHOLD && analysis.f0Hz[i] > 0) {
      frameVoiced[i] = 1
    }
  }

  let synPos = marks[0]
  while (synPos < n) {
    const frameIdx = Math.min(numFrames - 1, Math.floor(synPos / hopSamples))
    const active =
      frameVoiced[frameIdx] === 1 ||
      (frameIdx > 0 && frameVoiced[frameIdx - 1] === 1) ||
      (frameIdx + 1 < numFrames && frameVoiced[frameIdx + 1] === 1)

    if (!active) {
      synPos = (frameIdx + 1) * hopSamples
      continue
    }

    const f0 =
      analysis.f0Hz[frameIdx] > 0
        ? analysis.f0Hz[frameIdx]
        : frameIdx > 0 && analysis.f0Hz[frameIdx - 1] > 0
          ? analysis.f0Hz[frameIdx - 1]
          : frameIdx + 1 < numFrames
            ? analysis.f0Hz[frameIdx + 1]
            : 0

    if (f0 <= 0) {
      synPos = (frameIdx + 1) * hopSamples
      continue
    }

    const ratio = ratios[frameIdx]
    const analysisPeriod = sr / f0
    const synPeriod = Math.max(4, analysisPeriod / ratio)
    const halfWin = Math.max(8, Math.round(analysisPeriod))
    const winLen = halfWin * 2

    const markIdx = findNearestMarkIndex(marks, synPos)
    const anaCenter = marks[markIdx]

    const startOffset = Math.max(-halfWin, -Math.round(synPos), -anaCenter)
    const endOffset = Math.min(halfWin - 1, n - 1 - Math.round(synPos), n - 1 - anaCenter)

    if (endOffset > startOffset) {
      const synCenter = Math.round(synPos)
      const angleStep = (2 * Math.PI) / winLen
      const cosStep = Math.cos(angleStep)
      const sinStep = Math.sin(angleStep)
      const initAngle = angleStep * (startOffset + halfWin)
      let c = Math.cos(initAngle)
      let s = Math.sin(initAngle)

      for (let off = startOffset; off <= endOffset; off++) {
        // Hann window: 0.5 * (1 - cos(2*pi*k/N))
        const w = 0.5 * (1 - c)
        const dst = synCenter + off
        wet[dst] += samples[anaCenter + off] * w
        weightSum[dst] += w
        const nextC = c * cosStep - s * sinStep
        s = s * cosStep + c * sinStep
        c = nextC
      }
    }

    synPos += synPeriod
  }

  // Normalize COLA weights in-place
  for (let i = 0; i < n; i++) {
    const ws = weightSum[i]
    wet[i] = ws > 1e-4 ? wet[i] / ws : samples[i]
  }

  // 5ms crossfade blend between dry and wet based on clarity gate
  const fadeSamples = Math.max(1, Math.round(sr * AUTOPITCH_CROSSFADE_SEC))
  const fadeStep = 1 / fadeSamples
  let wetMix = 0

  for (let i = 0; i < n; i++) {
    const frameIdx = Math.min(numFrames - 1, Math.floor(i / hopSamples))
    const targetMix = frameVoiced[frameIdx] === 1 && weightSum[i] > 1e-4 ? 1 : 0
    if (wetMix < targetMix) {
      wetMix = Math.min(targetMix, wetMix + fadeStep)
    } else if (wetMix > targetMix) {
      wetMix = Math.max(targetMix, wetMix - fadeStep)
    }
    const effWet = wetMix * userMix
    out[i] = samples[i] * (1 - effWet) + wet[i] * effWet
  }

  return out
}

export interface AutoPitchLruCache<T> {
  get(key: string): T | undefined
  has(key: string): boolean
  set(key: string, value: T, byteLength: number, protectedKeys?: ReadonlySet<string>): number
  delete(key: string): void
  clear(): void
  getTotalBytes(): number
  getSize(): number
  getKeys(): string[]
}

interface LruEntry<T> {
  readonly value: T
  readonly byteLength: number
}

/**
 * Memory-bounded LRU cache that protects active playback keys and the most recently inserted key from eviction.
 */
export function createAutoPitchLruCache<T>(
  maxBytes: number = AUTOPITCH_CACHE_MAX_BYTES,
): AutoPitchLruCache<T> {
  const map = new Map<string, LruEntry<T>>()
  let totalBytes = 0

  function evict(protectedKeys: ReadonlySet<string> | undefined, newestKey: string): number {
    let evicted = 0
    if (totalBytes <= maxBytes) {
      return 0
    }
    for (const [key, entry] of map.entries()) {
      if (totalBytes <= maxBytes) {
        break
      }
      if (key === newestKey || protectedKeys?.has(key)) {
        continue
      }
      map.delete(key)
      totalBytes = Math.max(0, totalBytes - entry.byteLength)
      evicted += 1
    }
    return evicted
  }

  return {
    get(key: string): T | undefined {
      const entry = map.get(key)
      if (!entry) {
        return undefined
      }
      map.delete(key)
      map.set(key, entry)
      return entry.value
    },
    has(key: string): boolean {
      return map.has(key)
    },
    set(key: string, value: T, byteLength: number, protectedKeys?: ReadonlySet<string>): number {
      const safeBytes = Math.max(0, byteLength)
      const prev = map.get(key)
      if (prev) {
        totalBytes = Math.max(0, totalBytes - prev.byteLength)
        map.delete(key)
      }
      map.set(key, { value, byteLength: safeBytes })
      totalBytes += safeBytes
      return evict(protectedKeys, key)
    },
    delete(key: string): void {
      const prev = map.get(key)
      if (prev) {
        totalBytes = Math.max(0, totalBytes - prev.byteLength)
        map.delete(key)
      }
    },
    clear(): void {
      map.clear()
      totalBytes = 0
    },
    getTotalBytes(): number {
      return totalBytes
    },
    getSize(): number {
      return map.size
    },
    getKeys(): string[] {
      return Array.from(map.keys())
    },
  }
}

export interface AutoPitchJobRequest {
  readonly trackId: string
  readonly assetId: string
  readonly durationSec: number
  readonly sampleRate: number
  readonly params: TrackAutoPitchParams
  readonly getSamplesCopy: () => Float32Array
  readonly onComplete: (
    cacheKey: string,
    output: Float32Array<ArrayBuffer> | null,
    status: AutoPitchTrackStatus,
  ) => void
}

export interface AutoPitchWorkerResponse {
  readonly jobId: number
  readonly assetId: string
  readonly ok: boolean
  readonly needSamples?: boolean
  readonly samples?: Float32Array<ArrayBuffer>
  readonly error?: string
}

export interface AutoPitchWorkerPort {
  sendJob(payload: {
    readonly jobId: number
    readonly assetId: string
    readonly sampleRate: number
    readonly params: TrackAutoPitchParams
    readonly samples?: Float32Array
  }): void
  clear(): void
  dispose(): void
}

export interface AutoPitchQueueController {
  enqueue(request: AutoPitchJobRequest): string | null
  handleWorkerMessage(msg: AutoPitchWorkerResponse): void
  cancelTrack(trackId: string): void
  getCached(cacheKey: string): Float32Array<ArrayBuffer> | undefined
  getStatus(trackId: string): AutoPitchTrackStatus
  getStatuses(): ReadonlyMap<string, AutoPitchTrackStatus>
  subscribeStatus(listener: (statuses: ReadonlyMap<string, AutoPitchTrackStatus>) => void): () => void
  releaseAll(): void
  dispose(): void
}

/**
 * Pure serial latest-wins queue controller with per-(trackId, assetId) generation cancellation
 * and 48 MB active-protected LRU cache.
 */
export function createAutoPitchQueueController(options: {
  readonly getWorker: () => AutoPitchWorkerPort | null
  readonly getProtectedKeys?: () => ReadonlySet<string>
  readonly maxCacheBytes?: number
  readonly onLog?: (event: string, data?: Record<string, unknown>) => void
}): AutoPitchQueueController {
  const cache = createAutoPitchLruCache<Float32Array<ArrayBuffer>>(
    options.maxCacheBytes ?? AUTOPITCH_CACHE_MAX_BYTES,
  )
  const knownAssets = new Set<string>()
  const pairGen = new Map<string, number>()
  const statuses = new Map<string, AutoPitchTrackStatus>()
  const listeners = new Set<(statuses: ReadonlyMap<string, AutoPitchTrackStatus>) => void>()
  const pendingByPair = new Map<string, ActiveJob>()
  let activeJob: ActiveJob | null = null
  let nextJobId = 1

  interface ActiveJob {
    readonly jobId: number
    readonly pairKey: string
    readonly cacheKey: string
    readonly gen: number
    readonly request: AutoPitchJobRequest
    retriedWithSamples: boolean
  }

  function emitStatuses(): void {
    const snap = new Map(statuses)
    for (const listener of listeners) {
      listener(snap)
    }
  }

  function setStatus(trackId: string, status: AutoPitchTrackStatus): void {
    if (statuses.get(trackId) === status) {
      return
    }
    if (status === 'idle') {
      statuses.delete(trackId)
    } else {
      statuses.set(trackId, status)
    }
    emitStatuses()
  }

  function pump(): void {
    if (activeJob || pendingByPair.size === 0) {
      return
    }
    const nextEntry = pendingByPair.entries().next().value
    if (!nextEntry) {
      return
    }
    const [pairKey, job] = nextEntry
    pendingByPair.delete(pairKey)

    const worker = options.getWorker()
    if (!worker) {
      setStatus(job.request.trackId, 'error')
      job.request.onComplete(job.cacheKey, null, 'error')
      return
    }

    activeJob = job
    setStatus(job.request.trackId, 'processing')

    const needsSamples = !knownAssets.has(job.request.assetId) || job.retriedWithSamples
    let samples: Float32Array | undefined
    if (needsSamples) {
      samples = job.request.getSamplesCopy()
      knownAssets.add(job.request.assetId)
    }

    worker.sendJob({
      jobId: job.jobId,
      assetId: job.request.assetId,
      sampleRate: job.request.sampleRate,
      params: job.request.params,
      ...(samples ? { samples } : {}),
    })
  }

  return {
    enqueue(request: AutoPitchJobRequest): string | null {
      if (!isWithinAutoPitchDurationLimit(request.durationSec, request.params.bypassDurationLimit === true)) {
        setStatus(request.trackId, 'unsupported-length')
        options.onLog?.('unsupported-length', {
          trackId: request.trackId,
          assetId: request.assetId,
          durationSec: request.durationSec,
        })
        request.onComplete('', null, 'unsupported-length')
        return null
      }

      const cacheKey = buildAutoPitchCacheKey(
        request.assetId,
        request.params,
        request.sampleRate,
      )
      const cached = cache.get(cacheKey)
      if (cached) {
        setStatus(request.trackId, 'ready')
        request.onComplete(cacheKey, cached, 'ready')
        return cacheKey
      }

      const pairKey = `${request.trackId}|${request.assetId}`
      const gen = (pairGen.get(pairKey) ?? 0) + 1
      pairGen.set(pairKey, gen)

      const job: ActiveJob = {
        jobId: nextJobId++,
        pairKey,
        cacheKey,
        gen,
        request,
        retriedWithSamples: false,
      }
      // Latest-wins overwrite for the same (trackId, assetId) pair
      pendingByPair.delete(pairKey)
      pendingByPair.set(pairKey, job)
      setStatus(request.trackId, 'processing')
      pump()
      return cacheKey
    },

    handleWorkerMessage(msg: AutoPitchWorkerResponse): void {
      if (!activeJob || activeJob.jobId !== msg.jobId) {
        return
      }
      const current = activeJob
      activeJob = null

      if (msg.needSamples && !current.retriedWithSamples) {
        knownAssets.delete(current.request.assetId)
        current.retriedWithSamples = true
        pendingByPair.set(current.pairKey, current)
        pump()
        return
      }

      const latestGen = pairGen.get(current.pairKey)
      if (latestGen !== current.gen) {
        options.onLog?.('discard-stale', {
          pairKey: current.pairKey,
          jobId: current.jobId,
        })
        pump()
        return
      }

      if (!msg.ok || !msg.samples) {
        setStatus(current.request.trackId, 'error')
        options.onLog?.('worker-error', {
          assetId: current.request.assetId,
          error: msg.error,
        })
        current.request.onComplete(current.cacheKey, null, 'error')
        pump()
        return
      }

      const evicted = cache.set(
        current.cacheKey,
        msg.samples,
        msg.samples.byteLength,
        options.getProtectedKeys?.(),
      )
      if (evicted > 0) {
        options.onLog?.('lru-evict', { evicted, totalBytes: cache.getTotalBytes() })
      }
      setStatus(current.request.trackId, 'ready')
      current.request.onComplete(current.cacheKey, msg.samples, 'ready')
      pump()
    },

    cancelTrack(trackId: string): void {
      const prefix = `${trackId}|`
      for (const pairKey of Array.from(pendingByPair.keys())) {
        if (pairKey.startsWith(prefix)) {
          pendingByPair.delete(pairKey)
          pairGen.set(pairKey, (pairGen.get(pairKey) ?? 0) + 1)
        }
      }
      if (activeJob && activeJob.request.trackId === trackId) {
        pairGen.set(activeJob.pairKey, (pairGen.get(activeJob.pairKey) ?? 0) + 1)
      }
      setStatus(trackId, 'idle')
    },

    getCached(cacheKey: string): Float32Array<ArrayBuffer> | undefined {
      return cache.get(cacheKey)
    },

    getStatus(trackId: string): AutoPitchTrackStatus {
      return statuses.get(trackId) ?? 'idle'
    },

    getStatuses(): ReadonlyMap<string, AutoPitchTrackStatus> {
      return new Map(statuses)
    },

    subscribeStatus(listener: (statuses: ReadonlyMap<string, AutoPitchTrackStatus>) => void): () => void {
      listeners.add(listener)
      listener(new Map(statuses))
      return () => {
        listeners.delete(listener)
      }
    },

    releaseAll(): void {
      pendingByPair.clear()
      activeJob = null
      pairGen.clear()
      knownAssets.clear()
      cache.clear()
      statuses.clear()
      emitStatuses()
      options.getWorker()?.clear()
    },

    dispose(): void {
      pendingByPair.clear()
      activeJob = null
      pairGen.clear()
      knownAssets.clear()
      cache.clear()
      statuses.clear()
      listeners.clear()
    },
  }
}
