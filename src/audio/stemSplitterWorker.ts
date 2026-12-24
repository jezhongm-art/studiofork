import {
  FOUR_STEM_DESCRIPTORS,
  splitAudioStems,
  TWO_STEM_DESCRIPTORS,
  type StemDescriptor,
  type StemId,
  type StemSplitMode,
} from '../domain/stemSplitterDsp.ts'
import {
  computePeaksFromInt16Chunks,
  createWavHeader,
  float32ToInt16,
} from './wavCodec.ts'

export interface StemSplitterWorkerRequest {
  readonly type: 'split'
  readonly jobId: number
  readonly left: Float32Array
  readonly right?: Float32Array
  readonly sampleRate: number
  readonly mode: StemSplitMode
}

export interface StemSplitterWorkerProgress {
  readonly type: 'progress'
  readonly jobId: number
  readonly ratio: number
}

export interface StemSplitterWorkerEncodedStem {
  readonly id: StemId
  readonly label: string
  readonly color: string
  readonly wavBuffer: ArrayBuffer
  readonly peaks: readonly number[]
  readonly durationSec: number
  readonly sampleRate: number
  readonly byteLength: number
}

export interface StemSplitterWorkerResult {
  readonly type: 'result'
  readonly jobId: number
  readonly mode: StemSplitMode
  readonly sampleRate: number
  readonly durationSec: number
  readonly stems: readonly StemSplitterWorkerEncodedStem[]
}

export interface StemSplitterWorkerError {
  readonly type: 'error'
  readonly jobId: number
  readonly error: string
}

export type StemSplitterWorkerResponse =
  | StemSplitterWorkerProgress
  | StemSplitterWorkerResult
  | StemSplitterWorkerError

interface WorkerScope {
  onmessage: ((event: MessageEvent<StemSplitterWorkerRequest>) => void) | null
  postMessage: (message: StemSplitterWorkerResponse, transfer?: Transferable[]) => void
}

const scope = globalThis as unknown as WorkerScope

function encodeStemToWav(
  descriptor: StemDescriptor,
  samples: Float32Array,
  sampleRate: number,
  durationSec: number,
): StemSplitterWorkerEncodedStem {
  const int16 = float32ToInt16(samples)
  const header = createWavHeader(int16.byteLength, sampleRate, 1)
  const wavBytes = new Uint8Array(new ArrayBuffer(header.byteLength + int16.byteLength))
  wavBytes.set(header, 0)
  wavBytes.set(new Uint8Array(int16.buffer, int16.byteOffset, int16.byteLength), header.byteLength)
  const peaks = computePeaksFromInt16Chunks([int16], int16.length)
  return {
    id: descriptor.id,
    label: descriptor.label,
    color: descriptor.color,
    wavBuffer: wavBytes.buffer,
    peaks,
    durationSec,
    sampleRate,
    byteLength: wavBytes.byteLength,
  }
}

scope.onmessage = (event: MessageEvent<StemSplitterWorkerRequest>) => {
  const data = event.data
  if (!data || data.type !== 'split') {
    return
  }

  try {
    const result = splitAudioStems({
      left: data.left,
      right: data.right,
      sampleRate: data.sampleRate,
      mode: data.mode,
      onProgress: (ratio) => {
        // Reserve 0..0.92 for STFT/HPSS separation and 0.92..1.0 for WAV encoding
        scope.postMessage({
          type: 'progress',
          jobId: data.jobId,
          ratio: ratio * 0.92,
        })
      },
    })

    const descriptors =
      data.mode === '4stems' ? FOUR_STEM_DESCRIPTORS : TWO_STEM_DESCRIPTORS
    const encodedStems: StemSplitterWorkerEncodedStem[] = []
    const transfers: Transferable[] = []

    for (let i = 0; i < descriptors.length; i++) {
      const desc = descriptors[i]
      const samples = result.stems[desc.id]
      if (!samples) continue
      const encoded = encodeStemToWav(desc, samples, result.sampleRate, result.durationSec)
      encodedStems.push(encoded)
      transfers.push(encoded.wavBuffer)
      scope.postMessage({
        type: 'progress',
        jobId: data.jobId,
        ratio: 0.92 + ((i + 1) / descriptors.length) * 0.08,
      })
    }

    scope.postMessage(
      {
        type: 'result',
        jobId: data.jobId,
        mode: result.mode,
        sampleRate: result.sampleRate,
        durationSec: result.durationSec,
        stems: encodedStems,
      },
      transfers,
    )
  } catch (error) {
    scope.postMessage({
      type: 'error',
      jobId: data.jobId,
      error: error instanceof Error ? error.message : String(error),
    })
  }
}
