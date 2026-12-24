import { Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, type PointerEvent } from 'react'
import {
  clampAutomationTick,
  clampAutomationValue,
  formatPan,
  getDefaultAutomationValue,
  MAX_AUTOMATION_POINTS,
} from '../../domain/automation.ts'
import { pxToTicks, snapTicks, TICKS_PER_SIXTEENTH, ticksToPx } from '../../domain/timebase.ts'
import { createId } from '../../domain/uuid.ts'
import type {
  AutomationLaneKind,
  AutomationPoint,
  Tick,
  Track,
} from '../../types/studio.ts'
import styles from './AutomationOverlay.module.css'

interface AutomationOverlayProps {
  readonly track: Track
  readonly totalTicks: Tick
  readonly timelineWidthPx: number
  readonly pxPerBeat: number
  readonly isEditing: boolean
  readonly activeLane: AutomationLaneKind
  readonly selectedPointId: string | null
  readonly isReadOnly: boolean
  readonly isInputLocked: boolean
  readonly onSelectLane: (lane: AutomationLaneKind) => void
  readonly onToggleEnabled: (lane: AutomationLaneKind, enabled: boolean) => void
  readonly onUpsertPoint: (lane: AutomationLaneKind, point: AutomationPoint) => void
  readonly onSelectPoint: (pointId: string | null) => void
  readonly onDeletePoint: (lane: AutomationLaneKind, pointId: string) => void
  readonly onClose: () => void
}

const LANE_HEIGHT = 56
const PAD_Y = 7
const INNER_HEIGHT = LANE_HEIGHT - PAD_Y * 2

function valueToY(value: number, lane: AutomationLaneKind): number {
  const norm = lane === 'volume' ? value : (value + 1) / 2
  const clamped = Math.min(1, Math.max(0, norm))
  return PAD_Y + (1 - clamped) * INNER_HEIGHT
}

function clientYToValue(clientY: number, rect: DOMRect, lane: AutomationLaneKind): number {
  const relY = clientY - rect.top
  const usable = Math.max(1, rect.height - PAD_Y * 2)
  const norm = 1 - Math.min(1, Math.max(0, (relY - PAD_Y) / usable))
  const raw = lane === 'volume' ? norm : norm * 2 - 1
  return clampAutomationValue(raw, lane)
}

function buildPolylinePoints(
  points: readonly AutomationPoint[],
  lane: AutomationLaneKind,
  pxPerBeat: number,
  widthPx: number,
): string {
  if (points.length === 0) {
    const y = valueToY(getDefaultAutomationValue(lane), lane)
    return `0,${y.toFixed(1)} ${widthPx.toFixed(1)},${y.toFixed(1)}`
  }
  const coords: string[] = []
  const first = points[0]
  const firstY = valueToY(first.value, lane)
  if (first.tick > 0) {
    coords.push(`0,${firstY.toFixed(1)}`)
  }
  for (const pt of points) {
    const x = ticksToPx(pt.tick, pxPerBeat)
    const y = valueToY(pt.value, lane)
    coords.push(`${x.toFixed(1)},${y.toFixed(1)}`)
  }
  const last = points[points.length - 1]
  const lastX = ticksToPx(last.tick, pxPerBeat)
  const lastY = valueToY(last.value, lane)
  if (lastX < widthPx) {
    coords.push(`${widthPx.toFixed(1)},${lastY.toFixed(1)}`)
  }
  return coords.join(' ')
}

interface DragState {
  readonly pointerId: number
  readonly pointId: string
  readonly lane: AutomationLaneKind
  currentTick: Tick
  currentValue: number
  moved: boolean
}

