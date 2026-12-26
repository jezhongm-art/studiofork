import { verifyCsrf } from './auth.ts'
import {
  handleAcceptBandInvite,
  handleCreateBand,
  handleCreateBandInvite,
  handleDeleteBand,
  handleGetBandInvitePreview,
  handleListBands,
  handleRemoveBandMember,
  handleUpdateBand,
} from './bands.ts'
import {
  handleAcceptInvite,
  handleCloudForkPublicProject,
  handleCreateComment,
  handleCreateInvite,
  handleDeleteComment,
  handleGetInvitePreview,
  handleGetProjectCollab,
  handleGetPublicFeed,
  handleRemoveCollaborator,
  handleTogglePublicLike,
} from './collab.ts'
import type { Env } from './env.ts'
import { jsonResponse } from './http.ts'
import {
  consumeRateLimit,
  getClientIp,
  RATE_LIMIT_POLICIES,
  rateLimitExceededResponse,
} from './rateLimit.ts'
import { handleAiSongstarter } from './routes/ai.ts'
import {
  handleCompleteAsset,
  handleGetAssetBinary,
  handleGetAssetMeta,
  handleGetStorageUsage,
  handlePutAssetChunk,
  handleRunStorageGc,
} from './routes/assets.ts'
import {
  getAuthenticatedUser,
  handleGetMe,
  handleLogin,
  handleLogout,
  handleRegister,
  type AuthedUser,
} from './routes/auth.ts'
import {
  handleDeleteProject,
  handleGetPublicProject,
  handleListProjects,
  handlePutProject,
} from './routes/projects.ts'
import { getStorageBackend } from './storage/audioObjectStorage.ts'

async function requireAuth(
  request: Request,
  env: Env,
): Promise<{ user: AuthedUser } | { response: Response }> {
  const user = await getAuthenticatedUser(request, env)
  if (!user) {
    return { response: jsonResponse({ error: 'ログインが必要です。' }, 401) }
  }
  return { user }
}

async function checkInviteRateLimit(request: Request, env: Env): Promise<Response | null> {
  const rl = await consumeRateLimit(
    env,
    `invites:ip:${getClientIp(request)}`,
    RATE_LIMIT_POLICIES.invites.limit,
    RATE_LIMIT_POLICIES.invites.windowMs,
  )
  return rl.allowed ? null : rateLimitExceededResponse(rl.retryAfterSec)
}

