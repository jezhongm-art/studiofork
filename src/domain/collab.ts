const PPQ = 480
const MIN_CLIP_TICKS = 120
// Mirrors MAX_PROJECT_TICKS in ../types/studio.ts; cannot import directly because tsconfig.worker.json has no DOM lib.
const MAX_PROJECT_TICKS = 512 * 4 * PPQ

export const MAX_COMMENT_BODY_CHARS = 400 as const
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000
export const COLLAB_POLL_INTERVAL_MS = 15_000 as const
const INVITE_TOKEN_PATTERN = /^[a-f0-9]{64}$/
const MAX_FEED_PREVIEW_TRACKS = 4

function clampBpmValue(bpm: number): number {
  if (!Number.isFinite(bpm)) return 120
  return Math.min(240, Math.max(40, Math.round(bpm)))
}

function clampTickValue(tick: number): number {
  if (!Number.isFinite(tick)) return 0
  return Math.min(MAX_PROJECT_TICKS, Math.max(0, Math.floor(tick)))
}

function secondsToTicksValue(seconds: number, bpm: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0
  return clampTickValue(Math.floor(((seconds * clampBpmValue(bpm)) / 60) * PPQ))
}

export type ProjectRole = 'owner' | 'editor'

export interface ProjectCollaborator {
  readonly userId: string
  readonly username: string
  readonly role: ProjectRole
  readonly joinedAt: number
}

export interface ProjectComment {
  readonly id: string
  readonly projectId: string
  readonly authorId: string
  readonly authorUsername: string
  readonly tick: number
  readonly body: string
  readonly createdAt: number
}

export interface ProjectInvitePreview {
  readonly token: string
  readonly projectId: string
  readonly projectTitle: string
  readonly inviterUsername: string
  readonly role: ProjectRole
  readonly expiresAt: number
  readonly valid: boolean
}

export interface ProjectCollabSnapshot {
  readonly projectId: string
  readonly version: number
  readonly updatedAt: number
  readonly myRole: ProjectRole
  readonly owner: { readonly userId: string; readonly username: string }
  readonly collaborators: readonly ProjectCollaborator[]
  readonly comments: readonly ProjectComment[]
}

export interface ProjectConflictState<TProject = unknown> {
  readonly projectId: string
  readonly expectedVersion: number
  readonly remoteVersion: number
  readonly remoteUpdatedAt: number
  readonly remoteProject: TProject
}

export interface PublicFeedClipSummary {
  readonly id: string
  readonly name: string
  readonly startTick: number
  readonly durationTicks: number
}

export interface PublicFeedTrackSummary {
  readonly id: string
  readonly name: string
  readonly color: string
  readonly clipCount: number
  readonly clips: readonly PublicFeedClipSummary[]
}

export interface PublicFeedItem {
  readonly id: string
  readonly title: string
  readonly bpm: number
  readonly updatedAt: number
  readonly ownerUsername: string
  readonly allowFork: boolean
  readonly likeCount: number
  readonly likedByMe: boolean
  readonly forkCount: number
  readonly trackCount: number
  readonly totalTicks: number
  readonly tracks: readonly PublicFeedTrackSummary[]
}

export type CommentValidationResult =
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly error: string }

export function detectVersionConflict(
  expectedVersion: number | undefined,
  currentVersion: number,
): boolean {
  if (expectedVersion === undefined) {
    return false
  }
  if (!Number.isInteger(expectedVersion) || expectedVersion < 1) {
    return true
  }
  return expectedVersion !== currentVersion
}

export function validateCommentBody(raw: unknown): CommentValidationResult {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'コメント本文は文字列で入力してください。' }
  }
  const trimmed = raw.trim()
  if (trimmed.length === 0) {
    return { ok: false, error: 'コメントを入力してください。' }
  }
  if (trimmed.length > MAX_COMMENT_BODY_CHARS) {
    return {
      ok: false,
      error: `コメントは ${MAX_COMMENT_BODY_CHARS} 文字以内で入力してください。`,
    }
  }
  return { ok: true, value: trimmed }
}

