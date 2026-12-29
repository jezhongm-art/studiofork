import { Magnet, Plus } from 'lucide-react'
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from 'react'
import { getTrackInaudibleReason } from '../../domain/audible.ts'
import {
  isPanAutomationActive,
  isVolumeAutomationActive,
} from '../../domain/automation.ts'
import {
  computeClipTrimBounds,
  computeMagneticDragTick,
  computeMagneticTrimTick,
  getAudioClipWaveformRange,
  type ClipTrimEdge,
  type SiblingClipRange,
} from '../../domain/clipEdit.ts'
import {
  formatTimecode,
  getEffectiveClipDurationTicks,
  getTicksPerBar,
  getTicksPerBeat,
  pxToTicks,
  snapTicks,
  TICKS_PER_SIXTEENTH,
  ticksToBarBeatTick,
  ticksToPx,
  ticksToSeconds,
} from '../../domain/timebase.ts'
import { useProjects } from '../../state/projectsContext.ts'
import { useStudioSession } from '../../state/studioSessionContext.ts'
import {
  TRACK_HEADER_WIDTH_MAX,
  TRACK_HEADER_WIDTH_MIN,
} from '../../storage/studioLayoutStore.ts'
import {
  MAX_PROJECT_TICKS,
  PPQ,
  type AssetPeaksResult,
  type Clip,
  type Track,
} from '../../types/studio.ts'
import { AutomationOverlay } from './AutomationOverlay.tsx'
import styles from './TimelineGrid.module.css'
import { TrackHeaderRow } from './TrackHeaderRow.tsx'
import { WaveformCanvas } from './WaveformCanvas.tsx'

const MIN_TIMELINE_BARS = 16
const TAIL_PADDING_BARS = 4
const CLIP_DRAG_THRESHOLD_PX = 4
const TOUCH_LONG_PRESS_MS = 220
const TOUCH_SCROLL_CANCEL_PX = 8

interface ClipDragSession {
  readonly pointerId: number
  readonly isTouch: boolean
  readonly trackId: string
  readonly clipId: string
  readonly element: HTMLDivElement
  readonly startClientX: number
  readonly startClientY: number
  readonly origStartTick: number
  readonly effectiveDurationTicks: number
  readonly tooltipY: number
  readonly siblingClips: readonly SiblingClipRange[]
  readonly prevElementTouchAction: string
  readonly prevContainerTouchAction: string
  longPressReady: boolean
  longPressTimerId: number | null
  touchMoveBlocker: ((event: TouchEvent) => void) | null
  windowBlurHandler: (() => void) | null
  hasMoved: boolean
  lastTargetTick: number
  lastSnapKey: string
}

interface ClipTrimSession {
  readonly pointerId: number
  readonly edge: ClipTrimEdge
  readonly trackId: string
  readonly clipId: string
  readonly element: HTMLDivElement
  readonly handleElement: HTMLDivElement
  readonly startClientX: number
  readonly origStartTick: number
  readonly origEndTick: number
  readonly origEdgeTick: number
  readonly origLeftPx: number
  readonly origWidthPx: number
  readonly minTick: number
  readonly maxTick: number
  readonly tooltipY: number
  readonly siblingClips: readonly SiblingClipRange[]
  windowBlurHandler: (() => void) | null
  hasMoved: boolean
  lastEdgeTick: number
  lastSnapKey: string
}

function triggerHaptic(ms: number) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms)
    }
  } catch {
    // Ignore when haptics are unavailable or blocked
  }
}

function formatDragBarBeat(
  tick: number,
  timeSignature: { readonly numerator: number; readonly denominator: number },
): string {
  const safeTick = Math.max(0, Math.round(tick))
  const tpb = getTicksPerBar(timeSignature)
  const tpBeat = getTicksPerBeat(timeSignature)
  const bar = Math.floor(safeTick / tpb) + 1
  const remBar = safeTick % tpb
  const beat = Math.floor(remBar / tpBeat) + 1
  const sub = Math.floor((remBar % tpBeat) / TICKS_PER_SIXTEENTH)
  return sub > 0 ? `${bar}:${beat}.${sub + 1}` : `${bar}:${beat}`
}

