import type { MixDoctorReport } from '../domain/aiMixDoctorCore.ts'
import type {
  SongstarterBlueprint,
  SongstarterRequest,
} from '../domain/aiSongstarter.ts'
import type {
  BandInviteCreated,
  BandInvitePreview,
  BandRole,
  BandSummary,
} from '../domain/band.ts'
import {
  DEFAULT_CLOUD_CHUNK_BYTES,
  sliceBlobToChunkRanges,
  type CloudProjectRecord,
} from '../domain/cloudSync.ts'
import type {
  ProjectCollabSnapshot,
  ProjectComment,
  ProjectInvitePreview,
  ProjectRole,
  PublicFeedItem,
} from '../domain/collab.ts'
import type {
  BandRepoSummary,
  SongBranchInfo,
  SongCommitInfo,
  SongDiffResponse,
  SongDiffSummary,
  SongMergeMode,
  SongPrDetailResponse,
  SongPrReviewInfo,
  SongPrVerdict,
  SongPullRequestInfo,
  SongRepoOverview,
} from '../domain/songGit.ts'
import type { StorageBackend } from '../domain/storageQuota.ts'
import {
  loadCloudStoragePrefs,
  type UploadAudioQuality,
} from '../storage/cloudStoragePrefsStore.ts'
import type { Project, RecordingAssetRecord } from '../types/studio.ts'

export interface CloudUser {
  readonly id: string
  readonly username: string
}

export interface CloudAssetMeta {
  readonly assetId: string
  readonly mimeType: string
  readonly sampleRate: number
  readonly durationSec: number
  readonly byteLength: number
  readonly chunkCount: number
  readonly storageBackend: string
  readonly peaks: readonly number[]
  readonly createdAt: number
}

export interface CloudStorageShardUsage {
  readonly backend: StorageBackend
  readonly usedBytes: number
  readonly limitBytes: number
}

export interface CloudProjectStorageUsage {
  readonly projectId: string
  readonly title: string
  readonly assetCount: number
  readonly bytes: number
}

export interface CloudExternalProviderInfo {
  readonly id: 'google-drive-byos'
  readonly status: 'planned'
  readonly label: string
}

export interface CloudStorageUsage {
  readonly activeShards: readonly CloudStorageShardUsage[]
  readonly totalUsedBytes: number
  readonly totalLimitBytes: number
  readonly userUsedBytes: number
  readonly userLimitBytes: number
  readonly projectUsage: readonly CloudProjectStorageUsage[]
  readonly orphanCount: number
  readonly orphanBytes: number
  readonly externalProviders: readonly CloudExternalProviderInfo[]
}

export interface CloudStorageGcResult {
  readonly ok: boolean
  readonly deletedAssets: number
  readonly freedBytes: number
}

export interface PutProjectResponse {
  readonly ok: boolean
  readonly skipped?: boolean
  readonly id: string
  readonly updatedAt: number
  readonly isPublic: boolean
  readonly allowFork: boolean
  readonly version: number
}

export class CloudApiError extends Error {
  readonly status: number
  readonly data?: Record<string, unknown>

  constructor(status: number, message: string, data?: Record<string, unknown>) {
    super(message)
    this.name = 'CloudApiError'
    this.status = status
    this.data = data
  }
}

async function parseErrorResponse(
  response: Response,
): Promise<{ readonly message: string; readonly data?: Record<string, unknown> }> {
  try {
    const parsed = (await response.json()) as unknown
    if (parsed && typeof parsed === 'object') {
      const record = parsed as Record<string, unknown>
      const message =
        typeof record.error === 'string' && record.error.length > 0
          ? record.error
          : `通信エラー (${response.status})`
      return { message, data: record }
    }
  } catch {
    // ignore non-json error body
  }
  return { message: `通信エラー (${response.status})` }
}

async function parseErrorMessage(response: Response): Promise<string> {
  const parsed = await parseErrorResponse(response)
  return parsed.message
}

async function apiJson<T>(
  path: string,
  options?: {
    readonly method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
    readonly body?: unknown
  },
): Promise<T> {
  const method = options?.method ?? 'GET'
  const headers: Record<string, string> = {}
  if (method !== 'GET') {
    headers['X-StudioFork-Client'] = '1'
  }
  if (options?.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  })

  if (!response.ok) {
    const err = await parseErrorResponse(response)
    throw new CloudApiError(response.status, err.message, err.data)
  }
  return (await response.json()) as T
}

