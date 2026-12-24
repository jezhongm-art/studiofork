import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { forkProject } from '../domain/fork.ts'
import type { TrackFxPatch } from '../domain/fx.ts'
import { initialProjectsState, projectReducer } from '../domain/projectReducer.ts'
import {
  createBlankProject,
  createEmptyTrack,
  createSeedProjects,
} from '../domain/seedProjects.ts'
import { createId } from '../domain/uuid.ts'
import { collectReferencedAssetIds } from '../storage/assetGc.ts'
import { getAssetStore } from '../storage/assetStore.ts'
import { createLocalProjectStore } from '../storage/projectStore.ts'
import type {
  AutomationLaneKind,
  AutomationPoint,
  Clip,
  LoopRange,
  MidiNote,
  Project,
  ProjectMasteringSettings,
  ProjectStorePort,
  Track,
  TrackKind,
} from '../types/studio.ts'
import {
  ProjectsContext,
  type ProjectsContextValue,
  type StorageNotice,
} from './projectsContext.ts'

const SAVE_DEBOUNCE_MS = 300

interface ProjectsProviderProps {
  readonly children: ReactNode
  readonly store?: ProjectStorePort
}

export function ProjectsProvider({ children, store: injectedStore }: ProjectsProviderProps) {
  const [store] = useState<ProjectStorePort>(
    () => injectedStore ?? createLocalProjectStore(),
  )

  const [state, dispatch] = useReducer(projectReducer, initialProjectsState)
  const [storageNotice, setStorageNotice] = useState<StorageNotice | null>(null)

  const projectsRef = useRef<Record<string, Project>>(state.projects)
  const readOnlyRef = useRef(false)
  const hydratedRef = useRef(false)
  const loadStatusRef = useRef(state.loadStatus)
  const startupGcStartedRef = useRef(false)

  useLayoutEffect(() => {
    projectsRef.current = state.projects
    readOnlyRef.current = state.loadStatus === 'future-schema-readonly'
    hydratedRef.current = state.hydrated
    loadStatusRef.current = state.loadStatus
  }, [state.projects, state.loadStatus, state.hydrated])

  const dirtyRef = useRef(false)
  const skipNextPersistRef = useRef(true)

  const handleSaveResult = useCallback(
    (result: { readonly ok: boolean; readonly errorCode?: 'quota' | 'security' | 'readonly' | 'unknown' }) => {
      if (result.ok) {
        return
      }
      if (result.errorCode === 'quota') {
        setStorageNotice({
          kind: 'error',
          message: 'ブラウザの保存容量上限に達したため保存できませんでした。不要なデータを整理してください。',
        })
      } else if (result.errorCode === 'security') {
        setStorageNotice({
          kind: 'error',
          message: 'ブラウザ設定によりローカル保存が制限されています。',
        })
      } else if (result.errorCode === 'unknown') {
        setStorageNotice({
          kind: 'error',
          message: 'ローカル保存中にエラーが発生しました。',
        })
      }
    },
    [],
  )

  const flushNow = useCallback(() => {
    if (!hydratedRef.current || readOnlyRef.current || !dirtyRef.current) {
      return
    }
    dirtyRef.current = false
    void store.save(projectsRef.current).then(handleSaveResult)
  }, [store, handleSaveResult])

  // Initial hydration
  useEffect(() => {
    let active = true
    void store.load().then((result) => {
      if (!active) {
        return
      }
      skipNextPersistRef.current = true
      dispatch({
        type: 'HYDRATE_PROJECTS',
        projects: result.projects,
        loadStatus: result.status,
      })
      if (result.status === 'future-schema-readonly' && result.message) {
        setStorageNotice({ kind: 'readonly', message: result.message })
      } else if (result.status === 'recovered-corrupt' && result.message) {
        setStorageNotice({ kind: 'recovered', message: result.message })
      }
    })
    return () => {
      active = false
    }
  }, [store])

  // Single-phase startup Mark-and-Sweep GC (strictly gated on ok|seeded hydration, StrictMode-safe)
  useEffect(() => {
    if (
      !state.hydrated ||
      (state.loadStatus !== 'ok' && state.loadStatus !== 'seeded') ||
      startupGcStartedRef.current
    ) {
      return
    }
    startupGcStartedRef.current = true

    void (async () => {
      try {
        const fresh = await (store.peek ? store.peek() : store.load())
        if (fresh.status !== 'ok' && fresh.status !== 'seeded') {
          return
        }
        if (loadStatusRef.current !== 'ok' && loadStatusRef.current !== 'seeded') {
          return
        }
        const referencedIds = collectReferencedAssetIds(fresh.projects)
        for (const id of collectReferencedAssetIds(projectsRef.current)) {
          referencedIds.add(id)
        }
        const assetStore = getAssetStore()
        await assetStore.runStartupGc?.(referencedIds, Date.now())
      } catch (error) {
        console.warn('[asset-store]', {
          event: 'startup-gc-aborted',
          error: String(error),
        })
      }
    })()
  }, [state.hydrated, state.loadStatus, store])

  // Debounced persistence (never triggered by playhead ticks)
  useEffect(() => {
    if (!state.hydrated || state.loadStatus === 'future-schema-readonly') {
      return
    }
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false
      return
    }
    dirtyRef.current = true
    const timer = window.setTimeout(() => {
      flushNow()
    }, SAVE_DEBOUNCE_MS)
    return () => {
      window.clearTimeout(timer)
    }
  }, [state.projects, state.hydrated, state.loadStatus, flushNow])

  // Synchronous flush on visibilitychange / pagehide
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushNow()
      }
    }
    const onPageHide = () => {
      flushNow()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [flushNow])

  const dismissStorageNotice = useCallback(() => {
    setStorageNotice((prev) => (prev?.kind === 'readonly' ? prev : null))
  }, [])

  const createProject = useCallback(
    (initialTrackKind: TrackKind = 'audio', initialTrackName?: string): Project => {
      const now = Date.now()
      const projectId = createId()
      const trackId = createId()
      const base = createBlankProject(projectId, trackId, now)
      const project: Project =
        initialTrackKind === 'audio' && !initialTrackName
          ? base
          : {
              ...base,
              tracks: [
                createEmptyTrack(
                  trackId,
                  initialTrackKind,
                  initialTrackName?.trim() ||
                    (initialTrackKind === 'midi'
                      ? 'Synth 1'
                      : initialTrackKind === 'drum'
                        ? 'Drum Kit 1'
                        : 'Audio 1'),
                ),
              ],
            }
      dispatch({ type: 'UPSERT_PROJECT', project })
      return project
    },
    [],
  )

  const forkExistingProject = useCallback((sourceProjectId: string): Project | null => {
    const source = projectsRef.current[sourceProjectId]
    if (!source) {
      return null
    }
    const forked = forkProject(source, Date.now())
    dispatch({ type: 'UPSERT_PROJECT', project: forked })
    return forked
  }, [])

  const forkProjectObject = useCallback((source: Project): Project => {
    const forked = forkProject(source, Date.now())
    dispatch({ type: 'UPSERT_PROJECT', project: forked })
    return forked
  }, [])

  const mergeCloudProjects = useCallback((mergedProjects: Record<string, Project>) => {
    if (readOnlyRef.current) {
      return
    }
    dispatch({ type: 'MERGE_CLOUD_PROJECTS', projects: mergedProjects })
  }, [])

  const resetSeedDemos = useCallback(() => {
    if (readOnlyRef.current) {
      return
    }
    dispatch({
      type: 'RESET_SEED_DEMOS',
      seedProjects: createSeedProjects(Date.now()),
    })
  }, [])

  const deleteProject = useCallback(
    (projectId: string): boolean => {
      if (readOnlyRef.current || !projectsRef.current[projectId]) {
        return false
      }
      const nextProjects = { ...projectsRef.current }
      delete nextProjects[projectId]
      projectsRef.current = nextProjects
      dirtyRef.current = true
      if (hydratedRef.current) {
        skipNextPersistRef.current = true
        flushNow()
      }
      dispatch({ type: 'DELETE_PROJECT', projectId })
      return true
    },
    [flushNow],
  )

  const addTrack = useCallback(
    (projectId: string, kind: TrackKind, name?: string): Track | null => {
      if (readOnlyRef.current) {
        return null
      }
      const project = projectsRef.current[projectId]
      if (!project) {
        return null
      }
      const index = project.tracks.length + 1
      const defaultLabel =
        kind === 'audio'
          ? `Audio ${index}`
          : kind === 'midi'
            ? `MIDI ${index}`
            : `Drum ${index}`
      const track = createEmptyTrack(createId(), kind, name?.trim() || defaultLabel)
      dispatch({ type: 'ADD_TRACK', projectId, track, now: Date.now() })
      return track
    },
    [],
  )

  const toggleMute = useCallback((projectId: string, trackId: string) => {
    if (readOnlyRef.current) return
    dispatch({ type: 'TOGGLE_MUTE', projectId, trackId, now: Date.now() })
  }, [])

  const toggleSolo = useCallback((projectId: string, trackId: string) => {
    if (readOnlyRef.current) return
    dispatch({ type: 'TOGGLE_SOLO', projectId, trackId, now: Date.now() })
  }, [])

  const toggleArm = useCallback((projectId: string, trackId: string) => {
    if (readOnlyRef.current) return
    dispatch({ type: 'TOGGLE_ARM', projectId, trackId, now: Date.now() })
  }, [])

  const setTrackVolume = useCallback((projectId: string, trackId: string, volume: number) => {
    if (readOnlyRef.current) return
    dispatch({ type: 'SET_TRACK_VOLUME', projectId, trackId, volume, now: Date.now() })
  }, [])

  const setTrackPan = useCallback((projectId: string, trackId: string, pan: number) => {
    if (readOnlyRef.current) return
    dispatch({ type: 'SET_TRACK_PAN', projectId, trackId, pan, now: Date.now() })
  }, [])

  const toggleTrackFx = useCallback(
    (projectId: string, trackId: string, key: 'fxEnabled' | 'autoPitchEnabled') => {
      if (readOnlyRef.current) return
      dispatch({ type: 'TOGGLE_TRACK_FX', projectId, trackId, key, now: Date.now() })
    },
    [],
  )

  const updateTrackFx = useCallback(
    (projectId: string, trackId: string, patch: TrackFxPatch) => {
      if (readOnlyRef.current) return
      dispatch({ type: 'UPDATE_TRACK_FX', projectId, trackId, patch, now: Date.now() })
    },
    [],
  )

  const setBpm = useCallback((projectId: string, bpm: number) => {
    if (readOnlyRef.current) return
    dispatch({ type: 'SET_BPM', projectId, bpm, now: Date.now() })
  }, [])

  const setLoop = useCallback((projectId: string, loop: LoopRange) => {
    if (readOnlyRef.current) return
    dispatch({ type: 'SET_LOOP', projectId, loop, now: Date.now() })
  }, [])

  const addClip = useCallback(
    (projectId: string, trackId: string, clip: Clip, newTrackIfMissing?: Track) => {
      if (readOnlyRef.current) return
      dispatch({
        type: 'ADD_CLIP',
        projectId,
        trackId,
        clip,
        newTrackIfMissing,
        now: Date.now(),
      })
    },
    [],
  )

  const deleteClip = useCallback((projectId: string, trackId: string, clipId: string) => {
    if (readOnlyRef.current) return
    dispatch({
      type: 'DELETE_CLIP',
      projectId,
      trackId,
      clipId,
      now: Date.now(),
    })
  }, [])

  const createPatternClip = useCallback((projectId: string, trackId: string, clip: Clip) => {
    if (readOnlyRef.current) return
    dispatch({ type: 'CREATE_PATTERN_CLIP', projectId, trackId, clip, now: Date.now() })
  }, [])

  const toggleStep = useCallback(
    (
      projectId: string,
      trackId: string,
      clipId: string,
      rowId: string,
      stepIndex: number,
    ) => {
      if (readOnlyRef.current) return
      dispatch({
        type: 'TOGGLE_STEP',
        projectId,
        trackId,
        clipId,
        rowId,
        stepIndex,
        now: Date.now(),
      })
    },
    [],
  )

  const commitRecordingAndFlush = useCallback(
    async (
      projectId: string,
      entries: readonly { readonly trackId: string; readonly clip: Clip }[],
    ): Promise<{
      readonly ok: boolean
      readonly errorCode?: 'quota' | 'security' | 'readonly' | 'unknown'
    }> => {
      if (readOnlyRef.current) {
        return { ok: false, errorCode: 'readonly' }
      }
      const action = {
        type: 'COMMIT_RECORDING' as const,
        projectId,
        entries,
        now: Date.now(),
      }
      const nextState = projectReducer(
        {
          projects: projectsRef.current,
          loadStatus: loadStatusRef.current,
          hydrated: hydratedRef.current,
        },
        action,
      )
      if (nextState.projects === projectsRef.current) {
        return { ok: false, errorCode: 'unknown' }
      }
      // Bypass 300ms debounce and flush synchronously inside store.save()
      const saveResult = await store.save(nextState.projects)
      if (!saveResult.ok) {
        handleSaveResult(saveResult)
        return saveResult
      }
      projectsRef.current = nextState.projects
      dirtyRef.current = false
      skipNextPersistRef.current = true
      dispatch(action)
      return { ok: true }
    },
    [store, handleSaveResult],
  )

  const setAutomationEnabled = useCallback(
    (projectId: string, trackId: string, lane: AutomationLaneKind, enabled: boolean) => {
      if (readOnlyRef.current) return
      dispatch({
        type: 'SET_AUTOMATION_ENABLED',
        projectId,
        trackId,
        lane,
        enabled,
        now: Date.now(),
      })
    },
    [],
  )

  const upsertAutomationPoint = useCallback(
    (projectId: string, trackId: string, lane: AutomationLaneKind, point: AutomationPoint) => {
      if (readOnlyRef.current) return
      dispatch({
        type: 'UPSERT_AUTOMATION_POINT',
        projectId,
        trackId,
        lane,
        point,
        now: Date.now(),
      })
    },
    [],
  )

  const deleteAutomationPoint = useCallback(
    (projectId: string, trackId: string, lane: AutomationLaneKind, pointId: string) => {
      if (readOnlyRef.current) return
      dispatch({
        type: 'DELETE_AUTOMATION_POINT',
        projectId,
        trackId,
        lane,
        pointId,
        now: Date.now(),
      })
    },
    [],
  )

  const clearAutomationLane = useCallback(
    (projectId: string, trackId: string, lane: AutomationLaneKind) => {
      if (readOnlyRef.current) return
      dispatch({
        type: 'CLEAR_AUTOMATION_LANE',
        projectId,
        trackId,
        lane,
        now: Date.now(),
      })
    },
    [],
  )

  const createMidiClip = useCallback((projectId: string, trackId: string, clip: Clip) => {
    if (readOnlyRef.current) return
    dispatch({
      type: 'CREATE_MIDI_CLIP',
      projectId,
      trackId,
      clip,
      now: Date.now(),
    })
  }, [])

  const upsertMidiNote = useCallback(
    (projectId: string, trackId: string, clipId: string, note: MidiNote) => {
      if (readOnlyRef.current) return
      dispatch({
        type: 'UPSERT_MIDI_NOTE',
        projectId,
        trackId,
        clipId,
        note,
        now: Date.now(),
      })
    },
    [],
  )

  const deleteMidiNote = useCallback(
    (projectId: string, trackId: string, clipId: string, noteId: string) => {
      if (readOnlyRef.current) return
      dispatch({
        type: 'DELETE_MIDI_NOTE',
        projectId,
        trackId,
        clipId,
        noteId,
        now: Date.now(),
      })
    },
    [],
  )

  const applySongstarterTracks = useCallback(
    (projectId: string, tracks: readonly Track[], bpm?: number) => {
      if (readOnlyRef.current) return
      dispatch({
        type: 'APPLY_SONGSTARTER_TRACKS',
        projectId,
        tracks,
        ...(bpm !== undefined ? { bpm } : {}),
        now: Date.now(),
      })
    },
    [],
  )

  const addGeneratedTracksAndFlush = useCallback(
    async (
      projectId: string,
      tracks: readonly Track[],
      bpm?: number,
    ): Promise<{
      readonly ok: boolean
      readonly errorCode?: 'quota' | 'security' | 'readonly' | 'unknown'
    }> => {
      if (readOnlyRef.current) {
        return { ok: false, errorCode: 'readonly' }
      }
      if (tracks.length === 0) {
        return { ok: true }
      }
      const action = {
        type: 'APPLY_SONGSTARTER_TRACKS' as const,
        projectId,
        tracks,
        ...(bpm !== undefined ? { bpm } : {}),
        now: Date.now(),
      }
      const nextState = projectReducer(
        {
          projects: projectsRef.current,
          loadStatus: loadStatusRef.current,
          hydrated: hydratedRef.current,
        },
        action,
      )
      if (nextState.projects === projectsRef.current) {
        return { ok: false, errorCode: 'unknown' }
      }
      const saveResult = await store.save(nextState.projects)
      if (!saveResult.ok) {
        handleSaveResult(saveResult)
        return saveResult
      }
      projectsRef.current = nextState.projects
      dirtyRef.current = false
      skipNextPersistRef.current = true
      dispatch(action)
      return { ok: true }
    },
    [store, handleSaveResult],
  )

  const createProjectFromSongstarter = useCallback((project: Project): Project => {
    dispatch({
      type: 'CREATE_PROJECT_FROM_SONGSTARTER',
      project,
    })
    return project
  }, [])

  const setProjectMastering = useCallback(
    (projectId: string, mastering: ProjectMasteringSettings | undefined) => {
      if (readOnlyRef.current) return
      dispatch({
        type: 'SET_PROJECT_MASTERING',
        projectId,
        mastering,
        now: Date.now(),
      })
    },
    [],
  )

  const value = useMemo<ProjectsContextValue>(
    () => ({
      projects: state.projects,
      loadStatus: state.loadStatus,
      hydrated: state.hydrated,
      isReadOnly: state.loadStatus === 'future-schema-readonly',
      storageNotice,
      dismissStorageNotice,
      createProject,
      forkExistingProject,
      forkProjectObject,
      mergeCloudProjects,
      resetSeedDemos,
      deleteProject,
      addTrack,
      toggleMute,
      toggleSolo,
      toggleArm,
      setTrackVolume,
      setTrackPan,
      toggleTrackFx,
      updateTrackFx,
      setBpm,
      setLoop,
      addClip,
      deleteClip,
      createPatternClip,
      toggleStep,
      commitRecordingAndFlush,
      setAutomationEnabled,
      upsertAutomationPoint,
      deleteAutomationPoint,
      clearAutomationLane,
      createMidiClip,
      upsertMidiNote,
      deleteMidiNote,
      applySongstarterTracks,
      addGeneratedTracksAndFlush,
      createProjectFromSongstarter,
      setProjectMastering,
    }),
    [
      state.projects,
      state.loadStatus,
      state.hydrated,
      storageNotice,
      dismissStorageNotice,
      createProject,
      forkExistingProject,
      forkProjectObject,
      mergeCloudProjects,
      resetSeedDemos,
      deleteProject,
      addTrack,
      toggleMute,
      toggleSolo,
      toggleArm,
      setTrackVolume,
      setTrackPan,
      toggleTrackFx,
      updateTrackFx,
      setBpm,
      setLoop,
      addClip,
      deleteClip,
      createPatternClip,
      toggleStep,
      commitRecordingAndFlush,
      setAutomationEnabled,
      upsertAutomationPoint,
      deleteAutomationPoint,
      clearAutomationLane,
      createMidiClip,
      upsertMidiNote,
      deleteMidiNote,
      applySongstarterTracks,
      addGeneratedTracksAndFlush,
      createProjectFromSongstarter,
      setProjectMastering,
    ],
  )

  return <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>
}
