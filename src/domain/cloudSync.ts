import { sanitizeProject } from '../storage/projectStore.ts'
import type { Project } from '../types/studio.ts'

export const DEFAULT_CLOUD_CHUNK_BYTES = 524_288 as const // 512 KiB
const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{3,24}$/

export interface CloudProjectRecord {
  readonly id: string
  readonly title: string
  readonly bpm: number
  readonly updatedAt: number
  readonly isPublic: boolean
  readonly allowFork: boolean
  readonly version: number
  readonly bandId?: string
  readonly gitRepoId?: string
  readonly gitBranchName?: string
  readonly payload: unknown
  readonly ownerUsername?: string
  readonly role?: 'owner' | 'editor'
  readonly accessSource?: 'owner' | 'collaborator' | 'band'
  readonly collaboratorCount?: number
}

export interface MergeCloudProjectsResult {
  readonly merged: Record<string, Project>
  readonly toPush: readonly Project[]
  readonly remoteChanged: boolean
}

export interface ChunkByteRange {
  readonly index: number
  readonly start: number
  readonly end: number
  readonly size: number
}

export type AuthValidationResult =
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly error: string }

export function validateUsername(raw: unknown): AuthValidationResult {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'ユーザー名は文字列で入力してください。' }
  }
  const trimmed = raw.trim()
  if (!USERNAME_PATTERN.test(trimmed)) {
    return {
      ok: false,
      error: 'ユーザー名は 3〜24 文字の英数字・アンダースコア（_）・ハイフン（-）で入力してください。',
    }
  }
  return { ok: true, value: trimmed }
}

export function validatePassword(raw: unknown): AuthValidationResult {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'パスワードは文字列で入力してください。' }
  }
  if (raw.length < 8 || raw.length > 128) {
    return {
      ok: false,
      error: 'パスワードは 8〜128 文字で入力してください。',
    }
  }
  return { ok: true, value: raw }
}

export function sliceBlobToChunkRanges(
  byteLength: number,
  chunkSize: number = DEFAULT_CLOUD_CHUNK_BYTES,
): readonly ChunkByteRange[] {
  if (!Number.isFinite(byteLength) || byteLength <= 0) {
    return []
  }
  const safeChunkSize =
    Number.isFinite(chunkSize) && chunkSize >= 1 ? Math.floor(chunkSize) : DEFAULT_CLOUD_CHUNK_BYTES
  const safeTotal = Math.floor(byteLength)
  const ranges: ChunkByteRange[] = []
  let index = 0
  for (let start = 0; start < safeTotal; start += safeChunkSize) {
    const end = Math.min(safeTotal, start + safeChunkSize)
    ranges.push({
      index,
      start,
      end,
      size: end - start,
    })
    index += 1
  }
  return ranges
}

export function mergeCloudProjects(
  local: Record<string, Project>,
  remote: readonly CloudProjectRecord[],
): MergeCloudProjectsResult {
  const merged: Record<string, Project> = { ...local }
  const toPush: Project[] = []
  const remoteMap = new Map<string, Project>()
  let remoteChanged = false

  for (const record of remote) {
    const sanitized = sanitizeProject(record.payload)
    if (!sanitized) {
      continue
    }
    const normalized: Project = {
      ...sanitized,
      id: record.id,
      updatedAt: Math.max(sanitized.updatedAt, record.updatedAt),
    }
    const existingRemote = remoteMap.get(normalized.id)
    if (!existingRemote || normalized.updatedAt > existingRemote.updatedAt) {
      remoteMap.set(normalized.id, normalized)
    }
  }

  for (const [id, remoteProject] of remoteMap.entries()) {
    const localProject = local[id]
    if (!localProject) {
      merged[id] = remoteProject
      remoteChanged = true
    } else if (localProject.syncMode === 'local') {
      // Keep local-only projects off the cloud push queue and preserve local-only mode
      continue
    } else if (remoteProject.updatedAt > localProject.updatedAt) {
      merged[id] = remoteProject
      remoteChanged = true
    } else if (localProject.updatedAt > remoteProject.updatedAt) {
      toPush.push(localProject)
    }
  }

  for (const [id, localProject] of Object.entries(local)) {
    if (!remoteMap.has(id) && !localProject.isSeedDemo && localProject.syncMode !== 'local') {
      toPush.push(localProject)
    }
  }

  return {
    merged,
    toPush,
    remoteChanged,
  }
}

export function shouldSkipAutoPushForUser(
  projectId: string,
  currentUserId: string,
  options: {
    readonly cloudOwnerByProjectId: Readonly<Record<string, string>>
    readonly accessibleRemoteProjectIds: ReadonlySet<string>
    readonly forbiddenProjectIds: ReadonlySet<string>
  },
): boolean {
  if (options.forbiddenProjectIds.has(projectId)) {
    return true
  }
  if (options.accessibleRemoteProjectIds.has(projectId)) {
    return false
  }
  const recordedOwner = options.cloudOwnerByProjectId[projectId]
  return Boolean(recordedOwner && recordedOwner !== currentUserId)
}
