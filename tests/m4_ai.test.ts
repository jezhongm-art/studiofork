import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  analyzeMixdownAudio,
  computeAiMasteringSettings,
  createSoftTapeSaturationCurve,
  sanitizeProjectMastering,
} from '../src/domain/aiMastering.ts'
import {
  buildTracksFromBlueprint,
  createProjectFromBlueprint,
  generateSongstarterBlueprint,
  sanitizeSongstarterBlueprint,
} from '../src/domain/aiSongstarter.ts'
import { forkProject } from '../src/domain/fork.ts'
import { initialProjectsState, projectReducer } from '../src/domain/projectReducer.ts'
import { createBlankProject } from '../src/domain/seedProjects.ts'
import { sanitizeProject } from '../src/storage/projectStore.ts'
import { PPQ } from '../src/types/studio.ts'

function generateSineWave(
  freqHz: number,
  amplitude: number,
  sampleRate: number,
  durationSec: number,
): Float32Array {
  const len = Math.floor(sampleRate * durationSec)
  const buf = new Float32Array(len)
  for (let i = 0; i < len; i++) {
    buf[i] = amplitude * Math.sin((2 * Math.PI * freqHz * i) / sampleRate)
  }
  return buf
}

describe('M4 Phase 4A: Songstarter domain', () => {
  it('generates deterministic 4-bar blueprints from identical input and seed', () => {
    const req = { prompt: '切ない深夜の Lo-Fi ビート', genre: 'Lo-Fi Hip Hop', mood: 'Emotional' }
    const a = generateSongstarterBlueprint(req, 42)
    const b = generateSongstarterBlueprint(req, 42)
    assert.deepEqual(a, b)
    assert.equal(a.chords.length, 4)
    assert.equal(a.drumGrid.length, 4)
    for (const row of a.drumGrid) {
      assert.equal(row.length, 16)
    }
    assert.equal(a.scale, 'minor')
    assert.ok(a.bpm >= 40 && a.bpm <= 240)
    assert.ok(a.bassNotes.length > 0)
    assert.ok(a.leadNotes.length > 0)
  })

  it('infers genre, mood, and explicit BPM from Japanese/English prompts', () => {
    const fastEdm = generateSongstarterBlueprint({ prompt: '速い EDM クラブ 132bpm' }, 7)
    assert.equal(fastEdm.bpm, 132)
    assert.ok(fastEdm.summary.includes('House'))

    const darkRock = generateSongstarterBlueprint({ prompt: 'ダークなロックギター' }, 7)
    assert.equal(darkRock.scale, 'minor')
    assert.ok(darkRock.summary.includes('Rock'))
  })

  it('builds 3 studio tracks strictly compliant with 480 PPQ, unique note IDs, and assetId: null', () => {
    const bp = generateSongstarterBlueprint({ genre: 'City Pop', mood: 'Bright', bpm: 116 }, 123)
    const tracks = buildTracksFromBlueprint(bp)
    assert.equal(tracks.length, 3)

    const [drum, bass, lead] = tracks
    assert.equal(drum.kind, 'drum')
    assert.equal(bass.kind, 'midi')
    assert.equal(lead.kind, 'midi')

    const fourBars = 4 * 4 * PPQ // 7680
    for (const track of tracks) {
      assert.equal(track.clips.length, 1)
      const clip = track.clips[0]
      assert.equal(clip.assetId, null)
      assert.equal(clip.startTick, 0)
      assert.equal(clip.durationTicks, fourBars)
    }

    assert.equal(drum.clips[0].kind, 'pattern')
    assert.equal(drum.clips[0].pattern?.stepsPerBar, 16)
    assert.equal(drum.clips[0].pattern?.rows.length, 4)

    const seenIds = new Set<string>()
    for (const midiTrack of [bass, lead]) {
      const notes = midiTrack.clips[0].notes ?? []
      assert.ok(notes.length > 0)
      for (const note of notes) {
        assert.ok(typeof note.id === 'string' && note.id.length > 0)
        assert.ok(!seenIds.has(note.id), `duplicate note id: ${note.id}`)
        seenIds.add(note.id)
        assert.ok(note.startTick >= 0 && note.startTick < fourBars)
        assert.ok(note.durationTicks > 0 && note.startTick + note.durationTicks <= fourBars)
        assert.ok(note.pitch >= 0 && note.pitch <= 127)
      }
    }
  })

  it('safely sanitizes corrupted or malicious Workers AI JSON into a playable blueprint', () => {
    const corrupted = {
      title: '',
      bpm: 99999,
      key: 'INVALID_KEY',
      scale: 'phrygian',
      chords: ['Cm7'], // too short
      drumGrid: [[1, 0, 'bad']], // malformed
      bassNotes: [
        { startTick: -500, durationTicks: 0, pitch: 200, velocity: 99 },
        { startTick: Number.NaN, durationTicks: 100, pitch: 40 },
      ],
      leadNotes: 'not-an-array',
      summary: null,
    }
    const sanitized = sanitizeSongstarterBlueprint(corrupted, {
      prompt: 'チルな Lo-Fi',
      bpm: 90,
    })
    assert.ok(sanitized.title.length > 0)
    assert.equal(sanitized.bpm, 240) // clamped to MAX_BPM
    assert.ok(sanitized.scale === 'major' || sanitized.scale === 'minor')
    assert.equal(sanitized.chords.length, 4)
    assert.equal(sanitized.drumGrid.length, 4)
    for (const row of sanitized.drumGrid) {
      assert.equal(row.length, 16)
    }
    assert.ok(sanitized.bassNotes.length > 0)
    assert.ok(sanitized.bassNotes[0].startTick >= 0)
    assert.ok(sanitized.bassNotes[0].durationTicks >= 60)
    assert.ok(sanitized.bassNotes[0].pitch <= 60 && sanitized.bassNotes[0].pitch >= 24)
    assert.ok(sanitized.leadNotes.length > 0)
  })
})

