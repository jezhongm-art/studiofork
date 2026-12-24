import type {
  AutomationLaneKind,
  AutomationPoint,
  Clip,
  LoopRange,
  MidiNote,
  Project,
  ProjectMasteringSettings,
  ProjectStoreLoadResult,
  Track,
} from '../types/studio.ts'
import {
  deleteAutomationPointInLane,
  upsertAutomationPointInLane,
} from './automation.ts'
import { mergeTrackFxPatch, type TrackFxPatch } from './fx.ts'
import {
  countProjectMidiNotes,
  deleteMidiNoteInClip,
  upsertMidiNoteInClip,
} from './midi.ts'
import { clampBpm, clampTick } from './timebase.ts'

export interface ProjectsState {
  readonly projects: Record<string, Project>
  readonly loadStatus: ProjectStoreLoadResult['status']
  readonly hydrated: boolean
}

export const initialProjectsState: ProjectsState = {
  projects: {},
  loadStatus: 'ok',
  hydrated: false,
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
      readonly entries: readonly { readonly trackId: string; readonly clip: Clip }[]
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
      for (const [id, project] of Object.entries(state.projects)) {
        if (!project.isSeedDemo) {
          preserved[id] = project
        }
      }
      return {
        ...state,
        projects: {
          ...preserved,
          ...action.seedProjects,
        },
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
      }
    }

    case 'ADD_TRACK':
      return updateProject(state, action.projectId, action.now, (project) => ({
        ...project,
        tracks: [...project.tracks, action.track],
      }))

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
      for (const entry of action.entries) {
        const list = clipsByTrack.get(entry.trackId) ?? []
        list.push(entry.clip)
        clipsByTrack.set(entry.trackId, list)
      }
      return updateProject(state, action.projectId, action.now, (project) => {
        let changed = false
        const tracks = project.tracks.map((track) => {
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
        return changed ? { ...project, tracks } : project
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
  }
}
