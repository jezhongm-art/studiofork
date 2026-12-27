export const MAX_SINGLE_DB_BYTES = 450 * 1024 * 1024 // 450 MiB (safe ceiling for 500 MB D1 Free)
export const USER_STORAGE_PER_SHARD_BYTES = 450 * 1024 * 1024 // 450 MiB per active shard
export const MAX_USER_STORAGE_CAP_BYTES = 4500 * 1024 * 1024 // 4.5 GiB per-user cap (10 shards)
export const CLOUD_GC_GRACE_MS = 5 * 60 * 1000 // 5 minutes
export const R2_STORAGE_LIMIT_HINT_BYTES = 10 * 1024 * 1024 * 1024 // 10 GiB (R2 Free tier hint)

export const D1_SHARD_BACKENDS = [
  'd1',
  'd1:shard_1',
  'd1:shard_2',
  'd1:shard_3',
  'd1:shard_4',
  'd1:shard_5',
  'd1:shard_6',
  'd1:shard_7',
  'd1:shard_8',
  'd1:shard_9',
] as const

export type D1ShardBackend = (typeof D1_SHARD_BACKENDS)[number]
export type StorageBackend = D1ShardBackend | 'r2' | 'gdrive'

const D1_SHARD_SET: ReadonlySet<string> = new Set(D1_SHARD_BACKENDS)
const REC_ASSET_ID_GLOBAL_PATTERN = /asset:rec:[a-zA-Z0-9_-]{4,80}/g

export interface ShardUsageEntry {
  readonly backend: D1ShardBackend
  readonly usedBytes: number
  readonly limitBytes?: number
}

export type SelectShardResult =
  | {
      readonly ok: true
      readonly backend: D1ShardBackend
      readonly remainingBytes: number
    }
  | {
      readonly ok: false
      readonly status: 507
      readonly error: string
    }

export function isD1ShardBackend(value: string): value is D1ShardBackend {
  return D1_SHARD_SET.has(value)
}

export function computeUserStorageLimitBytes(activeShardCount: number): number {
  const safeCount = Math.max(
    1,
    Math.floor(Number.isFinite(activeShardCount) ? activeShardCount : 1),
  )
  return Math.min(MAX_USER_STORAGE_CAP_BYTES, safeCount * USER_STORAGE_PER_SHARD_BYTES)
}

/**
 * Pick the bound D1 shard with the largest remaining free space where
 * `usedBytes + incomingBytes <= limitBytes` (default 450 MiB).
 */
export function selectBestD1Shard(
  shards: readonly ShardUsageEntry[],
  incomingBytes: number,
  maxSingleDbBytes: number = MAX_SINGLE_DB_BYTES,
): SelectShardResult {
  const safeIncoming = Math.max(0, Number.isFinite(incomingBytes) ? incomingBytes : 0)
  const defaultLimit = Math.max(
    0,
    Number.isFinite(maxSingleDbBytes) ? maxSingleDbBytes : MAX_SINGLE_DB_BYTES,
  )

  let bestBackend: D1ShardBackend | null = null
  let bestFreeAfter = -1

  for (const shard of shards) {
    const limit =
      shard.limitBytes !== undefined && Number.isFinite(shard.limitBytes)
        ? Math.max(0, shard.limitBytes)
        : defaultLimit
    const used = Math.max(0, Number.isFinite(shard.usedBytes) ? shard.usedBytes : 0)
    const freeAfter = limit - (used + safeIncoming)
    if (freeAfter < 0) {
      continue
    }
    if (freeAfter > bestFreeAfter) {
      bestFreeAfter = freeAfter
      bestBackend = shard.backend
    }
  }

  if (!bestBackend) {
    return {
      ok: false,
      status: 507,
      error: 'クラウドストレージ全体容量上限に達しています。不要なプロジェクトや音声を削除してください。',
    }
  }

  return {
    ok: true,
    backend: bestBackend,
    remainingBytes: bestFreeAfter,
  }
}

/**
 * Extract referenced `asset:rec:*` IDs from a project's `payload_json`.
 * Walks `tracks[].clips[].assetId` on valid JSON, and falls back to regex scanning
 * on malformed JSON so GC never deletes an asset referenced by a corrupt payload.
 */
export function extractReferencedRecAssetIdsFromPayloadJson(payloadJson: string): Set<string> {
  const ids = new Set<string>()
  if (!payloadJson) {
    return ids
  }
  try {
    const parsed = JSON.parse(payloadJson) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const tracks = (parsed as { tracks?: unknown }).tracks
      if (Array.isArray(tracks)) {
        for (const track of tracks) {
          if (!track || typeof track !== 'object') continue
          const clips = (track as { clips?: unknown }).clips
          if (!Array.isArray(clips)) continue
          for (const clip of clips) {
            if (!clip || typeof clip !== 'object') continue
            const assetId = (clip as { assetId?: unknown }).assetId
            if (typeof assetId === 'string' && assetId.startsWith('asset:rec:')) {
              ids.add(assetId)
            }
          }
        }
        return ids
      }
    }
  } catch {
    // Fallback to regex scan on malformed JSON to avoid false-positive GC deletion
  }

  const matches = payloadJson.match(REC_ASSET_ID_GLOBAL_PATTERN)
  if (matches) {
    for (const match of matches) {
      ids.add(match)
    }
  }
  return ids
}