export async function fetchMe(): Promise<CloudUser | null> {
  const response = await fetch('/api/auth/me', {
    method: 'GET',
    credentials: 'same-origin',
  })
  if (!response.ok) {
    return null
  }
  const contentType = response.headers.get('Content-Type') ?? ''
  if (!contentType.includes('application/json')) {
    return null
  }
  const data = (await response.json()) as { user?: CloudUser | null }
  return data.user ?? null
}

export async function registerAccount(
  username: string,
  password: string,
): Promise<CloudUser> {
  const data = await apiJson<{ user: CloudUser }>('/api/auth/register', {
    method: 'POST',
    body: { username, password },
  })
  return data.user
}

export async function loginAccount(
  username: string,
  password: string,
): Promise<CloudUser> {
  const data = await apiJson<{ user: CloudUser }>('/api/auth/login', {
    method: 'POST',
    body: { username, password },
  })
  return data.user
}

export async function logoutAccount(): Promise<void> {
  await apiJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' })
}

export async function listBands(): Promise<readonly BandSummary[]> {
  const data = await apiJson<{ bands?: BandSummary[] }>('/api/bands')
  return data.bands ?? []
}

export async function createBand(
  name: string,
  description: string = '',
): Promise<BandSummary> {
  const data = await apiJson<{ band: BandSummary }>('/api/bands', {
    method: 'POST',
    body: { name, description },
  })
  return data.band
}

export async function updateBand(
  bandId: string,
  patch: { readonly name?: string; readonly description?: string },
): Promise<BandSummary> {
  const data = await apiJson<{ band: BandSummary }>(
    `/api/bands/${encodeURIComponent(bandId)}`,
    {
      method: 'PATCH',
      body: patch,
    },
  )
  return data.band
}

export async function deleteBand(bandId: string): Promise<void> {
  await apiJson<{ ok: boolean }>(`/api/bands/${encodeURIComponent(bandId)}`, {
    method: 'DELETE',
  })
}

export async function createBandInvite(bandId: string): Promise<BandInviteCreated> {
  return apiJson<BandInviteCreated>(
    `/api/bands/${encodeURIComponent(bandId)}/invites`,
    { method: 'POST' },
  )
}

export async function fetchBandInvitePreview(
  token: string,
): Promise<BandInvitePreview | null> {
  const response = await fetch(`/api/band-invites/${encodeURIComponent(token)}`, {
    method: 'GET',
    credentials: 'same-origin',
  })
  if (response.status === 404 || response.status === 400) {
    return null
  }
  if (!response.ok) {
    throw new CloudApiError(response.status, await parseErrorMessage(response))
  }
  const contentType = response.headers.get('Content-Type') ?? ''
  if (!contentType.includes('application/json')) {
    return null
  }
  const data = (await response.json()) as { invite?: BandInvitePreview }
  return data.invite ?? null
}

export async function acceptBandInvite(token: string): Promise<{
  readonly ok: boolean
  readonly bandId: string
  readonly bandName: string
  readonly role: BandRole
  readonly alreadyMember?: boolean
}> {
  return apiJson(`/api/band-invites/${encodeURIComponent(token)}/accept`, {
    method: 'POST',
  })
}

export async function removeBandMember(bandId: string, userId: string): Promise<void> {
  await apiJson<{ ok: boolean }>(
    `/api/bands/${encodeURIComponent(bandId)}/members/${encodeURIComponent(userId)}`,
    { method: 'DELETE' },
  )
}

export async function listBandRepos(bandId: string): Promise<readonly BandRepoSummary[]> {
  const data = await apiJson<{ repos?: BandRepoSummary[] }>(
    `/api/bands/${encodeURIComponent(bandId)}/repos`,
  )
  return data.repos ?? []
}

export async function fetchRepoOverview(repoId: string): Promise<SongRepoOverview> {
  return apiJson<SongRepoOverview>(`/api/repos/${encodeURIComponent(repoId)}/overview`)
}

export async function initSongRepo(repoId: string): Promise<SongRepoOverview> {
  return apiJson<SongRepoOverview>(`/api/repos/${encodeURIComponent(repoId)}/init`, {
    method: 'POST',
  })
}

