import { evaluateRateLimitWindow } from '../src/domain/security.ts'
import type { Env } from './env.ts'
import { jsonResponse } from './http.ts'

export { evaluateRateLimitWindow }

export const RATE_LIMIT_POLICIES = {
  login: { limit: 15, windowMs: 15 * 60 * 1000 },
  register: { limit: 10, windowMs: 60 * 60 * 1000 },
  aiSongstarterAnon: { limit: 3, windowMs: 60 * 60 * 1000 },
  aiSongstarterUser: { limit: 20, windowMs: 60 * 60 * 1000 },
  aiMixDoctorAnon: { limit: 5, windowMs: 60 * 60 * 1000 },
  aiMixDoctorUser: { limit: 30, windowMs: 60 * 60 * 1000 },
  invites: { limit: 30, windowMs: 15 * 60 * 1000 },
} as const

export interface RateLimitResult {
  readonly allowed: boolean
  readonly retryAfterSec: number
  readonly remaining: number
}

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get('CF-Connecting-IP')?.trim()
  if (cfIp) {
    return cfIp.slice(0, 64)
  }
  const forwarded = request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim()
  if (forwarded) {
    return forwarded.slice(0, 64)
  }
  return 'local'
}

export async function consumeRateLimit(
  env: Env,
  bucketKey: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): Promise<RateLimitResult> {
  const safeLimit = Math.max(1, Math.floor(limit))
  const safeWindowMs = Math.max(1000, Math.floor(windowMs))
  const nextExpiresAt = now + safeWindowMs

  // Single atomic upsert avoids TOCTOU races under concurrent bursts
  const row = await env.DB.prepare(
    `INSERT INTO rate_limits (bucket_key, count, window_start, expires_at)
     VALUES (?, 1, ?, ?)
     ON CONFLICT(bucket_key) DO UPDATE SET
       count = CASE WHEN rate_limits.expires_at <= excluded.window_start THEN 1 ELSE rate_limits.count + 1 END,
       window_start = CASE WHEN rate_limits.expires_at <= excluded.window_start THEN excluded.window_start ELSE rate_limits.window_start END,
       expires_at = CASE WHEN rate_limits.expires_at <= excluded.window_start THEN excluded.expires_at ELSE rate_limits.expires_at END
     RETURNING count, window_start, expires_at`,
  )
    .bind(bucketKey, now, nextExpiresAt)
    .first<{ count: number; window_start: number; expires_at: number }>()

  const count = Number(row?.count ?? 1)
  const expiresAt = Number(row?.expires_at ?? nextExpiresAt)

  // Opportunistic bounded cleanup on window start keeps expired rows pruned cheaply
  if (count === 1) {
    await env.DB.prepare(
      `DELETE FROM rate_limits
       WHERE bucket_key IN (
         SELECT bucket_key FROM rate_limits WHERE expires_at <= ? LIMIT 100
       )`,
    )
      .bind(now)
      .run()
  }

  if (count > safeLimit) {
    const retryAfterSec = Math.max(1, Math.ceil((expiresAt - now) / 1000))
    return { allowed: false, retryAfterSec, remaining: 0 }
  }

  return {
    allowed: true,
    retryAfterSec: 0,
    remaining: Math.max(0, safeLimit - count),
  }
}

export function rateLimitExceededResponse(retryAfterSec: number): Response {
  const safeRetry = Math.max(1, Math.ceil(retryAfterSec))
  return jsonResponse(
    {
      error: 'リクエスト回数の上限に達しました。しばらくしてから再試行してください。',
      retryAfterSec: safeRetry,
    },
    429,
    { 'Retry-After': String(safeRetry) },
  )
}
