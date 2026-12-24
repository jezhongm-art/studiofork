import type { MidiNote, Project, StepPattern, Track } from '../types/studio.ts'
import {
  SONGSTARTER_FOUR_BARS_TICKS,
  type SongstarterBlueprint,
  type SongstarterNoteSpec,
} from './aiSongstarterCore.ts'
import { clampBpm } from './timebase.ts'
import { createId } from './uuid.ts'

export {
  generateSongstarterBlueprint,
  sanitizeSongstarterBlueprint,
  SONGSTARTER_GENRES,
  SONGSTARTER_MOODS,
  type SongstarterBlueprint,
  type SongstarterGenre,
  type SongstarterMood,
  type SongstarterNoteSpec,
  type SongstarterRequest,
} from './aiSongstarterCore.ts'

function toMidiNotes(specs: readonly SongstarterNoteSpec[]): readonly MidiNote[] {
  return specs.map((spec) => ({
    id: createId(),
    startTick: Math.max(0, Math.round(spec.startTick)),
    durationTicks: Math.max(60, Math.round(spec.durationTicks)),
    pitch: Math.min(127, Math.max(0, Math.round(spec.pitch))),
    velocity: Math.min(1, Math.max(0.1, spec.velocity)),
  }))
}

/**
 * Builds 3 studio-ready 4-bar tracks (Drum Pattern / Bass MIDI / Chords & Lead MIDI) from a blueprint.
 */
export function buildTracksFromBlueprint(blueprint: SongstarterBlueprint): readonly Track[] {
  const pattern: StepPattern = {
    stepsPerBar: 16,
    rows: [
      { id: 'row-kick', label: 'Kick', steps: [...blueprint.drumGrid[0]] },
      { id: 'row-snare', label: 'Snare', steps: [...blueprint.drumGrid[1]] },
      { id: 'row-hihat', label: 'Hi-Hat', steps: [...blueprint.drumGrid[2]] },
      { id: 'row-clap', label: 'Clap', steps: [...blueprint.drumGrid[3]] },
    ],
  }

  const drumTrack: Track = {
    id: createId(),
    name: 'AI Drums',
    kind: 'drum',
    color: '#f59e0b',
    volume: 0.85,
    pan: 0,
    muted: false,
    solo: false,
    armed: false,
    fx: { fxEnabled: false, autoPitchEnabled: false },
    clips: [
      {
        id: createId(),
        kind: 'pattern',
        name: 'AI Beat (4 Bars)',
        startTick: 0,
        durationTicks: SONGSTARTER_FOUR_BARS_TICKS,
        assetId: null,
        pattern,
      },
    ],
  }

  const bassTrack: Track = {
    id: createId(),
    name: 'AI Bass',
    kind: 'midi',
    color: '#34d399',
    volume: 0.8,
    pan: -0.08,
    muted: false,
    solo: false,
    armed: false,
    fx: { fxEnabled: false, autoPitchEnabled: false },
    clips: [
      {
        id: createId(),
        kind: 'midi',
        name: `Bass (${blueprint.key} ${blueprint.scale})`,
        startTick: 0,
        durationTicks: SONGSTARTER_FOUR_BARS_TICKS,
        assetId: null,
        notes: toMidiNotes(blueprint.bassNotes),
      },
    ],
  }

  const leadTrack: Track = {
    id: createId(),
    name: 'AI Chords & Lead',
    kind: 'midi',
    color: '#60a5fa',
    volume: 0.74,
    pan: 0.1,
    muted: false,
    solo: false,
    armed: false,
    fx: { fxEnabled: false, autoPitchEnabled: false },
    clips: [
      {
        id: createId(),
        kind: 'midi',
        name: blueprint.chords.join(' - ').slice(0, 40),
        startTick: 0,
        durationTicks: SONGSTARTER_FOUR_BARS_TICKS,
        assetId: null,
        notes: toMidiNotes(blueprint.leadNotes),
      },
    ],
  }

  return [drumTrack, bassTrack, leadTrack]
}

export function createProjectFromBlueprint(
  blueprint: SongstarterBlueprint,
  now: number,
): Project {
  return {
    id: createId(),
    title: blueprint.title,
    bpm: clampBpm(blueprint.bpm),
    timeSignature: { numerator: 4, denominator: 4 },
    loop: {
      enabled: true,
      startTick: 0,
      endTick: SONGSTARTER_FOUR_BARS_TICKS,
    },
    tracks: buildTracksFromBlueprint(blueprint),
    isSeedDemo: false,
    forkedFromId: null,
    forkedFromTitle: null,
    forkedAt: null,
    createdAt: now,
    updatedAt: now,
  }
}