export async function createSongBranch(
  repoId: string,
  input: { readonly name: string; readonly fromBranch?: string },
): Promise<{
  readonly branch: SongBranchInfo
  readonly workingProjectId: string
  readonly project: Project
}> {
  return apiJson(`/api/repos/${encodeURIComponent(repoId)}/branches`, {
    method: 'POST',
    body: input,
  })
}

export async function deleteSongBranch(repoId: string, branchName: string): Promise<void> {
  await apiJson<{ ok: boolean }>(
    `/api/repos/${encodeURIComponent(repoId)}/branches/${encodeURIComponent(branchName)}`,
    { method: 'DELETE' },
  )
}

export async function createSongCommit(
  repoId: string,
  input: { readonly branchName?: string; readonly message: string },
): Promise<SongCommitInfo> {
  const data = await apiJson<{ commit: SongCommitInfo }>(
    `/api/repos/${encodeURIComponent(repoId)}/commits`,
    {
      method: 'POST',
      body: input,
    },
  )
  return data.commit
}

export async function revertSongCommit(
  repoId: string,
  input: {
    readonly commitId: string
    readonly branchName?: string
    readonly message?: string
  },
): Promise<{
  readonly ok: boolean
  readonly commit: SongCommitInfo
  readonly project: Project
  readonly version: number
}> {
  return apiJson(`/api/repos/${encodeURIComponent(repoId)}/revert`, {
    method: 'POST',
    body: input,
  })
}

export async function fetchSongDiff(
  repoId: string,
  baseRef: string,
  headRef: string,
): Promise<SongDiffResponse> {
  const query = new URLSearchParams({ base: baseRef, head: headRef }).toString()
  return apiJson<SongDiffResponse>(`/api/repos/${encodeURIComponent(repoId)}/diff?${query}`)
}

export async function createSongPr(
  repoId: string,
  input: {
    readonly sourceBranch: string
    readonly targetBranch?: string
    readonly title: string
    readonly description?: string
  },
): Promise<{ readonly pullRequest: SongPullRequestInfo; readonly diff: SongDiffSummary }> {
  return apiJson(`/api/repos/${encodeURIComponent(repoId)}/prs`, {
    method: 'POST',
    body: input,
  })
}

export async function fetchSongPrDetail(
  repoId: string,
  prId: string,
): Promise<SongPrDetailResponse> {
  return apiJson<SongPrDetailResponse>(
    `/api/repos/${encodeURIComponent(repoId)}/prs/${encodeURIComponent(prId)}`,
  )
}

export async function createSongPrReview(
  repoId: string,
  prId: string,
  input: { readonly verdict: SongPrVerdict; readonly body?: string },
): Promise<SongPrReviewInfo> {
  const data = await apiJson<{ review: SongPrReviewInfo }>(
    `/api/repos/${encodeURIComponent(repoId)}/prs/${encodeURIComponent(prId)}/reviews`,
    {
      method: 'POST',
      body: input,
    },
  )
  return data.review
}

export async function mergeSongPr(
  repoId: string,
  prId: string,
  input: {
    readonly mode: SongMergeMode
    readonly selectedTrackIds?: readonly string[]
    readonly applyMeta?: boolean
    readonly commitMessage?: string
  },
): Promise<{
  readonly ok: boolean
  readonly pullRequest: SongPullRequestInfo
  readonly commit: SongCommitInfo
  readonly project: Project
  readonly version: number
}> {
  return apiJson(
    `/api/repos/${encodeURIComponent(repoId)}/prs/${encodeURIComponent(prId)}/merge`,
    {
      method: 'POST',
      body: input,
    },
  )
}

export async function closeSongPr(
  repoId: string,
  prId: string,
): Promise<SongPullRequestInfo> {
  const data = await apiJson<{ pullRequest: SongPullRequestInfo }>(
    `/api/repos/${encodeURIComponent(repoId)}/prs/${encodeURIComponent(prId)}/close`,
    { method: 'POST' },
  )
  return data.pullRequest
}

export async function listCloudProjects(): Promise<readonly CloudProjectRecord[]> {
  const data = await apiJson<{ projects: CloudProjectRecord[] }>('/api/projects')
  return data.projects ?? []
}

