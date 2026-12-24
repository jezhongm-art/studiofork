import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { splitWindowSegments } from '../src/audio/scheduler.ts'
import {
  AUTOMATION_LOOP_RAMP_SEC,
  evaluateAutomation,
  formatPan,
  isPanAutomationActive,
  isVolumeAutomationActive,
  MAX_AUTOMATION_POINTS,
  planAutomationRamps,
  sanitizeAutomationLane,
  upsertAutomationPointInLane,
} from '../src/domain/automation.ts'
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
  clampFilterHz,
  computeAmpCabinetCutoffHz,
  computeAmpMakeupGain,
  computeAmpPreGain,
  computeCompressorEffectiveMakeupGain,
  computeCompressorMakeupDb,
  computeCompressorMakeupGain,
  computeFxTopologyKey,
  createGuitarAmpCurve,
  dbToLinearGain,
  DEFAULT_AMP_PARAMS,
  DEFAULT_AUTOPITCH_PARAMS,
  DEFAULT_COMP_PARAMS,
  DEFAULT_EQ_PARAMS,
  isTrackFxNeutral,
  mergeTrackFxPatch,
  resolveTrackAmpParams,
  resolveTrackCompressorParams,
  resolveTrackEqParams,
  sanitizeTrackFxSummary,
} from '../src/domain/fx.ts'
import { forkProject } from '../src/domain/fork.ts'
import {
  createMidiRecordingSession,
  deleteMidiNoteInClip,
  formatMidiPitch,
  MAX_MIDI_NOTES_PER_CLIP,
  MAX_MIDI_NOTES_PER_PROJECT,
  midiPitchToHz,
  MIN_MIDI_NOTE_TICKS,
  parseMidiMessage,
  upsertMidiNoteInClip,
} from '../src/domain/midi.ts'
import { initialProjectsState, projectReducer } from '../src/domain/projectReducer.ts'
import { createDefaultMidiClip, createSeedProjects, SEED_DEMO_IDS } from '../src/domain/seedProjects.ts'
import type { AutoPitchScale, Clip, Track, TrackFxSummary } from '../src/types/studio.ts'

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
      eq: {
        enabled: true,
        lowDb: 36,
        midDb: Number.NaN,
        highDb: -60,
        lowHz: 80,
        midHz: 1500,
        midQ: -2,
        highHz: 99999,
        hpfEnabled: true,
        hpfHz: 0,
        lpfEnabled: true,
        lpfHz: 12000,
      },
      compressor: {
        enabled: true,
        thresholdDb: -120,
        ratio: 99,
        attackMs: 12,
        releaseMs: 250,
        kneeDb: 80,
        autoMakeup: false,
        makeupDb: 18,
      },
      amp: {
        enabled: 'bad',
        drive: 500,
        tone: -10,
        mode: 'fuzz',
        toneHz: 4200,
        cabSimEnabled: false,
        mix: 65,
        outputGainDb: -6,
      },
      autoPitch: {
        key: 14,
        scale: 'invalid_scale',
        amount: 120,
        pitchShiftSemitones: -12,
        mix: 75,
        bypassDurationLimit: true,
      },
    })

    assert.equal(sanitized.fxEnabled, true)
    assert.equal(sanitized.autoPitchEnabled, false)
    assert.deepEqual(sanitized.eq, {
      enabled: true,
      lowDb: 36,
      midDb: DEFAULT_EQ_PARAMS.midDb,
      highDb: -60,
      lowHz: 80,
      midHz: 1500,
      midQ: 0.01,
      highHz: 22000,
      hpfEnabled: true,
      hpfHz: 1,
      lpfEnabled: true,
      lpfHz: 12000,
    })
    assert.deepEqual(sanitized.compressor, {
      enabled: true,
      thresholdDb: -100,
      ratio: 99,
      attackMs: 12,
      releaseMs: 250,
      kneeDb: 40,
      autoMakeup: false,
      makeupDb: 18,
    })
    assert.deepEqual(sanitized.amp, {
      enabled: false,
      drive: 500,
      tone: 0,
      mode: 'fuzz',
      toneHz: 4200,
      cabSimEnabled: false,
      mix: 65,
      outputGainDb: -6,
    })
    assert.deepEqual(sanitized.autoPitch, {
      key: 2,
      scale: DEFAULT_AUTOPITCH_PARAMS.scale,
      amount: 100,
      pitchShiftSemitones: -12,
      mix: 75,
      bypassDurationLimit: true,
    })

    // Backward compat: existing M1/Phase1 values without new optional fields remain clean and resolve defaults
    const legacy = sanitizeTrackFxSummary({
      fxEnabled: true,
      autoPitchEnabled: false,
      eq: { enabled: true, lowDb: 6, midDb: -3, highDb: 12 },
      compressor: { enabled: true, thresholdDb: -18, ratio: 4 },
    })
    assert.deepEqual(legacy.eq, { enabled: true, lowDb: 6, midDb: -3, highDb: 12 })
    assert.deepEqual(legacy.compressor, { enabled: true, thresholdDb: -18, ratio: 4 })
    assert.equal(resolveTrackEqParams(legacy).midQ, 1)
    assert.equal(resolveTrackCompressorParams(legacy).autoMakeup, true)
    assert.equal(resolveTrackAmpParams(legacy).cabSimEnabled, true)

    const fallback = sanitizeTrackFxSummary(null)
    assert.deepEqual(fallback, { fxEnabled: false, autoPitchEnabled: false })

    const merged = mergeTrackFxPatch(
      { fxEnabled: true, autoPitchEnabled: false },
      { eq: { enabled: true, lowDb: 36 }, autoPitch: { scale: 'minor', key: 9, pitchShiftSemitones: 7 } },
    )
    assert.deepEqual(merged.eq, { enabled: true, lowDb: 36, midDb: 0, highDb: 0 })
    assert.deepEqual(merged.autoPitch, {
      key: 9,
      scale: 'minor',
      amount: DEFAULT_AUTOPITCH_PARAMS.amount,
      pitchShiftSemitones: 7,
    })
    assert.equal(merged.compressor, undefined)
    assert.equal(DEFAULT_COMP_PARAMS.ratio, 4)
    assert.equal(DEFAULT_AMP_PARAMS.drive, 30)
  })

  it('supports pro distortion modes, >100% drive, HPF/LPF/cabSim topologies, manual makeup, and fork preservation', () => {
    // High-gain drive > 100% grows continuously and stays finite
    assert.ok(computeAmpPreGain(400) > computeAmpPreGain(100))
    assert.ok(computeAmpPreGain(1000) > computeAmpPreGain(400))
    assert.equal(Number.isFinite(computeAmpPreGain(10000)), true)
    assert.ok(computeAmpMakeupGain(400) >= 0.15)

    // All 4 amp distortion modes produce bounded finite curves with near-zero center crossing
    for (const mode of ['tube', 'overdrive', 'fuzz', 'rectify'] as const) {
      const curve = createGuitarAmpCurve(400, mode)
      assert.equal(curve.length, 2048)
      for (let i = 0; i < curve.length; i++) {
        assert.equal(Number.isFinite(curve[i]), true)
        assert.ok(curve[i] >= -1 && curve[i] <= 1)
      }
      // WebAudio WaveShaper x=0 interpolates midway between index 1023 and 1024
      assert.ok(Math.abs((curve[1023] + curve[1024]) / 2) < 0.08)
    }

    // Nyquist guard for filter frequency
    assert.ok(clampFilterHz(25000, 44100) < 22050)
    assert.equal(clampFilterHz(-50, 44100), 1)

    // HPF/LPF activate EQ even when band gains are 0 dB, and cabSim OFF changes amp topology
    const hpfOnly: TrackFxSummary = {
      fxEnabled: true,
      autoPitchEnabled: false,
      eq: { enabled: true, lowDb: 0, midDb: 0, highDb: 0, hpfEnabled: true, hpfHz: 100 },
      amp: { enabled: true, drive: 400, tone: 50, mode: 'fuzz', cabSimEnabled: false },
    }
    assert.equal(isTrackFxNeutral(hpfOnly), false)
    assert.equal(computeFxTopologyKey(hpfOnly), '1(h1l0):0:1(nocab)')

    // Manual compressor makeup bypasses auto-makeup calculation
    const manualComp = resolveTrackCompressorParams({
      fxEnabled: true,
      autoPitchEnabled: false,
      compressor: { enabled: true, thresholdDb: -24, ratio: 4, autoMakeup: false, makeupDb: 12 },
    })
    assert.ok(Math.abs(computeCompressorEffectiveMakeupGain(manualComp) - dbToLinearGain(12)) < 1e-6)

    // Fork preserves all extended FX & AutoPitch fields cleanly
    const seed = createSeedProjects(1_700_000_000_000)[SEED_DEMO_IDS[0]]
    const customized = {
      ...seed,
      tracks: seed.tracks.map((t, idx) =>
        idx === 0
          ? {
              ...t,
              fx: {
                ...hpfOnly,
                autoPitchEnabled: true,
                autoPitch: {
                  key: 4,
                  scale: 'minor' as const,
                  amount: 80,
                  pitchShiftSemitones: 12,
                  mix: 60,
                  bypassDurationLimit: true,
                },
              },
            }
          : t,
      ),
    }
    const forked = forkProject(customized, 1_700_000_005_000)
    assert.deepEqual(forked.tracks[0].fx, customized.tracks[0].fx)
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

  it('checks duration limit, bypassDurationLimit, and cache key format', () => {
    assert.equal(MAX_AUTOPITCH_DURATION_SEC, 90)
    assert.equal(isWithinAutoPitchDurationLimit(90), true)
    assert.equal(isWithinAutoPitchDurationLimit(90.01), false)
    assert.equal(isWithinAutoPitchDurationLimit(180, true), true)
    assert.equal(isWithinAutoPitchDurationLimit(0), false)
    assert.equal(isWithinAutoPitchDurationLimit(0, true), false)
    assert.equal(isWithinAutoPitchDurationLimit(Number.NaN), false)

    const key = buildAutoPitchCacheKey('asset:demo:mg-vocal-02', { key: 0, scale: 'minor', amount: 80 }, 44100)
    assert.equal(key, 'asset:demo:mg-vocal-02|0|minor|80|44100')

    const shiftedKey = buildAutoPitchCacheKey(
      'asset:demo:mg-vocal-02',
      { key: 0, scale: 'minor', amount: 80, pitchShiftSemitones: 12, mix: 50 },
      44100,
    )
    assert.equal(shiftedKey, 'asset:demo:mg-vocal-02|0|minor|80|44100|s12|m50')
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

    // amount=0 and pitchShift=0 must return bit-exact dry copy
    const dryCopy = synthesizeAutoPitch(input, analysis, { key: 0, scale: 'chromatic', amount: 0 })
    assert.equal(dryCopy[1234], input[1234])

    // Manual pitchShiftSemitones (+7 fifth) works even when scale amount=0
    const shifted = synthesizeAutoPitch(input, analysis, {
      key: 0,
      scale: 'chromatic',
      amount: 0,
      pitchShiftSemitones: 7,
      mix: 100,
    })
    const shiftAna = analyzeMonophonicPitch(shifted.subarray(midStart, midEnd), sr)
    const shiftHz = medianPositive(shiftAna.f0Hz, shiftAna.clarity)
    assert.ok(Math.abs(hzToMidi(shiftHz) - (69.4 + 7)) < 0.35, `shiftedHz=${shiftHz}`)

    // mix=0 returns bit-exact dry copy even with amount=100 & pitchShift=12
    const dryMix = synthesizeAutoPitch(input, analysis, {
      key: 0,
      scale: 'chromatic',
      amount: 100,
      pitchShiftSemitones: 12,
      mix: 0,
    })
    assert.equal(dryMix[1234], input[1234])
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

    // >90s clip WITH bypassDurationLimit=true IS accepted and dispatched to worker
    const bypassKey = controller.enqueue({
      trackId: 't3',
      assetId: 'asset:long-forced',
      durationSec: 125,
      sampleRate: 48000,
      params: { key: 0, scale: 'chromatic', amount: 50, bypassDurationLimit: true },
      getSamplesCopy: () => new Float32Array(8),
      onComplete: (key, out, status) => results.push({ key, status, hasOut: out !== null }),
    })
    assert.ok(bypassKey !== null)
    assert.equal(sent.length, 3)
    assert.equal(sent[2]?.assetId, 'asset:long-forced')
  })
})

