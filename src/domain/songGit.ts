export type SongTrackKind = 'audio' | 'midi' | 'drum'

export interface SongTimeSignature {
  readonly numerator: number
  readonly denominator: number
}

export interface SongLoopRange {
  readonly enabled: boolean
  readonly startTick: number
  readonly endTick: number
}

export interface SongTrackSnapshot {
  readonly id: string
  readonly name: string
  readonly kind: SongTrackKind
  readonly color: string
  readonly volume: number
  readonly pan: number
  readonly muted: boolean
  readonly solo: boolean
  readonly armed: boolean
  readonly monitorEnabled?: boolean
  readonly fx: {
    readonly fxEnabled: boolean
    readonly autoPitchEnabled: boolean
  }
  readonly automation?: unknown
  readonly clips: readonly object[]
}

export interface SongProjectSnapshot {
  readonly id: string
  readonly title: string
  readonly bandId?: string
  readonly folderName?: string
  readonly gitRepoId?: string
  readonly gitBranchName?: string
  readonly bpm: number
  readonly timeSignature: SongTimeSignature
  readonly loop: SongLoopRange
  readonly tracks: readonly SongTrackSnapshot[]
  readonly mastering?: object
  readonly isSeedDemo?: boolean
  readonly createdAt: number
  readonly updatedAt: number
}

export const DEFAULT_BRANCH_NAME = 'main' as const
export const MAX_BRANCH_NAME_LENGTH = 48 as const
export const MAX_COMMIT_MESSAGE_LENGTH = 160 as const
export const MAX_PR_TITLE_LENGTH = 100 as const
export const MAX_PR_DESCRIPTION_LENGTH = 600 as const
export const MAX_PR_REVIEW_BODY_LENGTH = 600 as const

const BRANCH_NAME_PATTERN = /^[a-zA-Z0-9/_.-]{1,48}$/
const GIT_REPO_ID_PATTERN = /^[a-zA-Z0-9_-]{2,80}$/

export type SongGitValidationResult =
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly error: string }

export type SongTrackChangeTag = 'clips' | 'fx' | 'mix' | 'automation' | 'rename'
export type SongMergeMode = 'full' | 'cherry-pick'
export type SongPrStatus = 'open' | 'merged' | 'closed'
export type SongPrVerdict = 'approve' | 'comment' | 'request_changes'

export interface SongDiffTrackEntry {
  readonly trackId: string
  readonly name: string
  readonly kind: SongTrackKind
  readonly clipCount: number
}

export interface SongDiffModifiedTrack {
  readonly trackId: string
  readonly name: string
  readonly previousName: string
  readonly kind: SongTrackKind
  readonly clipCount: number
  readonly previousClipCount: number
  readonly changes: readonly SongTrackChangeTag[]
}

export interface SongDiffSummary {
  readonly bpmChanged: { readonly from: number; readonly to: number } | null
  readonly timeSignatureChanged: {
    readonly from: SongTimeSignature
    readonly to: SongTimeSignature
  } | null
  readonly masteringChanged: boolean
  readonly titleChanged: { readonly from: string; readonly to: string } | null
  readonly added: readonly SongDiffTrackEntry[]
  readonly removed: readonly SongDiffTrackEntry[]
  readonly modified: readonly SongDiffModifiedTrack[]
  readonly unchangedCount: number
}

export interface MergeSongProjectsOptions {
  readonly mode: SongMergeMode
  readonly selectedTrackIds?: readonly string[]
  readonly applyMeta?: boolean
  readonly now?: number
}

export interface SongBranchInfo {
  readonly id: string
  readonly repoProjectId: string
  readonly name: string
  readonly headCommitId: string | null
  readonly workingProjectId: string | null
  readonly createdBy: string
  readonly createdByUsername: string
  readonly isDefault: boolean
  readonly createdAt: number
  readonly updatedAt: number
}

export interface SongCommitInfo {
  readonly id: string
  readonly repoProjectId: string
  readonly branchName: string
  readonly parentCommitId: string | null
  readonly message: string
  readonly authorId: string
  readonly authorUsername: string
  readonly createdAt: number
}

export interface SongPrReviewInfo {
  readonly id: string
  readonly prId: string
  readonly reviewerId: string
  readonly reviewerUsername: string
  readonly verdict: SongPrVerdict
  readonly body: string
  readonly createdAt: number
}