export async function putCloudProject(
  project: Project,
  options?: {
    readonly isPublic?: boolean
    readonly allowFork?: boolean
    readonly expectedVersion?: number
  },
): Promise<PutProjectResponse> {
  return apiJson<PutProjectResponse>(`/api/projects/${encodeURIComponent(project.id)}`, {
    method: 'PUT',
    body: {
      project,
      ...(options?.isPublic !== undefined ? { isPublic: options.isPublic } : {}),
      ...(options?.allowFork !== undefined ? { allowFork: options.allowFork } : {}),
      ...(options?.expectedVersion !== undefined
        ? { expectedVersion: options.expectedVersion }
        : {}),
    },
  })
}

export async function createProjectInvite(projectId: string): Promise<{
  readonly token: string
  readonly projectId: string
  readonly role: ProjectRole
  readonly expiresAt: number
}> {
  return apiJson(`/api/projects/${encodeURIComponent(projectId)}/invites`, {
    method: 'POST',
  })
}

export async function fetchInvitePreview(token: string): Promise<ProjectInvitePreview | null> {
  const response = await fetch(`/api/invites/${encodeURIComponent(token)}`, {
    method: 'GET',
    credentials: 'same-origin',
  })
  if (response.status === 404 || response.status === 400) {
    return null
  }
  if (!response.ok) {
    throw new CloudApiError(response.status, await parseErrorMessage(response))
  }
  const contentType = response.headers.get('Content-Type') ?? ''
  if (!contentType.includes('application/json')) {
    return null
  }
  const data = (await response.json()) as { invite?: ProjectInvitePreview }
  return data.invite ?? null
}

export async function acceptProjectInvite(token: string): Promise<{
  readonly ok: boolean
  readonly projectId: string
  readonly role: ProjectRole
  readonly alreadyMember?: boolean
}> {
  return apiJson(`/api/invites/${encodeURIComponent(token)}/accept`, {
    method: 'POST',
  })
}

export async function fetchProjectCollab(projectId: string): Promise<ProjectCollabSnapshot> {
  return apiJson<ProjectCollabSnapshot>(`/api/projects/${encodeURIComponent(projectId)}/collab`)
}

export async function removeProjectCollaborator(
  projectId: string,
  userId: string,
): Promise<void> {
  await apiJson<{ ok: boolean }>(
    `/api/projects/${encodeURIComponent(projectId)}/collaborators/${encodeURIComponent(userId)}`,
    { method: 'DELETE' },
  )
}

export async function createProjectComment(
  projectId: string,
  body: string,
  tick: number,
): Promise<ProjectComment> {
  const data = await apiJson<{ comment: ProjectComment }>(
    `/api/projects/${encodeURIComponent(projectId)}/comments`,
    {
      method: 'POST',
      body: { body, tick },
    },
  )
  return data.comment
}

export async function deleteProjectComment(
  projectId: string,
  commentId: string,
): Promise<void> {
  await apiJson<{ ok: boolean }>(
    `/api/projects/${encodeURIComponent(projectId)}/comments/${encodeURIComponent(commentId)}`,
    { method: 'DELETE' },
  )
}

export async function fetchPublicFeed(): Promise<readonly PublicFeedItem[]> {
  const response = await fetch('/api/public/feed', {
    method: 'GET',
    credentials: 'same-origin',
  })
  if (!response.ok) {
    throw new CloudApiError(response.status, await parseErrorMessage(response))
  }
  const contentType = response.headers.get('Content-Type') ?? ''
  if (!contentType.includes('application/json')) {
    return []
  }
  const data = (await response.json()) as { items?: PublicFeedItem[] }
  return data.items ?? []
}

export async function togglePublicProjectLike(projectId: string): Promise<{
  readonly ok: boolean
  readonly projectId: string
  readonly likeCount: number
  readonly likedByMe: boolean
}> {
  return apiJson(`/api/public/projects/${encodeURIComponent(projectId)}/like`, {
    method: 'POST',
  })
}

export async function cloudForkPublicProject(projectId: string): Promise<{
  readonly ok: boolean
  readonly id: string
  readonly version: number
  readonly updatedAt: number
  readonly isPublic: boolean
  readonly allowFork: boolean
  readonly project: unknown
}> {
  return apiJson(`/api/public/projects/${encodeURIComponent(projectId)}/fork`, {
    method: 'POST',
  })
}

