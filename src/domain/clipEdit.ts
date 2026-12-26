import {
  MAX_CLIP_FADE_SEC,
  MAX_PROJECT_TICKS,
  MIN_CLIP_TICKS,
  PPQ,
  type Clip,
  type MidiNote,
  type StepPattern,
  type Tick,
  type TimeSignature,
} from '../types/studio.ts'
import {
  clampBpm,
  getEffectiveClipDurationTicks,
  getTicksPerBeat,
  ticksToSeconds,
} from './timebase.ts'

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

export function clampClipFadeSec(value: unknown, maxDurationSec?: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return 0
  }
  const upper =
    typeof maxDurationSec === 'number' && Number.isFinite(maxDurationSec) && maxDurationSec >= 0
      ? Math.min(MAX_CLIP_FADE_SEC, maxDurationSec)
      : MAX_CLIP_FADE_SEC
  const clamped = Math.min(upper, Math.max(0, value))
  return Math.round(clamped * 1000) / 1000
}

export function normalizeClipFades(
  fadeInSec: number,
  fadeOutSec: number,
  clipDurationSec: number,
  priority: 'in' | 'out' | 'both' = 'both',
): { readonly fadeInSec: number; readonly fadeOutSec: number } {
  const safeDur =
    Number.isFinite(clipDurationSec) && clipDurationSec > 0 ? clipDurationSec : 0
  if (safeDur <= 0) {
    return { fadeInSec: 0, fadeOutSec: 0 }
  }
  let nextIn = clampClipFadeSec(fadeInSec, safeDur)
  let nextOut = clampClipFadeSec(fadeOutSec, safeDur)
  if (nextIn + nextOut > safeDur) {
    if (priority === 'in') {
      nextOut = clampClipFadeSec(Math.max(0, safeDur - nextIn), safeDur)
    } else if (priority === 'out') {
      nextIn = clampClipFadeSec(Math.max(0, safeDur - nextOut), safeDur)
    } else {
      const scale = safeDur / (nextIn + nextOut)
      nextIn = Math.floor(nextIn * scale * 1000) / 1000
      nextOut = Math.floor(nextOut * scale * 1000) / 1000
    }
  }
  return { fadeInSec: nextIn, fadeOutSec: nextOut }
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

    const leftTimelineSec = ticksToSeconds(leftDurationTicks, safeBpm)
    const rightTimelineSec = ticksToSeconds(rightDurationTicks, safeBpm)
    const inheritedFadeIn = clampClipFadeSec(clip.fadeInSec, leftTimelineSec)
    const inheritedFadeOut = clampClipFadeSec(clip.fadeOutSec, rightTimelineSec)
    const { fadeInSec: _origFadeIn, fadeOutSec: _origFadeOut, ...clipWithoutFades } = clip
    void _origFadeIn
    void _origFadeOut

    const leftClip: Clip = {
      ...clipWithoutFades,
      durationTicks: leftDurationTicks,
      ...(hasDurationSec ? { durationSec: Math.max(0.001, cutSourceSec) } : {}),
      sourceOffsetSec: prevOffsetSec,
      sourceTotalDurationSec: totalSourceSec,
      ...(inheritedFadeIn > 0 ? { fadeInSec: inheritedFadeIn } : {}),
    }
    const rightClip: Clip = {
      ...clipWithoutFades,
      id: idFactory(),
      startTick: safeSplit,
      durationTicks: rightDurationTicks,
      ...(hasDurationSec ? { durationSec: rightSourceSec } : {}),
      sourceOffsetSec: prevOffsetSec + cutSourceSec,
      sourceTotalDurationSec: totalSourceSec,
      ...(inheritedFadeOut > 0 ? { fadeOutSec: inheritedFadeOut } : {}),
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
    ...(sourceClip.fadeInSec !== undefined && sourceClip.fadeInSec > 0
      ? { fadeInSec: clampClipFadeSec(sourceClip.fadeInSec) }
      : {}),
    ...(sourceClip.fadeOutSec !== undefined && sourceClip.fadeOutSec > 0
      ? { fadeOutSec: clampClipFadeSec(sourceClip.fadeOutSec) }
      : {}),
  }
}

export interface SiblingClipRange {
  readonly startTick: Tick
  readonly endTick: Tick
}

export type MagneticSnapKind = 'none' | 'playhead' | 'clip-edge' | 'grid'

export interface MagneticDragOptions {
  readonly rawTick: Tick
  readonly effectiveDurationTicks: Tick
  readonly pxPerBeat: number
  readonly playheadTick: Tick
  readonly siblingClips: readonly SiblingClipRange[]
  readonly timeSignature?: TimeSignature
  readonly magneticEnabled: boolean
}

export interface MagneticDragResult {
  readonly tick: Tick
  readonly snappedKind: MagneticSnapKind
  readonly guideTick: Tick | null
}

const MAGNET_PLAYHEAD_THRESHOLD_PX = 10
const MAGNET_CLIP_EDGE_THRESHOLD_PX = 8
const MAGNET_GRID_THRESHOLD_PX = 5