export function AutomationOverlay({
  track,
  totalTicks,
  timelineWidthPx,
  pxPerBeat,
  isEditing,
  activeLane,
  selectedPointId,
  isReadOnly,
  isInputLocked,
  onSelectLane,
  onToggleEnabled,
  onUpsertPoint,
  onSelectPoint,
  onDeletePoint,
  onClose,
}: AutomationOverlayProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const activePolylineRef = useRef<SVGPolylineElement>(null)
  const dragValueBadgeRef = useRef<HTMLSpanElement>(null)
  const circleRefs = useRef<Map<string, SVGCircleElement>>(new Map())
  const dragRef = useRef<DragState | null>(null)

  const volLane = track.automation?.volume
  const panLane = track.automation?.pan
  const editedLane = activeLane === 'volume' ? volLane : panLane
  const editedPoints = useMemo(() => editedLane?.points ?? [], [editedLane?.points])
  const editedEnabled = editedLane?.enabled === true

  const hasReadonlyVolume = !isEditing && volLane?.enabled === true && volLane.points.length > 0
  const hasReadonlyPan = !isEditing && panLane?.enabled === true && panLane.points.length > 0

  // Sync polyline directly when points or zoom change outside drag
  const editedPolylineStr = useMemo(
    () => buildPolylinePoints(editedPoints, activeLane, pxPerBeat, timelineWidthPx),
    [editedPoints, activeLane, pxPerBeat, timelineWidthPx],
  )

  const volReadonlyStr = useMemo(
    () =>
      hasReadonlyVolume && volLane
        ? buildPolylinePoints(volLane.points, 'volume', pxPerBeat, timelineWidthPx)
        : '',
    [hasReadonlyVolume, volLane, pxPerBeat, timelineWidthPx],
  )

  const panReadonlyStr = useMemo(
    () =>
      hasReadonlyPan && panLane
        ? buildPolylinePoints(panLane.points, 'pan', pxPerBeat, timelineWidthPx)
        : '',
    [hasReadonlyPan, panLane, pxPerBeat, timelineWidthPx],
  )

  // Clear drag ref if editing closes mid-drag
  useEffect(() => {
    if (!isEditing) {
      dragRef.current = null
    }
  }, [isEditing])

  const renderDragToDom = useCallback(
    (drag: DragState) => {
      const updated = editedPoints
        .map((pt) =>
          pt.id === drag.pointId
            ? { ...pt, tick: drag.currentTick, value: drag.currentValue }
            : pt,
        )
        .sort((a, b) => a.tick - b.tick)

      if (activePolylineRef.current) {
        activePolylineRef.current.setAttribute(
          'points',
          buildPolylinePoints(updated, drag.lane, pxPerBeat, timelineWidthPx),
        )
      }
      const circle = circleRefs.current.get(drag.pointId)
      if (circle) {
        circle.setAttribute('cx', ticksToPx(drag.currentTick, pxPerBeat).toFixed(1))
        circle.setAttribute('cy', valueToY(drag.currentValue, drag.lane).toFixed(1))
      }
      if (dragValueBadgeRef.current) {
        dragValueBadgeRef.current.textContent =
          drag.lane === 'volume'
            ? `${Math.round(drag.currentValue * 100)}%`
            : formatPan(drag.currentValue)
      }
    },
    [editedPoints, pxPerBeat, timelineWidthPx],
  )

  if (!isEditing && !hasReadonlyVolume && !hasReadonlyPan) {
    return null
  }

  if (!isEditing) {
    return (
      <div className={styles.overlayReadonly} aria-hidden="true">
        <svg
          className={styles.svg}
          width={timelineWidthPx}
          height={LANE_HEIGHT}
          viewBox={`0 0 ${timelineWidthPx} ${LANE_HEIGHT}`}
          preserveAspectRatio="none"
        >
          {hasReadonlyVolume && (
            <polyline
              points={volReadonlyStr}
              className={styles.volumeLineReadonly}
              vectorEffect="non-scaling-stroke"
            />
          )}
          {hasReadonlyPan && (
            <polyline
              points={panReadonlyStr}
              className={styles.panLineReadonly}
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
      </div>
    )
  }

  const canMutate = !isReadOnly && !isInputLocked

  const handlePointPointerDown = (
    event: PointerEvent<SVGCircleElement>,
    point: AutomationPoint,
  ) => {
    event.stopPropagation()
    onSelectPoint(point.id)
    if (!canMutate) {
      return
    }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // ignore if capture unsupported
    }
    dragRef.current = {
      pointerId: event.pointerId,
      pointId: point.id,
      lane: activeLane,
      currentTick: point.tick,
      currentValue: point.value,
      moved: false,
    }
  }

  const handlePointPointerMove = (event: PointerEvent<SVGCircleElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId || !svgRef.current) {
      return
    }
    event.stopPropagation()
    const rect = svgRef.current.getBoundingClientRect()
    const offsetX = Math.max(0, Math.min(rect.width, event.clientX - rect.left))
    const rawTick = pxToTicks(offsetX, pxPerBeat)
    const snapped = event.shiftKey ? rawTick : snapTicks(rawTick, TICKS_PER_SIXTEENTH)
    const nextTick = Math.min(totalTicks, clampAutomationTick(snapped))
    const nextValue = clientYToValue(event.clientY, rect, drag.lane)

    if (nextTick !== drag.currentTick || nextValue !== drag.currentValue) {
      drag.currentTick = nextTick
      drag.currentValue = nextValue
      drag.moved = true
      renderDragToDom(drag)
    }
  }

  const finishDrag = (event: PointerEvent<SVGCircleElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) {
      return
    }
    event.stopPropagation()
    dragRef.current = null
    try {
      event.currentTarget.releasePointerCapture(event.pointerId)
    } catch {
      // ignore
    }
    if (drag.moved) {
      onUpsertPoint(drag.lane, {
        id: drag.pointId,
        tick: drag.currentTick,
        value: drag.currentValue,
      })
    }
  }

  const handleSvgClick = (event: React.MouseEvent<SVGSVGElement>) => {
    event.stopPropagation()
    if (event.target !== svgRef.current) {
      return
    }
    if (!canMutate || !svgRef.current) {
      return
    }
    if (editedPoints.length >= MAX_AUTOMATION_POINTS) {
      return
    }
    const rect = svgRef.current.getBoundingClientRect()
    const offsetX = Math.max(0, Math.min(rect.width, event.clientX - rect.left))
    const rawTick = pxToTicks(offsetX, pxPerBeat)
    const snapped = event.shiftKey ? rawTick : snapTicks(rawTick, TICKS_PER_SIXTEENTH)
    const nextTick = Math.min(totalTicks, clampAutomationTick(snapped))
    const nextValue = clientYToValue(event.clientY, rect, activeLane)
    const newId = createId()
    onUpsertPoint(activeLane, {
      id: newId,
      tick: nextTick,
      value: nextValue,
    })
    onSelectPoint(newId)
  }

  const selectedPoint = editedPoints.find((pt) => pt.id === selectedPointId) ?? null
  const badgeText = selectedPoint
    ? activeLane === 'volume'
      ? `${Math.round(selectedPoint.value * 100)}%`
      : formatPan(selectedPoint.value)
    : activeLane === 'volume'
      ? 'Vol'
      : 'Pan'

  return (
    <div
      className={styles.overlayEditable}
      onClick={(e) => e.stopPropagation()}
      data-testid={`automation-overlay-${track.id}`}
    >
      <div className={styles.toolbar} role="toolbar" aria-label={`${track.name} オートメーション編集`}>
        <div className={styles.laneSwitch}>
          <button
            type="button"
            className={`${styles.toolBtn} ${activeLane === 'volume' ? styles.toolBtnActive : ''}`}
            onClick={() => onSelectLane('volume')}
            aria-pressed={activeLane === 'volume'}
          >
            Vol
          </button>
          <button
            type="button"
            className={`${styles.toolBtn} ${activeLane === 'pan' ? styles.toolBtnActive : ''}`}
            onClick={() => onSelectLane('pan')}
            aria-pressed={activeLane === 'pan'}
          >
            Pan
          </button>
        </div>

        <button
          type="button"
          className={`${styles.toolBtn} ${editedEnabled ? styles.toolBtnEnabled : ''}`}
          disabled={!canMutate}
          onClick={() => onToggleEnabled(activeLane, !editedEnabled)}
          aria-pressed={editedEnabled}
          aria-label={`${activeLane === 'volume' ? 'Volume' : 'Pan'} オートメーションを切替`}
        >
          {editedEnabled ? 'ON' : 'OFF'}
        </button>

        <span ref={dragValueBadgeRef} className={`${styles.valueBadge} tabular-nums`}>
          {badgeText}
        </span>

        <span className={`${styles.countBadge} tabular-nums`}>
          {editedPoints.length}/{MAX_AUTOMATION_POINTS}
        </span>

        {selectedPoint && (
          <button
            type="button"
            className={styles.deleteBtn}
            disabled={!canMutate}
            onClick={() => {
              onDeletePoint(activeLane, selectedPoint.id)
              onSelectPoint(null)
            }}
            title="選択ポイントを削除"
            aria-label="選択オートメーションポイントを削除"
          >
            <Trash2 size={12} aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          className={styles.closeBtn}
          onClick={onClose}
          title="オートメーション編集を閉じる"
          aria-label="オートメーション編集を閉じる"
        >
          <X size={12} aria-hidden="true" />
        </button>
      </div>

      <svg
        ref={svgRef}
        className={styles.svgInteractive}
        width={timelineWidthPx}
        height={LANE_HEIGHT}
        viewBox={`0 0 ${timelineWidthPx} ${LANE_HEIGHT}`}
        preserveAspectRatio="none"
        onClick={handleSvgClick}
        aria-label={`${track.name} ${activeLane === 'volume' ? 'Volume' : 'Pan'} オートメーションカーブ（クリックでポイント追加）`}
      >
        {activeLane === 'pan' && (
          <line
            x1={0}
            y1={LANE_HEIGHT / 2}
            x2={timelineWidthPx}
            y2={LANE_HEIGHT / 2}
            className={styles.centerGuide}
          />
        )}
        <polyline
          ref={activePolylineRef}
          points={editedPolylineStr}
          className={`${activeLane === 'volume' ? styles.volumeLine : styles.panLine} ${
            editedEnabled ? '' : styles.lineDisabled
          }`}
          vectorEffect="non-scaling-stroke"
        />
        {editedPoints.map((pt) => {
          const cx = ticksToPx(pt.tick, pxPerBeat)
          const cy = valueToY(pt.value, activeLane)
          const selected = pt.id === selectedPointId
          return (
            <circle
              key={pt.id}
              ref={(el) => {
                if (el) {
                  circleRefs.current.set(pt.id, el)
                } else {
                  circleRefs.current.delete(pt.id)
                }
              }}
              cx={cx}
              cy={cy}
              r={selected ? 5.5 : 4.5}
              data-point-id={pt.id}
              className={`${styles.point} ${
                activeLane === 'pan' ? styles.pointPan : styles.pointVolume
              } ${selected ? styles.pointSelected : ''}`}
              onPointerDown={(e) => handlePointPointerDown(e, pt)}
              onPointerMove={handlePointPointerMove}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
              onClick={(e) => e.stopPropagation()}
            />
          )
        })}
      </svg>
    </div>
  )
}
