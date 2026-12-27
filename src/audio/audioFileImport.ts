import {
  clampTick,
  secondsToTicks,
  snapTicks,
  TICKS_PER_SIXTEENTH,
} from '../domain/timebase.ts'
import { MIN_CLIP_TICKS, type Clip, type Tick } from '../types/studio.ts'
import { computePeaksFromSamples, DEFAULT_PEAK_BINS, MAX_PEAK_BINS } from './peaks.ts'
import {
  createWavHeader,
  float32ToInt16,
  MAX_RECORDING_DURATION_SEC,
} from './wavCodec.ts'

export const SUPPORTED_AUDIO_IMPORT_EXTENSIONS = [
  '.wav',
  '.mp3',
  '.m4a',
  '.ogg',
  '.aac',
  '.flac',
  '.webm',
] as const

export const AUDIO_FILE_INPUT_ACCEPT =
  '.wav,.mp3,.m4a,.ogg,audio/wav,audio/x-wav,audio/mpeg,audio/mp4,audio/ogg,audio/*'

export type AudioImportErrorCode =
  | 'unsupported-type'
  | 'empty-file'
  | 'file-too-large'
  | 'decode-failed'
  | 'invalid-duration'
  | 'duration-too-long'

export type AudioImportValidationResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly code: AudioImportErrorCode; readonly message: string }

export class AudioFileImportError extends Error {
  readonly code: AudioImportErrorCode

  constructor(code: AudioImportErrorCode, message: string, cause?: unknown) {
    super(message, cause !== undefined ? { cause } : undefined)
    this.name = 'AudioFileImportError'
    this.code = code
  }
}

export interface DecodedAudioImportResult {
  readonly wavBlob: Blob
  readonly peaks: readonly number[]
  readonly durationSec: number
  readonly sampleRate: number
  readonly byteLength: number
  readonly clipName: string
}

export interface BuildImportedAudioClipParams {
  readonly clipId: string
  readonly assetId: string
  readonly fileName: string
  readonly startTick: Tick
  readonly durationSec: number
  readonly bpm: number
}

export function isSupportedAudioFileMeta(fileName: string, mimeType = ''): boolean {
  const lowerName = fileName.trim().toLowerCase()
  const hasSupportedExt = SUPPORTED_AUDIO_IMPORT_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext),
  )
  if (hasSupportedExt) {
    return true
  }
  const lowerMime = mimeType.trim().toLowerCase()
  return lowerMime.startsWith('audio/')
}

export function validateAudioImportFileMeta(
  fileName: string,
  byteLength: number,
  mimeType = '',
): AudioImportValidationResult {
  const displayName = fileName.trim() || '音声ファイル'
  if (!isSupportedAudioFileMeta(displayName, mimeType)) {
    return {
      ok: false,
      code: 'unsupported-type',
      message: `「${displayName}」は非対応のファイル形式です（WAV / MP3 / M4A / OGG に対応）。`,
    }
  }
  if (!Number.isFinite(byteLength) || byteLength <= 0) {
    return {
      ok: false,
      code: 'empty-file',
      message: `「${displayName}」は空のファイルのため読み込めません。`,
    }
  }
  return { ok: true }
}

export function validateDecodedAudioDuration(
  fileName: string,
  durationSec: number,
): AudioImportValidationResult {
  const displayName = fileName.trim() || '音声ファイル'
  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    return {
      ok: false,
      code: 'invalid-duration',
      message: `「${displayName}」の音声データを解析できませんでした。`,
    }
  }
  if (durationSec > MAX_RECORDING_DURATION_SEC) {
    return {
      ok: false,
      code: 'duration-too-long',
      message: `「${displayName}」は長さ上限（${MAX_RECORDING_DURATION_SEC} 秒）を超えています。`,
    }
  }
  return { ok: true }
}

export function isRiffWaveBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 12) {
    return false
  }
  return (
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x41 && // A
    bytes[10] === 0x56 && // V
    bytes[11] === 0x45 // E
  )
}