/**
 * Compute pixel-precise clip drag target tick with prioritized light magnetic snapping:
 * 1) Playhead (±10px, left or right clip edge)
 * 2) Same-track sibling clip edges (±8px, abutting or aligned)
 * 3) Bar / beat grid (±5px)
 * Outside magnetic thresholds or when magneticEnabled === false, returns unclamped-to-grid raw tick.
 */
export function computeMagneticDragTick(options: MagneticDragOptions): MagneticDragResult {
  const effectiveDuration =
    Number.isFinite(options.effectiveDurationTicks) && options.effectiveDurationTicks > 0
      ? Math.floor(options.effectiveDurationTicks)
      : 0
  const maxStart = Math.max(0, MAX_PROJECT_TICKS - effectiveDuration)
  const clampedRaw = Number.isFinite(options.rawTick)
    ? Math.min(maxStart, Math.max(0, Math.round(options.rawTick)))
    : 0

  if (
    !options.magneticEnabled ||
    !Number.isFinite(options.pxPerBeat) ||
    options.pxPerBeat <= 0
  ) {
    return {
      tick: clampedRaw,
      snappedKind: 'none',
      guideTick: null,
    }
  }

  const ticksPerPx = PPQ / options.pxPerBeat

  // Priority 1: Playhead (±10px) — snap clip left edge or right edge to playheadTick
  if (Number.isFinite(options.playheadTick)) {
    const playheadTol = MAGNET_PLAYHEAD_THRESHOLD_PX * ticksPerPx
    const safePlayhead = Math.min(MAX_PROJECT_TICKS, Math.max(0, Math.round(options.playheadTick)))
    let bestPlayheadStart: Tick | null = null
    let bestPlayheadDist = Infinity

    if (safePlayhead >= 0 && safePlayhead <= maxStart) {
      const distLeft = Math.abs(clampedRaw - safePlayhead)
      if (distLeft <= playheadTol && distLeft < bestPlayheadDist) {
        bestPlayheadDist = distLeft
        bestPlayheadStart = safePlayhead
      }
    }

    const rightAlignStart = safePlayhead - effectiveDuration
    if (effectiveDuration > 0 && rightAlignStart >= 0 && rightAlignStart <= maxStart) {
      const distRight = Math.abs(clampedRaw - rightAlignStart)
      if (distRight <= playheadTol && distRight < bestPlayheadDist) {
        bestPlayheadDist = distRight
        bestPlayheadStart = rightAlignStart
      }
    }

    if (bestPlayheadStart !== null) {
      return {
        tick: bestPlayheadStart,
        snappedKind: 'playhead',
        guideTick: safePlayhead,
      }
    }
  }

  // Priority 2: Same-track sibling clip edges (±8px)
  if (options.siblingClips.length > 0) {
    const clipEdgeTol = MAGNET_CLIP_EDGE_THRESHOLD_PX * ticksPerPx
    let bestSiblingStart: Tick | null = null
    let bestSiblingGuide: Tick | null = null
    let bestSiblingDist = Infinity

    for (const sibling of options.siblingClips) {
      if (!Number.isFinite(sibling.startTick) || !Number.isFinite(sibling.endTick)) {
        continue
      }
      const sibStart = Math.max(0, Math.round(sibling.startTick))
      const sibEnd = Math.max(sibStart, Math.round(sibling.endTick))

      const candidates: readonly { readonly start: Tick; readonly guide: Tick }[] = [
        // Our left edge abuts sibling's right edge
        { start: sibEnd, guide: sibEnd },
        // Our right edge abuts sibling's left edge
        { start: sibStart - effectiveDuration, guide: sibStart },
        // Our left edge aligns with sibling's left edge
        { start: sibStart, guide: sibStart },
        // Our right edge aligns with sibling's right edge
        { start: sibEnd - effectiveDuration, guide: sibEnd },
      ]

      for (const candidate of candidates) {
        if (candidate.start < 0 || candidate.start > maxStart) {
          continue
        }
        const dist = Math.abs(clampedRaw - candidate.start)
        if (dist <= clipEdgeTol && dist < bestSiblingDist) {
          bestSiblingDist = dist
          bestSiblingStart = candidate.start
          bestSiblingGuide = candidate.guide
        }
      }
    }

    if (bestSiblingStart !== null && bestSiblingGuide !== null) {
      return {
        tick: bestSiblingStart,
        snappedKind: 'clip-edge',
        guideTick: bestSiblingGuide,
      }
    }
  }

  // Priority 3: Bar / beat grid (±5px) — bar lines are multiples of ticksPerBeat
  const ticksPerBeat = getTicksPerBeat(options.timeSignature)
  if (ticksPerBeat > 0) {
    const gridTol = MAGNET_GRID_THRESHOLD_PX * ticksPerPx
    const nearestBeat = Math.round(clampedRaw / ticksPerBeat) * ticksPerBeat
    if (nearestBeat >= 0 && nearestBeat <= maxStart) {
      const distGrid = Math.abs(clampedRaw - nearestBeat)
      if (distGrid <= gridTol) {
        return {
          tick: nearestBeat,
          snappedKind: 'grid',
          guideTick: nearestBeat,
        }
      }
    }
  }

  return {
    tick: clampedRaw,
    snappedKind: 'none',
    guideTick: null,
  }
}
