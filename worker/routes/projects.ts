import { sanitizeBandId } from '../../src/domain/band.ts'
import { detectVersionConflict } from '../../src/domain/collab.ts'
import { extractReferencedRecAssetIdsFromPayloadJson } from '../../src/domain/storageQuota.ts'
import type { Env } from '../env.ts'
import { jsonResponse, PROJECT_ID_PATTERN, readJsonBody } from '../http.ts'
import {
  deleteProjectAudioAssets,
  runCloudStorageGc,
  syncProjectAudioAssets,
} from '../storage/audioObjectStorage.ts'
import type { AuthedUser } from './auth.ts'

const MAX_PROJECT_JSON_BYTES = 1024 * 1024 // 1 MiB

interface ProjectRow {
  readonly id: string
  readonly owner_id: string
  readonly band_id?: string | null
  readonly git_repo_id?: string | null
  readonly git_branch_name?: string | null
  readonly title: string
  readonly bpm: number
  readonly updated_at: number
  readonly deleted_at: number | null
  readonly is_public: number
  readonly allow_fork: number
  readonly version: number
  readonly payload_json: string
}

function parseProjectPayload(payloadJson: string): unknown {
  try {
    return JSON.parse(payloadJson) as unknown
  } catch {
    return null
  }
}

export async function handleListProjects(user: AuthedUser, env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT p.id, p.owner_id, p.band_id, p.git_repo_id, p.git_branch_name, b.name AS band_name, p.title, p.bpm, p.updated_at,
            p.is_public, p.allow_fork, p.version, p.payload_json,
            u.username AS owner_username,
            CASE WHEN p.owner_id = ? THEN 'owner' ELSE 'editor' END AS my_role,
            CASE
              WHEN p.owner_id = ? THEN 'owner'
              WHEN pc.user_id IS NOT NULL THEN 'collaborator'
              ELSE 'band'
            END AS access_source,
            (SELECT COUNT(*) FROM project_collaborators pc2 WHERE pc2.project_id = p.id) AS collaborator_count
     FROM projects p
     JOIN users u ON u.id = p.owner_id
     LEFT JOIN bands b ON b.id = p.band_id
     LEFT JOIN project_collaborators pc ON pc.project_id = p.id AND pc.user_id = ?
     LEFT JOIN band_members bm ON p.band_id IS NOT NULL AND bm.band_id = p.band_id AND bm.user_id = ?
     WHERE p.deleted_at IS NULL AND (p.owner_id = ? OR pc.user_id IS NOT NULL OR bm.user_id IS NOT NULL)
     ORDER BY p.updated_at DESC`,
  )
    .bind(user.id, user.id, user.id, user.id, user.id)
    .all<
      ProjectRow & {
        band_name: string | null
        owner_username: string
        my_role: string
        access_source: string
        collaborator_count: number
      }
    >()

  const projects = (results ?? []).map((row) => {
    const parsed = parseProjectPayload(row.payload_json)
    let normalizedPayload = parsed
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const record = { ...(parsed as Record<string, unknown>) }
      if (row.band_id) {
        record.bandId = row.band_id
        if (row.band_name) {
          record.folderName = row.band_name
        }
      } else if ('bandId' in record) {
        delete record.bandId
      }
      if (row.git_repo_id) {
        record.gitRepoId = row.git_repo_id
      }
      if (row.git_branch_name) {
        record.gitBranchName = row.git_branch_name
      }
      normalizedPayload = record
    }

    return {
      id: row.id,
      title: row.title,
      bpm: row.bpm,
      updatedAt: row.updated_at,
      isPublic: row.is_public === 1,
      allowFork: row.allow_fork === 1,
      version: row.version,
      ...(row.band_id ? { bandId: row.band_id } : {}),
      ...(row.git_repo_id ? { gitRepoId: row.git_repo_id } : {}),
      ...(row.git_branch_name ? { gitBranchName: row.git_branch_name } : {}),
      ownerUsername: row.owner_username,
      role: row.my_role === 'owner' ? ('owner' as const) : ('editor' as const),
      accessSource:
        row.access_source === 'owner'
          ? ('owner' as const)
          : row.access_source === 'collaborator'
            ? ('collaborator' as const)
            : ('band' as const),
      collaboratorCount: Number(row.collaborator_count ?? 0),
      payload: normalizedPayload,
    }
  })

  return jsonResponse({ projects })
}

export async function handlePutProject(
  projectId: string,
  user: AuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  if (!PROJECT_ID_PATTERN.test(projectId)) {
    return jsonResponse({ error: 'Invalid project id' }, 400)
  }
  const body = await readJsonBody(request, MAX_PROJECT_JSON_BYTES)
  if (!body.ok) {
    return jsonResponse({ error: body.error }, body.status)
  }
  const record = body.data as Record<string, unknown> | null
  const project = record?.project as Record<string, unknown> | null
  if (
    !project ||
    typeof project !== 'object' ||
    project.id !== projectId ||
    typeof project.title !== 'string' ||
    typeof project.bpm !== 'number' ||
    !Number.isFinite(project.bpm) ||
    typeof project.updatedAt !== 'number' ||
    !Number.isFinite(project.updatedAt)
  ) {
    return jsonResponse({ error: 'Invalid project payload' }, 400)
  }

  const existing = await env.DB.prepare(
    `SELECT p.owner_id, p.band_id, p.updated_at, p.deleted_at, p.is_public, p.allow_fork, p.version, p.payload_json,
            pc.role AS collab_role,
            bm.user_id AS band_member_user_id
     FROM projects p
     LEFT JOIN project_collaborators pc ON pc.project_id = p.id AND pc.user_id = ?
     LEFT JOIN band_members bm ON p.band_id IS NOT NULL AND bm.band_id = p.band_id AND bm.user_id = ?
     WHERE p.id = ?`,
  )
    .bind(user.id, user.id, projectId)
    .first<{
      owner_id: string
      band_id: string | null
      updated_at: number
      deleted_at: number | null
      is_public: number
      allow_fork: number
      version: number
      payload_json: string
      collab_role: string | null
      band_member_user_id: string | null
    }>()

  const isOwner = !existing || existing.owner_id === user.id
  const isEditor =
    existing !== null &&
    existing.deleted_at === null &&
    (existing.collab_role === 'editor' || existing.band_member_user_id !== null)

  if (existing && !isOwner && !isEditor) {
    return jsonResponse({ error: 'このプロジェクトを更新する権限がありません。' }, 403)
  }

  const rawBandId = project.bandId
  let nextBandId: string | null = null
  if (rawBandId !== undefined && rawBandId !== null && rawBandId !== '') {
    const cleanBandId = sanitizeBandId(rawBandId)
    if (!cleanBandId) {
      return jsonResponse({ error: 'Invalid bandId' }, 400)
    }
    const memberRow = await env.DB.prepare(
      'SELECT 1 AS found FROM band_members WHERE band_id = ? AND user_id = ?',
    )
      .bind(cleanBandId, user.id)
      .first<{ found: number }>()
    if (!memberRow) {
      return jsonResponse({ error: '所属していないバンドにはプロジェクトを設定できません。' }, 403)
    }
    if (existing && !isOwner && cleanBandId !== existing.band_id) {
      return jsonResponse({ error: 'バンド所属を変更できるのはプロジェクトのオーナーのみです。' }, 403)
    }
    nextBandId = cleanBandId
  } else if (existing && !isOwner && existing.band_id !== null) {
    return jsonResponse({ error: 'バンド所属を変更できるのはプロジェクトのオーナーのみです。' }, 403)
  }

  const normalizedProject: Record<string, unknown> = { ...project }
  if (nextBandId) {
    normalizedProject.bandId = nextBandId
  } else {
    delete normalizedProject.bandId
  }
  const payloadJson = JSON.stringify(normalizedProject)
  if (new TextEncoder().encode(payloadJson).byteLength > MAX_PROJECT_JSON_BYTES) {
    return jsonResponse({ error: 'プロジェクトデータが上限（1 MiB）を超えています。' }, 413)
  }

  const hasExplicitSharing =
    typeof record?.isPublic === 'boolean' || typeof record?.allowFork === 'boolean'

  if (hasExplicitSharing && !isOwner) {
    return jsonResponse({ error: '公開設定を変更できるのはプロジェクトのオーナーのみです。' }, 403)
  }

  const expectedVersion =
    typeof record?.expectedVersion === 'number' ? record.expectedVersion : undefined

  if (
    existing &&
    existing.deleted_at === null &&
    detectVersionConflict(expectedVersion, existing.version)
  ) {
    return jsonResponse(
      {
        error: '他のメンバーによってプロジェクトが更新されています。最新版の取り込みまたは上書きを選択してください。',
        conflict: true,
        id: projectId,
        version: existing.version,
        updatedAt: existing.updated_at,
        project: parseProjectPayload(existing.payload_json),
      },
      409,
    )
  }

  if (
    existing &&
    existing.deleted_at === null &&
    expectedVersion === undefined &&
    project.updatedAt < existing.updated_at &&
    !hasExplicitSharing
  ) {
    return jsonResponse({
      ok: true,
      skipped: true,
      id: projectId,
      updatedAt: existing.updated_at,
      isPublic: existing.is_public === 1,
      allowFork: existing.allow_fork === 1,
      version: existing.version,
    })
  }

  const nextIsPublic =
    isOwner && typeof record?.isPublic === 'boolean'
      ? record.isPublic
        ? 1
        : 0
      : (existing?.is_public ?? 0)
  const nextAllowFork =
    isOwner && typeof record?.allowFork === 'boolean'
      ? record.allowFork
        ? 1
        : 0
      : (existing?.allow_fork ?? 1)
  const nextVersion = existing ? existing.version + 1 : 1
  const nextUpdatedAt = Math.max(Math.round(project.updatedAt), existing?.updated_at ?? 0)
  const clampedBpm = Math.min(240, Math.max(40, Math.round(project.bpm)))
  const forkedFromId =
    typeof project.forkedFromId === 'string' && project.forkedFromId.length > 0
      ? project.forkedFromId
      : null

  if (existing) {
    const updateRes = await env.DB.prepare(
      `UPDATE projects
       SET title = ?, bpm = ?, updated_at = ?, deleted_at = NULL, is_public = ?, allow_fork = ?, version = ?, payload_json = ?, forked_from_id = COALESCE(forked_from_id, ?), band_id = ?
       WHERE id = ? AND version = ?`,
    )
      .bind(
        project.title.slice(0, 200),
        clampedBpm,
        nextUpdatedAt,
        nextIsPublic,
        nextAllowFork,
        nextVersion,
        payloadJson,
        forkedFromId,
        nextBandId,
        projectId,
        existing.version,
      )
      .run()

    if (!updateRes.meta || updateRes.meta.changes === 0) {
      const latest = await env.DB.prepare(
        'SELECT version, updated_at, payload_json FROM projects WHERE id = ?',
      )
        .bind(projectId)
        .first<{ version: number; updated_at: number; payload_json: string }>()
      return jsonResponse(
        {
          error: '他のメンバーによってプロジェクトが更新されています。',
          conflict: true,
          id: projectId,
          version: latest?.version ?? existing.version,
          updatedAt: latest?.updated_at ?? existing.updated_at,
          project: latest ? parseProjectPayload(latest.payload_json) : parseProjectPayload(existing.payload_json),
        },
        409,
      )
    }
  } else {
    await env.DB.prepare(
      `INSERT INTO projects
       (id, owner_id, title, bpm, updated_at, deleted_at, is_public, allow_fork, version, payload_json, forked_from_id, band_id)
       VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        projectId,
        user.id,
        project.title.slice(0, 200),
        clampedBpm,
        nextUpdatedAt,
        nextIsPublic,
        nextAllowFork,
        nextVersion,
        payloadJson,
        forkedFromId,
        nextBandId,
      )
      .run()
  }

  await syncProjectAudioAssets(env, projectId, payloadJson)

  return jsonResponse({
    ok: true,
    id: projectId,
    updatedAt: nextUpdatedAt,
    isPublic: nextIsPublic === 1,
    allowFork: nextAllowFork === 1,
    version: nextVersion,
  })
}

