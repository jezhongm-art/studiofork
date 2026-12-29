import { createContext, useContext } from 'react'
import type { ClipTrimEdge } from '../domain/clipEdit.ts'
import type { TrackFxPatch } from '../domain/fx.ts'
import type {
  AutomationLaneKind,
  AutomationPoint,
  Clip,
  LoopRange,
  MidiNote,
  Project,
  ProjectMasteringSettings,
  ProjectStoreLoadResult,
  ProjectSyncMode,
  Tick,
  TimeSignature,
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
  readonly createProject: (
    initialTrackKind?: TrackKind,
    initialTrackName?: string,
    folderName?: string,
    bandId?: string,
  ) => Project
  readonly forkExistingProject: (sourceProjectId: string) => Project | null
  readonly forkProjectObject: (source: Project) => Project
  readonly mergeCloudProjects: (mergedProjects: Record<string, Project>) => void
  readonly resetSeedDemos: () => void
  readonly deleteProject: (projectId: string) => boolean
  readonly setProjectFolder: (projectId: string, folderName: string | undefined) => void
  readonly setProjectBand: (
    projectId: string,
    bandId: string | undefined,
    folderName: string | undefined,
  ) => void
  readonly setProjectSyncMode: (projectId: string, mode: ProjectSyncMode) => void
  readonly importArchivedProject: (project: Project) => void
  readonly flushNow: () => Promise<{
    readonly ok: boolean
    readonly errorCode?: 'quota' | 'security' | 'readonly' | 'unknown'
  }>
  readonly renameProject: (projectId: string, title: string) => void
  readonly addTrack: (projectId: string, kind: TrackKind, name?: string) => Track | null
  readonly deleteTrack: (projectId: string, trackId: string) => void
  readonly renameTrack: (projectId: string, trackId: string, name: string) => void
  readonly setTrackColor: (projectId: string, trackId: string, color: string) => void
  readonly reorderTrack: (projectId: string, trackId: string, direction: 'up' | 'down') => void
  readonly duplicateTrack: (projectId: string, trackId: string) => string | null
  readonly clearAllSolo: (projectId: string) => void
  readonly clearAllMute: (projectId: string) => void
  readonly toggleMute: (projectId: string, trackId: string) => void
  readonly toggleSolo: (projectId: string, trackId: string) => void
  readonly toggleArm: (projectId: string, trackId: string) => void
  readonly toggleMonitor: (projectId: string, trackId: string, enabled?: boolean) => void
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
  readonly setTimeSignature: (projectId: string, timeSignature: TimeSignature) => void
  readonly setLoop: (projectId: string, loop: LoopRange) => void
  readonly addClip: (
    projectId: string,
    trackId: string,
    clip: Clip,
    newTrackIfMissing?: Track,
  ) => void
  readonly deleteClip: (projectId: string, trackId: string, clipId: string) => void
  readonly renameClip: (
    projectId: string,
    trackId: string,
    clipId: string,
    name: string,
  ) => void
  readonly setClipFades: (
    projectId: string,
    trackId: string,
    clipId: string,
    fades: { readonly fadeInSec?: number; readonly fadeOutSec?: number },
  ) => void
  readonly undoProject: (projectId: string) => boolean
  readonly redoProject: (projectId: string) => boolean
  readonly canUndo: (projectId: string) => boolean
  readonly canRedo: (projectId: string) => boolean
  readonly splitClip: (
    projectId: string,
    trackId: string,
    clipId: string,
    splitTick: Tick,
  ) => void
  readonly moveClip: (
    projectId: string,
    trackId: string,
    clipId: string,
    nextStartTick: Tick,
  ) => void
  readonly trimClip: (
    projectId: string,
    trackId: string,
    clipId: string,
    edge: ClipTrimEdge,
    nextEdgeTick: Tick,
  ) => void
  readonly nudgeAudioClipTiming: (
    projectId: string,
    trackId: string,
    clipId: string,
    deltaMs: number,
  ) => void
  readonly pasteClip: (projectId: string, trackId: string, clip: Clip) => void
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
    entries: readonly {
      readonly trackId: string
      readonly clip: Clip
      readonly newTrackIfMissing?: Track
    }[],
  ) => Promise<{
    readonly ok: boolean
    readonly errorCode?: 'quota' | 'security' | 'readonly' | 'unknown'
  }>
  readonly setAutomationEnabled: (
    projectId: string,
    trackId: string,
    lane: AutomationLaneKind,
    enabled: boolean,
  ) => void
  readonly upsertAutomationPoint: (
    projectId: string,
    trackId: string,
    lane: AutomationLaneKind,
    point: AutomationPoint,
  ) => void
  readonly deleteAutomationPoint: (
    projectId: string,
    trackId: string,
    lane: AutomationLaneKind,
    pointId: string,
  ) => void
  readonly clearAutomationLane: (
    projectId: string,
    trackId: string,
    lane: AutomationLaneKind,
  ) => void
  readonly createMidiClip: (projectId: string, trackId: string, clip: Clip) => void
  readonly upsertMidiNote: (
    projectId: string,
    trackId: string,
    clipId: string,
    note: MidiNote,
  ) => void
  readonly deleteMidiNote: (
    projectId: string,
    trackId: string,
    clipId: string,
    noteId: string,
  ) => void
  readonly applySongstarterTracks: (
    projectId: string,
    tracks: readonly Track[],
    bpm?: number,
  ) => void
  readonly addGeneratedTracksAndFlush: (
    projectId: string,
    tracks: readonly Track[],
    bpm?: number,
  ) => Promise<{
    readonly ok: boolean
    readonly errorCode?: 'quota' | 'security' | 'readonly' | 'unknown'
  }>
  readonly createProjectFromSongstarter: (
    project: Project,
    folderName?: string,
    bandId?: string,
  ) => Project
  readonly setProjectMastering: (
    projectId: string,
    mastering: ProjectMasteringSettings | undefined,
  ) => void
}

export const ProjectsContext = createContext<ProjectsContextValue | null>(null)

export function useProjects(): ProjectsContextValue {
  const ctx = useContext(ProjectsContext)
  if (!ctx) {
    throw new Error('useProjects must be used within ProjectsProvider')
  }
  return ctx
}
