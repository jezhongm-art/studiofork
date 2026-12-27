import { BAND_ID_PATTERN } from '../../src/domain/band.ts'
import {
  computeSongDiff,
  DEFAULT_BRANCH_NAME,
  isValidPrVerdict,
  mergeSongProjects,
  parseSongProjectSnapshot,
  toDiffTrackEntry,
  validateBranchName,
  validateCommitMessage,
  validatePrDescription,
  validatePrReviewBody,
  validatePrTitle,
  type BandRepoBranchRef,
  type BandRepoSummary,
  type SongBranchInfo,
  type SongCommitInfo,
  type SongDiffResponse,
  type SongMergeMode,
  type SongPrDetailResponse,
  type SongProjectSnapshot,
  type SongPrReviewInfo,
  type SongPullRequestInfo,
  type SongRepoOverview,
} from '../../src/domain/songGit.ts'
import { extractReferencedRecAssetIdsFromPayloadJson } from '../../src/domain/storageQuota.ts'
import { getProjectAccess } from '../collab.ts'
import type { Env } from '../env.ts'
import { jsonResponse, PROJECT_ID_PATTERN, readJsonBody } from '../http.ts'
import {
  deleteProjectAudioAssets,
  syncProjectAudioAssets,
} from '../storage/audioObjectStorage.ts'
import type { AuthedUser } from './auth.ts'

const MAX_PROJECT_JSON_BYTES = 1024 * 1024 // 1 MiB
const PR_ID_PATTERN = /^[a-zA-Z0-9_-]{2,80}$/

interface RepoProjectRow {
  readonly id: string
  readonly owner_id: string
  readonly band_id: string | null
  readonly title: string
  readonly bpm: number
  readonly updated_at: number
  readonly version: number
  readonly payload_json: string
  readonly git_repo_id: string | null
  readonly git_branch_name: string | null
}

interface BranchRow {
  readonly id: string
  readonly repo_project_id: string
  readonly name: string
  readonly head_commit_id: string | null
  readonly working_project_id: string | null
  readonly created_by: string
  readonly created_by_username?: string
  readonly is_default: number
  readonly created_at: number
  readonly updated_at: number
}

interface CommitRow {
  readonly id: string
  readonly repo_project_id: string
  readonly branch_name: string
  readonly parent_commit_id: string | null
  readonly message: string
  readonly author_id: string
  readonly author_username: string
  readonly payload_json?: string
  readonly created_at: number
}

interface PrRow {
  readonly id: string
  readonly pr_number: number
  readonly repo_project_id: string
  readonly source_branch: string
  readonly target_branch: string
  readonly title: string
  readonly description: string
  readonly status: string
  readonly author_id: string
  readonly author_username: string
  readonly merged_by: string | null
  readonly merged_by_username: string | null
  readonly merge_commit_id: string | null
  readonly review_count: number
  readonly approve_count: number
  readonly created_at: number
  readonly updated_at: number
  readonly merged_at: number | null
}

function parseProjectOrNull(payloadJson: string): SongProjectSnapshot | null {
  try {
    return parseSongProjectSnapshot(JSON.parse(payloadJson) as unknown)
  } catch {
    return null
  }
}