export interface SongPullRequestInfo {
  readonly id: string
  readonly prNumber: number
  readonly repoProjectId: string
  readonly sourceBranch: string
  readonly targetBranch: string
  readonly title: string
  readonly description: string
  readonly status: SongPrStatus
  readonly authorId: string
  readonly authorUsername: string
  readonly mergedBy: string | null
  readonly mergedByUsername: string | null
  readonly mergeCommitId: string | null
  readonly reviewCount: number
  readonly approveCount: number
  readonly createdAt: number
  readonly updatedAt: number
  readonly mergedAt: number | null
}

export interface BandRepoBranchRef {
  readonly name: string
  readonly isDefault: boolean
  readonly headCommitId: string | null
  readonly workingProjectId: string | null
  readonly updatedAt: number
}

export interface BandRepoSummary {
  readonly repoProjectId: string
  readonly title: string
  readonly bpm: number
  readonly bandId: string
  readonly defaultBranch: string
  readonly branchCount: number
  readonly openPrCount: number
  readonly latestCommit: SongCommitInfo | null
  readonly branches: readonly BandRepoBranchRef[]
  readonly updatedAt: number
}

export interface SongRepoOverview {
  readonly repoProjectId: string
  readonly title: string
  readonly bandId: string | null
  readonly defaultBranch: string
  readonly branches: readonly SongBranchInfo[]
  readonly commits: readonly SongCommitInfo[]
  readonly pullRequests: readonly SongPullRequestInfo[]
}

export interface SongDiffResponse {
  readonly repoProjectId: string
  readonly baseRef: string
  readonly headRef: string
  readonly diff: SongDiffSummary
  readonly baseTracks: readonly SongDiffTrackEntry[]
  readonly headTracks: readonly SongDiffTrackEntry[]
}

export interface SongPrDetailResponse {
  readonly pullRequest: SongPullRequestInfo
  readonly diff: SongDiffSummary
  readonly baseTracks: readonly SongDiffTrackEntry[]
  readonly headTracks: readonly SongDiffTrackEntry[]
  readonly reviews: readonly SongPrReviewInfo[]
  readonly baseProject?: SongProjectSnapshot
  readonly headProject?: SongProjectSnapshot
}

export function validateBranchName(raw: unknown): SongGitValidationResult {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'ブランチ名は文字列で入力してください。' }
  }
  const trimmed = raw.trim()
  if (trimmed.length === 0 || trimmed.length > MAX_BRANCH_NAME_LENGTH) {
    return {
      ok: false,
      error: `ブランチ名は 1〜${MAX_BRANCH_NAME_LENGTH} 文字で入力してください。`,
    }
  }
  if (!BRANCH_NAME_PATTERN.test(trimmed)) {
    return {
      ok: false,
      error: 'ブランチ名には英数字・/・-・_・. のみ使用できます。',
    }
  }
  if (
    trimmed.startsWith('/') ||
    trimmed.endsWith('/') ||
    trimmed.startsWith('.') ||
    trimmed.endsWith('.') ||
    trimmed.includes('..') ||
    trimmed.includes('//')
  ) {
    return {
      ok: false,
      error: 'ブランチ名の先頭・末尾の / や .、および .. や // は使用できません。',
    }
  }
  return { ok: true, value: trimmed }
}

export function validateCommitMessage(raw: unknown): SongGitValidationResult {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'コミットメッセージは文字列で入力してください。' }
  }
  const trimmed = raw.trim()
  if (trimmed.length === 0 || trimmed.length > MAX_COMMIT_MESSAGE_LENGTH) {
    return {
      ok: false,
      error: `コミットメッセージは 1〜${MAX_COMMIT_MESSAGE_LENGTH} 文字で入力してください。`,
    }
  }
  return { ok: true, value: trimmed }
}

export function validatePrTitle(raw: unknown): SongGitValidationResult {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'PR タイトルは文字列で入力してください。' }
  }
  const trimmed = raw.trim()
  if (trimmed.length === 0 || trimmed.length > MAX_PR_TITLE_LENGTH) {
    return {
      ok: false,
      error: `PR タイトルは 1〜${MAX_PR_TITLE_LENGTH} 文字で入力してください。`,
    }
  }
  return { ok: true, value: trimmed }
}

export function validatePrDescription(raw: unknown): SongGitValidationResult {
  if (raw === undefined || raw === null) {
    return { ok: true, value: '' }
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'PR 説明文は文字列で入力してください。' }
  }
  const trimmed = raw.trim()
  if (trimmed.length > MAX_PR_DESCRIPTION_LENGTH) {
    return {
      ok: false,
      error: `PR 説明文は ${MAX_PR_DESCRIPTION_LENGTH} 文字以内で入力してください。`,
    }
  }
  return { ok: true, value: trimmed }
}

