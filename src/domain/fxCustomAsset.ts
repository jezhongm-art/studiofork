export const MAX_NAM_FILE_BYTES = 5 * 1024 * 1024 // 5 MiB
export const MAX_IR_FILE_BYTES = 5 * 1024 * 1024 // 5 MiB
export const MAX_IR_DURATION_SEC = 2.0
export const MAX_CUSTOM_ASSET_NAME_LENGTH = 64

export type ValidateNamModelResult =
  | { readonly ok: true; readonly architecture: string; readonly sampleRate?: number }
  | { readonly ok: false; readonly error: string }

export type ValidateCustomIrResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: string }

function formatMiB(bytes: number): string {
  return `${Math.round((bytes / (1024 * 1024)) * 10) / 10} MiB`
}

/**
 * Pure validator for Neural Amp Modeler (.nam) JSON model files.
 */
export function validateNamModelJson(bytes: Uint8Array): ValidateNamModelResult {
  if (bytes.byteLength === 0) {
    return { ok: false, error: '.nam ファイルが空です。' }
  }
  if (bytes.byteLength > MAX_NAM_FILE_BYTES) {
    return {
      ok: false,
      error: `.nam ファイルのサイズ上限（${formatMiB(MAX_NAM_FILE_BYTES)}）を超えています。`,
    }
  }

  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return { ok: false, error: '.nam ファイルの文字エンコーディングが不正です（UTF-8 JSON のみ対応）。' }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, error: '.nam ファイルの JSON 解析に失敗しました。' }
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, error: '.nam ファイルの形式が不正です（JSON オブジェクトが必要です）。' }
  }

  const record = parsed as Record<string, unknown>
  const architecture = record.architecture
  if (typeof architecture !== 'string' || architecture.trim().length === 0) {
    return { ok: false, error: '.nam モデルに architecture フィールドがありません。' }
  }

  const weights = record.weights
  if (!Array.isArray(weights) || weights.length === 0) {
    return { ok: false, error: '.nam モデルに有効な weights（数値配列）がありません。' }
  }
  for (let i = 0; i < weights.length; i++) {
    const w = weights[i]
    if (typeof w !== 'number' || !Number.isFinite(w)) {
      return { ok: false, error: '.nam モデルの weights に数値以外の値が含まれています。' }
    }
  }

  const rawSampleRate = record.sample_rate ?? record.sampleRate
  const sampleRate =
    typeof rawSampleRate === 'number' && Number.isFinite(rawSampleRate) && rawSampleRate > 0
      ? rawSampleRate
      : undefined

  return sampleRate !== undefined
    ? { ok: true, architecture: architecture.trim(), sampleRate }
    : { ok: true, architecture: architecture.trim() }
}

/**
 * Pure validator for custom cabinet Impulse Response (.wav) files.
 * Checks byte size limits and RIFF/WAVE header signature.
 */
export function validateCustomIrFile(bytes: Uint8Array, filename: string): ValidateCustomIrResult {
  if (bytes.byteLength === 0) {
    return { ok: false, error: 'IR ファイルが空です。' }
  }
  if (bytes.byteLength > MAX_IR_FILE_BYTES) {
    return {
      ok: false,
      error: `IR ファイルのサイズ上限（${formatMiB(MAX_IR_FILE_BYTES)}）を超えています。`,
    }
  }
  if (bytes.byteLength < 12) {
    return { ok: false, error: '有効な WAV (RIFF/WAVE) ファイルではありません。' }
  }

  // 'RIFF' at offset 0..3 and 'WAVE' at offset 8..11
  const isRiff =
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
  const isWave =
    bytes[8] === 0x57 && bytes[9] === 0x41 && bytes[10] === 0x56 && bytes[11] === 0x45
  if (!isRiff || !isWave) {
    const label = filename.trim() ? `（${filename.trim()}）` : ''
    return {
      ok: false,
      error: `WAV (RIFF/WAVE) 形式の IR ファイルのみ対応しています${label}。`,
    }
  }

  return { ok: true }
}

/**
 * Sanitizes a user-supplied custom asset filename for display:
 * strips directory path, removes control characters, trims known extensions, and caps at 64 chars.
 */
export function sanitizeCustomAssetName(filename: string): string {
  const base = filename.split(/[\\/]/).pop() ?? ''
  const cleaned = base
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x1f\x7f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\.(nam|json|wav)$/i, '')
    .trim()

  if (cleaned.length === 0) {
    return 'Untitled'
  }
  return cleaned.length > MAX_CUSTOM_ASSET_NAME_LENGTH
    ? cleaned.slice(0, MAX_CUSTOM_ASSET_NAME_LENGTH).trimEnd()
    : cleaned
}
