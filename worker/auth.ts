export const SESSION_COOKIE_NAME = 'studiofork_session' as const
export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60
export const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000
export const PBKDF2_ITERATIONS = 100_000 as const
const SALT_BYTES = 16
const HASH_BITS = 256
const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{3,24}$/

const textEncoder = new TextEncoder()

export type ValidationResult =
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly error: string }

export function validateUsername(raw: unknown): ValidationResult {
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

export function validatePassword(raw: unknown): ValidationResult {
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

function bytesToHex(bytes: Uint8Array): string {
  let out = ''
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0')
  }
  return out
}

function hexToBytes(hex: string): Uint8Array | null {
  if (hex.length % 2 !== 0) {
    return null
  }
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i += 1) {
    const parsed = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)
    if (Number.isNaN(parsed)) {
      return null
    }
    bytes[i] = parsed
  }
  return bytes
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  const bytesA = hexToBytes(a)
  const bytesB = hexToBytes(b)
  if (!bytesA || !bytesB) {
    return false
  }
  const lenMatch = bytesA.length === bytesB.length
  const compareTarget = lenMatch ? bytesB : bytesA
  let diff = lenMatch ? 0 : 1
  for (let i = 0; i < bytesA.length; i += 1) {
    diff |= bytesA[i] ^ compareTarget[i]
  }
  return diff === 0
}

export async function hashPassword(
  password: string,
  existingSaltHex?: string,
): Promise<{ readonly hashHex: string; readonly saltHex: string }> {
  let salt: Uint8Array
  if (existingSaltHex !== undefined) {
    const decoded = hexToBytes(existingSaltHex)
    if (!decoded || decoded.length === 0) {
      throw new Error('Invalid password salt')
    }
    salt = decoded
  } else {
    salt = new Uint8Array(SALT_BYTES)
    crypto.getRandomValues(salt)
  }

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    HASH_BITS,
  )
  return {
    hashHex: bytesToHex(new Uint8Array(derived)),
    saltHex: bytesToHex(salt),
  }
}

export async function verifyPassword(
  password: string,
  expectedHashHex: string,
  saltHex: string,
): Promise<boolean> {
  try {
    const { hashHex } = await hashPassword(password, saltHex)
    return timingSafeEqualHex(hashHex, expectedHashHex)
  } catch {
    return false
  }
}

export function generateSessionToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return bytesToHex(bytes)
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', textEncoder.encode(value))
  return bytesToHex(new Uint8Array(digest))
}

export function parseSessionCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) {
    return null
  }
  const parts = cookieHeader.split(';')
  for (const part of parts) {
    const eqIndex = part.indexOf('=')
    if (eqIndex < 0) continue
    const name = part.slice(0, eqIndex).trim()
    if (name === SESSION_COOKIE_NAME) {
      const value = part.slice(eqIndex + 1).trim()
      return value.length > 0 ? value : null
    }
  }
  return null
}

function isSecureRequest(requestUrl: string): boolean {
  try {
    return new URL(requestUrl).protocol === 'https:'
  } catch {
    return true
  }
}

export function buildSessionCookie(token: string, requestUrl: string): string {
  const secure = isSecureRequest(requestUrl) ? '; Secure' : ''
  return `${SESSION_COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SECONDS}${secure}`
}

export function buildClearSessionCookie(requestUrl: string): string {
  const secure = isSecureRequest(requestUrl) ? '; Secure' : ''
  return `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`
}

export function verifyCsrf(request: Request): { readonly ok: true } | { readonly ok: false; readonly error: string } {
  const clientHeader = request.headers.get('X-StudioFork-Client')
  if (clientHeader !== '1') {
    return { ok: false, error: 'Missing required CSRF header' }
  }
  const origin = request.headers.get('Origin')
  if (origin) {
    try {
      const requestOrigin = new URL(request.url).origin
      const headerOrigin = new URL(origin).origin
      if (headerOrigin !== requestOrigin) {
        return { ok: false, error: 'Cross-origin request rejected' }
      }
    } catch {
      return { ok: false, error: 'Invalid Origin header' }
    }
  }
  return { ok: true }
}
