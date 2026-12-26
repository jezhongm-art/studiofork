import { MAX_SINGLE_DB_BYTES, R2_STORAGE_LIMIT_HINT_BYTES } from '../domain/storageQuota.ts'

export type ExternalStorageProviderId =
  | 'cloudflare-d1-sharded'
  | 'cloudflare-r2'
  | 'google-drive-byos'

export interface ExternalStorageProviderDescriptor {
  readonly id: ExternalStorageProviderId
  readonly label: string
  readonly status: 'active' | 'available' | 'planned'
  readonly configured: boolean
  readonly maxBytesHint: number | null
}

export interface ExternalAssetUploadMetadata {
  readonly mimeType: string
  readonly sampleRate: number
  readonly durationSec: number
}

/**
 * Thin contract reserved for Bring-Your-Own-Storage (BYOS) providers such as Google Drive.
 */
export interface ExternalAssetStoragePort {
  readonly providerId: ExternalStorageProviderId
  isConfigured(): boolean
  uploadAsset(
    assetId: string,
    blob: Blob,
    metadata: ExternalAssetUploadMetadata,
  ): Promise<{ readonly remoteRef: string; readonly byteLength: number }>
  downloadAsset(remoteRef: string): Promise<Blob | null>
  deleteAsset(remoteRef: string): Promise<void>
}

export function getAvailableStorageProviders(options?: {
  readonly hasR2?: boolean
  readonly activeD1Shards?: number
}): readonly ExternalStorageProviderDescriptor[] {
  const hasR2 = Boolean(options?.hasR2)
  const shardCount = Math.max(
    1,
    Math.floor(
      options?.activeD1Shards !== undefined && Number.isFinite(options.activeD1Shards)
        ? options.activeD1Shards
        : 1,
    ),
  )

  return [
    {
      id: 'cloudflare-d1-sharded',
      label: `Cloudflare D1 Sharded (${shardCount} DB)`,
      status: hasR2 ? 'available' : 'active',
      configured: !hasR2,
      maxBytesHint: shardCount * MAX_SINGLE_DB_BYTES,
    },
    {
      id: 'cloudflare-r2',
      label: 'Cloudflare R2 (10 GB Free)',
      status: hasR2 ? 'active' : 'available',
      configured: hasR2,
      maxBytesHint: R2_STORAGE_LIMIT_HINT_BYTES,
    },
    {
      id: 'google-drive-byos',
      label: 'Google Drive (15 GB / 将来拡張)',
      status: 'planned',
      configured: false,
      maxBytesHint: 15 * 1024 * 1024 * 1024,
    },
  ]
}