function mapBranchRow(row: BranchRow): SongBranchInfo {
  return {
    id: row.id,
    repoProjectId: row.repo_project_id,
    name: row.name,
    headCommitId: row.head_commit_id,
    workingProjectId: row.working_project_id,
    createdBy: row.created_by,
    createdByUsername: row.created_by_username ?? '',
    isDefault: row.is_default === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapCommitRow(row: CommitRow): SongCommitInfo {
  return {
    id: row.id,
    repoProjectId: row.repo_project_id,
    branchName: row.branch_name,
    parentCommitId: row.parent_commit_id,
    message: row.message,
    authorId: row.author_id,
    authorUsername: row.author_username,
    createdAt: row.created_at,
  }
}

function mapPrRow(row: PrRow): SongPullRequestInfo {
  const status =
    row.status === 'merged' ? 'merged' : row.status === 'closed' ? 'closed' : 'open'
  return {
    id: row.id,
    prNumber: Number(row.pr_number),
    repoProjectId: row.repo_project_id,
    sourceBranch: row.source_branch,
    targetBranch: row.target_branch,
    title: row.title,
    description: row.description,
    status,
    authorId: row.author_id,
    authorUsername: row.author_username,
    mergedBy: row.merged_by,
    mergedByUsername: row.merged_by_username,
    mergeCommitId: row.merge_commit_id,
    reviewCount: Number(row.review_count ?? 0),
    approveCount: Number(row.approve_count ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    mergedAt: row.merged_at,
  }
}

async function syncCommitAudioAssets(
  env: Env,
  commitId: string,
  payloadJson: string,
): Promise<void> {
  const assetIds = Array.from(extractReferencedRecAssetIdsFromPayloadJson(payloadJson))
  if (assetIds.length === 0) return
  const stmts = assetIds.map((assetId) =>
    env.DB.prepare(
      'INSERT OR IGNORE INTO commit_audio_assets (commit_id, asset_id) VALUES (?, ?)',
    ).bind(commitId, assetId),
  )
  await env.DB.batch(stmts)
}

async function resolveRepoProject(
  env: Env,
  repoOrWorkingId: string,
  userId: string,
): Promise<
  | { readonly ok: true; readonly repo: RepoProjectRow; readonly role: 'owner' | 'editor' }
  | { readonly ok: false; readonly response: Response }
> {
  if (!PROJECT_ID_PATTERN.test(repoOrWorkingId)) {
    return { ok: false, response: jsonResponse({ error: 'Invalid repo id' }, 400) }
  }

  const candidate = await env.DB.prepare(
    `SELECT id, owner_id, band_id, title, bpm, updated_at, version, payload_json, git_repo_id, git_branch_name
     FROM projects
     WHERE id = ? AND deleted_at IS NULL`,
  )
    .bind(repoOrWorkingId)
    .first<RepoProjectRow>()

  let repoRow: RepoProjectRow | null = candidate
  if (candidate && candidate.git_repo_id && candidate.git_repo_id !== candidate.id) {
    repoRow = await env.DB.prepare(
      `SELECT id, owner_id, band_id, title, bpm, updated_at, version, payload_json, git_repo_id, git_branch_name
       FROM projects
       WHERE id = ? AND deleted_at IS NULL`,
    )
      .bind(candidate.git_repo_id)
      .first<RepoProjectRow>()
  } else if (!candidate) {
    const branchRef = await env.DB.prepare(
      'SELECT repo_project_id FROM song_branches WHERE working_project_id = ? LIMIT 1',
    )
      .bind(repoOrWorkingId)
      .first<{ repo_project_id: string }>()
    if (branchRef) {
      repoRow = await env.DB.prepare(
        `SELECT id, owner_id, band_id, title, bpm, updated_at, version, payload_json, git_repo_id, git_branch_name
         FROM projects
         WHERE id = ? AND deleted_at IS NULL`,
      )
        .bind(branchRef.repo_project_id)
        .first<RepoProjectRow>()
    }
  }

  if (!repoRow) {
    return { ok: false, response: jsonResponse({ error: '対象リポジトリが見つかりません。' }, 404) }
  }

  const access = await getProjectAccess(env, repoRow.id, userId)
  if (!access) {
    return { ok: false, response: jsonResponse({ error: 'このリポジトリへアクセスする権限がありません。' }, 403) }
  }

  return { ok: true, repo: repoRow, role: access.role }
}

async function ensureRepoInitialized(env: Env, repo: RepoProjectRow): Promise<void> {
  const existingDefault = await env.DB.prepare(
    'SELECT id FROM song_branches WHERE repo_project_id = ? AND is_default = 1 LIMIT 1',
  )
    .bind(repo.id)
    .first<{ id: string }>()

  if (existingDefault) {
    return
  }

  const now = Date.now()
  const initialCommitId = crypto.randomUUID()
  const branchId = crypto.randomUUID()

  await env.DB.prepare(
    `INSERT INTO song_commits
     (id, repo_project_id, branch_name, parent_commit_id, message, author_id, payload_json, created_at)
     VALUES (?, ?, ?, NULL, 'Initial commit', ?, ?, ?)`,
  )
    .bind(initialCommitId, repo.id, DEFAULT_BRANCH_NAME, repo.owner_id, repo.payload_json, now)
    .run()

  await syncCommitAudioAssets(env, initialCommitId, repo.payload_json)

  await env.DB.prepare(
    `INSERT OR IGNORE INTO song_branches
     (id, repo_project_id, name, head_commit_id, working_project_id, created_by, is_default, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
  )
    .bind(
      branchId,
      repo.id,
      DEFAULT_BRANCH_NAME,
      initialCommitId,
      repo.id,
      repo.owner_id,
      now,
      now,
    )
    .run()

  await env.DB.prepare(
    `UPDATE projects
     SET git_repo_id = COALESCE(git_repo_id, ?),
         git_branch_name = COALESCE(git_branch_name, ?)
     WHERE id = ?`,
  )
    .bind(repo.id, DEFAULT_BRANCH_NAME, repo.id)
    .run()
}

async function loadBranchSnapshot(
  env: Env,
  repoProjectId: string,
  branchName: string,
): Promise<{ readonly project: SongProjectSnapshot; readonly payloadJson: string } | null> {
  const branch = await env.DB.prepare(
    'SELECT working_project_id, head_commit_id FROM song_branches WHERE repo_project_id = ? AND name = ?',
  )
    .bind(repoProjectId, branchName)
    .first<{ working_project_id: string | null; head_commit_id: string | null }>()

  if (!branch) return null

  if (branch.working_project_id) {
    const working = await env.DB.prepare(
      'SELECT payload_json FROM projects WHERE id = ? AND deleted_at IS NULL',
    )
      .bind(branch.working_project_id)
      .first<{ payload_json: string }>()
    if (working) {
      const parsed = parseProjectOrNull(working.payload_json)
      if (parsed) {
        return { project: parsed, payloadJson: working.payload_json }
      }
    }
  }

  if (branch.head_commit_id) {
    const commit = await env.DB.prepare(
      'SELECT payload_json FROM song_commits WHERE id = ? AND repo_project_id = ?',
    )
      .bind(branch.head_commit_id, repoProjectId)
      .first<{ payload_json: string }>()
    if (commit) {
      const parsed = parseProjectOrNull(commit.payload_json)
      if (parsed) {
        return { project: parsed, payloadJson: commit.payload_json }
      }
    }
  }

  return null
}

async function resolveSnapshotByRef(
  env: Env,
  repoProjectId: string,
  ref: string,
): Promise<SongProjectSnapshot | null> {
  const fromBranch = await loadBranchSnapshot(env, repoProjectId, ref)
  if (fromBranch) return fromBranch.project

  const commit = await env.DB.prepare(
    'SELECT payload_json FROM song_commits WHERE id = ? AND repo_project_id = ?',
  )
    .bind(ref, repoProjectId)
    .first<{ payload_json: string }>()
  if (commit) {
    return parseProjectOrNull(commit.payload_json)
  }

  return null
}

async function loadPrRow(
  env: Env,
  repoProjectId: string,
  prId: string,
): Promise<PrRow | null> {
  return env.DB.prepare(
    `SELECT pr.id, pr.pr_number, pr.repo_project_id, pr.source_branch, pr.target_branch,
            pr.title, pr.description, pr.status, pr.author_id,
            u_author.username AS author_username,
            pr.merged_by,
            u_merger.username AS merged_by_username,
            pr.merge_commit_id,
            (SELECT COUNT(*) FROM song_pr_reviews r WHERE r.pr_id = pr.id) AS review_count,
            (SELECT COUNT(*) FROM song_pr_reviews r WHERE r.pr_id = pr.id AND r.verdict = 'approve') AS approve_count,
            pr.created_at, pr.updated_at, pr.merged_at
     FROM song_pull_requests pr
     JOIN users u_author ON u_author.id = pr.author_id
     LEFT JOIN users u_merger ON u_merger.id = pr.merged_by
     WHERE pr.id = ? AND pr.repo_project_id = ?`,
  )
    .bind(prId, repoProjectId)
    .first<PrRow>()
}

export async function handleListBandRepos(
  bandId: string,
  user: AuthedUser,
  env: Env,
): Promise<Response> {
  if (!BAND_ID_PATTERN.test(bandId)) {
    return jsonResponse({ error: 'Invalid bandId' }, 400)
  }

  const membership = await env.DB.prepare(
    'SELECT 1 AS found FROM band_members WHERE band_id = ? AND user_id = ?',
  )
    .bind(bandId, user.id)
    .first<{ found: number }>()
  if (!membership) {
    return jsonResponse({ error: 'このバンドのリポジトリへアクセスできません。' }, 403)
  }

  const { results: repoProjects } = await env.DB.prepare(
    `SELECT id, title, bpm, updated_at
     FROM projects
     WHERE band_id = ?
       AND deleted_at IS NULL
       AND (git_repo_id IS NULL OR git_repo_id = id)
     ORDER BY updated_at DESC`,
  )
    .bind(bandId)
    .all<{ id: string; title: string; bpm: number; updated_at: number }>()

  const projectRows = repoProjects ?? []
  if (projectRows.length === 0) {
    return jsonResponse({ repos: [] })
  }

  const [branchesRes, openPrsRes, latestCommitsRes] = await Promise.all([
    env.DB.prepare(
      `SELECT b.repo_project_id, b.name, b.is_default, b.head_commit_id, b.working_project_id, b.updated_at
       FROM song_branches b
       JOIN projects p ON p.id = b.repo_project_id
       WHERE p.band_id = ?
         AND p.deleted_at IS NULL
         AND (p.git_repo_id IS NULL OR p.git_repo_id = p.id)
       ORDER BY b.is_default DESC, b.updated_at DESC`,
    )
      .bind(bandId)
      .all<{
        repo_project_id: string
        name: string
        is_default: number
        head_commit_id: string | null
        working_project_id: string | null
        updated_at: number
      }>(),
    env.DB.prepare(
      `SELECT pr.repo_project_id, COUNT(*) AS cnt
       FROM song_pull_requests pr
       JOIN projects p ON p.id = pr.repo_project_id
       WHERE p.band_id = ?
         AND p.deleted_at IS NULL
         AND (p.git_repo_id IS NULL OR p.git_repo_id = p.id)
         AND pr.status = 'open'
       GROUP BY pr.repo_project_id`,
    )
      .bind(bandId)
      .all<{ repo_project_id: string; cnt: number }>(),
    env.DB.prepare(
      `SELECT id, repo_project_id, branch_name, parent_commit_id,
              message, author_id, author_username, created_at
       FROM (
         SELECT c.id, c.repo_project_id, c.branch_name, c.parent_commit_id,
                c.message, c.author_id, u.username AS author_username, c.created_at,
                ROW_NUMBER() OVER (PARTITION BY c.repo_project_id ORDER BY c.created_at DESC) AS rn
         FROM song_commits c
         JOIN users u ON u.id = c.author_id
         JOIN projects p ON p.id = c.repo_project_id
         WHERE p.band_id = ?
           AND p.deleted_at IS NULL
           AND (p.git_repo_id IS NULL OR p.git_repo_id = p.id)
       )
       WHERE rn = 1`,
    )
      .bind(bandId)
      .all<CommitRow>(),
  ])

  const branchesByRepo = new Map<string, BandRepoBranchRef[]>()
  for (const b of branchesRes.results ?? []) {
    const list = branchesByRepo.get(b.repo_project_id) ?? []
    list.push({
      name: b.name,
      isDefault: b.is_default === 1,
      headCommitId: b.head_commit_id,
      workingProjectId: b.working_project_id,
      updatedAt: b.updated_at,
    })
    branchesByRepo.set(b.repo_project_id, list)
  }

  const openPrCountByRepo = new Map<string, number>()
  for (const row of openPrsRes.results ?? []) {
    openPrCountByRepo.set(row.repo_project_id, Number(row.cnt ?? 0))
  }

  const latestCommitByRepo = new Map<string, SongCommitInfo>()
  for (const row of latestCommitsRes.results ?? []) {
    latestCommitByRepo.set(row.repo_project_id, mapCommitRow(row))
  }

  const repos: BandRepoSummary[] = projectRows.map((proj) => {
    const rawBranches = branchesByRepo.get(proj.id) ?? []
    const branches: BandRepoBranchRef[] =
      rawBranches.length > 0
        ? rawBranches
        : [
            {
              name: DEFAULT_BRANCH_NAME,
              isDefault: true,
              headCommitId: null,
              workingProjectId: proj.id,
              updatedAt: proj.updated_at,
            },
          ]

    const defaultBranch = branches.find((b) => b.isDefault)?.name ?? DEFAULT_BRANCH_NAME
    return {
      repoProjectId: proj.id,
      title: proj.title,
      bpm: proj.bpm,
      bandId,
      defaultBranch,
      branchCount: branches.length,
      openPrCount: openPrCountByRepo.get(proj.id) ?? 0,
      latestCommit: latestCommitByRepo.get(proj.id) ?? null,
      branches,
      updatedAt: proj.updated_at,
    }
  })

  return jsonResponse({ repos })
}

export async function handleGetRepoOverview(
  repoId: string,
  user: AuthedUser,
  env: Env,
): Promise<Response> {
  const resolved = await resolveRepoProject(env, repoId, user.id)
  if (!resolved.ok) return resolved.response

  await ensureRepoInitialized(env, resolved.repo)

  const [branchesRes, commitsRes, prsRes] = await Promise.all([
    env.DB.prepare(
      `SELECT b.id, b.repo_project_id, b.name, b.head_commit_id, b.working_project_id,
              b.created_by, u.username AS created_by_username, b.is_default, b.created_at, b.updated_at
       FROM song_branches b
       JOIN users u ON u.id = b.created_by
       WHERE b.repo_project_id = ?
       ORDER BY b.is_default DESC, b.updated_at DESC`,
    )
      .bind(resolved.repo.id)
      .all<BranchRow>(),
    env.DB.prepare(
      `SELECT c.id, c.repo_project_id, c.branch_name, c.parent_commit_id,
              c.message, c.author_id, u.username AS author_username, c.created_at
       FROM song_commits c
       JOIN users u ON u.id = c.author_id
       WHERE c.repo_project_id = ?
       ORDER BY c.created_at DESC
       LIMIT 30`,
    )
      .bind(resolved.repo.id)
      .all<CommitRow>(),
    env.DB.prepare(
      `SELECT pr.id, pr.pr_number, pr.repo_project_id, pr.source_branch, pr.target_branch,
              pr.title, pr.description, pr.status, pr.author_id,
              u_author.username AS author_username,
              pr.merged_by,
              u_merger.username AS merged_by_username,
              pr.merge_commit_id,
              (SELECT COUNT(*) FROM song_pr_reviews r WHERE r.pr_id = pr.id) AS review_count,
              (SELECT COUNT(*) FROM song_pr_reviews r WHERE r.pr_id = pr.id AND r.verdict = 'approve') AS approve_count,
              pr.created_at, pr.updated_at, pr.merged_at
       FROM song_pull_requests pr
       JOIN users u_author ON u_author.id = pr.author_id
       LEFT JOIN users u_merger ON u_merger.id = pr.merged_by
       WHERE pr.repo_project_id = ?
       ORDER BY CASE pr.status WHEN 'open' THEN 0 ELSE 1 END, pr.updated_at DESC
       LIMIT 50`,
    )
      .bind(resolved.repo.id)
      .all<PrRow>(),
  ])

  const branches = (branchesRes.results ?? []).map(mapBranchRow)
  const defaultBranch = branches.find((b) => b.isDefault)?.name ?? DEFAULT_BRANCH_NAME

  const overview: SongRepoOverview = {
    repoProjectId: resolved.repo.id,
    title: resolved.repo.title,
    bandId: resolved.repo.band_id,
    defaultBranch,
    branches,
    commits: (commitsRes.results ?? []).map(mapCommitRow),
    pullRequests: (prsRes.results ?? []).map(mapPrRow),
  }

  return jsonResponse(overview)
}

export async function handleCreateBranch(
  repoId: string,
  user: AuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  const resolved = await resolveRepoProject(env, repoId, user.id)
  if (!resolved.ok) return resolved.response
  await ensureRepoInitialized(env, resolved.repo)

  const body = await readJsonBody(request, 8 * 1024)
  if (!body.ok) return jsonResponse({ error: body.error }, body.status)
  const record = body.data as Record<string, unknown> | null

  const nameValidation = validateBranchName(record?.name)
  if (!nameValidation.ok) {
    return jsonResponse({ error: nameValidation.error }, 400)
  }
  const branchName = nameValidation.value

  const fromBranchRaw =
    record?.fromBranch === undefined || record?.fromBranch === null || record?.fromBranch === ''
      ? DEFAULT_BRANCH_NAME
      : record.fromBranch
  const fromValidation = validateBranchName(fromBranchRaw)
  if (!fromValidation.ok) {
    return jsonResponse({ error: fromValidation.error }, 400)
  }
  const fromBranchName = fromValidation.value

  const existingBranch = await env.DB.prepare(
    'SELECT id FROM song_branches WHERE repo_project_id = ? AND name = ?',
  )
    .bind(resolved.repo.id, branchName)
    .first<{ id: string }>()
  if (existingBranch) {
    return jsonResponse({ error: `ブランチ "${branchName}" はすでに存在します。` }, 409)
  }

  const sourceBranchRow = await env.DB.prepare(
    'SELECT head_commit_id, working_project_id FROM song_branches WHERE repo_project_id = ? AND name = ?',
  )
    .bind(resolved.repo.id, fromBranchName)
    .first<{ head_commit_id: string | null; working_project_id: string | null }>()
  if (!sourceBranchRow) {
    return jsonResponse({ error: `起点ブランチ "${fromBranchName}" が見つかりません。` }, 404)
  }

  const sourceSnapshot = await loadBranchSnapshot(env, resolved.repo.id, fromBranchName)
  if (!sourceSnapshot) {
    return jsonResponse({ error: '起点ブランチのプロジェクトデータを読み込めませんでした。' }, 500)
  }

  const now = Date.now()
  const workingProjectId = crypto.randomUUID()
  const workingProject: SongProjectSnapshot = {
    ...sourceSnapshot.project,
    id: workingProjectId,
    ...(resolved.repo.band_id ? { bandId: resolved.repo.band_id } : {}),
    gitRepoId: resolved.repo.id,
    gitBranchName: branchName,
    isSeedDemo: false,
    createdAt: now,
    updatedAt: now,
  }
  const workingPayloadJson = JSON.stringify(workingProject)
  if (new TextEncoder().encode(workingPayloadJson).byteLength > MAX_PROJECT_JSON_BYTES) {
    return jsonResponse({ error: 'プロジェクトデータが上限（1 MiB）を超えています。' }, 413)
  }

  await env.DB.prepare(
    `INSERT INTO projects
     (id, owner_id, title, bpm, updated_at, deleted_at, is_public, allow_fork, version, payload_json, forked_from_id, band_id, git_repo_id, git_branch_name)
     VALUES (?, ?, ?, ?, ?, NULL, 0, 0, 1, ?, NULL, ?, ?, ?)`,
  )
    .bind(
      workingProjectId,
      user.id,
      workingProject.title.slice(0, 200),
      Math.min(240, Math.max(40, Math.round(workingProject.bpm))),
      now,
      workingPayloadJson,
      resolved.repo.band_id,
      resolved.repo.id,
      branchName,
    )
    .run()

  // Non-band repos: ensure repo owner retains collaborator access to member-created branches
  if (!resolved.repo.band_id && resolved.repo.owner_id !== user.id) {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO project_collaborators (project_id, user_id, role, invited_by, joined_at)
       VALUES (?, ?, 'editor', ?, ?)`,
    )
      .bind(workingProjectId, resolved.repo.owner_id, user.id, now)
      .run()
  }

  await syncProjectAudioAssets(env, workingProjectId, workingPayloadJson)

  const branchId = crypto.randomUUID()
  await env.DB.prepare(
    `INSERT INTO song_branches
     (id, repo_project_id, name, head_commit_id, working_project_id, created_by, is_default, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`,
  )
    .bind(
      branchId,
      resolved.repo.id,
      branchName,
      sourceBranchRow.head_commit_id,
      workingProjectId,
      user.id,
      now,
      now,
    )
    .run()

  const branch: SongBranchInfo = {
    id: branchId,
    repoProjectId: resolved.repo.id,
    name: branchName,
    headCommitId: sourceBranchRow.head_commit_id,
    workingProjectId,
    createdBy: user.id,
    createdByUsername: user.username,
    isDefault: false,
    createdAt: now,
    updatedAt: now,
  }

  return jsonResponse({ branch, workingProjectId, project: workingProject }, 201)
}

export async function handleDeleteBranch(
  repoId: string,
  branchName: string,
  user: AuthedUser,
  env: Env,
): Promise<Response> {
  const resolved = await resolveRepoProject(env, repoId, user.id)
  if (!resolved.ok) return resolved.response

  const branchValidation = validateBranchName(branchName)
  if (!branchValidation.ok) {
    return jsonResponse({ error: branchValidation.error }, 400)
  }
  const cleanName = branchValidation.value

  const branch = await env.DB.prepare(
    'SELECT id, name, working_project_id, created_by, is_default FROM song_branches WHERE repo_project_id = ? AND name = ?',
  )
    .bind(resolved.repo.id, cleanName)
    .first<{
      id: string
      name: string
      working_project_id: string | null
      created_by: string
      is_default: number
    }>()

  if (!branch) {
    return jsonResponse({ error: 'ブランチが見つかりません。' }, 404)
  }
  if (branch.is_default === 1 || branch.name === DEFAULT_BRANCH_NAME) {
    return jsonResponse({ error: 'デフォルトブランチは削除できません。' }, 400)
  }

  let isBandOwner = false
  if (resolved.repo.band_id) {
    const bandRow = await env.DB.prepare('SELECT owner_id FROM bands WHERE id = ?')
      .bind(resolved.repo.band_id)
      .first<{ owner_id: string }>()
    isBandOwner = bandRow?.owner_id === user.id
  }

  const canDelete =
    branch.created_by === user.id || resolved.repo.owner_id === user.id || isBandOwner
  if (!canDelete) {
    return jsonResponse(
      { error: 'ブランチを削除できるのは作成者または曲/バンドオーナーのみです。' },
      403,
    )
  }

  const now = Date.now()
  if (branch.working_project_id && branch.working_project_id !== resolved.repo.id) {
    await env.DB.prepare(
      'UPDATE projects SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
    )
      .bind(now, now, branch.working_project_id)
      .run()
    await deleteProjectAudioAssets(env, branch.working_project_id)
  }

  await env.DB.prepare(
    `UPDATE song_pull_requests
     SET status = 'closed', updated_at = ?
     WHERE repo_project_id = ? AND source_branch = ? AND status = 'open'`,
  )
    .bind(now, resolved.repo.id, cleanName)
    .run()

  await env.DB.prepare('DELETE FROM song_branches WHERE id = ?').bind(branch.id).run()

  return jsonResponse({ ok: true, branchName: cleanName })
}

export async function handleCreateCommit(
  repoId: string,
  user: AuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  const resolved = await resolveRepoProject(env, repoId, user.id)
  if (!resolved.ok) return resolved.response
  await ensureRepoInitialized(env, resolved.repo)

  const body = await readJsonBody(request, 16 * 1024)
  if (!body.ok) return jsonResponse({ error: body.error }, body.status)
  const record = body.data as Record<string, unknown> | null

  const branchRaw =
    record?.branchName === undefined || record?.branchName === null || record?.branchName === ''
      ? DEFAULT_BRANCH_NAME
      : record.branchName
  const branchValidation = validateBranchName(branchRaw)
  if (!branchValidation.ok) {
    return jsonResponse({ error: branchValidation.error }, 400)
  }
  const msgValidation = validateCommitMessage(record?.message)
  if (!msgValidation.ok) {
    return jsonResponse({ error: msgValidation.error }, 400)
  }

  const branch = await env.DB.prepare(
    'SELECT id, name, head_commit_id, working_project_id FROM song_branches WHERE repo_project_id = ? AND name = ?',
  )
    .bind(resolved.repo.id, branchValidation.value)
    .first<{
      id: string
      name: string
      head_commit_id: string | null
      working_project_id: string | null
    }>()
  if (!branch || !branch.working_project_id) {
    return jsonResponse({ error: '対象ブランチが見つかりません。' }, 404)
  }

  const workingRow = await env.DB.prepare(
    'SELECT payload_json FROM projects WHERE id = ? AND deleted_at IS NULL',
  )
    .bind(branch.working_project_id)
    .first<{ payload_json: string }>()
  if (!workingRow) {
    return jsonResponse({ error: '作業プロジェクトが見つかりません。' }, 404)
  }

  const now = Date.now()
  const commitId = crypto.randomUUID()
  await env.DB.prepare(
    `INSERT INTO song_commits
     (id, repo_project_id, branch_name, parent_commit_id, message, author_id, payload_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      commitId,
      resolved.repo.id,
      branch.name,
      branch.head_commit_id,
      msgValidation.value,
      user.id,
      workingRow.payload_json,
      now,
    )
    .run()

  await syncCommitAudioAssets(env, commitId, workingRow.payload_json)

  await env.DB.prepare(
    'UPDATE song_branches SET head_commit_id = ?, updated_at = ? WHERE id = ?',
  )
    .bind(commitId, now, branch.id)
    .run()

  const commit: SongCommitInfo = {
    id: commitId,
    repoProjectId: resolved.repo.id,
    branchName: branch.name,
    parentCommitId: branch.head_commit_id,
    message: msgValidation.value,
    authorId: user.id,
    authorUsername: user.username,
    createdAt: now,
  }

  return jsonResponse({ commit }, 201)
}

export async function handleRevertCommit(
  repoId: string,
  user: AuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  const resolved = await resolveRepoProject(env, repoId, user.id)
  if (!resolved.ok) return resolved.response
  await ensureRepoInitialized(env, resolved.repo)

  const body = await readJsonBody(request, 16 * 1024)
  if (!body.ok) return jsonResponse({ error: body.error }, body.status)
  const record = body.data as Record<string, unknown> | null

  const commitId = typeof record?.commitId === 'string' ? record.commitId.trim() : ''
  if (!PR_ID_PATTERN.test(commitId)) {
    return jsonResponse({ error: 'Invalid commitId' }, 400)
  }

  const targetCommit = await env.DB.prepare(
    `SELECT id, branch_name, message, payload_json
     FROM song_commits
     WHERE id = ? AND repo_project_id = ?`,
  )
    .bind(commitId, resolved.repo.id)
    .first<{ id: string; branch_name: string; message: string; payload_json: string }>()
  if (!targetCommit) {
    return jsonResponse({ error: '対象コミットが見つかりません。' }, 404)
  }

  const targetBranchRaw =
    record?.branchName === undefined || record?.branchName === null || record?.branchName === ''
      ? targetCommit.branch_name
      : record.branchName
  const branchValidation = validateBranchName(targetBranchRaw)
  if (!branchValidation.ok) {
    return jsonResponse({ error: branchValidation.error }, 400)
  }

  const branch = await env.DB.prepare(
    'SELECT id, name, head_commit_id, working_project_id FROM song_branches WHERE repo_project_id = ? AND name = ?',
  )
    .bind(resolved.repo.id, branchValidation.value)
    .first<{
      id: string
      name: string
      head_commit_id: string | null
      working_project_id: string | null
    }>()
  if (!branch || !branch.working_project_id) {
    return jsonResponse({ error: '対象ブランチが見つかりません。' }, 404)
  }

  const workingRow = await env.DB.prepare(
    'SELECT id, version, payload_json FROM projects WHERE id = ? AND deleted_at IS NULL',
  )
    .bind(branch.working_project_id)
    .first<{ id: string; version: number; payload_json: string }>()
  if (!workingRow) {
    return jsonResponse({ error: '作業プロジェクトが見つかりません。' }, 404)
  }

  const currentProject = parseProjectOrNull(workingRow.payload_json)
  const commitProject = parseProjectOrNull(targetCommit.payload_json)
  if (!currentProject || !commitProject) {
    return jsonResponse({ error: 'プロジェクトデータの復元に失敗しました。' }, 500)
  }

  const now = Date.now()
  const restoredProject = mergeSongProjects(currentProject, commitProject, {
    mode: 'full',
    applyMeta: true,
    now,
  })
  const restoredWithTitle: SongProjectSnapshot = {
    ...restoredProject,
    title: commitProject.title,
  }
  const restoredPayloadJson = JSON.stringify(restoredWithTitle)
  const nextVersion = workingRow.version + 1

  await env.DB.prepare(
    `UPDATE projects
     SET title = ?, bpm = ?, updated_at = ?, version = ?, payload_json = ?
     WHERE id = ?`,
  )
    .bind(
      restoredWithTitle.title.slice(0, 200),
      Math.min(240, Math.max(40, Math.round(restoredWithTitle.bpm))),
      now,
      nextVersion,
      restoredPayloadJson,
      workingRow.id,
    )
    .run()

  await syncProjectAudioAssets(env, workingRow.id, restoredPayloadJson)

  const defaultMsg = `Revert to: ${targetCommit.message}`.slice(0, 160)
  const customMsg =
    typeof record?.message === 'string' && record.message.trim().length > 0
      ? validateCommitMessage(record.message)
      : { ok: true as const, value: defaultMsg }
  if (!customMsg.ok) {
    return jsonResponse({ error: customMsg.error }, 400)
  }

  const revertCommitId = crypto.randomUUID()
  await env.DB.prepare(
    `INSERT INTO song_commits
     (id, repo_project_id, branch_name, parent_commit_id, message, author_id, payload_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      revertCommitId,
      resolved.repo.id,
      branch.name,
      branch.head_commit_id,
      customMsg.value,
      user.id,
      restoredPayloadJson,
      now,
    )
    .run()

  await syncCommitAudioAssets(env, revertCommitId, restoredPayloadJson)

  await env.DB.prepare(
    'UPDATE song_branches SET head_commit_id = ?, updated_at = ? WHERE id = ?',
  )
    .bind(revertCommitId, now, branch.id)
    .run()

  const commit: SongCommitInfo = {
    id: revertCommitId,
    repoProjectId: resolved.repo.id,
    branchName: branch.name,
    parentCommitId: branch.head_commit_id,
    message: customMsg.value,
    authorId: user.id,
    authorUsername: user.username,
    createdAt: now,
  }

  return jsonResponse({
    ok: true,
    commit,
    project: restoredWithTitle,
    version: nextVersion,
  })
}

export async function handleGetRepoDiff(
  repoId: string,
  user: AuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  const resolved = await resolveRepoProject(env, repoId, user.id)
  if (!resolved.ok) return resolved.response
  await ensureRepoInitialized(env, resolved.repo)

  const url = new URL(request.url)
  const baseRef = (url.searchParams.get('base') ?? DEFAULT_BRANCH_NAME).trim()
  const headRef = (url.searchParams.get('head') ?? '').trim()
  if (!baseRef || !headRef) {
    return jsonResponse({ error: 'base と head のパラメータを指定してください。' }, 400)
  }

  const [baseProject, headProject] = await Promise.all([
    resolveSnapshotByRef(env, resolved.repo.id, baseRef),
    resolveSnapshotByRef(env, resolved.repo.id, headRef),
  ])

  if (!baseProject) {
    return jsonResponse({ error: `比較元 "${baseRef}" が見つかりません。` }, 404)
  }
  if (!headProject) {
    return jsonResponse({ error: `比較先 "${headRef}" が見つかりません。` }, 404)
  }

  const response: SongDiffResponse = {
    repoProjectId: resolved.repo.id,
    baseRef,
    headRef,
    diff: computeSongDiff(baseProject, headProject),
    baseTracks: baseProject.tracks.map(toDiffTrackEntry),
    headTracks: headProject.tracks.map(toDiffTrackEntry),
  }

  return jsonResponse(response)
}

export async function handleCreatePr(
  repoId: string,
  user: AuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  const resolved = await resolveRepoProject(env, repoId, user.id)
  if (!resolved.ok) return resolved.response
  await ensureRepoInitialized(env, resolved.repo)

  const body = await readJsonBody(request, 16 * 1024)
  if (!body.ok) return jsonResponse({ error: body.error }, body.status)
  const record = body.data as Record<string, unknown> | null

  const sourceVal = validateBranchName(record?.sourceBranch)
  if (!sourceVal.ok) return jsonResponse({ error: sourceVal.error }, 400)

  const targetRaw =
    record?.targetBranch === undefined || record?.targetBranch === null || record?.targetBranch === ''
      ? DEFAULT_BRANCH_NAME
      : record.targetBranch
  const targetVal = validateBranchName(targetRaw)
  if (!targetVal.ok) return jsonResponse({ error: targetVal.error }, 400)

  if (sourceVal.value === targetVal.value) {
    return jsonResponse({ error: '同一ブランチ間では PR を作成できません。' }, 400)
  }

  const titleVal = validatePrTitle(record?.title)
  if (!titleVal.ok) return jsonResponse({ error: titleVal.error }, 400)

  const descVal = validatePrDescription(record?.description)
  if (!descVal.ok) return jsonResponse({ error: descVal.error }, 400)

  const [sourceSnap, targetSnap] = await Promise.all([
    loadBranchSnapshot(env, resolved.repo.id, sourceVal.value),
    loadBranchSnapshot(env, resolved.repo.id, targetVal.value),
  ])
  if (!sourceSnap) {
    return jsonResponse({ error: `ソースブランチ "${sourceVal.value}" が見つかりません。` }, 404)
  }
  if (!targetSnap) {
    return jsonResponse({ error: `ターゲットブランチ "${targetVal.value}" が見つかりません。` }, 404)
  }

  const prId = crypto.randomUUID()
  const now = Date.now()
  let prNumber = 1

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const nextNumRow = await env.DB.prepare(
      'SELECT COALESCE(MAX(pr_number), 0) + 1 AS next_num FROM song_pull_requests WHERE repo_project_id = ?',
    )
      .bind(resolved.repo.id)
      .first<{ next_num: number }>()
    prNumber = Number(nextNumRow?.next_num ?? 1)

    try {
      await env.DB.prepare(
        `INSERT INTO song_pull_requests
         (id, pr_number, repo_project_id, source_branch, target_branch, title, description, status, author_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`,
      )
        .bind(
          prId,
          prNumber,
          resolved.repo.id,
          sourceVal.value,
          targetVal.value,
          titleVal.value,
          descVal.value,
          user.id,
          now,
          now,
        )
        .run()
      break
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      const isUniqueCollision =
        msg.includes('UNIQUE') || msg.includes('SQLITE_CONSTRAINT')
      if (isUniqueCollision && attempt === 0) {
        continue
      }
      if (isUniqueCollision) {
        return jsonResponse(
          { error: 'PR 番号の採番が競合しました。もう一度お試しください。' },
          409,
        )
      }
      throw error
    }
  }

  const pullRequest: SongPullRequestInfo = {
    id: prId,
    prNumber,
    repoProjectId: resolved.repo.id,
    sourceBranch: sourceVal.value,
    targetBranch: targetVal.value,
    title: titleVal.value,
    description: descVal.value,
    status: 'open',
    authorId: user.id,
    authorUsername: user.username,
    mergedBy: null,
    mergedByUsername: null,
    mergeCommitId: null,
    reviewCount: 0,
    approveCount: 0,
    createdAt: now,
    updatedAt: now,
    mergedAt: null,
  }

  const diff = computeSongDiff(targetSnap.project, sourceSnap.project)

  return jsonResponse({ pullRequest, diff }, 201)
}

export async function handleGetPrDetail(
  repoId: string,
  prId: string,
  user: AuthedUser,
  env: Env,
): Promise<Response> {
  if (!PR_ID_PATTERN.test(prId)) {
    return jsonResponse({ error: 'Invalid prId' }, 400)
  }
  const resolved = await resolveRepoProject(env, repoId, user.id)
  if (!resolved.ok) return resolved.response

  const prRow = await loadPrRow(env, resolved.repo.id, prId)
  if (!prRow) {
    return jsonResponse({ error: 'プルリクエストが見つかりません。' }, 404)
  }

  const [reviewsRes, targetSnap, sourceSnap] = await Promise.all([
    env.DB.prepare(
      `SELECT r.id, r.pr_id, r.reviewer_id, u.username AS reviewer_username,
              r.verdict, r.body, r.created_at
       FROM song_pr_reviews r
       JOIN users u ON u.id = r.reviewer_id
       WHERE r.pr_id = ?
       ORDER BY r.created_at ASC`,
    )
      .bind(prId)
      .all<{
        id: string
        pr_id: string
        reviewer_id: string
        reviewer_username: string
        verdict: string
        body: string
        created_at: number
      }>(),
    loadBranchSnapshot(env, resolved.repo.id, prRow.target_branch),
    loadBranchSnapshot(env, resolved.repo.id, prRow.source_branch),
  ])

  const fallbackProject = parseProjectOrNull(resolved.repo.payload_json)
  const baseProject = targetSnap?.project ?? fallbackProject
  const headProject = sourceSnap?.project ?? baseProject

  if (!baseProject || !headProject) {
    return jsonResponse({ error: '差分対象のデータを読み込めませんでした。' }, 500)
  }

  const reviews: SongPrReviewInfo[] = (reviewsRes.results ?? []).map((r) => ({
    id: r.id,
    prId: r.pr_id,
    reviewerId: r.reviewer_id,
    reviewerUsername: r.reviewer_username,
    verdict: isValidPrVerdict(r.verdict) ? r.verdict : 'comment',
    body: r.body,
    createdAt: r.created_at,
  }))

  const detail: SongPrDetailResponse = {
    pullRequest: mapPrRow(prRow),
    diff: computeSongDiff(baseProject, headProject),
    baseTracks: baseProject.tracks.map(toDiffTrackEntry),
    headTracks: headProject.tracks.map(toDiffTrackEntry),
    reviews,
    baseProject,
    headProject,
  }

  return jsonResponse(detail)
}

export async function handleCreatePrReview(
  repoId: string,
  prId: string,
  user: AuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  if (!PR_ID_PATTERN.test(prId)) {
    return jsonResponse({ error: 'Invalid prId' }, 400)
  }
  const resolved = await resolveRepoProject(env, repoId, user.id)
  if (!resolved.ok) return resolved.response

  const prExists = await env.DB.prepare(
    'SELECT id FROM song_pull_requests WHERE id = ? AND repo_project_id = ?',
  )
    .bind(prId, resolved.repo.id)
    .first<{ id: string }>()
  if (!prExists) {
    return jsonResponse({ error: 'プルリクエストが見つかりません。' }, 404)
  }

  const body = await readJsonBody(request, 16 * 1024)
  if (!body.ok) return jsonResponse({ error: body.error }, body.status)
  const record = body.data as Record<string, unknown> | null

  if (!isValidPrVerdict(record?.verdict)) {
    return jsonResponse(
      { error: 'verdict は approve / comment / request_changes のいずれかを指定してください。' },
      400,
    )
  }
  const bodyVal = validatePrReviewBody(record?.body)
  if (!bodyVal.ok) {
    return jsonResponse({ error: bodyVal.error }, 400)
  }

  const reviewId = crypto.randomUUID()
  const now = Date.now()
  await env.DB.prepare(
    `INSERT INTO song_pr_reviews (id, pr_id, reviewer_id, verdict, body, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  )
    .bind(reviewId, prId, user.id, record.verdict, bodyVal.value, now)
    .run()

  await env.DB.prepare('UPDATE song_pull_requests SET updated_at = ? WHERE id = ?')
    .bind(now, prId)
    .run()

  const review: SongPrReviewInfo = {
    id: reviewId,
    prId,
    reviewerId: user.id,
    reviewerUsername: user.username,
    verdict: record.verdict,
    body: bodyVal.value,
    createdAt: now,
  }

  return jsonResponse({ review }, 201)
}

export async function handleMergePr(
  repoId: string,
  prId: string,
  user: AuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  if (!PR_ID_PATTERN.test(prId)) {
    return jsonResponse({ error: 'Invalid prId' }, 400)
  }
  const resolved = await resolveRepoProject(env, repoId, user.id)
  if (!resolved.ok) return resolved.response

  const prRow = await loadPrRow(env, resolved.repo.id, prId)
  if (!prRow) {
    return jsonResponse({ error: 'プルリクエストが見つかりません。' }, 404)
  }
  if (prRow.status !== 'open') {
    return jsonResponse({ error: 'この PR はすでにクローズまたはマージされています。' }, 409)
  }

  const body = await readJsonBody(request, 32 * 1024)
  if (!body.ok) return jsonResponse({ error: body.error }, body.status)
  const record = (body.data && typeof body.data === 'object' ? body.data : {}) as Record<
    string,
    unknown
  >

  const mode: SongMergeMode = record.mode === 'cherry-pick' ? 'cherry-pick' : 'full'
  const applyMeta = record.applyMeta === true
  const selectedTrackIds = Array.isArray(record.selectedTrackIds)
    ? record.selectedTrackIds.filter((id): id is string => typeof id === 'string' && id.length > 0)
    : undefined

  if (mode === 'cherry-pick' && (!selectedTrackIds || selectedTrackIds.length === 0) && !applyMeta) {
    return jsonResponse(
      { error: 'チェリーピックマージでは取り込むトラックまたはメタ変更を 1 つ以上選択してください。' },
      400,
    )
  }

  const [targetBranchRow, sourceSnap] = await Promise.all([
    env.DB.prepare(
      'SELECT id, name, head_commit_id, working_project_id FROM song_branches WHERE repo_project_id = ? AND name = ?',
    )
      .bind(resolved.repo.id, prRow.target_branch)
      .first<{
        id: string
        name: string
        head_commit_id: string | null
        working_project_id: string | null
      }>(),
    loadBranchSnapshot(env, resolved.repo.id, prRow.source_branch),
  ])

  if (!targetBranchRow || !targetBranchRow.working_project_id) {
    return jsonResponse({ error: 'ターゲットブランチが見つかりません。' }, 404)
  }
  if (!sourceSnap) {
    return jsonResponse({ error: 'ソースブランチのデータが見つかりません。' }, 404)
  }

  const targetWorkingRow = await env.DB.prepare(
    'SELECT id, version, payload_json FROM projects WHERE id = ? AND deleted_at IS NULL',
  )
    .bind(targetBranchRow.working_project_id)
    .first<{ id: string; version: number; payload_json: string }>()
  if (!targetWorkingRow) {
    return jsonResponse({ error: 'ターゲット作業プロジェクトが見つかりません。' }, 404)
  }

  const targetProject = parseProjectOrNull(targetWorkingRow.payload_json)
  if (!targetProject) {
    return jsonResponse({ error: 'ターゲットプロジェクトのデータが破損しています。' }, 500)
  }

  const now = Date.now()
  const mergedProject = mergeSongProjects(targetProject, sourceSnap.project, {
    mode,
    selectedTrackIds,
    applyMeta,
    now,
  })
  const mergedPayloadJson = JSON.stringify(mergedProject)
  if (new TextEncoder().encode(mergedPayloadJson).byteLength > MAX_PROJECT_JSON_BYTES) {
    return jsonResponse({ error: 'マージ後のプロジェクトデータが上限（1 MiB）を超えています。' }, 413)
  }

  const defaultMergeMsg = `Merge PR #${prRow.pr_number} (${prRow.source_branch} -> ${prRow.target_branch}): ${prRow.title}`.slice(
    0,
    160,
  )
  const mergeMsgVal =
    typeof record.commitMessage === 'string' && record.commitMessage.trim().length > 0
      ? validateCommitMessage(record.commitMessage)
      : { ok: true as const, value: defaultMergeMsg }
  if (!mergeMsgVal.ok) {
    return jsonResponse({ error: mergeMsgVal.error }, 400)
  }

  const mergeCommitId = crypto.randomUUID()
  const prClaim = await env.DB.prepare(
    `UPDATE song_pull_requests
     SET status = 'merged', merged_by = ?, merge_commit_id = ?, merged_at = ?, updated_at = ?
     WHERE id = ? AND status = 'open'`,
  )
    .bind(user.id, mergeCommitId, now, now, prId)
    .run()

  if ((prClaim.meta?.changes ?? 0) === 0) {
    return jsonResponse(
      { error: 'この PR はすでにクローズまたはマージされています。' },
      409,
    )
  }

  const nextVersion = targetWorkingRow.version + 1
  const projUpdate = await env.DB.prepare(
    `UPDATE projects
     SET title = ?, bpm = ?, updated_at = ?, version = ?, payload_json = ?
     WHERE id = ? AND version = ? AND deleted_at IS NULL`,
  )
    .bind(
      mergedProject.title.slice(0, 200),
      Math.min(240, Math.max(40, Math.round(mergedProject.bpm))),
      now,
      nextVersion,
      mergedPayloadJson,
      targetWorkingRow.id,
      targetWorkingRow.version,
    )
    .run()

  if ((projUpdate.meta?.changes ?? 0) === 0) {
    await env.DB.prepare(
      `UPDATE song_pull_requests
       SET status = 'open', merged_by = NULL, merge_commit_id = NULL, merged_at = NULL, updated_at = ?
       WHERE id = ? AND merge_commit_id = ?`,
    )
      .bind(now, prId, mergeCommitId)
      .run()
    return jsonResponse(
      { error: 'ターゲットブランチが他の更新と競合しました。最新状態を読み込んで再試行してください。' },
      409,
    )
  }

  await syncProjectAudioAssets(env, targetWorkingRow.id, mergedPayloadJson)

  await env.DB.prepare(
    `INSERT INTO song_commits
     (id, repo_project_id, branch_name, parent_commit_id, message, author_id, payload_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      mergeCommitId,
      resolved.repo.id,
      targetBranchRow.name,
      targetBranchRow.head_commit_id,
      mergeMsgVal.value,
      user.id,
      mergedPayloadJson,
      now,
    )
    .run()

  await syncCommitAudioAssets(env, mergeCommitId, mergedPayloadJson)

  await env.DB.prepare(
    'UPDATE song_branches SET head_commit_id = ?, updated_at = ? WHERE id = ?',
  )
    .bind(mergeCommitId, now, targetBranchRow.id)
    .run()

  const updatedPr = await loadPrRow(env, resolved.repo.id, prId)
  const commit: SongCommitInfo = {
    id: mergeCommitId,
    repoProjectId: resolved.repo.id,
    branchName: targetBranchRow.name,
    parentCommitId: targetBranchRow.head_commit_id,
    message: mergeMsgVal.value,
    authorId: user.id,
    authorUsername: user.username,
    createdAt: now,
  }

  return jsonResponse({
    ok: true,
    pullRequest: updatedPr ? mapPrRow(updatedPr) : mapPrRow({ ...prRow, status: 'merged' }),
    commit,
    project: mergedProject,
    version: nextVersion,
  })
}

export async function handleClosePr(
  repoId: string,
  prId: string,
  user: AuthedUser,
  env: Env,
): Promise<Response> {
  if (!PR_ID_PATTERN.test(prId)) {
    return jsonResponse({ error: 'Invalid prId' }, 400)
  }
  const resolved = await resolveRepoProject(env, repoId, user.id)
  if (!resolved.ok) return resolved.response

  const prRow = await loadPrRow(env, resolved.repo.id, prId)
  if (!prRow) {
    return jsonResponse({ error: 'プルリクエストが見つかりません。' }, 404)
  }
  if (prRow.status !== 'open') {
    return jsonResponse({ error: 'この PR はすでにクローズまたはマージされています。' }, 409)
  }

  const now = Date.now()
  await env.DB.prepare(
    `UPDATE song_pull_requests SET status = 'closed', updated_at = ? WHERE id = ?`,
  )
    .bind(now, prId)
    .run()

  const updated = await loadPrRow(env, resolved.repo.id, prId)
  return jsonResponse({
    ok: true,
    pullRequest: updated ? mapPrRow(updated) : mapPrRow({ ...prRow, status: 'closed' }),
  })
}