describe('automation domain (M2 Phase 2)', () => {
  it('evaluates empty, single-point, clamped, and linearly interpolated values', () => {
    assert.equal(evaluateAutomation([], 480, 1), 1)
    assert.equal(evaluateAutomation([], 480, 0), 0)

    const single = [{ id: 'p1', tick: 960, value: 0.5 }]
    assert.equal(evaluateAutomation(single, 0, 1), 0.5)
    assert.equal(evaluateAutomation(single, 960, 1), 0.5)
    assert.equal(evaluateAutomation(single, 3840, 1), 0.5)

    const curve = [
      { id: 'p1', tick: 480, value: 0.2 },
      { id: 'p2', tick: 1440, value: 0.8 },
    ]
    assert.equal(evaluateAutomation(curve, 0, 1), 0.2)
    assert.ok(Math.abs(evaluateAutomation(curve, 960, 1) - 0.5) < 1e-9)
    assert.equal(evaluateAutomation(curve, 2000, 1), 0.8)
  })

  it('plans linear ramps with windowEnd clamp, loop wrap 4ms micro-ramp, and no time inversion at 180 BPM', () => {
    const base = createSeedProjects(1_700_000_000_000)[SEED_DEMO_IDS[0]]
    const loopProject = {
      ...base,
      loop: { enabled: true, startTick: 0, endTick: 1920 },
    }
    const lane = {
      enabled: true,
      points: [
        { id: 'a', tick: 0, value: 0.2 },
        // Point 1 tick after loop start (~0.7ms at 180 BPM, inside 4ms micro-ramp!)
        { id: 'b', tick: 1, value: 0.9 },
        { id: 'c', tick: 120, value: 0.6 },
        { id: 'd', tick: 1920, value: 1.0 },
      ],
    }

    // Window crosses loop end 1920 -> wraps to 0..240
    const segments = splitWindowSegments(loopProject, 1800, 2160, false, false)
    assert.equal(segments.length, 2)

    const ops = planAutomationRamps(lane, 'volume', segments, 180, 10.0)
    assert.ok(ops.length >= 4)

    // Strictly non-decreasing timestamps (no Safari/WebAudio time inversion)
    for (let i = 1; i < ops.length; i++) {
      assert.ok(
        ops[i].timeSec >= ops[i - 1].timeSec,
        `time inversion at ${i}: ${ops[i].timeSec} < ${ops[i - 1].timeSec}`,
      )
    }

    // First op is set anchor; wrap op ramps over 4ms micro-ramp
    assert.equal(ops[0].kind, 'set')
    assert.equal(ops[0].timeSec, 10.0)
    const seg1EndSec = 10.0 + (120 / (180 / 60 * 480))
    const wrapOp = ops.find(
      (op) => Math.abs(op.timeSec - (seg1EndSec + AUTOMATION_LOOP_RAMP_SEC)) < 1e-6,
    )
    assert.ok(wrapOp && wrapOp.kind === 'linear' && wrapOp.value === 0.2)
    // Interior point at tick=1 (0.7ms < 4ms) must be skipped rather than reversing time
    assert.equal(ops.some((op) => op.value === 0.9), false)
    // Interior point at tick=120 (~83ms > 4ms) must be included
    assert.equal(ops.some((op) => op.value === 0.6), true)
  })

  it('sanitizes automation lanes (128-point cap, duplicate tick last-write-wins, sorted) and formats pan', () => {
    const rawPoints = Array.from({ length: 140 }, (_, i) => ({
      id: `p-${i}`,
      tick: (140 - i) * 10,
      value: i / 140,
    }))
    rawPoints.push({ id: 'override', tick: 100, value: 0.99 })

    const sanitized = sanitizeAutomationLane({ enabled: true, points: rawPoints }, 'volume')
    assert.ok(sanitized)
    assert.equal(sanitized.points.length, MAX_AUTOMATION_POINTS)
    for (let i = 1; i < sanitized.points.length; i++) {
      assert.ok(sanitized.points[i].tick > sanitized.points[i - 1].tick)
    }
    const at100 = sanitized.points.find((p) => p.tick === 100)
    assert.equal(at100?.value, 0.99)

    assert.equal(formatPan(0), 'C')
    assert.equal(formatPan(-0.5), 'L50')
    assert.equal(formatPan(1), 'R100')

    const baseTrack: Track = createSeedProjects(1_700_000_000_000)[SEED_DEMO_IDS[0]].tracks[0]
    assert.equal(isPanAutomationActive(baseTrack), false)
    assert.equal(isVolumeAutomationActive(baseTrack), false)
    const withPan: Track = {
      ...baseTrack,
      automation: {
        pan: { enabled: true, points: [{ id: 'p1', tick: 0, value: -0.5 }] },
      },
    }
    assert.equal(isPanAutomationActive(withPan), true)
  })

  it('enforces the 128-point cap on upsertAutomationPointInLane while allowing updates to existing id or tick', () => {
    const fullPoints = Array.from({ length: MAX_AUTOMATION_POINTS }, (_, i) => ({
      id: `pt-${i}`,
      tick: i * 10,
      value: 0.5,
    }))
    const fullLane = { enabled: true, points: fullPoints }

    // Updating existing id stays at 128 points
    const updatedById = upsertAutomationPointInLane(
      fullLane,
      { id: 'pt-0', tick: 0, value: 0.9 },
      'volume',
    )
    assert.equal(updatedById.points.length, MAX_AUTOMATION_POINTS)
    assert.equal(updatedById.points.find((p) => p.id === 'pt-0')?.value, 0.9)

    // Overwriting existing tick with a different id stays at 128 points
    const updatedByTick = upsertAutomationPointInLane(
      fullLane,
      { id: 'pt-replacement', tick: 20, value: 0.25 },
      'volume',
    )
    assert.equal(updatedByTick.points.length, MAX_AUTOMATION_POINTS)
    assert.equal(updatedByTick.points.find((p) => p.tick === 20)?.value, 0.25)

    // Adding a 129th point with new id and new tick is rejected unchanged
    const rejected = upsertAutomationPointInLane(
      fullLane,
      { id: 'pt-overflow', tick: 9999, value: 0.8 },
      'volume',
    )
    assert.equal(rejected, fullLane)
    assert.equal(rejected.points.length, MAX_AUTOMATION_POINTS)
  })
})