function isPcm16RiffWaveBytes(bytes: Uint8Array): boolean {
  if (!isRiffWaveBytes(bytes) || bytes.byteLength < 36) {
    return false
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let cursor = 12
  while (cursor + 8 <= view.byteLength) {
    const chunkId =
      String.fromCharCode(
        view.getUint8(cursor),
        view.getUint8(cursor + 1),
        view.getUint8(cursor + 2),
        view.getUint8(cursor + 3),
      )
    const chunkSize = view.getUint32(cursor + 4, true)
    const chunkDataStart = cursor + 8
    if (chunkId === 'fmt ' && chunkDataStart + 16 <= view.byteLength) {
      const audioFormat = view.getUint16(chunkDataStart, true)
      const numChannels = view.getUint16(chunkDataStart + 2, true)
      const sampleRate = view.getUint32(chunkDataStart + 4, true)
      const bitsPerSample = view.getUint16(chunkDataStart + 14, true)
      return audioFormat === 1 && bitsPerSample === 16 && numChannels >= 1 && sampleRate >= 8000
    }
    const nextCursor = chunkDataStart + chunkSize + (chunkSize % 2)
    if (nextCursor <= cursor) {
      break
    }
    cursor = nextCursor
  }
  return false
}

export function stripAudioFileExtension(fileName: string): string {
  const trimmed = fileName.trim()
  if (!trimmed) {
    return 'Imported Audio'
  }
  const withoutExt = trimmed.replace(/\.[^.]+$/, '').trim()
  const resolved = withoutExt || trimmed
  return resolved.slice(0, 48)
}

export function mixChannelsToMonoFloat32(
  channels: readonly Float32Array[],
): Float32Array<ArrayBuffer> {
  if (channels.length === 0) {
    return new Float32Array(new ArrayBuffer(0))
  }
  const length = channels[0].length
  const out = new Float32Array(new ArrayBuffer(length * 4))
  const channelCount = channels.length
  if (channelCount === 1) {
    const src = channels[0]
    for (let i = 0; i < length; i++) {
      const v = src[i]
      out[i] = Number.isFinite(v) ? v : 0
    }
    return out
  }
  const scale = 1 / channelCount
  for (let i = 0; i < length; i++) {
    let sum = 0
    for (let ch = 0; ch < channelCount; ch++) {
      const v = channels[ch][i]
      if (Number.isFinite(v)) {
        sum += v
      }
    }
    out[i] = sum * scale
  }
  return out
}

export function encodeMonoFloat32ToWavBlob(
  monoSamples: Float32Array,
  sampleRate: number,
): Blob {
  const pcm = float32ToInt16(monoSamples)
  const header = createWavHeader(pcm.length * 2, sampleRate, 1)
  return new Blob([header, pcm], { type: 'audio/wav' })
}

export function buildImportedAudioClipMeta({
  clipId,
  assetId,
  fileName,
  startTick,
  durationSec,
  bpm,
}: BuildImportedAudioClipParams): Clip {
  const safeStartTick = clampTick(snapTicks(startTick, TICKS_PER_SIXTEENTH))
  const safeDurationSec =
    Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0.1
  const durationTicks = Math.max(MIN_CLIP_TICKS, secondsToTicks(safeDurationSec, bpm))
  return {
    id: clipId,
    kind: 'audio',
    name: stripAudioFileExtension(fileName),
    startTick: safeStartTick,
    durationTicks,
    assetId,
    durationSec: safeDurationSec,
    sourceOffsetSec: 0,
    sourceTotalDurationSec: safeDurationSec,
  }
}

export async function decodeAudioFileForImport(
  file: File,
  decodeCtx: BaseAudioContext,
): Promise<DecodedAudioImportResult> {
  const metaCheck = validateAudioImportFileMeta(file.name, file.size, file.type)
  if (!metaCheck.ok) {
    throw new AudioFileImportError(metaCheck.code, metaCheck.message)
  }

  let arrayBuf: ArrayBuffer
  try {
    arrayBuf = await file.arrayBuffer()
  } catch (error) {
    throw new AudioFileImportError(
      'decode-failed',
      `「${file.name}」の読み込みに失敗しました。`,
      error,
    )
  }

  const sizeCheck = validateAudioImportFileMeta(file.name, arrayBuf.byteLength, file.type)
  if (!sizeCheck.ok) {
    throw new AudioFileImportError(sizeCheck.code, sizeCheck.message)
  }

  let decoded: AudioBuffer
  try {
    decoded = await decodeCtx.decodeAudioData(arrayBuf.slice(0))
  } catch (error) {
    throw new AudioFileImportError(
      'decode-failed',
      `「${file.name}」の音声デコードに失敗しました。破損しているか非対応の形式です。`,
      error,
    )
  }

  const durCheck = validateDecodedAudioDuration(file.name, decoded.duration)
  if (!durCheck.ok) {
    throw new AudioFileImportError(durCheck.code, durCheck.message)
  }

  const channels: Float32Array[] = []
  for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
    channels.push(decoded.getChannelData(ch))
  }
  const mono = mixChannelsToMonoFloat32(channels)
  const targetBins = Math.min(
    MAX_PEAK_BINS,
    Math.max(DEFAULT_PEAK_BINS, Math.ceil(decoded.duration * 16)),
  )
  const peaks = computePeaksFromSamples(mono, targetBins)

  const rawBytes = new Uint8Array(arrayBuf)
  // Pass through 16-bit PCM WAV directly (stereo is downmixed on MP3 upload); normalize 24-bit/32-bit float WAV so MP3 auto-compression works.
  const wavBlob = isPcm16RiffWaveBytes(rawBytes)
    ? new Blob([arrayBuf], { type: 'audio/wav' })
    : encodeMonoFloat32ToWavBlob(mono, decoded.sampleRate || 48000)

  return {
    wavBlob,
    peaks,
    durationSec: decoded.duration,
    sampleRate: decoded.sampleRate || 48000,
    byteLength: wavBlob.size,
    clipName: stripAudioFileExtension(file.name),
  }
}
