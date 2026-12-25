import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { forkProject } from '../src/domain/fork.ts'
import {
  computeFxTopologyKey,
  isTrackFxNeutral,
  mergeTrackFxPatch,
  resolveTrackAmpParams,
  sanitizeTrackFxSummary,
} from '../src/domain/fx.ts'
import {
  AMP_MODEL_PROFILES,
  createAmpModelCurve,
  DEFAULT_AUTO_WAH_PARAMS,
  DEFAULT_CHORUS_PARAMS,
  DEFAULT_DELAY_PARAMS,
  DEFAULT_FLANGER_PARAMS,
  DEFAULT_NOISE_GATE_PARAMS,
  DEFAULT_PHASER_PARAMS,
  DEFAULT_REVERB_PARAMS,
  DEFAULT_TREMOLO_PARAMS,
  generateCabinetIrSamples,
  generateReverbIrSamples,
  syncDivisionToHz,
  syncDivisionToSeconds,
  VALID_AMP_MODELS,
  VALID_CABINET_MODELS,
  VALID_REVERB_MODES,
} from '../src/domain/fxExtended.ts'
import { createSeedProjects, SEED_DEMO_IDS } from '../src/domain/seedProjects.ts'
import { sanitizeProject } from '../src/storage/projectStore.ts'
import type { TrackFxSummary } from '../src/types/studio.ts'

