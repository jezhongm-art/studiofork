import {
  AlertCircle,
  ArrowRightToLine,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Copy,
  GitFork,
  Globe,
  PanelBottom,
  PanelRight,
  Pencil,
  Plus,
  Scissors,
  Share2,
  Trash2,
  X,
} from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  fetchProjectCollab,
  fetchPublicProject,
  type SongstarterResult,
} from '../cloud/cloudClient.ts'
import { ModalFrame } from '../components/modals/ModalFrame.tsx'
import { NewTrackModal, type SongstarterApplyMode } from '../components/modals/NewTrackModal.tsx'

const ExportShareModal = lazy(() =>
  import('../components/modals/ExportShareModal.tsx').then((m) => ({
    default: m.ExportShareModal,
  })),
)
const LatencyCalibrationModal = lazy(() =>
  import('../components/modals/LatencyCalibrationModal.tsx').then((m) => ({
    default: m.LatencyCalibrationModal,
  })),
)
import { BottomDock, TrackDetailSheet } from '../components/studio/BottomDock.tsx'
import { RightDrawer } from '../components/studio/RightDrawer.tsx'
import { TimelineGrid } from '../components/studio/TimelineGrid.tsx'
import { TransportBar } from '../components/studio/TransportBar.tsx'
import {
  MAX_MANUAL_LATENCY_OFFSET_MS,
  MIN_MANUAL_LATENCY_OFFSET_MS,
} from '../audio/wavCodec.ts'
import {
  buildTracksFromBlueprint,
  createProjectFromBlueprint,
} from '../domain/aiSongstarter.ts'
import {
  computeAudioClipTimingDeltaMs,
  computeManualLatencyOffsetFromClipNudge,
} from '../domain/clipEdit.ts'
import { COLLAB_POLL_INTERVAL_MS, shouldPollCollabProject } from '../domain/collab.ts'
import { getTicksPerBeat } from '../domain/timebase.ts'
import { useAuthSync } from '../state/authSyncContext.ts'
import { useProjects } from '../state/projectsContext.ts'
import { StudioSessionProvider } from '../state/StudioSessionProvider.tsx'
import { useStudioSession } from '../state/studioSessionContext.ts'
import { sanitizeProject } from '../storage/projectStore.ts'
import {
  clampDockHeightPx,
  clampDrawerWidthPx,
  clampMobileSheetHeightDvh,
  clampTrackHeaderWidthPx,
  clampTrackRowHeightPx,
  loadStudioLayout,
  saveStudioLayout,
  type StudioLayoutState,
} from '../storage/studioLayoutStore.ts'
import type { Project, TrackKind } from '../types/studio.ts'
import styles from './StudioPage.module.css'

const CLIP_FADE_PRESET_SECS = [0, 0.05, 0.2, 0.5, 1] as const

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true
  }
  return target.isContentEditable || target.closest('[contenteditable="true"]') !== null
}

