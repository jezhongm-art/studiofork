import { clampBpm, ticksToSeconds } from './timebase.ts'
import { createId } from './uuid.ts'
import {
  MAX_PROJECT_TICKS,
  type AutomationLane,
  type AutomationLaneKind,
  type AutomationPoint,
  type Tick,
  type Track,
  type TrackAutomation,
} from '../types/studio.ts'

export const MAX_AUTOMATION_POINTS = 128 as const
export const AUTOMATION_LOOP_RAMP_SEC = 0.004 as const

export interface AutomationWindowSegment {
  readonly startTick: Tick
  readonly endTick: Tick
  readonly baseOffsetTicks: Tick
}

export interface AutomationRampOp {
  readonly kind: 'set' | 'linear'
  readonly timeSec: number
  readonly value: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function formatPan(pan: number): string {
  const safe = Number.isFinite(pan) ? Math.min(1, Math.max(-1, pan)) : 0
  const rounded = Math.round(safe * 100)
  if (rounded === 0) {
    return 'C'
  }
  return rounded < 0 ? `L${Math.abs(rounded)}` : `R${rounded}`
}

const METER_FLOOR_DB = -48

export function formatVolumeDb(volume: number): string {
  const safe = Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0
  if (safe <= 0.0001) {
    return '-∞ dB'
  }
  const db = 20 * Math.log10(safe)
  if (Math.abs(db) < 0.05) {
    return '0.0 dB'
  }
  return `${db.toFixed(1)} dB`
}

export function peakToMeterRatio(peak: number): number {
  if (!Number.isFinite(peak) || peak <= 0.0001) {
    return 0
  }
  const db = 20 * Math.log10(peak)
  return Math.min(1, Math.max(0, (db - METER_FLOOR_DB) / -METER_FLOOR_DB))
}

export function getDefaultAutomationValue(laneKind: AutomationLaneKind): number {
  return laneKind === 'volume' ? 1 : 0
}

export function clampAutomationValue(value: number, laneKind: AutomationLaneKind): number {
  const fallback = getDefaultAutomationValue(laneKind)
  if (!Number.isFinite(value)) {
    return fallback
  }
  const min = laneKind === 'volume' ? 0 : -1
  const max = 1
  const clamped = Math.min(max, Math.max(min, value))
  const rounded = Math.round(clamped * 100) / 100
  return Object.is(rounded, -0) ? 0 : rounded
}

export function clampAutomationTick(tick: number): Tick {
  if (!Number.isFinite(tick)) {
    return 0
  }
  return Math.min(MAX_PROJECT_TICKS, Math.max(0, Math.round(tick)))
}

export function sanitizeAutomationPoints(
  rawPoints: unknown,
  laneKind: AutomationLaneKind,
  idFactory: () => string = createId,
): AutomationPoint[] {
  if (!Array.isArray(rawPoints)) {
    return []
  }

  // Last-write-wins for duplicate ticks
  const byTick = new Map<Tick, AutomationPoint>()
  const usedIds = new Set<string>()

  for (const entry of rawPoints) {
    if (!isRecord(entry)) {
      continue
    }
    const { tick, value, id } = entry
    if (typeof tick !== 'number' || !Number.isFinite(tick)) {
      continue
    }
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      continue
    }
    const safeTick = clampAutomationTick(tick)
    const safeValue = clampAutomationValue(value, laneKind)
    let safeId =
      typeof id === 'string' && id.trim().length > 0 ? id.trim() : idFactory()
    if (usedIds.has(safeId)) {
      safeId = idFactory()
    }
    usedIds.add(safeId)
    byTick.set(safeTick, {
      id: safeId,
      tick: safeTick,
      value: safeValue,
    })
  }

  const sorted = Array.from(byTick.values()).sort((a, b) => a.tick - b.tick)
  return sorted.length > MAX_AUTOMATION_POINTS
    ? sorted.slice(0, MAX_AUTOMATION_POINTS)
    : sorted
}

export function sanitizeAutomationLane(
  raw: unknown,
  laneKind: AutomationLaneKind,
  idFactory: () => string = createId,
): AutomationLane | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  return {
    enabled: raw.enabled === true,
    points: sanitizeAutomationPoints(raw.points, laneKind, idFactory),
  }
}

export function sanitizeTrackAutomation(
  raw: unknown,
  idFactory: () => string = createId,
): TrackAutomation | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  const volume = sanitizeAutomationLane(raw.volume, 'volume', idFactory)
  const pan = sanitizeAutomationLane(raw.pan, 'pan', idFactory)
  if (!volume && !pan) {
    return undefined
  }
  return {
    ...(volume ? { volume } : {}),
    ...(pan ? { pan } : {}),
  }
}

export function isVolumeAutomationActive(track: Track): boolean {
  const lane = track.automation?.volume
  return lane?.enabled === true && lane.points.length > 0
}

export function isPanAutomationActive(track: Track): boolean {
  const lane = track.automation?.pan
  return lane?.enabled === true && lane.points.length > 0
}

