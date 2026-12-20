import type {
  Clip,
  LoopRange,
  Project,
  ProjectStoreLoadResult,
  Track,
} from '../types/studio.ts'
import { mergeTrackFxPatch, type TrackFxPatch } from './fx.ts'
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
      readonly type: 'RESET_SEED_DEMOS'
      readonly seedProjects: Record<string, Project>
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
        if (!target || target.kind !== 'audio') {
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
  }
}
