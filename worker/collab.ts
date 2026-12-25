import {
  INVITE_TTL_MS,
  isValidInviteToken,
  sanitizeCommentTick,
  summarizeProjectForFeed,
  validateCommentBody,
  type ProjectCollabSnapshot,
  type ProjectCollaborator,
  type ProjectComment,
  type ProjectInvitePreview,
  type ProjectRole,
  type PublicFeedItem,
} from '../src/domain/collab.ts'
import { generateSessionToken } from './auth.ts'
import type { Env } from './env.ts'

export interface CollabAuthedUser {
  readonly id: string
  readonly username: string
}

const PROJECT_ID_PATTERN = /^[a-zA-Z0-9_-]{2,80}$/
const PUBLIC_FEED_LIMIT = 24

function jsonResponse(
  body: unknown,
  status: number = 200,
  extraHeaders?: Record<string, string>,
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      headers.set(k, v)
    }
  }
  return new Response(JSON.stringify(body), { status, headers })
}

async function readJsonBody(
  request: Request,
  maxBytes: number = 16 * 1024,
): Promise<
  | { readonly ok: true; readonly data: unknown }
  | { readonly ok: false; readonly status: number; readonly error: string }
> {
  const raw = await request.text()
  const byteLength = new TextEncoder().encode(raw).byteLength
  if (byteLength > maxBytes) {
    return { ok: false, status: 413, error: 'リクエストサイズが上限を超えています。' }
  }
  try {
    return { ok: true, data: JSON.parse(raw) as unknown }
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON body' }
  }
}

export async function getProjectAccess(
  env: Env,
  projectId: string,
  userId: string,
): Promise<{
  readonly role: ProjectRole
  readonly ownerId: string
  readonly ownerUsername: string
  readonly version: number
  readonly updatedAt: number
} | null> {
  const row = await env.DB.prepare(
    `SELECT p.owner_id, u.username AS owner_username, p.version, p.updated_at,
            CASE
              WHEN p.owner_id = ? THEN 'owner'
              WHEN pc.user_id IS NOT NULL THEN pc.role
              WHEN bm.user_id IS NOT NULL THEN 'editor'
              ELSE NULL
            END AS my_role
     FROM projects p
     JOIN users u ON u.id = p.owner_id
     LEFT JOIN project_collaborators pc ON pc.project_id = p.id AND pc.user_id = ?
     LEFT JOIN band_members bm ON p.band_id IS NOT NULL AND bm.band_id = p.band_id AND bm.user_id = ?
     WHERE p.id = ? AND p.deleted_at IS NULL`,
  )
    .bind(userId, userId, userId, projectId)
    .first<{
      owner_id: string
      owner_username: string
      version: number
      updated_at: number
      my_role: string | null
    }>()

  if (!row || (row.my_role !== 'owner' && row.my_role !== 'editor')) {
    return null
  }
  return {
    role: row.my_role,
    ownerId: row.owner_id,
    ownerUsername: row.owner_username,
    version: row.version,
    updatedAt: row.updated_at,
  }
}

export async function handleCreateInvite(
  projectId: string,
  user: CollabAuthedUser,
  env: Env,
): Promise<Response> {
  if (!PROJECT_ID_PATTERN.test(projectId)) {
    return jsonResponse({ error: 'Invalid project id' }, 400)
  }

  const project = await env.DB.prepare(
    'SELECT id, owner_id FROM projects WHERE id = ? AND deleted_at IS NULL',
  )
    .bind(projectId)
    .first<{ id: string; owner_id: string }>()

  if (!project) {
    return jsonResponse({ error: 'プロジェクトが見つかりません。' }, 404)
  }
  if (project.owner_id !== user.id) {
    return jsonResponse({ error: '招待リンクを作成できるのはオーナーのみです。' }, 403)
  }

  const token = generateSessionToken()
  const now = Date.now()
  const expiresAt = now + INVITE_TTL_MS

  await env.DB.prepare(
    `INSERT INTO project_invites (token, project_id, created_by, role, expires_at, created_at)
     VALUES (?, ?, ?, 'editor', ?, ?)`,
  )
    .bind(token, projectId, user.id, expiresAt, now)
    .run()

  return jsonResponse(
    {
      token,
      projectId,
      role: 'editor' as const,
      expiresAt,
      createdAt: now,
    },
    201,
  )
}

