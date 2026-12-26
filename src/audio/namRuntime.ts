export const NAM_WORKLET_URL = '/worklets/nam/worklet.js'
export const NAM_WASM_URL = '/worklets/nam/nam-wasm.wasm'

const NAM_LOAD_TIMEOUT_MS = 10000

const namWorkletContexts = new WeakSet<BaseAudioContext>()
const namWorkletLoading = new WeakMap<BaseAudioContext, Promise<boolean>>()
let cachedWasmPromise: Promise<ArrayBuffer> | null = null

async function fetchNamWasmBinary(): Promise<ArrayBuffer> {
  if (!cachedWasmPromise) {
    cachedWasmPromise = fetch(NAM_WASM_URL)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to fetch NAM WASM binary: ${res.status}`)
        }
        return res.arrayBuffer()
      })
      .catch((error) => {
        cachedWasmPromise = null
        throw error
      })
  }
  const buf = await cachedWasmPromise
  return buf.slice(0)
}

export interface NamNodeHandle {
  readonly assetId: string
  readonly audioNode: AudioWorkletNode
  setInputGainDb(db: number): void
  setOutputGainDb(db: number): void
  setBypass(on: boolean): void
  dispose(): void
}

async function ensureNamWorkletRegistered(ctx: BaseAudioContext): Promise<boolean> {
  if (namWorkletContexts.has(ctx)) {
    return true
  }
  const existing = namWorkletLoading.get(ctx)
  if (existing) {
    return existing
  }
  if (!ctx.audioWorklet || typeof ctx.audioWorklet.addModule !== 'function') {
    return false
  }
  const promise = ctx.audioWorklet
    .addModule(NAM_WORKLET_URL)
    .then(() => {
      namWorkletContexts.add(ctx)
      namWorkletLoading.delete(ctx)
      return true
    })
    .catch((error) => {
      console.warn('[nam-runtime]', { event: 'worklet-register-failed', error: String(error) })
      namWorkletLoading.delete(ctx)
      return false
    })
  namWorkletLoading.set(ctx, promise)
  return promise
}

/**
 * Initializes the NAM AudioWorklet + WASM runtime from `/worklets/nam/` and loads the
 * given `.nam` model bytes via the `@happysoftware/nam-web` worklet message protocol.
 * Talks directly to `workletNode.port` so Vite does not emit duplicate NAM assets in `dist/assets/`.
 * Returns `null` on any failure so callers can safely fall back to built-in amp models.
 */
export async function createNamAudioNode(
  ctx: BaseAudioContext,
  modelBytes: ArrayBuffer,
  assetId: string,
): Promise<NamNodeHandle | null> {
  if (
    !ctx.audioWorklet ||
    typeof ctx.audioWorklet.addModule !== 'function' ||
    typeof AudioWorkletNode !== 'function'
  ) {
    return null
  }

  try {
    const workletReady = await ensureNamWorkletRegistered(ctx)
    if (!workletReady) {
      return null
    }

    const wasmBinary = await fetchNamWasmBinary()
    const workletNode = new AudioWorkletNode(ctx, 'nam-processor', {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      outputChannelCount: [1],
      processorOptions: {
        wasmBinary,
        quantum: 128,
      },
    })

    const disposeWorklet = () => {
      try {
        workletNode.port.onmessage = null
        workletNode.disconnect()
      } catch {
        // ignore already disposed node
      }
    }

    try {
      await new Promise<number>((resolve, reject) => {
        let settled = false
        let timeoutId: ReturnType<typeof setTimeout> | null = null
        const cleanup = () => {
          workletNode.port.onmessage = null
          if (timeoutId !== null) {
            globalThis.clearTimeout(timeoutId)
            timeoutId = null
          }
        }
        const settleResolve = (sr: number) => {
          if (settled) return
          settled = true
          cleanup()
          resolve(sr)
        }
        const settleReject = (err: unknown) => {
          if (settled) return
          settled = true
          cleanup()
          reject(err)
        }

        workletNode.port.onmessage = (event: MessageEvent) => {
          const data = event.data as
            | { type?: string; id?: number | null; expectedSampleRate?: number; message?: string }
            | undefined
          if (!data || typeof data !== 'object') return
          if (data.type === 'loaded' && data.id === 1) {
            settleResolve(typeof data.expectedSampleRate === 'number' ? data.expectedSampleRate : ctx.sampleRate)
          } else if (data.type === 'error') {
            settleReject(new Error(data.message ?? 'NAM processor error'))
          }
        }

        timeoutId = globalThis.setTimeout(() => {
          settleReject(new Error('NAM model load timed out'))
        }, NAM_LOAD_TIMEOUT_MS)

        const payloadCopy = modelBytes.slice(0)
        workletNode.port.postMessage({ type: 'loadModel', id: 1, bytes: payloadCopy }, [payloadCopy])
      })
    } catch (loadError) {
      disposeWorklet()
      throw loadError
    }

    return {
      assetId,
      audioNode: workletNode,
      setInputGainDb(db: number): void {
        try {
          workletNode.port.postMessage({ type: 'setInputGain', db })
        } catch {
          // ignore if disposed
        }
      },
      setOutputGainDb(db: number): void {
        try {
          workletNode.port.postMessage({ type: 'setOutputGain', db })
        } catch {
          // ignore if disposed
        }
      },
      setBypass(on: boolean): void {
        try {
          workletNode.port.postMessage({ type: 'setBypass', on })
        } catch {
          // ignore if disposed
        }
      },
      dispose(): void {
        disposeWorklet()
      },
    }
  } catch (error) {
    console.warn('[nam-runtime]', {
      event: 'create-node-failed',
      assetId,
      error: String(error),
    })
    return null
  }
}
