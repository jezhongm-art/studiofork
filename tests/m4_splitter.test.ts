import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  fftRadix2,
  splitAudioStems,
  STEM_SPLITTER_FFT_SIZE,
  STEM_SPLITTER_MAX_DURATION_SEC,
} from '../src/domain/stemSplitterDsp.ts'

function generateSine(freqHz: number, amplitude: number, sampleRate: number, durationSec: number): Float32Array {
  const len = Math.floor(sampleRate * durationSec)
  const out = new Float32Array(len)
  for (let i = 0; i < len; i++) {
    out[i] = amplitude * Math.sin((2 * Math.PI * freqHz * i) / sampleRate)
  }
  return out
}

function rms(samples: Float32Array): number {
  let sum = 0
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i]
  }
  return Math.sqrt(sum / Math.max(1, samples.length))
}

describe('M4 Phase 4B: Stem Splitter DSP (HPSS + Mid/Side)', () => {
  const sr = 44100

  it('round-trips Radix-2 FFT -> IFFT with max error < 1e-4', () => {
    const n = STEM_SPLITTER_FFT_SIZE
    const origRe = new Float32Array(n)
    const origIm = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      origRe[i] =
        0.5 * Math.sin((2 * Math.PI * 17 * i) / n) +
        0.3 * Math.cos((2 * Math.PI * 113 * i) / n) -
        0.2 * Math.sin((2 * Math.PI * 401 * i) / n)
      origIm[i] = 0.25 * Math.cos((2 * Math.PI * 53 * i) / n)
    }

    const re = origRe.slice()
    const im = origIm.slice()
    fftRadix2(re, im, false)
    fftRadix2(re, im, true)

    let maxErr = 0
    for (let i = 0; i < n; i++) {
      const errRe = Math.abs(re[i] - origRe[i])
      const errIm = Math.abs(im[i] - origIm[i])
      if (errRe > maxErr) maxErr = errRe
      if (errIm > maxErr) maxErr = errIm
    }
    assert.ok(maxErr < 1e-4, `FFT/IFFT max error too high: ${maxErr}`)
  })

  it('satisfies exact reconstruction invariant (sum of stems ~= input Mid, error < 1e-4) for 4 stems and 2 stems', () => {
    const durationSec = 0.5
    const len = Math.floor(sr * durationSec)
    const signal = new Float32Array(len)
    for (let i = 0; i < len; i++) {
      signal[i] =
        0.35 * Math.sin((2 * Math.PI * 100 * i) / sr) +
        0.35 * Math.sin((2 * Math.PI * 1000 * i) / sr) +
        (i % 4410 === 0 ? 0.5 : 0)
    }

    const progressEvents: number[] = []
    const res4 = splitAudioStems({
      left: signal,
      right: signal,
      sampleRate: sr,
      mode: '4stems',
      onProgress: (r) => progressEvents.push(r),
    })

    assert.ok(progressEvents.length > 0)
    assert.equal(progressEvents[progressEvents.length - 1], 1)

    const { vocals, drums, bass, other } = res4.stems
    assert.ok(vocals && drums && bass && other)

    let maxErr4 = 0
    for (let i = 0; i < len; i++) {
      const sum = vocals[i] + drums[i] + bass[i] + other[i]
      const err = Math.abs(sum - signal[i])
      if (err > maxErr4) maxErr4 = err
    }
    assert.ok(maxErr4 < 1e-4, `4-stem reconstruction max error too high: ${maxErr4}`)

    const res2 = splitAudioStems({
      left: signal,
      right: signal,
      sampleRate: sr,
      mode: '2stems',
    })
    assert.ok(res2.stems.vocals && res2.stems.instrumental)

    let maxErr2 = 0
    for (let i = 0; i < len; i++) {
      const sum = res2.stems.vocals[i] + res2.stems.instrumental[i]
      const err = Math.abs(sum - signal[i])
      if (err > maxErr2) maxErr2 = err
    }
    assert.ok(maxErr2 < 1e-4, `2-stem reconstruction max error too high: ${maxErr2}`)
  })

  it('routes 100 Hz center sine predominantly to bass stem', () => {
    const sine100 = generateSine(100, 0.7, sr, 0.6)
    const { stems } = splitAudioStems({
      left: sine100,
      right: sine100,
      sampleRate: sr,
      mode: '4stems',
    })
    const bassRms = rms(stems.bass)
    const vocalsRms = rms(stems.vocals)
    const drumsRms = rms(stems.drums)
    const otherRms = rms(stems.other)

    assert.ok(bassRms > vocalsRms * 5, `expected bass (${bassRms}) >> vocals (${vocalsRms})`)
    assert.ok(bassRms > drumsRms * 3, `expected bass (${bassRms}) >> drums (${drumsRms})`)
    assert.ok(bassRms > otherRms * 3, `expected bass (${bassRms}) >> other (${otherRms})`)
  })

  it('routes 1000 Hz center sine predominantly to vocals stem', () => {
    const sine1000 = generateSine(1000, 0.7, sr, 0.6)
    const { stems } = splitAudioStems({
      left: sine1000,
      right: sine1000,
      sampleRate: sr,
      mode: '4stems',
    })
    const vocalsRms = rms(stems.vocals)
    const bassRms = rms(stems.bass)
    const drumsRms = rms(stems.drums)
    const otherRms = rms(stems.other)

    assert.ok(vocalsRms > bassRms * 5, `expected vocals (${vocalsRms}) >> bass (${bassRms})`)
    assert.ok(vocalsRms > drumsRms * 3, `expected vocals (${vocalsRms}) >> drums (${drumsRms})`)
    assert.ok(vocalsRms > otherRms * 3, `expected vocals (${vocalsRms}) >> other (${otherRms})`)
  })

  it('routes impulse train transients predominantly to drums stem', () => {
    const len = Math.floor(sr * 0.8)
    const impulses = new Float32Array(len)
    const interval = Math.floor(sr * 0.2) // every 200ms (~17 hops apart)
    for (let i = 4096; i < len - 4096; i += interval) {
      impulses[i] = 0.9
    }

    const { stems } = splitAudioStems({
      left: impulses,
      right: impulses,
      sampleRate: sr,
      mode: '4stems',
    })
    const drumsRms = rms(stems.drums)
    const vocalsRms = rms(stems.vocals)
    const bassRms = rms(stems.bass)
    const otherRms = rms(stems.other)

    assert.ok(drumsRms > vocalsRms * 2, `expected drums (${drumsRms}) > vocals (${vocalsRms})`)
    assert.ok(drumsRms > bassRms * 2, `expected drums (${drumsRms}) > bass (${bassRms})`)
    assert.ok(drumsRms > otherRms * 2, `expected drums (${drumsRms}) > other (${otherRms})`)
  })

  it('routes anti-phase side signal (L = +s, R = -s) into other stem', () => {
    const s = generateSine(800, 0.6, sr, 0.4)
    const negS = new Float32Array(s.length)
    for (let i = 0; i < s.length; i++) {
      negS[i] = -s[i]
    }

    const { stems } = splitAudioStems({
      left: s,
      right: negS,
      sampleRate: sr,
      mode: '4stems',
    })

    const otherRms = rms(stems.other)
    const vocalsRms = rms(stems.vocals)
    const drumsRms = rms(stems.drums)
    const bassRms = rms(stems.bass)

    assert.ok(otherRms > 0.3, `expected strong other stem, got ${otherRms}`)
    assert.ok(vocalsRms < 1e-6, `expected near-zero vocals, got ${vocalsRms}`)
    assert.ok(drumsRms < 1e-6, `expected near-zero drums, got ${drumsRms}`)
    assert.ok(bassRms < 1e-6, `expected near-zero bass, got ${bassRms}`)
  })

  it('rejects audio longer than 180 seconds', () => {
    const lowRate = 100 // keep test buffer tiny while exceeding 180s
    const overLimit = new Float32Array(lowRate * (STEM_SPLITTER_MAX_DURATION_SEC + 1))
    assert.throws(
      () =>
        splitAudioStems({
          left: overLimit,
          sampleRate: lowRate,
          mode: '4stems',
        }),
      /180/,
    )
  })
})
