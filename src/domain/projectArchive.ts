import { REC_ASSET_PREFIX } from '../storage/assetGc.ts'
import { sanitizeProject } from '../storage/projectStore.ts'
import type { Project } from '../types/studio.ts'
import { createId } from './uuid.ts'

export const ARCHIVE_MAGIC = 'SFBK' as const
export const ARCHIVE_VERSION = 1 as const
export const ARCHIVE_HEADER_FIXED_BYTES = 10 as const // 4B magic + 2B version + 4B headerLen

const MAGIC_BYTES = [0x53, 0x46, 0x42, 0x4b] as const // "SFBK"
const MAX_MANIFEST_BYTES = 16 * 1024 * 1024 // 16 MiB safety cap for JSON header

export interface ArchiveAssetInput {
  readonly assetId: string
  readonly mimeType: string
  readonly sampleRate: number
  readonly durationSec: number
  readonly peaks: readonly number[]
  readonly createdAt: number
  readonly bytes: Uint8Array
}

export interface UnpackedArchiveAsset {
  readonly assetId: string
  readonly mimeType: string
  readonly sampleRate: number
  readonly durationSec: number
  readonly peaks: readonly number[]
  readonly createdAt: number
  readonly bytes: Uint8Array
}

export interface ArchiveAssetManifestEntry {
  readonly assetId: string
  readonly mimeType: string
  readonly sampleRate: number
  readonly durationSec: number
  readonly peaks: readonly number[]
  readonly createdAt: number
  readonly byteOffset: number
  readonly byteLength: number
}

export interface ProjectArchiveManifest {
  readonly format: 'studiofork-archive'
  readonly version: typeof ARCHIVE_VERSION
  readonly exportedAt: number
  readonly project: Project
  readonly assets: readonly ArchiveAssetManifestEntry[]
}

export interface UnpackProjectArchiveOptions {
  readonly idFactory?: () => string
  readonly now?: number
  readonly existingAssetIds?: ReadonlySet<string>
}