export async function deleteCloudProject(
  projectId: string,
  options?: { readonly gc?: boolean; readonly reclaimAssets?: boolean },
): Promise<void> {
  const shouldGc = Boolean(options?.gc ?? options?.reclaimAssets)
  const query = shouldGc ? '?gc=1' : ''
  try {
    await apiJson<{ ok: boolean }>(
      `/api/projects/${encodeURIComponent(projectId)}${query}`,
      {
        method: 'DELETE',
      },
    )
  } catch (error) {
    if (error instanceof CloudApiError && error.status === 404) {
      return
    }
    throw error
  }
}

export async function fetchCloudStorageUsage(): Promise<CloudStorageUsage> {
  return apiJson<CloudStorageUsage>('/api/storage/usage')
}

export async function runCloudStorageGc(options?: {
  readonly forceImmediate?: boolean
}): Promise<CloudStorageGcResult> {
  return apiJson<CloudStorageGcResult>('/api/storage/gc', {
    method: 'POST',
    ...(options ? { body: options } : {}),
  })
}

export async function fetchPublicProject(
  projectId: string,
): Promise<CloudProjectRecord | null> {
  const response = await fetch(`/api/public/projects/${encodeURIComponent(projectId)}`, {
    method: 'GET',
    credentials: 'same-origin',
  })
  if (response.status === 404 || response.status === 400) {
    return null
  }
  if (!response.ok) {
    throw new CloudApiError(response.status, await parseErrorMessage(response))
  }
  const contentType = response.headers.get('Content-Type') ?? ''
  if (!contentType.includes('application/json')) {
    return null
  }
  const data = (await response.json()) as { project?: CloudProjectRecord }
  return data.project ?? null
}

export async function fetchAssetMeta(assetId: string): Promise<CloudAssetMeta | null> {
  const response = await fetch(`/api/assets/${encodeURIComponent(assetId)}/meta`, {
    method: 'GET',
    credentials: 'same-origin',
  })
  if (response.status === 404 || response.status === 403) {
    return null
  }
  if (!response.ok) {
    throw new CloudApiError(response.status, await parseErrorMessage(response))
  }
  const contentType = response.headers.get('Content-Type') ?? ''
  if (!contentType.includes('application/json')) {
    return null
  }
  return (await response.json()) as CloudAssetMeta
}

export async function uploadRecordingAsset(
  record: RecordingAssetRecord,
  options?: { readonly quality?: UploadAudioQuality },
): Promise<void> {
  const existing = await fetchAssetMeta(record.assetId)
  if (existing && existing.chunkCount > 0) {
    return
  }

  const quality = options?.quality ?? loadCloudStoragePrefs().uploadAudioQuality
  let uploadBlob: Blob = record.wavBlob
  const lowerType = record.wavBlob.type.toLowerCase()
  const isWavInput = !lowerType || lowerType.includes('wav') || lowerType.includes('wave')

  if (quality !== 'wav' && isWavInput) {
    const kbps: 96 | 128 = quality === 'mp3-96' ? 96 : 128
    try {
      const { encodeMonoMp3FromWavBlob } = await import('../audio/exportCodec.ts')
      const encoded = await encodeMonoMp3FromWavBlob(record.wavBlob, kbps)
      if (encoded.byteLength > 0) {
        uploadBlob = encoded.blob
      }
    } catch {
      // Safely fall back to original WAV if MP3 encoding fails (local IDB WAV stays intact)
      uploadBlob = record.wavBlob
    }
  }

  const totalBytes = uploadBlob.size
  const ranges = sliceBlobToChunkRanges(totalBytes, DEFAULT_CLOUD_CHUNK_BYTES)
  if (ranges.length === 0) {
    return
  }

  const encodedId = encodeURIComponent(record.assetId)
  for (const range of ranges) {
    const slice = uploadBlob.slice(range.start, range.end)
    const response = await fetch(`/api/assets/${encodedId}/chunks/${range.index}`, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-StudioFork-Client': '1',
      },
      body: slice,
    })
    if (!response.ok) {
      throw new CloudApiError(response.status, await parseErrorMessage(response))
    }
  }

  await apiJson<{ ok: boolean }>(`/api/assets/${encodedId}/complete`, {
    method: 'POST',
    body: {
      mimeType: uploadBlob.type || 'audio/wav',
      sampleRate: record.sampleRate,
      durationSec: record.durationSec,
      byteLength: totalBytes,
      chunkCount: ranges.length,
      peaks: record.peaks,
    },
  })
}

