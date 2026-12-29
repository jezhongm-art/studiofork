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
} from '../types/studio.ts'
import {
  deleteAutomationPointInLane,
  upsertAutomationPointInLane,
} from './automation.ts'
import { sanitizeBandId } from './band.ts'
import { sanitizeFolderName, sanitizeProjectTitle } from './bandFolder.ts'
import {
  moveClipToTick,
  normalizeClipFades,
  nudgeAudioClipTimingMs,
  splitClipAtTick,
  trimClipEdge,
  type ClipTrimEdge,
} from './clipEdit.ts'
import { cloneTrack, formatDuplicateTrackName } from './fork.ts'
import { mergeTrackFxPatch, type TrackFxPatch } from './fx.ts'
import {
  countProjectMidiNotes,
  deleteMidiNoteInClip,
  upsertMidiNoteInClip,
} from './midi.ts'
import { normalizeTrackColor } from './seedProjects.ts'
import {
  clampBpm,
  clampTick,
  getEffectiveClipDurationTicks,
  getStepsPerBar,
  isSupportedTimeSignature,
  ticksToSeconds,
} from './timebase.ts'
import {
  clearProjectUndoHistory,
  EMPTY_UNDO_HISTORY,
  popRedo,
  popUndo,
  pushUndoSnapshot,
  type UndoHistoryMap,
} from './undoHistory.ts'
import { createId } from './uuid.ts'

export interface ProjectsState {
  readonly projects: Record<string, Project>
  readonly loadStatus: ProjectStoreLoadResult['status']
  readonly hydrated: boolean
  readonly undoHistory?: UndoHistoryMap
}

export const initialProjectsState: ProjectsState = {
  projects: {},
  loadStatus: 'ok',
  hydrated: false,
  undoHistory: EMPTY_UNDO_HISTORY,
}

