import { createContext, useContext } from 'react'
import type { TrackFxPatch } from '../domain/fx.ts'
import type {
  Clip,
  LoopRange,
  Project,
  ProjectStoreLoadResult,
  Track,
  TrackKind,
} from '../types/studio.ts'

export interface StorageNotice {
  readonly kind: 'readonly' | 'recovered' | 'error'
  readonly message: string
}

export interface ProjectsContextValue {
  readonly projects: Record<string, Project>
  readonly loadStatus: ProjectStoreLoadResult['status']
  readonly hydrated: boolean
  readonly isReadOnly: boolean
  readonly storageNotice: StorageNotice | null
  readonly dismissStorageNotice: () => void
  readonly createProject: (initialTrackKind?: TrackKind, initialTrackName?: string) => Project
  readonly forkExistingProject: (sourceProjectId: string) => Project | null
  readonly resetSeedDemos: () => void
  readonly addTrack: (projectId: string, kind: TrackKind, name?: string) => Track | null
  readonly toggleMute: (projectId: string, trackId: string) => void
  readonly toggleSolo: (projectId: string, trackId: string) => void
  readonly toggleArm: (projectId: string, trackId: string) => void
  readonly setTrackVolume: (projectId: string, trackId: string, volume: number) => void
  readonly setTrackPan: (projectId: string, trackId: string, pan: number) => void
  readonly toggleTrackFx: (
    projectId: string,
    trackId: string,
    key: 'fxEnabled' | 'autoPitchEnabled',
  ) => void
  readonly updateTrackFx: (
    projectId: string,
    trackId: string,
    patch: TrackFxPatch,
  ) => void
  readonly setBpm: (projectId: string, bpm: number) => void
  readonly setLoop: (projectId: string, loop: LoopRange) => void
  readonly addClip: (
    projectId: string,
    trackId: string,
    clip: Clip,
    newTrackIfMissing?: Track,
  ) => void
  readonly deleteClip: (projectId: string, trackId: string, clipId: string) => void
  readonly createPatternClip: (projectId: string, trackId: string, clip: Clip) => void
  readonly toggleStep: (
    projectId: string,
    trackId: string,
    clipId: string,
    rowId: string,
    stepIndex: number,
  ) => void
  readonly commitRecordingAndFlush: (
    projectId: string,
    entries: readonly { readonly trackId: string; readonly clip: Clip }[],
  ) => Promise<{
    readonly ok: boolean
    readonly errorCode?: 'quota' | 'security' | 'readonly' | 'unknown'
  }>
}

export const ProjectsContext = createContext<ProjectsContextValue | null>(null)

export function useProjects(): ProjectsContextValue {
  const ctx = useContext(ProjectsContext)
  if (!ctx) {
    throw new Error('useProjects must be used within ProjectsProvider')
  }
  return ctx
}
