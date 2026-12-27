// Admin CLI: generate a D1 password reset command matching worker/auth.ts hashPassword.
// Usage: node scripts/reset-user-password.mjs <username> <newPassword>
import { webcrypto } from 'node:crypto'

const PBKDF2_ITERATIONS = 100_000
const SALT_BYTES = 16
const HASH_BITS = 256
const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{3,24}$/

const textEncoder = new TextEncoder()

function bytesToHex(bytes) {
  let out = ''
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0')
  }
  return out
}

async function hashPassword(password) {
  const salt = new Uint8Array(SALT_BYTES)
  webcrypto.getRandomValues(salt)
  const keyMaterial = await webcrypto.subtle.importKey(
    'raw',
    textEncoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const derived = await webcrypto.subtle.deriveBits(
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

const args = process.argv.slice(2)
if (args.length < 2) {
  console.error('Usage: node scripts/reset-user-password.mjs <username> <newPassword>')
  process.exit(1)
}

const username = args[0].trim()
const newPassword = args[1]

if (!USERNAME_PATTERN.test(username)) {
  console.error('ユーザー名は 3〜24 文字の英数字・アンダースコア（_）・ハイフン（-）で入力してください。')
  process.exit(1)
}
if (newPassword.length < 8 || newPassword.length > 128) {
  console.error('パスワードは 8〜128 文字で入力してください。')
  process.exit(1)
}

const { hashHex, saltHex } = await hashPassword(newPassword)
const sql = `UPDATE users SET password_hash = '${hashHex}', password_salt = '${saltHex}' WHERE username = '${username}'; DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE username = '${username}');`
console.log(`npx wrangler d1 execute studiofork-db --remote --command "${sql}"`)
