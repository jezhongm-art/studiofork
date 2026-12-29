import {
  buildAutoPitchCacheKey,
  createAutoPitchQueueController,
  isWithinAutoPitchDurationLimit,
  type AutoPitchWorkerPort,
  type AutoPitchWorkerResponse,
} from '../domain/autoPitchDsp.ts'
import type { AutoPitchTrackStatus, TrackAutoPitchParams } from '../types/studio.ts'

const DEBOUNCE_MS = 250

export interface AutoPitchClientOptions {
  readonly getProtectedCacheKeys?: () => ReadonlySet<string>
}

export interface AutoPitchClient {
  getCachedBuffer(
    assetId: string,
    params: TrackAutoPitchParams,
    sampleRate: number,
    ctx: BaseAudioContext,
  ): AudioBuffer | null
  requestCorrection(options: {
    readonly trackId: string
    readonly assetId: string
    readonly sourceBuffer: AudioBuffer
    readonly params: TrackAutoPitchParams
    readonly ctx: BaseAudioContext
    readonly immediate?: boolean
    readonly onReady: (cacheKey: string, buffer: AudioBuffer | null, status: AutoPitchTrackStatus) => void
  }): string | null
  cancelTrack(trackId: string): void
  getStatus(trackId: string): AutoPitchTrackStatus
  subscribeStatus(listener: (statuses: ReadonlyMap<string, AutoPitchTrackStatus>) => void): () => void
  releaseAll(): void
  dispose(): void
}

/**
 * Main-thread AutoPitch client managing a single lazily-created persistent ES module Worker,
 * 250ms parameter debounce, 48 MB active-protected LRU, and StrictMode-safe dispose/recreate.
 */