describe('M4 Phase 4A: AI Mastering domain', () => {
  const sr = 44100

  it('handles silence without applying excessive makeup gain', () => {
    const silence = new Float32Array(sr)
    const analysis = analyzeMixdownAudio(silence, silence, sr)
    assert.ok(analysis.inputLufs <= -60)
    assert.ok(analysis.inputPeakDb <= -60)

    const settings = computeAiMasteringSettings(analysis, 'streaming', 1000)
    assert.equal(settings.enabled, true)
    assert.equal(settings.makeupGainDb, 0)
    assert.equal(settings.ceilingDb, -1.0)
    assert.equal(settings.analysis?.analyzedAt, 1000)
  })

  it('reduces gain for loud signals and boosts safely for quiet signals', () => {
    const loud = generateSineWave(1000, 0.9, sr, 0.5)
    const loudAnalysis = analyzeMixdownAudio(loud, loud, sr)
    assert.ok(loudAnalysis.inputLufs > -5)
    const loudSettings = computeAiMasteringSettings(loudAnalysis, 'streaming', 2000)
    assert.ok(loudSettings.makeupGainDb < 0)

    const quiet = generateSineWave(1000, 0.05, sr, 0.5)
    const quietAnalysis = analyzeMixdownAudio(quiet, quiet, sr)
    assert.ok(quietAnalysis.inputLufs < -20)
    const quietSettings = computeAiMasteringSettings(quietAnalysis, 'club', 2000)
    assert.ok(quietSettings.makeupGainDb > 0 && quietSettings.makeupGainDb <= 12)
    assert.ok((quietSettings.analysis?.outputLufs ?? -70) > quietAnalysis.inputLufs)
  })

  it('cuts low-end EQ for bass-heavy mix and boosts high-end EQ for dark mix', () => {
    const bassHeavy = generateSineWave(80, 0.35, sr, 0.5)
    const bassAnalysis = analyzeMixdownAudio(bassHeavy, bassHeavy, sr)
    assert.ok(bassAnalysis.lowRatio > 0.65)
    assert.ok(bassAnalysis.highRatio < 0.08)

    const settings = computeAiMasteringSettings(bassAnalysis, 'streaming', 3000)
    assert.ok(settings.eqLowDb < 0, `expected negative eqLowDb, got ${settings.eqLowDb}`)
    assert.ok(settings.eqHighDb > 0, `expected positive eqHighDb, got ${settings.eqHighDb}`)
  })

  it('generates valid soft tape saturation curve and warm_tape preset drive', () => {
    const mid = generateSineWave(800, 0.2, sr, 0.25)
    const analysis = analyzeMixdownAudio(mid, mid, sr)
    const warm = computeAiMasteringSettings(analysis, 'warm_tape', 4000)
    assert.ok(warm.saturationDrive > 20)

    const curve = createSoftTapeSaturationCurve(warm.saturationDrive)
    assert.equal(curve.length, 1024)
    assert.ok(Math.abs(curve[0] + 1) < 1e-4)
    assert.ok(Math.abs(curve[curve.length - 1] - 1) < 1e-4)
  })
})

