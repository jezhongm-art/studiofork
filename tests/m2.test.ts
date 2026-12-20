import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  analyzeMonophonicPitch,
  AUTOPITCH_CLARITY_THRESHOLD,
  AUTOPITCH_MAX_SHIFT_SEMITONES,
  buildAutoPitchCacheKey,
  computeAnalysisDecimation,
  createAutoPitchLruCache,
  createAutoPitchQueueController,
  hzToMidi,
  isWithinAutoPitchDurationLimit,
  MAX_AUTOPITCH_DURATION_SEC,
  midiToHz,
  snapMidiPitchToScale,
  synthesizeAutoPitch,
  type AutoPitchWorkerPort,
} from '../src/domain/autoPitchDsp.ts'
import {
  computeAmpCabinetCutoffHz,
  computeAmpMakeupGain,
  computeAmpPreGain,
  computeCompressorMakeupDb,
  computeCompressorMakeupGain,
  computeFxTopologyKey,
  createGuitarAmpCurve,
  DEFAULT_AMP_PARAMS,
  DEFAULT_AUTOPITCH_PARAMS,
  DEFAULT_COMP_PARAMS,
  DEFAULT_EQ_PARAMS,
  isTrackFxNeutral,
  mergeTrackFxPatch,
  sanitizeTrackFxSummary,
} from '../src/domain/fx.ts'
import type { AutoPitchScale, TrackFxSummary } from '../src/types/studio.ts'

function generateSine(freqHz: number, sampleRate: number, durationSec: number, amp = 0.6): Float32Array {
  const len = Math.round(sampleRate * durationSec)
  const out = new Float32Array(len)
  const w = (2 * Math.PI * freqHz) / sampleRate
  for (let i = 0; i < len; i++) {
    out[i] = amp * Math.sin(w * i)
  }
  return out
}

function generateChord(freqsHz: readonly number[], sampleRate: number, durationSec: number): Float32Array {
  const len = Math.round(sampleRate * durationSec)
  const out = new Float32Array(len)
  const scale = 0.6 / freqsHz.length
  for (const f of freqsHz) {
    const w = (2 * Math.PI * f) / sampleRate
    for (let i = 0; i < len; i++) {
      out[i] += scale * Math.sin(w * i)
    }
  }
  return out
}

function generateNoise(sampleRate: number, durationSec: number, seed = 42): Float32Array {
  const len = Math.round(sampleRate * durationSec)
  const out = new Float32Array(len)
  let x = seed | 0
  for (let i = 0; i < len; i++) {
    x = (Math.imul(x, 1664525) + 1013904223) | 0
    out[i] = ((x >>> 0) / 0xffffffff - 0.5) * 0.8
  }
  return out
}

function medianPositive(values: Float32Array, minClarity?: Float32Array): number {
  const filtered: number[] = []
  for (let i = 0; i < values.length; i++) {
    if (values[i] > 0 && (!minClarity || minClarity[i] >= AUTOPITCH_CLARITY_THRESHOLD)) {
      filtered.push(values[i])
    }
  }
  if (filtered.length === 0) return 0
  filtered.sort((a, b) => a - b)
  return filtered[Math.floor(filtered.length / 2)]
}