export async function handleDeleteProject(
  projectId: string,
  user: AuthedUser,
  request: Request,
  env: Env,
): Promise<Response> {
  const existing = await env.DB.prepare(
    'SELECT payload_json FROM projects WHERE id = ? AND owner_id = ? AND deleted_at IS NULL',
  )
    .bind(projectId, user.id)
    .first<{ payload_json: string }>()

  if (!existing) {
    return jsonResponse({ error: 'プロジェクトが見つかりません。' }, 404)
  }

  const now = Date.now()
  const result = await env.DB.prepare(
    'UPDATE projects SET deleted_at = ?, updated_at = ? WHERE id = ? AND owner_id = ? AND deleted_at IS NULL',
  )
    .bind(now, now, projectId, user.id)
    .run()

  if (!result.meta || result.meta.changes === 0) {
    return jsonResponse({ error: 'プロジェクトが見つかりません。' }, 404)
  }

  await deleteProjectAudioAssets(env, projectId)

  const url = new URL(request.url)
  const gcParam = url.searchParams.get('gc')
  if (gcParam === '1' || gcParam === 'true') {
    const candidateAssetIds = extractReferencedRecAssetIdsFromPayloadJson(existing.payload_json)
    if (candidateAssetIds.size > 0) {
      const gcResult = await runCloudStorageGc(env, user.id, {
        forceImmediate: true,
        candidateAssetIds,
      })
      return jsonResponse({
        ok: true,
        id: projectId,
        reclaimedAssets: gcResult.deletedAssets,
        freedBytes: gcResult.freedBytes,
      })
    }
    return jsonResponse({ ok: true, id: projectId, reclaimedAssets: 0, freedBytes: 0 })
  }

  return jsonResponse({ ok: true, id: projectId })
}

export async function handleGetPublicProject(projectId: string, env: Env): Promise<Response> {
  if (!PROJECT_ID_PATTERN.test(projectId)) {
    return jsonResponse({ error: 'Invalid project id' }, 400)
  }
  const row = await env.DB.prepare(
    `SELECT p.id, p.title, p.bpm, p.updated_at, p.is_public, p.allow_fork, p.version, p.payload_json, u.username AS owner_username
     FROM projects p
     JOIN users u ON u.id = p.owner_id
     WHERE p.id = ? AND p.is_public = 1 AND p.deleted_at IS NULL`,
  )
    .bind(projectId)
    .first<ProjectRow & { owner_username: string }>()

  if (!row) {
    return jsonResponse({ error: '公開プロジェクトが見つかりません。' }, 404)
  }

  return jsonResponse({
    project: {
      id: row.id,
      title: row.title,
      bpm: row.bpm,
      updatedAt: row.updated_at,
      isPublic: true,
      allowFork: row.allow_fork === 1,
      version: row.version,
      ownerUsername: row.owner_username,
      payload: parseProjectPayload(row.payload_json),
    },
  })
}