export async function handleGetInvitePreview(token: string, env: Env): Promise<Response> {
  if (!isValidInviteToken(token)) {
    return jsonResponse({ error: '招待リンクの形式が正しくありません。' }, 404)
  }

  const row = await env.DB.prepare(
    `SELECT i.token, i.project_id, i.role, i.expires_at,
            p.title AS project_title, p.deleted_at,
            u.username AS inviter_username
     FROM project_invites i
     JOIN projects p ON p.id = i.project_id
     JOIN users u ON u.id = i.created_by
     WHERE i.token = ?`,
  )
    .bind(token)
    .first<{
      token: string
      project_id: string
      role: string
      expires_at: number
      project_title: string
      deleted_at: number | null
      inviter_username: string
    }>()

  if (!row) {
    return jsonResponse({ error: '招待リンクが見つかりません。' }, 404)
  }

  const now = Date.now()
  const valid = row.deleted_at === null && row.expires_at > now
  const invite: ProjectInvitePreview = {
    token: row.token,
    projectId: row.project_id,
    projectTitle: row.project_title,
    inviterUsername: row.inviter_username,
    role: row.role === 'owner' ? 'owner' : 'editor',
    expiresAt: row.expires_at,
    valid,
  }

  return jsonResponse({ invite })
}

export async function handleAcceptInvite(
  token: string,
  user: CollabAuthedUser,
  env: Env,
): Promise<Response> {
  if (!isValidInviteToken(token)) {
    return jsonResponse({ error: '招待リンクの形式が正しくありません。' }, 404)
  }

  const row = await env.DB.prepare(
    `SELECT i.token, i.project_id, i.created_by, i.role, i.expires_at,
            p.owner_id, p.deleted_at
     FROM project_invites i
     JOIN projects p ON p.id = i.project_id
     WHERE i.token = ?`,
  )
    .bind(token)
    .first<{
      token: string
      project_id: string
      created_by: string
      role: string
      expires_at: number
      owner_id: string
      deleted_at: number | null
    }>()

  if (!row) {
    return jsonResponse({ error: '招待リンクが見つかりません。' }, 404)
  }
  if (row.deleted_at !== null || row.expires_at <= Date.now()) {
    return jsonResponse({ error: 'この招待リンクは有効期限切れまたは無効です。' }, 410)
  }

  if (row.owner_id === user.id) {
    return jsonResponse({
      ok: true,
      projectId: row.project_id,
      role: 'owner' as const,
      alreadyMember: true,
    })
  }

  const now = Date.now()
  const role: ProjectRole = 'editor'
  await env.DB.prepare(
    `INSERT OR IGNORE INTO project_collaborators (project_id, user_id, role, invited_by, joined_at)
     VALUES (?, ?, ?, ?, ?)`,
  )
    .bind(row.project_id, user.id, role, row.created_by, now)
    .run()

  return jsonResponse({
    ok: true,
    projectId: row.project_id,
    role,
  })
}

