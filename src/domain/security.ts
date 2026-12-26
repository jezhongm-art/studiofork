export const ALLOWED_AUDIO_MIME_TYPES = [
  'audio/wav',
  'audio/mpeg',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
  'audio/flac',
] as const

export type AllowedAudioMimeType = (typeof ALLOWED_AUDIO_MIME_TYPES)[number]

const ALLOWED_AUDIO_MIME_SET: ReadonlySet<string> = new Set(ALLOWED_AUDIO_MIME_TYPES)

/**
 * Strictly validate and canonicalize an uploaded audio asset MIME type against the whitelist.
 * Strips optional media parameters (e.g. `;codecs=opus`) after matching the base type so no
 * untrusted parameter string is ever persisted or echoed in response headers.
 */
export function normalizeAllowedAudioMimeType(raw: unknown): AllowedAudioMimeType | null {
  if (typeof raw !== 'string') {
    return null
  }
  const baseType = raw.trim().toLowerCase().split(';')[0]?.trim() ?? ''
  if (!ALLOWED_AUDIO_MIME_SET.has(baseType)) {
    return null
  }
  return baseType as AllowedAudioMimeType
}

export interface RateLimitWindowState {
  readonly count: number
  readonly windowStart: number
  readonly expiresAt: number
}

export interface RateLimitWindowDecision {
  readonly allowed: boolean
  readonly nextCount: number
  readonly nextWindowStart: number
  readonly nextExpiresAt: number
  readonly retryAfterSec: number
  readonly remaining: number
}

export function evaluateRateLimitWindow(
  current: RateLimitWindowState | null,
  limit: number,
  windowMs: number,
  now: number,
): RateLimitWindowDecision {
  const safeLimit = Math.max(1, Math.floor(Number.isFinite(limit) ? limit : 1))
  const safeWindowMs = Math.max(1000, Math.floor(Number.isFinite(windowMs) ? windowMs : 1000))
  const isExpired =
    !current || current.expiresAt <= now || now - current.windowStart >= safeWindowMs

  if (isExpired) {
    return {
      allowed: true,
      nextCount: 1,
      nextWindowStart: now,
      nextExpiresAt: now + safeWindowMs,
      retryAfterSec: 0,
      remaining: Math.max(0, safeLimit - 1),
    }
  }

  if (current.count >= safeLimit) {
    const retryAfterSec = Math.max(1, Math.ceil((current.expiresAt - now) / 1000))
    return {
      allowed: false,
      nextCount: current.count,
      nextWindowStart: current.windowStart,
      nextExpiresAt: current.expiresAt,
      retryAfterSec,
      remaining: 0,
    }
  }

  const nextCount = current.count + 1
  return {
    allowed: true,
    nextCount,
    nextWindowStart: current.windowStart,
    nextExpiresAt: current.expiresAt,
    retryAfterSec: 0,
    remaining: Math.max(0, safeLimit - nextCount),
  }
}