export interface UnpackProjectArchiveResult {
  readonly project: Project
  readonly assets: readonly UnpackedArchiveAsset[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function sanitizePeaks(raw: unknown): readonly number[] {
  if (!Array.isArray(raw)) {
    return []
  }
  const out: number[] = []
  for (let i = 0; i < raw.length && i < 4096; i++) {
    const val = raw[i]
    if (typeof val === 'number' && Number.isFinite(val)) {
      out.push(Math.min(1, Math.max(0, val)))
    }
  }
  return out
}

function remapProjectAssetIds(
  project: Project,
  assetIdMap: ReadonlyMap<string, string>,
): Project {
  if (assetIdMap.size === 0) {
    return project
  }
  return {
    ...project,
    tracks: project.tracks.map((track) => ({
      ...track,
      clips: track.clips.map((clip) => {
        if (!clip.assetId) return clip
        const mapped = assetIdMap.get(clip.assetId)
        return mapped ? { ...clip, assetId: mapped } : clip
      }),
    })),
  }
}

/**
 * Pack a Project and its binary recording assets into a single `.studiofork` container.
 * Format: "SFBK" (4B) + uint16 LE version (1) + uint32 LE headerLen + UTF-8 JSON manifest + concatenated asset payloads.
 */
export function packProjectArchive(
  project: Project,
  assets: readonly ArchiveAssetInput[],
  exportedAt: number = Date.now(),
): Uint8Array {
  const seenIds = new Set<string>()
  const manifestAssets: ArchiveAssetManifestEntry[] = []
  const orderedBlobs: Uint8Array[] = []
  let payloadOffset = 0

  for (const asset of assets) {
    if (!asset.assetId || seenIds.has(asset.assetId)) {
      continue
    }
    seenIds.add(asset.assetId)
    const byteLength = asset.bytes.byteLength
    manifestAssets.push({
      assetId: asset.assetId,
      mimeType: asset.mimeType || 'audio/wav',
      sampleRate:
        Number.isFinite(asset.sampleRate) && asset.sampleRate > 0 ? asset.sampleRate : 44_100,
      durationSec:
        Number.isFinite(asset.durationSec) && asset.durationSec > 0 ? asset.durationSec : 0.1,
      peaks: sanitizePeaks(asset.peaks),
      createdAt: Number.isFinite(asset.createdAt) ? asset.createdAt : exportedAt,
      byteOffset: payloadOffset,
      byteLength,
    })
    orderedBlobs.push(asset.bytes)
    payloadOffset += byteLength
  }

  const manifest: ProjectArchiveManifest = {
    format: 'studiofork-archive',
    version: ARCHIVE_VERSION,
    exportedAt: Number.isFinite(exportedAt) ? exportedAt : Date.now(),
    project,
    assets: manifestAssets,
  }

  const encoder = new TextEncoder()
  const headerBytes = encoder.encode(JSON.stringify(manifest))
  const totalBytes = ARCHIVE_HEADER_FIXED_BYTES + headerBytes.byteLength + payloadOffset

  const out = new Uint8Array(totalBytes)
  const view = new DataView(out.buffer, out.byteOffset, out.byteLength)

  out[0] = MAGIC_BYTES[0]
  out[1] = MAGIC_BYTES[1]
  out[2] = MAGIC_BYTES[2]
  out[3] = MAGIC_BYTES[3]
  view.setUint16(4, ARCHIVE_VERSION, true)
  view.setUint32(6, headerBytes.byteLength, true)
  out.set(headerBytes, ARCHIVE_HEADER_FIXED_BYTES)

  let writePos = ARCHIVE_HEADER_FIXED_BYTES + headerBytes.byteLength
  for (const blob of orderedBlobs) {
    out.set(blob, writePos)
    writePos += blob.byteLength
  }

  return out
}

/**
 * Strictly validate and unpack a `.studiofork` binary archive.
 * Restored projects receive a fresh project ID, `isSeedDemo: false`, and `syncMode: 'local'`
 * so restored projects never consume cloud storage unexpectedly.
 */
export function unpackProjectArchive(
  bytes: Uint8Array,
  options?: UnpackProjectArchiveOptions,
): UnpackProjectArchiveResult {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < ARCHIVE_HEADER_FIXED_BYTES) {
    throw new Error('アーカイブファイルが短すぎるか破損しています。')
  }

  if (
    bytes[0] !== MAGIC_BYTES[0] ||
    bytes[1] !== MAGIC_BYTES[1] ||
    bytes[2] !== MAGIC_BYTES[2] ||
    bytes[3] !== MAGIC_BYTES[3]
  ) {
    throw new Error('StudioFork アーカイブ形式（.studiofork）ではありません。')
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const version = view.getUint16(4, true)
  if (version !== ARCHIVE_VERSION) {
    throw new Error(`未対応のアーカイブバージョン（v${version}）です。`)
  }

  const headerLen = view.getUint32(6, true)
  const payloadStart = ARCHIVE_HEADER_FIXED_BYTES + headerLen
  if (
    headerLen === 0 ||
    headerLen > MAX_MANIFEST_BYTES ||
    payloadStart > bytes.byteLength
  ) {
    throw new Error('アーカイブヘッダ長が不正です。ファイルが破損している可能性があります。')
  }

  let parsed: unknown
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true })
    const headerText = decoder.decode(bytes.subarray(ARCHIVE_HEADER_FIXED_BYTES, payloadStart))
    parsed = JSON.parse(headerText) as unknown
  } catch {
    throw new Error('アーカイブのマニフェスト JSON が破損しているため読み込めません。')
  }

  if (!isRecord(parsed)) {
    throw new Error('アーカイブのマニフェスト構造が不正です。')
  }
  if (parsed.format !== undefined && parsed.format !== 'studiofork-archive') {
    throw new Error('アーカイブ形式識別子が一致しません。')
  }
  if (!Array.isArray(parsed.assets)) {
    throw new Error('アーカイブのアセット一覧が不正です。')
  }

  const sanitizedProject = sanitizeProject(parsed.project)
  if (!sanitizedProject) {
    throw new Error('アーカイブ内のプロジェクトデータが破損しているため復元できません。')
  }

  const idFactory = options?.idFactory ?? createId
  const now = options?.now ?? Date.now()
  const existingAssetIds = options?.existingAssetIds

  const payloadTotalLength = bytes.byteLength - payloadStart
  const seenManifestIds = new Set<string>()
  const allocatedIds = new Set<string>(existingAssetIds ?? [])
  const assetIdRemap = new Map<string, string>()
  const unpackedAssets: UnpackedArchiveAsset[] = []

  for (const rawAsset of parsed.assets) {
    if (!isRecord(rawAsset)) {
      throw new Error('アーカイブ内のアセット定義が破損しています。')
    }
    const rawId = rawAsset.assetId
    if (
      typeof rawId !== 'string' ||
      rawId.length === 0 ||
      !rawId.startsWith(REC_ASSET_PREFIX) ||
      seenManifestIds.has(rawId)
    ) {
      throw new Error('アーカイブ内の録音アセット ID が不正または重複しています。')
    }
    seenManifestIds.add(rawId)

    const byteOffset = rawAsset.byteOffset
    const byteLength = rawAsset.byteLength
    if (
      typeof byteOffset !== 'number' ||
      !Number.isInteger(byteOffset) ||
      byteOffset < 0 ||
      typeof byteLength !== 'number' ||
      !Number.isInteger(byteLength) ||
      byteLength < 0 ||
      byteOffset + byteLength > payloadTotalLength
    ) {
      throw new Error('アーカイブ内の音声データ領域がファイル境界を超えています。')
    }

    const mimeType =
      typeof rawAsset.mimeType === 'string' && rawAsset.mimeType.trim().length > 0
        ? rawAsset.mimeType.trim()
        : 'audio/wav'
    const sampleRate =
      typeof rawAsset.sampleRate === 'number' &&
      Number.isFinite(rawAsset.sampleRate) &&
      rawAsset.sampleRate > 0
        ? rawAsset.sampleRate
        : 44_100
    const durationSec =
      typeof rawAsset.durationSec === 'number' &&
      Number.isFinite(rawAsset.durationSec) &&
      rawAsset.durationSec > 0
        ? rawAsset.durationSec
        : 0.1
    const createdAt =
      typeof rawAsset.createdAt === 'number' && Number.isFinite(rawAsset.createdAt)
        ? rawAsset.createdAt
        : now
    const peaks = sanitizePeaks(rawAsset.peaks)

    let targetAssetId = rawId
    if (allocatedIds.has(targetAssetId)) {
      let candidate = `${REC_ASSET_PREFIX}${idFactory()}`
      while (allocatedIds.has(candidate)) {
        candidate = `${REC_ASSET_PREFIX}${idFactory()}`
      }
      targetAssetId = candidate
      assetIdRemap.set(rawId, targetAssetId)
    }
    allocatedIds.add(targetAssetId)

    const sliceStart = payloadStart + byteOffset
    const sliceEnd = sliceStart + byteLength
    // Copy into an independent Uint8Array so callers do not retain the entire archive buffer
    const assetBytes = bytes.slice(sliceStart, sliceEnd)

    unpackedAssets.push({
      assetId: targetAssetId,
      mimeType,
      sampleRate,
      durationSec,
      peaks,
      createdAt,
      bytes: assetBytes,
    })
  }

  const remappedProject = remapProjectAssetIds(sanitizedProject, assetIdRemap)
  const restoredProject: Project = {
    ...remappedProject,
    id: idFactory(),
    isSeedDemo: false,
    syncMode: 'local',
    createdAt:
      typeof remappedProject.createdAt === 'number' && Number.isFinite(remappedProject.createdAt)
        ? remappedProject.createdAt
        : now,
    updatedAt: now,
  }

  return {
    project: restoredProject,
    assets: unpackedAssets,
  }
}