describe('fx domain (M2 Phase 1)', () => {
  it('treats disabled master, all-off modules, and flat 0dB EQ as neutral', () => {
    const off: TrackFxSummary = { fxEnabled: false, autoPitchEnabled: false }
    assert.equal(isTrackFxNeutral(off), true)
    assert.equal(computeFxTopologyKey(off), '0:0:0')

    const seedOnNoDetail: TrackFxSummary = { fxEnabled: true, autoPitchEnabled: false }
    assert.equal(isTrackFxNeutral(seedOnNoDetail), true)
    assert.equal(computeFxTopologyKey(seedOnNoDetail), '0:0:0')

    const flatEq: TrackFxSummary = {
      fxEnabled: true,
      autoPitchEnabled: false,
      eq: { enabled: true, lowDb: 0, midDb: 0, highDb: 0 },
    }
    assert.equal(isTrackFxNeutral(flatEq), true)
    assert.equal(computeFxTopologyKey(flatEq), '0:0:0')

    const activeAll: TrackFxSummary = {
      fxEnabled: true,
      autoPitchEnabled: false,
      eq: { enabled: true, lowDb: 3, midDb: 0, highDb: 0 },
      compressor: { enabled: true, thresholdDb: -20, ratio: 4 },
      amp: { enabled: true, drive: 40, tone: 70 },
    }
    assert.equal(isTrackFxNeutral(activeAll), false)
    assert.equal(computeFxTopologyKey(activeAll), '1:1:1')

    const masterOffWithModules: TrackFxSummary = { ...activeAll, fxEnabled: false }
    assert.equal(isTrackFxNeutral(masterOffWithModules), true)
    assert.equal(computeFxTopologyKey(masterOffWithModules), '0:0:0')
  })

  it('creates cached asymmetric finite 2048-point guitar amp curves with soft-to-hard saturation', () => {
    const c0 = createGuitarAmpCurve(0)
    const c50a = createGuitarAmpCurve(50)
    const c50b = createGuitarAmpCurve(50)
    const c100 = createGuitarAmpCurve(100)

    assert.equal(c0.length, 2048)
    assert.equal(c50a, c50b) // cached reference identity
    assert.notEqual(c0, c100)

    for (let i = 0; i < 2048; i++) {
      assert.equal(Number.isFinite(c50a[i]), true)
      assert.ok(c50a[i] >= -1 && c50a[i] <= 1)
      assert.equal(Number.isFinite(c100[i]), true)
      assert.ok(c100[i] >= -1 && c100[i] <= 1)
    }
    // Zero-crossing near center to prevent DC click
    assert.ok(Math.abs(c50a[1024]) < 0.02)
    // Asymmetric saturation: positive side saturates harder than negative side at high drive
    assert.ok(Math.abs(c100[1300]) >= Math.abs(c100[747]))
    // Higher drive produces steeper mid-range gain and reaches hard ceiling smoothly
    assert.ok(Math.abs(c100[1200]) > Math.abs(c0[1200]))
  })

  it('computes monotonic and clamped compressor/amp gains, exponential pre-gain, and log cabinet cutoff', () => {
    assert.equal(computeCompressorMakeupDb(0, 4), 0)
    assert.ok(computeCompressorMakeupDb(-24, 4) > computeCompressorMakeupDb(-12, 4))
    assert.equal(computeCompressorMakeupDb(-999, 999), 16)
    assert.ok(computeCompressorMakeupGain(-24, 4) > 1)

    assert.equal(computeAmpPreGain(0), 1)
    assert.ok(Math.abs(computeAmpPreGain(50) - 5) < 1e-6)
    assert.ok(Math.abs(computeAmpPreGain(100) - 25) < 1e-6)
    assert.equal(computeAmpPreGain(Number.NaN), 1)

    assert.equal(computeAmpCabinetCutoffHz(0), 500)
    assert.ok(Math.abs(computeAmpCabinetCutoffHz(50) - 500 * Math.sqrt(20)) < 1e-6)
    assert.equal(computeAmpCabinetCutoffHz(100), 10000)
    assert.equal(computeAmpCabinetCutoffHz(200), 10000)

    assert.equal(computeAmpMakeupGain(0), 1)
    assert.ok(computeAmpMakeupGain(100) < computeAmpMakeupGain(50))
    assert.ok(computeAmpMakeupGain(50) < computeAmpMakeupGain(0))
  })

  it('sanitizes invalid FX fields per item with expanded ranges and merges patches cleanly', () => {
    const sanitized = sanitizeTrackFxSummary({
      fxEnabled: true,
      autoPitchEnabled: 'yes',
      eq: { enabled: true, lowDb: 99, midDb: Number.NaN, highDb: -50 },
      compressor: { enabled: true, thresholdDb: -100, ratio: 99 },
      amp: { enabled: 'bad', drive: 150, tone: -10 },
      autoPitch: { key: 14, scale: 'invalid_scale', amount: 120 },
    })

    assert.equal(sanitized.fxEnabled, true)
    assert.equal(sanitized.autoPitchEnabled, false)
    assert.deepEqual(sanitized.eq, { enabled: true, lowDb: 24, midDb: DEFAULT_EQ_PARAMS.midDb, highDb: -24 })
    assert.deepEqual(sanitized.compressor, { enabled: true, thresholdDb: -60, ratio: 20 })
    assert.deepEqual(sanitized.amp, { enabled: false, drive: 100, tone: 0 })
    assert.deepEqual(sanitized.autoPitch, { key: 2, scale: DEFAULT_AUTOPITCH_PARAMS.scale, amount: 100 })

    // Backward compat: existing M1/Phase1 values inside old [-12,+12] / [-48,0] / [1,12] remain unchanged
    const legacy = sanitizeTrackFxSummary({
      fxEnabled: true,
      autoPitchEnabled: false,
      eq: { enabled: true, lowDb: 6, midDb: -3, highDb: 12 },
      compressor: { enabled: true, thresholdDb: -18, ratio: 4 },
    })
    assert.deepEqual(legacy.eq, { enabled: true, lowDb: 6, midDb: -3, highDb: 12 })
    assert.deepEqual(legacy.compressor, { enabled: true, thresholdDb: -18, ratio: 4 })

    const fallback = sanitizeTrackFxSummary(null)
    assert.deepEqual(fallback, { fxEnabled: false, autoPitchEnabled: false })

    const merged = mergeTrackFxPatch(
      { fxEnabled: true, autoPitchEnabled: false },
      { eq: { enabled: true, lowDb: 18 }, autoPitch: { scale: 'minor', key: 9 } },
    )
    assert.deepEqual(merged.eq, { enabled: true, lowDb: 18, midDb: 0, highDb: 0 })
    assert.deepEqual(merged.autoPitch, { key: 9, scale: 'minor', amount: DEFAULT_AUTOPITCH_PARAMS.amount })
    assert.equal(merged.compressor, undefined)
    assert.equal(DEFAULT_COMP_PARAMS.ratio, 4)
    assert.equal(DEFAULT_AMP_PARAMS.drive, 30)
  })
})