describe('M6 Expanded FX + 8 Amps + 5 Cab IRs', () => {
  it('sanitizes all 8 effects and extended amp fields with backward compatibility', () => {
    const raw = {
      fxEnabled: true,
      autoPitchEnabled: false,
      amp: {
        enabled: true,
        drive: 160,
        tone: 55,
        ampModel: 'modern_metal',
        cabinetModel: '4x12_v30',
        bassDb: 3.5,
        midDb: -2,
        trebleDb: 4,
        namModelId: 'nam-01',
        namModelName: '5150 Lead',
        customIrId: 'ir-01',
        customIrName: 'Mesa V30',
      },
      noiseGate: { enabled: true, thresholdDb: -120, attackMs: 0, holdMs: 5000, releaseMs: 2, rangeDb: 10 },
      autoWah: { enabled: true, sensitivity: 300, baseHz: 2000, maxHz: 1000, q: 30, attackMs: 0, releaseMs: 1, mix: 120 },
      chorus: { enabled: true, rateHz: 50, depthMs: -5, delayMs: 100, mix: -10 },
      flanger: { enabled: true, rateHz: 0.4, depthMs: 20, delayMs: 0.01, feedback: 120, mix: 60 },
      phaser: { enabled: true, stages: 5, rateHz: 0.6, depth: 80, baseHz: 500, feedback: -120, mix: 55 },
      tremolo: { enabled: true, rateHz: 6, syncDivision: '1/8', depth: 75, waveform: 'triangle', stereoPhaseDeg: 270 },
      delay: { enabled: true, timeMs: 3500, syncDivision: '1/8d', feedback: 110, toneHz: 50, pingPong: true, mix: 40 },
      reverb: { enabled: true, mode: 'cathedral', preDelayMs: 500, decaySec: 20, dampingHz: 100, mix: 50 },
    }

    const sanitized = sanitizeTrackFxSummary(raw)
    assert.equal(sanitized.amp?.ampModel, 'modern_metal')
    assert.equal(sanitized.amp?.cabinetModel, '4x12_v30')
    assert.equal(sanitized.amp?.bassDb, 3.5)
    assert.equal(sanitized.amp?.midDb, -2)
    assert.equal(sanitized.amp?.trebleDb, 4)
    assert.equal(sanitized.amp?.namModelId, 'nam-01')
    assert.equal(sanitized.amp?.customIrId, 'ir-01')

    assert.deepEqual(sanitized.noiseGate, {
      enabled: true,
      thresholdDb: -96,
      attackMs: 0.1,
      holdMs: 1000,
      releaseMs: 5,
      rangeDb: 0,
    })
    assert.equal(sanitized.autoWah?.sensitivity, 200)
    assert.ok((sanitized.autoWah?.maxHz ?? 0) > (sanitized.autoWah?.baseHz ?? 0))
    assert.equal(sanitized.autoWah?.q, 20)
    assert.equal(sanitized.chorus?.rateHz, 15)
    assert.equal(sanitized.chorus?.depthMs, 0)
    assert.equal(sanitized.chorus?.delayMs, 40)
    assert.equal(sanitized.chorus?.mix, 0)
    assert.equal(sanitized.flanger?.feedback, 95)
    assert.equal(sanitized.phaser?.stages, 4) // invalid stage 5 falls back to default 4
    assert.equal(sanitized.phaser?.feedback, -95)
    assert.equal(sanitized.tremolo?.syncDivision, '1/8')
    assert.equal(sanitized.tremolo?.stereoPhaseDeg, 180)
    assert.equal(sanitized.delay?.timeMs, 2000)
    assert.equal(sanitized.delay?.feedback, 95)
    assert.equal(sanitized.delay?.pingPong, true)
    assert.equal(sanitized.reverb?.mode, 'cathedral')
    assert.equal(sanitized.reverb?.decaySec, 12)
    assert.equal(sanitized.reverb?.preDelayMs, 250)

    // Backward compat: legacy TrackAmpParams without new optional fields still resolves cleanly
    const legacyFx: TrackFxSummary = {
      fxEnabled: true,
      autoPitchEnabled: false,
      amp: { enabled: true, drive: 50, tone: 60 },
    }
    const resolvedLegacy = resolveTrackAmpParams(legacyFx)
    assert.equal(resolvedLegacy.ampModel, undefined)
    assert.equal(resolvedLegacy.cabinetModel, '4x12_v30')
    assert.equal(resolvedLegacy.bassDb, 0)
    assert.equal(resolvedLegacy.midDb, 0)
    assert.equal(resolvedLegacy.trebleDb, 0)
  })

  it('calculates BPM sync durations and Hz accurately', () => {
    assert.ok(Math.abs(syncDivisionToSeconds(120, '1/4', 320) - 0.5) < 1e-6)
    assert.ok(Math.abs(syncDivisionToSeconds(120, '1/8', 320) - 0.25) < 1e-6)
    assert.ok(Math.abs(syncDivisionToSeconds(120, '1/8d', 320) - 0.375) < 1e-6)
    assert.ok(Math.abs(syncDivisionToSeconds(120, '1/16', 320) - 0.125) < 1e-6)
    assert.ok(Math.abs(syncDivisionToSeconds(120, 'free', 410) - 0.41) < 1e-6)
    assert.ok(Math.abs(syncDivisionToSeconds(90, '1/4', 320) - 60 / 90) < 1e-6)

    assert.ok(Math.abs(syncDivisionToHz(120, '1/8', 4.5) - 4.0) < 1e-6)
    assert.ok(Math.abs(syncDivisionToHz(120, 'free', 5.2) - 5.2) < 1e-6)
  })

  it('keeps OFF modules neutral and extends computeFxTopologyKey only for active modules', () => {
    const allOff: TrackFxSummary = {
      fxEnabled: true,
      autoPitchEnabled: false,
      noiseGate: { ...DEFAULT_NOISE_GATE_PARAMS, enabled: false },
      autoWah: { ...DEFAULT_AUTO_WAH_PARAMS, enabled: false },
      chorus: { ...DEFAULT_CHORUS_PARAMS, enabled: false },
      flanger: { ...DEFAULT_FLANGER_PARAMS, enabled: false },
      phaser: { ...DEFAULT_PHASER_PARAMS, enabled: false },
      tremolo: { ...DEFAULT_TREMOLO_PARAMS, enabled: false },
      delay: { ...DEFAULT_DELAY_PARAMS, enabled: false },
      reverb: { ...DEFAULT_REVERB_PARAMS, enabled: false },
    }
    assert.equal(isTrackFxNeutral(allOff), true)
    assert.equal(computeFxTopologyKey(allOff), '0:0:0')

    const withSpace = mergeTrackFxPatch(allOff, {
      phaser: { enabled: true, stages: 8 },
      delay: { enabled: true, pingPong: true },
      reverb: { enabled: true, mode: 'spring' },
    })
    assert.equal(isTrackFxNeutral(withSpace), false)
    assert.equal(computeFxTopologyKey(withSpace), '0:0:0|ph8|dl(pp)|rv(spring)')

    const masterBypassed: TrackFxSummary = { ...withSpace, fxEnabled: false }
    assert.equal(isTrackFxNeutral(masterBypassed), true)
    assert.equal(computeFxTopologyKey(masterBypassed), '0:0:0')
  })

  it('produces finite bounded waveshaper curves for all amp models', () => {
    for (const model of VALID_AMP_MODELS) {
      assert.ok(AMP_MODEL_PROFILES[model])
      const curve = createAmpModelCurve(120, model)
      assert.equal(curve.length, 2048)
      for (let i = 0; i < curve.length; i++) {
        assert.equal(Number.isFinite(curve[i]), true)
        assert.ok(curve[i] >= -1 && curve[i] <= 1)
      }
      assert.ok(Math.abs((curve[1023] + curve[1024]) / 2) < 0.05)
    }
  })

  it('generates deterministic finite non-zero cabinet IRs and decaying stereo reverb IRs', () => {
    assert.equal(generateCabinetIrSamples('off', 44100).length, 0)
    assert.equal(generateCabinetIrSamples('custom_ir', 44100).length, 0)

    for (const cab of VALID_CABINET_MODELS) {
      if (cab === 'off' || cab === 'custom_ir') continue
      const irA = generateCabinetIrSamples(cab, 44100)
      const irB = generateCabinetIrSamples(cab, 44100)
      assert.ok(irA.length >= 256)
      assert.deepEqual(irA, irB) // deterministic
      let energy = 0
      for (let i = 0; i < irA.length; i++) {
        assert.equal(Number.isFinite(irA[i]), true)
        energy += irA[i] * irA[i]
      }
      assert.ok(energy > 0.1 && energy <= 1.2)
    }

    for (const mode of VALID_REVERB_MODES) {
      const { left, right } = generateReverbIrSamples(mode, 1.5, 5000, 44100)
      assert.equal(left.length, right.length)
      assert.ok(left.length >= 512)

      let earlyEnergy = 0
      let lateEnergy = 0
      let diffCount = 0
      const earlyEnd = Math.floor(left.length * 0.2)
      const lateStart = Math.floor(left.length * 0.8)

      for (let i = 0; i < left.length; i++) {
        assert.equal(Number.isFinite(left[i]), true)
        assert.equal(Number.isFinite(right[i]), true)
        if (Math.abs(left[i] - right[i]) > 1e-6) {
          diffCount += 1
        }
        if (i < earlyEnd) {
          earlyEnergy += left[i] * left[i]
        } else if (i >= lateStart) {
          lateEnergy += left[i] * left[i]
        }
      }
      assert.ok(earlyEnergy > 0.05, `${mode} early energy should be non-zero`)
      assert.ok(earlyEnergy > lateEnergy * 4, `${mode} reverb IR should decay over time`)
      assert.ok(diffCount > left.length * 0.5, `${mode} stereo L/R should be decorrelated`)
    }
  })

  it('preserves all 8 new FX and amp fields across forkProject and sanitizeProject', () => {
    const seed = createSeedProjects(1_700_000_000_000)[SEED_DEMO_IDS[0]]
    const richFx = mergeTrackFxPatch(seed.tracks[0].fx, {
      fxEnabled: true,
      noiseGate: { enabled: true, thresholdDb: -38, rangeDb: -70 },
      autoWah: { enabled: true, sensitivity: 85, q: 6 },
      amp: {
        enabled: true,
        ampModel: 'mesa_boogie',
        cabinetModel: '4x12_v30',
        drive: 145,
        bassDb: 2,
        midDb: -2.5,
        trebleDb: 3,
      },
      chorus: { enabled: true, rateHz: 1.1, mix: 45 },
      flanger: { enabled: true, feedback: 55, mix: 40 },
      phaser: { enabled: true, stages: 6, rateHz: 0.7 },
      tremolo: { enabled: true, syncDivision: '1/8', waveform: 'square', stereoPhaseDeg: 90 },
      delay: { enabled: true, syncDivision: '1/8d', pingPong: true, mix: 35 },
      reverb: { enabled: true, mode: 'plate', decaySec: 2.4, mix: 30 },
    })

    const customized = {
      ...seed,
      tracks: seed.tracks.map((t, idx) => (idx === 0 ? { ...t, fx: richFx } : t)),
    }

    const forked = forkProject(customized, 1_700_000_010_000)
    assert.deepEqual(forked.tracks[0].fx, richFx)

    const roundTripped = sanitizeProject(JSON.parse(JSON.stringify(forked)))
    assert.ok(roundTripped)
    assert.deepEqual(roundTripped.tracks[0].fx, richFx)
  })
})