export function sanitizeCommentTick(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return 0
  }
  return Math.min(MAX_PROJECT_TICKS, Math.max(0, Math.floor(raw)))
}

export function isValidInviteToken(raw: unknown): raw is string {
  return typeof raw === 'string' && INVITE_TOKEN_PATTERN.test(raw)
}

export function buildInviteUrl(origin: string, token: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '')
  return `${cleanOrigin}/invite/${encodeURIComponent(token)}`
}

export function shouldPollCollabProject(meta: {
  readonly role?: ProjectRole
  readonly collaboratorCount?: number
} | undefined): boolean {
  if (!meta) {
    return false
  }
  return meta.role === 'editor' || (meta.collaboratorCount ?? 0) > 0
}

export function summarizeProjectForFeed(payload: unknown): {
  readonly totalTicks: number
  readonly trackCount: number
  readonly tracks: readonly PublicFeedTrackSummary[]
} {
  if (!payload || typeof payload !== 'object') {
    return { totalTicks: 7680, trackCount: 0, tracks: [] }
  }
  const record = payload as Record<string, unknown>
  const bpm = typeof record.bpm === 'number' ? clampBpmValue(record.bpm) : 120
  const loopObj = record.loop as Record<string, unknown> | undefined
  const loopEnd =
    loopObj && typeof loopObj.endTick === 'number' && Number.isFinite(loopObj.endTick)
      ? clampTickValue(loopObj.endTick)
      : 7680
  const rawTracks = Array.isArray(record.tracks) ? record.tracks : []

  let maxClipEnd = 0
  const tracks: PublicFeedTrackSummary[] = []

  for (let i = 0; i < rawTracks.length; i += 1) {
    const rawTrack = rawTracks[i]
    if (!rawTrack || typeof rawTrack !== 'object') continue
    const t = rawTrack as Record<string, unknown>
    const rawClips = Array.isArray(t.clips) ? t.clips : []

    const clips: PublicFeedClipSummary[] = []
    for (const rawClip of rawClips) {
      if (!rawClip || typeof rawClip !== 'object') continue
      const c = rawClip as Record<string, unknown>
      const startTick = typeof c.startTick === 'number' ? clampTickValue(c.startTick) : 0
      let durationTicks =
        typeof c.durationTicks === 'number' && Number.isFinite(c.durationTicks)
          ? Math.max(MIN_CLIP_TICKS, Math.floor(c.durationTicks))
          : 1920
      if (
        c.kind === 'audio' &&
        typeof c.durationSec === 'number' &&
        Number.isFinite(c.durationSec) &&
        c.durationSec > 0 &&
        c.sourceBpm === undefined
      ) {
        durationTicks = Math.max(MIN_CLIP_TICKS, secondsToTicksValue(c.durationSec, bpm))
      }
      maxClipEnd = Math.max(maxClipEnd, startTick + durationTicks)
      if (tracks.length < MAX_FEED_PREVIEW_TRACKS) {
        clips.push({
          id: typeof c.id === 'string' ? c.id : `clip-${clips.length}`,
          name: typeof c.name === 'string' ? c.name.slice(0, 60) : 'Clip',
          startTick,
          durationTicks,
        })
      }
    }

    if (tracks.length < MAX_FEED_PREVIEW_TRACKS) {
      tracks.push({
        id: typeof t.id === 'string' ? t.id : `track-${i}`,
        name: typeof t.name === 'string' ? t.name.slice(0, 48) : `Track ${i + 1}`,
        color: typeof t.color === 'string' && t.color.length > 0 ? t.color : '#38bdf8',
        clipCount: rawClips.length,
        clips,
      })
    }
  }

  return {
    totalTicks: Math.max(loopEnd, maxClipEnd, 1),
    trackCount: rawTracks.length,
    tracks,
  }
}
