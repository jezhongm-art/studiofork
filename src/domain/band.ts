export const MAX_BAND_NAME_LENGTH = 40 as const
export const MAX_BAND_DESCRIPTION_LENGTH = 200 as const
export const BAND_INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000
export const BAND_ID_PATTERN = /^[a-zA-Z0-9_-]{2,80}$/
const BAND_INVITE_TOKEN_PATTERN = /^[a-f0-9]{64}$/

export type BandRole = 'owner' | 'member'

export interface BandMember {
  readonly userId: string
  readonly username: string
  readonly role: BandRole
  readonly joinedAt: number
}

export interface BandSummary {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly ownerId: string
  readonly ownerUsername: string
  readonly myRole: BandRole
  readonly memberCount: number
  readonly projectCount: number
  readonly members: readonly BandMember[]
  readonly createdAt: number
  readonly updatedAt: number
}

export interface BandInvitePreview {
  readonly token: string
  readonly bandId: string
  readonly bandName: string
  readonly bandDescription: string
  readonly inviterUsername: string
  readonly memberCount: number
  readonly role: BandRole
  readonly expiresAt: number
  readonly valid: boolean
}

export interface BandInviteCreated {
  readonly token: string
  readonly bandId: string
  readonly role: BandRole
  readonly expiresAt: number
  readonly createdAt: number
}

export type BandValidationResult =
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly error: string }

export function validateBandName(raw: unknown): BandValidationResult {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'バンド名は文字列で入力してください。' }
  }
  const trimmed = raw.trim()
  if (trimmed.length === 0) {
    return { ok: false, error: 'バンド名を入力してください（1〜40文字）。' }
  }
  if (trimmed.length > MAX_BAND_NAME_LENGTH) {
    return {
      ok: false,
      error: `バンド名は ${MAX_BAND_NAME_LENGTH} 文字以内で入力してください。`,
    }
  }
  return { ok: true, value: trimmed }
}

export function validateBandDescription(raw: unknown): BandValidationResult {
  if (raw === undefined || raw === null) {
    return { ok: true, value: '' }
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: '説明文は文字列で入力してください。' }
  }
  const trimmed = raw.trim()
  if (trimmed.length > MAX_BAND_DESCRIPTION_LENGTH) {
    return {
      ok: false,
      error: `説明文は ${MAX_BAND_DESCRIPTION_LENGTH} 文字以内で入力してください。`,
    }
  }
  return { ok: true, value: trimmed }
}

export function sanitizeBandId(raw: unknown): string | undefined {
  if (typeof raw !== 'string') {
    return undefined
  }
  const trimmed = raw.trim()
  return BAND_ID_PATTERN.test(trimmed) ? trimmed : undefined
}

export function isValidBandInviteToken(raw: unknown): raw is string {
  return typeof raw === 'string' && BAND_INVITE_TOKEN_PATTERN.test(raw)
}

export function buildBandInviteUrl(origin: string, token: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '')
  return `${cleanOrigin}/band-invite/${encodeURIComponent(token)}`
}
