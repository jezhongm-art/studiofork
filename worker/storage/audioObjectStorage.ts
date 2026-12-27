import { normalizeAllowedAudioMimeType } from '../../src/domain/security.ts'
import {
  CLOUD_GC_GRACE_MS,
  computeUserStorageLimitBytes,
  extractReferencedRecAssetIdsFromPayloadJson,
  isD1ShardBackend,
  MAX_SINGLE_DB_BYTES,
  MAX_USER_STORAGE_CAP_BYTES,
  R2_STORAGE_LIMIT_HINT_BYTES,
  selectBestD1Shard,
  type D1ShardBackend,
  type StorageBackend,
} from '../../src/domain/storageQuota.ts'
import type { Env } from '../env.ts'

export {
  CLOUD_GC_GRACE_MS,
  computeUserStorageLimitBytes,
  isD1ShardBackend,
  MAX_SINGLE_DB_BYTES,
  normalizeAllowedAudioMimeType,
  selectBestD1Shard,
  type D1ShardBackend,
  type StorageBackend,
}

export const MAX_CHUNK_BYTES = 524_288 as const // 512 KiB
export const MAX_CHUNKS_PER_ASSET = 200 as const
export const MAX_ASSET_BYTES = MAX_CHUNK_BYTES * MAX_CHUNKS_PER_ASSET // 100 MiB
export const MAX_USER_STORAGE_BYTES = computeUserStorageLimitBytes(1) // 450 MiB (scales with shards)
export const MAX_TOTAL_DB_BYTES = MAX_SINGLE_DB_BYTES // 450 MiB per D1 shard
export const MAX_INCOMPLETE_ASSETS_PER_USER = 20 as const
export const INCOMPLETE_ASSET_TTL_MS = 60 * 60 * 1000 // 1 hour
const BACKFILL_BATCH_SIZE = 20
const BACKFILL_MAX_BATCHES = 500

let projectAudioAssetsBackfilled = false
let backfillInFlight: Promise<void> | null = null

export interface AudioAssetRow {
  readonly asset_id: string
  readonly owner_id: string
  readonly mime_type: string
  readonly sample_rate: number
  readonly duration_sec: number
  readonly byte_length: number
  readonly chunk_count: number
  readonly storage_backend: string
  readonly peaks_json: string
  readonly created_at: number
}

export interface StorageOpError {
  readonly ok: false
  readonly status: number
  readonly error: string
}

export interface BoundD1Shard {
  readonly backend: D1ShardBackend
  readonly db: D1Database
}

export interface StorageShardUsage {
  readonly backend: StorageBackend
  readonly usedBytes: number
  readonly limitBytes: number
}

export interface ProjectStorageUsage {
  readonly projectId: string
  readonly title: string
  readonly assetCount: number
  readonly bytes: number
}

export interface ExternalProviderInfo {
  readonly id: 'google-drive-byos'
  readonly status: 'planned'
  readonly label: string
}

export interface CloudStorageUsageReport {
  readonly activeShards: readonly StorageShardUsage[]
  readonly totalUsedBytes: number
  readonly totalLimitBytes: number
  readonly userUsedBytes: number
  readonly userLimitBytes: number
  readonly projectUsage: readonly ProjectStorageUsage[]
  readonly orphanCount: number
  readonly orphanBytes: number
  readonly externalProviders: readonly ExternalProviderInfo[]
}

export interface CloudStorageGcReport {
  readonly ok: true
  readonly deletedAssets: number
  readonly freedBytes: number
}

export interface RunCloudStorageGcOptions {
  readonly forceImmediate?: boolean
  readonly graceMs?: number
  readonly candidateAssetIds?: ReadonlySet<string>
  readonly now?: number
}

const EXTERNAL_PROVIDERS: readonly ExternalProviderInfo[] = [
  {
    id: 'google-drive-byos',
    status: 'planned',
    label: 'Google Drive (15 GB / 将来拡張)',
  },
] as const

