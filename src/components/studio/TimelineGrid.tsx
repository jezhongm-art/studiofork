import { AudioWaveform, Drum, Music2, Plus } from 'lucide-react'
import {
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { isTrackAudible } from '../../domain/audible.ts'
import {
  isPanAutomationActive,
  isVolumeAutomationActive,
} from '../../domain/automation.ts'
import { isTrackFxNeutral } from '../../domain/fx.ts'
import {
  formatTimecode,
  getEffectiveClipDurationTicks,
  pxToTicks,
  snapTicks,
  TICKS_PER_BAR,
  TICKS_PER_SIXTEENTH,
  ticksToBarBeatTick,
  ticksToPx,
} from '../../domain/timebase.ts'
import { useProjects } from '../../state/projectsContext.ts'
import { useStudioSession } from '../../state/studioSessionContext.ts'
import {
  DEFAULT_SNAP_TICKS,
  MAX_PROJECT_TICKS,
  type AssetPeaksResult,
  type Clip,
  type Track,
  type TrackKind,
} from '../../types/studio.ts'
import { AutomationOverlay } from './AutomationOverlay.tsx'
import styles from './TimelineGrid.module.css'
import { WaveformCanvas } from './WaveformCanvas.tsx'

const MIN_TIMELINE_BARS = 16
const TAIL_PADDING_BARS = 4

function TrackKindIcon({ kind }: { readonly kind: TrackKind }) {
  if (kind === 'drum') {
    return <Drum size={14} aria-hidden="true" />
  }
  if (kind === 'midi') {
    return <Music2 size={14} aria-hidden="true" />
  }
  return <AudioWaveform size={14} aria-hidden="true" />
}

function ClipVisual({
  clip,
  color,
  peaksResult,
}: {
  readonly clip: Clip
  readonly color: string
  readonly peaksResult?: AssetPeaksResult
}) {
  if (clip.kind === 'pattern' && clip.pattern) {
    return (
      <div className={styles.patternMiniGrid} aria-hidden="true">
        {clip.pattern.rows.slice(0, 4).map((row) => (
          <div key={row.id} className={styles.patternMiniRow}>
            {row.steps.map((active, idx) => (
              <span
                key={idx}
                className={styles.patternMiniCell}
                style={{
                  opacity: active ? 0.9 : 0.14,
                  backgroundColor: color,
                }}
              />
            ))}
          </div>
        ))}
      </div>
    )
  }

  if (clip.kind === 'audio') {
    const resolved = peaksResult ?? { status: 'loading' as const, peaks: null }
    return (
      <WaveformCanvas
        assetId={clip.assetId}
        peaks={resolved.peaks}
        status={resolved.status}
        color={color}
        clipName={clip.name}
      />
    )
  }

  if (clip.notes && clip.notes.length > 0) {
    const safeDur = Math.max(1, clip.durationTicks)
    let minPitch = clip.notes[0].pitch
    let maxPitch = clip.notes[0].pitch
    for (const note of clip.notes) {
      if (note.pitch < minPitch) minPitch = note.pitch
      if (note.pitch > maxPitch) maxPitch = note.pitch
    }
    const pitchSpan = Math.max(12, maxPitch - minPitch)
    return (
      <div className={styles.midiNotes} aria-hidden="true">
        {clip.notes.map((note, idx) => {
          const leftPct = Math.min(98, (note.startTick / safeDur) * 100)
          const widthPct = Math.max(1.2, Math.min(100 - leftPct, (note.durationTicks / safeDur) * 100))
          const topPct = 14 + (1 - (note.pitch - minPitch) / pitchSpan) * 68
          return (
            <span
              key={idx}
              className={styles.midiNote}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                width: `${widthPct}%`,
                backgroundColor: color,
              }}
            />
          )
        })}
      </div>
    )
  }

  return (
    <div className={styles.midiNotes} aria-hidden="true">
      <span className={styles.midiNote} style={{ left: '6%', top: '28%', width: '18%', backgroundColor: color }} />
      <span className={styles.midiNote} style={{ left: '28%', top: '54%', width: '22%', backgroundColor: color }} />
      <span className={styles.midiNote} style={{ left: '54%', top: '20%', width: '16%', backgroundColor: color }} />
      <span className={styles.midiNote} style={{ left: '74%', top: '44%', width: '20%', backgroundColor: color }} />
    </div>
  )
}

