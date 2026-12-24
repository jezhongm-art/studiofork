import type { Env } from '../env.ts'

export const MAX_CHUNK_BYTES = 524_288 as const // 512 KiB
export const MAX_CHUNKS_PER_ASSET = 40 as const
export const MAX_ASSET_BYTES = MAX_CHUNK_BYTES * MAX_CHUNKS_PER_ASSET // 20 MiB
export const MAX_USER_STORAGE_BYTES = 100 * 1024 * 1024 // 100 MiB
export const MAX_TOTAL_DB_BYTES = 380 * 1024 * 1024 // 380 MiB (safe ceiling for 500 MB D1 Free)

export type StorageBackend = 'd1' | 'r2'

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

export function getStorageBackend(env: Env): StorageBackend {
  return env.AUDIO_BUCKET ? 'r2' : 'd1'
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
      error: '音声アセットのサイズ上限（20 MiB）を超えています。',
    }
  }

  const userSumRow = await env.DB.prepare(
    'SELECT COALESCE(SUM(byte_length), 0) AS total FROM audio_assets WHERE owner_id = ? AND asset_id != ?',
  )
    .bind(userId, excludeAssetId)
    .first<{ total: number }>()

  const currentUserBytes = Number(userSumRow?.total ?? 0)
  if (currentUserBytes + incomingBytes > MAX_USER_STORAGE_BYTES) {
    return {
      ok: false,
      status: 507,
      error: 'ユーザーあたりのクラウド音声容量上限（100 MiB）を超えています。',
    }
  }

  if (backend === 'd1') {
    const totalSumRow = await env.DB.prepare(
      "SELECT COALESCE(SUM(byte_length), 0) AS total FROM audio_assets WHERE storage_backend = 'd1' AND asset_id != ?",
    )
      .bind(excludeAssetId)
      .first<{ total: number }>()

    const currentDbBytes = Number(totalSumRow?.total ?? 0)
    if (currentDbBytes + incomingBytes > MAX_TOTAL_DB_BYTES) {
      return {
        ok: false,
        status: 507,
        error: 'クラウドストレージ全体容量上限（380 MiB）に達しています。',
      }
    }
  }

  return null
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

  const backend = getStorageBackend(env)
  const existing = await env.DB.prepare(
    'SELECT owner_id, byte_length FROM audio_assets WHERE asset_id = ?',
  )
    .bind(assetId)
    .first<{ owner_id: string; byte_length: number }>()

  if (existing && existing.owner_id !== userId) {
    return { ok: false, status: 403, error: 'このアセットへの書き込み権限がありません。' }
  }

  const quotaErr = await checkQuotaForAddition(
    env,
    userId,
    assetId,
    (existing?.byte_length ?? 0) + data.byteLength,
    backend,
  )
  if (quotaErr) {
    return quotaErr
  }

  if (!existing) {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO audio_assets
       (asset_id, owner_id, mime_type, sample_rate, duration_sec, byte_length, chunk_count, storage_backend, peaks_json, created_at)
       VALUES (?, ?, 'audio/wav', 44100, 0, 0, 0, ?, '[]', ?)`,
    )
      .bind(assetId, userId, backend, Date.now())
      .run()

    const verifyOwner = await env.DB.prepare(
      'SELECT owner_id FROM audio_assets WHERE asset_id = ?',
    )
      .bind(assetId)
      .first<{ owner_id: string }>()
    if (!verifyOwner || verifyOwner.owner_id !== userId) {
      return { ok: false, status: 403, error: 'このアセットへの書き込み権限がありません。' }
    }
  }

  if (backend === 'r2' && env.AUDIO_BUCKET) {
    await env.AUDIO_BUCKET.put(r2ChunkKey(assetId, chunkIndex), data)
  } else {
    await env.DB.prepare(
      'INSERT OR REPLACE INTO audio_asset_chunks (asset_id, chunk_index, data) VALUES (?, ?, ?)',
    )
      .bind(assetId, chunkIndex, data)
      .run()
  }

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
      error: '音声アセットのサイズ上限（20 MiB）を超えています。',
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

  const backend: StorageBackend =
    existing.storage_backend === 'r2' && env.AUDIO_BUCKET ? 'r2' : 'd1'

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
    const stats = await env.DB.prepare(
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
      params.mimeType || 'audio/wav',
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

      const row = await env.DB.prepare(
        'SELECT data FROM audio_asset_chunks WHERE asset_id = ? AND chunk_index = ?',
      )
        .bind(asset.asset_id, chunkIndex)
        .first<{ data: unknown }>()

      if (!row || row.data === null || row.data === undefined) {
        controller.error(new Error(`Missing D1 chunk ${chunkIndex}`))
        return
      }
      controller.enqueue(toUint8Array(row.data))
    },
  })
}