export function getBoundD1Shards(env: Env): readonly BoundD1Shard[] {
  const shards: BoundD1Shard[] = [{ backend: 'd1', db: env.DB }]
  const optionalPairs: readonly (readonly [D1ShardBackend, D1Database | undefined])[] = [
    ['d1:shard_1', env.DB_AUDIO_1],
    ['d1:shard_2', env.DB_AUDIO_2],
    ['d1:shard_3', env.DB_AUDIO_3],
    ['d1:shard_4', env.DB_AUDIO_4],
    ['d1:shard_5', env.DB_AUDIO_5],
    ['d1:shard_6', env.DB_AUDIO_6],
    ['d1:shard_7', env.DB_AUDIO_7],
    ['d1:shard_8', env.DB_AUDIO_8],
    ['d1:shard_9', env.DB_AUDIO_9],
  ]
  for (const [backend, db] of optionalPairs) {
    if (db) {
      shards.push({ backend, db })
    }
  }
  return shards
}

export function resolveD1ShardDb(env: Env, backend: string): D1Database | null {
  switch (backend) {
    case 'd1':
      return env.DB
    case 'd1:shard_1':
      return env.DB_AUDIO_1 ?? null
    case 'd1:shard_2':
      return env.DB_AUDIO_2 ?? null
    case 'd1:shard_3':
      return env.DB_AUDIO_3 ?? null
    case 'd1:shard_4':
      return env.DB_AUDIO_4 ?? null
    case 'd1:shard_5':
      return env.DB_AUDIO_5 ?? null
    case 'd1:shard_6':
      return env.DB_AUDIO_6 ?? null
    case 'd1:shard_7':
      return env.DB_AUDIO_7 ?? null
    case 'd1:shard_8':
      return env.DB_AUDIO_8 ?? null
    case 'd1:shard_9':
      return env.DB_AUDIO_9 ?? null
    default:
      return null
  }
}

export function getStorageBackend(env: Env): StorageBackend {
  return env.AUDIO_BUCKET ? 'r2' : 'd1'
}

function getEffectiveUserLimitBytes(env: Env): number {
  if (env.AUDIO_BUCKET) {
    return MAX_USER_STORAGE_CAP_BYTES
  }
  return computeUserStorageLimitBytes(getBoundD1Shards(env).length)
}

function r2ChunkKey(assetId: string, chunkIndex: number): string {
  return `chunks/${assetId}/${chunkIndex}`
}

function toUint8Array(data: unknown): Uint8Array {
  if (data instanceof Uint8Array) {
    return data
  }
  if (data instanceof ArrayBuffer) {
    return new Uint8Array(data)
  }
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
  }
  if (Array.isArray(data)) {
    return new Uint8Array(data as number[])
  }
  return new Uint8Array(0)
}

async function getUsageByBackendMap(
  env: Env,
  excludeAssetId?: string,
): Promise<Map<string, number>> {
  const query = excludeAssetId
    ? env.DB.prepare(
        'SELECT storage_backend, COALESCE(SUM(byte_length), 0) AS total FROM audio_assets WHERE asset_id != ? GROUP BY storage_backend',
      ).bind(excludeAssetId)
    : env.DB.prepare(
        'SELECT storage_backend, COALESCE(SUM(byte_length), 0) AS total FROM audio_assets GROUP BY storage_backend',
      )

  const { results } = await query.all<{ storage_backend: string; total: number }>()
  const usage = new Map<string, number>()
  for (const row of results ?? []) {
    usage.set(row.storage_backend, Number(row.total ?? 0))
  }
  return usage
}