export function TimelineGrid() {
  const {
    toggleMute,
    toggleSolo,
    toggleArm,
    setTrackVolume,
    setAutomationEnabled,
    upsertAutomationPoint,
    deleteAutomationPoint,
    isReadOnly,
  } = useProjects()
  const {
    project,
    transport,
    ui,
    getAssetPeaks,
    togglePlay,
    seek,
    selectTrack,
    selectClip,
    selectAutomationPoint,
    openTrackFx,
    toggleAutomationOverlay,
    setActiveAutomationLane,
    setMobileOverlay,
    openModal,
  } = useStudioSession()

  const snapshot = useSyncExternalStore(
    transport.subscribe,
    transport.getSnapshot,
    transport.getSnapshot,
  )
  const isInputLocked = snapshot.isInputLocked
  const isRecording = snapshot.isRecording

  const scrollContainerRef = useRef<HTMLElement>(null)
  const rulerCellRef = useRef<HTMLDivElement>(null)
  const playheadRef = useRef<HTMLDivElement>(null)
  const rulerHandleRef = useRef<HTMLDivElement>(null)
  const isScrubbingRef = useRef(false)
  const scrubPointerIdRef = useRef<number | null>(null)
  const wasPlayingRef = useRef(false)
  const lastScrubTickRef = useRef<number | null>(null)

  const totalTicks = useMemo(() => {
    const maxClipEndTick = project.tracks.reduce(
      (projectMax, track) =>
        track.clips.reduce(
          (trackMax, clip) =>
            Math.max(
              trackMax,
              clip.startTick + getEffectiveClipDurationTicks(clip, project.bpm),
            ),
          projectMax,
        ),
      0,
    )
    return Math.min(
      MAX_PROJECT_TICKS,
      Math.max(MIN_TIMELINE_BARS * TICKS_PER_BAR, maxClipEndTick + TAIL_PADDING_BARS * TICKS_PER_BAR),
    )
  }, [project.tracks, project.bpm])

  const totalBars = Math.ceil(totalTicks / TICKS_PER_BAR)
  const timelineWidthPx = ticksToPx(totalTicks, ui.pxPerBeat)
  const barWidthPx = ui.pxPerBeat * 4

  const hasTracks = project.tracks.length > 0

  // Direct DOM ref playhead update on rAF frames and when pxPerBeat changes (0 React re-renders)
  useEffect(() => {
    const updatePosition = (tick: number) => {
      const x = ticksToPx(tick, ui.pxPerBeat)
      const transform = `translate3d(${x}px, 0, 0)`
      if (playheadRef.current) {
        playheadRef.current.style.transform = transform
      }
      if (rulerHandleRef.current) {
        rulerHandleRef.current.style.transform = transform
      }
      if (rulerCellRef.current) {
        rulerCellRef.current.setAttribute('aria-valuenow', String(tick))
        rulerCellRef.current.setAttribute(
          'aria-valuetext',
          `${ticksToBarBeatTick(tick)} (${formatTimecode(tick, project.bpm)})`,
        )
      }

      const container = scrollContainerRef.current
      if (
        container &&
        transport.getSnapshot().isPlaying &&
        !isScrubbingRef.current
      ) {
        const trackHeaderWidth = rulerCellRef.current?.offsetLeft ?? 0
        const visibleTimelineWidth = container.clientWidth - trackHeaderWidth
        if (visibleTimelineWidth > 64) {
          if (x > container.scrollLeft + visibleTimelineWidth - 32) {
            container.scrollLeft = Math.max(0, x - 32)
          } else if (x < container.scrollLeft) {
            container.scrollLeft = Math.max(0, x - 32)
          }
        }
      }
    }

    updatePosition(transport.getCurrentTick())
    return transport.subscribeFrame(updatePosition)
  }, [transport, ui.pxPerBeat, project.bpm, hasTracks])

  const getTickFromClientX = (clientX: number, free: boolean): number => {
    const rect = rulerCellRef.current?.getBoundingClientRect()
    if (!rect) {
      return 0
    }
    const offsetX = Math.max(0, Math.min(timelineWidthPx, clientX - rect.left))
    const rawTick = pxToTicks(offsetX, ui.pxPerBeat)
    const snapped = free ? rawTick : snapTicks(rawTick, TICKS_PER_SIXTEENTH)
    return Math.min(totalTicks, Math.max(0, snapped))
  }

  const handleRulerPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (isInputLocked || event.button !== 0) {
      return
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    scrubPointerIdRef.current = event.pointerId
    isScrubbingRef.current = true
    event.currentTarget.dataset.scrubbing = 'true'

    const snap = transport.getSnapshot()
    wasPlayingRef.current = snap.isPlaying && !snap.isRecording
    if (wasPlayingRef.current) {
      transport.pause()
    }

    const nextTick = getTickFromClientX(event.clientX, event.shiftKey)
    lastScrubTickRef.current = nextTick
    seek(nextTick)
  }

  const handleRulerPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isScrubbingRef.current || scrubPointerIdRef.current !== event.pointerId) {
      return
    }
    const nextTick = getTickFromClientX(event.clientX, event.shiftKey)
    lastScrubTickRef.current = nextTick
    seek(nextTick)
  }

  const finishRulerScrub = (event: PointerEvent<HTMLDivElement>) => {
    if (!isScrubbingRef.current || scrubPointerIdRef.current !== event.pointerId) {
      return
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    isScrubbingRef.current = false
    scrubPointerIdRef.current = null
    delete event.currentTarget.dataset.scrubbing

    const finalTick = lastScrubTickRef.current ?? getTickFromClientX(event.clientX, event.shiftKey)
    lastScrubTickRef.current = null
    seek(finalTick)

    if (wasPlayingRef.current) {
      wasPlayingRef.current = false
      transport.play()
    }
  }

  const handleRulerDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (isInputLocked) {
      return
    }
    const nextTick = getTickFromClientX(event.clientX, event.shiftKey)
    seek(nextTick)
    if (!transport.getSnapshot().isPlaying) {
      togglePlay()
    }
  }

  const handleTrackHeaderClick = (track: Track) => {
    selectTrack(track.id)
    if (window.matchMedia('(max-width: 767px)').matches) {
      setMobileOverlay('trackDetail')
    }
  }

  const loopLeftPx = ticksToPx(project.loop.startTick, ui.pxPerBeat)
  const loopWidthPx = Math.max(
    0,
    ticksToPx(project.loop.endTick - project.loop.startTick, ui.pxPerBeat),
  )

  return (
    <section
      ref={scrollContainerRef}
      className={styles.scrollContainer}
      aria-label="マルチトラックタイムライン"
    >
      <div
        className={styles.grid}
        style={{
          ['--timeline-width' as string]: `${timelineWidthPx}px`,
          ['--beat-width' as string]: `${ui.pxPerBeat}px`,
          ['--bar-width' as string]: `${barWidthPx}px`,
        }}
      >
        {/* Top-left sticky corner */}
        <div className={styles.cornerCell}>
          <span className={styles.trackCount}>{project.tracks.length} トラック</span>
          <button
            type="button"
            className={styles.addTrackBtn}
            onClick={() => openModal('newTrack')}
            aria-label="新規トラックを追加"
          >
            <Plus size={15} aria-hidden="true" />
            <span>追加</span>
          </button>
        </div>

        {/* Sticky top ruler */}
        <div
          ref={rulerCellRef}
          className={styles.rulerCell}
          onPointerDown={handleRulerPointerDown}
          onPointerMove={handleRulerPointerMove}
          onPointerUp={finishRulerScrub}
          onPointerCancel={finishRulerScrub}
          onDoubleClick={handleRulerDoubleClick}
          role="slider"
          aria-label="タイムラインルーラー（クリック・ドラッグでシーク、ダブルクリックで再生）"
          aria-valuemin={0}
          aria-valuemax={totalTicks}
          aria-valuenow={0}
          tabIndex={0}
          onKeyDown={(e) => {
            if (isInputLocked) {
              return
            }
            if (e.key === 'ArrowRight') {
              e.preventDefault()
              seek(Math.min(totalTicks, transport.getCurrentTick() + DEFAULT_SNAP_TICKS))
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault()
              seek(Math.max(0, transport.getCurrentTick() - DEFAULT_SNAP_TICKS))
            }
          }}
        >
          {project.loop.enabled && loopWidthPx > 0 && (
            <div
              className={styles.loopRange}
              style={{ left: `${loopLeftPx}px`, width: `${loopWidthPx}px` }}
              aria-hidden="true"
            />
          )}
          <div className={styles.rulerTicks}>
            {Array.from({ length: totalBars }, (_, barIdx) => (
              <div
                key={barIdx}
                className={styles.rulerBar}
                style={{ width: `${barWidthPx}px` }}
              >
                <span className={`${styles.barNumber} tabular-nums`}>{barIdx + 1}</span>
              </div>
            ))}
          </div>
          <div
            ref={rulerHandleRef}
            className={styles.rulerPlayheadHandle}
            data-recording={isRecording ? 'true' : undefined}
            data-testid="ruler-playhead-handle"
            aria-hidden="true"
          >
            <svg
              className={styles.rulerPlayheadCap}
              width="14"
              height="16"
              viewBox="0 0 14 16"
              aria-hidden="true"
            >
              <polygon points="1,1 13,1 13,10 7,15 1,10" />
            </svg>
            <span className={styles.rulerPlayheadLine} />
          </div>
        </div>

        {/* Track rows */}
        {project.tracks.map((track, rowIndex) => {
          const audible = isTrackAudible(track, project.tracks)
          const selected = ui.selectedTrackId === track.id
          const gridRow = rowIndex + 2
          const isArmable = track.kind === 'audio' || track.kind === 'midi'
          const isEditingAuto = ui.automationTrackId === track.id
          const hasActiveAuto =
            isVolumeAutomationActive(track) || isPanAutomationActive(track)

          return (
            <div key={track.id} className={styles.rowFragment}>
              <div
                className={`${styles.trackHeader} ${selected ? styles.trackHeaderSelected : ''} ${
                  !audible ? styles.trackHeaderMuted : ''
                }`}
                style={{
                  gridRow,
                  ['--track-color' as string]: track.color,
                }}
              >
                <div className={styles.trackColorBar} aria-hidden="true" />

                <div className={styles.trackMetaRow}>
                  <button
                    type="button"
                    className={styles.trackSelectBtn}
                    title={track.name}
                    onClick={() => handleTrackHeaderClick(track)}
                    aria-label={`${track.name} トラックを選択`}
                  >
                    <span className={styles.trackKindIcon}>
                      <TrackKindIcon kind={track.kind} />
                    </span>
                    <span className={styles.trackName}>{track.name}</span>
                  </button>

                  <div className={styles.trackButtons}>
                    <button
                      type="button"
                      className={`${styles.controlToggle} ${
                        track.muted ? styles.muteActive : ''
                      }`}
                      title="ミュート"
                      onClick={() => toggleMute(project.id, track.id)}
                      aria-label={`${track.name} をミュート`}
                      aria-pressed={track.muted}
                    >
                      M
                    </button>
                    <button
                      type="button"
                      className={`${styles.controlToggle} ${
                        track.solo ? styles.soloActive : ''
                      }`}
                      title="ソロ"
                      onClick={() => toggleSolo(project.id, track.id)}
                      aria-label={`${track.name} をソロ`}
                      aria-pressed={track.solo}
                    >
                      S
                    </button>
                    <button
                      type="button"
                      className={`${styles.controlToggle} ${styles.armBtn} ${
                        track.armed ? styles.armActive : ''
                      }`}
                      disabled={!isArmable || isReadOnly || isInputLocked}
                      title={
                        !isArmable
                          ? 'Drum 録音は非対応（シーケンサーで編集）'
                          : isReadOnly
                            ? '読み取り専用モード中は録音待機できません'
                            : 'このトラックで録音する'
                      }
                      onClick={() => toggleArm(project.id, track.id)}
                      aria-label={
                        !isArmable
                          ? `${track.name} は Drum 録音非対応（シーケンサーで編集）`
                          : `${track.name} の録音待機（Arm）を切替`
                      }
                      aria-pressed={track.armed}
                    >
                      R
                    </button>
                  </div>
                </div>

                <div className={styles.volumeRow}>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={track.volume}
                    onChange={(e) =>
                      setTrackVolume(project.id, track.id, Number(e.target.value))
                    }
                    className={styles.volumeSlider}
                    style={{ ['--volume' as string]: `${track.volume * 100}%` }}
                    aria-label={`${track.name} の音量`}
                  />
                  <span className={`${styles.volumeValue} tabular-nums`}>
                    {Math.round(track.volume * 100)}%
                  </span>
                  <div className={styles.desktopFxBadges}>
                    <button
                      type="button"
                      className={`${styles.fxBadgeBtn} ${
                        !isTrackFxNeutral(track.fx) ? styles.fxBadgeActive : ''
                      }`}
                      onClick={() => openTrackFx(track.id)}
                      title={`${track.name} の FX を開く`}
                      aria-label={`${track.name} の FX パネルを開く`}
                    >
                      FX
                    </button>
                    {track.kind === 'audio' && (
                      <button
                        type="button"
                        className={`${styles.fxBadgeBtn} ${
                          track.fx.autoPitchEnabled ? styles.apBadgeActive : ''
                        }`}
                        onClick={() => openTrackFx(track.id)}
                        title={`${track.name} の AutoPitch を開く`}
                        aria-label={`${track.name} の AutoPitch パネルを開く`}
                      >
                        AP
                      </button>
                    )}
                    <button
                      type="button"
                      className={`${styles.fxBadgeBtn} ${
                        isEditingAuto
                          ? styles.auBadgeEditing
                          : hasActiveAuto
                            ? styles.auBadgeActive
                            : ''
                      }`}
                      onClick={() => toggleAutomationOverlay(track.id)}
                      title={`${track.name} のオートメーション編集を切替`}
                      aria-label={`${track.name} のオートメーション編集を切替`}
                      aria-pressed={isEditingAuto}
                      data-testid={`track-au-btn-${track.id}`}
                    >
                      Au
                    </button>
                  </div>
                </div>
              </div>

              <div
                className={`${styles.trackLane} ${
                  rowIndex % 2 === 1 ? styles.trackLaneAlt : ''
                } ${selected ? styles.trackLaneSelected : ''} ${
                  !audible ? styles.trackLaneMuted : ''
                } ${isEditingAuto ? styles.trackLaneAutoEditing : ''}`}
                style={{ gridRow }}
                onClick={() => selectTrack(track.id)}
              >
                {track.clips.map((clip) => {
                  const leftPx = ticksToPx(clip.startTick, ui.pxPerBeat)
                  const effectiveDurationTicks = getEffectiveClipDurationTicks(clip, project.bpm)
                  const widthPx = Math.max(18, ticksToPx(effectiveDurationTicks, ui.pxPerBeat))
                  const showRecordedBpmBadge =
                    clip.kind === 'audio' &&
                    clip.recordedBpm !== undefined &&
                    clip.recordedBpm !== project.bpm
                  const isSelected = ui.selectedClipId === clip.id
                  return (
                    <div
                      key={clip.id}
                      data-clip-id={clip.id}
                      data-selected={isSelected ? 'true' : undefined}
                      role="button"
                      tabIndex={0}
                      className={`${styles.clip} ${isSelected ? styles.clipSelected : ''}`}
                      style={{
                        left: `${leftPx}px`,
                        width: `${widthPx}px`,
                        ['--clip-color' as string]: track.color,
                      }}
                      title={`${clip.name} (${clip.kind})`}
                      aria-label={`${clip.name} クリップを選択`}
                      aria-pressed={isSelected}
                      onClick={(event) => {
                        event.stopPropagation()
                        selectClip(track.id, clip.id)
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          event.stopPropagation()
                          selectClip(track.id, clip.id)
                        }
                      }}
                    >
                      <div className={styles.clipHeader}>
                        <span className={styles.clipName}>{clip.name}</span>
                        {showRecordedBpmBadge && (
                          <span className={`${styles.clipBpmBadge} tabular-nums`}>
                            {clip.recordedBpm} BPM
                          </span>
                        )}
                      </div>
                      <ClipVisual
                        clip={clip}
                        color={track.color}
                        peaksResult={clip.kind === 'audio' ? getAssetPeaks(clip.assetId) : undefined}
                      />
                    </div>
                  )
                })}

                <AutomationOverlay
                  track={track}
                  totalTicks={totalTicks}
                  timelineWidthPx={timelineWidthPx}
                  pxPerBeat={ui.pxPerBeat}
                  isEditing={isEditingAuto}
                  activeLane={ui.activeAutomationLane}
                  selectedPointId={isEditingAuto ? ui.selectedAutomationPointId : null}
                  isReadOnly={isReadOnly}
                  isInputLocked={isInputLocked}
                  onSelectLane={setActiveAutomationLane}
                  onToggleEnabled={(lane, enabled) =>
                    setAutomationEnabled(project.id, track.id, lane, enabled)
                  }
                  onUpsertPoint={(lane, point) =>
                    upsertAutomationPoint(project.id, track.id, lane, point)
                  }
                  onSelectPoint={selectAutomationPoint}
                  onDeletePoint={(lane, pointId) =>
                    deleteAutomationPoint(project.id, track.id, lane, pointId)
                  }
                  onClose={() => toggleAutomationOverlay(track.id)}
                />
              </div>
            </div>
          )
        })}

        <div className={styles.trackFooter}>
          <button type="button" className={styles.addTrackBtn} onClick={() => openModal('newTrack')}>
            <Plus size={15} aria-hidden="true" />
            トラックを追加
          </button>
        </div>
        <div className={styles.shortcuts}>
          <span><kbd>Space</kbd> 再生・一時停止</span>
          <span>ルーラーをドラッグして再生位置を移動</span>
          <span><kbd>Shift</kbd> でスナップ解除</span>
        </div>

        {/* Playhead line overlay across all track lanes (stays below sticky track header z=20) */}
        {project.tracks.length > 0 && (
          <div
            className={styles.playheadOverlay}
            style={{ gridRow: `2 / ${project.tracks.length + 2}` }}
            aria-hidden="true"
          >
            <div
              ref={playheadRef}
              className={styles.playhead}
              data-recording={isRecording ? 'true' : undefined}
              data-testid="timeline-playhead"
            />
          </div>
        )}
      </div>
    </section>
  )
}
