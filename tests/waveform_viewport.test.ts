import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  computeChannelPeak,
  computePcmColumnMetrics,
  computeVisibleWaveformSlice,
} from '../src/audio/waveformViewport.ts'

describe('computeVisibleWaveformSlice', () => {
  it('returns full clip when entirely inside viewport', () => {
    const slice = computeVisibleWaveformSlice({
      clipLeftPx: 100,
      clipWidthPx: 400,
      viewportLeftPx: 0,
      viewportWidthPx: 1000,
      overscanPx: 240,
      startRatio: 0,
      endRatio: 1,
    })
    assert.equal(slice.isVisible, true)
    assert.equal(slice.offsetPx, 0)
    assert.equal(slice.drawWidthPx, 400)
    assert.equal(slice.sliceStartRatio, 0)
    assert.equal(slice.sliceEndRatio, 1)
  })

  it('clips partially visible long audio clip with overscan', () => {
    const slice = computeVisibleWaveformSlice({
      clipLeftPx: 0,
      clipWidthPx: 10000,
      viewportLeftPx: 2000,
      viewportWidthPx: 1000,
      overscanPx: 200,
      startRatio: 0,
      endRatio: 1,
    })
    assert.equal(slice.isVisible, true)
    assert.equal(slice.offsetPx, 1800)
    assert.equal(slice.drawWidthPx, 1400)
    assert.ok(Math.abs(slice.sliceStartRatio - 0.18) < 1e-9)
    assert.ok(Math.abs(slice.sliceEndRatio - 0.32) < 1e-9)
  })

  it('returns isVisible=false when completely outside viewport + overscan', () => {
    const leftOut = computeVisibleWaveformSlice({
      clipLeftPx: 0,
      clipWidthPx: 500,
      viewportLeftPx: 1000,
      viewportWidthPx: 800,
      overscanPx: 240,
      startRatio: 0,
      endRatio: 1,
    })
    assert.equal(leftOut.isVisible, false)
    assert.equal(leftOut.drawWidthPx, 0)

    const rightOut = computeVisibleWaveformSlice({
      clipLeftPx: 2500,
      clipWidthPx: 500,
      viewportLeftPx: 1000,
      viewportWidthPx: 800,
      overscanPx: 240,
      startRatio: 0,
      endRatio: 1,
    })
    assert.equal(rightOut.isVisible, false)
    assert.equal(rightOut.drawWidthPx, 0)
  })

  it('includes clip inside overscan band even when outside exact viewport', () => {
    const slice = computeVisibleWaveformSlice({
      clipLeftPx: 1900,
      clipWidthPx: 400,
      viewportLeftPx: 1000,
      viewportWidthPx: 800,
      overscanPx: 240,
      startRatio: 0,
      endRatio: 1,
    })
    // viewportRight + overscan = 1000 + 800 + 240 = 2040 -> overlap [1900, 2040]
    assert.equal(slice.isVisible, true)
    assert.equal(slice.offsetPx, 0)
    assert.equal(slice.drawWidthPx, 140)
    assert.ok(Math.abs(slice.sliceStartRatio - 0) < 1e-9)
    assert.ok(Math.abs(slice.sliceEndRatio - 0.35) < 1e-9)
  })

  it('linearly interpolates sliceStartRatio and sliceEndRatio for split clips', () => {
    const slice = computeVisibleWaveformSlice({
      clipLeftPx: 500,
      clipWidthPx: 1000,
      viewportLeftPx: 750,
      viewportWidthPx: 500,
      overscanPx: 0,
      startRatio: 0.2,
      endRatio: 0.8,
    })
    // overlap [750, 1250] => offset 250 (25%), end 750 (75%) of [0.2, 0.8] => [0.35, 0.65]
    assert.equal(slice.isVisible, true)
    assert.equal(slice.offsetPx, 250)
    assert.equal(slice.drawWidthPx, 500)
    assert.ok(Math.abs(slice.sliceStartRatio - 0.35) < 1e-9)
    assert.ok(Math.abs(slice.sliceEndRatio - 0.65) < 1e-9)
  })
})