async function checkQuotaForAddition(
  env: Env,
  userId: string,
  excludeAssetId: string,
  incomingBytes: number,
  backend: StorageBackend,
): Promise<StorageOpError | null> {
  if (incomingBytes > MAX_ASSET_BYTES) {
    return {
      ok: false,
      status: 413,
      error: '音声アセットのサイズ上限（100 MiB）を超えています。',
    }
  }

  const userLimitBytes = getEffectiveUserLimitBytes(env)
  const userSumRow = await env.DB.prepare(
    'SELECT COALESCE(SUM(byte_length), 0) AS total FROM audio_assets WHERE owner_id = ? AND asset_id != ?',
  )
    .bind(userId, excludeAssetId)
    .first<{ total: number }>()

  const currentUserBytes = Number(userSumRow?.total ?? 0)
  if (currentUserBytes + incomingBytes > userLimitBytes) {
    const limitMiB = Math.round(userLimitBytes / (1024 * 1024))
    return {
      ok: false,
      status: 507,
      error: `ユーザーあたりのクラウド音声容量上限（${limitMiB} MiB）を超えています。`,
    }
  }

  if (isD1ShardBackend(backend)) {
    const shardSumRow = await env.DB.prepare(
      'SELECT COALESCE(SUM(byte_length), 0) AS total FROM audio_assets WHERE storage_backend = ? AND asset_id != ?',
    )
      .bind(backend, excludeAssetId)
      .first<{ total: number }>()

    const currentShardBytes = Number(shardSumRow?.total ?? 0)
    if (currentShardBytes + incomingBytes > MAX_SINGLE_DB_BYTES) {
      return {
        ok: false,
        status: 507,
        error: 'クラウドストレージ全体容量上限（450 MiB / シャード）に達しています。',
      }
    }
  }

  return null
}

export async function syncProjectAudioAssets(
  env: Env,
  projectId: string,
  payloadJson: string,
): Promise<void> {
  const assetIds = Array.from(extractReferencedRecAssetIdsFromPayloadJson(payloadJson))
  const stmts: D1PreparedStatement[] = [
    env.DB.prepare('DELETE FROM project_audio_assets WHERE project_id = ?').bind(projectId),
  ]
  for (const assetId of assetIds) {
    stmts.push(
      env.DB.prepare(
        'INSERT OR IGNORE INTO project_audio_assets (project_id, asset_id) VALUES (?, ?)',
      ).bind(projectId, assetId),
    )
  }
  await env.DB.batch(stmts)
}

export async function deleteProjectAudioAssets(env: Env, projectId: string): Promise<void> {
  await env.DB.prepare('DELETE FROM project_audio_assets WHERE project_id = ?')
    .bind(projectId)
    .run()
}

/**
 * Safely backfills `project_audio_assets` in bounded 20-project batches once per isolate
 * so pre-0004 projects are indexed without exceeding Worker 128 MB RAM.
 */
export async function ensureProjectAudioAssetsBackfilled(env: Env): Promise<void> {
  if (projectAudioAssetsBackfilled) {
    return
  }
  if (backfillInFlight) {
    return backfillInFlight
  }

  backfillInFlight = (async () => {
    let lastId = ''
    for (let batchIdx = 0; batchIdx < BACKFILL_MAX_BATCHES; batchIdx += 1) {
      const { results } = await env.DB.prepare(
        `SELECT p.id, p.payload_json
         FROM projects p
         WHERE p.deleted_at IS NULL
           AND p.id > ?
           AND NOT EXISTS (
             SELECT 1 FROM project_audio_assets paa WHERE paa.project_id = p.id
           )
         ORDER BY p.id ASC
         LIMIT ?`,
      )
        .bind(lastId, BACKFILL_BATCH_SIZE)
        .all<{ id: string; payload_json: string }>()

      const rows = results ?? []
      if (rows.length === 0) {
        break
      }

      const stmts: D1PreparedStatement[] = []
      for (const row of rows) {
        const refIds = extractReferencedRecAssetIdsFromPayloadJson(row.payload_json)
        for (const assetId of refIds) {
          stmts.push(
            env.DB.prepare(
              'INSERT OR IGNORE INTO project_audio_assets (project_id, asset_id) VALUES (?, ?)',
            ).bind(row.id, assetId),
          )
        }
      }
      if (stmts.length > 0) {
        await env.DB.batch(stmts)
      }

      lastId = rows[rows.length - 1].id
      if (rows.length < BACKFILL_BATCH_SIZE) {
        break
      }
    }
    projectAudioAssetsBackfilled = true
  })().finally(() => {
    backfillInFlight = null
  })

  return backfillInFlight
}

