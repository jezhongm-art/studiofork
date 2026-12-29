import { isTrackAudible } from '../domain/audible.ts'
import { clampClipFadeSec } from '../domain/clipEdit.ts'
import {
  clampBpm,
  getEffectiveClipDurationTicks,
  getTicksPerBar,
  getTicksPerBeat,
  TICKS_PER_SIXTEENTH,
  ticksToSeconds,
} from '../domain/timebase.ts'
import type { Project, Tick } from '../types/studio.ts'

export interface MetronomeEvent {
  readonly kind: 'metronome'
  readonly tick: Tick
  readonly offsetTicks: Tick
  readonly isAccent: boolean
}

export interface DrumScheduledEvent {
  readonly kind: 'drum'
  readonly trackId: string
  readonly clipId: string
  readonly tick: Tick
  readonly offsetTicks: Tick
  readonly rowId: string
  readonly rowLabel: string
  readonly stepIndex: number
}

export interface MidiScheduledEvent {
  readonly kind: 'midi'
  readonly trackId: string
  readonly clipId: string
  readonly tick: Tick
  readonly offsetTicks: Tick
  readonly pitch: number
  readonly durationTicks: Tick
  readonly velocity: number
}

export interface AudioScheduledEvent {
  readonly kind: 'audio'
  readonly trackId: string
  readonly clipId: string
  readonly assetId: string
  readonly tick: Tick
  readonly offsetTicks: Tick
  readonly audioOffsetSec: number
  readonly remainingDurationSec: number
  readonly playbackRate: number
  readonly clipElapsedSec: number
  readonly clipTotalDurationSec: number
  readonly fadeInSec: number
  readonly fadeOutSec: number
}

export type ScheduledEvent =
  | MetronomeEvent
  | DrumScheduledEvent
  | MidiScheduledEvent
  | AudioScheduledEvent

export interface ScheduleWindowOptions {
  readonly bpm: number
  readonly metronomeEnabled: boolean
  readonly isRecording?: boolean
  readonly includeMidClipAudio?: boolean
}

export interface WindowSegment {
  readonly startTick: Tick
  readonly endTick: Tick
  readonly baseOffsetTicks: Tick
  readonly includeMidClip: boolean
}

export function splitWindowSegments(
  project: Project,
  windowStartTick: Tick,
  windowEndTick: Tick,
  isRecording: boolean,
  includeMidClipAudio: boolean,
): WindowSegment[] {
  const start = Math.max(0, windowStartTick)
  const end = Math.max(start, windowEndTick)
  if (end <= start) {
    return []
  }

  const { loop } = project
  const loopActive = loop.enabled && !isRecording && loop.endTick > loop.startTick
  if (!loopActive) {
    return [
      {
        startTick: start,
        endTick: end,
        baseOffsetTicks: 0,
        includeMidClip: includeMidClipAudio,
      },
    ]
  }

  const loopLength = loop.endTick - loop.startTick
  const segments: WindowSegment[] = []
  let cursor = start
  let emittedOffset = 0
  let firstSegment = true

  while (cursor < end) {
    const remaining = end - cursor
    if (cursor < loop.startTick) {
      const segEnd = Math.min(end, loop.startTick)
      segments.push({
        startTick: cursor,
        endTick: segEnd,
        baseOffsetTicks: emittedOffset,
        includeMidClip: firstSegment && includeMidClipAudio,
      })
      emittedOffset += segEnd - cursor
      cursor = segEnd
      firstSegment = false
      continue
    }

    const wrappedPos =
      cursor >= loop.endTick
        ? loop.startTick + ((cursor - loop.startTick) % loopLength)
        : cursor
    const distToLoopEnd = loop.endTick - wrappedPos
    const take = Math.min(remaining, distToLoopEnd)
    const isWrappedEntry = !firstSegment && wrappedPos === loop.startTick

    segments.push({
      startTick: wrappedPos,
      endTick: wrappedPos + take,
      baseOffsetTicks: emittedOffset,
      includeMidClip: (firstSegment && includeMidClipAudio) || isWrappedEntry,
    })

    emittedOffset += take
    cursor += take
    firstSegment = false
  }

  return segments
}

/**
 * Pure lookahead event extractor covering [windowStartTick, windowEndTick).
 * Handles metronome beat accents, multi-bar 16-step drum loops, MIDI notes,
 * audio clip mid-seek / playbackRate scaling, loop wraps, and audibility filtering.
 */
