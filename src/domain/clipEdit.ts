import {
  MAX_PROJECT_TICKS,
  MIN_CLIP_TICKS,
  type Clip,
  type MidiNote,
  type StepPattern,
  type Tick,
} from '../types/studio.ts'
import { clampBpm, getEffectiveClipDurationTicks, ticksToSeconds } from './timebase.ts'

function cloneStepPattern(pattern: StepPattern): StepPattern {
  return {
    stepsPerBar: pattern.stepsPerBar,
    rows: pattern.rows.map((row) => ({
      id: row.id,
      label: row.label,
      steps: [...row.steps],
    })),
  }
}

function getSafeSourceOffsetSec(clip: Clip): number {
  return typeof clip.sourceOffsetSec === 'number' &&
    Number.isFinite(clip.sourceOffsetSec) &&
    clip.sourceOffsetSec >= 0
    ? clip.sourceOffsetSec
    : 0
}

/**
 * Compute the audio source duration (in source-file seconds) spanned by an audio clip.
 */
export function getAudioClipSourceDurationSec(clip: Clip, bpm: number): number {
  if (
    typeof clip.durationSec === 'number' &&
    Number.isFinite(clip.durationSec) &&
    clip.durationSec > 0
  ) {
    return clip.durationSec
  }
  const safeBpm = clampBpm(bpm)
  const effectiveDuration = getEffectiveClipDurationTicks(clip, safeBpm)
  const playbackRate =
    typeof clip.sourceBpm === 'number' && clip.sourceBpm > 0 ? safeBpm / clip.sourceBpm : 1.0
  return ticksToSeconds(effectiveDuration, safeBpm) * playbackRate
}

/**
 * Compute normalized [startRatio, endRatio] in [0, 1] for slicing an audio clip's waveform peaks.
 */
export function getAudioClipWaveformRange(
  clip: Clip,
  bpm: number,
  fallbackTotalDurationSec?: number,
): { readonly startRatio: number; readonly endRatio: number } {
  const offsetSec = getSafeSourceOffsetSec(clip)
  const clipSourceSec = getAudioClipSourceDurationSec(clip, bpm)
  const explicitTotal =
    typeof clip.sourceTotalDurationSec === 'number' &&
    Number.isFinite(clip.sourceTotalDurationSec) &&
    clip.sourceTotalDurationSec > 0
      ? clip.sourceTotalDurationSec
      : undefined
  const fallbackTotal =
    typeof fallbackTotalDurationSec === 'number' &&
    Number.isFinite(fallbackTotalDurationSec) &&
    fallbackTotalDurationSec > 0
      ? fallbackTotalDurationSec
      : undefined
  const totalSec = Math.max(explicitTotal ?? fallbackTotal ?? offsetSec + clipSourceSec, offsetSec + clipSourceSec)
  if (!Number.isFinite(totalSec) || totalSec <= 0) {
    return { startRatio: 0, endRatio: 1 }
  }
  const startRatio = Math.max(0, Math.min(1, offsetSec / totalSec))
  const endRatio = Math.max(startRatio, Math.min(1, (offsetSec + clipSourceSec) / totalSec))
  return { startRatio, endRatio }
}

/**
 * Non-destructively split a clip into [left, right] at splitTick.
 * Returns null if splitTick is outside [startTick + MIN_CLIP_TICKS, endTick - MIN_CLIP_TICKS].
 */
