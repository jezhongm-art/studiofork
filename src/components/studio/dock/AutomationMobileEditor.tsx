import { Minus, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import {
  clampAutomationValue,
  evaluateAutomation,
  formatPan,
  getDefaultAutomationValue,
  MAX_AUTOMATION_POINTS,
} from '../../../domain/automation.ts'
import { ticksToBarBeatTick } from '../../../domain/timebase.ts'
import { createId } from '../../../domain/uuid.ts'
import { useProjects } from '../../../state/projectsContext.ts'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import type { AutomationLaneKind } from '../../../types/studio.ts'
import styles from './AutomationMobileEditor.module.css'

export function AutomationMobileEditor() {
  const {
    setAutomationEnabled,
    upsertAutomationPoint,
    deleteAutomationPoint,
    clearAutomationLane,
    isReadOnly,
  } = useProjects()
  const {
    project,
    transport,
    ui,
    setActiveAutomationLane,
    selectAutomationPoint,
  } = useStudioSession()

  const snapshot = useSyncExternalStore(
    transport.subscribe,
    transport.getSnapshot,
    transport.getSnapshot,
  )
  const canEdit = !isReadOnly && !snapshot.isInputLocked
  const posTextRef = useRef<HTMLSpanElement>(null)

  const selectedTrack =
    project.tracks.find((track) => track.id === ui.selectedTrackId) ?? project.tracks[0] ?? null

  // Update playhead bar:beat label via ref without re-rendering at 60fps
  useEffect(() => {
    const renderPos = (tick: number) => {
      if (posTextRef.current) {
        posTextRef.current.textContent = ticksToBarBeatTick(tick)
      }
    }
    renderPos(transport.getCurrentTick())
    return transport.subscribeFrame(renderPos)
  }, [transport])

  if (!selectedTrack) {
    return null
  }

  const laneKind: AutomationLaneKind = ui.activeAutomationLane
  const lane = selectedTrack.automation?.[laneKind]
  const points = lane?.points ?? []
  const enabled = lane?.enabled === true
  const selectedPoint =
    (ui.selectedAutomationPointId
      ? points.find((pt) => pt.id === ui.selectedAutomationPointId)
      : null) ??
    points[0] ??
    null

  const formatValue = (val: number) =>
    laneKind === 'volume' ? `${Math.round(val * 100)}%` : formatPan(val)

  const handleAddAtPlayhead = () => {
    if (!canEdit || points.length >= MAX_AUTOMATION_POINTS) {
      return
    }
    const tick = transport.getCurrentTick()
    const defaultVal =
      laneKind === 'volume' ? selectedTrack.volume : selectedTrack.pan
    const initialVal =
      points.length > 0
        ? evaluateAutomation(points, tick, getDefaultAutomationValue(laneKind))
        : clampAutomationValue(defaultVal, laneKind)
    const id = createId()
    upsertAutomationPoint(project.id, selectedTrack.id, laneKind, {
      id,
      tick,
      value: clampAutomationValue(initialVal, laneKind),
    })
    selectAutomationPoint(id)
  }

  const handleAdjustValue = (nextValue: number) => {
    if (!canEdit || !selectedPoint) {
      return
    }
    const clamped = clampAutomationValue(nextValue, laneKind)
    if (clamped === selectedPoint.value) {
      return
    }
    upsertAutomationPoint(project.id, selectedTrack.id, laneKind, {
      ...selectedPoint,
      value: clamped,
    })
  }

  const stepDelta = laneKind === 'volume' ? 0.05 : 0.1

  return (
    <section
      className={styles.editor}
      aria-label="選択トラック オートメーション編集"
      id="automation-editor"
      data-testid="automation-mobile-editor"
    >
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <span
            className={styles.colorDot}
            style={{ backgroundColor: selectedTrack.color }}
            aria-hidden="true"
          />
          <h3 className={styles.title}>{selectedTrack.name} オートメーション</h3>
        </div>

        <div className={styles.controlsRow}>
          <div className={styles.laneSegment} role="group" aria-label="オートメーション種別">
            <button
              type="button"
              className={`${styles.segBtn} ${laneKind === 'volume' ? styles.segActive : ''}`}
              onClick={() => setActiveAutomationLane('volume')}
              aria-pressed={laneKind === 'volume'}
            >
              Volume
            </button>
            <button
              type="button"
              className={`${styles.segBtn} ${laneKind === 'pan' ? styles.segActive : ''}`}
              onClick={() => setActiveAutomationLane('pan')}
              aria-pressed={laneKind === 'pan'}
            >
              Pan
            </button>
          </div>

          <button
            type="button"
            className={`${styles.toggleBtn} ${enabled ? styles.toggleOn : ''}`}
            disabled={!canEdit}
            onClick={() =>
              setAutomationEnabled(project.id, selectedTrack.id, laneKind, !enabled)
            }
            aria-pressed={enabled}
          >
            {enabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      <div className={styles.addRow}>
        <button
          type="button"
          className={styles.addBtn}
          disabled={!canEdit || points.length >= MAX_AUTOMATION_POINTS}
          onClick={handleAddAtPlayhead}
          data-testid="automation-add-point-btn"
        >
          <Plus size={15} aria-hidden="true" />
          <span>現在位置に追加 (</span>
          <span ref={posTextRef} className="tabular-nums">
            1.1.1
          </span>
          <span>)</span>
        </button>

        {points.length > 0 && (
          <button
            type="button"
            className={styles.clearBtn}
            disabled={!canEdit}
            onClick={() => {
              clearAutomationLane(project.id, selectedTrack.id, laneKind)
              selectAutomationPoint(null)
            }}
            aria-label="このレーンのポイントを全消去"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>全消去</span>
          </button>
        )}
      </div>

      {points.length > 0 ? (
        <>
          <div className={styles.pointChips} role="listbox" aria-label="オートメーションポイント一覧">
            {points.map((pt) => {
              const selected = selectedPoint?.id === pt.id
              return (
                <button
                  key={pt.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`${styles.pointChip} ${selected ? styles.pointChipSelected : ''}`}
                  onClick={() => selectAutomationPoint(pt.id)}
                >
                  <span className="tabular-nums">{ticksToBarBeatTick(pt.tick)}</span>
                  <span className={`${styles.pointChipVal} tabular-nums`}>
                    {formatValue(pt.value)}
                  </span>
                </button>
              )
            })}
          </div>

          {selectedPoint && (
            <div className={styles.selectedEditor}>
              <div className={styles.valueHeader}>
                <span className={styles.valueLabel}>
                  選択点: <strong className="tabular-nums">{ticksToBarBeatTick(selectedPoint.tick)}</strong>
                </span>
                <span className={`${styles.valueReadout} tabular-nums`}>
                  {formatValue(selectedPoint.value)}
                </span>
              </div>

              <div className={styles.stepperRow}>
                <button
                  type="button"
                  className={styles.stepBtn}
                  disabled={!canEdit}
                  onClick={() => handleAdjustValue(selectedPoint.value - stepDelta)}
                  aria-label="値を下げる"
                >
                  <Minus size={15} aria-hidden="true" />
                </button>

                <input
                  type="range"
                  min={laneKind === 'volume' ? 0 : -1}
                  max={1}
                  step={0.01}
                  value={selectedPoint.value}
                  disabled={!canEdit}
                  onChange={(e) => handleAdjustValue(Number(e.target.value))}
                  className={styles.rangeInput}
                  aria-label={`${laneKind === 'volume' ? 'Volume' : 'Pan'} オートメーション値`}
                />

                <button
                  type="button"
                  className={styles.stepBtn}
                  disabled={!canEdit}
                  onClick={() => handleAdjustValue(selectedPoint.value + stepDelta)}
                  aria-label="値を上げる"
                >
                  <Plus size={15} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  className={styles.deleteBtn}
                  disabled={!canEdit}
                  onClick={() => {
                    deleteAutomationPoint(project.id, selectedTrack.id, laneKind, selectedPoint.id)
                    selectAutomationPoint(null)
                  }}
                  aria-label="選択ポイントを削除"
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <p className={styles.emptyHint}>
          ルーラーで位置を選び、「現在位置に追加」を押します。最大 {MAX_AUTOMATION_POINTS} 点まで登録できます。
        </p>
      )}
    </section>
  )
}