async function handleApiRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const path = url.pathname
  const method = request.method.toUpperCase()

  if (method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE') {
    const csrf = verifyCsrf(request)
    if (!csrf.ok) return jsonResponse({ error: csrf.error }, 403)
  }

  // Health & AI
  if (method === 'GET' && path === '/api/health') {
    return jsonResponse({
      ok: true,
      storageBackend: getStorageBackend(env),
      aiCapabilities: {
        songstarter: env.AI ? 'workers-ai' : 'local-theory',
        splitter: env.EXTERNAL_SPLITTER_URL ? 'external-gpu' : 'client-hpss',
      },
      timestamp: Date.now(),
    })
  }
  if (method === 'POST' && path === '/api/ai/songstarter') {
    return handleAiSongstarter(request, env)
  }

  // Auth
  if (method === 'POST' && path === '/api/auth/register') return handleRegister(request, env)
  if (method === 'POST' && path === '/api/auth/login') return handleLogin(request, env)
  if (method === 'POST' && path === '/api/auth/logout') return handleLogout(request, env)
  if (method === 'GET' && path === '/api/auth/me') return handleGetMe(request, env)

  // Public feed & public projects
  if (method === 'GET' && path === '/api/public/feed') {
    return handleGetPublicFeed(await getAuthenticatedUser(request, env), env)
  }
  const publicLikeMatch = /^\/api\/public\/projects\/([^/]+)\/like$/.exec(path)
  if (method === 'POST' && publicLikeMatch) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return handleTogglePublicLike(decodeURIComponent(publicLikeMatch[1]), auth.user, env)
  }
  const publicForkMatch = /^\/api\/public\/projects\/([^/]+)\/fork$/.exec(path)
  if (method === 'POST' && publicForkMatch) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return handleCloudForkPublicProject(decodeURIComponent(publicForkMatch[1]), auth.user, env)
  }
  const publicProjectMatch = /^\/api\/public\/projects\/([^/]+)$/.exec(path)
  if (method === 'GET' && publicProjectMatch) {
    return handleGetPublicProject(decodeURIComponent(publicProjectMatch[1]), env)
  }

  // Band invites & bands
  const bandInviteAcceptMatch = /^\/api\/band-invites\/([^/]+)\/accept$/.exec(path)
  if (method === 'POST' && bandInviteAcceptMatch) {
    const blocked = await checkInviteRateLimit(request, env)
    if (blocked) return blocked
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return handleAcceptBandInvite(decodeURIComponent(bandInviteAcceptMatch[1]), auth.user, env)
  }
  const bandInvitePreviewMatch = /^\/api\/band-invites\/([^/]+)$/.exec(path)
  if (method === 'GET' && bandInvitePreviewMatch) {
    const blocked = await checkInviteRateLimit(request, env)
    if (blocked) return blocked
    return handleGetBandInvitePreview(decodeURIComponent(bandInvitePreviewMatch[1]), env)
  }
  if (path === '/api/bands' && (method === 'GET' || method === 'POST')) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return method === 'GET' ? handleListBands(auth.user, env) : handleCreateBand(auth.user, request, env)
  }
  const bandInvitesMatch = /^\/api\/bands\/([^/]+)\/invites$/.exec(path)
  if (method === 'POST' && bandInvitesMatch) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return handleCreateBandInvite(decodeURIComponent(bandInvitesMatch[1]), auth.user, env)
  }
  const bandMemberMatch = /^\/api\/bands\/([^/]+)\/members\/([^/]+)$/.exec(path)
  if (method === 'DELETE' && bandMemberMatch) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return handleRemoveBandMember(
      decodeURIComponent(bandMemberMatch[1]),
      decodeURIComponent(bandMemberMatch[2]),
      auth.user,
      env,
    )
  }
  const bandMatch = /^\/api\/bands\/([^/]+)$/.exec(path)
  if (bandMatch && (method === 'PATCH' || method === 'DELETE')) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    const bandId = decodeURIComponent(bandMatch[1])
    return method === 'PATCH'
      ? handleUpdateBand(bandId, auth.user, request, env)
      : handleDeleteBand(bandId, auth.user, env)
  }

  // Project invites & collaboration
  const inviteAcceptMatch = /^\/api\/invites\/([^/]+)\/accept$/.exec(path)
  if (method === 'POST' && inviteAcceptMatch) {
    const blocked = await checkInviteRateLimit(request, env)
    if (blocked) return blocked
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return handleAcceptInvite(decodeURIComponent(inviteAcceptMatch[1]), auth.user, env)
  }
  const invitePreviewMatch = /^\/api\/invites\/([^/]+)$/.exec(path)
  if (method === 'GET' && invitePreviewMatch) {
    const blocked = await checkInviteRateLimit(request, env)
    if (blocked) return blocked
    return handleGetInvitePreview(decodeURIComponent(invitePreviewMatch[1]), env)
  }
  const projectInvitesMatch = /^\/api\/projects\/([^/]+)\/invites$/.exec(path)
  if (method === 'POST' && projectInvitesMatch) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return handleCreateInvite(decodeURIComponent(projectInvitesMatch[1]), auth.user, env)
  }
  const projectCollabMatch = /^\/api\/projects\/([^/]+)\/collab$/.exec(path)
  if (method === 'GET' && projectCollabMatch) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return handleGetProjectCollab(decodeURIComponent(projectCollabMatch[1]), auth.user, env)
  }
  const projectCollaboratorMatch = /^\/api\/projects\/([^/]+)\/collaborators\/([^/]+)$/.exec(path)
  if (method === 'DELETE' && projectCollaboratorMatch) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return handleRemoveCollaborator(
      decodeURIComponent(projectCollaboratorMatch[1]),
      decodeURIComponent(projectCollaboratorMatch[2]),
      auth.user,
      env,
    )
  }
  const projectCommentDeleteMatch = /^\/api\/projects\/([^/]+)\/comments\/([^/]+)$/.exec(path)
  if (method === 'DELETE' && projectCommentDeleteMatch) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return handleDeleteComment(
      decodeURIComponent(projectCommentDeleteMatch[1]),
      decodeURIComponent(projectCommentDeleteMatch[2]),
      auth.user,
      env,
    )
  }
  const projectCommentsMatch = /^\/api\/projects\/([^/]+)\/comments$/.exec(path)
  if (method === 'POST' && projectCommentsMatch) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return handleCreateComment(decodeURIComponent(projectCommentsMatch[1]), auth.user, request, env)
  }

  // Storage usage & GC
  if ((method === 'GET' && path === '/api/storage/usage') || (method === 'POST' && path === '/api/storage/gc')) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return method === 'GET'
      ? handleGetStorageUsage(auth.user, env)
      : handleRunStorageGc(auth.user, request, env)
  }

  // Projects
  if (method === 'GET' && path === '/api/projects') {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return handleListProjects(auth.user, env)
  }
  const projectMatch = /^\/api\/projects\/([^/]+)$/.exec(path)
  if (projectMatch && (method === 'PUT' || method === 'DELETE')) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    const projectId = decodeURIComponent(projectMatch[1])
    return method === 'PUT'
      ? handlePutProject(projectId, auth.user, request, env)
      : handleDeleteProject(projectId, auth.user, request, env)
  }

  // Assets
  const assetMetaMatch = /^\/api\/assets\/([^/]+)\/meta$/.exec(path)
  if (method === 'GET' && assetMetaMatch) {
    return handleGetAssetMeta(decodeURIComponent(assetMetaMatch[1]), request, env)
  }
  const assetChunkMatch = /^\/api\/assets\/([^/]+)\/chunks\/(\d+)$/.exec(path)
  if (method === 'PUT' && assetChunkMatch) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return handlePutAssetChunk(
      decodeURIComponent(assetChunkMatch[1]),
      assetChunkMatch[2],
      auth.user,
      request,
      env,
    )
  }
  const assetCompleteMatch = /^\/api\/assets\/([^/]+)\/complete$/.exec(path)
  if (method === 'POST' && assetCompleteMatch) {
    const auth = await requireAuth(request, env)
    if ('response' in auth) return auth.response
    return handleCompleteAsset(decodeURIComponent(assetCompleteMatch[1]), auth.user, request, env)
  }
  const assetBinaryMatch = /^\/api\/assets\/([^/]+)$/.exec(path)
  if (method === 'GET' && assetBinaryMatch) {
    return handleGetAssetBinary(decodeURIComponent(assetBinaryMatch[1]), request, env)
  }

  return jsonResponse({ error: 'Not Found' }, 404)
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApiRequest(request, env)
      } catch (error) {
        console.error('[worker-api-error]', {
          path: url.pathname,
          method: request.method,
          error: error instanceof Error ? error.message : String(error),
        })
        return jsonResponse({ error: 'サーバー内部エラーが発生しました。' }, 500)
      }
    }
    if (env.ASSETS) {
      return env.ASSETS.fetch(request)
    }
    return new Response('Not Found', { status: 404 })
  },
} satisfies ExportedHandler<Env>
