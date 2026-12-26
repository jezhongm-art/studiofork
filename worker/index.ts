import {
  generateSongstarterBlueprint,
  sanitizeSongstarterBlueprint,
  type SongstarterRequest,
} from '../src/domain/aiSongstarterCore.ts'
import { sanitizeBandId } from '../src/domain/band.ts'
import { detectVersionConflict } from '../src/domain/collab.ts'
import { normalizeAllowedAudioMimeType } from '../src/domain/security.ts'
import { extractReferencedRecAssetIdsFromPayloadJson } from '../src/domain/storageQuota.ts'
import {
  buildClearSessionCookie,
  buildSessionCookie,
  generateSessionToken,
  hashPassword,
  parseSessionCookie,
  SESSION_TTL_MS,
  sha256Hex,
  validatePassword,
  validateUsername,
  verifyCsrf,
  verifyPassword,
} from './auth.ts'
import {
  handleAcceptBandInvite,
  handleCreateBand,
  handleCreateBandInvite,
  handleDeleteBand,
  handleGetBandInvitePreview,
  handleListBands,
  handleRemoveBandMember,
  handleUpdateBand,
} from './bands.ts'
import {
  handleAcceptInvite,
  handleCloudForkPublicProject,
  handleCreateComment,
  handleCreateInvite,
  handleDeleteComment,
  handleGetInvitePreview,
  handleGetProjectCollab,
  handleGetPublicFeed,
  handleRemoveCollaborator,
  handleTogglePublicLike,
} from './collab.ts'
import type { Env } from './env.ts'
import { jsonResponse, PROJECT_ID_PATTERN, readJsonBody } from './http.ts'
import {
  consumeRateLimit,
  getClientIp,
  RATE_LIMIT_POLICIES,
  rateLimitExceededResponse,
} from './rateLimit.ts'
import {
  completeAssetUpload,
  createAssetReadStream,
  deleteProjectAudioAssets,
  ensureProjectAudioAssetsBackfilled,
  getCloudStorageUsage,
  getStorageBackend,
  putAssetChunk,
  runCloudStorageGc,
  syncProjectAudioAssets,
  type AudioAssetRow,
} from './storage/audioObjectStorage.ts'

const MAX_PROJECT_JSON_BYTES = 512 * 1024 // 512 KiB
const MAX_AI_PROMPT_CHARS = 300
const AI_SONGSTARTER_TIMEOUT_MS = 9000
const WORKERS_AI_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'
const ASSET_ID_PATTERN = /^asset:rec:[a-zA-Z0-9_-]{4,80}$/

interface AuthedUser {
  readonly id: string
  readonly username: string
}

interface ProjectRow {
  readonly id: string
  readonly owner_id: string
  readonly band_id?: string | null
  readonly title: string
  readonly bpm: number
  readonly updated_at: number
  readonly deleted_at: number | null
  readonly is_public: number
  readonly allow_fork: number
  readonly version: number
  readonly payload_json: string
}

