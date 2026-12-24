import type { StemSplitMode } from '../domain/stemSplitterDsp.ts'
import type {
  StemSplitterWorkerEncodedStem,
  StemSplitterWorkerRequest,
  StemSplitterWorkerResponse,
} from './stemSplitterWorker.ts'

export type SplitStemOutput = StemSplitterWorkerEncodedStem

export interface SplitAudioResult {
  readonly mode: StemSplitMode
  readonly sampleRate: number
  readonly durationSec: number
  readonly stems: readonly SplitStemOutput[]
}

export class StemSplitCancelledError extends Error {
  constructor() {
    super('ステム分離をキャンセルしました。')
    this.name = 'StemSplitCancelledError'
  }
}

export interface StemSplitterClient {
  splitAudioBuffer(options: {
    readonly audioBuffer: AudioBuffer
    readonly mode: StemSplitMode
    readonly onProgress?: (ratio: number) => void
  }): Promise<SplitAudioResult>
  cancel(): void
  dispose(): void
}

interface PendingJob {
  readonly jobId: number
  readonly resolve: (result: SplitAudioResult) => void
  readonly reject: (error: Error) => void
  readonly onProgress?: (ratio: number) => void
}

/**
 * Main-thread client for the ES module stem splitter Web Worker.
 * StrictMode-safe: cancel()/dispose() terminate and clear the worker without
 * setting any permanent disposed latch, so subsequent runs recreate cleanly.
 */
export function createStemSplitterClient(): StemSplitterClient {
  let worker: Worker | null = null
  let activeJob: PendingJob | null = null
  let nextJobId = 1

  function terminateWorker(): void {
    if (!worker) return
    worker.onmessage = null
    worker.onerror = null
    try {
      worker.terminate()
    } catch {
      // ignore
    }
    worker = null
  }

  function cancelActiveJob(): void {
    const job = activeJob
    activeJob = null
    terminateWorker()
    if (job) {
      job.reject(new StemSplitCancelledError())
    }
  }

  function ensureWorker(): Worker {
    if (worker) {
      return worker
    }
    if (typeof Worker !== 'function') {
      throw new Error('このブラウザでは Web Worker が利用できません。')
    }
    const created = new Worker(new URL('./stemSplitterWorker.ts', import.meta.url), {
      type: 'module',
    })
    created.onmessage = (event: MessageEvent<StemSplitterWorkerResponse>) => {
      const data = event.data
      const job = activeJob
      if (!data || !job || data.jobId !== job.jobId) {
        return
      }
      if (data.type === 'progress') {
        job.onProgress?.(Math.min(1, Math.max(0, data.ratio)))
        return
      }
      activeJob = null
      if (data.type === 'result') {
        job.resolve({
          mode: data.mode,
          sampleRate: data.sampleRate,
          durationSec: data.durationSec,
          stems: data.stems,
        })
      } else if (data.type === 'error') {
        job.reject(new Error(data.error))
      }
    }
    created.onerror = (event) => {
      const job = activeJob
      activeJob = null
      terminateWorker()
      if (job) {
        job.reject(new Error(event.message || 'ステム分離 Worker でエラーが発生しました。'))
      }
    }
    worker = created
    return created
  }

  return {
    splitAudioBuffer({ audioBuffer, mode, onProgress }): Promise<SplitAudioResult> {
      // Cancel any prior in-flight job before starting a new one
      if (activeJob) {
        cancelActiveJob()
      }

      const w = ensureWorker()
      const jobId = nextJobId++

      // Copy channel data before transferring so source AudioBuffer is never detached
      const left = audioBuffer.getChannelData(0).slice()
      const right =
        audioBuffer.numberOfChannels >= 2 ? audioBuffer.getChannelData(1).slice() : undefined

      const transfer: Transferable[] = [left.buffer]
      if (right) {
        transfer.push(right.buffer)
      }

      return new Promise<SplitAudioResult>((resolve, reject) => {
        activeJob = { jobId, resolve, reject, onProgress }
        const message: StemSplitterWorkerRequest = {
          type: 'split',
          jobId,
          left,
          ...(right ? { right } : {}),
          sampleRate: audioBuffer.sampleRate,
          mode,
        }
        try {
          w.postMessage(message, transfer)
        } catch (error) {
          activeJob = null
          reject(error instanceof Error ? error : new Error(String(error)))
        }
      })
    },

    cancel(): void {
      cancelActiveJob()
    },

    dispose(): void {
      cancelActiveJob()
    },
  }
}