export type ProjectAction =
  | {
      readonly type: 'HYDRATE_PROJECTS'
      readonly projects: Record<string, Project>
      readonly loadStatus: ProjectStoreLoadResult['status']
    }
  | {
      readonly type: 'UPSERT_PROJECT'
      readonly project: Project
    }
  | {
      readonly type: 'MERGE_CLOUD_PROJECTS'
      readonly projects: Record<string, Project>
    }
  | {
      readonly type: 'RESET_SEED_DEMOS'
      readonly seedProjects: Record<string, Project>
    }
  | {
      readonly type: 'DELETE_PROJECT'
      readonly projectId: string
    }
  | {
      readonly type: 'ADD_TRACK'
      readonly projectId: string
      readonly track: Track
      readonly now: number
    }
  | {
      readonly type: 'DELETE_TRACK'
      readonly projectId: string
      readonly trackId: string
      readonly now: number
    }
  | {
      readonly type: 'RENAME_TRACK'
      readonly projectId: string
      readonly trackId: string
      readonly name: string
      readonly now: number
    }
  | {
      readonly type: 'TOGGLE_MUTE'
      readonly projectId: string
      readonly trackId: string
      readonly now: number
    }
  | {
      readonly type: 'TOGGLE_SOLO'
      readonly projectId: string
      readonly trackId: string
      readonly now: number
    }
  | {
      readonly type: 'TOGGLE_ARM'
      readonly projectId: string
      readonly trackId: string
      readonly now: number
    }
  | {
      readonly type: 'TOGGLE_MONITOR'
      readonly projectId: string
      readonly trackId: string
      readonly enabled?: boolean
      readonly now: number
    }
  | {
      readonly type: 'SET_TRACK_VOLUME'
      readonly projectId: string
      readonly trackId: string
      readonly volume: number
      readonly now: number
    }
  | {
      readonly type: 'SET_TRACK_PAN'
      readonly projectId: string
      readonly trackId: string
      readonly pan: number
      readonly now: number
    }
  | {
      readonly type: 'TOGGLE_TRACK_FX'
      readonly projectId: string
      readonly trackId: string
      readonly key: 'fxEnabled' | 'autoPitchEnabled'
      readonly now: number
    }
  | {
      readonly type: 'UPDATE_TRACK_FX'
      readonly projectId: string
      readonly trackId: string
      readonly patch: TrackFxPatch
      readonly now: number
    }
  | {
      readonly type: 'SET_BPM'
      readonly projectId: string
      readonly bpm: number
      readonly now: number
    }
  | {
      readonly type: 'SET_TIME_SIGNATURE'
      readonly projectId: string
      readonly timeSignature: TimeSignature
      readonly now: number
    }
  | {
      readonly type: 'SET_LOOP'
      readonly projectId: string
      readonly loop: LoopRange
      readonly now: number
    }
  | {
      readonly type: 'ADD_CLIP'
      readonly projectId: string
      readonly trackId: string
      readonly clip: Clip
      readonly newTrackIfMissing?: Track
      readonly now: number
    }
  | {
      readonly type: 'DELETE_CLIP'
      readonly projectId: string
      readonly trackId: string
      readonly clipId: string
      readonly now: number
    }
  | {
      readonly type: 'SPLIT_CLIP'
      readonly projectId: string
      readonly trackId: string
      readonly clipId: string
      readonly splitTick: Tick
      readonly idFactory?: () => string
      readonly now: number
    }
  | {
      readonly type: 'MOVE_CLIP'
      readonly projectId: string
      readonly trackId: string
      readonly clipId: string
      readonly nextStartTick: Tick
      readonly now: number
    }
  | {
      readonly type: 'TRIM_CLIP'
      readonly projectId: string
      readonly trackId: string
      readonly clipId: string
      readonly edge: ClipTrimEdge
      readonly nextEdgeTick: Tick
      readonly now: number
    }
  | {
      readonly type: 'NUDGE_AUDIO_CLIP_TIMING'
      readonly projectId: string
      readonly trackId: string
      readonly clipId: string
      readonly deltaMs: number
      readonly now: number
    }
  | {
      readonly type: 'PASTE_CLIP'
      readonly projectId: string
      readonly trackId: string
      readonly clip: Clip
      readonly now: number
    }
  | {
      readonly type: 'CREATE_PATTERN_CLIP'
      readonly projectId: string
      readonly trackId: string
      readonly clip: Clip
      readonly now: number
    }
  | {
      readonly type: 'TOGGLE_STEP'
      readonly projectId: string
      readonly trackId: string
      readonly clipId: string
      readonly rowId: string
      readonly stepIndex: number
      readonly now: number
    }
  | {
      readonly type: 'COMMIT_RECORDING'
      readonly projectId: string
      readonly entries: readonly {
        readonly trackId: string
        readonly clip: Clip
        readonly newTrackIfMissing?: Track
      }[]
      readonly now: number
    }
  | {
      readonly type: 'SET_AUTOMATION_ENABLED'
      readonly projectId: string
      readonly trackId: string
      readonly lane: AutomationLaneKind
      readonly enabled: boolean
      readonly now: number
    }
  | {
      readonly type: 'UPSERT_AUTOMATION_POINT'
      readonly projectId: string
      readonly trackId: string
      readonly lane: AutomationLaneKind
      readonly point: AutomationPoint
      readonly now: number
    }
  | {
      readonly type: 'DELETE_AUTOMATION_POINT'
      readonly projectId: string
      readonly trackId: string
      readonly lane: AutomationLaneKind
      readonly pointId: string
      readonly now: number
    }
  | {
      readonly type: 'CLEAR_AUTOMATION_LANE'
      readonly projectId: string
      readonly trackId: string
      readonly lane: AutomationLaneKind
      readonly now: number
    }
  | {
      readonly type: 'CREATE_MIDI_CLIP'
      readonly projectId: string
      readonly trackId: string
      readonly clip: Clip
      readonly now: number
    }
  | {
      readonly type: 'UPSERT_MIDI_NOTE'
      readonly projectId: string
      readonly trackId: string
      readonly clipId: string
      readonly note: MidiNote
      readonly now: number
    }
  | {
      readonly type: 'DELETE_MIDI_NOTE'
      readonly projectId: string
      readonly trackId: string
      readonly clipId: string
      readonly noteId: string
      readonly now: number
    }
  | {
      readonly type: 'APPLY_SONGSTARTER_TRACKS'
      readonly projectId: string
      readonly tracks: readonly Track[]
      readonly bpm?: number
      readonly now: number
    }
  | {
      readonly type: 'CREATE_PROJECT_FROM_SONGSTARTER'
      readonly project: Project
    }
  | {
      readonly type: 'SET_PROJECT_MASTERING'
      readonly projectId: string
      readonly mastering: ProjectMasteringSettings | undefined
      readonly now: number
    }
  | {
      readonly type: 'SET_PROJECT_FOLDER'
      readonly projectId: string
      readonly folderName: string | undefined
      readonly bandId?: string | undefined
      readonly now: number
    }
  | {
      readonly type: 'SET_PROJECT_SYNC_MODE'
      readonly projectId: string
      readonly syncMode: ProjectSyncMode
      readonly now: number
    }
  | {
      readonly type: 'RENAME_CLIP'
      readonly projectId: string
      readonly trackId: string
      readonly clipId: string
      readonly name: string
      readonly now: number
    }
  | {
      readonly type: 'UNDO_PROJECT'
      readonly projectId: string
      readonly now: number
    }
  | {
      readonly type: 'REDO_PROJECT'
      readonly projectId: string
      readonly now: number
    }
  | {
      readonly type: 'RENAME_PROJECT'
      readonly projectId: string
      readonly title: string
      readonly now: number
    }
  | {
      readonly type: 'SET_CLIP_FADES'
      readonly projectId: string
      readonly trackId: string
      readonly clipId: string
      readonly fadeInSec?: number
      readonly fadeOutSec?: number
      readonly now: number
    }
  | {
      readonly type: 'SET_TRACK_COLOR'
      readonly projectId: string
      readonly trackId: string
      readonly color: string
      readonly now: number
    }
  | {
      readonly type: 'REORDER_TRACK'
      readonly projectId: string
      readonly trackId: string
      readonly direction: 'up' | 'down'
      readonly now: number
    }
  | {
      readonly type: 'CLEAR_ALL_SOLO'
      readonly projectId: string
      readonly now: number
    }
  | {
      readonly type: 'CLEAR_ALL_MUTE'
      readonly projectId: string
      readonly now: number
    }
  | {
      readonly type: 'DUPLICATE_TRACK'
      readonly projectId: string
      readonly trackId: string
      readonly newTrackId?: string
      readonly idFactory?: () => string
      readonly now: number
    }

