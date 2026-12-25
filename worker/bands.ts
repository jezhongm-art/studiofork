import {
  BAND_ID_PATTERN,
  BAND_INVITE_TTL_MS,
  isValidBandInviteToken,
  validateBandDescription,
  validateBandName,
  type BandInvitePreview,
  type BandMember,
  type BandRole,
  type BandSummary,
} from '../src/domain/band.ts'
import { generateSessionToken } from './auth.ts'
import type { Env } from './env.ts'

export interface BandAuthedUser {
  readonly id: string
  readonly username: string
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

interface BandRow {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly owner_id: string
  readonly owner_username: string
  readonly created_at: number
  readonly updated_at: number
  readonly project_count: number
}

interface BandMemberRow {
  readonly band_id: string
  readonly user_id: string
  readonly username: string
  readonly role: string
  readonly joined_at: number
}

function toBandRole(raw: string): BandRole {
  return raw === 'owner' ? 'owner' : 'member'
}

function buildBandSummary(
  row: BandRow,
  members: readonly BandMember[],
  viewerUserId: string,
): BandSummary {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    ownerId: row.owner_id,
    ownerUsername: row.owner_username,
    myRole: row.owner_id === viewerUserId ? 'owner' : 'member',
    memberCount: members.length,
    projectCount: Number(row.project_count ?? 0),
    members,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function fetchBandSummary(
  env: Env,
  bandId: string,
  viewerUserId: string,
): Promise<BandSummary | null> {
  const [bandRow, memberRes] = await Promise.all([
    env.DB.prepare(
      `SELECT b.id, b.name, b.description, b.owner_id, u.username AS owner_username,
              b.created_at, b.updated_at,
              (SELECT COUNT(*) FROM projects p WHERE p.band_id = b.id AND p.deleted_at IS NULL) AS project_count
       FROM bands b
       JOIN users u ON u.id = b.owner_id
       WHERE b.id = ?`,
    )
      .bind(bandId)
      .first<BandRow>(),
    env.DB.prepare(
      `SELECT bm.band_id, bm.user_id, u.username, bm.role, bm.joined_at
       FROM band_members bm
       JOIN users u ON u.id = bm.user_id
       WHERE bm.band_id = ?
       ORDER BY CASE WHEN bm.role = 'owner' THEN 0 ELSE 1 END, bm.joined_at ASC`,
    )
      .bind(bandId)
      .all<BandMemberRow>(),
  ])

  if (!bandRow) {
    return null
  }
  const members: BandMember[] = (memberRes.results ?? []).map((m) => ({
    userId: m.user_id,
    username: m.username,
    role: toBandRole(m.role),
    joinedAt: m.joined_at,
  }))
  return buildBandSummary(bandRow, members, viewerUserId)
}

export async function handleListBands(user: BandAuthedUser, env: Env): Promise<Response> {
  const [bandsRes, membersRes] = await Promise.all([
    env.DB.prepare(
      `SELECT b.id, b.name, b.description, b.owner_id, u.username AS owner_username,
              b.created_at, b.updated_at,
              (SELECT COUNT(*) FROM projects p WHERE p.band_id = b.id AND p.deleted_at IS NULL) AS project_count
       FROM bands b
       JOIN users u ON u.id = b.owner_id
       WHERE b.owner_id = ? OR EXISTS (
         SELECT 1 FROM band_members bm WHERE bm.band_id = b.id AND bm.user_id = ?
       )
       ORDER BY b.updated_at DESC`,
    )
      .bind(user.id, user.id)
      .all<BandRow>(),
    env.DB.prepare(
      `SELECT bm.band_id, bm.user_id, u.username, bm.role, bm.joined_at
       FROM band_members bm
       JOIN users u ON u.id = bm.user_id
       WHERE bm.band_id IN (
         SELECT bm2.band_id FROM band_members bm2 WHERE bm2.user_id = ?
         UNION
         SELECT b2.id FROM bands b2 WHERE b2.owner_id = ?
       )
       ORDER BY CASE WHEN bm.role = 'owner' THEN 0 ELSE 1 END, bm.joined_at ASC`,
    )
      .bind(user.id, user.id)
      .all<BandMemberRow>(),
  ])

  const membersByBand = new Map<string, BandMember[]>()
  for (const row of membersRes.results ?? []) {
    const list = membersByBand.get(row.band_id) ?? []
    list.push({
      userId: row.user_id,
      username: row.username,
      role: toBandRole(row.role),
      joinedAt: row.joined_at,
    })
    membersByBand.set(row.band_id, list)
  }

  const bands: BandSummary[] = (bandsRes.results ?? []).map((row) =>
    buildBandSummary(row, membersByBand.get(row.id) ?? [], user.id),
  )

  return jsonResponse({ bands })
}

export async function handleCreateBand(
  user: BandAuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  const body = await readJsonBody(request, 8 * 1024)
  if (!body.ok) {
    return jsonResponse({ error: body.error }, body.status)
  }
  const record = body.data as Record<string, unknown> | null
  const nameRes = validateBandName(record?.name)
  if (!nameRes.ok) {
    return jsonResponse({ error: nameRes.error }, 400)
  }
  const descRes = validateBandDescription(record?.description)
  if (!descRes.ok) {
    return jsonResponse({ error: descRes.error }, 400)
  }

  const id = crypto.randomUUID()
  const now = Date.now()

  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO bands (id, name, description, owner_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).bind(id, nameRes.value, descRes.value, user.id, now, now),
    env.DB.prepare(
      `INSERT INTO band_members (band_id, user_id, role, invited_by, joined_at)
       VALUES (?, ?, 'owner', ?, ?)`,
    ).bind(id, user.id, user.id, now),
  ])

