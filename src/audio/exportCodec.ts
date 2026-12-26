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

function readFourCc(view: DataView, offset: number): string {
  return String.fromCharCode(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3),
  )
}

function isLikelyMp3Bytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength >= 3 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    return true // ID3 header
  }
  if (bytes.byteLength >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) {
    return true // MPEG audio frame sync
  }
  return false
}

/**
 * Compress a 16-bit PCM RIFF/WAVE Blob directly into mono MP3 (96 or 128 kbps)
 * without AudioContext using dynamically imported @breezystack/lamejs.
 * Existing MP3 Blobs are returned untouched.
 */
export async function encodeMonoMp3FromWavBlob(
  wavBlob: Blob,
  kbps: 96 | 128,
): Promise<{ readonly blob: Blob; readonly byteLength: number }> {
  const lowerType = wavBlob.type.toLowerCase()
  if (lowerType.includes('mpeg') || lowerType.includes('mp3')) {
    return { blob: wavBlob, byteLength: wavBlob.size }
  }

  const buffer = await wavBlob.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  if (bytes.byteLength < 12) {
    if (isLikelyMp3Bytes(bytes)) {
      return { blob: wavBlob, byteLength: wavBlob.size }
    }
    throw new Error('Invalid WAV blob: too short')
  }

  const view = new DataView(buffer)
  if (readFourCc(view, 0) !== 'RIFF' || readFourCc(view, 8) !== 'WAVE') {
    if (isLikelyMp3Bytes(bytes)) {
      const mp3Blob =
        lowerType === 'audio/mpeg' ? wavBlob : new Blob([buffer], { type: 'audio/mpeg' })
      return { blob: mp3Blob, byteLength: mp3Blob.size }
    }
    throw new Error('Unsupported audio format: expected RIFF/WAVE')
  }

  let audioFormat = 0
  let numChannels = 0
  let sampleRate = 0
  let bitsPerSample = 0
  let dataOffset = -1
  let dataByteLength = 0

  let cursor = 12
  while (cursor + 8 <= view.byteLength) {
    const chunkId = readFourCc(view, cursor)
    const chunkSize = view.getUint32(cursor + 4, true)
    const chunkDataStart = cursor + 8
    if (chunkId === 'fmt ' && chunkDataStart + 16 <= view.byteLength) {
      audioFormat = view.getUint16(chunkDataStart, true)
      numChannels = view.getUint16(chunkDataStart + 2, true)
      sampleRate = view.getUint32(chunkDataStart + 4, true)
      bitsPerSample = view.getUint16(chunkDataStart + 14, true)
    } else if (chunkId === 'data') {
      dataOffset = chunkDataStart
      dataByteLength = Math.min(chunkSize, Math.max(0, view.byteLength - chunkDataStart))
      break
    }
    const nextCursor = chunkDataStart + chunkSize + (chunkSize % 2)
    if (nextCursor <= cursor) {
      break
    }
    cursor = nextCursor
  }

  if (
    audioFormat !== 1 ||
    bitsPerSample !== 16 ||
    numChannels < 1 ||
    sampleRate < 8000 ||
    dataOffset < 12 ||
    dataByteLength < 2
  ) {
    throw new Error('Unsupported WAV header: expected 16-bit PCM')
  }

  const bytesPerFrame = numChannels * 2
  const frameCount = Math.floor(dataByteLength / bytesPerFrame)
  if (frameCount <= 0) {
    throw new Error('WAV contains no PCM frames')
  }

  const monoPcm = new Int16Array(new ArrayBuffer(frameCount * 2))
  if (numChannels === 1) {
    for (let i = 0; i < frameCount; i++) {
      monoPcm[i] = view.getInt16(dataOffset + i * 2, true)
    }
  } else {
    for (let i = 0; i < frameCount; i++) {
      let sum = 0
      const frameBase = dataOffset + i * bytesPerFrame
      for (let ch = 0; ch < numChannels; ch++) {
        sum += view.getInt16(frameBase + ch * 2, true)
      }
      monoPcm[i] = Math.round(sum / numChannels)
    }
  }

  const { Mp3Encoder } = await import('@breezystack/lamejs')
  const encoder = new Mp3Encoder(1, sampleRate, kbps)
  const chunks: Uint8Array<ArrayBuffer>[] = []

  for (let offset = 0; offset < frameCount; offset += MP3_CHUNK_SAMPLES) {
    const end = Math.min(frameCount, offset + MP3_CHUNK_SAMPLES)
    const mp3Buf = encoder.encodeBuffer(monoPcm.subarray(offset, end))
    if (mp3Buf.length > 0) {
      chunks.push(copyToOwnedUint8Array(mp3Buf))
    }
    if (end < frameCount) {
      await new Promise<void>((resolve) => {
        globalThis.setTimeout(resolve, 0)
      })
    }
  }

  const tail = encoder.flush()
  if (tail.length > 0) {
    chunks.push(copyToOwnedUint8Array(tail))
  }

  const blob = new Blob(chunks, { type: 'audio/mpeg' })
  return { blob, byteLength: blob.size }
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