describe('midi domain & reducer (M2 Phase 2)', () => {
  it('converts pitch to Hz, formats names, and parses Web MIDI messages safely', () => {
    assert.equal(midiPitchToHz(69), 440)
    assert.ok(Math.abs(midiPitchToHz(60) - 261.625565) < 1e-4)
    assert.equal(formatMidiPitch(60), 'C4')
    assert.equal(formatMidiPitch(69), 'A4')
    assert.equal(formatMidiPitch(61), 'C#4')

    const noteOn = parseMidiMessage([0x90, 60, 100])
    assert.ok(noteOn && noteOn.type === 'noteon' && noteOn.pitch === 60 && noteOn.channel === 0)
    assert.ok(noteOn.velocity > 0.7 && noteOn.velocity < 0.85)

    // 0x9n with velocity 0 must be parsed as Note-Off
    const velZeroOff = parseMidiMessage([0x92, 64, 0])
    assert.deepEqual(velZeroOff, { type: 'noteoff', channel: 2, pitch: 64 })

    const explicitOff = parseMidiMessage([0x81, 67, 64])
    assert.deepEqual(explicitOff, { type: 'noteoff', channel: 1, pitch: 67 })

    // CC, PitchBend, SysEx, malformed -> null
    assert.equal(parseMidiMessage([0xb0, 7, 100]), null)
    assert.equal(parseMidiMessage([0xe0, 0, 64]), null)
    assert.equal(parseMidiMessage([0xf0, 0x7e]), null)
    assert.equal(parseMidiMessage([0x90]), null)
  })

  it('runs linear MIDI recording FSM (source isolation, re-trigger, 120ms preroll, stuck-note close, caps)', () => {
    let seq = 0
    const session = createMidiRecordingSession({
      existingProjectNoteCount: 0,
      idFactory: () => `rec-n-${++seq}`,
    })

    // Preroll notes: one too early (250ms before start -> ignored), one within 120ms (80ms -> snaps to tick 0)
    session.recordPrerollNoteOn('midi:dev1:0:60', 60, 0.8, 1000)
    session.recordPrerollNoteOn('midi:dev1:0:64', 64, 0.75, 1170)
    session.beginRecording(960, 1250)
    assert.equal(session.getActiveCount(), 1) // only pitch 64 promoted

    // Release preroll note at tick 1200 -> relStart 0, dur 240
    session.noteOff('midi:dev1:0:64', 1200)

    // Two distinct sources play same pitch 67 concurrently without clobbering each other
    session.noteOn('midi:dev1:0:67', 67, 0.9, 1440)
    session.noteOn('ui:G4', 67, 0.8, 1500)
    assert.equal(session.getActiveCount(), 2)

    // Re-trigger same source key -> auto-closes prior note
    session.noteOn('midi:dev1:0:67', 67, 0.85, 1680)
    assert.equal(session.getActiveCount(), 2)

    // Disconnect USB device -> releases midi:dev1:* stuck notes cleanly
    session.releaseBySourcePrefix('midi:dev1:', 1920)
    assert.equal(session.getActiveCount(), 1) // only ui:G4 remains held

    // Finalize at tick 1920 -> auto-closes remaining ui:G4 stuck note
    const finalResult = session.finalize(1920)
    assert.equal(finalResult.startTick, 960)
    assert.equal(finalResult.notes.length, 4)
    assert.equal(finalResult.notes[0].startTick, 0)
    assert.equal(finalResult.notes[0].pitch, 64)
    assert.equal(finalResult.notes[0].durationTicks, 240)
    for (const note of finalResult.notes) {
      assert.ok(note.durationTicks >= MIN_MIDI_NOTE_TICKS)
    }

    // 0-note recording returns empty notes and duration 0
    const emptySession = createMidiRecordingSession()
    emptySession.beginRecording(480, 2000)
    const emptyResult = emptySession.finalize(1440)
    assert.equal(emptyResult.notes.length, 0)
    assert.equal(emptyResult.durationTicks, 0)

    // Project note cap enforcement
    const cappedSession = createMidiRecordingSession({
      existingProjectNoteCount: MAX_MIDI_NOTES_PER_PROJECT - 1,
    })
    cappedSession.beginRecording(0, 0)
    cappedSession.noteOn('ui:C4', 60, 0.8, 0)
    cappedSession.noteOff('ui:C4', 120)
    cappedSession.noteOn('ui:D4', 62, 0.8, 120)
    cappedSession.noteOff('ui:D4', 240)
    const cappedResult = cappedSession.finalize(480)
    assert.equal(cappedResult.notes.length, 1)
    assert.equal(cappedResult.limitReached, true)
  })

  it('supports MIDI clip/note CRUD and automation actions in projectReducer with note caps', () => {
    const now = 1_700_000_000_000
    const base = createSeedProjects(now)[SEED_DEMO_IDS[0]]
    const midiTrackId = base.tracks[1].id

    let state = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: { [base.id]: base },
      loadStatus: 'ok',
    })

    // Create new empty 2-bar MIDI clip
    const newClip = createDefaultMidiClip('New Synth', 7680, 'clip-new-midi')
    state = projectReducer(state, {
      type: 'CREATE_MIDI_CLIP',
      projectId: base.id,
      trackId: midiTrackId,
      clip: newClip,
      now: now + 10,
    })

    // Upsert note, modify pitch/duration, then delete
    state = projectReducer(state, {
      type: 'UPSERT_MIDI_NOTE',
      projectId: base.id,
      trackId: midiTrackId,
      clipId: 'clip-new-midi',
      note: { id: 'n1', startTick: 0, durationTicks: 240, pitch: 60, velocity: 0.8 },
      now: now + 20,
    })
    state = projectReducer(state, {
      type: 'UPSERT_MIDI_NOTE',
      projectId: base.id,
      trackId: midiTrackId,
      clipId: 'clip-new-midi',
      note: { id: 'n1', startTick: 0, durationTicks: 480, pitch: 62, velocity: 0.8 },
      now: now + 30,
    })
    const editedClip = state.projects[base.id].tracks[1].clips.find((c) => c.id === 'clip-new-midi')
    assert.equal(editedClip?.notes?.length, 1)
    assert.equal(editedClip?.notes?.[0].pitch, 62)
    assert.equal(editedClip?.notes?.[0].durationTicks, 480)

    state = projectReducer(state, {
      type: 'DELETE_MIDI_NOTE',
      projectId: base.id,
      trackId: midiTrackId,
      clipId: 'clip-new-midi',
      noteId: 'n1',
      now: now + 40,
    })
    const afterDelete = state.projects[base.id].tracks[1].clips.find((c) => c.id === 'clip-new-midi')
    assert.equal(afterDelete?.notes?.length, 0)

    // Verify 1024 per-clip note cap directly on upsertMidiNoteInClip
    const fullNotes = Array.from({ length: MAX_MIDI_NOTES_PER_CLIP }, (_, i) => ({
      id: `cap-${i}`,
      startTick: i * 60,
      durationTicks: 60,
      pitch: 60,
    }))
    const fullClip: Clip = {
      id: 'full',
      kind: 'midi',
      name: 'Full',
      startTick: 0,
      durationTicks: 7680,
      assetId: null,
      notes: fullNotes,
    }
    const unchanged = upsertMidiNoteInClip(
      fullClip,
      { id: 'overflow', startTick: 0, durationTicks: 120, pitch: 64 },
      MAX_MIDI_NOTES_PER_CLIP,
    )
    assert.equal(unchanged, fullClip)
    const afterDel = deleteMidiNoteInClip(fullClip, 'cap-0')
    assert.equal(afterDel.notes?.length, MAX_MIDI_NOTES_PER_CLIP - 1)

    // Automation reducer CRUD
    state = projectReducer(state, {
      type: 'UPSERT_AUTOMATION_POINT',
      projectId: base.id,
      trackId: midiTrackId,
      lane: 'volume',
      point: { id: 'ap1', tick: 480, value: 0.5 },
      now: now + 50,
    })
    assert.equal(state.projects[base.id].tracks[1].automation?.volume?.enabled, true)
    assert.equal(state.projects[base.id].tracks[1].automation?.volume?.points.length, 1)

    state = projectReducer(state, {
      type: 'SET_AUTOMATION_ENABLED',
      projectId: base.id,
      trackId: midiTrackId,
      lane: 'volume',
      enabled: false,
      now: now + 60,
    })
    assert.equal(state.projects[base.id].tracks[1].automation?.volume?.enabled, false)

    state = projectReducer(state, {
      type: 'DELETE_AUTOMATION_POINT',
      projectId: base.id,
      trackId: midiTrackId,
      lane: 'volume',
      pointId: 'ap1',
      now: now + 70,
    })
    assert.equal(state.projects[base.id].tracks[1].automation?.volume?.points.length, 0)
  })
})