const ClipVisual = memo(function ClipVisual({
  clip,
  color,
  bpm,
  gain = 1,
  peaksResult,
  audioBuffer,
  scrollContainerRef,
  clipLeftPx,
  clipWidthPx,
}: {
  readonly clip: Clip
  readonly color: string
  readonly bpm: number
  readonly gain?: number
  readonly peaksResult?: AssetPeaksResult
  readonly audioBuffer?: AudioBuffer | null
  readonly scrollContainerRef?: RefObject<HTMLElement | null>
  readonly clipLeftPx?: number
  readonly clipWidthPx?: number
}) {
  if (clip.kind === 'pattern' && clip.pattern) {
    const stepCount = Math.max(4, clip.pattern.stepsPerBar)
    return (
      <div className={styles.patternMiniGrid} aria-hidden="true">
        {clip.pattern.rows.slice(0, 4).map((row) => (
          <div
            key={row.id}
            className={styles.patternMiniRow}
            style={{ gridTemplateColumns: `repeat(${stepCount}, 1fr)` }}
          >
            {row.steps.slice(0, stepCount).map((active, idx) => (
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
    const { startRatio, endRatio } = getAudioClipWaveformRange(clip, bpm)
    return (
      <WaveformCanvas
        assetId={clip.assetId}
        peaks={resolved.peaks}
        audioBuffer={audioBuffer}
        status={resolved.status}
        color={color}
        clipName={clip.name}
        startRatio={startRatio}
        endRatio={endRatio}
        gain={gain}
        scrollContainerRef={scrollContainerRef}
        clipLeftPx={clipLeftPx}
        clipWidthPx={clipWidthPx}
      />
    )
  }

  if (clip.notes && clip.notes.length > 0) {
    const safeDur = Math.max(1, clip.durationTicks)
    const trimStart =
      typeof clip.trimStartTicks === 'number' &&
      Number.isFinite(clip.trimStartTicks) &&
      clip.trimStartTicks > 0
        ? Math.floor(clip.trimStartTicks)
        : 0
    const visibleNotes = clip.notes
      .map((note) => {
        const relStart = note.startTick - trimStart
        const visStart = Math.max(0, relStart)
        const visEnd = Math.min(safeDur, relStart + note.durationTicks)
        return visEnd > visStart ? { note, visStart, visDur: visEnd - visStart } : null
      })
      .filter((item): item is { readonly note: (typeof clip.notes)[number]; readonly visStart: number; readonly visDur: number } => item !== null)
    if (visibleNotes.length === 0) {
      return <div className={styles.midiNotes} aria-hidden="true" />
    }
    let minPitch = visibleNotes[0].note.pitch
    let maxPitch = visibleNotes[0].note.pitch
    for (const item of visibleNotes) {
      if (item.note.pitch < minPitch) minPitch = item.note.pitch
      if (item.note.pitch > maxPitch) maxPitch = item.note.pitch
    }
    const pitchSpan = Math.max(12, maxPitch - minPitch)
    return (
      <div className={styles.midiNotes} aria-hidden="true">
        {visibleNotes.map(({ note, visStart, visDur }, idx) => {
          const leftPct = Math.min(98, (visStart / safeDur) * 100)
          const widthPct = Math.max(1.2, Math.min(100 - leftPct, (visDur / safeDur) * 100))
          const topPct = 14 + (1 - (note.pitch - minPitch) / pitchSpan) * 68
          return (
            <span
              key={note.id ?? idx}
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
})

export interface TimelineGridProps {
  readonly trackHeaderWidthPx?: number | null
  readonly trackRowHeightPx?: number | null
  readonly onPreviewTrackHeaderWidth?: (px: number) => number
  readonly onCommitTrackHeaderWidth?: (px: number | null) => void
  readonly onPreviewTrackRowHeight?: (px: number) => number
  readonly onCommitTrackRowHeight?: (px: number | null) => void
}

export function TimelineGrid({
  trackHeaderWidthPx = null,
  trackRowHeightPx = null,
  onPreviewTrackHeaderWidth,
  onCommitTrackHeaderWidth,
  onPreviewTrackRowHeight,
  onCommitTrackRowHeight,
}: TimelineGridProps = {}) {
  const {
    renameTrack,
    setTrackColor,
    reorderTrack,
    duplicateTrack,
    moveClip,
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
    rewindScrollSeq,
    trimClip,
    getAssetPeaks,
    getAssetAudioBuffer,
    togglePlay,
    seek,
    selectTrack,
    selectClip,
    selectAutomationPoint,
    requestDeleteTrack,
    openTrackFx,
    toggleAutomationOverlay,
    setActiveAutomationLane,
    toggleTrackMonitor,
    importAudioFiles,
    setNotice,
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
  const isPlaying = snapshot.isPlaying

  const [editingTrackId, setEditingTrackId] = useState<string | null>(null)
  const [editingTrackName, setEditingTrackName] = useState('')
  const [colorPickerTrackId, setColorPickerTrackId] = useState<string | null>(null)
  const [playheadSnapMode, setPlayheadSnapMode] = useState<'smooth' | 'beat'>('smooth')
  const renameCancelledRef = useRef(false)
  const [fileDropState, setFileDropState] = useState<{
    readonly targetTrackId: string | null
    readonly tick: number
    readonly isMultiFile: boolean
  } | null>(null)
  const fileDragDepthRef = useRef(0)

  const scrollContainerRef = useRef<HTMLElement>(null)
  const cornerCellRef = useRef<HTMLDivElement>(null)
  const rulerCellRef = useRef<HTMLDivElement>(null)
  const playheadRef = useRef<HTMLDivElement>(null)
  const playheadOverlayRef = useRef<HTMLDivElement>(null)
  const rulerHandleRef = useRef<HTMLDivElement>(null)
  const snapGuideRef = useRef<HTMLDivElement>(null)
  const dragTooltipRef = useRef<HTMLDivElement>(null)
  const isScrubbingRef = useRef(false)
  const scrubPointerIdRef = useRef<number | null>(null)
  const rulerBlurHandlerRef = useRef<(() => void) | null>(null)
  const wasPlayingRef = useRef(false)
  const lastScrubTickRef = useRef<number | null>(null)
  const clipDragRef = useRef<ClipDragSession | null>(null)
  const clipTrimRef = useRef<ClipTrimSession | null>(null)
  const suppressClipClickRef = useRef(false)
  const headerResizeRef = useRef<{
    pointerId: number
    element: HTMLDivElement
    startX: number
    startWidth: number
    lastWidth: number
    hasMoved: boolean
    windowBlurHandler: (() => void) | null
  } | null>(null)
  const rowResizeRef = useRef<{
    pointerId: number
    element: HTMLDivElement
    startY: number
    startHeight: number
    lastHeight: number
    hasMoved: boolean
    windowBlurHandler: (() => void) | null
  } | null>(null)

  const ticksPerBeat = getTicksPerBeat(project.timeSignature)
  const ticksPerBar = getTicksPerBar(project.timeSignature)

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
      Math.max(MIN_TIMELINE_BARS * ticksPerBar, maxClipEndTick + TAIL_PADDING_BARS * ticksPerBar),
    )
  }, [project.tracks, project.bpm, ticksPerBar])

  const totalBars = Math.ceil(totalTicks / ticksPerBar)
  const timelineWidthPx = ticksToPx(totalTicks, ui.pxPerBeat)
  const beatWidthPx = ticksToPx(ticksPerBeat, ui.pxPerBeat)
  const barWidthPx = ticksToPx(ticksPerBar, ui.pxPerBeat)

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
          `${ticksToBarBeatTick(tick, project.timeSignature)} (${formatTimecode(tick, project.bpm)})`,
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
  }, [transport, ui.pxPerBeat, project.bpm, project.timeSignature, hasTracks])

  // Snap horizontal scroll back to the start whenever rewind() is triggered (playing or stopped)
  useEffect(() => {
    if (rewindScrollSeq === 0) {
      return
    }
    const resetScrollLeft = () => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollLeft = 0
      }
    }
    resetScrollLeft()
    const rafId = window.requestAnimationFrame(resetScrollLeft)
    return () => {
      window.cancelAnimationFrame(rafId)
    }
  }, [rewindScrollSeq])

  const getTickFromClientX = (clientX: number, snapGridTicks: number | null): number => {
    const rect = rulerCellRef.current?.getBoundingClientRect()
    if (!rect) {
      return 0
    }
    const offsetX = Math.max(0, Math.min(timelineWidthPx, clientX - rect.left))
    const rawTick = pxToTicks(offsetX, ui.pxPerBeat)
    const snapped = snapGridTicks !== null ? snapTicks(rawTick, snapGridTicks) : rawTick
    return Math.min(totalTicks, Math.max(0, snapped))
  }

  const getPlayheadSnapGrid = (shiftKey: boolean): number | null =>
    (playheadSnapMode === 'beat' ? !shiftKey : shiftKey) ? ticksPerBeat : null

  const abortRulerScrub = () => {
    if (rulerBlurHandlerRef.current) {
      window.removeEventListener('blur', rulerBlurHandlerRef.current)
      rulerBlurHandlerRef.current = null
    }
    if (!isScrubbingRef.current) {
      return
    }
    const pointerId = scrubPointerIdRef.current
    if (pointerId !== null && rulerCellRef.current?.hasPointerCapture(pointerId)) {
      try {
        rulerCellRef.current.releasePointerCapture(pointerId)
      } catch {
        // ignore if already released
      }
    }
    isScrubbingRef.current = false
    scrubPointerIdRef.current = null
    if (rulerCellRef.current) {
      delete rulerCellRef.current.dataset.scrubbing
    }
    lastScrubTickRef.current = null
    if (wasPlayingRef.current) {
      wasPlayingRef.current = false
      transport.play()
    }
  }

  const handleRulerPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (isInputLocked || event.button !== 0) {
      return
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    scrubPointerIdRef.current = event.pointerId
    isScrubbingRef.current = true
    event.currentTarget.dataset.scrubbing = 'true'

    if (rulerBlurHandlerRef.current) {
      window.removeEventListener('blur', rulerBlurHandlerRef.current)
    }
    const onBlur = () => abortRulerScrub()
    rulerBlurHandlerRef.current = onBlur
    window.addEventListener('blur', onBlur)

    const snap = transport.getSnapshot()
    wasPlayingRef.current = snap.isPlaying && !snap.isRecording
    if (wasPlayingRef.current) {
      transport.pause()
    }

    const nextTick = getTickFromClientX(event.clientX, getPlayheadSnapGrid(event.shiftKey))
    lastScrubTickRef.current = nextTick
    seek(nextTick)
  }

  const handleRulerPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isScrubbingRef.current || scrubPointerIdRef.current !== event.pointerId) {
      return
    }
    const nextTick = getTickFromClientX(event.clientX, getPlayheadSnapGrid(event.shiftKey))
    lastScrubTickRef.current = nextTick
    seek(nextTick)
  }

  const finishRulerScrub = (event: PointerEvent<HTMLDivElement>) => {
    if (!isScrubbingRef.current || scrubPointerIdRef.current !== event.pointerId) {
      return
    }
    if (rulerBlurHandlerRef.current) {
      window.removeEventListener('blur', rulerBlurHandlerRef.current)
      rulerBlurHandlerRef.current = null
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    isScrubbingRef.current = false
    scrubPointerIdRef.current = null
    delete event.currentTarget.dataset.scrubbing

    const finalTick = lastScrubTickRef.current ?? getTickFromClientX(event.clientX, getPlayheadSnapGrid(event.shiftKey))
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
    const nextTick = getTickFromClientX(event.clientX, getPlayheadSnapGrid(event.shiftKey))
    seek(nextTick)
    if (!transport.getSnapshot().isPlaying) {
      togglePlay()
    }
  }

  const handleTrackHeaderClick = useCallback(
    (track: Track) => {
      selectTrack(track.id)
      if (window.matchMedia('(max-width: 767px)').matches) {
        setMobileOverlay('trackDetail')
      }
    },
    [selectTrack, setMobileOverlay],
  )

  const startTrackRename = useCallback(
    (track: Track) => {
      if (isReadOnly || isInputLocked) {
        return
      }
      renameCancelledRef.current = false
      setEditingTrackId(track.id)
      setEditingTrackName(track.name)
    },
    [isReadOnly, isInputLocked],
  )

  // Close inline track color picker on outside click or Escape
  useEffect(() => {
    if (!colorPickerTrackId) {
      return
    }
    const onPointerDown = (event: globalThis.PointerEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null
      if (target?.closest('[data-color-picker-container="true"]')) {
        return
      }
      setColorPickerTrackId(null)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setColorPickerTrackId(null)
      }
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [colorPickerTrackId])

  // Keyboard ArrowLeft / ArrowRight clip movement when a clip is selected (1/16 note, Shift = 1 beat)
  useEffect(() => {
    if (!ui.selectedClipId || isReadOnly || isInputLocked) {
      return
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return
      }
      if (document.querySelector('dialog[open]') !== null) {
        return
      }
      const target = event.target instanceof HTMLElement ? event.target : null
      if (target) {
        const tag = target.tagName
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable ||
          target.closest(
            '[role="slider"], [role="tablist"], [role="tab"], [role="separator"], [role="radio"], [role="radiogroup"], [role="listbox"], [role="menu"]',
          ) !== null
        ) {
          return
        }
        if (target.closest('[data-clip-id]') !== null) {
          // Handled directly by clip's onKeyDown
          return
        }
        const isBody = target === document.body || target === document.documentElement
        if (!isBody && target.closest('[data-testid="timeline-drop-zone"]') === null) {
          return
        }
      }
      for (const track of project.tracks) {
        const clip = track.clips.find((c) => c.id === ui.selectedClipId)
        if (clip) {
          if (ui.automationTrackId === track.id) {
            return
          }
          event.preventDefault()
          const step = event.shiftKey ? ticksPerBeat : TICKS_PER_SIXTEENTH
          const delta = event.key === 'ArrowLeft' ? -step : step
          moveClip(project.id, track.id, clip.id, clip.startTick + delta)
          return
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [
    ui.selectedClipId,
    ui.automationTrackId,
    isReadOnly,
    isInputLocked,
    project.id,
    project.tracks,
    ticksPerBeat,
    moveClip,
  ])

  // F2 shortcut to immediately rename the selected track
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== 'F2' ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isReadOnly ||
        isInputLocked
      ) {
        return
      }
      if (document.querySelector('dialog[open]') !== null) {
        return
      }
      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      const selected = project.tracks.find((track) => track.id === ui.selectedTrackId)
      if (!selected) {
        return
      }
      event.preventDefault()
      renameCancelledRef.current = false
      setEditingTrackId(selected.id)
      setEditingTrackName(selected.name)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isReadOnly, isInputLocked, project.tracks, ui.selectedTrackId])

  const commitTrackRename = useCallback(
    (trackId: string, rawName: string) => {
      setEditingTrackId(null)
      if (renameCancelledRef.current) {
        renameCancelledRef.current = false
        return
      }
      const trimmed = rawName.trim().slice(0, 48)
      if (trimmed.length > 0) {
        renameTrack(project.id, trackId, trimmed)
      }
    },
    [project.id, renameTrack],
  )

  const cancelTrackRename = useCallback(() => {
    renameCancelledRef.current = true
    setEditingTrackId(null)
  }, [])

  const handleToggleMute = useCallback(
    (trackId: string) => toggleMute(project.id, trackId),
    [project.id, toggleMute],
  )
  const handleToggleSolo = useCallback(
    (trackId: string) => toggleSolo(project.id, trackId),
    [project.id, toggleSolo],
  )
  const handleToggleArm = useCallback(
    (trackId: string) => toggleArm(project.id, trackId),
    [project.id, toggleArm],
  )
  const handleSetTrackVolume = useCallback(
    (trackId: string, volume: number) => setTrackVolume(project.id, trackId, volume),
    [project.id, setTrackVolume],
  )
  const handleToggleColorPicker = useCallback((trackId: string) => {
    setColorPickerTrackId((prev) => (prev === trackId ? null : trackId))
  }, [])
  const handleSelectTrackColor = useCallback(
    (trackId: string, color: string) => {
      setTrackColor(project.id, trackId, color)
      setColorPickerTrackId(null)
    },
    [project.id, setTrackColor],
  )
  const handleReorderTrack = useCallback(
    (trackId: string, direction: 'up' | 'down') => reorderTrack(project.id, trackId, direction),
    [project.id, reorderTrack],
  )
  const handleDuplicateTrack = useCallback(
    (track: Track) => {
      const newId = duplicateTrack(project.id, track.id)
      if (newId) {
        selectTrack(newId)
        setNotice(`トラック「${track.name}」を複製しました`)
      }
    },
    [project.id, duplicateTrack, selectTrack, setNotice],
  )
  const handleResetHeaderWidth = useCallback(() => {
    onCommitTrackHeaderWidth?.(null)
  }, [onCommitTrackHeaderWidth])
  const handleResetRowHeight = useCallback(() => {
    onCommitTrackRowHeight?.(null)
  }, [onCommitTrackRowHeight])

  const clearSnapFeedback = () => {
    if (playheadRef.current) {
      delete playheadRef.current.dataset.magnetActive
    }
    if (rulerHandleRef.current) {
      delete rulerHandleRef.current.dataset.magnetActive
    }
    if (snapGuideRef.current) {
      delete snapGuideRef.current.dataset.active
      delete snapGuideRef.current.dataset.snapKind
    }
  }

  const updateSnapFeedback = (
    snappedKind: 'none' | 'playhead' | 'clip-edge' | 'grid',
    guideTick: number | null,
  ) => {
    if (snappedKind === 'playhead') {
      if (playheadRef.current) {
        playheadRef.current.dataset.magnetActive = 'true'
      }
      if (rulerHandleRef.current) {
        rulerHandleRef.current.dataset.magnetActive = 'true'
      }
      if (snapGuideRef.current) {
        delete snapGuideRef.current.dataset.active
        delete snapGuideRef.current.dataset.snapKind
      }
      return
    }

    if (playheadRef.current) {
      delete playheadRef.current.dataset.magnetActive
    }
    if (rulerHandleRef.current) {
      delete rulerHandleRef.current.dataset.magnetActive
    }

    if (snapGuideRef.current) {
      if ((snappedKind === 'clip-edge' || snappedKind === 'grid') && guideTick !== null) {
        const x = ticksToPx(guideTick, ui.pxPerBeat)
        snapGuideRef.current.style.transform = `translate3d(${x}px, 0, 0)`
        snapGuideRef.current.dataset.snapKind = snappedKind
        snapGuideRef.current.dataset.active = 'true'
      } else {
        delete snapGuideRef.current.dataset.active
        delete snapGuideRef.current.dataset.snapKind
      }
    }
  }

  const updateDragTooltip = (
    tooltipY: number,
    targetTick: number,
    snappedKind: 'none' | 'playhead' | 'clip-edge' | 'grid',
  ) => {
    const tooltip = dragTooltipRef.current
    if (!tooltip) return
    const x = Math.min(
      Math.max(4, ticksToPx(targetTick, ui.pxPerBeat)),
      Math.max(4, timelineWidthPx - 56),
    )
    tooltip.textContent = formatDragBarBeat(targetTick, project.timeSignature)
    tooltip.style.transform = `translate3d(${x}px, ${tooltipY}px, 0)`
    tooltip.dataset.active = 'true'
    tooltip.dataset.snapKind = snappedKind
  }

  const cleanupClipTrimSession = (session: ClipTrimSession, restoreOriginalStyle: boolean) => {
    if (session.windowBlurHandler) {
      window.removeEventListener('blur', session.windowBlurHandler)
      session.windowBlurHandler = null
    }
    if (restoreOriginalStyle) {
      session.element.style.left = `${session.origLeftPx}px`
      session.element.style.width = `${session.origWidthPx}px`
    }
    delete session.element.dataset.trimming
    delete session.element.dataset.snapKind
    if (dragTooltipRef.current) {
      delete dragTooltipRef.current.dataset.active
      delete dragTooltipRef.current.dataset.snapKind
    }
    clearSnapFeedback()
  }

  const cleanupClipDragSession = (session: ClipDragSession) => {
    if (session.longPressTimerId !== null) {
      window.clearTimeout(session.longPressTimerId)
      session.longPressTimerId = null
    }
    if (session.touchMoveBlocker) {
      window.removeEventListener('touchmove', session.touchMoveBlocker)
      session.touchMoveBlocker = null
    }
    if (session.windowBlurHandler) {
      window.removeEventListener('blur', session.windowBlurHandler)
      session.windowBlurHandler = null
    }
    if (session.isTouch) {
      session.element.style.touchAction = session.prevElementTouchAction
      if (scrollContainerRef.current) {
        scrollContainerRef.current.style.touchAction = session.prevContainerTouchAction
      }
    }
    session.element.style.transform = ''
    delete session.element.dataset.dragging
    delete session.element.dataset.snapKind
    if (dragTooltipRef.current) {
      delete dragTooltipRef.current.dataset.active
      delete dragTooltipRef.current.dataset.snapKind
    }
    clearSnapFeedback()
  }

  // Ensure timers, touch blockers, and blur listeners are always cleaned up on unmount
  useEffect(() => {
    return () => {
      const session = clipDragRef.current
      if (session) {
        clipDragRef.current = null
        cleanupClipDragSession(session)
      }
      const trimSession = clipTrimRef.current
      if (trimSession) {
        clipTrimRef.current = null
        cleanupClipTrimSession(trimSession, true)
      }
      if (rulerBlurHandlerRef.current) {
        window.removeEventListener('blur', rulerBlurHandlerRef.current)
        rulerBlurHandlerRef.current = null
      }
      const headerDrag = headerResizeRef.current
      if (headerDrag) {
        headerResizeRef.current = null
        if (headerDrag.windowBlurHandler) {
          window.removeEventListener('blur', headerDrag.windowBlurHandler)
        }
        delete headerDrag.element.dataset.resizing
      }
      const rowDrag = rowResizeRef.current
      if (rowDrag) {
        rowResizeRef.current = null
        if (rowDrag.windowBlurHandler) {
          window.removeEventListener('blur', rowDrag.windowBlurHandler)
        }
        delete rowDrag.element.dataset.resizing
      }
    }
  }, [])

  const applyClipDragAtClientX = (
    session: ClipDragSession,
    clientX: number,
    magneticEnabled: boolean,
  ) => {
    const rawDxPx = clientX - session.startClientX
    const deltaTicks = Math.round((rawDxPx / ui.pxPerBeat) * PPQ)
    const rawTick = session.origStartTick + deltaTicks

    const result = computeMagneticDragTick({
      rawTick,
      effectiveDurationTicks: session.effectiveDurationTicks,
      pxPerBeat: ui.pxPerBeat,
      playheadTick: transport.getCurrentTick(),
      siblingClips: session.siblingClips,
      timeSignature: project.timeSignature,
      magneticEnabled,
    })

    session.lastTargetTick = result.tick
    const dxPx =
      ticksToPx(result.tick, ui.pxPerBeat) - ticksToPx(session.origStartTick, ui.pxPerBeat)
    session.element.style.transform = `translate3d(${dxPx}px, -4px, 0) scale(1.02)`
    session.element.dataset.snapKind = result.snappedKind
    updateSnapFeedback(result.snappedKind, result.guideTick)
    updateDragTooltip(session.tooltipY, result.tick, result.snappedKind)

    const nextSnapKey =
      result.snappedKind === 'none'
        ? 'none'
        : `${result.snappedKind}:${String(result.guideTick)}`
    if (nextSnapKey !== 'none' && nextSnapKey !== session.lastSnapKey) {
      triggerHaptic(8)
    }
    session.lastSnapKey = nextSnapKey
  }

  const handleClipPointerDown = (
    event: PointerEvent<HTMLDivElement>,
    track: Track,
    clip: Clip,
    effectiveDurationTicks: number,
    isEditingAuto: boolean,
  ) => {
    if (
      isInputLocked ||
      isReadOnly ||
      isEditingAuto ||
      event.button !== 0
    ) {
      return
    }
    const targetEl = event.target instanceof HTMLElement ? event.target : null
    if (targetEl?.closest('[data-trim-edge]')) {
      return
    }
    event.stopPropagation()

    // Clean up any stale drag session defensively
    if (clipDragRef.current) {
      cleanupClipDragSession(clipDragRef.current)
      clipDragRef.current = null
    }

    const siblingClips: SiblingClipRange[] = []
    for (const sibling of track.clips) {
      if (sibling.id === clip.id) continue
      const dur = getEffectiveClipDurationTicks(sibling, project.bpm)
      siblingClips.push({
        startTick: sibling.startTick,
        endTick: sibling.startTick + dur,
      })
    }

    const isTouch = event.pointerType === 'touch'
    const element = event.currentTarget
    const laneEl = element.parentElement
    const overlayTop = playheadOverlayRef.current?.offsetTop ?? 0
    const laneTop = laneEl ? laneEl.offsetTop - overlayTop : 0
    const tooltipY = laneTop >= 28 ? laneTop - 26 : laneTop + 4
    const session: ClipDragSession = {
      pointerId: event.pointerId,
      isTouch,
      trackId: track.id,
      clipId: clip.id,
      element,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origStartTick: clip.startTick,
      effectiveDurationTicks,
      tooltipY,
      siblingClips,
      prevElementTouchAction: element.style.touchAction,
      prevContainerTouchAction: scrollContainerRef.current?.style.touchAction ?? '',
      longPressReady: !isTouch,
      longPressTimerId: null,
      touchMoveBlocker: null,
      windowBlurHandler: null,
      hasMoved: false,
      lastTargetTick: clip.startTick,
      lastSnapKey: 'none',
    }

    const onWindowBlur = () => {
      if (clipDragRef.current !== session) {
        return
      }
      clipDragRef.current = null
      try {
        if (session.element.hasPointerCapture(session.pointerId)) {
          session.element.releasePointerCapture(session.pointerId)
        }
      } catch {
        // ignore if already released
      }
      cleanupClipDragSession(session)
    }
    session.windowBlurHandler = onWindowBlur
    window.addEventListener('blur', onWindowBlur)

    if (isTouch) {
      session.longPressTimerId = window.setTimeout(() => {
        if (clipDragRef.current !== session) {
          return
        }
        session.longPressTimerId = null
        session.longPressReady = true
        session.hasMoved = true
        session.element.style.touchAction = 'none'
        if (scrollContainerRef.current) {
          scrollContainerRef.current.style.touchAction = 'none'
        }
        const blockTouchScroll = (touchEv: TouchEvent) => {
          if (touchEv.cancelable) {
            touchEv.preventDefault()
          }
        }
        session.touchMoveBlocker = blockTouchScroll
        window.addEventListener('touchmove', blockTouchScroll, { passive: false })
        try {
          session.element.setPointerCapture(session.pointerId)
        } catch {
          // ignore if pointer capture unavailable
        }
        session.element.dataset.dragging = 'true'
        session.element.style.transform = 'translate3d(0px, -4px, 0) scale(1.02)'
        updateDragTooltip(session.tooltipY, session.origStartTick, 'none')
        triggerHaptic(14)
      }, TOUCH_LONG_PRESS_MS)
    }

    clipDragRef.current = session
  }

  const handleClipPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const session = clipDragRef.current
    if (!session || session.pointerId !== event.pointerId) {
      return
    }
    const rawDx = event.clientX - session.startClientX
    const rawDy = event.clientY - session.startClientY

    // Touch before 220ms long-press activation: if moved >= 8px, cancel and let native scroll proceed
    if (session.isTouch && !session.longPressReady) {
      if (Math.hypot(rawDx, rawDy) >= TOUCH_SCROLL_CANCEL_PX) {
        clipDragRef.current = null
        cleanupClipDragSession(session)
      }
      return
    }

    if (!session.hasMoved) {
      if (Math.abs(rawDx) < CLIP_DRAG_THRESHOLD_PX) {
        return
      }
      session.hasMoved = true
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // ignore if pointer capture unavailable
      }
      session.element.dataset.dragging = 'true'
    }

    event.preventDefault()
    applyClipDragAtClientX(session, event.clientX, !event.shiftKey)
  }

  const finishClipDrag = (event: PointerEvent<HTMLDivElement>, commit: boolean) => {
    const session = clipDragRef.current
    if (!session || session.pointerId !== event.pointerId) {
      return
    }
    clipDragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    const didActivateDrag = session.hasMoved && session.longPressReady
    const finalTick = session.lastTargetTick
    const origTick = session.origStartTick
    const trackId = session.trackId
    const clipId = session.clipId

    cleanupClipDragSession(session)

    if (didActivateDrag) {
      suppressClipClickRef.current = true
      if (commit && finalTick !== origTick) {
        moveClip(project.id, trackId, clipId, finalTick)
      }
      selectClip(trackId, clipId)
    }
  }

  const handleClipTrimPointerDown = (
    event: PointerEvent<HTMLDivElement>,
    track: Track,
    clip: Clip,
    edge: ClipTrimEdge,
    effectiveDurationTicks: number,
    origLeftPx: number,
    origWidthPx: number,
    isEditingAuto: boolean,
  ) => {
    if (isInputLocked || isReadOnly || isEditingAuto || event.button !== 0) {
      return
    }
    event.preventDefault()
    event.stopPropagation()

    if (clipDragRef.current) {
      cleanupClipDragSession(clipDragRef.current)
      clipDragRef.current = null
    }
    if (clipTrimRef.current) {
      cleanupClipTrimSession(clipTrimRef.current, true)
      clipTrimRef.current = null
    }

    const handleElement = event.currentTarget
    const clipElement = handleElement.closest<HTMLDivElement>('[data-clip-id]')
    if (!clipElement) {
      return
    }

    const siblingClips: SiblingClipRange[] = []
    for (const sibling of track.clips) {
      if (sibling.id === clip.id) continue
      const dur = getEffectiveClipDurationTicks(sibling, project.bpm)
      siblingClips.push({
        startTick: sibling.startTick,
        endTick: sibling.startTick + dur,
      })
    }

    const bounds = computeClipTrimBounds(clip, edge, project.bpm)
    const origEndTick = clip.startTick + effectiveDurationTicks
    const origEdgeTick = edge === 'left' ? clip.startTick : origEndTick
    const laneEl = clipElement.parentElement
    const overlayTop = playheadOverlayRef.current?.offsetTop ?? 0
    const laneTop = laneEl ? laneEl.offsetTop - overlayTop : 0
    const tooltipY = laneTop >= 28 ? laneTop - 26 : laneTop + 4

    const session: ClipTrimSession = {
      pointerId: event.pointerId,
      edge,
      trackId: track.id,
      clipId: clip.id,
      element: clipElement,
      handleElement,
      startClientX: event.clientX,
      origStartTick: clip.startTick,
      origEndTick,
      origEdgeTick,
      origLeftPx,
      origWidthPx,
      minTick: bounds.minTick,
      maxTick: bounds.maxTick,
      tooltipY,
      siblingClips,
      windowBlurHandler: null,
      hasMoved: false,
      lastEdgeTick: origEdgeTick,
      lastSnapKey: 'none',
    }

    try {
      handleElement.setPointerCapture(event.pointerId)
    } catch {
      // ignore if pointer capture unavailable
    }

    const onWindowBlur = () => {
      if (clipTrimRef.current !== session) {
        return
      }
      clipTrimRef.current = null
      try {
        if (session.handleElement.hasPointerCapture(session.pointerId)) {
          session.handleElement.releasePointerCapture(session.pointerId)
        }
      } catch {
        // ignore
      }
      cleanupClipTrimSession(session, true)
    }
    session.windowBlurHandler = onWindowBlur
    window.addEventListener('blur', onWindowBlur)

    clipElement.dataset.trimming = edge
    updateDragTooltip(tooltipY, origEdgeTick, 'none')
    clipTrimRef.current = session
    selectClip(track.id, clip.id)
  }

  const handleClipTrimPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const session = clipTrimRef.current
    if (!session || session.pointerId !== event.pointerId) {
      return
    }
    event.preventDefault()
    event.stopPropagation()

    const rawDxPx = event.clientX - session.startClientX
    if (!session.hasMoved && Math.abs(rawDxPx) >= 1) {
      session.hasMoved = true
    }
    const deltaTicks = Math.round((rawDxPx / ui.pxPerBeat) * PPQ)
    const rawEdgeTick = session.origEdgeTick + deltaTicks

    const result = computeMagneticTrimTick({
      rawEdgeTick,
      minTick: session.minTick,
      maxTick: session.maxTick,
      pxPerBeat: ui.pxPerBeat,
      playheadTick: transport.getCurrentTick(),
      siblingClips: session.siblingClips,
      timeSignature: project.timeSignature,
      magneticEnabled: !event.shiftKey,
    })

    session.lastEdgeTick = result.tick
    if (session.edge === 'right') {
      const nextWidthPx = Math.max(
        18,
        ticksToPx(result.tick - session.origStartTick, ui.pxPerBeat),
      )
      session.element.style.width = `${nextWidthPx}px`
    } else {
      const nextLeftPx = ticksToPx(result.tick, ui.pxPerBeat)
      const nextWidthPx = Math.max(
        18,
        ticksToPx(session.origEndTick - result.tick, ui.pxPerBeat),
      )
      session.element.style.left = `${nextLeftPx}px`
      session.element.style.width = `${nextWidthPx}px`
    }

    session.element.dataset.snapKind = result.snappedKind
    updateSnapFeedback(result.snappedKind, result.guideTick)
    updateDragTooltip(session.tooltipY, result.tick, result.snappedKind)

    const nextSnapKey =
      result.snappedKind === 'none'
        ? 'none'
        : `${result.snappedKind}:${String(result.guideTick)}`
    if (nextSnapKey !== 'none' && nextSnapKey !== session.lastSnapKey) {
      triggerHaptic(8)
    }
    session.lastSnapKey = nextSnapKey
  }

  const finishClipTrim = (event: PointerEvent<HTMLDivElement>, commit: boolean) => {
    const session = clipTrimRef.current
    if (!session || session.pointerId !== event.pointerId) {
      return
    }
    event.stopPropagation()
    clipTrimRef.current = null
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
    } catch {
      // ignore
    }

    const shouldCommit = commit && session.hasMoved && session.lastEdgeTick !== session.origEdgeTick
    cleanupClipTrimSession(session, !shouldCommit)
    suppressClipClickRef.current = true

    if (shouldCommit) {
      trimClip(project.id, session.trackId, session.clipId, session.edge, session.lastEdgeTick)
    }
  }

  const handleHeaderResizeDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || !onPreviewTrackHeaderWidth) {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      const targetEl = event.currentTarget
      targetEl.setPointerCapture(event.pointerId)
      const startWidth =
        cornerCellRef.current?.getBoundingClientRect().width ?? trackHeaderWidthPx ?? 250
      const drag: NonNullable<typeof headerResizeRef.current> = {
        pointerId: event.pointerId,
        element: targetEl,
        startX: event.clientX,
        startWidth,
        lastWidth: Math.round(startWidth),
        hasMoved: false,
        windowBlurHandler: null,
      }
      const onBlur = () => {
        if (headerResizeRef.current !== drag) return
        headerResizeRef.current = null
        window.removeEventListener('blur', onBlur)
        drag.windowBlurHandler = null
        try {
          if (drag.element.hasPointerCapture(drag.pointerId)) {
            drag.element.releasePointerCapture(drag.pointerId)
          }
        } catch {
          // ignore
        }
        delete drag.element.dataset.resizing
        if (drag.hasMoved) {
          onCommitTrackHeaderWidth?.(trackHeaderWidthPx)
        }
      }
      drag.windowBlurHandler = onBlur
      window.addEventListener('blur', onBlur)
      headerResizeRef.current = drag
      targetEl.dataset.resizing = 'true'
    },
    [onPreviewTrackHeaderWidth, onCommitTrackHeaderWidth, trackHeaderWidthPx],
  )

  const handleHeaderResizeMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const drag = headerResizeRef.current
      if (!drag || drag.pointerId !== event.pointerId || !onPreviewTrackHeaderWidth) {
        return
      }
      const nextWidth = onPreviewTrackHeaderWidth(drag.startWidth + (event.clientX - drag.startX))
      drag.lastWidth = nextWidth
      drag.hasMoved = true
      if (event.currentTarget.getAttribute('role') === 'separator') {
        event.currentTarget.setAttribute('aria-valuenow', String(nextWidth))
      }
    },
    [onPreviewTrackHeaderWidth],
  )

  const finishHeaderResize = useCallback(
    (event: PointerEvent<HTMLDivElement>, commit: boolean) => {
      const drag = headerResizeRef.current
      if (!drag || drag.pointerId !== event.pointerId) {
        return
      }
      headerResizeRef.current = null
      if (drag.windowBlurHandler) {
        window.removeEventListener('blur', drag.windowBlurHandler)
        drag.windowBlurHandler = null
      }
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      delete event.currentTarget.dataset.resizing
      if (commit && drag.hasMoved) {
        onCommitTrackHeaderWidth?.(drag.lastWidth)
      } else if (!commit && drag.hasMoved) {
        onCommitTrackHeaderWidth?.(trackHeaderWidthPx)
      }
    },
    [onCommitTrackHeaderWidth, trackHeaderWidthPx],
  )

  const handleHeaderResizeKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!onCommitTrackHeaderWidth) {
      return
    }
    const base = Math.round(
      cornerCellRef.current?.getBoundingClientRect().width ?? trackHeaderWidthPx ?? 250,
    )
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      onCommitTrackHeaderWidth(base + 10)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      onCommitTrackHeaderWidth(base - 10)
    }
  }

  const handleRowResizeDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || !onPreviewTrackRowHeight) {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      const targetEl = event.currentTarget
      targetEl.setPointerCapture(event.pointerId)
      const rowEl = targetEl.parentElement
      const startHeight = rowEl?.getBoundingClientRect().height ?? trackRowHeightPx ?? 90
      const drag: NonNullable<typeof rowResizeRef.current> = {
        pointerId: event.pointerId,
        element: targetEl,
        startY: event.clientY,
        startHeight,
        lastHeight: Math.round(startHeight),
        hasMoved: false,
        windowBlurHandler: null,
      }
      const onBlur = () => {
        if (rowResizeRef.current !== drag) return
        rowResizeRef.current = null
        window.removeEventListener('blur', onBlur)
        drag.windowBlurHandler = null
        try {
          if (drag.element.hasPointerCapture(drag.pointerId)) {
            drag.element.releasePointerCapture(drag.pointerId)
          }
        } catch {
          // ignore
        }
        delete drag.element.dataset.resizing
        if (drag.hasMoved) {
          onCommitTrackRowHeight?.(trackRowHeightPx)
        }
      }
      drag.windowBlurHandler = onBlur
      window.addEventListener('blur', onBlur)
      rowResizeRef.current = drag
      targetEl.dataset.resizing = 'true'
    },
    [onPreviewTrackRowHeight, onCommitTrackRowHeight, trackRowHeightPx],
  )

  const handleRowResizeMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const drag = rowResizeRef.current
      if (!drag || drag.pointerId !== event.pointerId || !onPreviewTrackRowHeight) {
        return
      }
      const nextHeight = onPreviewTrackRowHeight(drag.startHeight + (event.clientY - drag.startY))
      drag.lastHeight = nextHeight
      drag.hasMoved = true
    },
    [onPreviewTrackRowHeight],
  )

  const finishRowResize = useCallback(
    (event: PointerEvent<HTMLDivElement>, commit: boolean) => {
      const drag = rowResizeRef.current
      if (!drag || drag.pointerId !== event.pointerId) {
        return
      }
      rowResizeRef.current = null
      if (drag.windowBlurHandler) {
        window.removeEventListener('blur', drag.windowBlurHandler)
        drag.windowBlurHandler = null
      }
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      delete event.currentTarget.dataset.resizing
      if (commit && drag.hasMoved) {
        onCommitTrackRowHeight?.(drag.lastHeight)
      } else if (!commit && drag.hasMoved) {
        onCommitTrackRowHeight?.(trackRowHeightPx)
      }
    },
    [onCommitTrackRowHeight, trackRowHeightPx],
  )

  const loopLeftPx = ticksToPx(project.loop.startTick, ui.pxPerBeat)
  const loopWidthPx = Math.max(
    0,
    ticksToPx(project.loop.endTick - project.loop.startTick, ui.pxPerBeat),
  )

  const isFileDragEvent = (event: DragEvent<HTMLElement>): boolean => {
    const types = event.dataTransfer?.types
    if (!types) {
      return false
    }
    return Array.from(types).includes('Files')
  }

  const handleTimelineDragEnter = (event: DragEvent<HTMLElement>) => {
    if (!isFileDragEvent(event)) {
      return
    }
    event.preventDefault()
    fileDragDepthRef.current += 1
  }

  const handleTimelineDragOver = (event: DragEvent<HTMLElement>) => {
    if (!isFileDragEvent(event)) {
      return
    }
    event.preventDefault()
    if (isReadOnly || isInputLocked) {
      event.dataTransfer.dropEffect = 'none'
      if (fileDropState !== null) {
        setFileDropState(null)
      }
      return
    }
    event.dataTransfer.dropEffect = 'copy'
    const dropTick = getTickFromClientX(event.clientX, TICKS_PER_SIXTEENTH)
    const itemCount = event.dataTransfer.items?.length ?? 0
    const isMultiFile = itemCount > 1
    const targetEl = event.target instanceof HTMLElement ? event.target : null
    const laneEl = targetEl?.closest<HTMLElement>('[data-drop-track-id]')
    const targetTrackId =
      !isMultiFile && laneEl?.dataset.dropTrackKind === 'audio'
        ? (laneEl.dataset.dropTrackId ?? null)
        : null

    setFileDropState((prev) =>
      prev &&
      prev.targetTrackId === targetTrackId &&
      prev.tick === dropTick &&
      prev.isMultiFile === isMultiFile
        ? prev
        : { targetTrackId, tick: dropTick, isMultiFile },
    )
  }

  const handleTimelineDragLeave = (event: DragEvent<HTMLElement>) => {
    if (!isFileDragEvent(event)) {
      return
    }
    fileDragDepthRef.current = Math.max(0, fileDragDepthRef.current - 1)
    if (fileDragDepthRef.current === 0) {
      setFileDropState(null)
    }
  }

  const handleTimelineDrop = (event: DragEvent<HTMLElement>) => {
    if (!isFileDragEvent(event)) {
      return
    }
    event.preventDefault()
    fileDragDepthRef.current = 0
    setFileDropState(null)

    if (isReadOnly) {
      setNotice('読み取り専用モードのため音声ファイルをドロップできません。')
      return
    }
    if (isInputLocked) {
      setNotice('録音中は音声ファイルをドロップできません。')
      return
    }

    const files = Array.from(event.dataTransfer?.files ?? [])
    if (files.length === 0) {
      return
    }
    const dropTick = getTickFromClientX(event.clientX, TICKS_PER_SIXTEENTH)
    const targetEl = event.target instanceof HTMLElement ? event.target : null
    const laneEl = targetEl?.closest<HTMLElement>('[data-drop-track-id]')
    const targetTrackId =
      files.length === 1 && laneEl?.dataset.dropTrackKind === 'audio'
        ? (laneEl.dataset.dropTrackId ?? null)
        : null

    void importAudioFiles(files, { targetTrackId, startTick: dropTick })
  }

  return (
    <section
      ref={scrollContainerRef}
      className={`${styles.scrollContainer} ${
        fileDropState && fileDropState.targetTrackId === null
          ? styles.scrollContainerFileDrop
          : ''
      }`}
      aria-label="マルチトラックタイムライン"
      data-testid="timeline-drop-zone"
      onDragEnter={handleTimelineDragEnter}
      onDragOver={handleTimelineDragOver}
      onDragLeave={handleTimelineDragLeave}
      onDrop={handleTimelineDrop}
    >
      {fileDropState && (
        <div className={styles.fileDropBannerAnchor} aria-live="polite">
          <div className={styles.fileDropBanner} role="status">
            {fileDropState.targetTrackId
              ? 'この Audio トラックへ音声ファイルを配置'
              : fileDropState.isMultiFile
                ? '複数の音声ファイルを新規 Audio トラックへ配置'
                : '新規 Audio トラックを作成して音声ファイルを配置'}
          </div>
        </div>
      )}
      <div
        className={styles.grid}
        style={{
          ['--timeline-width' as string]: `${timelineWidthPx}px`,
          ['--beat-width' as string]: `${beatWidthPx}px`,
          ['--bar-width' as string]: `${barWidthPx}px`,
        }}
      >
        {/* Top-left sticky corner */}
        <div ref={cornerCellRef} className={styles.cornerCell}>
          <span className={styles.trackCount}>{project.tracks.length} トラック</span>
          <div className={styles.cornerActions}>
            <button
              type="button"
              className={`${styles.snapToggleBtn} ${playheadSnapMode === 'beat' ? styles.snapToggleBtnActive : ''}`}
              onClick={() =>
                setPlayheadSnapMode((prev) => (prev === 'beat' ? 'smooth' : 'beat'))
              }
              aria-pressed={playheadSnapMode === 'beat'}
              data-testid="playhead-snap-toggle"
              title="再生位置スナップ: 拍ごと / スムーズ切替"
            >
              <Magnet size={13} aria-hidden="true" />
              <span>{playheadSnapMode === 'beat' ? '拍' : '自由'}</span>
            </button>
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
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="トラックヘッダの幅を調整（ダブルクリックで標準サイズに戻す）"
            aria-valuemin={TRACK_HEADER_WIDTH_MIN}
            aria-valuemax={TRACK_HEADER_WIDTH_MAX}
            aria-valuenow={trackHeaderWidthPx ?? 250}
            tabIndex={0}
            className={styles.headerResizer}
            data-testid="track-header-resizer"
            title="左右ドラッグでトラックヘッダ幅を変更 / ダブルクリックで標準サイズに戻す"
            onPointerDown={handleHeaderResizeDown}
            onPointerMove={handleHeaderResizeMove}
            onPointerUp={(e) => finishHeaderResize(e, true)}
            onPointerCancel={(e) => finishHeaderResize(e, false)}
            onLostPointerCapture={(e) => finishHeaderResize(e, false)}
            onDoubleClick={() => onCommitTrackHeaderWidth?.(null)}
            onKeyDown={handleHeaderResizeKeyDown}
          />
        </div>

        {/* Sticky top ruler */}
        <div
          ref={rulerCellRef}
          className={styles.rulerCell}
          onPointerDown={handleRulerPointerDown}
          onPointerMove={handleRulerPointerMove}
          onPointerUp={finishRulerScrub}
          onPointerCancel={finishRulerScrub}
          onLostPointerCapture={finishRulerScrub}
          onDoubleClick={handleRulerDoubleClick}
          role="slider"
          aria-label="タイムラインルーラー（クリック・ドラッグでシーク、ダブルクリックで再生）"
          title="クリック/ドラッグで再生位置を移動（拍スナップ/スムーズ切替可・Shiftで一時反転）"
          aria-valuemin={0}
          aria-valuemax={totalTicks}
          tabIndex={0}
          onKeyDown={(e) => {
            if (isInputLocked) {
              return
            }
            if (e.key === 'ArrowRight') {
              e.preventDefault()
              seek(Math.min(totalTicks, transport.getCurrentTick() + ticksPerBeat))
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault()
              seek(Math.max(0, transport.getCurrentTick() - ticksPerBeat))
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
            data-playing={isPlaying ? 'true' : undefined}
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
          const inaudibleReason = getTrackInaudibleReason(track, project.tracks)
          const audible = inaudibleReason === null
          const selected = ui.selectedTrackId === track.id
          const gridRow = rowIndex + 2
          const isEditingAuto = ui.automationTrackId === track.id
          const hasActiveAuto =
            isVolumeAutomationActive(track) || isPanAutomationActive(track)
          const isEditingRename = editingTrackId === track.id

          return (
            <div key={track.id} className={styles.rowFragment}>
              <TrackHeaderRow
                track={track}
                rowIndex={rowIndex}
                totalTracks={project.tracks.length}
                gridRow={gridRow}
                audible={audible}
                inaudibleReason={inaudibleReason}
                selected={selected}
                isEditingAuto={isEditingAuto}
                hasActiveAuto={hasActiveAuto}
                isReadOnly={isReadOnly}
                isInputLocked={isInputLocked}
                isEditingRename={isEditingRename}
                editingTrackName={isEditingRename ? editingTrackName : ''}
                isColorPickerOpen={colorPickerTrackId === track.id}
                onSelectHeader={handleTrackHeaderClick}
                onStartRename={startTrackRename}
                onEditingNameChange={setEditingTrackName}
                onCommitRename={commitTrackRename}
                onCancelRename={cancelTrackRename}
                onToggleMute={handleToggleMute}
                onToggleSolo={handleToggleSolo}
                onToggleArm={handleToggleArm}
                onToggleMonitor={toggleTrackMonitor}
                onSetVolume={handleSetTrackVolume}
                onToggleColorPicker={handleToggleColorPicker}
                onSelectTrackColor={handleSelectTrackColor}
                onReorderTrack={handleReorderTrack}
                onDuplicateTrack={handleDuplicateTrack}
                onOpenTrackFx={openTrackFx}
                onToggleAutomation={toggleAutomationOverlay}
                onRequestDelete={requestDeleteTrack}
                onHeaderResizeDown={handleHeaderResizeDown}
                onHeaderResizeMove={handleHeaderResizeMove}
                onHeaderResizeFinish={finishHeaderResize}
                onHeaderResizeReset={handleResetHeaderWidth}
                onRowResizeDown={handleRowResizeDown}
                onRowResizeMove={handleRowResizeMove}
                onRowResizeFinish={finishRowResize}
                onRowResizeReset={handleResetRowHeight}
              />

              <div
                data-drop-track-id={track.id}
                data-drop-track-kind={track.kind}
                className={`${styles.trackLane} ${
                  rowIndex % 2 === 1 ? styles.trackLaneAlt : ''
                } ${selected ? styles.trackLaneSelected : ''} ${
                  !audible ? styles.trackLaneMuted : ''
                } ${isEditingAuto ? styles.trackLaneAutoEditing : ''} ${
                  fileDropState?.targetTrackId === track.id ? styles.trackLaneFileDrop : ''
                }`}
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
                  const clipDurationSec = ticksToSeconds(effectiveDurationTicks, project.bpm)
                  const fadeInPct =
                    clip.kind === 'audio' && clipDurationSec > 0 && (clip.fadeInSec ?? 0) > 0
                      ? Math.min(100, ((clip.fadeInSec ?? 0) / clipDurationSec) * 100)
                      : 0
                  const fadeOutPct =
                    clip.kind === 'audio' && clipDurationSec > 0 && (clip.fadeOutSec ?? 0) > 0
                      ? Math.min(100 - fadeInPct, ((clip.fadeOutSec ?? 0) / clipDurationSec) * 100)
                      : 0
                  const isSelected = ui.selectedClipId === clip.id
                  return (
                    <div
                      key={clip.id}
                      data-clip-id={clip.id}
                      data-start-tick={clip.startTick}
                      data-selected={isSelected ? 'true' : undefined}
                      role="button"
                      tabIndex={0}
                      className={`${styles.clip} ${isSelected ? styles.clipSelected : ''}`}
                      style={{
                        left: `${leftPx}px`,
                        width: `${widthPx}px`,
                        ['--clip-color' as string]: track.color,
                      }}
                      title={`${clip.name} (${clip.kind}) · ドラッグで自由移動（再生縦線に吸着 / Shiftで吸着OFF / スマホは長押しで移動）`}
                      aria-label={`${clip.name} クリップを選択`}
                      aria-pressed={isSelected}
                      onPointerDown={(event) =>
                        handleClipPointerDown(
                          event,
                          track,
                          clip,
                          effectiveDurationTicks,
                          isEditingAuto,
                        )
                      }
                      onPointerMove={handleClipPointerMove}
                      onPointerUp={(event) => finishClipDrag(event, true)}
                      onPointerCancel={(event) => finishClipDrag(event, false)}
                      onLostPointerCapture={(event) => finishClipDrag(event, false)}
                      onContextMenu={(event) => {
                        if (clipDragRef.current?.isTouch) {
                          event.preventDefault()
                        }
                      }}
                      onClick={(event) => {
                        event.stopPropagation()
                        if (suppressClipClickRef.current) {
                          suppressClipClickRef.current = false
                          return
                        }
                        selectClip(track.id, clip.id)
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          event.stopPropagation()
                          selectClip(track.id, clip.id)
                          return
                        }
                        if (
                          (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
                          !event.ctrlKey &&
                          !event.metaKey &&
                          !event.altKey &&
                          !isReadOnly &&
                          !isInputLocked &&
                          !isEditingAuto
                        ) {
                          event.preventDefault()
                          event.stopPropagation()
                          const step = event.shiftKey ? ticksPerBeat : TICKS_PER_SIXTEENTH
                          const delta = event.key === 'ArrowLeft' ? -step : step
                          selectClip(track.id, clip.id)
                          moveClip(project.id, track.id, clip.id, clip.startTick + delta)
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
                      {!isReadOnly && !isInputLocked && !isEditingAuto && (
                        <>
                          <div
                            className={`${styles.clipTrimHandle} ${styles.clipTrimHandleLeft}`}
                            data-trim-edge="left"
                            data-testid={`clip-trim-left-${clip.id}`}
                            title="左端をドラッグしてトリム / 再伸長（Shiftで吸着OFF）"
                            aria-hidden="true"
                            onPointerDown={(event) =>
                              handleClipTrimPointerDown(
                                event,
                                track,
                                clip,
                                'left',
                                effectiveDurationTicks,
                                leftPx,
                                widthPx,
                                isEditingAuto,
                              )
                            }
                            onPointerMove={handleClipTrimPointerMove}
                            onPointerUp={(event) => finishClipTrim(event, true)}
                            onPointerCancel={(event) => finishClipTrim(event, false)}
                            onLostPointerCapture={(event) => finishClipTrim(event, false)}
                            onClick={(event) => event.stopPropagation()}
                          />
                          <div
                            className={`${styles.clipTrimHandle} ${styles.clipTrimHandleRight}`}
                            data-trim-edge="right"
                            data-testid={`clip-trim-right-${clip.id}`}
                            title="右端をドラッグしてトリム / 再伸長（Shiftで吸着OFF）"
                            aria-hidden="true"
                            onPointerDown={(event) =>
                              handleClipTrimPointerDown(
                                event,
                                track,
                                clip,
                                'right',
                                effectiveDurationTicks,
                                leftPx,
                                widthPx,
                                isEditingAuto,
                              )
                            }
                            onPointerMove={handleClipTrimPointerMove}
                            onPointerUp={(event) => finishClipTrim(event, true)}
                            onPointerCancel={(event) => finishClipTrim(event, false)}
                            onLostPointerCapture={(event) => finishClipTrim(event, false)}
                            onClick={(event) => event.stopPropagation()}
                          />
                        </>
                      )}
                      <div className={styles.clipBody}>
                        <ClipVisual
                          clip={clip}
                          color={track.color}
                          bpm={project.bpm}
                          gain={track.volume}
                          peaksResult={clip.kind === 'audio' ? getAssetPeaks(clip.assetId) : undefined}
                          audioBuffer={
                            clip.kind === 'audio' ? getAssetAudioBuffer(clip.assetId) : null
                          }
                          scrollContainerRef={scrollContainerRef}
                          clipLeftPx={leftPx}
                          clipWidthPx={widthPx}
                        />
                        {fadeInPct > 0 && (
                          <svg
                            className={`${styles.clipFadeOverlay} ${styles.clipFadeIn}`}
                            style={{ width: `${fadeInPct}%` }}
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                            data-testid={`clip-fade-in-${clip.id}`}
                          >
                            <polygon points="0,0 100,0 0,100" className={styles.clipFadeShade} />
                            <line x1="0" y1="100" x2="100" y2="0" className={styles.clipFadeLine} />
                          </svg>
                        )}
                        {fadeOutPct > 0 && (
                          <svg
                            className={`${styles.clipFadeOverlay} ${styles.clipFadeOut}`}
                            style={{ width: `${fadeOutPct}%` }}
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                            data-testid={`clip-fade-out-${clip.id}`}
                          >
                            <polygon points="0,0 100,0 100,100" className={styles.clipFadeShade} />
                            <line x1="0" y1="0" x2="100" y2="100" className={styles.clipFadeLine} />
                          </svg>
                        )}
                      </div>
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
          <span><kbd>F2</kbd> トラック改名</span>
          <span><kbd>Ctrl+Z</kbd> 元に戻す</span>
          <span><kbd>?</kbd> ショートカット一覧</span>
        </div>

        {/* Playhead & magnetic snap guide overlay across all track lanes (stays below sticky track header z=20) */}
        {project.tracks.length > 0 && (
          <div
            ref={playheadOverlayRef}
            className={styles.playheadOverlay}
            style={{ gridRow: `2 / ${project.tracks.length + 2}` }}
            aria-hidden="true"
          >
            <div
              ref={snapGuideRef}
              className={styles.snapGuide}
              data-testid="timeline-snap-guide"
            />
            <div
              ref={dragTooltipRef}
              className={`${styles.dragPositionTooltip} tabular-nums`}
              data-testid="clip-drag-tooltip"
            />
            {fileDropState && (
              <div
                className={styles.fileDropGuide}
                style={{
                  transform: `translate3d(${ticksToPx(fileDropState.tick, ui.pxPerBeat)}px, 0, 0)`,
                }}
                data-testid="file-drop-guide"
              />
            )}
            <div
              ref={playheadRef}
              className={styles.playhead}
              data-playing={isPlaying ? 'true' : undefined}
              data-recording={isRecording ? 'true' : undefined}
              data-testid="timeline-playhead"
            />
          </div>
        )}
      </div>
    </section>
  )
}
