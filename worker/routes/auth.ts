import {
  buildClearSessionCookie,
  buildSessionCookie,
  generateSessionToken,
  hashPassword,
  parseSessionCookie,
  SESSION_TTL_MS,
  sha256Hex,
  validatePassword,
  validateUsername,
  verifyPassword,
} from '../auth.ts'
import type { Env } from '../env.ts'
import { jsonResponse, readJsonBody } from '../http.ts'
import {
  consumeRateLimit,
  getClientIp,
  RATE_LIMIT_POLICIES,
  rateLimitExceededResponse,
} from '../rateLimit.ts'

export interface AuthedUser {
  readonly id: string
  readonly username: string
}

export async function getAuthenticatedUser(request: Request, env: Env): Promise<AuthedUser | null> {
  const token = parseSessionCookie(request.headers.get('Cookie'))
  if (!token) {
    return null
  }
  const tokenHash = await sha256Hex(token)
  const now = Date.now()
  const row = await env.DB.prepare(
    `SELECT u.id, u.username
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
  )
    .bind(tokenHash, now)
    .first<{ id: string; username: string }>()

  return row ? { id: row.id, username: row.username } : null
}

export async function createSessionForUser(
  env: Env,
  userId: string,
  requestUrl: string,
): Promise<string> {
  const token = generateSessionToken()
  const tokenHash = await sha256Hex(token)
  const now = Date.now()
  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
  )
    .bind(tokenHash, userId, now + SESSION_TTL_MS, now)
    .run()
  return buildSessionCookie(token, requestUrl)
}

export async function handleRegister(request: Request, env: Env): Promise<Response> {
  const rl = await consumeRateLimit(
    env,
    `auth:register:ip:${getClientIp(request)}`,
    RATE_LIMIT_POLICIES.register.limit,
    RATE_LIMIT_POLICIES.register.windowMs,
  )
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterSec)
  }

  const body = await readJsonBody(request, 8 * 1024)
  if (!body.ok) {
    return jsonResponse({ error: body.error }, body.status)
  }
  const record = body.data as Record<string, unknown> | null
  const usernameRes = validateUsername(record?.username)
  if (!usernameRes.ok) {
    return jsonResponse({ error: usernameRes.error }, 400)
  }
  const passwordRes = validatePassword(record?.password)
  if (!passwordRes.ok) {
    return jsonResponse({ error: passwordRes.error }, 400)
  }

  const existing = await env.DB.prepare('SELECT id FROM users WHERE username = ?')
    .bind(usernameRes.value)
    .first<{ id: string }>()
  if (existing) {
    return jsonResponse({ error: 'このユーザー名はすでに使用されています。' }, 409)
  }

  const userId = crypto.randomUUID()
  const { hashHex, saltHex } = await hashPassword(passwordRes.value)
  const now = Date.now()

  try {
    await env.DB.prepare(
      'INSERT INTO users (id, username, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(userId, usernameRes.value, hashHex, saltHex, now)
      .run()
  } catch {
    return jsonResponse({ error: 'このユーザー名はすでに使用されています。' }, 409)
  }

  const cookie = await createSessionForUser(env, userId, request.url)
  return jsonResponse(
    { user: { id: userId, username: usernameRes.value } },
    201,
    { 'Set-Cookie': cookie },
  )
}

export async function handleLogin(request: Request, env: Env): Promise<Response> {
  const rl = await consumeRateLimit(
    env,
    `auth:login:ip:${getClientIp(request)}`,
    RATE_LIMIT_POLICIES.login.limit,
    RATE_LIMIT_POLICIES.login.windowMs,
  )
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterSec)
  }

  const body = await readJsonBody(request, 8 * 1024)
  if (!body.ok) {
    return jsonResponse({ error: body.error }, body.status)
  }
  const record = body.data as Record<string, unknown> | null
  const usernameRes = validateUsername(record?.username)
  const passwordRes = validatePassword(record?.password)
  if (!usernameRes.ok || !passwordRes.ok) {
    return jsonResponse({ error: 'ユーザー名またはパスワードが正しくありません。' }, 401)
  }

  const userRow = await env.DB.prepare(
    'SELECT id, username, password_hash, password_salt FROM users WHERE username = ?',
  )
    .bind(usernameRes.value)
    .first<{
      id: string
      username: string
      password_hash: string
      password_salt: string
    }>()

  if (!userRow) {
    return jsonResponse({ error: 'ユーザー名またはパスワードが正しくありません。' }, 401)
  }

  const valid = await verifyPassword(
    passwordRes.value,
    userRow.password_hash,
    userRow.password_salt,
  )
  if (!valid) {
    return jsonResponse({ error: 'ユーザー名またはパスワードが正しくありません。' }, 401)
  }

  // Opportunistic expired session cleanup
  await env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(Date.now()).run()

  const cookie = await createSessionForUser(env, userRow.id, request.url)
  return jsonResponse(
    { user: { id: userRow.id, username: userRow.username } },
    200,
    { 'Set-Cookie': cookie },
  )
}

export async function handleLogout(request: Request, env: Env): Promise<Response> {
  const token = parseSessionCookie(request.headers.get('Cookie'))
  if (token) {
    const tokenHash = await sha256Hex(token)
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run()
  }
  return jsonResponse(
    { ok: true },
    200,
    { 'Set-Cookie': buildClearSessionCookie(request.url) },
  )
}

export async function handleGetMe(request: Request, env: Env): Promise<Response> {
  const user = await getAuthenticatedUser(request, env)
  return jsonResponse({ user })
}
