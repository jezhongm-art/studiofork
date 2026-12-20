import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { getBuiltinSynthCache } from '../audio/builtinSynthCache.ts'
import { createWebAudioEngine } from '../audio/webAudioEngine.ts'
import { createId } from '../domain/uuid.ts'
import {
  MIN_CLIP_TICKS,
  type ActiveModal,
  type AssetPeaksResult,
  type Clip,
  type DockTab,
  type DrawerTab,
  type MobileOverlay,
  type Project,
  type StudioUiState,
  type Tick,
} from '../types/studio.ts'
import { useProjects } from './projectsContext.ts'
import {
  StudioSessionContext,
  type StudioSessionContextValue,
} from './studioSessionContext.ts'

export const MIN_PX_PER_BEAT = 24
export const MAX_PX_PER_BEAT = 240
export const DEFAULT_PX_PER_BEAT = 64

interface StudioSessionProviderProps {
  readonly project: Project
  readonly children: ReactNode
}

export function StudioSessionProvider({ project, children }: StudioSessionProviderProps) {
  const { commitRecording } = useProjects()

  const [assetStore] = useState(() => getBuiltinSynthCache())
  const [engine] = useState(() =>
    createWebAudioEngine({
      initialProject: project,
      assetStore,
    }),
  )
  const { transport, audioEngine } = engine

  const projectRef = useRef<Project>(project)
  useLayoutEffect(() => {
    projectRef.current = project
  }, [project])

  const recordStartTickRef = useRef<Tick | null>(null)
  const wasPlayingRef = useRef(false)

  const [peaksMap, setPeaksMap] = useState<Readonly<Record<string, AssetPeaksResult>>>({})

  const [ui, setUi] = useState<StudioUiState>(() => ({
    selectedTrackId: project.tracks[0]?.id ?? null,
    selectedClipId: null,
    pxPerBeat: DEFAULT_PX_PER_BEAT,
    dockOpen: false,
    activeDockTab: 'sequencer',
    drawerOpen: false,
    activeDrawerTab: 'loops',
    mobileOverlay: 'none',
    activeModal: 'none',
    notice: null,
  }))

  const resolvedUi = useMemo<StudioUiState>(() => {
    const validSelected =
      ui.selectedTrackId &&
      project.tracks.some((track) => track.id === ui.selectedTrackId)
        ? ui.selectedTrackId
        : (project.tracks[0]?.id ?? null)
    if (validSelected === ui.selectedTrackId) {
      return ui
    }
    return {
      ...ui,
      selectedTrackId: validSelected,
    }
  }, [ui, project.tracks])

  // Sync project BPM, loop range, and track mixer graph to Web Audio engine
  useEffect(() => {
    audioEngine.syncProject(project)
  }, [audioEngine, project])

  useEffect(() => {
    transport.setBpm(project.bpm)
  }, [transport, project.bpm])

  useEffect(() => {
    transport.setLoop(project.loop)
  }, [transport, project.loop])

  // Lazy-fetch waveform peaks for audio clips in this project (StrictMode-safe)
  useEffect(() => {
    let active = true
    const assetIds = new Set<string>()
    for (const track of project.tracks) {
      for (const clip of track.clips) {
        if (clip.kind === 'audio' && clip.assetId) {
          assetIds.add(clip.assetId)
        }
      }
    }
    if (assetIds.size === 0) {
      return undefined
    }
    for (const assetId of assetIds) {
      void assetStore
        .getPeaks(assetId)
        .then((result) => {
          if (!active) return
          setPeaksMap((prev) => {
            const current = prev[assetId]
            if (current && current.status === result.status && current.peaks === result.peaks) {
              return prev
            }
            return { ...prev, [assetId]: result }
          })
        })
        .catch(() => {
          if (!active) return
          setPeaksMap((prev) => {
            const current = prev[assetId]
            if (current && current.status === 'missing') {
              return prev
            }
            return { ...prev, [assetId]: { status: 'missing', peaks: null } }
          })
        })
    }
    return () => {
      active = false
    }
  }, [assetStore, project.tracks])

  const commitActiveRecording = useCallback(() => {
    const startTick = recordStartTickRef.current
    if (!transport.getSnapshot().isRecording || startTick === null) {
      return
    }
    const endTick = transport.getCurrentTick()
    const durationTicks = Math.max(MIN_CLIP_TICKS, endTick - startTick)
    const currentProject = projectRef.current
    const armedTracks = currentProject.tracks.filter((track) => track.armed)

    recordStartTickRef.current = null

    if (armedTracks.length > 0) {
      const entries = armedTracks.map((track) => {
        const clip: Clip = {
          id: createId(),
          kind: 'audio',
          name: `Rec Take ${track.clips.length + 1}`,
          startTick,
          durationTicks,
          assetId: `asset:rec:${createId()}`,
        }
        return { trackId: track.id, clip }
      })
      commitRecording(currentProject.id, entries)
    }

    transport.setRecording(false)
  }, [transport, commitRecording])

  // Commit recording automatically only when transitioning from playing -> stopped (e.g. MAX_PROJECT_TICKS reached)
  useEffect(() => {
    return transport.subscribe(() => {
      const snap = transport.getSnapshot()
      const stoppedFromPlaying = wasPlayingRef.current && !snap.isPlaying
      wasPlayingRef.current = snap.isPlaying
      if (stoppedFromPlaying && snap.isRecording && recordStartTickRef.current !== null) {
        commitActiveRecording()
      }
    })
  }, [transport, commitActiveRecording])

  // Dispose transport cleanly when leaving Studio or switching :projectId
  useEffect(() => {
    return () => {
      commitActiveRecording()
      assetStore.releaseInactiveBuffers(new Set())
      audioEngine.dispose()
    }
  }, [assetStore, audioEngine, commitActiveRecording])

  const togglePlay = useCallback(() => {
    const snap = transport.getSnapshot()
    if (snap.isPlaying) {
      if (snap.isRecording) {
        commitActiveRecording()
      }
      transport.pause()
      return
    }
    transport.play()
  }, [transport, commitActiveRecording])

  const stop = useCallback(() => {
    if (transport.getSnapshot().isRecording) {
      commitActiveRecording()
    }
    transport.stop()
  }, [transport, commitActiveRecording])

  const rewind = useCallback(() => {
    if (transport.getSnapshot().isRecording) {
      commitActiveRecording()
      transport.pause()
    }
    transport.seek(0)
  }, [transport, commitActiveRecording])

  const toggleRecord = useCallback(() => {
    const snap = transport.getSnapshot()
    if (snap.isRecording) {
      commitActiveRecording()
      transport.pause()
      return
    }
    const armedTracks = projectRef.current.tracks.filter((track) => track.armed)
    if (armedTracks.length === 0) {
      setUi((prev) => ({
        ...prev,
        notice: '録音するトラックの R（Arm）をオンにしてください',
      }))
      return
    }
    recordStartTickRef.current = transport.getCurrentTick()
    setUi((prev) => (prev.notice ? { ...prev, notice: null } : prev))
    transport.setRecording(true)
    transport.play()
  }, [transport, commitActiveRecording])

  const toggleMetronome = useCallback(() => {
    const next = !transport.getSnapshot().metronomeEnabled
    transport.setMetronomeEnabled(next)
  }, [transport])

  const resumeAudio = useCallback(async () => {
    try {
      const status = await audioEngine.resumeAudio()
      if (status === 'error') {
        setUi((prev) => ({
          ...prev,
          notice: '音声エンジンを再開できませんでした。ブラウザの音声設定を確認してください。',
        }))
      }
    } catch {
      setUi((prev) => ({
        ...prev,
        notice: '音声エンジンを再開できませんでした。',
      }))
    }
  }, [audioEngine])

  const triggerKeyNoteOn = useCallback(
    (noteId: string, pitch: number, velocity = 0.8) => {
      try {
        audioEngine.triggerKeyNoteOn(noteId, pitch, velocity)
      } catch {
        setUi((prev) => ({
          ...prev,
          notice: '試聴音の発音に失敗しました。',
        }))
      }
    },
    [audioEngine],
  )

  const triggerKeyNoteOff = useCallback(
    (noteId: string) => {
      try {
        audioEngine.triggerKeyNoteOff(noteId)
      } catch {
        // ignore release error
      }
    },
    [audioEngine],
  )

  const triggerPad = useCallback(
    (padIndex: number, velocity = 0.9) => {
      try {
        audioEngine.triggerPad(padIndex, velocity)
      } catch {
        setUi((prev) => ({
          ...prev,
          notice: 'ドラムパッドの発音に失敗しました。',
        }))
      }
    },
    [audioEngine],
  )

  const getAssetPeaks = useCallback(
    (assetId: string | null): AssetPeaksResult => {
      if (!assetId) {
        return { status: 'missing', peaks: null }
      }
      return peaksMap[assetId] ?? { status: 'loading', peaks: null }
    },
    [peaksMap],
  )

  const seek = useCallback(
    (tick: Tick) => {
      if (transport.getSnapshot().isRecording) {
        return
      }
      transport.seek(tick)
    },
    [transport],
  )

  const selectTrack = useCallback((trackId: string | null) => {
    setUi((prev) =>
      prev.selectedTrackId === trackId && prev.selectedClipId === null
        ? prev
        : { ...prev, selectedTrackId: trackId, selectedClipId: null },
    )
  }, [])

  const setPxPerBeat = useCallback((nextPx: number) => {
    const clamped = Math.min(MAX_PX_PER_BEAT, Math.max(MIN_PX_PER_BEAT, Math.round(nextPx)))
    setUi((prev) => (prev.pxPerBeat === clamped ? prev : { ...prev, pxPerBeat: clamped }))
  }, [])

  const toggleDock = useCallback((tab?: DockTab) => {
    setUi((prev) => {
      if (tab) {
        const shouldClose = prev.dockOpen && prev.activeDockTab === tab
        return {
          ...prev,
          dockOpen: !shouldClose,
          activeDockTab: tab,
        }
      }
      return { ...prev, dockOpen: !prev.dockOpen }
    })
  }, [])

  const setActiveDockTab = useCallback((tab: DockTab) => {
    setUi((prev) => ({ ...prev, activeDockTab: tab, dockOpen: true }))
  }, [])

  const toggleDrawer = useCallback((tab?: DrawerTab) => {
    setUi((prev) => {
      if (tab) {
        const shouldClose = prev.drawerOpen && prev.activeDrawerTab === tab
        return {
          ...prev,
          drawerOpen: !shouldClose,
          activeDrawerTab: tab,
        }
      }
      return { ...prev, drawerOpen: !prev.drawerOpen }
    })
  }, [])

  const setActiveDrawerTab = useCallback((tab: DrawerTab) => {
    setUi((prev) => ({ ...prev, activeDrawerTab: tab, drawerOpen: true }))
  }, [])

  const setMobileOverlay = useCallback((overlay: MobileOverlay) => {
    setUi((prev) => (prev.mobileOverlay === overlay ? prev : { ...prev, mobileOverlay: overlay }))
  }, [])

  const openModal = useCallback((modal: Exclude<ActiveModal, 'none'>) => {
    setUi((prev) => ({ ...prev, activeModal: modal }))
  }, [])

  const closeModal = useCallback(() => {
    setUi((prev) => (prev.activeModal === 'none' ? prev : { ...prev, activeModal: 'none' }))
  }, [])

  const setNotice = useCallback((notice: string | null) => {
    setUi((prev) => (prev.notice === notice ? prev : { ...prev, notice }))
  }, [])

  const collapseDesktopPanelsForMobile = useCallback(() => {
    setUi((prev) => {
      if (prev.dockOpen && prev.drawerOpen) {
        return {
          ...prev,
          drawerOpen: false,
          mobileOverlay: 'dock',
        }
      }
      if (prev.dockOpen && prev.mobileOverlay === 'none') {
        return { ...prev, mobileOverlay: 'dock' }
      }
      if (prev.drawerOpen && prev.mobileOverlay === 'none') {
        return { ...prev, mobileOverlay: 'drawer' }
      }
      return prev
    })
  }, [])

  const value = useMemo<StudioSessionContextValue>(
    () => ({
      project,
      transport,
      ui: resolvedUi,
      togglePlay,
      stop,
      rewind,
      toggleRecord,
      toggleMetronome,
      resumeAudio,
      triggerKeyNoteOn,
      triggerKeyNoteOff,
      triggerPad,
      getAssetPeaks,
      seek,
      selectTrack,
      setPxPerBeat,
      toggleDock,
      setActiveDockTab,
      toggleDrawer,
      setActiveDrawerTab,
      setMobileOverlay,
      openModal,
      closeModal,
      setNotice,
      collapseDesktopPanelsForMobile,
    }),
    [
      project,
      transport,
      resolvedUi,
      togglePlay,
      stop,
      rewind,
      toggleRecord,
      toggleMetronome,
      resumeAudio,
      triggerKeyNoteOn,
      triggerKeyNoteOff,
      triggerPad,
      getAssetPeaks,
      seek,
      selectTrack,
      setPxPerBeat,
      toggleDock,
      setActiveDockTab,
      toggleDrawer,
      setActiveDrawerTab,
      setMobileOverlay,
      openModal,
      closeModal,
      setNotice,
      collapseDesktopPanelsForMobile,
    ],
  )

  return <StudioSessionContext.Provider value={value}>{children}</StudioSessionContext.Provider>
}