export function collectScheduledEvents(
  project: Project,
  windowStartTick: Tick,
  windowEndTick: Tick,
  options: ScheduleWindowOptions,
): ScheduledEvent[] {
  const bpm = clampBpm(options.bpm)
  const isRecording = options.isRecording === true
  const includeMidClipAudio = options.includeMidClipAudio === true
  const segments = splitWindowSegments(
    project,
    windowStartTick,
    windowEndTick,
    isRecording,
    includeMidClipAudio,
  )
  if (segments.length === 0) {
    return []
  }

  const loopActive =
    project.loop.enabled && !isRecording && project.loop.endTick > project.loop.startTick
  const ticksPerBeat = getTicksPerBeat(project.timeSignature)
  const ticksPerBar = getTicksPerBar(project.timeSignature)
  const audibleTracks = project.tracks.filter((track) => isTrackAudible(track, project.tracks))
  const events: ScheduledEvent[] = []

  for (const seg of segments) {
    const segStart = seg.startTick
    const segEnd = seg.endTick

    // Metronome beats
    if (options.metronomeEnabled) {
      const firstBeatIndex = Math.ceil(segStart / ticksPerBeat)
      for (let beatTick = firstBeatIndex * ticksPerBeat; beatTick < segEnd; beatTick += ticksPerBeat) {
        events.push({
          kind: 'metronome',
          tick: beatTick,
          offsetTicks: seg.baseOffsetTicks + (beatTick - segStart),
          isAccent: beatTick % ticksPerBar === 0,
        })
      }
    }

    for (const track of audibleTracks) {
      for (const clip of track.clips) {
        const clipStart = clip.startTick
        const clipDuration = getEffectiveClipDurationTicks(clip, bpm)
        const clipEnd = clipStart + clipDuration
        if (clipEnd <= segStart || clipStart >= segEnd) {
          continue
        }

        if (clip.kind === 'pattern' && clip.pattern) {
          const stepsPerBar = clip.pattern.stepsPerBar
          const overlapStart = Math.max(segStart, clipStart)
          const overlapEnd = Math.min(segEnd, clipEnd)
          const firstStepNum = Math.ceil((overlapStart - clipStart) / TICKS_PER_SIXTEENTH)
          for (let stepNum = firstStepNum; ; stepNum++) {
            const tick = clipStart + stepNum * TICKS_PER_SIXTEENTH
            if (tick >= overlapEnd) {
              break
            }
            const stepIndex = ((stepNum % stepsPerBar) + stepsPerBar) % stepsPerBar
            for (const row of clip.pattern.rows) {
              if (row.steps[stepIndex]) {
                events.push({
                  kind: 'drum',
                  trackId: track.id,
                  clipId: clip.id,
                  tick,
                  offsetTicks: seg.baseOffsetTicks + (tick - segStart),
                  rowId: row.id,
                  rowLabel: row.label,
                  stepIndex,
                })
              }
            }
          }
          continue
        }

        if (clip.kind === 'midi' && clip.notes) {
          const trimStart =
            typeof clip.trimStartTicks === 'number' &&
            Number.isFinite(clip.trimStartTicks) &&
            clip.trimStartTicks > 0
              ? Math.floor(clip.trimStartTicks)
              : 0
          for (const note of clip.notes) {
            const relStart = note.startTick - trimStart
            if (relStart < 0 || relStart >= clipDuration) {
              continue
            }
            const noteTick = clipStart + relStart
            if (noteTick < segStart || noteTick >= segEnd || noteTick >= clipEnd) {
              continue
            }
            const maxDur = clipEnd - noteTick
            const durationTicks = Math.min(note.durationTicks, maxDur)
            if (durationTicks <= 0) {
              continue
            }
            events.push({
              kind: 'midi',
              trackId: track.id,
              clipId: clip.id,
              tick: noteTick,
              offsetTicks: seg.baseOffsetTicks + (noteTick - segStart),
              pitch: note.pitch,
              durationTicks,
              velocity: note.velocity ?? 0.8,
            })
          }
          continue
        }

        if (clip.kind === 'audio' && clip.assetId) {
          const isStartInSegment = clipStart >= segStart && clipStart < segEnd
          const isMidClipEntry = seg.includeMidClip && clipStart < segStart && segStart < clipEnd
          if (!isStartInSegment && !isMidClipEntry) {
            continue
          }

          const triggerTick = isStartInSegment ? clipStart : segStart
          const effectiveEnd =
            loopActive && triggerTick < project.loop.endTick
              ? Math.min(clipEnd, project.loop.endTick)
              : clipEnd
          const remainingTicks = Math.max(0, effectiveEnd - triggerTick)
          if (remainingTicks <= 0) {
            continue
          }

          const playbackRate =
            typeof clip.sourceBpm === 'number' && clip.sourceBpm > 0
              ? bpm / clip.sourceBpm
              : 1.0
          const elapsedTimelineTicks = Math.max(0, triggerTick - clipStart)
          const baseSourceOffsetSec =
            typeof clip.sourceOffsetSec === 'number' &&
            Number.isFinite(clip.sourceOffsetSec) &&
            clip.sourceOffsetSec > 0
              ? clip.sourceOffsetSec
              : 0
          const elapsedTimelineSec = ticksToSeconds(elapsedTimelineTicks, bpm)
          const clipTotalDurationSec = ticksToSeconds(clipDuration, bpm)
          const audioOffsetSec = baseSourceOffsetSec + elapsedTimelineSec * playbackRate
          const remainingDurationSec = ticksToSeconds(remainingTicks, bpm)

          events.push({
            kind: 'audio',
            trackId: track.id,
            clipId: clip.id,
            assetId: clip.assetId,
            tick: triggerTick,
            offsetTicks: seg.baseOffsetTicks + (triggerTick - segStart),
            audioOffsetSec,
            remainingDurationSec,
            playbackRate,
            clipElapsedSec: elapsedTimelineSec,
            clipTotalDurationSec,
            fadeInSec: clampClipFadeSec(clip.fadeInSec, clipTotalDurationSec),
            fadeOutSec: clampClipFadeSec(clip.fadeOutSec, clipTotalDurationSec),
          })
        }
      }
    }
  }

  return events
}
