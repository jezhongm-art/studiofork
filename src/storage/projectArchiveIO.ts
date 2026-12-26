import { downloadRecordingAsset } from '../cloud/cloudClient.ts'
import {
  packProjectArchive,
  unpackProjectArchive,
  type ArchiveAssetInput,
} from '../domain/projectArchive.ts'
import type { Project, RecordingAssetRecord } from '../types/studio.ts'
import { collectReferencedAssetIds, REC_ASSET_PREFIX } from './assetGc.ts'
import { getAssetStore } from './assetStore.ts'

function sanitizeArchiveFileName(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 60)
  return `${cleaned || 'studiofork-project'}.studiofork`
}

function uint8ToArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(copy).set(bytes)
  return copy
}

export interface ExportArchiveResult {
  readonly filename: string
  readonly byteLength: number
  readonly assetCount: number
}

/**
 * Bundle a project and all referenced `asset:rec:*` recordings (fetching missing ones
 * on demand from cloud) into a `.studiofork` file and trigger browser download.
 */
export async function exportProjectArchiveFile(
  project: Project,
): Promise<ExportArchiveResult> {
  const assetStore = getAssetStore()
  const referenced = collectReferencedAssetIds({ [project.id]: project })
  const recAssetIds = [...referenced].filter((id) => id.startsWith(REC_ASSET_PREFIX))

  const archiveAssets: ArchiveAssetInput[] = []
  for (const assetId of recAssetIds) {
    let record: RecordingAssetRecord | null =
      (await assetStore.getRecordingRecord?.(assetId)) ?? null
    if (!record) {
      record = await downloadRecordingAsset(assetId)
      if (!record) {
        throw new Error(
          `録音データ（${assetId}）を取得できませんでした。ログイン・オンライン状態を確認してから再試行してください。`,
        )
      }
      // Best-effort cache into IndexedDB
      if (assetStore.putRecording) {
        try {
          assetStore.markPendingAsset?.(assetId)
          await assetStore.putRecording(record)
        } catch {
          // Non-fatal during archive export
        } finally {
          assetStore.unmarkPendingAsset?.(assetId)
        }
      }
    }

    const arrayBuf = await record.wavBlob.arrayBuffer()
    archiveAssets.push({
      assetId: record.assetId,
      mimeType: record.wavBlob.type || 'audio/wav',
      sampleRate: record.sampleRate,
      durationSec: record.durationSec,
      peaks: record.peaks,
      createdAt: record.createdAt,
      bytes: new Uint8Array(arrayBuf),
    })
  }

  const packed = packProjectArchive(project, archiveAssets, Date.now())
  const filename = sanitizeArchiveFileName(project.title)
  const blob = new Blob([uint8ToArrayBuffer(packed)], {
    type: 'application/octet-stream',
  })

  const url = URL.createObjectURL(blob)
  try {
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.rel = 'noopener'
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
  } finally {
    window.setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 1000)
  }

  return {
    filename,
    byteLength: packed.byteLength,
    assetCount: archiveAssets.length,
  }
}

export interface ImportArchiveCallbacks {
  readonly importArchivedProject: (project: Project) => void
  readonly deleteProject?: (projectId: string) => boolean
  readonly flushNow: () => Promise<{
    readonly ok: boolean
    readonly errorCode?: 'quota' | 'security' | 'readonly' | 'unknown'
  }>
}

export interface ImportArchiveResult {
  readonly project: Project
  readonly assetCount: number
}

/**
 * Restore a `.studiofork` archive using Write-Ahead persistence:
 * markPendingAsset -> putRecording -> importArchivedProject -> flushNow
 * with compensating cleanup on any failure.
 */
export async function importProjectArchiveFile(
  file: File,
  callbacks: ImportArchiveCallbacks,
): Promise<ImportArchiveResult> {
  const rawBuffer = await file.arrayBuffer()
  const bytes = new Uint8Array(rawBuffer)

  const assetStore = getAssetStore()
  const existingMetas = (await assetStore.listRecordingMeta?.()) ?? []
  const existingAssetIds = new Set(existingMetas.map((meta) => meta.assetId))

  const unpacked = unpackProjectArchive(bytes, {
    existingAssetIds,
    now: Date.now(),
  })

  if (unpacked.assets.length > 0 && !assetStore.putRecording) {
    throw new Error('このブラウザでは録音アセットを IndexedDB へ復元できません。')
  }

  const pendingIds: string[] = []
  const writtenIds: string[] = []
  let projectInserted = false

  try {
    for (const asset of unpacked.assets) {
      pendingIds.push(asset.assetId)
      assetStore.markPendingAsset?.(asset.assetId)
    }

    for (const asset of unpacked.assets) {
      const wavBlob = new Blob([uint8ToArrayBuffer(asset.bytes)], {
        type: asset.mimeType || 'audio/wav',
      })
      await assetStore.putRecording!({
        assetId: asset.assetId,
        wavBlob,
        peaks: asset.peaks,
        durationSec: asset.durationSec,
        sampleRate: asset.sampleRate,
        byteLength: wavBlob.size,
        createdAt: asset.createdAt,
      })
      writtenIds.push(asset.assetId)
    }

    callbacks.importArchivedProject(unpacked.project)
    projectInserted = true

    const flushed = await callbacks.flushNow()
    if (!flushed.ok) {
      throw new Error(
        flushed.errorCode === 'quota'
          ? 'ブラウザの保存容量上限に達したため復元できませんでした。'
          : '復元したプロジェクトの保存に失敗しました。',
      )
    }

    return {
      project: unpacked.project,
      assetCount: unpacked.assets.length,
    }
  } catch (error) {
    if (projectInserted) {
      callbacks.deleteProject?.(unpacked.project.id)
    }
    for (const assetId of writtenIds) {
      try {
        await assetStore.deleteRecording?.(assetId)
      } catch {
        // Ignore cleanup failure during rollback
      }
    }
    throw error
  } finally {
    for (const assetId of pendingIds) {
      assetStore.unmarkPendingAsset?.(assetId)
    }
  }
}