export function validatePrReviewBody(raw: unknown): SongGitValidationResult {
  if (raw === undefined || raw === null) {
    return { ok: true, value: '' }
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'レビューコメントは文字列で入力してください。' }
  }
  const trimmed = raw.trim()
  if (trimmed.length > MAX_PR_REVIEW_BODY_LENGTH) {
    return {
      ok: false,
      error: `レビューコメントは ${MAX_PR_REVIEW_BODY_LENGTH} 文字以内で入力してください。`,
    }
  }
  return { ok: true, value: trimmed }
}

export function isValidPrVerdict(raw: unknown): raw is SongPrVerdict {
  return raw === 'approve' || raw === 'comment' || raw === 'request_changes'
}

export function sanitizeGitRepoId(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  return GIT_REPO_ID_PATTERN.test(trimmed) ? trimmed : undefined
}

export function sanitizeGitBranchName(raw: unknown): string | undefined {
  const res = validateBranchName(raw)
  return res.ok ? res.value : undefined
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`
  }
  const record = value as Record<string, unknown>
  const keys = Object.keys(record)
    .filter((k) => record[k] !== undefined)
    .sort()
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(record[k])}`).join(',')}}`
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  return stableStringify(a) === stableStringify(b)
}

export function toDiffTrackEntry(track: SongTrackSnapshot): SongDiffTrackEntry {
  return {
    trackId: track.id,
    name: track.name,
    kind: track.kind,
    clipCount: track.clips.length,
  }
}

export function computeSongDiff(
  base: SongProjectSnapshot,
  head: SongProjectSnapshot,
): SongDiffSummary {
  const bpmChanged = base.bpm !== head.bpm ? { from: base.bpm, to: head.bpm } : null
  const timeSignatureChanged =
    base.timeSignature.numerator !== head.timeSignature.numerator ||
    base.timeSignature.denominator !== head.timeSignature.denominator
      ? {
          from: { ...base.timeSignature },
          to: { ...head.timeSignature },
        }
      : null
  const masteringChanged = !deepEqual(base.mastering ?? null, head.mastering ?? null)
  const titleChanged = base.title !== head.title ? { from: base.title, to: head.title } : null

  const baseMap = new Map<string, SongTrackSnapshot>()
  for (const track of base.tracks) {
    baseMap.set(track.id, track)
  }
  const headMap = new Map<string, SongTrackSnapshot>()
  for (const track of head.tracks) {
    headMap.set(track.id, track)
  }

  const added: SongDiffTrackEntry[] = []
  const removed: SongDiffTrackEntry[] = []
  const modified: SongDiffModifiedTrack[] = []
  let unchangedCount = 0

  for (const headTrack of head.tracks) {
    const baseTrack = baseMap.get(headTrack.id)
    if (!baseTrack) {
      added.push(toDiffTrackEntry(headTrack))
      continue
    }

    const changes: SongTrackChangeTag[] = []
    if (baseTrack.name !== headTrack.name) {
      changes.push('rename')
    }
    if (!deepEqual(baseTrack.clips, headTrack.clips)) {
      changes.push('clips')
    }
    if (!deepEqual(baseTrack.fx, headTrack.fx)) {
      changes.push('fx')
    }
    if (
      baseTrack.volume !== headTrack.volume ||
      baseTrack.pan !== headTrack.pan ||
      baseTrack.muted !== headTrack.muted ||
      baseTrack.solo !== headTrack.solo ||
      baseTrack.color !== headTrack.color ||
      Boolean(baseTrack.monitorEnabled) !== Boolean(headTrack.monitorEnabled)
    ) {
      changes.push('mix')
    }
    if (!deepEqual(baseTrack.automation ?? null, headTrack.automation ?? null)) {
      changes.push('automation')
    }

    if (changes.length > 0) {
      modified.push({
        trackId: headTrack.id,
        name: headTrack.name,
        previousName: baseTrack.name,
        kind: headTrack.kind,
        clipCount: headTrack.clips.length,
        previousClipCount: baseTrack.clips.length,
        changes,
      })
    } else {
      unchangedCount += 1
    }
  }

  for (const baseTrack of base.tracks) {
    if (!headMap.has(baseTrack.id)) {
      removed.push(toDiffTrackEntry(baseTrack))
    }
  }

  return {
    bpmChanged,
    timeSignatureChanged,
    masteringChanged,
    titleChanged,
    added,
    removed,
    modified,
    unchangedCount,
  }
}

function deepCloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function parseSongProjectSnapshot(raw: unknown): SongProjectSnapshot | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const rec = raw as Record<string, unknown>
  if (typeof rec.id !== 'string' || rec.id.length === 0) return null
  if (typeof rec.title !== 'string') return null
  if (typeof rec.bpm !== 'number' || !Number.isFinite(rec.bpm)) return null
  if (!Array.isArray(rec.tracks)) return null
  if (!rec.loop || typeof rec.loop !== 'object' || Array.isArray(rec.loop)) return null
  const ts =
    rec.timeSignature && typeof rec.timeSignature === 'object' && !Array.isArray(rec.timeSignature)
      ? (rec.timeSignature as Record<string, unknown>)
      : null
  const numerator =
    ts && typeof ts.numerator === 'number' && Number.isFinite(ts.numerator) ? ts.numerator : 4
  const denominator =
    ts && typeof ts.denominator === 'number' && Number.isFinite(ts.denominator) ? ts.denominator : 4
  return {
    ...(rec as unknown as SongProjectSnapshot),
    timeSignature: { numerator, denominator },
    createdAt: typeof rec.createdAt === 'number' && Number.isFinite(rec.createdAt) ? rec.createdAt : 0,
    updatedAt: typeof rec.updatedAt === 'number' && Number.isFinite(rec.updatedAt) ? rec.updatedAt : 0,
  }
}

export function mergeSongProjects<T extends SongProjectSnapshot>(
  target: T,
  source: SongProjectSnapshot,
  options: MergeSongProjectsOptions,
): T {
  const now = options.now ?? Math.max(Date.now(), target.updatedAt + 1)
  const applyMeta = options.mode === 'full' || options.applyMeta === true

  let mergedTracks: SongTrackSnapshot[]
  if (options.mode === 'full') {
    mergedTracks = source.tracks.map((track) => deepCloneJson(track))
  } else {
    const selectedSet = new Set(options.selectedTrackIds ?? [])
    const sourceById = new Map<string, SongTrackSnapshot>()
    for (const track of source.tracks) {
      sourceById.set(track.id, track)
    }

    const handledIds = new Set<string>()
    mergedTracks = target.tracks.map((targetTrack) => {
      if (selectedSet.has(targetTrack.id)) {
        const replacement = sourceById.get(targetTrack.id)
        if (replacement) {
          handledIds.add(targetTrack.id)
          return deepCloneJson(replacement)
        }
      }
      return targetTrack
    })

    for (const sourceTrack of source.tracks) {
      if (selectedSet.has(sourceTrack.id) && !handledIds.has(sourceTrack.id)) {
        mergedTracks.push(deepCloneJson(sourceTrack))
      }
    }
  }

  const nextMastering = applyMeta
    ? source.mastering
      ? deepCloneJson(source.mastering)
      : undefined
    : target.mastering
      ? deepCloneJson(target.mastering)
      : undefined

  const { mastering: _droppedMastering, ...targetBase } = target
  void _droppedMastering

  return {
    ...targetBase,
    id: target.id,
    ...(target.bandId ? { bandId: target.bandId } : {}),
    ...(target.folderName ? { folderName: target.folderName } : {}),
    ...(target.gitRepoId ? { gitRepoId: target.gitRepoId } : {}),
    ...(target.gitBranchName ? { gitBranchName: target.gitBranchName } : {}),
    createdAt: target.createdAt,
    updatedAt: now,
    bpm: applyMeta ? source.bpm : target.bpm,
    timeSignature: applyMeta
      ? { ...source.timeSignature }
      : { ...target.timeSignature },
    loop: applyMeta ? { ...source.loop } : { ...target.loop },
    tracks: mergedTracks,
    ...(nextMastering ? { mastering: nextMastering } : {}),
  } as unknown as T
}

export function clampUnitRatio(ratio: number): number {
  if (!Number.isFinite(ratio)) return 0
  return Math.min(1, Math.max(0, ratio))
}

export function clampAbSwitchTick(currentTick: number, targetTotalTicks: number): number {
  const safeTotal = Math.max(1, Math.floor(targetTotalTicks))
  if (!Number.isFinite(currentTick) || currentTick <= 0) return 0
  const maxTick = Math.max(0, safeTotal - 1)
  return Math.min(maxTick, Math.round(currentTick))
}

export function resolveAbSeekTick(ratio: number, totalTicks: number): number {
  const safeTotal = Math.max(1, Math.floor(totalTicks))
  return Math.round(clampUnitRatio(ratio) * safeTotal)
}

export function computeAbProgressPercent(tick: number, totalTicks: number): number {
  if (!Number.isFinite(tick) || tick <= 0) return 0
  const safeTotal = Math.max(1, totalTicks)
  return Math.min(100, Math.max(0, (tick / safeTotal) * 100))
}