describe('autoPitchDsp domain (M2 Phase 1)', () => {
  it('computes analysis decimation factors targeting ~12kHz', () => {
    assert.equal(computeAnalysisDecimation(48000), 4)
    assert.equal(computeAnalysisDecimation(44100), 4)
    assert.equal(computeAnalysisDecimation(16000), 1)
    assert.equal(computeAnalysisDecimation(8000), 1)
  })

  it('snaps pitches accurately across all 4 scales and 12 root keys', () => {
    const scales: readonly AutoPitchScale[] = ['chromatic', 'major', 'minor', 'minor_pentatonic']
    for (const scale of scales) {
      for (let key = 0; key < 12; key++) {
        // Root note itself must stay exact
        assert.equal(snapMidiPitchToScale(60 + key, key, scale), 60 + key)
        // Slight detune snaps back to root
        assert.equal(snapMidiPitchToScale(60 + key + 0.3, key, scale), 60 + key)
      }
    }
    // C Major: 60.8 -> 60 (C), 61.2 -> 62 (D)
    assert.equal(snapMidiPitchToScale(60.8, 0, 'major'), 60)
    assert.equal(snapMidiPitchToScale(61.2, 0, 'major'), 62)
    // C Minor Pentatonic intervals: C(0), Eb(3), F(5), G(7), Bb(10)
    assert.equal(snapMidiPitchToScale(64, 0, 'minor_pentatonic'), 63) // E -> Eb
    assert.equal(snapMidiPitchToScale(69, 0, 'minor_pentatonic'), 70) // A -> Bb (dist 1 vs G dist 2)
  })

  it('checks duration limit and cache key format', () => {
    assert.equal(MAX_AUTOPITCH_DURATION_SEC, 90)
    assert.equal(isWithinAutoPitchDurationLimit(90), true)
    assert.equal(isWithinAutoPitchDurationLimit(90.01), false)
    assert.equal(isWithinAutoPitchDurationLimit(0), false)
    assert.equal(isWithinAutoPitchDurationLimit(Number.NaN), false)

    const key = buildAutoPitchCacheKey('asset:demo:mg-vocal-02', { key: 0, scale: 'minor', amount: 80 }, 44100)
    assert.equal(key, 'asset:demo:mg-vocal-02|0|minor|80|44100')
  })

  it('tracks monophonic sine F0 accurately and converges pitch with TD-PSOLA', () => {
    const sr = 48000
    // Detuned A4 + 40 cents (~450.28 Hz -> target A4 = 440 Hz)
    const detunedHz = midiToHz(69.4)
    const input = generateSine(detunedHz, sr, 0.8, 0.6)
    const analysis = analyzeMonophonicPitch(input, sr)
    const detectedHz = medianPositive(analysis.f0Hz, analysis.clarity)
    assert.ok(Math.abs(hzToMidi(detectedHz) - 69.4) < 0.08, `detectedHz=${detectedHz}`)

    const corrected = synthesizeAutoPitch(input, analysis, {
      key: 0,
      scale: 'chromatic',
      amount: 100,
    })
    assert.equal(corrected.length, input.length)

    // Re-analyze middle steady-state segment (avoiding edges)
    const midStart = Math.round(sr * 0.2)
    const midEnd = Math.round(sr * 0.65)
    const outAnalysis = analyzeMonophonicPitch(corrected.subarray(midStart, midEnd), sr)
    const outHz = medianPositive(outAnalysis.f0Hz, outAnalysis.clarity)
    const errorCents = Math.abs(hzToMidi(outHz) - 69) * 100
    assert.ok(errorCents < 15, `expected near 440Hz, got ${outHz}Hz (${errorCents.toFixed(1)} cents)`)

    // amount=0 must return bit-exact dry copy
    const dryCopy = synthesizeAutoPitch(input, analysis, { key: 0, scale: 'chromatic', amount: 0 })
    assert.equal(dryCopy[1234], input[1234])
    assert.equal(AUTOPITCH_MAX_SHIFT_SEMITONES, 6)
  })

  it('gates noise and polyphonic chords via clarity threshold to pass dry signal', () => {
    const sr = 44100
    const noise = generateNoise(sr, 0.6, 7)
    const noiseAna = analyzeMonophonicPitch(noise, sr)
    const noiseHighClarity = noiseAna.clarity.filter((c) => c >= AUTOPITCH_CLARITY_THRESHOLD).length
    assert.equal(noiseHighClarity, 0)
    const noiseOut = synthesizeAutoPitch(noise, noiseAna, { key: 0, scale: 'major', amount: 100 })
    let maxNoiseDiff = 0
    for (let i = 0; i < noise.length; i++) {
      maxNoiseDiff = Math.max(maxNoiseDiff, Math.abs(noiseOut[i] - noise[i]))
    }
    assert.equal(maxNoiseDiff, 0)

    // Dense Cmin7 chord (like mg-pad-01)
    const chord = generateChord([midiToHz(48), midiToHz(55), midiToHz(63), midiToHz(70)], sr, 0.8)
    const chordAna = analyzeMonophonicPitch(chord, sr)
    const chordVoicedRatio =
      chordAna.clarity.filter((c) => c >= AUTOPITCH_CLARITY_THRESHOLD).length / chordAna.numFrames
    assert.ok(chordVoicedRatio < 0.25, `chord voiced ratio too high: ${chordVoicedRatio}`)
  })

  it('protects active playback keys and newest insert in 48MB LRU cache', () => {
    const lru = createAutoPitchLruCache<string>(100)
    lru.set('a', 'A', 40)
    lru.set('b', 'B', 40)
    // 'a' is protected while playing; inserting 'c' (40 bytes) must evict 'b' instead of 'a'
    const evicted = lru.set('c', 'C', 40, new Set(['a']))
    assert.equal(evicted, 1)
    assert.equal(lru.has('a'), true)
    assert.equal(lru.has('b'), false)
    assert.equal(lru.has('c'), true)
    assert.equal(lru.getTotalBytes(), 80)

    // Even if a single entry exceeds maxBytes, newest insert itself is never self-evicted
    const tiny = createAutoPitchLruCache<string>(50)
    tiny.set('huge', 'H', 100)
    assert.equal(tiny.has('huge'), true)
  })

  it('serializes queue jobs, enforces latest-wins generation cancel, and skips >90s clips', () => {
    const sent: Array<{ jobId: number; assetId: string; hasSamples: boolean }> = []
    const worker: AutoPitchWorkerPort = {
      sendJob(payload) {
        sent.push({ jobId: payload.jobId, assetId: payload.assetId, hasSamples: Boolean(payload.samples) })
      },
      clear() {},
      dispose() {},
    }

    const controller = createAutoPitchQueueController({ getWorker: () => worker })
    const results: Array<{ key: string; status: string; hasOut: boolean }> = []

    // >90s clip skipped immediately without touching worker
    const skippedKey = controller.enqueue({
      trackId: 't1',
      assetId: 'asset:long',
      durationSec: 91,
      sampleRate: 48000,
      params: { key: 0, scale: 'chromatic', amount: 50 },
      getSamplesCopy: () => new Float32Array(10),
      onComplete: (key, out, status) => results.push({ key, status, hasOut: out !== null }),
    })
    assert.equal(skippedKey, null)
    assert.equal(sent.length, 0)
    assert.equal(controller.getStatus('t1'), 'unsupported-length')
    assert.equal(results[0]?.status, 'unsupported-length')

    // Enqueue job 1 (active), then job 2 & 3 on same pair while job 1 is running (job 2 overwritten by job 3)
    controller.enqueue({
      trackId: 't2',
      assetId: 'asset:a',
      durationSec: 2,
      sampleRate: 48000,
      params: { key: 0, scale: 'chromatic', amount: 20 },
      getSamplesCopy: () => new Float32Array(4),
      onComplete: (key, out, status) => results.push({ key, status, hasOut: out !== null }),
    })
    controller.enqueue({
      trackId: 't2',
      assetId: 'asset:a',
      durationSec: 2,
      sampleRate: 48000,
      params: { key: 0, scale: 'chromatic', amount: 50 },
      getSamplesCopy: () => new Float32Array(4),
      onComplete: (key, out, status) => results.push({ key, status, hasOut: out !== null }),
    })
    controller.enqueue({
      trackId: 't2',
      assetId: 'asset:a',
      durationSec: 2,
      sampleRate: 48000,
      params: { key: 0, scale: 'chromatic', amount: 90 },
      getSamplesCopy: () => new Float32Array(4),
      onComplete: (key, out, status) => results.push({ key, status, hasOut: out !== null }),
    })

    // Only job 1 dispatched initially, with samples attached
    assert.equal(sent.length, 1)
    assert.equal(sent[0]?.hasSamples, true)

    // Complete job 1 -> stale generation, must be discarded and job 3 dispatched WITHOUT re-sending samples
    controller.handleWorkerMessage({
      jobId: sent[0].jobId,
      assetId: 'asset:a',
      ok: true,
      samples: new Float32Array(new ArrayBuffer(16)),
    })
    assert.equal(results.length, 1) // still only the >90s skip result
    assert.equal(sent.length, 2)
    assert.equal(sent[1]?.hasSamples, false) // F0 cache reused

    // Complete job 3 -> delivered
    controller.handleWorkerMessage({
      jobId: sent[1].jobId,
      assetId: 'asset:a',
      ok: true,
      samples: new Float32Array(new ArrayBuffer(16)),
    })
    assert.equal(results.length, 2)
    assert.equal(results[1]?.status, 'ready')
    assert.equal(results[1]?.hasOut, true)
    assert.equal(controller.getStatus('t2'), 'ready')
  })
})