function updateProject(
  state: ProjectsState,
  projectId: string,
  now: number,
  updater: (project: Project) => Project,
): ProjectsState {
  const existing = state.projects[projectId]
  if (!existing) {
    return state
  }
  const updated = updater(existing)
  if (updated === existing) {
    return state
  }
  return {
    ...state,
    projects: {
      ...state.projects,
      [projectId]: {
        ...updated,
        updatedAt: now,
      },
    },
    undoHistory: pushUndoSnapshot(
      state.undoHistory ?? EMPTY_UNDO_HISTORY,
      projectId,
      existing,
    ),
  }
}

function updateTrack(
  state: ProjectsState,
  projectId: string,
  trackId: string,
  now: number,
  updater: (track: Track) => Track,
): ProjectsState {
  return updateProject(state, projectId, now, (project) => {
    let changed = false
    const tracks = project.tracks.map((track) => {
      if (track.id !== trackId) {
        return track
      }
      const nextTrack = updater(track)
      if (nextTrack !== track) {
        changed = true
      }
      return nextTrack
    })
    return changed ? { ...project, tracks } : project
  })
}

export function projectReducer(
  state: ProjectsState,
  action: ProjectAction,
): ProjectsState {
  switch (action.type) {
    case 'HYDRATE_PROJECTS':
      return {
        projects: action.projects,
        loadStatus: action.loadStatus,
        hydrated: true,
        undoHistory: EMPTY_UNDO_HISTORY,
      }

    case 'UPSERT_PROJECT':
      return {
        ...state,
        projects: {
          ...state.projects,
          [action.project.id]: action.project,
        },
      }

    case 'MERGE_CLOUD_PROJECTS':
      return {
        ...state,
        projects: action.projects,
      }

    case 'RESET_SEED_DEMOS': {
      const preserved: Record<string, Project> = {}
      let nextHistory = state.undoHistory ?? EMPTY_UNDO_HISTORY
      for (const [id, project] of Object.entries(state.projects)) {
        if (!project.isSeedDemo) {
          preserved[id] = project
        } else {
          nextHistory = clearProjectUndoHistory(nextHistory, id)
        }
      }
      return {
        ...state,
        projects: {
          ...preserved,
          ...action.seedProjects,
        },
        undoHistory: nextHistory,
      }
    }

    case 'DELETE_PROJECT': {
      if (!(action.projectId in state.projects)) {
        return state
      }
      const nextProjects = { ...state.projects }
      delete nextProjects[action.projectId]
      return {
        ...state,
        projects: nextProjects,
        undoHistory: clearProjectUndoHistory(
          state.undoHistory ?? EMPTY_UNDO_HISTORY,
          action.projectId,
        ),
      }
    }

    case 'ADD_TRACK':
      return updateProject(state, action.projectId, action.now, (project) => ({
        ...project,
        tracks: [...project.tracks, action.track],
      }))

    case 'DELETE_TRACK':
      return updateProject(state, action.projectId, action.now, (project) => {
        const nextTracks = project.tracks.filter((track) => track.id !== action.trackId)
        if (nextTracks.length === project.tracks.length) {
          return project
        }
        return {
          ...project,
          tracks: nextTracks,
        }
      })

    case 'RENAME_TRACK': {
      const trimmed = action.name.trim().slice(0, 48)
      if (trimmed.length === 0) {
        return state
      }
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => {
        if (track.name === trimmed) {
          return track
        }
        return {
          ...track,
          name: trimmed,
        }
      })
    }

    case 'TOGGLE_MUTE':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => ({
        ...track,
        muted: !track.muted,
      }))

    case 'TOGGLE_SOLO':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => ({
        ...track,
        solo: !track.solo,
      }))

    case 'TOGGLE_ARM':
      return updateProject(state, action.projectId, action.now, (project) => {
        const target = project.tracks.find((track) => track.id === action.trackId)
        if (!target || (target.kind !== 'audio' && target.kind !== 'midi')) {
          return project
        }
        const nextArmed = !target.armed
        let changed = false
        const tracks = project.tracks.map((track) => {
          const desired = track.id === action.trackId ? nextArmed : false
          if (track.armed === desired) {
            return track
          }
          changed = true
          return { ...track, armed: desired }
        })
        return changed ? { ...project, tracks } : project
      })

    case 'TOGGLE_MONITOR':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => {
        if (track.kind !== 'audio') {
          return track
        }
        const current = track.monitorEnabled === true
        const next = action.enabled !== undefined ? action.enabled : !current
        if (current === next) {
          return track
        }
        if (!next) {
          const { monitorEnabled: _prev, ...rest } = track
          void _prev
          return rest
        }
        return {
          ...track,
          monitorEnabled: true,
        }
      })

    case 'SET_TRACK_VOLUME': {
      const clamped = Number.isFinite(action.volume)
        ? Math.min(1, Math.max(0, action.volume))
        : 0.8
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => ({
        ...track,
        volume: clamped,
      }))
    }

    case 'SET_TRACK_PAN': {
      const clamped = Number.isFinite(action.pan)
        ? Math.min(1, Math.max(-1, action.pan))
        : 0
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => ({
        ...track,
        pan: clamped,
      }))
    }

    case 'TOGGLE_TRACK_FX':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => ({
        ...track,
        fx: {
          ...track.fx,
          [action.key]: !track.fx[action.key],
        },
      }))

    case 'UPDATE_TRACK_FX':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => ({
        ...track,
        fx: mergeTrackFxPatch(track.fx, action.patch),
      }))

    case 'SET_BPM': {
      const bpm = clampBpm(action.bpm)
      return updateProject(state, action.projectId, action.now, (project) => ({
        ...project,
        bpm,
      }))
    }

    case 'SET_TIME_SIGNATURE': {
      if (!isSupportedTimeSignature(action.timeSignature)) {
        return state
      }
      const nextTs: TimeSignature = {
        numerator: action.timeSignature.numerator,
        denominator: action.timeSignature.denominator,
      }
      const nextSteps = getStepsPerBar(nextTs)
      return updateProject(state, action.projectId, action.now, (project) => {
        if (
          project.timeSignature.numerator === nextTs.numerator &&
          project.timeSignature.denominator === nextTs.denominator
        ) {
          return project
        }
        const tracks = project.tracks.map((track) => {
          let trackChanged = false
          const clips = track.clips.map((clip) => {
            if (clip.kind !== 'pattern' || !clip.pattern) {
              return clip
            }
            if (
              clip.pattern.stepsPerBar === nextSteps &&
              clip.pattern.rows.every((row) => row.steps.length === nextSteps)
            ) {
              return clip
            }
            trackChanged = true
            return {
              ...clip,
              pattern: {
                stepsPerBar: nextSteps,
                rows: clip.pattern.rows.map((row) => ({
                  ...row,
                  steps: Array.from({ length: nextSteps }, (_, idx) => row.steps[idx] ?? false),
                })),
              },
            }
          })
          return trackChanged ? { ...track, clips } : track
        })
        return {
          ...project,
          timeSignature: nextTs,
          tracks,
        }
      })
    }

    case 'SET_LOOP': {
      const startTick = clampTick(action.loop.startTick)
      const endTick = clampTick(action.loop.endTick)
      return updateProject(state, action.projectId, action.now, (project) => ({
        ...project,
        loop: {
          enabled: action.loop.enabled,
          startTick,
          endTick,
        },
      }))
    }

    case 'ADD_CLIP':
      return updateProject(state, action.projectId, action.now, (project) => {
        const hasTarget = project.tracks.some((t) => t.id === action.trackId)
        if (hasTarget) {
          return {
            ...project,
            tracks: project.tracks.map((track) =>
              track.id === action.trackId
                ? { ...track, clips: [...track.clips, action.clip] }
                : track,
            ),
          }
        }
        if (action.newTrackIfMissing) {
          const trackWithClip: Track = {
            ...action.newTrackIfMissing,
            clips: [...action.newTrackIfMissing.clips, action.clip],
          }
          return {
            ...project,
            tracks: [...project.tracks, trackWithClip],
          }
        }
        return project
      })

    case 'DELETE_CLIP':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => {
        const nextClips = track.clips.filter((clip) => clip.id !== action.clipId)
        if (nextClips.length === track.clips.length) {
          return track
        }
        return {
          ...track,
          clips: nextClips,
        }
      })

    case 'SPLIT_CLIP':
      return updateProject(state, action.projectId, action.now, (project) => {
        let changed = false
        const idFactory = action.idFactory ?? createId
        const tracks = project.tracks.map((track) => {
          if (track.id !== action.trackId) {
            return track
          }
          const idx = track.clips.findIndex((clip) => clip.id === action.clipId)
          if (idx < 0) {
            return track
          }
          const result = splitClipAtTick(
            track.clips[idx],
            action.splitTick,
            project.bpm,
            idFactory,
          )
          if (!result) {
            return track
          }
          changed = true
          const nextClips = [...track.clips]
          nextClips.splice(idx, 1, result[0], result[1])
          return {
            ...track,
            clips: nextClips,
          }
        })
        return changed ? { ...project, tracks } : project
      })

    case 'MOVE_CLIP':
      return updateProject(state, action.projectId, action.now, (project) => {
        let changed = false
        const tracks = project.tracks.map((track) => {
          if (track.id !== action.trackId) {
            return track
          }
          let trackChanged = false
          const clips = track.clips.map((clip) => {
            if (clip.id !== action.clipId) {
              return clip
            }
            const moved = moveClipToTick(clip, action.nextStartTick, project.bpm)
            if (moved !== clip) {
              trackChanged = true
            }
            return moved
          })
          if (!trackChanged) {
            return track
          }
          changed = true
          return { ...track, clips }
        })
        return changed ? { ...project, tracks } : project
      })

    case 'TRIM_CLIP':
      return updateProject(state, action.projectId, action.now, (project) => {
        let changed = false
        const tracks = project.tracks.map((track) => {
          if (track.id !== action.trackId) {
            return track
          }
          let trackChanged = false
          const clips = track.clips.map((clip) => {
            if (clip.id !== action.clipId) {
              return clip
            }
            const trimmed = trimClipEdge(clip, action.edge, action.nextEdgeTick, project.bpm)
            if (trimmed !== clip) {
              trackChanged = true
            }
            return trimmed
          })
          if (!trackChanged) {
            return track
          }
          changed = true
          return { ...track, clips }
        })
        return changed ? { ...project, tracks } : project
      })

    case 'NUDGE_AUDIO_CLIP_TIMING':
      return updateProject(state, action.projectId, action.now, (project) => {
        let changed = false
        const tracks = project.tracks.map((track) => {
          if (track.id !== action.trackId) {
            return track
          }
          let trackChanged = false
          const clips = track.clips.map((clip) => {
            if (clip.id !== action.clipId || clip.kind !== 'audio') {
              return clip
            }
            const { clip: nudged, appliedDeltaMs } = nudgeAudioClipTimingMs(
              clip,
              action.deltaMs,
              project.bpm,
            )
            if (appliedDeltaMs !== 0 && nudged !== clip) {
              trackChanged = true
              return nudged
            }
            return clip
          })
          if (!trackChanged) {
            return track
          }
          changed = true
          return { ...track, clips }
        })
        return changed ? { ...project, tracks } : project
      })

    case 'PASTE_CLIP':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => ({
        ...track,
        clips: [...track.clips, action.clip],
      }))

    case 'CREATE_PATTERN_CLIP':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => ({
        ...track,
        clips: [...track.clips, { ...action.clip, kind: 'pattern', assetId: null }],
      }))

    case 'TOGGLE_STEP':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => {
        let clipChanged = false
        const clips = track.clips.map((clip) => {
          if (clip.id !== action.clipId || clip.kind !== 'pattern' || !clip.pattern) {
            return clip
          }
          let rowChanged = false
          const rows = clip.pattern.rows.map((row) => {
            if (row.id !== action.rowId) {
              return row
            }
            if (action.stepIndex < 0 || action.stepIndex >= row.steps.length) {
              return row
            }
            rowChanged = true
            const steps = row.steps.map((val, idx) =>
              idx === action.stepIndex ? !val : val,
            )
            return { ...row, steps }
          })
          if (!rowChanged) {
            return clip
          }
          clipChanged = true
          return {
            ...clip,
            assetId: null,
            pattern: {
              ...clip.pattern,
              rows,
            },
          }
        })
        return clipChanged ? { ...track, clips } : track
      })

    case 'COMMIT_RECORDING': {
      if (action.entries.length === 0) {
        return state
      }
      const clipsByTrack = new Map<string, Clip[]>()
      const newTracksById = new Map<string, Track>()
      for (const entry of action.entries) {
        const list = clipsByTrack.get(entry.trackId) ?? []
        list.push(entry.clip)
        clipsByTrack.set(entry.trackId, list)
        if (entry.newTrackIfMissing && !newTracksById.has(entry.trackId)) {
          newTracksById.set(entry.trackId, entry.newTrackIfMissing)
        }
      }
      return updateProject(state, action.projectId, action.now, (project) => {
        let changed = false
        const existingIds = new Set<string>()
        const tracks = project.tracks.map((track) => {
          existingIds.add(track.id)
          const added = clipsByTrack.get(track.id)
          if (!added || added.length === 0) {
            return track
          }
          changed = true
          return {
            ...track,
            clips: [...track.clips, ...added],
          }
        })
        const appendedTracks: Track[] = []
        for (const [trackId, newTrack] of newTracksById.entries()) {
          if (existingIds.has(trackId)) {
            continue
          }
          const added = clipsByTrack.get(trackId)
          if (!added || added.length === 0) {
            continue
          }
          changed = true
          appendedTracks.push({
            ...newTrack,
            clips: [...newTrack.clips, ...added],
          })
        }
        if (!changed) {
          return project
        }
        return {
          ...project,
          tracks: appendedTracks.length > 0 ? [...tracks, ...appendedTracks] : tracks,
        }
      })
    }

    case 'SET_AUTOMATION_ENABLED':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => {
        const existingLane = track.automation?.[action.lane]
        const nextLane = {
          enabled: action.enabled,
          points: existingLane?.points ?? [],
        }
        if (existingLane && existingLane.enabled === action.enabled) {
          return track
        }
        return {
          ...track,
          automation: {
            ...track.automation,
            [action.lane]: nextLane,
          },
        }
      })

    case 'UPSERT_AUTOMATION_POINT':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => {
        const existingLane = track.automation?.[action.lane]
        const nextLane = upsertAutomationPointInLane(existingLane, action.point, action.lane)
        if (nextLane === existingLane) {
          return track
        }
        return {
          ...track,
          automation: {
            ...track.automation,
            [action.lane]: nextLane,
          },
        }
      })

    case 'DELETE_AUTOMATION_POINT':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => {
        const existingLane = track.automation?.[action.lane]
        const nextLane = deleteAutomationPointInLane(existingLane, action.pointId)
        if (!nextLane || nextLane === existingLane) {
          return track
        }
        return {
          ...track,
          automation: {
            ...track.automation,
            [action.lane]: nextLane,
          },
        }
      })

    case 'CLEAR_AUTOMATION_LANE':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => {
        const existingLane = track.automation?.[action.lane]
        if (!existingLane || (existingLane.points.length === 0 && !existingLane.enabled)) {
          return track
        }
        return {
          ...track,
          automation: {
            ...track.automation,
            [action.lane]: {
              enabled: false,
              points: [],
            },
          },
        }
      })

    case 'CREATE_MIDI_CLIP':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => ({
        ...track,
        clips: [
          ...track.clips,
          {
            ...action.clip,
            kind: 'midi',
            assetId: null,
            notes: action.clip.notes ?? [],
          },
        ],
      }))

    case 'UPSERT_MIDI_NOTE':
      return updateProject(state, action.projectId, action.now, (project) => {
        const currentTotalNotes = countProjectMidiNotes(project)
        let changed = false
        const tracks = project.tracks.map((track) => {
          if (track.id !== action.trackId) {
            return track
          }
          let trackChanged = false
          const clips = track.clips.map((clip) => {
            if (clip.id !== action.clipId || clip.kind !== 'midi') {
              return clip
            }
            const nextClip = upsertMidiNoteInClip(clip, action.note, currentTotalNotes)
            if (nextClip !== clip) {
              trackChanged = true
            }
            return nextClip
          })
          if (!trackChanged) {
            return track
          }
          changed = true
          return { ...track, clips }
        })
        return changed ? { ...project, tracks } : project
      })

    case 'DELETE_MIDI_NOTE':
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => {
        let changed = false
        const clips = track.clips.map((clip) => {
          if (clip.id !== action.clipId || clip.kind !== 'midi') {
            return clip
          }
          const nextClip = deleteMidiNoteInClip(clip, action.noteId)
          if (nextClip !== clip) {
            changed = true
          }
          return nextClip
        })
        return changed ? { ...track, clips } : track
      })

    case 'APPLY_SONGSTARTER_TRACKS':
      return updateProject(state, action.projectId, action.now, (project) => ({
        ...project,
        ...(action.bpm !== undefined ? { bpm: clampBpm(action.bpm) } : {}),
        tracks: [...project.tracks, ...action.tracks],
      }))

    case 'CREATE_PROJECT_FROM_SONGSTARTER':
      return {
        ...state,
        projects: {
          ...state.projects,
          [action.project.id]: action.project,
        },
      }

    case 'SET_PROJECT_MASTERING':
      return updateProject(state, action.projectId, action.now, (project) => {
        const { mastering: _prev, ...rest } = project
        void _prev
        return action.mastering ? { ...rest, mastering: action.mastering } : rest
      })

    case 'SET_PROJECT_FOLDER': {
      const nextFolder = sanitizeFolderName(action.folderName)
      const explicitBandId = 'bandId' in action
      return updateProject(state, action.projectId, action.now, (project) => {
        const currentFolder = sanitizeFolderName(project.folderName)
        const currentBandId = sanitizeBandId(project.bandId)
        const nextBandId = !nextFolder
          ? undefined
          : explicitBandId
            ? sanitizeBandId(action.bandId)
            : currentFolder === nextFolder
              ? currentBandId
              : undefined
        if (currentFolder === nextFolder && currentBandId === nextBandId) {
          return project
        }
        const { folderName: _prevFolder, bandId: _prevBand, ...rest } = project
        void _prevFolder
        void _prevBand
        return {
          ...rest,
          ...(nextBandId ? { bandId: nextBandId } : {}),
          ...(nextFolder ? { folderName: nextFolder } : {}),
        }
      })
    }

    case 'SET_PROJECT_SYNC_MODE': {
      const nextMode: ProjectSyncMode = action.syncMode === 'local' ? 'local' : 'cloud'
      return updateProject(state, action.projectId, action.now, (project) => {
        const currentMode: ProjectSyncMode = project.syncMode === 'local' ? 'local' : 'cloud'
        if (currentMode === nextMode && project.syncMode === nextMode) {
          return project
        }
        return {
          ...project,
          syncMode: nextMode,
        }
      })
    }

    case 'RENAME_CLIP': {
      const trimmed = action.name.trim().slice(0, 64).trim()
      if (trimmed.length === 0) {
        return state
      }
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => {
        let changed = false
        const clips = track.clips.map((clip) => {
          if (clip.id !== action.clipId || clip.name === trimmed) {
            return clip
          }
          changed = true
          return { ...clip, name: trimmed }
        })
        return changed ? { ...track, clips } : track
      })
    }

    case 'UNDO_PROJECT': {
      const current = state.projects[action.projectId]
      if (!current) {
        return state
      }
      const { history, restored } = popUndo(
        state.undoHistory ?? EMPTY_UNDO_HISTORY,
        action.projectId,
        current,
      )
      if (!restored) {
        return state
      }
      return {
        ...state,
        projects: {
          ...state.projects,
          [action.projectId]: {
            ...restored,
            updatedAt: action.now,
          },
        },
        undoHistory: history,
      }
    }

    case 'REDO_PROJECT': {
      const current = state.projects[action.projectId]
      if (!current) {
        return state
      }
      const { history, restored } = popRedo(
        state.undoHistory ?? EMPTY_UNDO_HISTORY,
        action.projectId,
        current,
      )
      if (!restored) {
        return state
      }
      return {
        ...state,
        projects: {
          ...state.projects,
          [action.projectId]: {
            ...restored,
            updatedAt: action.now,
          },
        },
        undoHistory: history,
      }
    }

    case 'RENAME_PROJECT': {
      const nextTitle = sanitizeProjectTitle(action.title)
      if (!nextTitle) {
        return state
      }
      return updateProject(state, action.projectId, action.now, (project) => {
        if (project.title === nextTitle) {
          return project
        }
        return {
          ...project,
          title: nextTitle,
        }
      })
    }

    case 'SET_CLIP_FADES': {
      if (action.fadeInSec === undefined && action.fadeOutSec === undefined) {
        return state
      }
      return updateProject(state, action.projectId, action.now, (project) => {
        let changed = false
        const tracks = project.tracks.map((track) => {
          if (track.id !== action.trackId) {
            return track
          }
          let trackChanged = false
          const clips = track.clips.map((clip) => {
            if (clip.id !== action.clipId || clip.kind !== 'audio') {
              return clip
            }
            const clipDurationSec = ticksToSeconds(
              getEffectiveClipDurationTicks(clip, project.bpm),
              project.bpm,
            )
            const priority =
              action.fadeInSec !== undefined && action.fadeOutSec === undefined
                ? 'in'
                : action.fadeOutSec !== undefined && action.fadeInSec === undefined
                  ? 'out'
                  : 'both'
            const normalized = normalizeClipFades(
              action.fadeInSec ?? clip.fadeInSec ?? 0,
              action.fadeOutSec ?? clip.fadeOutSec ?? 0,
              clipDurationSec,
              priority,
            )
            const prevIn = clip.fadeInSec ?? 0
            const prevOut = clip.fadeOutSec ?? 0
            if (normalized.fadeInSec === prevIn && normalized.fadeOutSec === prevOut) {
              return clip
            }
            trackChanged = true
            const { fadeInSec: _oldIn, fadeOutSec: _oldOut, ...rest } = clip
            void _oldIn
            void _oldOut
            return {
              ...rest,
              ...(normalized.fadeInSec > 0 ? { fadeInSec: normalized.fadeInSec } : {}),
              ...(normalized.fadeOutSec > 0 ? { fadeOutSec: normalized.fadeOutSec } : {}),
            }
          })
          if (!trackChanged) {
            return track
          }
          changed = true
          return { ...track, clips }
        })
        return changed ? { ...project, tracks } : project
      })
    }

    case 'SET_TRACK_COLOR': {
      const normalized = normalizeTrackColor(action.color)
      if (!normalized) {
        return state
      }
      return updateTrack(state, action.projectId, action.trackId, action.now, (track) => {
        if (track.color.toLowerCase() === normalized) {
          return track
        }
        return {
          ...track,
          color: normalized,
        }
      })
    }

    case 'REORDER_TRACK': {
      return updateProject(state, action.projectId, action.now, (project) => {
        const idx = project.tracks.findIndex((track) => track.id === action.trackId)
        if (idx < 0) {
          return project
        }
        const targetIdx = action.direction === 'up' ? idx - 1 : idx + 1
        if (targetIdx < 0 || targetIdx >= project.tracks.length) {
          return project
        }
        const tracks = [...project.tracks]
        const [moved] = tracks.splice(idx, 1)
        tracks.splice(targetIdx, 0, moved)
        return {
          ...project,
          tracks,
        }
      })
    }

    case 'CLEAR_ALL_SOLO': {
      return updateProject(state, action.projectId, action.now, (project) => {
        if (!project.tracks.some((track) => track.solo)) {
          return project
        }
        return {
          ...project,
          tracks: project.tracks.map((track) => (track.solo ? { ...track, solo: false } : track)),
        }
      })
    }

    case 'CLEAR_ALL_MUTE': {
      return updateProject(state, action.projectId, action.now, (project) => {
        if (!project.tracks.some((track) => track.muted)) {
          return project
        }
        return {
          ...project,
          tracks: project.tracks.map((track) => (track.muted ? { ...track, muted: false } : track)),
        }
      })
    }

    case 'DUPLICATE_TRACK': {
      return updateProject(state, action.projectId, action.now, (project) => {
        const idx = project.tracks.findIndex((track) => track.id === action.trackId)
        if (idx < 0) {
          return project
        }
        const source = project.tracks[idx]
        const duplicated = cloneTrack(source, {
          ...(action.idFactory ? { idFactory: action.idFactory } : {}),
          ...(action.newTrackId ? { trackId: action.newTrackId } : {}),
          name: formatDuplicateTrackName(source.name),
          preserveMonitor: false,
        })
        const tracks = [...project.tracks]
        tracks.splice(idx + 1, 0, duplicated)
        return {
          ...project,
          tracks,
        }
      })
    }
  }
}