function StudioWorkspace() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [initialPrId, setInitialPrId] = useState<string | null>(null)
  const {
    addTrack,
    renameClip,
    setClipFades,
    undoProject,
    redoProject,
    applySongstarterTracks,
    createProjectFromSongstarter,
    isReadOnly,
  } = useProjects()
  const {
    project,
    transport,
    ui,
    togglePlay,
    cancelCountIn,
    importAudioFiles,
    selectTrack,
    selectClip,
    deleteSelectedNote,
    deleteSelectedAutomationPoint,
    deleteSelectedClip,
    pendingDeleteTrackId,
    confirmDeleteTrack,
    copiedClip,
    copySelectedClip,
    pasteCopiedClip,
    splitSelectedClipAtPlayhead,
    nudgeSelectedClip,
    nudgeSelectedAudioClipTimingMs,
    moveSelectedClipToPlayhead,
    manualLatencyOffsetMs,
    setManualLatencyOffsetMs,
    setActiveDrawerTab,
    setMobileOverlay,
    openModal,
    closeModal,
    setNotice,
    collapseDesktopPanelsForMobile,
  } = useStudioSession()
  const {
    user,
    roleByProjectId,
    collaboratorCountByProjectId,
    remoteVersionByProjectId,
    conflictByProjectId,
  } = useAuthSync()

  const collabPollActive =
    Boolean(user) &&
    !project.isSeedDemo &&
    shouldPollCollabProject({
      role: roleByProjectId[project.id],
      collaboratorCount: collaboratorCountByProjectId[project.id],
    })
  const knownVersionRef = useRef<number | null>(remoteVersionByProjectId[project.id] ?? null)
  const knownCommentCountRef = useRef<number | null>(null)

  useEffect(() => {
    const v = remoteVersionByProjectId[project.id]
    if (v !== undefined) {
      knownVersionRef.current = v
    }
  }, [project.id, remoteVersionByProjectId])

  useEffect(() => {
    if (conflictByProjectId[project.id]) {
      setNotice('他のメンバーと編集が競合しました。「共同制作」タブから解決してください。')
    }
  }, [conflictByProjectId, project.id, setNotice])

  // Open right drawer Git tab (and optional PR detail) from URL query ?drawer=git&pr=<id>
  useEffect(() => {
    const drawerParam = searchParams.get('drawer')
    const prParam = searchParams.get('pr')
    if (drawerParam !== 'git' && !prParam) {
      return
    }
    const timer = window.setTimeout(() => {
      setActiveDrawerTab('git')
      if (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) {
        setMobileOverlay('drawer')
      }
      if (prParam) {
        setInitialPrId(prParam)
      }
      const next = new URLSearchParams(searchParams)
      next.delete('drawer')
      next.delete('pr')
      setSearchParams(next, { replace: true })
    }, 0)
    return () => {
      window.clearTimeout(timer)
    }
  }, [searchParams, setActiveDrawerTab, setMobileOverlay, setSearchParams])

  // Lightweight 15s poll for active collaborative projects (paused when tab is hidden)
  useEffect(() => {
    if (!collabPollActive) {
      return
    }
    let timerId: number | null = null
    let stopped = false

    const pollOnce = async () => {
      if (stopped || document.visibilityState !== 'visible') {
        return
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return
      }
      try {
        const snapshot = await fetchProjectCollab(project.id)
        if (stopped) return
        const prevVersion = knownVersionRef.current
        const prevComments = knownCommentCountRef.current
        if (prevVersion !== null && snapshot.version > prevVersion) {
          setNotice(
            `他のメンバーがプロジェクトを更新しました（v${snapshot.version}）。「共同制作」タブから「同期」してください。`,
          )
        } else if (prevComments !== null && snapshot.comments.length > prevComments) {
          setNotice(
            `新しいタイムスタンプコメントが ${snapshot.comments.length - prevComments} 件届いています。`,
          )
        }
        knownVersionRef.current = snapshot.version
        knownCommentCountRef.current = snapshot.comments.length
      } catch {
        // Ignore transient poll errors
      }
    }

    const startTimer = () => {
      if (timerId !== null) return
      timerId = window.setInterval(() => {
        void pollOnce()
      }, COLLAB_POLL_INTERVAL_MS)
    }

    const stopTimer = () => {
      if (timerId !== null) {
        window.clearInterval(timerId)
        timerId = null
      }
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void pollOnce()
        startTimer()
      } else {
        stopTimer()
      }
    }

    if (document.visibilityState === 'visible') {
      startTimer()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      stopped = true
      stopTimer()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [collabPollActive, project.id, setNotice])

  const snapshot = useSyncExternalStore(
    transport.subscribe,
    transport.getSnapshot,
    transport.getSnapshot,
  )
  const isInputLocked = snapshot.isInputLocked

  let selectedClipEntry: { readonly track: (typeof project.tracks)[number]; readonly clip: (typeof project.tracks)[number]['clips'][number] } | null = null
  if (ui.selectedClipId) {
    for (const track of project.tracks) {
      const clip = track.clips.find((item) => item.id === ui.selectedClipId)
      if (clip) {
        selectedClipEntry = { track, clip }
        break
      }
    }
  }

  const [clipRenameDraft, setClipRenameDraft] = useState<{
    readonly clipId: string
    readonly value: string
  } | null>(null)
  const clipRenameCancelledRef = useRef(false)
  const [timingNudgeBase, setTimingNudgeBase] = useState<{
    readonly clipId: string
    readonly startTick: number
    readonly sourceOffsetSec: number
  } | null>(null)

  const rawTimingDeltaMs =
    selectedClipEntry &&
    selectedClipEntry.clip.kind === 'audio' &&
    timingNudgeBase?.clipId === selectedClipEntry.clip.id
      ? computeAudioClipTimingDeltaMs(
          timingNudgeBase.startTick,
          timingNudgeBase.sourceOffsetSec,
          selectedClipEntry.clip,
          project.bpm,
        )
      : 0
  // Ignore large manual drags unrelated to micro-timing nudges
  const accumulatedTimingDeltaMs = Math.abs(rawTimingDeltaMs) <= 500 ? rawTimingDeltaMs : 0

  const handleAudioTimingNudge = (deltaMs: number) => {
    if (!selectedClipEntry || selectedClipEntry.clip.kind !== 'audio') {
      return
    }
    const clip = selectedClipEntry.clip
    const applied = nudgeSelectedAudioClipTimingMs(deltaMs)
    if (applied === 0) {
      return
    }
    setTimingNudgeBase((prev) => {
      if (prev && prev.clipId === clip.id && Math.abs(rawTimingDeltaMs) <= 500) {
        return prev
      }
      return {
        clipId: clip.id,
        startTick: clip.startTick,
        sourceOffsetSec: clip.sourceOffsetSec ?? 0,
      }
    })
  }

  const handleSaveAudioTimingAsDeviceCalibration = () => {
    if (accumulatedTimingDeltaMs === 0) {
      return
    }
    const nextOffsetMs = computeManualLatencyOffsetFromClipNudge(
      manualLatencyOffsetMs,
      accumulatedTimingDeltaMs,
      MIN_MANUAL_LATENCY_OFFSET_MS,
      MAX_MANUAL_LATENCY_OFFSET_MS,
    )
    setManualLatencyOffsetMs(nextOffsetMs)
    setTimingNudgeBase(null)
    const sign = nextOffsetMs > 0 ? `+${nextOffsetMs}` : String(nextOffsetMs)
    setNotice(`この端末の録音補正値を ${sign}ms に保存しました。`)
  }

  const canEditClips = !isReadOnly && !isInputLocked
  const canDeleteSelectedClip = selectedClipEntry !== null && canEditClips
  const showClipToolbar = canEditClips && (selectedClipEntry !== null || copiedClip !== null)
  const pendingDeleteTrack =
    pendingDeleteTrackId
      ? (project.tracks.find((track) => track.id === pendingDeleteTrackId) ?? null)
      : null
  const beatStepTicks = getTicksPerBeat(project.timeSignature)

  const isEditingSelectedClipName =
    selectedClipEntry !== null &&
    clipRenameDraft !== null &&
    clipRenameDraft.clipId === selectedClipEntry.clip.id

  const startClipRename = () => {
    if (!selectedClipEntry || !canEditClips) return
    clipRenameCancelledRef.current = false
    setClipRenameDraft({
      clipId: selectedClipEntry.clip.id,
      value: selectedClipEntry.clip.name,
    })
  }

  const commitClipRename = (trackId: string, clipId: string, raw: string) => {
    setClipRenameDraft(null)
    if (clipRenameCancelledRef.current) {
      clipRenameCancelledRef.current = false
      return
    }
    const trimmed = raw.trim().slice(0, 64).trim()
    if (trimmed.length > 0) {
      renameClip(project.id, trackId, clipId, trimmed)
    }
  }

  // Global keyboard shortcuts: Space play/pause, Ctrl/Cmd+Z/Y undo/redo, Ctrl/Cmd+C/V copy/paste, ? shortcuts modal, Escape cancel/close, Delete/Backspace delete
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const hasOpenDialog = document.querySelector('dialog[open]') !== null

      if ((event.ctrlKey || event.metaKey) && !event.altKey) {
        const lowerKey = event.key.toLowerCase()
        if (lowerKey === 'z') {
          if (
            !hasOpenDialog &&
            !isEditableElement(event.target) &&
            !isReadOnly &&
            !isInputLocked
          ) {
            event.preventDefault()
            if (event.shiftKey) {
              if (redoProject(project.id)) {
                setNotice('操作をやり直しました')
              }
            } else if (undoProject(project.id)) {
              setNotice('操作を元に戻しました')
            }
          }
          return
        }
        if (lowerKey === 'y') {
          if (
            !hasOpenDialog &&
            !isEditableElement(event.target) &&
            !isReadOnly &&
            !isInputLocked
          ) {
            event.preventDefault()
            if (redoProject(project.id)) {
              setNotice('操作をやり直しました')
            }
          }
          return
        }
        if (lowerKey === 'c') {
          const textSelection = window.getSelection()?.toString() ?? ''
          if (
            !hasOpenDialog &&
            !isEditableElement(event.target) &&
            textSelection.length === 0 &&
            selectedClipEntry !== null
          ) {
            event.preventDefault()
            copySelectedClip()
          }
          return
        }
        if (lowerKey === 'v') {
          if (
            !hasOpenDialog &&
            !isEditableElement(event.target) &&
            copiedClip !== null &&
            !isReadOnly &&
            !isInputLocked
          ) {
            event.preventDefault()
            pasteCopiedClip()
          }
          return
        }
      }

      if (
        event.key.toLowerCase() === 's' &&
        !event.repeat &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !hasOpenDialog &&
        !isEditableElement(event.target) &&
        !isReadOnly &&
        !isInputLocked &&
        selectedClipEntry !== null
      ) {
        event.preventDefault()
        splitSelectedClipAtPlayhead()
        return
      }

      if (
        event.key === '?' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isEditableElement(event.target)
      ) {
        if (ui.activeModal === 'shortcuts') {
          event.preventDefault()
          closeModal()
        } else if (!hasOpenDialog) {
          event.preventDefault()
          openModal('shortcuts')
        }
        return
      }

      if (event.key === 'Escape') {
        if (!hasOpenDialog) {
          const phase = transport.getSnapshot().phase
          if (phase === 'preparingMic' || phase === 'countIn') {
            event.preventDefault()
            cancelCountIn()
            return
          }
          if (ui.mobileOverlay !== 'none') {
            event.preventDefault()
            setMobileOverlay('none')
          }
        }
        return
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (
          event.repeat ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey ||
          hasOpenDialog ||
          isEditableElement(event.target) ||
          isReadOnly ||
          isInputLocked
        ) {
          return
        }
        // Priority guard: selectedNoteId -> selectedAutomationPointId -> selectedClipId (delete modal)
        const isMobile = window.matchMedia('(max-width: 767px)').matches
        const isPianoRollVisible = isMobile
          ? ui.mobileOverlay === 'dock' && ui.activeDockTab === 'sequencer'
          : ui.dockOpen && ui.activeDockTab === 'sequencer'
        const isAutomationEditorVisible = isMobile
          ? ui.mobileOverlay === 'dock' && ui.activeDockTab === 'mixer'
          : ui.automationTrackId !== null

        if (ui.selectedNoteId && isPianoRollVisible) {
          event.preventDefault()
          deleteSelectedNote()
          return
        }
        if (ui.selectedAutomationPointId && isAutomationEditorVisible) {
          event.preventDefault()
          deleteSelectedAutomationPoint()
          return
        }
        if (!canDeleteSelectedClip) {
          return
        }
        event.preventDefault()
        openModal('deleteClip')
        return
      }

      if (event.code === 'Space' || event.key === ' ') {
        if (
          event.repeat ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey ||
          hasOpenDialog ||
          isEditableElement(event.target)
        ) {
          return
        }
        event.preventDefault()
        togglePlay()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [
    transport,
    cancelCountIn,
    togglePlay,
    ui.mobileOverlay,
    ui.dockOpen,
    ui.activeDockTab,
    ui.automationTrackId,
    ui.selectedNoteId,
    ui.selectedAutomationPointId,
    setMobileOverlay,
    isReadOnly,
    isInputLocked,
    deleteSelectedNote,
    deleteSelectedAutomationPoint,
    canDeleteSelectedClip,
    openModal,
    closeModal,
    ui.activeModal,
    selectedClipEntry,
    copiedClip,
    copySelectedClip,
    pasteCopiedClip,
    splitSelectedClipAtPlayhead,
    undoProject,
    redoProject,
    project.id,
    setNotice,
  ])

  // Collapse simultaneous desktop dock + drawer down to a single mobile overlay when shrinking below 768px
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        collapseDesktopPanelsForMobile()
      }
    }
    mq.addEventListener('change', onChange)
    return () => {
      mq.removeEventListener('change', onChange)
    }
  }, [collapseDesktopPanelsForMobile])

  const handleToggleMobileSheet = (sheet: 'dock' | 'drawer') => {
    setMobileOverlay(ui.mobileOverlay === sheet ? 'none' : sheet)
  }

  const handleCreateTrack = (kind: TrackKind, name: string) => {
    const created = addTrack(project.id, kind, name || undefined)
    if (created) {
      selectTrack(created.id)
    }
  }

  const handleSongstarterResult = (
    result: SongstarterResult,
    mode: SongstarterApplyMode,
  ) => {
    if (mode === 'newProject') {
      const created = createProjectFromSongstarter(
        createProjectFromBlueprint(result.blueprint, Date.now()),
      )
      navigate(`/studio/${created.id}`)
      return
    }
    const tracks = buildTracksFromBlueprint(result.blueprint)
    applySongstarterTracks(project.id, tracks, result.blueprint.bpm)
    if (tracks[0]) {
      selectTrack(tracks[0].id)
    }
    const sourceLabel = result.source === 'workers-ai' ? 'Workers AI' : 'ローカル生成'
    setNotice(`Songstarter（${sourceLabel}）: ${result.blueprint.summary}`)
  }

  const studioShellRef = useRef<HTMLDivElement>(null)
  const [studioLayout, setStudioLayout] = useState<StudioLayoutState>(() =>
    loadStudioLayout(undefined, {
      width: typeof window !== 'undefined' ? window.innerWidth : undefined,
      height: typeof window !== 'undefined' ? window.innerHeight : undefined,
    }),
  )
  const studioLayoutRef = useRef(studioLayout)

  const applyStudioLayoutCssVars = useCallback(
    (nextLayout: StudioLayoutState) => {
      const el = studioShellRef.current
      if (!el) return
      const vw = typeof window !== 'undefined' ? window.innerWidth : undefined
      const vh = typeof window !== 'undefined' ? window.innerHeight : undefined

      if (nextLayout.dockHeightPx !== null) {
        const clamped = clampDockHeightPx(nextLayout.dockHeightPx, vh)
        el.style.setProperty('--dock-height-desktop', `${clamped}px`)
        el.style.setProperty('--dock-height-custom', `${clamped}px`)
      } else {
        el.style.removeProperty('--dock-height-desktop')
        el.style.removeProperty('--dock-height-custom')
      }

      if (nextLayout.drawerWidthPx !== null) {
        const clamped = clampDrawerWidthPx(nextLayout.drawerWidthPx, vw)
        el.style.setProperty('--drawer-width-desktop', `${clamped}px`)
      } else {
        el.style.removeProperty('--drawer-width-desktop')
      }

      if (nextLayout.trackHeaderWidthPx !== null) {
        const clamped = clampTrackHeaderWidthPx(nextLayout.trackHeaderWidthPx)
        el.style.setProperty('--track-header-width-desktop', `${clamped}px`)
      } else {
        el.style.removeProperty('--track-header-width-desktop')
      }

      if (nextLayout.trackRowHeightPx !== null) {
        const clamped = clampTrackRowHeightPx(nextLayout.trackRowHeightPx)
        el.style.setProperty('--track-row-height', `${clamped}px`)
      } else {
        el.style.removeProperty('--track-row-height')
      }

      el.style.setProperty(
        '--mobile-sheet-height',
        `${clampMobileSheetHeightDvh(nextLayout.mobileSheetHeightDvh)}dvh`,
      )
    },
    [],
  )

  useEffect(() => {
    studioLayoutRef.current = studioLayout
    applyStudioLayoutCssVars(studioLayout)
  }, [studioLayout, applyStudioLayoutCssVars])

  useEffect(() => {
    const onResize = () => {
      applyStudioLayoutCssVars(studioLayoutRef.current)
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
    }
  }, [applyStudioLayoutCssVars])

  const previewDockHeight = useCallback((px: number): number => {
    const clamped = clampDockHeightPx(px, window.innerHeight)
    const el = studioShellRef.current
    if (el) {
      el.style.setProperty('--dock-height-desktop', `${clamped}px`)
      el.style.setProperty('--dock-height-custom', `${clamped}px`)
    }
    return clamped
  }, [])

  const commitDockHeight = useCallback((px: number | null) => {
    const nextValue = px === null ? null : clampDockHeightPx(px, window.innerHeight)
    setStudioLayout((prev) => {
      const next = saveStudioLayout(
        { ...prev, dockHeightPx: nextValue },
        undefined,
        { width: window.innerWidth, height: window.innerHeight },
      )
      applyStudioLayoutCssVars(next)
      return next
    })
  }, [applyStudioLayoutCssVars])

  const previewDrawerWidth = useCallback((px: number): number => {
    const clamped = clampDrawerWidthPx(px, window.innerWidth)
    studioShellRef.current?.style.setProperty('--drawer-width-desktop', `${clamped}px`)
    return clamped
  }, [])

  const commitDrawerWidth = useCallback((px: number | null) => {
    const nextValue = px === null ? null : clampDrawerWidthPx(px, window.innerWidth)
    setStudioLayout((prev) => {
      const next = saveStudioLayout(
        { ...prev, drawerWidthPx: nextValue },
        undefined,
        { width: window.innerWidth, height: window.innerHeight },
      )
      applyStudioLayoutCssVars(next)
      return next
    })
  }, [applyStudioLayoutCssVars])

  const previewTrackHeaderWidth = useCallback((px: number): number => {
    const clamped = clampTrackHeaderWidthPx(px)
    studioShellRef.current?.style.setProperty('--track-header-width-desktop', `${clamped}px`)
    return clamped
  }, [])

  const commitTrackHeaderWidth = useCallback((px: number | null) => {
    const nextValue = px === null ? null : clampTrackHeaderWidthPx(px)
    setStudioLayout((prev) => {
      const next = saveStudioLayout(
        { ...prev, trackHeaderWidthPx: nextValue },
        undefined,
        { width: window.innerWidth, height: window.innerHeight },
      )
      applyStudioLayoutCssVars(next)
      return next
    })
  }, [applyStudioLayoutCssVars])

  const previewTrackRowHeight = useCallback((px: number): number => {
    const clamped = clampTrackRowHeightPx(px)
    studioShellRef.current?.style.setProperty('--track-row-height', `${clamped}px`)
    return clamped
  }, [])

  const commitTrackRowHeight = useCallback((px: number | null) => {
    const nextValue = px === null ? null : clampTrackRowHeightPx(px)
    setStudioLayout((prev) => {
      const next = saveStudioLayout(
        { ...prev, trackRowHeightPx: nextValue },
        undefined,
        { width: window.innerWidth, height: window.innerHeight },
      )
      applyStudioLayoutCssVars(next)
      return next
    })
  }, [applyStudioLayoutCssVars])

  const previewMobileSheetHeight = useCallback((dvh: number): number => {
    const clamped = clampMobileSheetHeightDvh(dvh)
    studioShellRef.current?.style.setProperty('--mobile-sheet-height', `${clamped}dvh`)
    return clamped
  }, [])

  const commitMobileSheetHeight = useCallback((dvh: number) => {
    const nextValue = clampMobileSheetHeightDvh(dvh)
    setStudioLayout((prev) => {
      const next = saveStudioLayout(
        { ...prev, mobileSheetHeightDvh: nextValue },
        undefined,
        { width: window.innerWidth, height: window.innerHeight },
      )
      applyStudioLayoutCssVars(next)
      return next
    })
  }, [applyStudioLayoutCssVars])

  return (
    <div ref={studioShellRef} className={styles.studioShell}>
      <TransportBar />

      {ui.notice && (
        <div className={styles.noticeBar} role="status" aria-live="polite">
          <div className={styles.noticeContent}>
            <AlertCircle size={15} aria-hidden="true" className={styles.noticeIcon} />
            <span>{ui.notice}</span>
          </div>
          <button
            type="button"
            className={styles.noticeCloseBtn}
            onClick={() => setNotice(null)}
            aria-label="案内メッセージを閉じる"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      {showClipToolbar && (
        <div
          className={styles.clipActionBar}
          role="toolbar"
          aria-label="選択クリップ操作バー"
          data-testid="selected-clip-toolbar"
        >
          <div className={styles.clipActionMeta}>
            {selectedClipEntry ? (
              <>
                <span className={styles.clipActionTrack}>{selectedClipEntry.track.name}</span>
                <span className={styles.clipActionSep} aria-hidden="true">/</span>
                {isEditingSelectedClipName ? (
                  <input
                    type="text"
                    maxLength={64}
                    autoFocus
                    value={clipRenameDraft.value}
                    className={styles.clipRenameInput}
                    aria-label="クリップ名を編集"
                    data-testid="clip-rename-input"
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) =>
                      setClipRenameDraft({
                        clipId: selectedClipEntry.clip.id,
                        value: e.target.value,
                      })
                    }
                    onBlur={() =>
                      commitClipRename(
                        selectedClipEntry.track.id,
                        selectedClipEntry.clip.id,
                        clipRenameDraft.value,
                      )
                    }
                    onKeyDown={(e) => {
                      e.stopPropagation()
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        commitClipRename(
                          selectedClipEntry.track.id,
                          selectedClipEntry.clip.id,
                          clipRenameDraft.value,
                        )
                      } else if (e.key === 'Escape') {
                        e.preventDefault()
                        clipRenameCancelledRef.current = true
                        setClipRenameDraft(null)
                      }
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    className={styles.clipNameBtn}
                    onClick={startClipRename}
                    title="クリックしてクリップ名を変更"
                    aria-label={`クリップ名: ${selectedClipEntry.clip.name}（クリックして変更）`}
                    data-testid="clip-rename-btn"
                  >
                    <span className={styles.clipActionName}>{selectedClipEntry.clip.name}</span>
                    <Pencil size={12} aria-hidden="true" className={styles.clipNameEditIcon} />
                  </button>
                )}
              </>
            ) : (
              <span className={styles.clipActionName}>
                コピー済: {copiedClip?.clip.name}
              </span>
            )}
          </div>
          <div className={styles.clipActionButtons}>
            {selectedClipEntry && (
              <>
                <button
                  type="button"
                  className={styles.clipToolBtn}
                  onClick={() => splitSelectedClipAtPlayhead()}
                  title="現在の再生位置でクリップを2分割"
                  aria-label="再生位置でクリップをカット"
                  data-testid="clip-split-btn"
                >
                  <Scissors size={14} aria-hidden="true" />
                  <span>カット</span>
                </button>
                <button
                  type="button"
                  className={styles.clipToolBtn}
                  onClick={() => moveSelectedClipToPlayhead()}
                  title="選択クリップの先頭を現在の再生位置（プレイヘッド）へ合わせる"
                  aria-label="選択クリップを再生位置へ移動"
                  data-testid="clip-move-to-playhead-btn"
                >
                  <ArrowRightToLine size={14} aria-hidden="true" />
                  <span>再生位置へ移動</span>
                </button>
                <div className={styles.clipNudgeGroup} role="group" aria-label="クリップを1拍移動">
                  <button
                    type="button"
                    className={styles.clipNudgeBtn}
                    onClick={() => nudgeSelectedClip(-beatStepTicks)}
                    disabled={selectedClipEntry.clip.startTick <= 0}
                    title="左へ1拍移動"
                    aria-label="選択クリップを左へ1拍移動"
                    data-testid="clip-nudge-left-btn"
                  >
                    <ChevronLeft size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={styles.clipNudgeBtn}
                    onClick={() => nudgeSelectedClip(beatStepTicks)}
                    title="右へ1拍移動"
                    aria-label="選択クリップを右へ1拍移動"
                    data-testid="clip-nudge-right-btn"
                  >
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </div>
                <button
                  type="button"
                  className={styles.clipToolBtn}
                  onClick={() => copySelectedClip()}
                  title="選択クリップをコピー (Ctrl/Cmd+C)"
                  aria-label="選択クリップをコピー"
                  data-testid="clip-copy-btn"
                >
                  <Copy size={14} aria-hidden="true" />
                  <span>コピー</span>
                </button>
                {selectedClipEntry.clip.kind === 'audio' && (
                  <div className={styles.clipFadeGroup} role="group" aria-label="クリップフェード設定">
                    <label className={styles.clipFadeField}>
                      <span className={styles.clipFadeLabel}>Fade In</span>
                      <select
                        className={`${styles.clipFadeSelect} tabular-nums`}
                        value={String(selectedClipEntry.clip.fadeInSec ?? 0)}
                        aria-label="フェードイン秒数"
                        data-testid="clip-fade-in-select"
                        onChange={(e) =>
                          setClipFades(
                            project.id,
                            selectedClipEntry.track.id,
                            selectedClipEntry.clip.id,
                            { fadeInSec: Number(e.target.value) },
                          )
                        }
                      >
                        {!CLIP_FADE_PRESET_SECS.includes(
                          (selectedClipEntry.clip.fadeInSec ?? 0) as (typeof CLIP_FADE_PRESET_SECS)[number],
                        ) && (
                          <option value={String(selectedClipEntry.clip.fadeInSec)}>
                            {selectedClipEntry.clip.fadeInSec}s
                          </option>
                        )}
                        {CLIP_FADE_PRESET_SECS.map((sec) => (
                          <option key={sec} value={String(sec)}>
                            {sec}s
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={styles.clipFadeField}>
                      <span className={styles.clipFadeLabel}>Fade Out</span>
                      <select
                        className={`${styles.clipFadeSelect} tabular-nums`}
                        value={String(selectedClipEntry.clip.fadeOutSec ?? 0)}
                        aria-label="フェードアウト秒数"
                        data-testid="clip-fade-out-select"
                        onChange={(e) =>
                          setClipFades(
                            project.id,
                            selectedClipEntry.track.id,
                            selectedClipEntry.clip.id,
                            { fadeOutSec: Number(e.target.value) },
                          )
                        }
                      >
                        {!CLIP_FADE_PRESET_SECS.includes(
                          (selectedClipEntry.clip.fadeOutSec ?? 0) as (typeof CLIP_FADE_PRESET_SECS)[number],
                        ) && (
                          <option value={String(selectedClipEntry.clip.fadeOutSec)}>
                            {selectedClipEntry.clip.fadeOutSec}s
                          </option>
                        )}
                        {CLIP_FADE_PRESET_SECS.map((sec) => (
                          <option key={sec} value={String(sec)}>
                            {sec}s
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
                {selectedClipEntry.clip.kind === 'audio' && (
                  <div
                    className={styles.clipTimingGroup}
                    role="group"
                    aria-label="Audio クリップタイミング微調整"
                    data-testid="clip-timing-nudge-group"
                  >
                    <div className={styles.clipTimingBtns}>
                      <button
                        type="button"
                        className={styles.clipTimingBtn}
                        onClick={() => handleAudioTimingNudge(-10)}
                        title="発音を 10ms 早める（ループ再生中も即時反映）"
                        data-testid="clip-timing-nudge--10"
                      >
                        ◀ -10ms
                      </button>
                      <button
                        type="button"
                        className={styles.clipTimingBtn}
                        onClick={() => handleAudioTimingNudge(-5)}
                        title="発音を 5ms 早める（ループ再生中も即時反映）"
                        data-testid="clip-timing-nudge--5"
                      >
                        ◀ -5ms
                      </button>
                      <button
                        type="button"
                        className={styles.clipTimingBtn}
                        onClick={() => handleAudioTimingNudge(5)}
                        title="発音を 5ms 遅らせる（ループ再生中も即時反映）"
                        data-testid="clip-timing-nudge-5"
                      >
                        +5ms ▶
                      </button>
                      <button
                        type="button"
                        className={styles.clipTimingBtn}
                        onClick={() => handleAudioTimingNudge(10)}
                        title="発音を 10ms 遅らせる（ループ再生中も即時反映）"
                        data-testid="clip-timing-nudge-10"
                      >
                        +10ms ▶
                      </button>
                    </div>
                    <span
                      className={`${styles.clipTimingReadout} tabular-nums`}
                      data-testid="clip-timing-accumulated"
                    >
                      タイミング調整:{' '}
                      {accumulatedTimingDeltaMs > 0
                        ? `+${Math.round(accumulatedTimingDeltaMs)}`
                        : Math.round(accumulatedTimingDeltaMs)}
                      ms
                    </span>
                    <button
                      type="button"
                      className={styles.clipTimingSaveBtn}
                      disabled={accumulatedTimingDeltaMs === 0}
                      onClick={handleSaveAudioTimingAsDeviceCalibration}
                      title="この微調整量を現在の端末録音補正値（manualLatencyOffsetMs）へ加算して保存"
                      data-testid="clip-timing-save-calibration-btn"
                    >
                      この端末の録音補正値として保存
                    </button>
                  </div>
                )}
              </>
            )}
            <button
              type="button"
              className={styles.clipToolBtn}
              disabled={copiedClip === null}
              onClick={() => pasteCopiedClip()}
              title="現在の再生位置へ貼り付け (Ctrl/Cmd+V)"
              aria-label="再生位置へクリップを貼り付け"
              data-testid="clip-paste-btn"
            >
              <ClipboardPaste size={14} aria-hidden="true" />
              <span>貼付</span>
            </button>
            {selectedClipEntry && (
              <>
                <button
                  type="button"
                  className={styles.clipClearBtn}
                  onClick={() => selectClip(selectedClipEntry.track.id, null)}
                  aria-label="クリップ選択を解除"
                >
                  解除
                </button>
                <button
                  type="button"
                  className={styles.clipDeleteBtn}
                  onClick={() => openModal('deleteClip')}
                  aria-label="選択クリップを削除"
                >
                  <Trash2 size={15} aria-hidden="true" />
                  <span>削除</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <main className={styles.workspace}>
        <div className={styles.mainArea}>
          <TimelineGrid
            trackHeaderWidthPx={studioLayout.trackHeaderWidthPx}
            trackRowHeightPx={studioLayout.trackRowHeightPx}
            onPreviewTrackHeaderWidth={previewTrackHeaderWidth}
            onCommitTrackHeaderWidth={commitTrackHeaderWidth}
            onPreviewTrackRowHeight={previewTrackRowHeight}
            onCommitTrackRowHeight={commitTrackRowHeight}
          />
          {snapshot.phase === 'countIn' && (
            <div
              className={styles.countInOverlay}
              aria-hidden="true"
              data-testid="count-in-overlay"
            >
              <div
                key={snapshot.countInBeat ?? 1}
                className={`${styles.countInCard} ${
                  (snapshot.countInBeat ?? 1) === 1 ? styles.countInAccent : ''
                }`}
              >
                <span className={styles.countInLabel}>COUNT IN</span>
                <span className={`${styles.countInNumber} tabular-nums`} data-testid="count-in-number">
                  {snapshot.countInBeat ?? 1}
                </span>
                <div className={styles.countInDots}>
                  {Array.from({ length: Math.max(1, project.timeSignature.numerator) }, (_, i) => {
                    const beatNum = i + 1
                    const active = beatNum === (snapshot.countInBeat ?? 1)
                    const passed = beatNum < (snapshot.countInBeat ?? 1)
                    return (
                      <span
                        key={beatNum}
                        className={`${styles.countInDot} ${
                          active ? styles.countInDotActive : passed ? styles.countInDotPassed : ''
                        }`}
                      />
                    )
                  })}
                </div>
              </div>
            </div>
          )}
          <RightDrawer
            drawerWidthPx={studioLayout.drawerWidthPx}
            mobileSheetHeightDvh={studioLayout.mobileSheetHeightDvh}
            onPreviewDrawerWidth={previewDrawerWidth}
            onCommitDrawerWidth={commitDrawerWidth}
            onPreviewMobileSheetHeight={previewMobileSheetHeight}
            onCommitMobileSheetHeight={commitMobileSheetHeight}
            initialPrId={initialPrId}
            onConsumeInitialPrId={() => setInitialPrId(null)}
          />
        </div>
        <BottomDock
          dockHeightPx={studioLayout.dockHeightPx}
          mobileSheetHeightDvh={studioLayout.mobileSheetHeightDvh}
          onPreviewDockHeight={previewDockHeight}
          onCommitDockHeight={commitDockHeight}
          onPreviewMobileSheetHeight={previewMobileSheetHeight}
          onCommitMobileSheetHeight={commitMobileSheetHeight}
        />
      </main>

      <TrackDetailSheet />

      <div className={styles.mobileActionBar} role="toolbar" aria-label="スタジオ操作バー">
        <button
          type="button"
          className={`${styles.mobileActionBtn} ${
            ui.mobileOverlay === 'dock' ? styles.mobileActionBtnActive : ''
          }`}
          onClick={() => handleToggleMobileSheet('dock')}
          aria-pressed={ui.mobileOverlay === 'dock'}
          aria-label="下部ドックを開く"
        >
          <PanelBottom size={18} aria-hidden="true" />
          <span>楽器・編集</span>
        </button>

        <button
          type="button"
          className={`${styles.mobileActionBtn} ${
            ui.mobileOverlay === 'drawer' ? styles.mobileActionBtnActive : ''
          }`}
          onClick={() => handleToggleMobileSheet('drawer')}
          aria-pressed={ui.mobileOverlay === 'drawer'}
          aria-label="右ドロワーを開く"
        >
          <PanelRight size={18} aria-hidden="true" />
          <span>ループ・共同</span>
        </button>

        <button
          type="button"
          className={styles.mobileActionBtn}
          onClick={() => openModal('newTrack')}
          aria-label="新規トラックを追加"
        >
          <Plus size={18} aria-hidden="true" />
          <span>トラック追加</span>
        </button>

        <button
          type="button"
          className={styles.mobileActionBtn}
          onClick={() => openModal('exportShare')}
          aria-label="書き出しと共有を開く"
        >
          <Share2 size={18} aria-hidden="true" />
          <span>書き出し</span>
        </button>
      </div>

      <NewTrackModal
        open={ui.activeModal === 'newTrack'}
        initialTab="track"
        allowAddTracks={true}
        onClose={closeModal}
        onCreateTrack={handleCreateTrack}
        onImportAudioFiles={async (files, preferredTrackName) => {
          await importAudioFiles(files, {
            startTick: transport.getCurrentTick(),
            preferredTrackName,
          })
        }}
        onSongstarterResult={handleSongstarterResult}
      />

      {ui.activeModal === 'exportShare' && (
        <Suspense fallback={null}>
          <ExportShareModal open={true} project={project} onClose={closeModal} />
        </Suspense>
      )}

      {ui.activeModal === 'latencyCalibration' && (
        <Suspense fallback={null}>
          <LatencyCalibrationModal open={true} onClose={closeModal} />
        </Suspense>
      )}

      <ModalFrame
        open={ui.activeModal === 'deleteClip' && selectedClipEntry !== null}
        title="クリップを削除"
        onClose={closeModal}
      >
        {selectedClipEntry && (
          <div className={styles.deleteDialogBody}>
            <p className={styles.deleteDialogText}>
              トラック「<strong>{selectedClipEntry.track.name}</strong>」のクリップ「
              <strong>{selectedClipEntry.clip.name}</strong>」を削除しますか？
            </p>
            {selectedClipEntry.clip.kind === 'audio' && (
              <p className={styles.deleteDialogHint}>
                ほかの曲で使っている音声は残ります。不要になった音声は次回起動時に整理されます。
              </p>
            )}
            <div className={styles.deleteDialogActions}>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={closeModal}
              >
                キャンセル
              </button>
              <button
                type="button"
                className={styles.dangerBtn}
                onClick={deleteSelectedClip}
                data-testid="confirm-delete-clip-btn"
              >
                削除する
              </button>
            </div>
          </div>
        )}
      </ModalFrame>

      <ModalFrame
        open={ui.activeModal === 'shortcuts'}
        title="キーボードショートカット"
        onClose={closeModal}
      >
        <div className={styles.shortcutsModalBody} data-testid="shortcuts-modal-content">
          <dl className={styles.shortcutsList}>
            <div className={styles.shortcutRow}>
              <dt className={styles.shortcutKeys}><kbd>Space</kbd></dt>
              <dd className={styles.shortcutDesc}>再生 / 一時停止</dd>
            </div>
            <div className={styles.shortcutRow}>
              <dt className={styles.shortcutKeys}><kbd>F2</kbd></dt>
              <dd className={styles.shortcutDesc}>選択中トラックの名前を変更</dd>
            </div>
            <div className={styles.shortcutRow}>
              <dt className={styles.shortcutKeys}><kbd>Ctrl/Cmd</kbd> + <kbd>Z</kbd></dt>
              <dd className={styles.shortcutDesc}>操作を元に戻す（Undo）</dd>
            </div>
            <div className={styles.shortcutRow}>
              <dt className={styles.shortcutKeys}>
                <kbd>Ctrl/Cmd</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd> / <kbd>Y</kbd>
              </dt>
              <dd className={styles.shortcutDesc}>操作をやり直す（Redo）</dd>
            </div>
            <div className={styles.shortcutRow}>
              <dt className={styles.shortcutKeys}><kbd>S</kbd></dt>
              <dd className={styles.shortcutDesc}>選択クリップを現在の再生位置で分割（カット）</dd>
            </div>
            <div className={styles.shortcutRow}>
              <dt className={styles.shortcutKeys}>
                <kbd>Ctrl/Cmd</kbd> + <kbd>C</kbd> / <kbd>V</kbd>
              </dt>
              <dd className={styles.shortcutDesc}>選択クリップをコピー / 貼り付け</dd>
            </div>
            <div className={styles.shortcutRow}>
              <dt className={styles.shortcutKeys}><kbd>Delete</kbd> / <kbd>Backspace</kbd></dt>
              <dd className={styles.shortcutDesc}>選択中のノート・ポイント・クリップを削除</dd>
            </div>
            <div className={styles.shortcutRow}>
              <dt className={styles.shortcutKeys}><kbd>←</kbd> / <kbd>→</kbd>（+<kbd>Shift</kbd>）</dt>
              <dd className={styles.shortcutDesc}>選択クリップを 1/16 拍移動（Shift で 1 拍移動）</dd>
            </div>
            <div className={styles.shortcutRow}>
              <dt className={styles.shortcutKeys}><kbd>Shift</kbd> + ドラッグ</dt>
              <dd className={styles.shortcutDesc}>クリップ移動のマグネット吸着・ルーラースナップを解除</dd>
            </div>
            <div className={styles.shortcutRow}>
              <dt className={styles.shortcutKeys}>ルーラーダブルクリック</dt>
              <dd className={styles.shortcutDesc}>クリック位置からすぐ再生</dd>
            </div>
            <div className={styles.shortcutRow}>
              <dt className={styles.shortcutKeys}><kbd>Escape</kbd></dt>
              <dd className={styles.shortcutDesc}>録音カウントイン・名前編集キャンセル / モバイルシートを閉じる</dd>
            </div>
            <div className={styles.shortcutRow}>
              <dt className={styles.shortcutKeys}><kbd>?</kbd></dt>
              <dd className={styles.shortcutDesc}>この早見表を表示 / 閉じる</dd>
            </div>
          </dl>
          <div className={styles.deleteDialogActions}>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={closeModal}
            >
              閉じる
            </button>
          </div>
        </div>
      </ModalFrame>

      <ModalFrame
        open={ui.activeModal === 'deleteTrack' && pendingDeleteTrack !== null}
        title="トラックを削除"
        onClose={closeModal}
      >
        {pendingDeleteTrack && (
          <div className={styles.deleteDialogBody}>
            <p className={styles.deleteDialogText}>
              トラック「<strong>{pendingDeleteTrack.name}</strong>」（内包クリップ:{' '}
              <strong className="tabular-nums">{pendingDeleteTrack.clips.length} 件</strong>）を削除しますか？
            </p>
            <p className={styles.deleteDialogHint}>
              このトラック内のクリップと FX / オートメーション設定が削除されます。
            </p>
            <div className={styles.deleteDialogActions}>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={closeModal}
              >
                キャンセル
              </button>
              <button
                type="button"
                className={styles.dangerBtn}
                onClick={confirmDeleteTrack}
                data-testid="confirm-delete-track-btn"
              >
                削除する
              </button>
            </div>
          </div>
        )}
      </ModalFrame>
    </div>
  )
}

export function StudioPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const { projects, hydrated, createProject, forkProjectObject } = useProjects()
  const { setPublicViewingActive } = useAuthSync()

  const localProject = projectId ? projects[projectId] : undefined

  const [publicLookup, setPublicLookup] = useState<{
    readonly requestedId: string
    readonly project: Project | null
    readonly ownerUsername: string | null
    readonly allowFork: boolean
  } | null>(null)

  useEffect(() => {
    if (!hydrated || !projectId || localProject) {
      setPublicViewingActive(false)
      return
    }
    let active = true

    void fetchPublicProject(projectId)
      .then((record) => {
        if (!active) return
        const sanitized = record ? sanitizeProject(record.payload) : null
        if (record && sanitized) {
          setPublicViewingActive(true)
          setPublicLookup({
            requestedId: projectId,
            project: { ...sanitized, id: record.id },
            ownerUsername: record.ownerUsername ?? null,
            allowFork: record.allowFork,
          })
        } else {
          setPublicViewingActive(false)
          setPublicLookup({
            requestedId: projectId,
            project: null,
            ownerUsername: null,
            allowFork: false,
          })
        }
      })
      .catch(() => {
        if (!active) return
        setPublicViewingActive(false)
        setPublicLookup({
          requestedId: projectId,
          project: null,
          ownerUsername: null,
          allowFork: false,
        })
      })

    return () => {
      active = false
      setPublicViewingActive(false)
    }
  }, [hydrated, projectId, localProject, setPublicViewingActive])

  if (!hydrated) {
    return (
      <div className={styles.fallbackContainer}>
        <p className={styles.fallbackText}>スタジオを読み込んでいます...</p>
      </div>
    )
  }

  if (localProject) {
    return (
      <StudioSessionProvider key={localProject.id} project={localProject}>
        <StudioWorkspace />
      </StudioSessionProvider>
    )
  }

  const isCheckingPublic =
    Boolean(projectId) && (!publicLookup || publicLookup.requestedId !== projectId)

  if (isCheckingPublic) {
    return (
      <div className={styles.fallbackContainer}>
        <p className={styles.fallbackText}>公開プロジェクトを確認しています...</p>
      </div>
    )
  }

  if (publicLookup && publicLookup.requestedId === projectId && publicLookup.project) {
    const publicProject = publicLookup.project
    return (
      <div className={styles.publicStudioWrap}>
        <div className={styles.publicBanner} role="status">
          <div className={styles.publicBannerMeta}>
            <Globe size={15} aria-hidden="true" />
            <span>
              公開プロジェクトを閲覧中
              {publicLookup.ownerUsername ? `（@${publicLookup.ownerUsername}）` : ''}
            </span>
          </div>
          {publicLookup.allowFork && (
            <button
              type="button"
              className={styles.publicForkBtn}
              onClick={() => {
                const forked = forkProjectObject({
                  ...publicProject,
                  bandId: undefined,
                  folderName: undefined,
                })
                navigate(`/studio/${forked.id}`)
              }}
            >
              <GitFork size={14} aria-hidden="true" />
              <span>複製して編集（Fork）</span>
            </button>
          )}
        </div>
        <StudioSessionProvider key={publicProject.id} project={publicProject}>
          <StudioWorkspace />
        </StudioSessionProvider>
      </div>
    )
  }

  return (
    <main className={styles.fallbackContainer}>
      <div className={styles.notFoundCard}>
        <h1 className={styles.notFoundTitle}>プロジェクトが見つかりません</h1>
        <p className={styles.fallbackText}>
          このブラウザに保存されていないか、公開が終了した可能性があります。
        </p>
        <div className={styles.notFoundActions}>
          <Link to="/projects" className={styles.secondaryBtn}>
            マイプロジェクトへ戻る
          </Link>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => {
              const created = createProject()
              navigate(`/studio/${created.id}`)
            }}
          >
            新規プロジェクトを作成
          </button>
        </div>
      </div>
    </main>
  )
}
