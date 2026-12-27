import { normalizeAllowedAudioMimeType } from '../../src/domain/security.ts'
import type { Env } from '../env.ts'
import { jsonResponse, readJsonBody } from '../http.ts'
import {
  completeAssetUpload,
  createAssetReadStream,
  ensureProjectAudioAssetsBackfilled,
  getCloudStorageUsage,
  putAssetChunk,
  runCloudStorageGc,
  type AudioAssetRow,
} from '../storage/audioObjectStorage.ts'
import { getAuthenticatedUser, type AuthedUser } from './auth.ts'

const ASSET_ID_PATTERN = /^asset:rec:[a-zA-Z0-9_-]{4,80}$/

function parsePeaksJson(peaksJson: string): number[] {
  try {
    const parsed = JSON.parse(peaksJson) as unknown
    return Array.isArray(parsed) ? parsed.filter((v): v is number => typeof v === 'number') : []
  } catch {
    return []
  }
}

export async function canAccessAsset(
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
    if (row !== null) {
      return true
    }
    const commitRow = await env.DB.prepare(
      `SELECT 1 AS found
       FROM commit_audio_assets caa
       JOIN song_commits sc ON sc.id = caa.commit_id
       JOIN projects rp ON rp.id = sc.repo_project_id
       LEFT JOIN project_collaborators pc ON pc.project_id = rp.id AND pc.user_id = ?
       LEFT JOIN band_members bm_viewer ON rp.band_id IS NOT NULL AND bm_viewer.band_id = rp.band_id AND bm_viewer.user_id = ?
       WHERE caa.asset_id = ?
         AND rp.deleted_at IS NULL
         AND (rp.owner_id = ? OR pc.user_id IS NOT NULL OR bm_viewer.user_id IS NOT NULL)
         AND (
           rp.owner_id = ?
           OR EXISTS (SELECT 1 FROM project_collaborators pc_owner WHERE pc_owner.project_id = rp.id AND pc_owner.user_id = ?)
           OR (rp.band_id IS NOT NULL AND EXISTS (SELECT 1 FROM band_members bm_owner WHERE bm_owner.band_id = rp.band_id AND bm_owner.user_id = ?))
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
    return commitRow !== null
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

export async function handleGetStorageUsage(user: AuthedUser, env: Env): Promise<Response> {
  const report = await getCloudStorageUsage(env, user.id)
  return jsonResponse(report)
}

export async function handleRunStorageGc(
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

export async function handleGetAssetMeta(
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

export async function handleGetAssetBinary(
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

export async function handlePutAssetChunk(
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

export async function handleCompleteAsset(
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
