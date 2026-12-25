import { clampBpm } from '../domain/timebase.ts'
import { createWavHeader, float32ToInt16 } from './wavCodec.ts'

const MP3_FRAME_SAMPLES = 1152
const MP3_BLOCKS_PER_SLICE = 8
const MP3_CHUNK_SAMPLES = MP3_FRAME_SAMPLES * MP3_BLOCKS_PER_SLICE

function createAbortError(): Error {
  if (typeof DOMException === 'function') {
    return new DOMException('Export cancelled', 'AbortError')
  }
  const error = new Error('Export cancelled')
  error.name = 'AbortError'
  return error
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw createAbortError()
  }
}

function copyToOwnedUint8Array(src: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(src.byteLength))
  out.set(src)
  return out
}

function padInt16ToLength(src: Int16Array<ArrayBuffer>, length: number): Int16Array<ArrayBuffer> {
  if (src.length === length) {
    return src
  }
  const padded = new Int16Array(new ArrayBuffer(length * 2))
  padded.set(src.subarray(0, Math.min(src.length, length)))
  return padded
}

/**
 * Encode stereo Float32 PCM channels into a 16-bit little-endian interleaved RIFF/WAVE Blob.
 */
export function encodeStereoWav16(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
): Blob {
  const safeSampleRate = Math.max(1, Math.floor(Number.isFinite(sampleRate) ? sampleRate : 44100))
  const frameCount = Math.max(left.length, right.length)
  const leftPcm = float32ToInt16(left)
  const rightPcm = float32ToInt16(right)

  const interleaved = new Int16Array(new ArrayBuffer(frameCount * 4))
  for (let i = 0; i < frameCount; i++) {
    interleaved[i * 2] = i < leftPcm.length ? leftPcm[i] : 0
    interleaved[i * 2 + 1] = i < rightPcm.length ? rightPcm[i] : 0
  }

  const header = createWavHeader(interleaved.byteLength, safeSampleRate, 2)
  return new Blob([header, interleaved], { type: 'audio/wav' })
}

/**
 * Encode stereo Float32 PCM channels into MP3 using dynamically imported @breezystack/lamejs.
 * Yields to the event loop between slices to avoid freezing the UI and supports AbortSignal.
 */
export async function encodeStereoMp3(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  kbps: 192 | 320,
  onProgress?: (ratio: number) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  throwIfAborted(signal)

  const { Mp3Encoder } = await import('@breezystack/lamejs')
  throwIfAborted(signal)

  const safeSampleRate = Math.max(8000, Math.floor(Number.isFinite(sampleRate) ? sampleRate : 44100))
  const frameCount = Math.max(left.length, right.length)
  const leftPcm = padInt16ToLength(float32ToInt16(left), frameCount)
  const rightPcm = padInt16ToLength(float32ToInt16(right), frameCount)

  const encoder = new Mp3Encoder(2, safeSampleRate, kbps)
  const chunks: Uint8Array<ArrayBuffer>[] = []

  onProgress?.(0)

  for (let offset = 0; offset < frameCount; offset += MP3_CHUNK_SAMPLES) {
    throwIfAborted(signal)
    const end = Math.min(frameCount, offset + MP3_CHUNK_SAMPLES)
    const mp3Buf = encoder.encodeBuffer(
      leftPcm.subarray(offset, end),
      rightPcm.subarray(offset, end),
    )
    if (mp3Buf.length > 0) {
      chunks.push(copyToOwnedUint8Array(mp3Buf))
    }
    onProgress?.(frameCount > 0 ? Math.min(1, end / frameCount) : 1)
    if (end < frameCount) {
      await new Promise<void>((resolve) => {
        globalThis.setTimeout(resolve, 0)
      })
    }
  }

  throwIfAborted(signal)
  const tail = encoder.flush()
  if (tail.length > 0) {
    chunks.push(copyToOwnedUint8Array(tail))
  }
  onProgress?.(1)

  return new Blob(chunks, { type: 'audio/mpeg' })
}

function sanitizeFilenameSegment(raw: string, maxLen: number): string {
  let cleaned = ''
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i)
    cleaned += code <= 0x1f ? '_' : raw[i]
  }
  return cleaned
    .replace(/[<>:"/\\|?*]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[._]+|[._]+$/g, '')
    .slice(0, maxLen)
}

/**
 * Build a filesystem-safe export filename from project title, BPM, extension, and optional track suffix.
 */
export function buildExportFilename(
  title: string,
  bpm: number,
  ext: 'wav' | 'mp3' | 'mid',
  suffix?: string,
): string {
  const sanitizedTitle = sanitizeFilenameSegment(title, 80)
  const base = sanitizedTitle.length > 0 ? sanitizedTitle : 'studiofork-project'
  const safeBpm = clampBpm(bpm)
  const sanitizedSuffix = suffix ? sanitizeFilenameSegment(suffix, 48) : ''
  return sanitizedSuffix.length > 0
    ? `${base}_${sanitizedSuffix}_${safeBpm}bpm.${ext}`
    : `${base}_${safeBpm}bpm.${ext}`
}