  const band: BandSummary = {
    id,
    name: nameRes.value,
    description: descRes.value,
    ownerId: user.id,
    ownerUsername: user.username,
    myRole: 'owner',
    memberCount: 1,
    projectCount: 0,
    members: [
      {
        userId: user.id,
        username: user.username,
        role: 'owner',
        joinedAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  }

  return jsonResponse({ band }, 201)
}

export async function handleUpdateBand(
  bandId: string,
  user: BandAuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  if (!BAND_ID_PATTERN.test(bandId)) {
    return jsonResponse({ error: 'Invalid band id' }, 400)
  }

  const existing = await env.DB.prepare(
    'SELECT id, name, description, owner_id FROM bands WHERE id = ?',
  )
    .bind(bandId)
    .first<{ id: string; name: string; description: string; owner_id: string }>()

  if (!existing) {
    return jsonResponse({ error: 'バンドが見つかりません。' }, 404)
  }
  if (existing.owner_id !== user.id) {
    return jsonResponse({ error: 'バンド情報を編集できるのはオーナーのみです。' }, 403)
  }

  const body = await readJsonBody(request, 8 * 1024)
  if (!body.ok) {
    return jsonResponse({ error: body.error }, body.status)
  }
  const record = body.data as Record<string, unknown> | null
  const hasName = record !== null && 'name' in record
  const hasDescription = record !== null && 'description' in record
  if (!hasName && !hasDescription) {
    return jsonResponse({ error: '更新する項目を指定してください。' }, 400)
  }

  let nextName = existing.name
  if (hasName) {
    const nameRes = validateBandName(record.name)
    if (!nameRes.ok) {
      return jsonResponse({ error: nameRes.error }, 400)
    }
    nextName = nameRes.value
  }

  let nextDescription = existing.description
  if (hasDescription) {
    const descRes = validateBandDescription(record.description)
    if (!descRes.ok) {
      return jsonResponse({ error: descRes.error }, 400)
    }
    nextDescription = descRes.value
  }

  const now = Date.now()
  await env.DB.prepare(
    'UPDATE bands SET name = ?, description = ?, updated_at = ? WHERE id = ? AND owner_id = ?',
  )
    .bind(nextName, nextDescription, now, bandId, user.id)
    .run()

  const band = await fetchBandSummary(env, bandId, user.id)
  if (!band) {
    return jsonResponse({ error: 'バンドが見つかりません。' }, 404)
  }
  return jsonResponse({ band })
}

export async function handleDeleteBand(
  bandId: string,
  user: BandAuthedUser,
  env: Env,
): Promise<Response> {
  if (!BAND_ID_PATTERN.test(bandId)) {
    return jsonResponse({ error: 'Invalid band id' }, 400)
  }

  const existing = await env.DB.prepare('SELECT id, owner_id FROM bands WHERE id = ?')
    .bind(bandId)
    .first<{ id: string; owner_id: string }>()

  if (!existing) {
    return jsonResponse({ error: 'バンドが見つかりません。' }, 404)
  }
  if (existing.owner_id !== user.id) {
    return jsonResponse({ error: 'バンドを削除できるのはオーナーのみです。' }, 403)
  }

  await env.DB.batch([
    env.DB.prepare('UPDATE projects SET band_id = NULL WHERE band_id = ?').bind(bandId),
    env.DB.prepare('DELETE FROM bands WHERE id = ? AND owner_id = ?').bind(bandId, user.id),
  ])

  return jsonResponse({ ok: true, id: bandId })
}

export async function handleCreateBandInvite(
  bandId: string,
  user: BandAuthedUser,
  env: Env,
): Promise<Response> {
  if (!BAND_ID_PATTERN.test(bandId)) {
    return jsonResponse({ error: 'Invalid band id' }, 400)
  }

  const band = await env.DB.prepare('SELECT id, owner_id FROM bands WHERE id = ?')
    .bind(bandId)
    .first<{ id: string; owner_id: string }>()

  if (!band) {
    return jsonResponse({ error: 'バンドが見つかりません。' }, 404)
  }
  if (band.owner_id !== user.id) {
    return jsonResponse({ error: '招待リンクを発行できるのはバンドオーナーのみです。' }, 403)
  }

  const token = generateSessionToken()
  const now = Date.now()
  const expiresAt = now + BAND_INVITE_TTL_MS

  await env.DB.prepare(
    `INSERT INTO band_invites (token, band_id, created_by, role, expires_at, created_at)
     VALUES (?, ?, ?, 'member', ?, ?)`,
  )
    .bind(token, bandId, user.id, expiresAt, now)
    .run()

  return jsonResponse(
    {
      token,
      bandId,
      role: 'member' as const,
      expiresAt,
      createdAt: now,
    },
    201,
  )
}

export async function handleGetBandInvitePreview(token: string, env: Env): Promise<Response> {
  if (!isValidBandInviteToken(token)) {
    return jsonResponse({ error: '招待リンクの形式が正しくありません。' }, 404)
  }

  const row = await env.DB.prepare(
    `SELECT i.token, i.band_id, i.role, i.expires_at,
            b.name AS band_name, b.description AS band_description,
            u.username AS inviter_username,
            (SELECT COUNT(*) FROM band_members bm WHERE bm.band_id = b.id) AS member_count
     FROM band_invites i
     JOIN bands b ON b.id = i.band_id
     JOIN users u ON u.id = i.created_by
     WHERE i.token = ?`,
  )
    .bind(token)
    .first<{
      token: string
      band_id: string
      role: string
      expires_at: number
      band_name: string
      band_description: string
      inviter_username: string
      member_count: number
    }>()

  if (!row) {
    return jsonResponse({ error: '招待リンクが見つかりません。' }, 404)
  }

  const invite: BandInvitePreview = {
    token: row.token,
    bandId: row.band_id,
    bandName: row.band_name,
    bandDescription: row.band_description,
    inviterUsername: row.inviter_username,
    memberCount: Number(row.member_count ?? 0),
    role: toBandRole(row.role),
    expiresAt: row.expires_at,
    valid: row.expires_at > Date.now(),
  }

  return jsonResponse({ invite })
}

export async function handleAcceptBandInvite(
  token: string,
  user: BandAuthedUser,
  env: Env,
): Promise<Response> {
  if (!isValidBandInviteToken(token)) {
    return jsonResponse({ error: '招待リンクの形式が正しくありません。' }, 404)
  }

  const row = await env.DB.prepare(
    `SELECT i.token, i.band_id, i.created_by, i.expires_at,
            b.name AS band_name, b.owner_id
     FROM band_invites i
     JOIN bands b ON b.id = i.band_id
     WHERE i.token = ?`,
  )
    .bind(token)
    .first<{
      token: string
      band_id: string
      created_by: string
      expires_at: number
      band_name: string
      owner_id: string
    }>()

  if (!row) {
    return jsonResponse({ error: '招待リンクが見つかりません。' }, 404)
  }
  if (row.expires_at <= Date.now()) {
    return jsonResponse({ error: 'この招待リンクは有効期限切れです。' }, 410)
  }

  if (row.owner_id === user.id) {
    return jsonResponse({
      ok: true,
      bandId: row.band_id,
      bandName: row.band_name,
      role: 'owner' as const,
      alreadyMember: true,
    })
  }

  const existingMember = await env.DB.prepare(
    'SELECT role FROM band_members WHERE band_id = ? AND user_id = ?',
  )
    .bind(row.band_id, user.id)
    .first<{ role: string }>()

  if (existingMember) {
    return jsonResponse({
      ok: true,
      bandId: row.band_id,
      bandName: row.band_name,
      role: toBandRole(existingMember.role),
      alreadyMember: true,
    })
  }

  const now = Date.now()
  await env.DB.prepare(
    `INSERT OR IGNORE INTO band_members (band_id, user_id, role, invited_by, joined_at)
     VALUES (?, ?, 'member', ?, ?)`,
  )
    .bind(row.band_id, user.id, row.created_by, now)
    .run()

  return jsonResponse({
    ok: true,
    bandId: row.band_id,
    bandName: row.band_name,
    role: 'member' as const,
  })
}

export async function handleRemoveBandMember(
  bandId: string,
  targetUserId: string,
  user: BandAuthedUser,
  env: Env,
): Promise<Response> {
  if (!BAND_ID_PATTERN.test(bandId)) {
    return jsonResponse({ error: 'Invalid band id' }, 400)
  }

  const band = await env.DB.prepare('SELECT id, owner_id FROM bands WHERE id = ?')
    .bind(bandId)
    .first<{ id: string; owner_id: string }>()

  if (!band) {
    return jsonResponse({ error: 'バンドが見つかりません。' }, 404)
  }

  if (targetUserId === band.owner_id) {
    return jsonResponse(
      { error: 'オーナーはバンドから退出・除名できません。バンドを削除してください。' },
      400,
    )
  }

  const isOwner = band.owner_id === user.id
  const isSelf = targetUserId === user.id
  if (!isOwner && !isSelf) {
    return jsonResponse({ error: '他のメンバーを除名できるのはバンドオーナーのみです。' }, 403)
  }

  const result = await env.DB.prepare(
    'DELETE FROM band_members WHERE band_id = ? AND user_id = ?',
  )
    .bind(bandId, targetUserId)
    .run()

  if (!result.meta || result.meta.changes === 0) {
    return jsonResponse({ error: '対象のメンバーが見つかりません。' }, 404)
  }

  return jsonResponse({ ok: true, bandId, userId: targetUserId })
}