async function getAuthenticatedUser(request: Request, env: Env): Promise<AuthedUser | null> {
  const token = parseSessionCookie(request.headers.get('Cookie'))
  if (!token) {
    return null
  }
  const tokenHash = await sha256Hex(token)
  const now = Date.now()
  const row = await env.DB.prepare(
    `SELECT u.id, u.username
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
  )
    .bind(tokenHash, now)
    .first<{ id: string; username: string }>()

  return row ? { id: row.id, username: row.username } : null
}

async function createSessionForUser(
  env: Env,
  userId: string,
  requestUrl: string,
): Promise<string> {
  const token = generateSessionToken()
  const tokenHash = await sha256Hex(token)
  const now = Date.now()
  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
  )
    .bind(tokenHash, userId, now + SESSION_TTL_MS, now)
    .run()
  return buildSessionCookie(token, requestUrl)
}

async function canAccessAsset(
  env: Env,
  assetId: string,
  assetOwnerId: string,
  viewerUserId: string | null,
): Promise<boolean> {
  if (viewerUserId && viewerUserId === assetOwnerId) {
    return true
  }
  await ensureProjectAudioAssetsBackfilled(env)
  if (viewerUserId) {
    const row = await env.DB.prepare(
      `SELECT 1 AS found
       FROM project_audio_assets paa
       JOIN projects p ON p.id = paa.project_id
       LEFT JOIN project_collaborators pc ON pc.project_id = p.id AND pc.user_id = ?
       LEFT JOIN band_members bm_viewer ON p.band_id IS NOT NULL AND bm_viewer.band_id = p.band_id AND bm_viewer.user_id = ?
       WHERE paa.asset_id = ?
         AND p.deleted_at IS NULL
         AND (p.is_public = 1 OR p.owner_id = ? OR pc.user_id IS NOT NULL OR bm_viewer.user_id IS NOT NULL)
         AND (
           p.owner_id = ?
           OR EXISTS (SELECT 1 FROM project_collaborators pc_owner WHERE pc_owner.project_id = p.id AND pc_owner.user_id = ?)
           OR (p.band_id IS NOT NULL AND EXISTS (SELECT 1 FROM band_members bm_owner WHERE bm_owner.band_id = p.band_id AND bm_owner.user_id = ?))
         )
       LIMIT 1`,
    )
      .bind(
        viewerUserId,
        viewerUserId,
        assetId,
        viewerUserId,
        assetOwnerId,
        assetOwnerId,
        assetOwnerId,
      )
      .first<{ found: number }>()
    return row !== null
  }
  const row = await env.DB.prepare(
    `SELECT 1 AS found
     FROM project_audio_assets paa
     JOIN projects p ON p.id = paa.project_id
     WHERE paa.asset_id = ?
       AND p.is_public = 1
       AND p.deleted_at IS NULL
       AND (
         p.owner_id = ?
         OR EXISTS (SELECT 1 FROM project_collaborators pc_owner WHERE pc_owner.project_id = p.id AND pc_owner.user_id = ?)
         OR (p.band_id IS NOT NULL AND EXISTS (SELECT 1 FROM band_members bm_owner WHERE bm_owner.band_id = p.band_id AND bm_owner.user_id = ?))
       )
     LIMIT 1`,
  )
    .bind(assetId, assetOwnerId, assetOwnerId, assetOwnerId)
    .first<{ found: number }>()
  return row !== null
}

function parseProjectPayload(payloadJson: string): unknown {
  try {
    return JSON.parse(payloadJson) as unknown
  } catch {
    return null
  }
}

function parsePeaksJson(peaksJson: string): number[] {
  try {
    const parsed = JSON.parse(peaksJson) as unknown
    return Array.isArray(parsed) ? parsed.filter((v): v is number => typeof v === 'number') : []
  } catch {
    return []
  }
}

async function handleRegister(request: Request, env: Env): Promise<Response> {
  const body = await readJsonBody(request, 8 * 1024)
  if (!body.ok) {
    return jsonResponse({ error: body.error }, body.status)
  }
  const record = body.data as Record<string, unknown> | null
  const usernameRes = validateUsername(record?.username)
  if (!usernameRes.ok) {
    return jsonResponse({ error: usernameRes.error }, 400)
  }
  const passwordRes = validatePassword(record?.password)
  if (!passwordRes.ok) {
    return jsonResponse({ error: passwordRes.error }, 400)
  }

  const existing = await env.DB.prepare('SELECT id FROM users WHERE username = ?')
    .bind(usernameRes.value)
    .first<{ id: string }>()
  if (existing) {
    return jsonResponse({ error: 'このユーザー名はすでに使用されています。' }, 409)
  }

  const userId = crypto.randomUUID()
  const { hashHex, saltHex } = await hashPassword(passwordRes.value)
  const now = Date.now()

  try {
    await env.DB.prepare(
      'INSERT INTO users (id, username, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(userId, usernameRes.value, hashHex, saltHex, now)
      .run()
  } catch {
    return jsonResponse({ error: 'このユーザー名はすでに使用されています。' }, 409)
  }

  const cookie = await createSessionForUser(env, userId, request.url)
  return jsonResponse(
    { user: { id: userId, username: usernameRes.value } },
    201,
    { 'Set-Cookie': cookie },
  )
}

async function handleLogin(request: Request, env: Env): Promise<Response> {
  const body = await readJsonBody(request, 8 * 1024)
  if (!body.ok) {
    return jsonResponse({ error: body.error }, body.status)
  }
  const record = body.data as Record<string, unknown> | null
  const usernameRes = validateUsername(record?.username)
  const passwordRes = validatePassword(record?.password)
  if (!usernameRes.ok || !passwordRes.ok) {
    return jsonResponse({ error: 'ユーザー名またはパスワードが正しくありません。' }, 401)
  }

  const userRow = await env.DB.prepare(
    'SELECT id, username, password_hash, password_salt FROM users WHERE username = ?',
  )
    .bind(usernameRes.value)
    .first<{
      id: string
      username: string
      password_hash: string
      password_salt: string
    }>()

  if (!userRow) {
    return jsonResponse({ error: 'ユーザー名またはパスワードが正しくありません。' }, 401)
  }

  const valid = await verifyPassword(
    passwordRes.value,
    userRow.password_hash,
    userRow.password_salt,
  )
  if (!valid) {
    return jsonResponse({ error: 'ユーザー名またはパスワードが正しくありません。' }, 401)
  }

  // Opportunistic expired session cleanup
  await env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(Date.now()).run()

  const cookie = await createSessionForUser(env, userRow.id, request.url)
  return jsonResponse(
    { user: { id: userRow.id, username: userRow.username } },
    200,
    { 'Set-Cookie': cookie },
  )
}

async function handleLogout(request: Request, env: Env): Promise<Response> {
  const token = parseSessionCookie(request.headers.get('Cookie'))
  if (token) {
    const tokenHash = await sha256Hex(token)
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run()
  }
  return jsonResponse(
    { ok: true },
    200,
    { 'Set-Cookie': buildClearSessionCookie(request.url) },
  )
}

async function handleListProjects(user: AuthedUser, env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT p.id, p.owner_id, p.band_id, b.name AS band_name, p.title, p.bpm, p.updated_at,
            p.is_public, p.allow_fork, p.version, p.payload_json,
            u.username AS owner_username,
            CASE WHEN p.owner_id = ? THEN 'owner' ELSE 'editor' END AS my_role,
            CASE
              WHEN p.owner_id = ? THEN 'owner'
              WHEN pc.user_id IS NOT NULL THEN 'collaborator'
              ELSE 'band'
            END AS access_source,
            (SELECT COUNT(*) FROM project_collaborators pc2 WHERE pc2.project_id = p.id) AS collaborator_count
     FROM projects p
     JOIN users u ON u.id = p.owner_id
     LEFT JOIN bands b ON b.id = p.band_id
     LEFT JOIN project_collaborators pc ON pc.project_id = p.id AND pc.user_id = ?
     LEFT JOIN band_members bm ON p.band_id IS NOT NULL AND bm.band_id = p.band_id AND bm.user_id = ?
     WHERE p.deleted_at IS NULL AND (p.owner_id = ? OR pc.user_id IS NOT NULL OR bm.user_id IS NOT NULL)
     ORDER BY p.updated_at DESC`,
  )
    .bind(user.id, user.id, user.id, user.id, user.id)
    .all<
      ProjectRow & {
        band_name: string | null
        owner_username: string
        my_role: string
        access_source: string
        collaborator_count: number
      }
    >()

  const projects = (results ?? []).map((row) => {
    const parsed = parseProjectPayload(row.payload_json)
    let normalizedPayload = parsed
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const record = { ...(parsed as Record<string, unknown>) }
      if (row.band_id) {
        record.bandId = row.band_id
        if (row.band_name) {
          record.folderName = row.band_name
        }
      } else if ('bandId' in record) {
        delete record.bandId
      }
      normalizedPayload = record
    }

    return {
      id: row.id,
      title: row.title,
      bpm: row.bpm,
      updatedAt: row.updated_at,
      isPublic: row.is_public === 1,
      allowFork: row.allow_fork === 1,
      version: row.version,
      ...(row.band_id ? { bandId: row.band_id } : {}),
      ownerUsername: row.owner_username,
      role: row.my_role === 'owner' ? ('owner' as const) : ('editor' as const),
      accessSource:
        row.access_source === 'owner'
          ? ('owner' as const)
          : row.access_source === 'collaborator'
            ? ('collaborator' as const)
            : ('band' as const),
      collaboratorCount: Number(row.collaborator_count ?? 0),
      payload: normalizedPayload,
    }
  })

  return jsonResponse({ projects })
}

