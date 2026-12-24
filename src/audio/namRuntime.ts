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
 * Dynamically loads `@happysoftware/nam-web`, initializes the NAM AudioWorklet + WASM runtime
 * from `/worklets/nam/`, and loads the given `.nam` model bytes.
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

    const [{ NamNode }, wasmBinary] = await Promise.all([
      import('@happysoftware/nam-web'),
      fetchNamWasmBinary(),
    ])
    const workletNode = new AudioWorkletNode(ctx, 'nam-processor', {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      outputChannelCount: [1],
      processorOptions: {
        wasmBinary,
        quantum: 128,
      },
    })
    const namNode = new NamNode(workletNode)

    try {
      await new Promise<number>((resolve, reject) => {
        let settled = false
        let timeoutId: ReturnType<typeof setTimeout> | null = null
        let unsubError: (() => void) | null = null
        const cleanup = () => {
          unsubError?.()
          unsubError = null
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

        unsubError = namNode.on((ev) => {
          if (ev.type === 'error') {
            settleReject(new Error(ev.message))
          }
        })

        timeoutId = globalThis.setTimeout(() => {
          settleReject(new Error('NAM model load timed out'))
        }, NAM_LOAD_TIMEOUT_MS)

        void namNode.loadModel(modelBytes.slice(0)).then(settleResolve, settleReject)
      })
    } catch (loadError) {
      namNode.dispose()
      throw loadError
    }

    return {
      assetId,
      audioNode: namNode.node,
      setInputGainDb(db: number): void {
        try {
          namNode.setInputGainDb(db)
        } catch {
          // ignore if disposed
        }
      },
      setOutputGainDb(db: number): void {
        try {
          namNode.setOutputGainDb(db)
        } catch {
          // ignore if disposed
        }
      },
      setBypass(on: boolean): void {
        try {
          namNode.setBypass(on)
        } catch {
          // ignore if disposed
        }
      },
      dispose(): void {
        try {
          namNode.dispose()
        } catch {
          // ignore already disposed node
        }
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
