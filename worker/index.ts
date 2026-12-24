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
import type { Env } from './env.ts'
import {
  completeAssetUpload,
  createAssetReadStream,
  getStorageBackend,
  putAssetChunk,
  type AudioAssetRow,
} from './storage/audioObjectStorage.ts'

const MAX_PROJECT_JSON_BYTES = 512 * 1024 // 512 KiB
const ASSET_ID_PATTERN = /^asset:rec:[a-zA-Z0-9_-]{4,80}$/
const PROJECT_ID_PATTERN = /^[a-zA-Z0-9_-]{2,80}$/

interface AuthedUser {
  readonly id: string
  readonly username: string
}

interface ProjectRow {
  readonly id: string
  readonly owner_id: string
  readonly title: string
  readonly bpm: number
  readonly updated_at: number
  readonly deleted_at: number | null
  readonly is_public: number
  readonly allow_fork: number
  readonly version: number
  readonly payload_json: string
}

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
  maxBytes: number = 64 * 1024,
): Promise<{ readonly ok: true; readonly data: unknown } | { readonly ok: false; readonly status: number; readonly error: string }> {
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
  const quotedAssetId = JSON.stringify(assetId)
  const row = await env.DB.prepare(
    `SELECT 1 AS found
     FROM projects
     WHERE owner_id = ? AND is_public = 1 AND deleted_at IS NULL AND instr(payload_json, ?) > 0
     LIMIT 1`,
  )
    .bind(assetOwnerId, quotedAssetId)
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
    `SELECT id, title, bpm, updated_at, is_public, allow_fork, version, payload_json
     FROM projects
     WHERE owner_id = ? AND deleted_at IS NULL
     ORDER BY updated_at DESC`,
  )
    .bind(user.id)
    .all<ProjectRow>()

  const projects = (results ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    bpm: row.bpm,
    updatedAt: row.updated_at,
    isPublic: row.is_public === 1,
    allowFork: row.allow_fork === 1,
    version: row.version,
    payload: parseProjectPayload(row.payload_json),
  }))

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

  const payloadJson = JSON.stringify(project)
  if (new TextEncoder().encode(payloadJson).byteLength > MAX_PROJECT_JSON_BYTES) {
    return jsonResponse({ error: 'プロジェクトデータが上限（512 KiB）を超えています。' }, 413)
  }

  const existing = await env.DB.prepare(
    'SELECT owner_id, updated_at, deleted_at, is_public, allow_fork, version FROM projects WHERE id = ?',
  )
    .bind(projectId)
    .first<{
      owner_id: string
      updated_at: number
      deleted_at: number | null
      is_public: number
      allow_fork: number
      version: number
    }>()

  if (existing && existing.owner_id !== user.id) {
    return jsonResponse({ error: 'このプロジェクトを更新する権限がありません。' }, 403)
  }

  const hasExplicitSharing =
    typeof record?.isPublic === 'boolean' || typeof record?.allowFork === 'boolean'

  if (
    existing &&
    existing.deleted_at === null &&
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
    typeof record?.isPublic === 'boolean'
      ? record.isPublic
        ? 1
        : 0
      : (existing?.is_public ?? 0)
  const nextAllowFork =
    typeof record?.allowFork === 'boolean'
      ? record.allowFork
        ? 1
        : 0
      : (existing?.allow_fork ?? 1)
  const nextVersion = existing ? existing.version + 1 : 1
  const nextUpdatedAt = Math.max(Math.round(project.updatedAt), existing?.updated_at ?? 0)
  const clampedBpm = Math.min(240, Math.max(40, Math.round(project.bpm)))

  if (existing) {
    await env.DB.prepare(
      `UPDATE projects
       SET title = ?, bpm = ?, updated_at = ?, deleted_at = NULL, is_public = ?, allow_fork = ?, version = ?, payload_json = ?
       WHERE id = ? AND owner_id = ?`,
    )
      .bind(
        project.title.slice(0, 200),
        clampedBpm,
        nextUpdatedAt,
        nextIsPublic,
        nextAllowFork,
        nextVersion,
        payloadJson,
        projectId,
        user.id,
      )
      .run()
  } else {
    await env.DB.prepare(
      `INSERT INTO projects
       (id, owner_id, title, bpm, updated_at, deleted_at, is_public, allow_fork, version, payload_json)
       VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?)`,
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
      )
      .run()
  }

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
  env: Env,
): Promise<Response> {
  const now = Date.now()
  const result = await env.DB.prepare(
    'UPDATE projects SET deleted_at = ?, updated_at = ? WHERE id = ? AND owner_id = ? AND deleted_at IS NULL',
  )
    .bind(now, now, projectId, user.id)
    .run()

  if (!result.meta || result.meta.changes === 0) {
    return jsonResponse({ error: 'プロジェクトが見つかりません。' }, 404)
  }
  return jsonResponse({ ok: true, id: projectId })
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

  const stream = createAssetReadStream(env, row)
  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': row.mime_type || 'audio/wav',
      'Content-Length': String(row.byte_length),
      'Cache-Control': 'no-store',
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

  const result = await completeAssetUpload(env, user.id, assetId, {
    mimeType: typeof record.mimeType === 'string' ? record.mimeType : 'audio/wav',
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

async function handleApiRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const path = url.pathname
  const method = request.method.toUpperCase()

  if (method === 'POST' || method === 'PUT' || method === 'DELETE') {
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
      timestamp: Date.now(),
    })
  }

  // Auth routes
  if (method === 'POST' && path === '/api/auth/register') {
    return handleRegister(request, env)
  }
  if (method === 'POST' && path === '/api/auth/login') {
    return handleLogin(request, env)
  }
  if (method === 'POST' && path === '/api/auth/logout') {
    return handleLogout(request, env)
  }
  if (method === 'GET' && path === '/api/auth/me') {
    const user = await getAuthenticatedUser(request, env)
    return jsonResponse({ user })
  }

  // Public project
  const publicProjectMatch = /^\/api\/public\/projects\/([^/]+)$/.exec(path)
  if (method === 'GET' && publicProjectMatch) {
    return handleGetPublicProject(decodeURIComponent(publicProjectMatch[1]), env)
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
      return handleDeleteProject(projectId, user, env)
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