export async function handleGetProjectCollab(
  projectId: string,
  user: CollabAuthedUser,
  env: Env,
): Promise<Response> {
  if (!PROJECT_ID_PATTERN.test(projectId)) {
    return jsonResponse({ error: 'Invalid project id' }, 400)
  }

  const access = await getProjectAccess(env, projectId, user.id)
  if (!access) {
    return jsonResponse({ error: 'このプロジェクトのコラボ情報にアクセスできません。' }, 403)
  }

  const [collabRes, commentsRes] = await Promise.all([
    env.DB.prepare(
      `SELECT pc.user_id, u.username, pc.role, pc.joined_at
       FROM project_collaborators pc
       JOIN users u ON u.id = pc.user_id
       WHERE pc.project_id = ?
       ORDER BY pc.joined_at ASC`,
    )
      .bind(projectId)
      .all<{ user_id: string; username: string; role: string; joined_at: number }>(),
    env.DB.prepare(
      `SELECT c.id, c.project_id, c.author_id, u.username AS author_username, c.tick, c.body, c.created_at
       FROM project_comments c
       JOIN users u ON u.id = c.author_id
       WHERE c.project_id = ?
       ORDER BY c.created_at ASC
       LIMIT 200`,
    )
      .bind(projectId)
      .all<{
        id: string
        project_id: string
        author_id: string
        author_username: string
        tick: number
        body: string
        created_at: number
      }>(),
  ])

  const collaborators: ProjectCollaborator[] = (collabRes.results ?? []).map((r) => ({
    userId: r.user_id,
    username: r.username,
    role: r.role === 'owner' ? 'owner' : 'editor',
    joinedAt: r.joined_at,
  }))

  const comments: ProjectComment[] = (commentsRes.results ?? []).map((r) => ({
    id: r.id,
    projectId: r.project_id,
    authorId: r.author_id,
    authorUsername: r.author_username,
    tick: r.tick,
    body: r.body,
    createdAt: r.created_at,
  }))

  const snapshot: ProjectCollabSnapshot = {
    projectId,
    version: access.version,
    updatedAt: access.updatedAt,
    myRole: access.role,
    owner: {
      userId: access.ownerId,
      username: access.ownerUsername,
    },
    collaborators,
    comments,
  }

  return jsonResponse(snapshot)
}

export async function handleRemoveCollaborator(
  projectId: string,
  targetUserId: string,
  user: CollabAuthedUser,
  env: Env,
): Promise<Response> {
  if (!PROJECT_ID_PATTERN.test(projectId)) {
    return jsonResponse({ error: 'Invalid project id' }, 400)
  }

  const access = await getProjectAccess(env, projectId, user.id)
  if (!access) {
    return jsonResponse({ error: 'このプロジェクトにアクセスできません。' }, 403)
  }

  if (targetUserId === access.ownerId) {
    return jsonResponse({ error: 'オーナーはコラボレーターから解除できません。' }, 400)
  }

  const isOwner = access.role === 'owner'
  const isSelf = targetUserId === user.id
  if (!isOwner && !isSelf) {
    return jsonResponse({ error: '他のメンバーを解除できるのはオーナーのみです。' }, 403)
  }

  const result = await env.DB.prepare(
    'DELETE FROM project_collaborators WHERE project_id = ? AND user_id = ?',
  )
    .bind(projectId, targetUserId)
    .run()

  if (!result.meta || result.meta.changes === 0) {
    return jsonResponse({ error: '対象のコラボレーターが見つかりません。' }, 404)
  }

  return jsonResponse({ ok: true, projectId, userId: targetUserId })
}

