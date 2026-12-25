import {
  MAX_PROJECT_TICKS,
  MIN_CLIP_TICKS,
  PPQ,
  type Clip,
  type LoopRange,
  type Tick,
  type TimeSignature,
} from '../types/studio.ts'

export const MIN_BPM = 40 as const
export const MAX_BPM = 240 as const
export const TICKS_PER_BAR = (4 * PPQ) as number
export const TICKS_PER_SIXTEENTH = (PPQ / 4) as number

export const DEFAULT_TIME_SIGNATURE: TimeSignature = { numerator: 4, denominator: 4 }

export const SUPPORTED_TIME_SIGNATURES: readonly TimeSignature[] = [
  { numerator: 4, denominator: 4 },
  { numerator: 3, denominator: 4 },
  { numerator: 6, denominator: 8 },
  { numerator: 2, denominator: 4 },
  { numerator: 5, denominator: 4 },
  { numerator: 7, denominator: 8 },
] as const

export function isSupportedTimeSignature(ts: unknown): ts is TimeSignature {
  if (typeof ts !== 'object' || ts === null) {
    return false
  }
  const candidate = ts as { readonly numerator?: unknown; readonly denominator?: unknown }
  return SUPPORTED_TIME_SIGNATURES.some(
    (supported) =>
      supported.numerator === candidate.numerator &&
      supported.denominator === candidate.denominator,
  )
}

export function sanitizeTimeSignature(ts: unknown): TimeSignature {
  if (isSupportedTimeSignature(ts)) {
    return { numerator: ts.numerator, denominator: ts.denominator }
  }
  return { ...DEFAULT_TIME_SIGNATURE }
}

export function getTicksPerBeat(ts?: TimeSignature): number {
  const denominator = ts && ts.denominator > 0 ? ts.denominator : 4
  return Math.round(PPQ * (4 / denominator))
}

export function getTicksPerBar(ts?: TimeSignature): number {
  const numerator = ts && ts.numerator > 0 ? ts.numerator : 4
  return getTicksPerBeat(ts) * numerator
}

export function getStepsPerBar(ts?: TimeSignature): number {
  return Math.max(4, Math.round(getTicksPerBar(ts) / TICKS_PER_SIXTEENTH))
}

export function assertValidTick(tick: number): Tick {
  if (!Number.isFinite(tick) || !Number.isInteger(tick) || tick < 0) {
    throw new RangeError(`Invalid tick value: ${String(tick)}`)
  }
  return tick
}

export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) {
    return 120
  }
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)))
}

export function clampTick(tick: number): Tick {
  if (!Number.isFinite(tick)) {
    return 0
  }
  return Math.min(MAX_PROJECT_TICKS, Math.max(0, Math.floor(tick)))
}

export function ticksToSeconds(ticks: Tick, bpm: number): number {
  const safeTick = clampTick(ticks)
  const safeBpm = clampBpm(bpm)
  return (safeTick / PPQ) * (60 / safeBpm)
}

export function secondsToTicks(seconds: number, bpm: number): Tick {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return 0
  }
  const safeBpm = clampBpm(bpm)
  return clampTick(Math.floor(((seconds * safeBpm) / 60) * PPQ))
}

/**
 * 1-based bar.beat.sixteenth respecting the given time signature (defaults to 4/4).
 */
export function ticksToBarBeatTick(ticks: Tick, ts?: TimeSignature): string {
  const safeTick = clampTick(ticks)
  const ticksPerBeat = getTicksPerBeat(ts)
  const ticksPerBar = getTicksPerBar(ts)
  const bar = Math.floor(safeTick / ticksPerBar) + 1
  const beat = Math.floor((safeTick % ticksPerBar) / ticksPerBeat) + 1
  const sixteenth = Math.floor((safeTick % ticksPerBeat) / TICKS_PER_SIXTEENTH) + 1
  return `${bar}.${beat}.${sixteenth}`
}

export function formatTimecode(ticks: Tick, bpm: number): string {
  const totalSeconds = Math.max(0, Math.floor(ticksToSeconds(ticks, bpm)))
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0')
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

export function ticksToPx(ticks: Tick, pxPerBeat: number): number {
  const safeTick = Math.max(0, Number.isFinite(ticks) ? ticks : 0)
  return (safeTick / PPQ) * pxPerBeat
}

export function pxToTicks(px: number, pxPerBeat: number): Tick {
  if (!Number.isFinite(px) || !Number.isFinite(pxPerBeat) || pxPerBeat <= 0 || px <= 0) {
    return 0
  }
  return clampTick(Math.floor((px / pxPerBeat) * PPQ))
}

export function snapTicks(ticks: Tick, gridTicks: Tick): Tick {
  const safeTick = Math.max(0, Number.isFinite(ticks) ? ticks : 0)
  if (!Number.isFinite(gridTicks) || gridTicks <= 0) {
    return clampTick(Math.round(safeTick))
  }
  return clampTick(Math.round(safeTick / gridTicks) * gridTicks)
}

export function wrapLoopTick(tick: Tick, loop: LoopRange): Tick {
  const safeTick = Math.max(0, Math.floor(Number.isFinite(tick) ? tick : 0))
  if (!loop.enabled || loop.endTick <= loop.startTick || safeTick < loop.endTick) {
    return safeTick
  }
  const loopLength = loop.endTick - loop.startTick
  return loop.startTick + ((safeTick - loop.startTick) % loopLength)
}

export function rebaseAnchor(
  anchorTick: Tick,
  anchorPerfMs: number,
  nowMs: number,
  currentBpm: number,
): { readonly anchorTick: Tick; readonly anchorPerfMs: number } {
  const safeBpm = clampBpm(currentBpm)
  const elapsedSeconds = Math.max(0, (nowMs - anchorPerfMs) / 1000)
  const deltaTicks = Math.floor(elapsedSeconds * (safeBpm / 60) * PPQ)
  const nextTick = clampTick(Math.max(0, anchorTick) + deltaTicks)
  return {
    anchorTick: nextTick,
    anchorPerfMs: nowMs,
  }
}

/**
 * 録音クリップ (durationSec 保持かつ sourceBpm 未指定 = playbackRate 1.0 固定) は
 * 現在 BPM に応じて実秒数から描画・再生 tick 尺へ換算し、その他は durationTicks をそのまま返す。
 */
export function getEffectiveClipDurationTicks(clip: Clip, currentBpm: number): Tick {
  if (
    clip.kind === 'audio' &&
    typeof clip.durationSec === 'number' &&
    Number.isFinite(clip.durationSec) &&
    clip.durationSec > 0 &&
    clip.sourceBpm === undefined
  ) {
    return Math.max(MIN_CLIP_TICKS, secondsToTicks(clip.durationSec, currentBpm))
  }
  return clip.durationTicks
}

export function rebaseAudioAnchor(
  anchorTick: Tick,
  anchorAudioSec: number,
  nowAudioSec: number,
  currentBpm: number,
): { readonly anchorTick: Tick; readonly anchorAudioSec: number } {
  const safeBpm = clampBpm(currentBpm)
  const elapsedSeconds = Math.max(0, nowAudioSec - anchorAudioSec)
  const deltaTicks = Math.floor(elapsedSeconds * (safeBpm / 60) * PPQ)
  const nextTick = clampTick(Math.max(0, anchorTick) + deltaTicks)
  return {
    anchorTick: nextTick,
    anchorAudioSec: nowAudioSec,
  }
}