describe('M4 Phase 4A: reducer, fork, and store backward compatibility', () => {
  it('applies Songstarter tracks, creates Songstarter project, and toggles mastering in projectReducer', () => {
    const base = createBlankProject('proj-1', 'tr-1', 1000)
    let state = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: { [base.id]: base },
      loadStatus: 'ok',
    })

    const bp = generateSongstarterBlueprint({ genre: 'House', bpm: 124 }, 99)
    const generatedTracks = buildTracksFromBlueprint(bp)

    state = projectReducer(state, {
      type: 'APPLY_SONGSTARTER_TRACKS',
      projectId: base.id,
      tracks: generatedTracks,
      bpm: bp.bpm,
      now: 2000,
    })
    assert.equal(state.projects[base.id].tracks.length, 4)
    assert.equal(state.projects[base.id].bpm, 124)

    const newProj = createProjectFromBlueprint(bp, 3000)
    state = projectReducer(state, {
      type: 'CREATE_PROJECT_FROM_SONGSTARTER',
      project: newProj,
    })
    assert.equal(state.projects[newProj.id].tracks.length, 3)

    const mastering = computeAiMasteringSettings(
      { inputLufs: -18, inputPeakDb: -6, lowRatio: 0.35, midRatio: 0.45, highRatio: 0.2 },
      'streaming',
      4000,
    )
    state = projectReducer(state, {
      type: 'SET_PROJECT_MASTERING',
      projectId: base.id,
      mastering,
      now: 4000,
    })
    assert.equal(state.projects[base.id].mastering?.enabled, true)
    assert.equal(state.projects[base.id].mastering?.preset, 'streaming')
  })

  it('preserves mastering settings on forkProject and maintains backward compatibility in sanitizeProject', () => {
    const base = createBlankProject('proj-legacy', 'tr-legacy', 1000)
    // Legacy v1 project without mastering field
    const sanitizedLegacy = sanitizeProject(base)
    assert.ok(sanitizedLegacy)
    assert.equal(sanitizedLegacy.mastering, undefined)

    // Project with mastering field
    const mastering = computeAiMasteringSettings(
      { inputLufs: -16, inputPeakDb: -4, lowRatio: 0.4, midRatio: 0.4, highRatio: 0.2 },
      'clarity',
      5000,
    )
    const withMastering = { ...base, mastering }
    const forked = forkProject(withMastering, 6000)
    assert.deepEqual(forked.mastering, mastering)
    assert.notEqual(forked.mastering, mastering)

    // Corrupted mastering field is safely sanitized
    const sanitizedCorrupt = sanitizeProject({
      ...base,
      mastering: { enabled: true, preset: 'unknown_preset', eqLowDb: 999, makeupGainDb: Number.NaN },
    })
    assert.ok(sanitizedCorrupt?.mastering)
    assert.equal(sanitizedCorrupt.mastering.preset, 'streaming')
    assert.equal(sanitizedCorrupt.mastering.eqLowDb, 12)
    assert.equal(sanitizeProjectMastering('invalid'), undefined)
  })
})
