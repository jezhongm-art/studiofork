import { AudioWaveform, Drum, Music2, Plus } from 'lucide-react'
import { useEffect, useMemo, useRef, type MouseEvent } from 'react'
import { isTrackAudible } from '../../domain/audible.ts'
import {
  pxToTicks,
  snapTicks,
  TICKS_PER_BAR,
  ticksToPx,
} from '../../domain/timebase.ts'
import { useProjects } from '../../state/projectsContext.ts'
import { useStudioSession } from '../../state/studioSessionContext.ts'
import {
  DEFAULT_SNAP_TICKS,
  MAX_PROJECT_TICKS,
  type Clip,
  type Track,
  type TrackKind,
} from '../../types/studio.ts'
import styles from './TimelineGrid.module.css'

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

function ClipVisual({ clip, color }: { readonly clip: Clip; readonly color: string }) {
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
    return (
      <div className={styles.waveformBars} aria-hidden="true">
        {[38, 72, 54, 88, 64, 42, 78, 92, 50, 68, 44, 82].map((height, idx) => (
          <span
            key={idx}
            className={styles.waveformBar}
            style={{ height: `${height}%`, backgroundColor: color }}
          />
        ))}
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
  const { toggleMute, toggleSolo, toggleArm, setTrackVolume } = useProjects()
  const {
    project,
    transport,
    ui,
    seek,
    selectTrack,
    setMobileOverlay,
    openModal,
  } = useStudioSession()

  const playheadRef = useRef<HTMLDivElement>(null)

  const totalTicks = useMemo(() => {
    const maxClipEndTick = project.tracks.reduce(
      (projectMax, track) =>
        track.clips.reduce(
          (trackMax, clip) => Math.max(trackMax, clip.startTick + clip.durationTicks),
          projectMax,
        ),
      0,
    )
    return Math.min(
      MAX_PROJECT_TICKS,
      Math.max(MIN_TIMELINE_BARS * TICKS_PER_BAR, maxClipEndTick + TAIL_PADDING_BARS * TICKS_PER_BAR),
    )
  }, [project.tracks])

  const totalBars = Math.ceil(totalTicks / TICKS_PER_BAR)
  const timelineWidthPx = ticksToPx(totalTicks, ui.pxPerBeat)
  const barWidthPx = ui.pxPerBeat * 4

  // Direct DOM ref playhead update on rAF frames and when pxPerBeat changes (0 React re-renders)
  useEffect(() => {
    const updatePosition = (tick: number) => {
      if (!playheadRef.current) {
        return
      }
      const x = ticksToPx(tick, ui.pxPerBeat)
      playheadRef.current.style.transform = `translate3d(${x}px, 0, 0)`
    }

    updatePosition(transport.getCurrentTick())
    return transport.subscribeFrame(updatePosition)
  }, [transport, ui.pxPerBeat])

  const handleRulerClick = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const offsetX = Math.max(0, event.clientX - rect.left)
    const rawTick = pxToTicks(offsetX, ui.pxPerBeat)
    const snapped = snapTicks(rawTick, DEFAULT_SNAP_TICKS)
    seek(snapped)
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
    <section className={styles.scrollContainer} aria-label="マルチトラックタイムライン">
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
          <button
            type="button"
            className={styles.addTrackBtn}
            onClick={() => openModal('newTrack')}
            aria-label="新規トラックを追加"
          >
            <Plus size={15} aria-hidden="true" />
            <span className={styles.addTrackLabel}>トラック</span>
          </button>
        </div>

        {/* Sticky top ruler */}
        <div
          className={styles.rulerCell}
          onClick={handleRulerClick}
          role="slider"
          aria-label="タイムラインルーラー（クリックでシーク）"
          aria-valuemin={0}
          aria-valuemax={totalTicks}
          aria-valuenow={0}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault()
              seek(transport.getCurrentTick() + DEFAULT_SNAP_TICKS)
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
        </div>

        {/* Track rows */}
        {project.tracks.map((track, rowIndex) => {
          const audible = isTrackAudible(track, project.tracks)
          const selected = ui.selectedTrackId === track.id
          const gridRow = rowIndex + 2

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
                      onClick={() => toggleArm(project.id, track.id)}
                      aria-label={`${track.name} の録音待機（Arm）を切替`}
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
                    aria-label={`${track.name} の音量`}
                  />
                  <span className={`${styles.volumeValue} tabular-nums`}>
                    {Math.round(track.volume * 100)}
                  </span>
                </div>
              </div>

              <div
                className={`${styles.trackLane} ${
                  rowIndex % 2 === 1 ? styles.trackLaneAlt : ''
                } ${selected ? styles.trackLaneSelected : ''} ${
                  !audible ? styles.trackLaneMuted : ''
                }`}
                style={{ gridRow }}
                onClick={() => selectTrack(track.id)}
              >
                {track.clips.map((clip) => {
                  const leftPx = ticksToPx(clip.startTick, ui.pxPerBeat)
                  const widthPx = Math.max(18, ticksToPx(clip.durationTicks, ui.pxPerBeat))
                  return (
                    <div
                      key={clip.id}
                      className={styles.clip}
                      style={{
                        left: `${leftPx}px`,
                        width: `${widthPx}px`,
                        ['--clip-color' as string]: track.color,
                      }}
                      title={`${clip.name} (${clip.kind})`}
                    >
                      <div className={styles.clipHeader}>
                        <span className={styles.clipName}>{clip.name}</span>
                      </div>
                      <ClipVisual clip={clip} color={track.color} />
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}

        {/* Playhead overlay spanning ruler + all track lanes (x = 0 at tick 0) */}
        <div className={styles.playheadOverlay} aria-hidden="true">
          <div
            ref={playheadRef}
            className={styles.playhead}
            data-testid="timeline-playhead"
          >
            <div className={styles.playheadHead} />
          </div>
        </div>
      </div>
    </section>
  )
}
