import { Grid3x3, Plus } from 'lucide-react'
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { createDefaultStepPattern } from '../../../domain/seedProjects.ts'
import {
  getStepsPerBar,
  getTicksPerBar,
  getTicksPerBeat,
  TICKS_PER_SIXTEENTH,
} from '../../../domain/timebase.ts'
import { createId } from '../../../domain/uuid.ts'
import { useProjects } from '../../../state/projectsContext.ts'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import type { Clip } from '../../../types/studio.ts'
import styles from './SequencerPanel.module.css'

export function SequencerPanel() {
  const { toggleStep, createPatternClip } = useProjects()
  const { project, transport, ui } = useStudioSession()

  const snapshot = useSyncExternalStore(
    transport.subscribe,
    transport.getSnapshot,
    transport.getSnapshot,
  )

  const stepHeaderRefs = useRef<(HTMLSpanElement | null)[]>([])
  const gridContainerRef = useRef<HTMLDivElement>(null)

  const selectedTrack =
    project.tracks.find((track) => track.id === ui.selectedTrackId) ?? project.tracks[0] ?? null

  const patternClip: Clip | null =
    (ui.selectedClipId
      ? selectedTrack?.clips.find(
          (clip) => clip.id === ui.selectedClipId && clip.kind === 'pattern' && clip.pattern,
        )
      : null) ??
    selectedTrack?.clips.find((clip) => clip.kind === 'pattern' && clip.pattern) ??
    null

  const ticksPerBar = getTicksPerBar(project.timeSignature)
  const ticksPerBeat = getTicksPerBeat(project.timeSignature)
  const stepsPerBeat = Math.max(1, Math.round(ticksPerBeat / TICKS_PER_SIXTEENTH))
  const defaultStepsForTs = getStepsPerBar(project.timeSignature)
  const stepsPerBar = Math.max(
    4,
    patternClip?.pattern?.stepsPerBar ?? defaultStepsForTs,
  )
  const stepIndices = useMemo(
    () => Array.from({ length: stepsPerBar }, (_, idx) => idx),
    [stepsPerBar],
  )

  // Direct DOM step indicator updates via rAF subscription (0 React re-renders during playback)
  useEffect(() => {
    let lastStep = -1

    const applyStepHighlight = (step: number) => {
      if (step === lastStep) {
        return
      }
      if (lastStep >= 0) {
        const prevEl = stepHeaderRefs.current[lastStep]
        if (prevEl) {
          prevEl.removeAttribute('data-current')
        }
      }
      if (step >= 0) {
        const nextEl = stepHeaderRefs.current[step]
        if (nextEl) {
          nextEl.setAttribute('data-current', 'true')
        }
        if (gridContainerRef.current) {
          gridContainerRef.current.setAttribute('data-active-step', String(step))
        }
      } else if (gridContainerRef.current) {
        gridContainerRef.current.removeAttribute('data-active-step')
      }
      lastStep = step
    }

    const computeStep = (tick: number): number => {
      if (!transport.getSnapshot().isPlaying) {
        return -1
      }
      return Math.floor((tick % ticksPerBar) / TICKS_PER_SIXTEENTH) % stepsPerBar
    }

    applyStepHighlight(computeStep(transport.getCurrentTick()))

    const unsubscribeFrame = transport.subscribeFrame((tick) => {
      applyStepHighlight(computeStep(tick))
    })

    return () => {
      unsubscribeFrame()
      applyStepHighlight(-1)
    }
  }, [transport, snapshot.isPlaying, patternClip?.id, ticksPerBar, stepsPerBar])

  if (!selectedTrack) {
    return (
      <div className={styles.emptyState}>
        <p className={styles.emptyText}>トラックが存在しません。新規トラックを追加してください。</p>
      </div>
    )
  }

  const handleCreatePattern = () => {
    const startTick = Math.floor(transport.getCurrentTick() / ticksPerBar) * ticksPerBar
    const clip: Clip = {
      id: createId(),
      kind: 'pattern',
      name: `${selectedTrack.name} Pattern`,
      startTick,
      durationTicks: ticksPerBar,
      assetId: null,
      pattern: createDefaultStepPattern(defaultStepsForTs),
    }
    createPatternClip(project.id, selectedTrack.id, clip)
  }

  if (!patternClip || !patternClip.pattern) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyCard}>
          <Grid3x3 size={20} aria-hidden="true" className={styles.emptyIcon} />
          <div className={styles.emptyMeta}>
            <p className={styles.emptyTitle}>
              {selectedTrack.name} にはステップパターンがありません
            </p>
            <p className={styles.emptyText}>
              {defaultStepsForTs} ステップ（Kick / Snare / Hi-Hat / Clap・1 小節）のパターンクリップを作成して編集できます。
            </p>
          </div>
          <button
            type="button"
            className={styles.createBtn}
            onClick={handleCreatePattern}
          >
            <Plus size={15} aria-hidden="true" />
            <span>パターンを作成</span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.panel}>
      <div className={styles.metaBar}>
        <div className={styles.trackBadge}>
          <span
            className={styles.colorDot}
            style={{ backgroundColor: selectedTrack.color }}
            aria-hidden="true"
          />
          <span className={styles.trackLabel}>{selectedTrack.name}</span>
          <span className={styles.clipDivider} aria-hidden="true">
            /
          </span>
          <span className={styles.clipLabel}>{patternClip.name}</span>
        </div>
        <span className={`${styles.infoText} tabular-nums`} data-testid="sequencer-step-info">
          {stepsPerBar} ステップ · 1 小節（{project.timeSignature.numerator}/{project.timeSignature.denominator}） · {snapshot.isPlaying ? '再生連動中' : '待機中'}
        </span>
      </div>

      <div className={styles.gridScroll}>
        <div
          ref={gridContainerRef}
          className={styles.grid}
          data-steps-per-bar={stepsPerBar}
          style={{
            ['--seq-accent' as string]: selectedTrack.color,
            ['--seq-steps' as string]: String(stepsPerBar),
          }}
        >
          <div className={styles.headerRow} aria-hidden="true">
            <span className={styles.rowHeaderSpacer}>パート</span>
            {stepIndices.map((stepIdx) => (
              <span
                key={stepIdx}
                ref={(el) => {
                  stepHeaderRefs.current[stepIdx] = el
                }}
                className={`${styles.stepNumber} ${
                  stepIdx % stepsPerBeat === 0 ? styles.stepBeatStart : ''
                } tabular-nums`}
              >
                {stepIdx + 1}
              </span>
            ))}
          </div>

          {patternClip.pattern.rows.map((row) => (
            <div key={row.id} className={styles.stepRow}>
              <span className={styles.rowLabel}>{row.label}</span>
              {stepIndices.map((stepIdx) => {
                const active = row.steps[stepIdx] === true
                return (
                  <button
                    key={stepIdx}
                    type="button"
                    data-step={stepIdx}
                    className={`${styles.stepCell} ${
                      Math.floor(stepIdx / stepsPerBeat) % 2 === 1 ? styles.stepCellAlt : ''
                    } ${active ? styles.stepCellActive : ''}`}
                    aria-label={`${row.label} ステップ ${stepIdx + 1}`}
                    aria-pressed={active}
                    onClick={() =>
                      toggleStep(project.id, selectedTrack.id, patternClip.id, row.id, stepIdx)
                    }
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