export function upsertAutomationPointInLane(
  lane: AutomationLane | undefined,
  point: AutomationPoint,
  laneKind: AutomationLaneKind,
): AutomationLane {
  const safeTick = clampAutomationTick(point.tick)
  const safeValue = clampAutomationValue(point.value, laneKind)
  const safeId = point.id.trim().length > 0 ? point.id.trim() : createId()

  const currentPoints = lane?.points ?? []
  const filtered = currentPoints.filter(
    (item) => item.id !== safeId && item.tick !== safeTick,
  )

  // Guard 128-point cap when adding a genuinely new point (not updating/overwriting)
  if (filtered.length >= MAX_AUTOMATION_POINTS) {
    return lane ?? { enabled: false, points: [] }
  }

  const nextPoints: AutomationPoint[] = [
    ...filtered,
    { id: safeId, tick: safeTick, value: safeValue },
  ].sort((a, b) => a.tick - b.tick)

  const shouldAutoEnable = lane === undefined || currentPoints.length === 0
  return {
    enabled: shouldAutoEnable ? true : lane.enabled,
    points: nextPoints,
  }
}

export function deleteAutomationPointInLane(
  lane: AutomationLane | undefined,
  pointId: string,
): AutomationLane | undefined {
  if (!lane) {
    return undefined
  }
  const nextPoints = lane.points.filter((point) => point.id !== pointId)
  if (nextPoints.length === lane.points.length) {
    return lane
  }
  return {
    ...lane,
    points: nextPoints,
  }
}

/**
 * Evaluates piecewise-linear automation value at an arbitrary tick.
 * Clamps flat outside [first.tick, last.tick] and returns defaultValue for empty lanes.
 */
export function evaluateAutomation(
  points: readonly AutomationPoint[],
  tick: Tick,
  defaultValue: number,
): number {
  const len = points.length
  if (len === 0) {
    return defaultValue
  }
  if (len === 1 || tick <= points[0].tick) {
    return points[0].value
  }
  const last = points[len - 1]
  if (tick >= last.tick) {
    return last.value
  }

  // Binary search for largest index lo where points[lo].tick <= tick
  let lo = 0
  let hi = len - 1
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1
    if (points[mid].tick <= tick) {
      lo = mid
    } else {
      hi = mid
    }
  }
  const left = points[lo]
  const right = points[hi]
  const span = right.tick - left.tick
  if (span <= 0) {
    return right.value
  }
  const t = (tick - left.tick) / span
  return left.value + (right.value - left.value) * t
}

/**
 * Plans Safari-safe AudioParam automation ops (setValueAtTime / linearRampToValueAtTime)
 * across lookahead WindowSegments, inserting 4ms micro-ramps at loop wrap boundaries
 * while guaranteeing strictly non-decreasing timestamps (no time inversions even at 240 BPM).
 */
export function planAutomationRamps(
  lane: AutomationLane | undefined,
  laneKind: AutomationLaneKind,
  segments: readonly AutomationWindowSegment[],
  bpm: number,
  windowStartAudioSec: number,
): AutomationRampOp[] {
  if (!lane || !lane.enabled || lane.points.length === 0 || segments.length === 0) {
    return []
  }

  const safeBpm = clampBpm(bpm)
  const defaultValue = getDefaultAutomationValue(laneKind)
  const points = lane.points
  const ops: AutomationRampOp[] = []

  let lastEmittedTimeSec = -Infinity

  for (let segIdx = 0; segIdx < segments.length; segIdx++) {
    const seg = segments[segIdx]
    if (seg.endTick <= seg.startTick) {
      continue
    }

    const segStartSec = windowStartAudioSec + ticksToSeconds(seg.baseOffsetTicks, safeBpm)
    const segEndSec =
      segStartSec + ticksToSeconds(seg.endTick - seg.startTick, safeBpm)
    const startVal = evaluateAutomation(points, seg.startTick, defaultValue)
    const endVal = evaluateAutomation(points, seg.endTick, defaultValue)

    const isLoopWrap =
      segIdx > 0 && seg.startTick < segments[segIdx - 1].endTick

    let minPointTimeSec: number
    if (isLoopWrap) {
      const rampTargetSec = Math.min(segEndSec, segStartSec + AUTOMATION_LOOP_RAMP_SEC)
      const clampedTarget = Math.max(lastEmittedTimeSec, rampTargetSec)
      ops.push({
        kind: 'linear',
        timeSec: clampedTarget,
        value: startVal,
      })
      lastEmittedTimeSec = clampedTarget
      minPointTimeSec = clampedTarget
    } else {
      const anchorSec = Math.max(lastEmittedTimeSec, segStartSec)
      ops.push({
        kind: 'set',
        timeSec: anchorSec,
        value: startVal,
      })
      lastEmittedTimeSec = anchorSec
      minPointTimeSec = anchorSec
    }

    // Emit interior points strictly inside (seg.startTick, seg.endTick) and after minPointTimeSec
    for (const pt of points) {
      if (pt.tick <= seg.startTick) {
        continue
      }
      if (pt.tick >= seg.endTick) {
        break
      }
      const ptTimeSec = segStartSec + ticksToSeconds(pt.tick - seg.startTick, safeBpm)
      if (ptTimeSec <= minPointTimeSec || ptTimeSec >= segEndSec) {
        continue
      }
      ops.push({
        kind: 'linear',
        timeSec: ptTimeSec,
        value: pt.value,
      })
      lastEmittedTimeSec = ptTimeSec
      minPointTimeSec = ptTimeSec
    }

    if (segEndSec > minPointTimeSec) {
      ops.push({
        kind: 'linear',
        timeSec: segEndSec,
        value: endVal,
      })
      lastEmittedTimeSec = segEndSec
    }
  }

  return ops
}
