import {
  AudioWaveform,
  ChevronDown,
  ChevronUp,
  Drum,
  Headphones,
  Music2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { isTrackAudible } from '../../domain/audible.ts'
import {
  isPanAutomationActive,
  isVolumeAutomationActive,
} from '../../domain/automation.ts'
import {
  computeMagneticDragTick,
  getAudioClipWaveformRange,
  type SiblingClipRange,
} from '../../domain/clipEdit.ts'
import { isTrackFxNeutral } from '../../domain/fx.ts'
import { TRACK_COLOR_PALETTE } from '../../domain/seedProjects.ts'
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
  type TrackKind,
} from '../../types/studio.ts'
import { AutomationOverlay } from './AutomationOverlay.tsx'
import styles from './TimelineGrid.module.css'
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

function triggerHaptic(ms: number) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms)
    }
  } catch {
    // Ignore when haptics are unavailable or blocked
  }
}

function TrackKindIcon({ kind }: { readonly kind: TrackKind }) {
  if (kind === 'drum') {
    return <Drum size={14} aria-hidden="true" />
  }
  if (kind === 'midi') {
    return <Music2 size={14} aria-hidden="true" />
  }
  return <AudioWaveform size={14} aria-hidden="true" />
}

const ClipVisual = memo(function ClipVisual({
  clip,
  color,
  bpm,
  peaksResult,
}: {
  readonly clip: Clip
  readonly color: string
  readonly bpm: number
  readonly peaksResult?: AssetPeaksResult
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
        status={resolved.status}
        color={color}
        clipName={clip.name}
        startRatio={startRatio}
        endRatio={endRatio}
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
    getAssetPeaks,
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
  const rulerHandleRef = useRef<HTMLDivElement>(null)
  const snapGuideRef = useRef<HTMLDivElement>(null)
  const isScrubbingRef = useRef(false)
  const scrubPointerIdRef = useRef<number | null>(null)
  const rulerBlurHandlerRef = useRef<(() => void) | null>(null)
  const wasPlayingRef = useRef(false)
  const lastScrubTickRef = useRef<number | null>(null)
  const clipDragRef = useRef<ClipDragSession | null>(null)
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

  const startTrackRename = (track: Track) => {
    if (isReadOnly || isInputLocked) {
      return
    }
    renameCancelledRef.current = false
    setEditingTrackId(track.id)
    setEditingTrackName(track.name)
  }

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

  const commitTrackRename = (trackId: string, rawName: string) => {
    setEditingTrackId(null)
    if (renameCancelledRef.current) {
      renameCancelledRef.current = false
      return
    }
    const trimmed = rawName.trim().slice(0, 48)
    if (trimmed.length > 0) {
      renameTrack(project.id, trackId, trimmed)
    }
  }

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
    session.element.style.transform = `translate3d(${dxPx}px, -2px, 0)`
    session.element.dataset.snapKind = result.snappedKind
    updateSnapFeedback(result.snappedKind, result.guideTick)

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
        session.element.style.transform = 'translate3d(0px, -2px, 0)'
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

  const handleHeaderResizeDown = (event: PointerEvent<HTMLDivElement>) => {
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
  }

  const handleHeaderResizeMove = (event: PointerEvent<HTMLDivElement>) => {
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
  }

  const finishHeaderResize = (event: PointerEvent<HTMLDivElement>, commit: boolean) => {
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
  }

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

  const handleRowResizeDown = (event: PointerEvent<HTMLDivElement>) => {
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
  }

  const handleRowResizeMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = rowResizeRef.current
    if (!drag || drag.pointerId !== event.pointerId || !onPreviewTrackRowHeight) {
      return
    }
    const nextHeight = onPreviewTrackRowHeight(drag.startHeight + (event.clientY - drag.startY))
    drag.lastHeight = nextHeight
    drag.hasMoved = true
  }

  const finishRowResize = (event: PointerEvent<HTMLDivElement>, commit: boolean) => {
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
  }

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
    const dropTick = getTickFromClientX(event.clientX, false)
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
    const dropTick = getTickFromClientX(event.clientX, false)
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
          <button
            type="button"
            className={styles.addTrackBtn}
            onClick={() => openModal('newTrack')}
            aria-label="新規トラックを追加"
          >
            <Plus size={15} aria-hidden="true" />
            <span>追加</span>
          </button>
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
                  {editingTrackId === track.id ? (
                    <div className={styles.trackRenameWrap}>
                      <span className={styles.trackKindIcon}>
                        <TrackKindIcon kind={track.kind} />
                      </span>
                      <input
                        type="text"
                        maxLength={48}
                        value={editingTrackName}
                        autoFocus
                        className={styles.trackRenameInput}
                        aria-label="トラック名を編集"
                        data-testid={`track-rename-input-${track.id}`}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) => setEditingTrackName(e.target.value)}
                        onBlur={() => commitTrackRename(track.id, editingTrackName)}
                        onKeyDown={(e) => {
                          e.stopPropagation()
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            commitTrackRename(track.id, editingTrackName)
                          } else if (e.key === 'Escape') {
                            e.preventDefault()
                            renameCancelledRef.current = true
                            setEditingTrackId(null)
                          }
                        }}
                      />
                    </div>
                  ) : (
                    <div className={styles.trackTitleCluster}>
                      <button
                        type="button"
                        className={styles.trackSelectBtn}
                        title={`${track.name}（クリックで選択 / ダブルクリック・鉛筆ボタン・F2キーで名前変更）`}
                        onClick={() => handleTrackHeaderClick(track)}
                        onDoubleClick={(e) => {
                          e.stopPropagation()
                          if (!window.matchMedia('(max-width: 767px)').matches) {
                            startTrackRename(track)
                          }
                        }}
                        aria-label={`${track.name} トラックを選択`}
                      >
                        <span className={styles.trackKindIcon}>
                          <TrackKindIcon kind={track.kind} />
                        </span>
                        <span className={styles.trackName}>{track.name}</span>
                      </button>
                      <button
                        type="button"
                        className={styles.trackIconBtn}
                        disabled={isReadOnly || isInputLocked}
                        title={`${track.name} の名前を変更（F2）`}
                        aria-label={`${track.name} の名前を変更`}
                        data-testid={`track-rename-btn-${track.id}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          startTrackRename(track)
                        }}
                      >
                        <Pencil size={14} aria-hidden="true" />
                      </button>
                    </div>
                  )}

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
                    {track.kind === 'audio' && (
                      <button
                        type="button"
                        className={`${styles.controlToggle} ${
                          track.monitorEnabled
                            ? audible
                              ? styles.monitorActive
                              : styles.monitorMutedWarn
                            : ''
                        }`}
                        disabled={isReadOnly}
                        title={
                          track.monitorEnabled
                            ? audible
                              ? 'ライブモニター ON（クリックで OFF）'
                              : 'モニター ON（トラックがミュート中のためモニター音が出ません）'
                            : 'ライブモニター（入力音をリアルタイムで聴く）'
                        }
                        onClick={() => toggleTrackMonitor(track.id)}
                        aria-label={`${track.name} のライブモニターを切替`}
                        aria-pressed={track.monitorEnabled === true}
                        data-testid={`track-monitor-btn-${track.id}`}
                      >
                        <Headphones size={13} aria-hidden="true" />
                      </button>
                    )}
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
                </div>

                <div className={styles.desktopUtilityRow}>
                  <div className={styles.trackOrderColorGroup} data-color-picker-container="true">
                    <button
                      type="button"
                      className={`${styles.fxBadgeBtn} ${styles.colorSwatchTrigger}`}
                      disabled={isReadOnly || isInputLocked}
                      onClick={() =>
                        setColorPickerTrackId((prev) => (prev === track.id ? null : track.id))
                      }
                      title={`${track.name} のカラーを変更`}
                      aria-label={`${track.name} のカラーを変更`}
                      aria-expanded={colorPickerTrackId === track.id}
                      data-testid={`track-color-btn-${track.id}`}
                    >
                      <span
                        className={styles.colorSwatchDot}
                        style={{ backgroundColor: track.color }}
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      className={`${styles.fxBadgeBtn} ${styles.reorderTrackBtn}`}
                      disabled={isReadOnly || isInputLocked || rowIndex === 0}
                      onClick={() => reorderTrack(project.id, track.id, 'up')}
                      title={`${track.name} を上へ移動`}
                      aria-label={`${track.name} を上へ移動`}
                      data-testid={`track-move-up-${track.id}`}
                    >
                      <ChevronUp size={13} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className={`${styles.fxBadgeBtn} ${styles.reorderTrackBtn}`}
                      disabled={
                        isReadOnly || isInputLocked || rowIndex === project.tracks.length - 1
                      }
                      onClick={() => reorderTrack(project.id, track.id, 'down')}
                      title={`${track.name} を下へ移動`}
                      aria-label={`${track.name} を下へ移動`}
                      data-testid={`track-move-down-${track.id}`}
                    >
                      <ChevronDown size={13} aria-hidden="true" />
                    </button>

                    {colorPickerTrackId === track.id && (
                      <div
                        className={`${styles.colorPopover} ${
                          rowIndex === 0 ? styles.colorPopoverDown : ''
                        }`}
                        role="group"
                        aria-label={`${track.name} のカラーパレット`}
                        data-testid={`track-color-palette-${track.id}`}
                      >
                        {TRACK_COLOR_PALETTE.map((swatch) => {
                          const active = track.color.toLowerCase() === swatch.value
                          return (
                            <button
                              key={swatch.value}
                              type="button"
                              className={`${styles.colorPopoverSwatch} ${
                                active ? styles.colorPopoverSwatchActive : ''
                              }`}
                              style={{ ['--swatch-color' as string]: swatch.value }}
                              aria-label={`${track.name} のカラーを${swatch.label}に変更`}
                              aria-pressed={active}
                              data-testid={`track-color-swatch-${track.id}-${swatch.value}`}
                              onClick={() => {
                                setTrackColor(project.id, track.id, swatch.value)
                                setColorPickerTrackId(null)
                              }}
                            />
                          )
                        })}
                      </div>
                    )}
                  </div>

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
                        onClick={() => openTrackFx(track.id, 'autopitch')}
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
                    <button
                      type="button"
                      className={`${styles.fxBadgeBtn} ${styles.deleteTrackIconBtn}`}
                      disabled={isReadOnly || isInputLocked}
                      onClick={() => requestDeleteTrack(track.id)}
                      title={`${track.name} を削除`}
                      aria-label={`${track.name} トラックを削除`}
                      data-testid={`track-delete-btn-${track.id}`}
                    >
                      <Trash2 size={12} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div
                  aria-hidden="true"
                  className={styles.headerResizer}
                  onPointerDown={handleHeaderResizeDown}
                  onPointerMove={handleHeaderResizeMove}
                  onPointerUp={(e) => finishHeaderResize(e, true)}
                  onPointerCancel={(e) => finishHeaderResize(e, false)}
                  onLostPointerCapture={(e) => finishHeaderResize(e, false)}
                  onDoubleClick={() => onCommitTrackHeaderWidth?.(null)}
                />
                <div
                  aria-hidden="true"
                  className={styles.rowHeightResizer}
                  title="上下ドラッグでトラック行の高さを調整 / ダブルクリックで標準サイズに戻す"
                  onPointerDown={handleRowResizeDown}
                  onPointerMove={handleRowResizeMove}
                  onPointerUp={(e) => finishRowResize(e, true)}
                  onPointerCancel={(e) => finishRowResize(e, false)}
                  onLostPointerCapture={(e) => finishRowResize(e, false)}
                  onDoubleClick={() => onCommitTrackRowHeight?.(null)}
                />
              </div>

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
                      <div className={styles.clipBody}>
                        <ClipVisual
                          clip={clip}
                          color={track.color}
                          bpm={project.bpm}
                          peaksResult={clip.kind === 'audio' ? getAssetPeaks(clip.assetId) : undefined}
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
            className={styles.playheadOverlay}
            style={{ gridRow: `2 / ${project.tracks.length + 2}` }}
            aria-hidden="true"
          >
            <div
              ref={snapGuideRef}
              className={styles.snapGuide}
              data-testid="timeline-snap-guide"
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