export function splitClipAtTick(
  clip: Clip,
  splitTick: Tick,
  bpm: number,
  idFactory: () => string,
): readonly [Clip, Clip] | null {
  if (!Number.isFinite(splitTick)) {
    return null
  }
  const safeBpm = clampBpm(bpm)
  const safeSplit = Math.floor(splitTick)
  const effectiveDuration = getEffectiveClipDurationTicks(clip, safeBpm)
  const clipEnd = clip.startTick + effectiveDuration

  if (
    safeSplit < clip.startTick + MIN_CLIP_TICKS ||
    safeSplit > clipEnd - MIN_CLIP_TICKS
  ) {
    return null
  }

  const leftDurationTicks = safeSplit - clip.startTick
  const rightDurationTicks = clipEnd - safeSplit

  if (clip.kind === 'audio') {
    const prevOffsetSec = getSafeSourceOffsetSec(clip)
    const clipSourceSec = getAudioClipSourceDurationSec(clip, safeBpm)
    const totalSourceSec =
      typeof clip.sourceTotalDurationSec === 'number' &&
      Number.isFinite(clip.sourceTotalDurationSec) &&
      clip.sourceTotalDurationSec > 0
        ? clip.sourceTotalDurationSec
        : prevOffsetSec + clipSourceSec
    const cutRatio = effectiveDuration > 0 ? leftDurationTicks / effectiveDuration : 0.5
    const cutSourceSec = clipSourceSec * cutRatio
    const rightSourceSec = Math.max(0.001, clipSourceSec - cutSourceSec)
    const hasDurationSec =
      typeof clip.durationSec === 'number' &&
      Number.isFinite(clip.durationSec) &&
      clip.durationSec > 0

    const leftClip: Clip = {
      ...clip,
      durationTicks: leftDurationTicks,
      ...(hasDurationSec ? { durationSec: Math.max(0.001, cutSourceSec) } : {}),
      sourceOffsetSec: prevOffsetSec,
      sourceTotalDurationSec: totalSourceSec,
    }
    const rightClip: Clip = {
      ...clip,
      id: idFactory(),
      startTick: safeSplit,
      durationTicks: rightDurationTicks,
      ...(hasDurationSec ? { durationSec: rightSourceSec } : {}),
      sourceOffsetSec: prevOffsetSec + cutSourceSec,
      sourceTotalDurationSec: totalSourceSec,
    }
    return [leftClip, rightClip]
  }

  if (clip.kind === 'midi') {
    const relCut = safeSplit - clip.startTick
    const sourceNotes = clip.notes ?? []
    const leftNotes: MidiNote[] = []
    const rightNotes: MidiNote[] = []

    for (const note of sourceNotes) {
      const noteStart = note.startTick
      const noteEnd = note.startTick + note.durationTicks
      if (noteStart < relCut) {
        const trimmedDur = Math.min(note.durationTicks, relCut - noteStart)
        if (trimmedDur > 0) {
          leftNotes.push({
            ...note,
            durationTicks: trimmedDur,
          })
        }
        if (noteEnd > relCut) {
          const rightDur = Math.min(noteEnd - relCut, rightDurationTicks)
          if (rightDur > 0) {
            rightNotes.push({
              ...note,
              id: idFactory(),
              startTick: 0,
              durationTicks: rightDur,
            })
          }
        }
      } else if (noteStart < effectiveDuration) {
        const shiftedStart = noteStart - relCut
        const maxDur = rightDurationTicks - shiftedStart
        const clampedDur = Math.min(note.durationTicks, maxDur)
        if (clampedDur > 0) {
          rightNotes.push({
            ...note,
            id: idFactory(),
            startTick: shiftedStart,
            durationTicks: clampedDur,
          })
        }
      }
    }

    const leftClip: Clip = {
      ...clip,
      durationTicks: leftDurationTicks,
      notes: leftNotes,
    }
    const rightClip: Clip = {
      ...clip,
      id: idFactory(),
      startTick: safeSplit,
      durationTicks: rightDurationTicks,
      notes: rightNotes,
    }
    return [leftClip, rightClip]
  }

  // Pattern clip
  const leftClip: Clip = {
    ...clip,
    durationTicks: leftDurationTicks,
    ...(clip.pattern ? { pattern: cloneStepPattern(clip.pattern) } : {}),
  }
  const rightClip: Clip = {
    ...clip,
    id: idFactory(),
    startTick: safeSplit,
    durationTicks: rightDurationTicks,
    ...(clip.pattern ? { pattern: cloneStepPattern(clip.pattern) } : {}),
  }
  return [leftClip, rightClip]
}

/**
 * Clamp a clip's startTick safely inside [0, MAX_PROJECT_TICKS - effectiveDuration].
 */
export function moveClipToTick(clip: Clip, nextStartTick: Tick, bpm: number): Clip {
  if (!Number.isFinite(nextStartTick)) {
    return clip
  }
  const effectiveDuration = getEffectiveClipDurationTicks(clip, clampBpm(bpm))
  const maxStart = Math.max(0, MAX_PROJECT_TICKS - effectiveDuration)
  const clampedStart = Math.min(maxStart, Math.max(0, Math.floor(nextStartTick)))
  if (clampedStart === clip.startTick) {
    return clip
  }
  return {
    ...clip,
    startTick: clampedStart,
  }
}

/**
 * Deep-clone a clip for pasting at targetStartTick with fresh clip and note IDs.
 */
export function cloneClipForPaste(
  sourceClip: Clip,
  targetStartTick: Tick,
  idFactory: () => string,
  bpm = 120,
): Clip {
  const effectiveDuration = getEffectiveClipDurationTicks(sourceClip, clampBpm(bpm))
  const maxStart = Math.max(0, MAX_PROJECT_TICKS - Math.max(MIN_CLIP_TICKS, effectiveDuration))
  const safeStart = Number.isFinite(targetStartTick)
    ? Math.min(maxStart, Math.max(0, Math.floor(targetStartTick)))
    : 0

  return {
    id: idFactory(),
    kind: sourceClip.kind,
    name: sourceClip.name,
    startTick: safeStart,
    durationTicks: sourceClip.durationTicks,
    assetId: sourceClip.assetId,
    ...(sourceClip.pattern ? { pattern: cloneStepPattern(sourceClip.pattern) } : {}),
    ...(sourceClip.notes
      ? {
          notes: sourceClip.notes.map((note) => ({
            id: idFactory(),
            startTick: note.startTick,
            durationTicks: note.durationTicks,
            pitch: note.pitch,
            ...(note.velocity !== undefined ? { velocity: note.velocity } : {}),
          })),
        }
      : {}),
    ...(sourceClip.durationSec !== undefined ? { durationSec: sourceClip.durationSec } : {}),
    ...(sourceClip.sourceOffsetSec !== undefined
      ? { sourceOffsetSec: sourceClip.sourceOffsetSec }
      : {}),
    ...(sourceClip.sourceTotalDurationSec !== undefined
      ? { sourceTotalDurationSec: sourceClip.sourceTotalDurationSec }
      : {}),
    ...(sourceClip.recordedBpm !== undefined ? { recordedBpm: sourceClip.recordedBpm } : {}),
    ...(sourceClip.sourceBpm !== undefined ? { sourceBpm: sourceClip.sourceBpm } : {}),
  }
}
