import type { Clip, Project, StepPattern, Track } from '../types/studio.ts'
import { createId } from './uuid.ts'

function clonePattern(pattern: StepPattern): StepPattern {
  return {
    stepsPerBar: pattern.stepsPerBar,
    rows: pattern.rows.map((row) => ({
      id: row.id,
      label: row.label,
      steps: [...row.steps],
    })),
  }
}

function cloneClip(clip: Clip): Clip {
  return {
    id: createId(),
    kind: clip.kind,
    name: clip.name,
    startTick: clip.startTick,
    durationTicks: clip.durationTicks,
    assetId: clip.assetId,
    ...(clip.pattern ? { pattern: clonePattern(clip.pattern) } : {}),
  }
}

function cloneTrack(track: Track): Track {
  return {
    id: createId(),
    name: track.name,
    kind: track.kind,
    color: track.color,
    volume: track.volume,
    pan: track.pan,
    muted: track.muted,
    solo: track.solo,
    armed: false,
    fx: {
      fxEnabled: track.fx.fxEnabled,
      autoPitchEnabled: track.fx.autoPitchEnabled,
    },
    clips: track.clips.map(cloneClip),
  }
}

/**
 * Non-destructive project fork: re-issues Project/Track/Clip IDs while sharing immutable assetId references.
 */
export function forkProject(source: Project, now: number): Project {
  return {
    id: createId(),
    title: `${source.title} (Fork)`,
    bpm: source.bpm,
    timeSignature: {
      numerator: source.timeSignature.numerator,
      denominator: source.timeSignature.denominator,
    },
    loop: {
      enabled: source.loop.enabled,
      startTick: source.loop.startTick,
      endTick: source.loop.endTick,
    },
    tracks: source.tracks.map(cloneTrack),
    isSeedDemo: false,
    forkedFromId: source.id,
    forkedFromTitle: source.title,
    forkedAt: now,
    createdAt: now,
    updatedAt: now,
  }
}