describe('computePcmColumnMetrics', () => {
  it('preserves silence gap (0.0) between active sections and enforces rms <= peak', () => {
    // 3000 samples: [0..999] = 1.0, [1000..1999] = 0.0, [2000..2999] = 0.5
    const pcm = new Float32Array(3000)
    pcm.fill(1.0, 0, 1000)
    pcm.fill(0.0, 1000, 2000)
    pcm.fill(0.5, 2000, 3000)

    const { peaks, rms } = computePcmColumnMetrics(pcm, 0, 1, 30)
    assert.equal(peaks.length, 30)
    assert.equal(rms.length, 30)

    // First third: ~1.0
    for (let i = 0; i < 10; i++) {
      assert.ok(peaks[i] > 0.95, `expected first section peak near 1.0 at col ${i}, got ${peaks[i]}`)
      assert.ok(rms[i] <= peaks[i] + 1e-6)
    }
    // Middle third: clear silence groove (0.0)
    for (let i = 10; i < 20; i++) {
      assert.equal(peaks[i], 0, `expected silence peak 0 at col ${i}`)
      assert.equal(rms[i], 0, `expected silence rms 0 at col ${i}`)
    }
    // Last third: ~0.5
    for (let i = 20; i < 30; i++) {
      assert.ok(
        Math.abs(peaks[i] - 0.5) < 1e-3,
        `expected last section peak near 0.5 at col ${i}, got ${peaks[i]}`,
      )
      assert.ok(rms[i] <= peaks[i] + 1e-6)
    }
  })

  it('handles stride sampling (span > 512) for long audio and keeps rms <= peak', () => {
    // 120,000 samples (~2.7s at 44.1kHz) across 30 columns => 4000 samples/col (> 512)
    const pcm = new Float32Array(120_000)
    for (let i = 0; i < 40_000; i++) {
      pcm[i] = Math.sin(i * 0.1) * 0.9
    }
    // [40_000..79_999] stays 0.0 (silence)
    for (let i = 80_000; i < 120_000; i++) {
      pcm[i] = Math.sin(i * 0.1) * 0.4
    }

    const { peaks, rms } = computePcmColumnMetrics(pcm, 0, 1, 30)
    for (let i = 0; i < 30; i++) {
      assert.ok(peaks[i] >= 0 && peaks[i] <= 1)
      assert.ok(rms[i] >= 0 && rms[i] <= peaks[i] + 1e-6)
    }
    for (let i = 10; i < 20; i++) {
      assert.equal(peaks[i], 0)
      assert.equal(rms[i], 0)
    }
    assert.ok(peaks[2] > 0.7)
    assert.ok(peaks[25] > 0.25 && peaks[25] < 0.5)
  })

  it('zeros peaks and rms when globalMaxPeak is below 0.001 noise floor', () => {
    const pcm = new Float32Array(100).fill(0.0005)
    const { peaks, rms } = computePcmColumnMetrics(pcm, 0, 1, 10)
    assert.equal(peaks.length, 10)
    assert.equal(rms.length, 10)
    for (let i = 0; i < 10; i++) {
      assert.equal(peaks[i], 0)
      assert.equal(rms[i], 0)
    }
  })

  it('normalizes quiet audio using normalizePeak while preserving silence gaps', () => {
    const pcm = new Float32Array(3000)
    pcm.fill(0.2, 0, 1000)
    pcm.fill(0.0, 1000, 2000)
    pcm.fill(-0.1, 2000, 3000)

    const { peaks, rms } = computePcmColumnMetrics(pcm, 0, 1, 30, 0.2)
    for (let i = 0; i < 10; i++) {
      assert.ok(peaks[i] > 0.99, `expected normalized peak near 1.0 at col ${i}, got ${peaks[i]}`)
      assert.ok(rms[i] <= peaks[i] + 1e-6)
    }
    for (let i = 10; i < 20; i++) {
      assert.equal(peaks[i], 0, `expected silence peak 0 at col ${i}`)
      assert.equal(rms[i], 0, `expected silence rms 0 at col ${i}`)
    }
    for (let i = 20; i < 30; i++) {
      assert.ok(Math.abs(peaks[i] - 0.5) < 1e-3, `expected normalized peak near 0.5 at col ${i}, got ${peaks[i]}`)
      assert.ok(rms[i] <= peaks[i] + 1e-6)
    }
  })
})

describe('computeChannelPeak', () => {
  it('returns 0 for empty channel data', () => {
    assert.equal(computeChannelPeak(new Float32Array(0)), 0)
    assert.equal(computeChannelPeak([]), 0)
  })

  it('detects max absolute peak for quiet waveforms', () => {
    const pcm = new Float32Array([0, -0.05, 0.12, -0.2, 0.18])
    assert.ok(Math.abs(computeChannelPeak(pcm) - 0.2) < 1e-6)
  })
})