async function cleanupStaleIncompleteAssets(
  env: Env,
  userId: string,
  now: number,
): Promise<void> {
  const cutoff = now - INCOMPLETE_ASSET_TTL_MS
  const { results } = await env.DB.prepare(
    `SELECT asset_id, chunk_count, storage_backend
     FROM audio_assets
     WHERE owner_id = ? AND chunk_count = 0 AND created_at <= ?
     LIMIT 10`,
  )
    .bind(userId, cutoff)
    .all<Pick<AudioAssetRow, 'asset_id' | 'chunk_count' | 'storage_backend'>>()

  for (const stale of results ?? []) {
    await deleteAssetAndChunks(env, stale)
  }
}

export async function putAssetChunk(
  env: Env,
  userId: string,
  assetId: string,
  chunkIndex: number,
  data: Uint8Array,
): Promise<{ readonly ok: true; readonly storageBackend: StorageBackend } | StorageOpError> {
  if (!Number.isInteger(chunkIndex) || chunkIndex < 0 || chunkIndex >= MAX_CHUNKS_PER_ASSET) {
    return { ok: false, status: 400, error: 'Invalid chunk index' }
  }
  if (data.byteLength <= 0 || data.byteLength > MAX_CHUNK_BYTES) {
    return {
      ok: false,
      status: 413,
      error: 'チャンクサイズは 1 byte 〜 512 KiB の範囲である必要があります。',
    }
  }

  const now = Date.now()
  await cleanupStaleIncompleteAssets(env, userId, now)

  const existing = await env.DB.prepare(
    'SELECT owner_id, byte_length, storage_backend FROM audio_assets WHERE asset_id = ?',
  )
    .bind(assetId)
    .first<{ owner_id: string; byte_length: number; storage_backend: string }>()

  if (existing && existing.owner_id !== userId) {
    return { ok: false, status: 403, error: 'このアセットへの書き込み権限がありません。' }
  }

  if (!existing) {
    const incompleteRow = await env.DB.prepare(
      'SELECT COUNT(*) AS cnt FROM audio_assets WHERE owner_id = ? AND chunk_count = 0',
    )
      .bind(userId)
      .first<{ cnt: number }>()
    if (Number(incompleteRow?.cnt ?? 0) >= MAX_INCOMPLETE_ASSETS_PER_USER) {
      return {
        ok: false,
        status: 429,
        error: '未完了のアップロードが上限に達しています。完了または時間経過後に再試行してください。',
      }
    }
  }

  let backend: StorageBackend
  if (existing) {
    if (existing.storage_backend === 'r2') {
      if (!env.AUDIO_BUCKET) {
        return { ok: false, status: 503, error: 'R2 ストレージが利用できません。' }
      }
      backend = 'r2'
    } else if (isD1ShardBackend(existing.storage_backend)) {
      if (!resolveD1ShardDb(env, existing.storage_backend)) {
        return { ok: false, status: 503, error: '対象ストレージシャードが利用できません。' }
      }
      backend = existing.storage_backend
    } else {
      return { ok: false, status: 501, error: 'このストレージバックエンドは書き込み未対応です。' }
    }
  } else if (env.AUDIO_BUCKET) {
    backend = 'r2'
  } else {
    const boundShards = getBoundD1Shards(env)
    const usageByBackend = await getUsageByBackendMap(env, assetId)
    const selected = selectBestD1Shard(
      boundShards.map((shard) => ({
        backend: shard.backend,
        usedBytes: usageByBackend.get(shard.backend) ?? 0,
      })),
      data.byteLength,
      MAX_SINGLE_DB_BYTES,
    )
    if (!selected.ok) {
      return selected
    }
    backend = selected.backend
  }

  // Compute real stored chunk total for this asset (excluding any chunk being replaced)
  let otherChunksBytes = 0
  if (existing) {
    if (backend === 'r2' && env.AUDIO_BUCKET) {
      const prevHead = await env.AUDIO_BUCKET.head(r2ChunkKey(assetId, chunkIndex))
      otherChunksBytes = Math.max(0, Number(existing.byte_length ?? 0) - (prevHead?.size ?? 0))
    } else {
      const shardDb = resolveD1ShardDb(env, backend)
      if (!shardDb) {
        return { ok: false, status: 503, error: '対象ストレージシャードが利用できません。' }
      }
      const stats = await shardDb
        .prepare(
          'SELECT COALESCE(SUM(LENGTH(data)), 0) AS total_bytes FROM audio_asset_chunks WHERE asset_id = ? AND chunk_index != ?',
        )
        .bind(assetId, chunkIndex)
        .first<{ total_bytes: number }>()
      otherChunksBytes = Number(stats?.total_bytes ?? 0)
    }
  }

  const nextAssetBytes = otherChunksBytes + data.byteLength
  const quotaErr = await checkQuotaForAddition(env, userId, assetId, nextAssetBytes, backend)
  if (quotaErr) {
    return quotaErr
  }

  if (!existing) {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO audio_assets
       (asset_id, owner_id, mime_type, sample_rate, duration_sec, byte_length, chunk_count, storage_backend, peaks_json, created_at)
       VALUES (?, ?, 'audio/wav', 44100, 0, 0, 0, ?, '[]', ?)`,
    )
      .bind(assetId, userId, backend, now)
      .run()

    const verifyRow = await env.DB.prepare(
      'SELECT owner_id, storage_backend FROM audio_assets WHERE asset_id = ?',
    )
      .bind(assetId)
      .first<{ owner_id: string; storage_backend: string }>()
    if (!verifyRow || verifyRow.owner_id !== userId) {
      return { ok: false, status: 403, error: 'このアセットへの書き込み権限がありません。' }
    }
    if (verifyRow.storage_backend === 'r2' && env.AUDIO_BUCKET) {
      backend = 'r2'
    } else if (isD1ShardBackend(verifyRow.storage_backend)) {
      backend = verifyRow.storage_backend
    }
  }

  if (backend === 'r2' && env.AUDIO_BUCKET) {
    await env.AUDIO_BUCKET.put(r2ChunkKey(assetId, chunkIndex), data)
  } else {
    const shardDb = resolveD1ShardDb(env, backend)
    if (!shardDb) {
      return { ok: false, status: 503, error: '対象ストレージシャードが利用できません。' }
    }
    await shardDb
      .prepare(
        'INSERT OR REPLACE INTO audio_asset_chunks (asset_id, chunk_index, data) VALUES (?, ?, ?)',
      )
      .bind(assetId, chunkIndex, data)
      .run()
  }

  // Persist real chunk byte total immediately so incomplete uploads count against quota
  await env.DB.prepare(
    'UPDATE audio_assets SET byte_length = ? WHERE asset_id = ? AND owner_id = ?',
  )
    .bind(nextAssetBytes, assetId, userId)
    .run()

  return { ok: true, storageBackend: backend }
}

export interface CompleteAssetParams {
  readonly mimeType: string
  readonly sampleRate: number
  readonly durationSec: number
  readonly byteLength: number
  readonly chunkCount: number
  readonly peaks: readonly number[]
}

export async function completeAssetUpload(
  env: Env,
  userId: string,
  assetId: string,
  params: CompleteAssetParams,
): Promise<{ readonly ok: true; readonly storageBackend: StorageBackend } | StorageOpError> {
  const normalizedMimeType = normalizeAllowedAudioMimeType(params.mimeType)
  if (!normalizedMimeType) {
    return {
      ok: false,
      status: 400,
      error: '許可されていない音声 MIME タイプです。',
    }
  }
  if (
    !Number.isInteger(params.chunkCount) ||
    params.chunkCount < 1 ||
    params.chunkCount > MAX_CHUNKS_PER_ASSET
  ) {
    return { ok: false, status: 400, error: 'Invalid chunkCount' }
  }
  if (
    !Number.isInteger(params.byteLength) ||
    params.byteLength < 1 ||
    params.byteLength > MAX_ASSET_BYTES
  ) {
    return {
      ok: false,
      status: 413,
      error: '音声アセットのサイズ上限（100 MiB）を超えています。',
    }
  }

  const existing = await env.DB.prepare(
    'SELECT owner_id, storage_backend FROM audio_assets WHERE asset_id = ?',
  )
    .bind(assetId)
    .first<{ owner_id: string; storage_backend: string }>()

  if (!existing) {
    return { ok: false, status: 404, error: 'アセットのチャンクが見つかりません。' }
  }
  if (existing.owner_id !== userId) {
    return { ok: false, status: 403, error: 'このアセットを確定する権限がありません。' }
  }

  let backend: StorageBackend
  if (existing.storage_backend === 'r2') {
    if (!env.AUDIO_BUCKET) {
      return { ok: false, status: 503, error: 'R2 ストレージが利用できません。' }
    }
    backend = 'r2'
  } else if (isD1ShardBackend(existing.storage_backend)) {
    if (!resolveD1ShardDb(env, existing.storage_backend)) {
      return { ok: false, status: 503, error: '対象ストレージシャードが利用できません。' }
    }
    backend = existing.storage_backend
  } else {
    return { ok: false, status: 501, error: 'このストレージバックエンドは確定未対応です。' }
  }

  const quotaErr = await checkQuotaForAddition(env, userId, assetId, params.byteLength, backend)
  if (quotaErr) {
    return quotaErr
  }

  let actualCount = 0
  let actualBytes = 0

  if (backend === 'r2' && env.AUDIO_BUCKET) {
    for (let i = 0; i < params.chunkCount; i += 1) {
      const head = await env.AUDIO_BUCKET.head(r2ChunkKey(assetId, i))
      if (!head) {
        return { ok: false, status: 400, error: `Missing chunk ${i}` }
      }
      actualCount += 1
      actualBytes += head.size
    }
  } else {
    const shardDb = resolveD1ShardDb(env, backend)
    if (!shardDb) {
      return { ok: false, status: 503, error: '対象ストレージシャードが利用できません。' }
    }
    const stats = await shardDb
      .prepare(
        'SELECT COUNT(*) AS cnt, COALESCE(SUM(LENGTH(data)), 0) AS total_bytes FROM audio_asset_chunks WHERE asset_id = ? AND chunk_index >= 0 AND chunk_index < ?',
      )
      .bind(assetId, params.chunkCount)
      .first<{ cnt: number; total_bytes: number }>()
    actualCount = Number(stats?.cnt ?? 0)
    actualBytes = Number(stats?.total_bytes ?? 0)
  }

  if (actualCount !== params.chunkCount || actualBytes !== params.byteLength) {
    return {
      ok: false,
      status: 400,
      error: `チャンク検証に失敗しました（expected ${params.chunkCount} chunks / ${params.byteLength} bytes, got ${actualCount} / ${actualBytes}）`,
    }
  }

  const safePeaks = params.peaks
    .slice(0, 2048)
    .map((val) => (typeof val === 'number' && Number.isFinite(val) ? Math.min(1, Math.max(0, val)) : 0))

  await env.DB.prepare(
    `UPDATE audio_assets
     SET mime_type = ?, sample_rate = ?, duration_sec = ?, byte_length = ?, chunk_count = ?, storage_backend = ?, peaks_json = ?
     WHERE asset_id = ? AND owner_id = ?`,
  )
    .bind(
      normalizedMimeType,
      Math.round(params.sampleRate),
      params.durationSec,
      params.byteLength,
      params.chunkCount,
      backend,
      JSON.stringify(safePeaks),
      assetId,
      userId,
    )
    .run()

  return { ok: true, storageBackend: backend }
}

export function createAssetReadStream(
  env: Env,
  asset: Pick<AudioAssetRow, 'asset_id' | 'chunk_count' | 'storage_backend'>,
): ReadableStream<Uint8Array> {
  let nextIndex = 0
  const useR2 = asset.storage_backend === 'r2' && Boolean(env.AUDIO_BUCKET)
  const shardDb = useR2 ? null : resolveD1ShardDb(env, asset.storage_backend)

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (nextIndex >= asset.chunk_count) {
        controller.close()
        return
      }
      const chunkIndex = nextIndex
      nextIndex += 1

      if (useR2 && env.AUDIO_BUCKET) {
        const obj = await env.AUDIO_BUCKET.get(r2ChunkKey(asset.asset_id, chunkIndex))
        if (!obj) {
          controller.error(new Error(`Missing R2 chunk ${chunkIndex}`))
          return
        }
        const bytes = new Uint8Array(await obj.arrayBuffer())
        controller.enqueue(bytes)
        return
      }

      if (!shardDb) {
        controller.error(new Error(`Unavailable shard DB for backend ${asset.storage_backend}`))
        return
      }

      const row = await shardDb
        .prepare('SELECT data FROM audio_asset_chunks WHERE asset_id = ? AND chunk_index = ?')
        .bind(asset.asset_id, chunkIndex)
        .first<{ data: unknown }>()

      if (!row || row.data === null || row.data === undefined) {
        controller.error(new Error(`Missing D1 chunk ${chunkIndex} on ${asset.storage_backend}`))
        return
      }
      controller.enqueue(toUint8Array(row.data))
    },
  })
}

export async function deleteAssetAndChunks(
  env: Env,
  asset: Pick<AudioAssetRow, 'asset_id' | 'chunk_count' | 'storage_backend'>,
): Promise<void> {
  // Delete chunk payloads first so any transient shard failure leaves metadata intact for future GC retry
  if (asset.storage_backend === 'r2' && env.AUDIO_BUCKET) {
    if (asset.chunk_count > 0) {
      const keys: string[] = []
      for (let i = 0; i < asset.chunk_count; i += 1) {
        keys.push(r2ChunkKey(asset.asset_id, i))
      }
      await env.AUDIO_BUCKET.delete(keys)
    } else {
      const listed = await env.AUDIO_BUCKET.list({ prefix: `chunks/${asset.asset_id}/` })
      if (listed.objects.length > 0) {
        await env.AUDIO_BUCKET.delete(listed.objects.map((o) => o.key))
      }
    }
  } else if (isD1ShardBackend(asset.storage_backend)) {
    const shardDb = resolveD1ShardDb(env, asset.storage_backend)
    if (shardDb) {
      await shardDb
        .prepare('DELETE FROM audio_asset_chunks WHERE asset_id = ?')
        .bind(asset.asset_id)
        .run()
    }
  }

  await env.DB.prepare('DELETE FROM audio_assets WHERE asset_id = ?')
    .bind(asset.asset_id)
    .run()
}

export async function getCloudStorageUsage(
  env: Env,
  userId: string,
  now: number = Date.now(),
): Promise<CloudStorageUsageReport> {
  await ensureProjectAudioAssetsBackfilled(env)

  const usageByBackend = await getUsageByBackendMap(env)
  const boundShards = getBoundD1Shards(env)

  const activeShards: StorageShardUsage[] = env.AUDIO_BUCKET
    ? [
        {
          backend: 'r2',
          usedBytes: usageByBackend.get('r2') ?? 0,
          limitBytes: R2_STORAGE_LIMIT_HINT_BYTES,
        },
        ...boundShards
          .filter((shard) => (usageByBackend.get(shard.backend) ?? 0) > 0)
          .map((shard) => ({
            backend: shard.backend,
            usedBytes: usageByBackend.get(shard.backend) ?? 0,
            limitBytes: MAX_SINGLE_DB_BYTES,
          })),
      ]
    : boundShards.map((shard) => ({
        backend: shard.backend,
        usedBytes: usageByBackend.get(shard.backend) ?? 0,
        limitBytes: MAX_SINGLE_DB_BYTES,
      }))

  const totalUsedBytes = activeShards.reduce((sum, shard) => sum + shard.usedBytes, 0)
  const totalLimitBytes = activeShards.reduce((sum, shard) => sum + shard.limitBytes, 0)
  const userLimitBytes = getEffectiveUserLimitBytes(env)

  const [{ results: projectUsageRows }, { results: userAssets }] = await Promise.all([
    env.DB.prepare(
      `SELECT p.id AS project_id,
              p.title,
              COUNT(paa.asset_id) AS asset_count,
              COALESCE(SUM(COALESCE(aa.byte_length, 0)), 0) AS bytes
       FROM projects p
       LEFT JOIN project_audio_assets paa ON paa.project_id = p.id
       LEFT JOIN audio_assets aa ON aa.asset_id = paa.asset_id
       WHERE p.owner_id = ? AND p.deleted_at IS NULL
       GROUP BY p.id, p.title
       ORDER BY p.updated_at DESC`,
    )
      .bind(userId)
      .all<{ project_id: string; title: string; asset_count: number; bytes: number }>(),
    env.DB.prepare(
      `SELECT aa.asset_id,
              aa.byte_length,
              aa.created_at,
              CASE WHEN EXISTS (
                SELECT 1
                FROM project_audio_assets paa
                JOIN projects p ON p.id = paa.project_id
                WHERE paa.asset_id = aa.asset_id AND p.deleted_at IS NULL
              ) OR EXISTS (
                SELECT 1
                FROM commit_audio_assets caa
                JOIN song_commits sc ON sc.id = caa.commit_id
                JOIN projects rp ON rp.id = sc.repo_project_id
                WHERE caa.asset_id = aa.asset_id AND rp.deleted_at IS NULL
              ) THEN 1 ELSE 0 END AS is_referenced
       FROM audio_assets aa
       WHERE aa.owner_id = ?`,
    )
      .bind(userId)
      .all<{
        asset_id: string
        byte_length: number
        created_at: number
        is_referenced: number
      }>(),
  ])

  let userUsedBytes = 0
  let orphanCount = 0
  let orphanBytes = 0

  for (const asset of userAssets ?? []) {
    const bytes = Number(asset.byte_length ?? 0)
    userUsedBytes += bytes
    if (asset.is_referenced !== 1 && now - asset.created_at >= CLOUD_GC_GRACE_MS) {
      orphanCount += 1
      orphanBytes += bytes
    }
  }

  const projectUsage: ProjectStorageUsage[] = (projectUsageRows ?? []).map((row) => ({
    projectId: row.project_id,
    title: row.title,
    assetCount: Number(row.asset_count ?? 0),
    bytes: Number(row.bytes ?? 0),
  }))

  return {
    activeShards,
    totalUsedBytes,
    totalLimitBytes,
    userUsedBytes,
    userLimitBytes,
    projectUsage,
    orphanCount,
    orphanBytes,
    externalProviders: EXTERNAL_PROVIDERS,
  }
}

export async function runCloudStorageGc(
  env: Env,
  userId: string,
  options?: RunCloudStorageGcOptions,
): Promise<CloudStorageGcReport> {
  await ensureProjectAudioAssetsBackfilled(env)

  const now = options?.now ?? Date.now()
  const effectiveGraceMs = options?.forceImmediate
    ? 0
    : options?.graceMs !== undefined && Number.isFinite(options.graceMs)
      ? Math.max(0, options.graceMs)
      : CLOUD_GC_GRACE_MS

  const { results: unreferencedAssets } = await env.DB.prepare(
    `SELECT aa.asset_id, aa.byte_length, aa.chunk_count, aa.storage_backend, aa.created_at
     FROM audio_assets aa
     WHERE aa.owner_id = ?
       AND NOT EXISTS (
         SELECT 1
         FROM project_audio_assets paa
         JOIN projects p ON p.id = paa.project_id
         WHERE paa.asset_id = aa.asset_id AND p.deleted_at IS NULL
       )
       AND NOT EXISTS (
         SELECT 1
         FROM commit_audio_assets caa
         JOIN song_commits sc ON sc.id = caa.commit_id
         JOIN projects rp ON rp.id = sc.repo_project_id
         WHERE caa.asset_id = aa.asset_id AND rp.deleted_at IS NULL
       )`,
  )
    .bind(userId)
    .all<
      Pick<
        AudioAssetRow,
        'asset_id' | 'byte_length' | 'chunk_count' | 'storage_backend' | 'created_at'
      >
    >()

  let deletedAssets = 0
  let freedBytes = 0

  for (const asset of unreferencedAssets ?? []) {
    if (options?.candidateAssetIds && !options.candidateAssetIds.has(asset.asset_id)) {
      continue
    }
    if (effectiveGraceMs > 0 && now - asset.created_at < effectiveGraceMs) {
      continue
    }
    await deleteAssetAndChunks(env, asset)
    deletedAssets += 1
    freedBytes += Number(asset.byte_length ?? 0)
  }

  return {
    ok: true,
    deletedAssets,
    freedBytes,
  }
}
