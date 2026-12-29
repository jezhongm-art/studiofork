import type {
  AutomationLane,
  Clip,
  MidiNote,
  Project,
  StepPattern,
  Track,
  TrackAutomation,
} from '../types/studio.ts'
import { sanitizeBandId } from './band.ts'
import { sanitizeFolderName } from './bandFolder.ts'
import { createId } from './uuid.ts'

function cloneNotes(
  notes: readonly MidiNote[],
  idFactory: () => string,
): readonly MidiNote[] {
  return notes.map((note) => ({
    id: idFactory(),
    startTick: note.startTick,
    durationTicks: note.durationTicks,
    pitch: note.pitch,
    ...(note.velocity !== undefined ? { velocity: note.velocity } : {}),
  }))
}

function cloneAutomationLane(
  lane: AutomationLane,
  idFactory: () => string,
): AutomationLane {
  return {
    enabled: lane.enabled,
    points: lane.points.map((point) => ({
      id: idFactory(),
      tick: point.tick,
      value: point.value,
    })),
  }
}

function cloneAutomation(
  automation: TrackAutomation,
  idFactory: () => string,
): TrackAutomation {
  return {
    ...(automation.volume ? { volume: cloneAutomationLane(automation.volume, idFactory) } : {}),
    ...(automation.pan ? { pan: cloneAutomationLane(automation.pan, idFactory) } : {}),
  }
}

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

function cloneClip(clip: Clip, idFactory: () => string): Clip {
  return {
    id: idFactory(),
    kind: clip.kind,
    name: clip.name,
    startTick: clip.startTick,
    durationTicks: clip.durationTicks,
    assetId: clip.assetId,
    ...(clip.pattern ? { pattern: clonePattern(clip.pattern) } : {}),
    ...(clip.notes ? { notes: cloneNotes(clip.notes, idFactory) } : {}),
    ...(clip.trimStartTicks !== undefined && clip.trimStartTicks > 0
      ? { trimStartTicks: clip.trimStartTicks }
      : {}),
    ...(clip.durationSec !== undefined ? { durationSec: clip.durationSec } : {}),
    ...(clip.sourceOffsetSec !== undefined ? { sourceOffsetSec: clip.sourceOffsetSec } : {}),
    ...(clip.sourceTotalDurationSec !== undefined
      ? { sourceTotalDurationSec: clip.sourceTotalDurationSec }
      : {}),
    ...(clip.recordedBpm !== undefined ? { recordedBpm: clip.recordedBpm } : {}),
    ...(clip.sourceBpm !== undefined ? { sourceBpm: clip.sourceBpm } : {}),
    ...(clip.fadeInSec !== undefined && clip.fadeInSec > 0 ? { fadeInSec: clip.fadeInSec } : {}),
    ...(clip.fadeOutSec !== undefined && clip.fadeOutSec > 0 ? { fadeOutSec: clip.fadeOutSec } : {}),
  }
}

export interface CloneTrackOptions {
  readonly idFactory?: () => string
  readonly trackId?: string
  readonly name?: string
  readonly preserveMonitor?: boolean
}

export function formatDuplicateTrackName(name: string): string {
  const suffix = ' (Copy)'
  const trimmed = name.trim() || 'Track'
  const maxBase = 48 - suffix.length
  return `${trimmed.slice(0, maxBase).trimEnd()}${suffix}`
}

export function cloneTrack(track: Track, options: CloneTrackOptions = {}): Track {
  const idFactory = options.idFactory ?? createId
  const preserveMonitor = options.preserveMonitor ?? true
  return {
    id: options.trackId ?? idFactory(),
    name: options.name ?? track.name,
    kind: track.kind,
    color: track.color,
    volume: track.volume,
    pan: track.pan,
    muted: track.muted,
    solo: track.solo,
    armed: false,
    ...(preserveMonitor && track.kind === 'audio' && track.monitorEnabled === true
      ? { monitorEnabled: true }
      : {}),
    fx: {
      fxEnabled: track.fx.fxEnabled,
      autoPitchEnabled: track.fx.autoPitchEnabled,
      ...(track.fx.eq ? { eq: { ...track.fx.eq } } : {}),
      ...(track.fx.compressor ? { compressor: { ...track.fx.compressor } } : {}),
      ...(track.fx.amp ? { amp: { ...track.fx.amp } } : {}),
      ...(track.fx.autoPitch ? { autoPitch: { ...track.fx.autoPitch } } : {}),
      ...(track.fx.noiseGate ? { noiseGate: { ...track.fx.noiseGate } } : {}),
      ...(track.fx.autoWah ? { autoWah: { ...track.fx.autoWah } } : {}),
      ...(track.fx.chorus ? { chorus: { ...track.fx.chorus } } : {}),
      ...(track.fx.flanger ? { flanger: { ...track.fx.flanger } } : {}),
      ...(track.fx.phaser ? { phaser: { ...track.fx.phaser } } : {}),
      ...(track.fx.tremolo ? { tremolo: { ...track.fx.tremolo } } : {}),
      ...(track.fx.delay ? { delay: { ...track.fx.delay } } : {}),
      ...(track.fx.reverb ? { reverb: { ...track.fx.reverb } } : {}),
    },
    ...(track.automation ? { automation: cloneAutomation(track.automation, idFactory) } : {}),
    clips: track.clips.map((clip) => cloneClip(clip, idFactory)),
  }
}

/**
 * Non-destructive project fork: re-issues Project/Track/Clip IDs while sharing immutable assetId references.
 */
export function forkProject(source: Project, now: number): Project {
  const bandId = sanitizeBandId(source.bandId)
  const folderName = sanitizeFolderName(source.folderName)
  const syncMode =
    source.syncMode === 'local' ? 'local' : source.syncMode === 'cloud' ? 'cloud' : undefined
  return {
    id: createId(),
    title: `${source.title} (Fork)`,
    ...(bandId ? { bandId } : {}),
    ...(folderName ? { folderName } : {}),
    ...(syncMode ? { syncMode } : {}),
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
    tracks: source.tracks.map((track) => cloneTrack(track)),
    ...(source.mastering
      ? {
          mastering: {
            ...source.mastering,
            ...(source.mastering.analysis ? { analysis: { ...source.mastering.analysis } } : {}),
          },
        }
      : {}),
    isSeedDemo: false,
    forkedFromId: source.id,
    forkedFromTitle: source.title,
    forkedAt: now,
    createdAt: now,
    updatedAt: now,
  }
}