export function createAutoPitchClient(options: AutoPitchClientOptions = {}): AutoPitchClient {
  let worker: Worker | null = null
  let workerPort: AutoPitchWorkerPort | null = null
  const audioBufferCache = new Map<string, AudioBuffer>()
  const debounceTimers = new Map<string, ReturnType<typeof globalThis.setTimeout>>()

  function ensureWorkerPort(): AutoPitchWorkerPort | null {
    if (workerPort) {
      return workerPort
    }
    if (typeof Worker !== 'function') {
      console.warn('[autopitch]', { event: 'worker-unavailable' })
      return null
    }
    try {
      const created = new Worker(new URL('./autoPitchWorker.ts', import.meta.url), {
        type: 'module',
      })
      created.onmessage = (event: MessageEvent<AutoPitchWorkerResponse & { readonly type?: string }>) => {
        if (event.data?.type === 'result') {
          controller.handleWorkerMessage(event.data)
        }
      }
      created.onerror = (event) => {
        console.warn('[autopitch]', { event: 'worker-error', message: event.message })
      }
      worker = created
      workerPort = {
        sendJob(payload) {
          const transfer: Transferable[] = payload.samples ? [payload.samples.buffer] : []
          created.postMessage(
            {
              type: 'process',
              jobId: payload.jobId,
              assetId: payload.assetId,
              sampleRate: payload.sampleRate,
              params: payload.params,
              ...(payload.samples ? { samples: payload.samples } : {}),
            },
            transfer,
          )
        },
        clear() {
          created.postMessage({ type: 'clear' })
        },
        dispose() {
          created.terminate()
        },
      }
      return workerPort
    } catch (error) {
      console.warn('[autopitch]', { event: 'worker-init-failed', error: String(error) })
      return null
    }
  }

  const controller = createAutoPitchQueueController({
    getWorker: ensureWorkerPort,
    getProtectedKeys: options.getProtectedCacheKeys,
    onLog: (event, data) => {
      console.info('[autopitch]', { event, ...data })
    },
  })

  function clearDebounceForTrack(trackId: string): void {
    const prefix = `${trackId}|`
    for (const [pairKey, timerId] of debounceTimers.entries()) {
      if (pairKey.startsWith(prefix)) {
        globalThis.clearTimeout(timerId)
        debounceTimers.delete(pairKey)
      }
    }
  }

  function clearAllDebounces(): void {
    for (const timerId of debounceTimers.values()) {
      globalThis.clearTimeout(timerId)
    }
    debounceTimers.clear()
  }

  function pruneAudioBufferCache(): void {
    for (const key of audioBufferCache.keys()) {
      if (!controller.getCached(key)) {
        audioBufferCache.delete(key)
      }
    }
  }

  function wrapOutputBuffer(
    cacheKey: string,
    samples: Float32Array<ArrayBuffer>,
    sampleRate: number,
    ctx: BaseAudioContext,
  ): AudioBuffer {
    // Always construct output AudioBuffer at sourceBuffer.sampleRate (never ctx.sampleRate)
    const out = ctx.createBuffer(1, samples.length, sampleRate)
    out.copyToChannel(samples, 0)
    audioBufferCache.set(cacheKey, out)
    pruneAudioBufferCache()
    return out
  }

  return {
    getCachedBuffer(assetId, params, sampleRate, ctx): AudioBuffer | null {
      const cacheKey = buildAutoPitchCacheKey(assetId, params, sampleRate)
      const existing = audioBufferCache.get(cacheKey)
      if (existing) {
        // Touch underlying LRU so playback keeps entry hot
        if (controller.getCached(cacheKey)) {
          return existing
        }
        audioBufferCache.delete(cacheKey)
      }
      const raw = controller.getCached(cacheKey)
      if (!raw) {
        return null
      }
      return wrapOutputBuffer(cacheKey, raw, sampleRate, ctx)
    },

    requestCorrection({
      trackId,
      assetId,
      sourceBuffer,
      params,
      ctx,
      immediate = false,
      onReady,
    }): string | null {
      const pairKey = `${trackId}|${assetId}`
      const existingTimer = debounceTimers.get(pairKey)
      if (existingTimer !== undefined) {
        globalThis.clearTimeout(existingTimer)
        debounceTimers.delete(pairKey)
      }

      if (!isWithinAutoPitchDurationLimit(sourceBuffer.duration, params.bypassDurationLimit === true)) {
        return controller.enqueue({
          trackId,
          assetId,
          durationSec: sourceBuffer.duration,
          sampleRate: sourceBuffer.sampleRate,
          params,
          getSamplesCopy: () => new Float32Array(0),
          onComplete: (key, _out, status) => onReady(key, null, status),
        })
      }

      const cacheKey = buildAutoPitchCacheKey(assetId, params, sourceBuffer.sampleRate)
      const cached = this.getCachedBuffer(assetId, params, sourceBuffer.sampleRate, ctx)
      if (cached) {
        onReady(cacheKey, cached, 'ready')
        return cacheKey
      }

      const dispatchJob = () => {
        debounceTimers.delete(pairKey)
        controller.enqueue({
          trackId,
          assetId,
          durationSec: sourceBuffer.duration,
          sampleRate: sourceBuffer.sampleRate,
          params,
          // Copy once before Transferable send so the shared dry AudioBuffer is never detached
          getSamplesCopy: () => sourceBuffer.getChannelData(0).slice(),
          onComplete: (key, output, status) => {
            if (!output || status !== 'ready') {
              onReady(key, null, status)
              return
            }
            try {
              const wrapped = wrapOutputBuffer(key, output, sourceBuffer.sampleRate, ctx)
              onReady(key, wrapped, status)
            } catch (error) {
              console.warn('[autopitch]', { event: 'wrap-buffer-failed', error: String(error) })
              onReady(key, null, 'error')
            }
          },
        })
      }

      if (immediate) {
        dispatchJob()
      } else {
        const timerId = globalThis.setTimeout(dispatchJob, DEBOUNCE_MS)
        debounceTimers.set(pairKey, timerId)
      }
      return cacheKey
    },

    cancelTrack(trackId: string): void {
      clearDebounceForTrack(trackId)
      controller.cancelTrack(trackId)
    },

    getStatus(trackId: string): AutoPitchTrackStatus {
      return controller.getStatus(trackId)
    },

    subscribeStatus(listener) {
      return controller.subscribeStatus(listener)
    },

    releaseAll(): void {
      clearAllDebounces()
      audioBufferCache.clear()
      controller.releaseAll()
    },

    dispose(): void {
      clearAllDebounces()
      audioBufferCache.clear()
      controller.dispose()
      if (worker) {
        try {
          worker.terminate()
        } catch {
          // ignore
        }
        worker = null
        workerPort = null
      }
    },
  }
}