export type SongstarterSource = 'workers-ai' | 'local-theory'

export interface SongstarterResult {
  readonly source: SongstarterSource
  readonly blueprint: SongstarterBlueprint
}

export async function requestSongstarter(
  input: SongstarterRequest,
): Promise<SongstarterResult> {
  const { generateSongstarterBlueprint, sanitizeSongstarterBlueprint } = await import(
    '../domain/aiSongstarter.ts'
  )
  const controller = new AbortController()
  const timerId = globalThis.setTimeout(() => controller.abort(), 11_000)
  try {
    const response = await fetch('/api/ai/songstarter', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-StudioFork-Client': '1',
      },
      body: JSON.stringify(input),
      signal: controller.signal,
    })
    if (response.ok) {
      const contentType = response.headers.get('Content-Type') ?? ''
      if (contentType.includes('application/json')) {
        const data = (await response.json()) as {
          readonly ok?: boolean
          readonly source?: unknown
          readonly blueprint?: unknown
        }
        if (data?.ok && data.blueprint) {
          const source: SongstarterSource =
            data.source === 'workers-ai' ? 'workers-ai' : 'local-theory'
          return {
            source,
            blueprint: sanitizeSongstarterBlueprint(data.blueprint, input),
          }
        }
      }
    }
  } catch {
    // Offline or Worker unavailable -> fall back to local music-theory engine
  } finally {
    globalThis.clearTimeout(timerId)
  }

  return {
    source: 'local-theory',
    blueprint: generateSongstarterBlueprint(input),
  }
}

export type MixDoctorSource = 'workers-ai' | 'local-rules'

export interface MixDoctorResult {
  readonly source: MixDoctorSource
  readonly report: MixDoctorReport
}

export async function requestAiMixDoctor(project: Project): Promise<MixDoctorResult> {
  const { analyzeMixLocally, buildMixDoctorRequest, sanitizeMixDoctorReport } = await import(
    '../domain/aiMixDoctorCore.ts'
  )
  const payload = buildMixDoctorRequest(project)
  const controller = new AbortController()
  const timerId = globalThis.setTimeout(() => controller.abort(), 12_000)
  try {
    const response = await fetch('/api/ai/mix-doctor', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-StudioFork-Client': '1',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
    if (response.ok) {
      const contentType = response.headers.get('Content-Type') ?? ''
      if (contentType.includes('application/json')) {
        const data = (await response.json()) as {
          readonly ok?: boolean
          readonly source?: unknown
          readonly report?: unknown
        }
        if (data?.ok && data.report) {
          const sanitized = sanitizeMixDoctorReport(data.report, payload)
          if (sanitized) {
            const source: MixDoctorSource =
              data.source === 'workers-ai' ? 'workers-ai' : 'local-rules'
            return { source, report: sanitized }
          }
        }
      }
    }
  } catch {
    // Offline or Worker unavailable -> fall back to local rule-based diagnostics
  } finally {
    globalThis.clearTimeout(timerId)
  }

  return {
    source: 'local-rules',
    report: analyzeMixLocally(payload),
  }
}

export async function downloadRecordingAsset(
  assetId: string,
): Promise<RecordingAssetRecord | null> {
  const meta = await fetchAssetMeta(assetId)
  if (!meta) {
    return null
  }
  const response = await fetch(`/api/assets/${encodeURIComponent(assetId)}`, {
    method: 'GET',
    credentials: 'same-origin',
  })
  if (!response.ok) {
    return null
  }
  const rawBlob = await response.blob()
  const wavBlob =
    rawBlob.type === meta.mimeType
      ? rawBlob
      : new Blob([rawBlob], { type: meta.mimeType || 'audio/wav' })

  return {
    assetId: meta.assetId,
    wavBlob,
    peaks: meta.peaks,
    durationSec: meta.durationSec,
    sampleRate: meta.sampleRate,
    byteLength: wavBlob.size,
    createdAt: meta.createdAt,
  }
}