export async function handleCreateComment(
  projectId: string,
  user: CollabAuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  if (!PROJECT_ID_PATTERN.test(projectId)) {
    return jsonResponse({ error: 'Invalid project id' }, 400)
  }

  const access = await getProjectAccess(env, projectId, user.id)
  if (!access) {
    return jsonResponse({ error: 'コメントを投稿する権限がありません。' }, 403)
  }

  const body = await readJsonBody(request, 8 * 1024)
  if (!body.ok) {
    return jsonResponse({ error: body.error }, body.status)
  }
  const record = body.data as Record<string, unknown> | null
  const validatedBody = validateCommentBody(record?.body)
  if (!validatedBody.ok) {
    return jsonResponse({ error: validatedBody.error }, 400)
  }
  const tick = sanitizeCommentTick(record?.tick)
  const id = crypto.randomUUID()
  const now = Date.now()

  await env.DB.prepare(
    `INSERT INTO project_comments (id, project_id, author_id, tick, body, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  )
    .bind(id, projectId, user.id, tick, validatedBody.value, now)
    .run()

  const comment: ProjectComment = {
    id,
    projectId,
    authorId: user.id,
    authorUsername: user.username,
    tick,
    body: validatedBody.value,
    createdAt: now,
  }

  return jsonResponse({ comment }, 201)
}

export async function handleDeleteComment(
  projectId: string,
  commentId: string,
  user: CollabAuthedUser,
  env: Env,
): Promise<Response> {
  if (!PROJECT_ID_PATTERN.test(projectId)) {
    return jsonResponse({ error: 'Invalid project id' }, 400)
  }

  const access = await getProjectAccess(env, projectId, user.id)
  if (!access) {
    return jsonResponse({ error: 'このプロジェクトにアクセスできません。' }, 403)
  }

  const existing = await env.DB.prepare(
    'SELECT id, author_id FROM project_comments WHERE id = ? AND project_id = ?',
  )
    .bind(commentId, projectId)
    .first<{ id: string; author_id: string }>()

  if (!existing) {
    return jsonResponse({ error: 'コメントが見つかりません。' }, 404)
  }

  if (existing.author_id !== user.id && access.role !== 'owner') {
    return jsonResponse({ error: 'このコメントを削除する権限がありません。' }, 403)
  }

  await env.DB.prepare('DELETE FROM project_comments WHERE id = ? AND project_id = ?')
    .bind(commentId, projectId)
    .run()

  return jsonResponse({ ok: true, id: commentId })
}

export async function handleGetPublicFeed(
  viewer: CollabAuthedUser | null,
  env: Env,
): Promise<Response> {
  const viewerId = viewer?.id ?? ''
  const { results } = await env.DB.prepare(
    `SELECT p.id, p.title, p.bpm, p.updated_at, p.allow_fork, p.payload_json,
            u.username AS owner_username,
            (SELECT COUNT(*) FROM project_likes pl WHERE pl.project_id = p.id) AS like_count,
            CASE
              WHEN ? != '' AND EXISTS (
                SELECT 1 FROM project_likes pl2 WHERE pl2.project_id = p.id AND pl2.user_id = ?
              ) THEN 1
              ELSE 0
            END AS liked_by_me,
            (SELECT COUNT(*) FROM projects fp WHERE fp.forked_from_id = p.id AND fp.deleted_at IS NULL) AS fork_count
     FROM projects p
     JOIN users u ON u.id = p.owner_id
     WHERE p.is_public = 1 AND p.deleted_at IS NULL
     ORDER BY p.updated_at DESC
     LIMIT ?`,
  )
    .bind(viewerId, viewerId, PUBLIC_FEED_LIMIT)
    .all<{
      id: string
      title: string
      bpm: number
      updated_at: number
      allow_fork: number
      payload_json: string
      owner_username: string
      like_count: number
      liked_by_me: number
      fork_count: number
    }>()

  const items: PublicFeedItem[] = (results ?? []).map((row) => {
    let parsedPayload: unknown = null
    try {
      parsedPayload = JSON.parse(row.payload_json) as unknown
    } catch {
      parsedPayload = null
    }
    const summary = summarizeProjectForFeed(parsedPayload)
    return {
      id: row.id,
      title: row.title,
      bpm: row.bpm,
      updatedAt: row.updated_at,
      ownerUsername: row.owner_username,
      allowFork: row.allow_fork === 1,
      likeCount: Number(row.like_count ?? 0),
      likedByMe: row.liked_by_me === 1,
      forkCount: Number(row.fork_count ?? 0),
      trackCount: summary.trackCount,
      totalTicks: summary.totalTicks,
      tracks: summary.tracks,
    }
  })

  return jsonResponse({ items })
}

export async function handleTogglePublicLike(
  projectId: string,
  user: CollabAuthedUser,
  env: Env,
): Promise<Response> {
  if (!PROJECT_ID_PATTERN.test(projectId)) {
    return jsonResponse({ error: 'Invalid project id' }, 400)
  }

  const target = await env.DB.prepare(
    'SELECT id FROM projects WHERE id = ? AND is_public = 1 AND deleted_at IS NULL',
  )
    .bind(projectId)
    .first<{ id: string }>()

  if (!target) {
    return jsonResponse({ error: '公開プロジェクトが見つかりません。' }, 404)
  }

  const existing = await env.DB.prepare(
    'SELECT 1 AS found FROM project_likes WHERE project_id = ? AND user_id = ?',
  )
    .bind(projectId, user.id)
    .first<{ found: number }>()

  let likedByMe: boolean
  if (existing) {
    await env.DB.prepare('DELETE FROM project_likes WHERE project_id = ? AND user_id = ?')
      .bind(projectId, user.id)
      .run()
    likedByMe = false
  } else {
    await env.DB.prepare(
      'INSERT OR IGNORE INTO project_likes (project_id, user_id, created_at) VALUES (?, ?, ?)',
    )
      .bind(projectId, user.id, Date.now())
      .run()
    likedByMe = true
  }

  const countRow = await env.DB.prepare(
    'SELECT COUNT(*) AS cnt FROM project_likes WHERE project_id = ?',
  )
    .bind(projectId)
    .first<{ cnt: number }>()

  return jsonResponse({
    ok: true,
    projectId,
    likeCount: Number(countRow?.cnt ?? 0),
    likedByMe,
  })
}

export async function handleCloudForkPublicProject(
  sourceProjectId: string,
  user: CollabAuthedUser,
  env: Env,
): Promise<Response> {
  if (!PROJECT_ID_PATTERN.test(sourceProjectId)) {
    return jsonResponse({ error: 'Invalid project id' }, 400)
  }

  const source = await env.DB.prepare(
    `SELECT id, title, bpm, allow_fork, payload_json
     FROM projects
     WHERE id = ? AND is_public = 1 AND deleted_at IS NULL`,
  )
    .bind(sourceProjectId)
    .first<{
      id: string
      title: string
      bpm: number
      allow_fork: number
      payload_json: string
    }>()

  if (!source) {
    return jsonResponse({ error: '公開プロジェクトが見つかりません。' }, 404)
  }
  if (source.allow_fork !== 1) {
    return jsonResponse({ error: 'このプロジェクトは Fork が許可されていません。' }, 403)
  }

  let parsed: Record<string, unknown> | null = null
  try {
    const candidate = JSON.parse(source.payload_json) as unknown
    if (candidate && typeof candidate === 'object') {
      parsed = candidate as Record<string, unknown>
    }
  } catch {
    parsed = null
  }
  if (!parsed) {
    return jsonResponse({ error: '元プロジェクトのデータが破損しています。' }, 500)
  }

  const now = Date.now()
  const newProjectId = crypto.randomUUID()
  const baseTitle = source.title.replace(/\s*\(Fork\)$/, '')
  const newTitle = `${baseTitle} (Fork)`.slice(0, 200)

  const rawTracks = Array.isArray(parsed.tracks) ? parsed.tracks : []
  const clonedTracks = rawTracks.map((rawTrack) => {
    if (!rawTrack || typeof rawTrack !== 'object') return rawTrack
    const track = rawTrack as Record<string, unknown>
    const rawClips = Array.isArray(track.clips) ? track.clips : []
    const clonedClips = rawClips.map((rawClip) => {
      if (!rawClip || typeof rawClip !== 'object') return rawClip
      const clip = rawClip as Record<string, unknown>
      return {
        ...clip,
        id: crypto.randomUUID(),
      }
    })
    return {
      ...track,
      id: crypto.randomUUID(),
      clips: clonedClips,
    }
  })

  const {
    folderName: _droppedFolderName,
    bandId: _droppedBandId,
    ...parsedWithoutBand
  } = parsed
  void _droppedFolderName
  void _droppedBandId

  const forkedPayload = {
    ...parsedWithoutBand,
    id: newProjectId,
    title: newTitle,
    bpm: source.bpm,
    tracks: clonedTracks,
    isSeedDemo: false,
    forkedFromId: source.id,
    forkedFromTitle: source.title,
    forkedAt: now,
    createdAt: now,
    updatedAt: now,
  }

  const payloadJson = JSON.stringify(forkedPayload)
  await env.DB.prepare(
    `INSERT INTO projects
     (id, owner_id, title, bpm, updated_at, deleted_at, is_public, allow_fork, version, payload_json, forked_from_id)
     VALUES (?, ?, ?, ?, ?, NULL, 0, 1, 1, ?, ?)`,
  )
    .bind(newProjectId, user.id, newTitle, source.bpm, now, payloadJson, source.id)
    .run()

  return jsonResponse(
    {
      ok: true,
      id: newProjectId,
      version: 1,
      updatedAt: now,
      isPublic: false,
      allowFork: true,
      project: forkedPayload,
    },
    201,
  )
}