async function handlePutProject(
  projectId: string,
  user: AuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  if (!PROJECT_ID_PATTERN.test(projectId)) {
    return jsonResponse({ error: 'Invalid project id' }, 400)
  }
  const body = await readJsonBody(request, MAX_PROJECT_JSON_BYTES)
  if (!body.ok) {
    return jsonResponse({ error: body.error }, body.status)
  }
  const record = body.data as Record<string, unknown> | null
  const project = record?.project as Record<string, unknown> | null
  if (
    !project ||
    typeof project !== 'object' ||
    project.id !== projectId ||
    typeof project.title !== 'string' ||
    typeof project.bpm !== 'number' ||
    !Number.isFinite(project.bpm) ||
    typeof project.updatedAt !== 'number' ||
    !Number.isFinite(project.updatedAt)
  ) {
    return jsonResponse({ error: 'Invalid project payload' }, 400)
  }

  const existing = await env.DB.prepare(
    `SELECT p.owner_id, p.band_id, p.updated_at, p.deleted_at, p.is_public, p.allow_fork, p.version, p.payload_json,
            pc.role AS collab_role,
            bm.user_id AS band_member_user_id
     FROM projects p
     LEFT JOIN project_collaborators pc ON pc.project_id = p.id AND pc.user_id = ?
     LEFT JOIN band_members bm ON p.band_id IS NOT NULL AND bm.band_id = p.band_id AND bm.user_id = ?
     WHERE p.id = ?`,
  )
    .bind(user.id, user.id, projectId)
    .first<{
      owner_id: string
      band_id: string | null
      updated_at: number
      deleted_at: number | null
      is_public: number
      allow_fork: number
      version: number
      payload_json: string
      collab_role: string | null
      band_member_user_id: string | null
    }>()

  const isOwner = !existing || existing.owner_id === user.id
  const isEditor =
    existing !== null &&
    existing.deleted_at === null &&
    (existing.collab_role === 'editor' || existing.band_member_user_id !== null)

  if (existing && !isOwner && !isEditor) {
    return jsonResponse({ error: 'このプロジェクトを更新する権限がありません。' }, 403)
  }

  const rawBandId = project.bandId
  let nextBandId: string | null = null
  if (rawBandId !== undefined && rawBandId !== null && rawBandId !== '') {
    const cleanBandId = sanitizeBandId(rawBandId)
    if (!cleanBandId) {
      return jsonResponse({ error: 'Invalid bandId' }, 400)
    }
    const memberRow = await env.DB.prepare(
      'SELECT 1 AS found FROM band_members WHERE band_id = ? AND user_id = ?',
    )
      .bind(cleanBandId, user.id)
      .first<{ found: number }>()
    if (!memberRow) {
      return jsonResponse({ error: '所属していないバンドにはプロジェクトを設定できません。' }, 403)
    }
    if (existing && !isOwner && cleanBandId !== existing.band_id) {
      return jsonResponse({ error: 'バンド所属を変更できるのはプロジェクトのオーナーのみです。' }, 403)
    }
    nextBandId = cleanBandId
  } else if (existing && !isOwner && existing.band_id !== null) {
    return jsonResponse({ error: 'バンド所属を変更できるのはプロジェクトのオーナーのみです。' }, 403)
  }

  const normalizedProject: Record<string, unknown> = { ...project }
  if (nextBandId) {
    normalizedProject.bandId = nextBandId
  } else {
    delete normalizedProject.bandId
  }
  const payloadJson = JSON.stringify(normalizedProject)
  if (new TextEncoder().encode(payloadJson).byteLength > MAX_PROJECT_JSON_BYTES) {
    return jsonResponse({ error: 'プロジェクトデータが上限（512 KiB）を超えています。' }, 413)
  }

  const hasExplicitSharing =
    typeof record?.isPublic === 'boolean' || typeof record?.allowFork === 'boolean'

  if (hasExplicitSharing && !isOwner) {
    return jsonResponse({ error: '公開設定を変更できるのはプロジェクトのオーナーのみです。' }, 403)
  }

  const expectedVersion =
    typeof record?.expectedVersion === 'number' ? record.expectedVersion : undefined

  if (
    existing &&
    existing.deleted_at === null &&
    detectVersionConflict(expectedVersion, existing.version)
  ) {
    return jsonResponse(
      {
        error: '他のメンバーによってプロジェクトが更新されています。最新版の取り込みまたは上書きを選択してください。',
        conflict: true,
        id: projectId,
        version: existing.version,
        updatedAt: existing.updated_at,
        project: parseProjectPayload(existing.payload_json),
      },
      409,
    )
  }

  if (
    existing &&
    existing.deleted_at === null &&
    expectedVersion === undefined &&
    project.updatedAt < existing.updated_at &&
    !hasExplicitSharing
  ) {
    return jsonResponse({
      ok: true,
      skipped: true,
      id: projectId,
      updatedAt: existing.updated_at,
      isPublic: existing.is_public === 1,
      allowFork: existing.allow_fork === 1,
      version: existing.version,
    })
  }

  const nextIsPublic =
    isOwner && typeof record?.isPublic === 'boolean'
      ? record.isPublic
        ? 1
        : 0
      : (existing?.is_public ?? 0)
  const nextAllowFork =
    isOwner && typeof record?.allowFork === 'boolean'
      ? record.allowFork
        ? 1
        : 0
      : (existing?.allow_fork ?? 1)
  const nextVersion = existing ? existing.version + 1 : 1
  const nextUpdatedAt = Math.max(Math.round(project.updatedAt), existing?.updated_at ?? 0)
  const clampedBpm = Math.min(240, Math.max(40, Math.round(project.bpm)))
  const forkedFromId =
    typeof project.forkedFromId === 'string' && project.forkedFromId.length > 0
      ? project.forkedFromId
      : null

  if (existing) {
    const updateRes = await env.DB.prepare(
      `UPDATE projects
       SET title = ?, bpm = ?, updated_at = ?, deleted_at = NULL, is_public = ?, allow_fork = ?, version = ?, payload_json = ?, forked_from_id = COALESCE(forked_from_id, ?), band_id = ?
       WHERE id = ? AND version = ?`,
    )
      .bind(
        project.title.slice(0, 200),
        clampedBpm,
        nextUpdatedAt,
        nextIsPublic,
        nextAllowFork,
        nextVersion,
        payloadJson,
        forkedFromId,
        nextBandId,
        projectId,
        existing.version,
      )
      .run()

    if (!updateRes.meta || updateRes.meta.changes === 0) {
      const latest = await env.DB.prepare(
        'SELECT version, updated_at, payload_json FROM projects WHERE id = ?',
      )
        .bind(projectId)
        .first<{ version: number; updated_at: number; payload_json: string }>()
      return jsonResponse(
        {
          error: '他のメンバーによってプロジェクトが更新されています。',
          conflict: true,
          id: projectId,
          version: latest?.version ?? existing.version,
          updatedAt: latest?.updated_at ?? existing.updated_at,
          project: latest ? parseProjectPayload(latest.payload_json) : parseProjectPayload(existing.payload_json),
        },
        409,
      )
    }
  } else {
    await env.DB.prepare(
      `INSERT INTO projects
       (id, owner_id, title, bpm, updated_at, deleted_at, is_public, allow_fork, version, payload_json, forked_from_id, band_id)
       VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        projectId,
        user.id,
        project.title.slice(0, 200),
        clampedBpm,
        nextUpdatedAt,
        nextIsPublic,
        nextAllowFork,
        nextVersion,
        payloadJson,
        forkedFromId,
        nextBandId,
      )
      .run()
  }

  await syncProjectAudioAssets(env, projectId, payloadJson)

  return jsonResponse({
    ok: true,
    id: projectId,
    updatedAt: nextUpdatedAt,
    isPublic: nextIsPublic === 1,
    allowFork: nextAllowFork === 1,
    version: nextVersion,
  })
}

async function handleDeleteProject(
  projectId: string,
  user: AuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  const existing = await env.DB.prepare(
    'SELECT payload_json FROM projects WHERE id = ? AND owner_id = ? AND deleted_at IS NULL',
  )
    .bind(projectId, user.id)
    .first<{ payload_json: string }>()

  if (!existing) {
    return jsonResponse({ error: 'プロジェクトが見つかりません。' }, 404)
  }

  const now = Date.now()
  const result = await env.DB.prepare(
    'UPDATE projects SET deleted_at = ?, updated_at = ? WHERE id = ? AND owner_id = ? AND deleted_at IS NULL',
  )
    .bind(now, now, projectId, user.id)
    .run()

  if (!result.meta || result.meta.changes === 0) {
    return jsonResponse({ error: 'プロジェクトが見つかりません。' }, 404)
  }

  await deleteProjectAudioAssets(env, projectId)

  const url = new URL(request.url)
  const gcParam = url.searchParams.get('gc')
  if (gcParam === '1' || gcParam === 'true') {
    const candidateAssetIds = extractReferencedRecAssetIdsFromPayloadJson(existing.payload_json)
    if (candidateAssetIds.size > 0) {
      const gcResult = await runCloudStorageGc(env, user.id, {
        forceImmediate: true,
        candidateAssetIds,
      })
      return jsonResponse({
        ok: true,
        id: projectId,
        reclaimedAssets: gcResult.deletedAssets,
        freedBytes: gcResult.freedBytes,
      })
    }
    return jsonResponse({ ok: true, id: projectId, reclaimedAssets: 0, freedBytes: 0 })
  }

  return jsonResponse({ ok: true, id: projectId })
}

async function handleGetStorageUsage(user: AuthedUser, env: Env): Promise<Response> {
  const report = await getCloudStorageUsage(env, user.id)
  return jsonResponse(report)
}

async function handleRunStorageGc(
  user: AuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  const raw = await request.text()
  let forceImmediate = false
  let graceMs: number | undefined

  if (raw.trim().length > 0) {
    if (new TextEncoder().encode(raw).byteLength > 8 * 1024) {
      return jsonResponse({ error: 'リクエストサイズが上限を超えています。' }, 413)
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(raw) as unknown
    } catch {
      return jsonResponse({ error: 'Invalid JSON body' }, 400)
    }
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const rec = parsed as Record<string, unknown>
      if (rec.forceImmediate === true) {
        forceImmediate = true
      }
      if (typeof rec.graceMs === 'number' && Number.isFinite(rec.graceMs) && rec.graceMs >= 0) {
        graceMs = rec.graceMs
      }
    }
  }

  const report = await runCloudStorageGc(env, user.id, {
    forceImmediate,
    ...(graceMs !== undefined ? { graceMs } : {}),
  })
  return jsonResponse(report)
}

async function handleGetPublicProject(projectId: string, env: Env): Promise<Response> {
  if (!PROJECT_ID_PATTERN.test(projectId)) {
    return jsonResponse({ error: 'Invalid project id' }, 400)
  }
  const row = await env.DB.prepare(
    `SELECT p.id, p.title, p.bpm, p.updated_at, p.is_public, p.allow_fork, p.version, p.payload_json, u.username AS owner_username
     FROM projects p
     JOIN users u ON u.id = p.owner_id
     WHERE p.id = ? AND p.is_public = 1 AND p.deleted_at IS NULL`,
  )
    .bind(projectId)
    .first<ProjectRow & { owner_username: string }>()

  if (!row) {
    return jsonResponse({ error: '公開プロジェクトが見つかりません。' }, 404)
  }

  return jsonResponse({
    project: {
      id: row.id,
      title: row.title,
      bpm: row.bpm,
      updatedAt: row.updated_at,
      isPublic: true,
      allowFork: row.allow_fork === 1,
      version: row.version,
      ownerUsername: row.owner_username,
      payload: parseProjectPayload(row.payload_json),
    },
  })
}

async function handleGetAssetMeta(
  assetId: string,
  request: Request,
  env: Env,
): Promise<Response> {
  const row = await env.DB.prepare(
    `SELECT asset_id, owner_id, mime_type, sample_rate, duration_sec, byte_length, chunk_count, storage_backend, peaks_json, created_at
     FROM audio_assets
     WHERE asset_id = ? AND chunk_count > 0`,
  )
    .bind(assetId)
    .first<AudioAssetRow>()

  if (!row) {
    return jsonResponse({ error: '音声アセットが見つかりません。' }, 404)
  }

  const user = await getAuthenticatedUser(request, env)
  const allowed = await canAccessAsset(env, assetId, row.owner_id, user?.id ?? null)
  if (!allowed) {
    return jsonResponse({ error: 'この音声アセットへアクセスできません。' }, 403)
  }

  return jsonResponse({
    assetId: row.asset_id,
    mimeType: row.mime_type,
    sampleRate: row.sample_rate,
    durationSec: row.duration_sec,
    byteLength: row.byte_length,
    chunkCount: row.chunk_count,
    storageBackend: row.storage_backend,
    peaks: parsePeaksJson(row.peaks_json),
    createdAt: row.created_at,
  })
}

async function handleGetAssetBinary(
  assetId: string,
  request: Request,
  env: Env,
): Promise<Response> {
  const row = await env.DB.prepare(
    `SELECT asset_id, owner_id, mime_type, sample_rate, duration_sec, byte_length, chunk_count, storage_backend, peaks_json, created_at
     FROM audio_assets
     WHERE asset_id = ? AND chunk_count > 0`,
  )
    .bind(assetId)
    .first<AudioAssetRow>()

  if (!row) {
    return jsonResponse({ error: '音声アセットが見つかりません。' }, 404)
  }

  const user = await getAuthenticatedUser(request, env)
  const allowed = await canAccessAsset(env, assetId, row.owner_id, user?.id ?? null)
  if (!allowed) {
    return jsonResponse({ error: 'この音声アセットへアクセスできません。' }, 403)
  }

  const safeContentType = normalizeAllowedAudioMimeType(row.mime_type) ?? 'application/octet-stream'
  const stream = createAssetReadStream(env, row)
  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': safeContentType,
      'Content-Length': String(row.byte_length),
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Content-Disposition': 'attachment; filename="asset"',
    },
  })
}

async function handlePutAssetChunk(
  assetId: string,
  chunkIndexRaw: string,
  user: AuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  if (!ASSET_ID_PATTERN.test(assetId)) {
    return jsonResponse({ error: 'Invalid assetId' }, 400)
  }
  if (!/^\d+$/.test(chunkIndexRaw)) {
    return jsonResponse({ error: 'Invalid chunk index' }, 400)
  }
  const chunkIndex = Number.parseInt(chunkIndexRaw, 10)
  const rawBuffer = await request.arrayBuffer()
  const result = await putAssetChunk(env, user.id, assetId, chunkIndex, new Uint8Array(rawBuffer))
  if (!result.ok) {
    return jsonResponse({ error: result.error }, result.status)
  }
  return jsonResponse({ ok: true, assetId, chunkIndex, storageBackend: result.storageBackend })
}

async function handleCompleteAsset(
  assetId: string,
  user: AuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  if (!ASSET_ID_PATTERN.test(assetId)) {
    return jsonResponse({ error: 'Invalid assetId' }, 400)
  }
  const body = await readJsonBody(request, 64 * 1024)
  if (!body.ok) {
    return jsonResponse({ error: body.error }, body.status)
  }
  const record = body.data as Record<string, unknown> | null
  if (
    !record ||
    typeof record.sampleRate !== 'number' ||
    !Number.isFinite(record.sampleRate) ||
    record.sampleRate <= 0 ||
    typeof record.durationSec !== 'number' ||
    !Number.isFinite(record.durationSec) ||
    record.durationSec < 0 ||
    typeof record.byteLength !== 'number' ||
    typeof record.chunkCount !== 'number' ||
    !Array.isArray(record.peaks)
  ) {
    return jsonResponse({ error: 'Invalid asset completion payload' }, 400)
  }

  if (record.mimeType !== undefined && typeof record.mimeType !== 'string') {
    return jsonResponse({ error: '許可されていない音声 MIME タイプです。' }, 400)
  }

  const result = await completeAssetUpload(env, user.id, assetId, {
    mimeType: record.mimeType === undefined ? 'audio/wav' : record.mimeType,
    sampleRate: record.sampleRate,
    durationSec: record.durationSec,
    byteLength: record.byteLength,
    chunkCount: record.chunkCount,
    peaks: record.peaks as number[],
  })
  if (!result.ok) {
    return jsonResponse({ error: result.error }, result.status)
  }
  return jsonResponse({ ok: true, assetId, storageBackend: result.storageBackend })
}

function extractJsonFromAiOutput(rawOutput: unknown): unknown {
  if (rawOutput && typeof rawOutput === 'object') {
    const record = rawOutput as Record<string, unknown>
    if (record.response && typeof record.response === 'object') {
      return record.response
    }
    if (typeof record.response === 'string') {
      return extractJsonFromAiOutput(record.response)
    }
    if (typeof record.title === 'string' || Array.isArray(record.chords)) {
      return record
    }
  }
  if (typeof rawOutput !== 'string') {
    return null
  }
  const trimmed = rawOutput.trim()
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed)
  const candidate = fenced ? fenced[1].trim() : trimmed
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')
  if (start < 0 || end <= start) {
    return null
  }
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as unknown
  } catch {
    return null
  }
}

async function runWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timerId = setTimeout(() => reject(new Error('AI timeout')), timeoutMs)
      }),
    ])
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId)
    }
  }
}

async function handleAiSongstarter(request: Request, env: Env): Promise<Response> {
  const body = await readJsonBody(request, 8 * 1024)
  if (!body.ok) {
    return jsonResponse({ error: body.error }, body.status)
  }
  const record = (body.data && typeof body.data === 'object' ? body.data : {}) as Record<
    string,
    unknown
  >
  const rawPrompt = typeof record.prompt === 'string' ? record.prompt.trim() : ''
  if (rawPrompt.length > MAX_AI_PROMPT_CHARS) {
    return jsonResponse(
      { error: `プロンプトは ${MAX_AI_PROMPT_CHARS} 文字以内で入力してください。` },
      400,
    )
  }

  const songstarterInput: SongstarterRequest = {
    ...(rawPrompt.length > 0 ? { prompt: rawPrompt } : {}),
    ...(typeof record.genre === 'string' && record.genre.trim().length > 0
      ? { genre: record.genre.trim().slice(0, 48) }
      : {}),
    ...(typeof record.mood === 'string' && record.mood.trim().length > 0
      ? { mood: record.mood.trim().slice(0, 48) }
      : {}),
    ...(typeof record.bpm === 'number' && Number.isFinite(record.bpm)
      ? { bpm: record.bpm }
      : {}),
  }

  if (env.AI) {
    try {
      const systemPrompt = [
        'You are a music composition assistant for a 480 PPQ DAW (1 bar = 1920 ticks, 4 bars = 7680 ticks).',
        'Return ONLY a single valid JSON object with NO markdown or commentary.',
        'Schema:',
        '{',
        '  "title": string,',
        '  "bpm": number (40..240),',
        '  "key": "C"|"C#"|"D"|"Eb"|"E"|"F"|"F#"|"G"|"Ab"|"A"|"Bb"|"B",',
        '  "scale": "major"|"minor",',
        '  "chords": [string, string, string, string] (4 bars),',
        '  "drumGrid": [boolean[16], boolean[16], boolean[16], boolean[16]] (Kick, Snare, Hi-Hat, Clap),',
        '  "bassNotes": [{"startTick": int 0..7560, "durationTicks": int 120..1920, "pitch": int 28..55, "velocity": number 0.3..1.0}],',
        '  "leadNotes": [{"startTick": int 0..7560, "durationTicks": int 120..1920, "pitch": int 52..84, "velocity": number 0.3..1.0}],',
        '  "summary": string (brief Japanese description of mood and chord progression)',
        '}',
      ].join('\n')

      const userPrompt = [
        songstarterInput.prompt ? `Prompt: ${songstarterInput.prompt}` : '',
        songstarterInput.genre ? `Genre: ${songstarterInput.genre}` : '',
        songstarterInput.mood ? `Mood: ${songstarterInput.mood}` : '',
        songstarterInput.bpm ? `Preferred BPM: ${songstarterInput.bpm}` : '',
      ]
        .filter(Boolean)
        .join('\n') || 'Genre: Lo-Fi Hip Hop\nMood: Chill'

      const aiResponse = await runWithTimeout(
        env.AI.run(WORKERS_AI_MODEL as keyof AiModels, {
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          max_tokens: 1024,
          temperature: 0.7,
        }),
        AI_SONGSTARTER_TIMEOUT_MS,
      )

      const parsed = extractJsonFromAiOutput(aiResponse)
      if (parsed && typeof parsed === 'object') {
        const blueprint = sanitizeSongstarterBlueprint(parsed, songstarterInput)
        return jsonResponse({
          ok: true,
          source: 'workers-ai' as const,
          blueprint,
        })
      }
    } catch (error) {
      console.warn('[worker-ai-songstarter-fallback]', {
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }

  const fallbackBlueprint = generateSongstarterBlueprint(songstarterInput)
  return jsonResponse({
    ok: true,
    source: 'local-theory' as const,
    blueprint: fallbackBlueprint,
  })
}

async function handleApiRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const path = url.pathname
  const method = request.method.toUpperCase()

  if (method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE') {
    const csrf = verifyCsrf(request)
    if (!csrf.ok) {
      return jsonResponse({ error: csrf.error }, 403)
    }
  }

  // Health
  if (method === 'GET' && path === '/api/health') {
    return jsonResponse({
      ok: true,
      storageBackend: getStorageBackend(env),
      aiCapabilities: {
        songstarter: env.AI ? 'workers-ai' : 'local-theory',
        splitter: env.EXTERNAL_SPLITTER_URL ? 'external-gpu' : 'client-hpss',
      },
      timestamp: Date.now(),
    })
  }

  // AI Songstarter (rate-limited per user or stricter per-IP when anonymous; CSRF-checked above)
  if (method === 'POST' && path === '/api/ai/songstarter') {
    const user = await getAuthenticatedUser(request, env)
    const policy = user
      ? RATE_LIMIT_POLICIES.aiSongstarterUser
      : RATE_LIMIT_POLICIES.aiSongstarterAnon
    const bucketKey = user
      ? `ai:songstarter:user:${user.id}`
      : `ai:songstarter:ip:${getClientIp(request)}`
    const rl = await consumeRateLimit(env, bucketKey, policy.limit, policy.windowMs)
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl.retryAfterSec)
    }
    return handleAiSongstarter(request, env)
  }

  // Auth routes
  if (method === 'POST' && path === '/api/auth/register') {
    const rl = await consumeRateLimit(
      env,
      `auth:register:ip:${getClientIp(request)}`,
      RATE_LIMIT_POLICIES.register.limit,
      RATE_LIMIT_POLICIES.register.windowMs,
    )
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl.retryAfterSec)
    }
    return handleRegister(request, env)
  }
  if (method === 'POST' && path === '/api/auth/login') {
    const rl = await consumeRateLimit(
      env,
      `auth:login:ip:${getClientIp(request)}`,
      RATE_LIMIT_POLICIES.login.limit,
      RATE_LIMIT_POLICIES.login.windowMs,
    )
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl.retryAfterSec)
    }
    return handleLogin(request, env)
  }
  if (method === 'POST' && path === '/api/auth/logout') {
    return handleLogout(request, env)
  }
  if (method === 'GET' && path === '/api/auth/me') {
    const user = await getAuthenticatedUser(request, env)
    return jsonResponse({ user })
  }

  // Public social feed & public project actions
  if (method === 'GET' && path === '/api/public/feed') {
    const viewer = await getAuthenticatedUser(request, env)
    return handleGetPublicFeed(viewer, env)
  }

  const publicLikeMatch = /^\/api\/public\/projects\/([^/]+)\/like$/.exec(path)
  if (method === 'POST' && publicLikeMatch) {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleTogglePublicLike(decodeURIComponent(publicLikeMatch[1]), user, env)
  }

  const publicForkMatch = /^\/api\/public\/projects\/([^/]+)\/fork$/.exec(path)
  if (method === 'POST' && publicForkMatch) {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleCloudForkPublicProject(decodeURIComponent(publicForkMatch[1]), user, env)
  }

  // Public project
  const publicProjectMatch = /^\/api\/public\/projects\/([^/]+)$/.exec(path)
  if (method === 'GET' && publicProjectMatch) {
    return handleGetPublicProject(decodeURIComponent(publicProjectMatch[1]), env)
  }

  // Band invites (preview is public; accept requires auth; rate-limited per IP)
  const bandInviteAcceptMatch = /^\/api\/band-invites\/([^/]+)\/accept$/.exec(path)
  if (method === 'POST' && bandInviteAcceptMatch) {
    const rl = await consumeRateLimit(
      env,
      `invites:ip:${getClientIp(request)}`,
      RATE_LIMIT_POLICIES.invites.limit,
      RATE_LIMIT_POLICIES.invites.windowMs,
    )
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl.retryAfterSec)
    }
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleAcceptBandInvite(decodeURIComponent(bandInviteAcceptMatch[1]), user, env)
  }

  const bandInvitePreviewMatch = /^\/api\/band-invites\/([^/]+)$/.exec(path)
  if (method === 'GET' && bandInvitePreviewMatch) {
    const rl = await consumeRateLimit(
      env,
      `invites:ip:${getClientIp(request)}`,
      RATE_LIMIT_POLICIES.invites.limit,
      RATE_LIMIT_POLICIES.invites.windowMs,
    )
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl.retryAfterSec)
    }
    return handleGetBandInvitePreview(decodeURIComponent(bandInvitePreviewMatch[1]), env)
  }

  // Bands (auth required)
  if (path === '/api/bands') {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    if (method === 'GET') {
      return handleListBands(user, env)
    }
    if (method === 'POST') {
      return handleCreateBand(user, request, env)
    }
  }

  const bandInvitesMatch = /^\/api\/bands\/([^/]+)\/invites$/.exec(path)
  if (method === 'POST' && bandInvitesMatch) {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleCreateBandInvite(decodeURIComponent(bandInvitesMatch[1]), user, env)
  }

  const bandMemberMatch = /^\/api\/bands\/([^/]+)\/members\/([^/]+)$/.exec(path)
  if (method === 'DELETE' && bandMemberMatch) {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleRemoveBandMember(
      decodeURIComponent(bandMemberMatch[1]),
      decodeURIComponent(bandMemberMatch[2]),
      user,
      env,
    )
  }

  const bandMatch = /^\/api\/bands\/([^/]+)$/.exec(path)
  if (bandMatch) {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    const bandId = decodeURIComponent(bandMatch[1])
    if (method === 'PATCH') {
      return handleUpdateBand(bandId, user, request, env)
    }
    if (method === 'DELETE') {
      return handleDeleteBand(bandId, user, env)
    }
  }

  // Invites (rate-limited per IP)
  const inviteAcceptMatch = /^\/api\/invites\/([^/]+)\/accept$/.exec(path)
  if (method === 'POST' && inviteAcceptMatch) {
    const rl = await consumeRateLimit(
      env,
      `invites:ip:${getClientIp(request)}`,
      RATE_LIMIT_POLICIES.invites.limit,
      RATE_LIMIT_POLICIES.invites.windowMs,
    )
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl.retryAfterSec)
    }
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleAcceptInvite(decodeURIComponent(inviteAcceptMatch[1]), user, env)
  }

  const invitePreviewMatch = /^\/api\/invites\/([^/]+)$/.exec(path)
  if (method === 'GET' && invitePreviewMatch) {
    const rl = await consumeRateLimit(
      env,
      `invites:ip:${getClientIp(request)}`,
      RATE_LIMIT_POLICIES.invites.limit,
      RATE_LIMIT_POLICIES.invites.windowMs,
    )
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl.retryAfterSec)
    }
    return handleGetInvitePreview(decodeURIComponent(invitePreviewMatch[1]), env)
  }

  // Collaboration & comments on a project (auth required)
  const projectInvitesMatch = /^\/api\/projects\/([^/]+)\/invites$/.exec(path)
  if (method === 'POST' && projectInvitesMatch) {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleCreateInvite(decodeURIComponent(projectInvitesMatch[1]), user, env)
  }

  const projectCollabMatch = /^\/api\/projects\/([^/]+)\/collab$/.exec(path)
  if (method === 'GET' && projectCollabMatch) {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleGetProjectCollab(decodeURIComponent(projectCollabMatch[1]), user, env)
  }

  const projectCollaboratorMatch = /^\/api\/projects\/([^/]+)\/collaborators\/([^/]+)$/.exec(path)
  if (method === 'DELETE' && projectCollaboratorMatch) {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleRemoveCollaborator(
      decodeURIComponent(projectCollaboratorMatch[1]),
      decodeURIComponent(projectCollaboratorMatch[2]),
      user,
      env,
    )
  }

  const projectCommentDeleteMatch = /^\/api\/projects\/([^/]+)\/comments\/([^/]+)$/.exec(path)
  if (method === 'DELETE' && projectCommentDeleteMatch) {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleDeleteComment(
      decodeURIComponent(projectCommentDeleteMatch[1]),
      decodeURIComponent(projectCommentDeleteMatch[2]),
      user,
      env,
    )
  }

  const projectCommentsMatch = /^\/api\/projects\/([^/]+)\/comments$/.exec(path)
  if (method === 'POST' && projectCommentsMatch) {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleCreateComment(decodeURIComponent(projectCommentsMatch[1]), user, request, env)
  }

  // Storage usage & orphan audio GC (auth required; POST GC is also CSRF-checked above)
  if (method === 'GET' && path === '/api/storage/usage') {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleGetStorageUsage(user, env)
  }
  if (method === 'POST' && path === '/api/storage/gc') {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleRunStorageGc(user, request, env)
  }

  // Projects (auth required)
  if (method === 'GET' && path === '/api/projects') {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleListProjects(user, env)
  }

  const projectMatch = /^\/api\/projects\/([^/]+)$/.exec(path)
  if (projectMatch) {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    const projectId = decodeURIComponent(projectMatch[1])
    if (method === 'PUT') {
      return handlePutProject(projectId, user, request, env)
    }
    if (method === 'DELETE') {
      return handleDeleteProject(projectId, user, request, env)
    }
  }

  // Assets
  const assetMetaMatch = /^\/api\/assets\/([^/]+)\/meta$/.exec(path)
  if (method === 'GET' && assetMetaMatch) {
    return handleGetAssetMeta(decodeURIComponent(assetMetaMatch[1]), request, env)
  }

  const assetChunkMatch = /^\/api\/assets\/([^/]+)\/chunks\/(\d+)$/.exec(path)
  if (method === 'PUT' && assetChunkMatch) {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handlePutAssetChunk(
      decodeURIComponent(assetChunkMatch[1]),
      assetChunkMatch[2],
      user,
      request,
      env,
    )
  }

  const assetCompleteMatch = /^\/api\/assets\/([^/]+)\/complete$/.exec(path)
  if (method === 'POST' && assetCompleteMatch) {
    const user = await getAuthenticatedUser(request, env)
    if (!user) return jsonResponse({ error: 'ログインが必要です。' }, 401)
    return handleCompleteAsset(decodeURIComponent(assetCompleteMatch[1]), user, request, env)
  }

  const assetBinaryMatch = /^\/api\/assets\/([^/]+)$/.exec(path)
  if (method === 'GET' && assetBinaryMatch) {
    return handleGetAssetBinary(decodeURIComponent(assetBinaryMatch[1]), request, env)
  }

  return jsonResponse({ error: 'Not Found' }, 404)
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApiRequest(request, env)
      } catch (error) {
        console.error('[worker-api-error]', {
          path: url.pathname,
          method: request.method,
          error: error instanceof Error ? error.message : String(error),
        })
        return jsonResponse({ error: 'サーバー内部エラーが発生しました。' }, 500)
      }
    }
    if (env.ASSETS) {
      return env.ASSETS.fetch(request)
    }
    return new Response('Not Found', { status: 404 })
  },
} satisfies ExportedHandler<Env>
