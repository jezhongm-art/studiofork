import {
  analyzeMonophonicPitch,
  synthesizeAutoPitch,
  type PitchAnalysis,
} from '../domain/autoPitchDsp.ts'
import type { TrackAutoPitchParams } from '../types/studio.ts'

const MAX_F0_CACHE_ASSETS = 16

interface CachedAssetAnalysis {
  readonly samples: Float32Array
  readonly sampleRate: number
  readonly analysis: PitchAnalysis
}

interface WorkerProcessMessage {
  readonly type: 'process'
  readonly jobId: number
  readonly assetId: string
  readonly sampleRate: number
  readonly params: TrackAutoPitchParams
  readonly samples?: Float32Array
}

interface WorkerPingMessage {
  readonly type: 'ping'
  readonly id: number
}

interface WorkerClearMessage {
  readonly type: 'clear'
}

type WorkerIncoming = WorkerProcessMessage | WorkerPingMessage | WorkerClearMessage

interface WorkerScope {
  onmessage: ((event: MessageEvent<WorkerIncoming>) => void) | null
  postMessage: (message: unknown, transfer?: Transferable[]) => void
}

const scope = globalThis as unknown as WorkerScope
const f0Cache = new Map<string, CachedAssetAnalysis>()

function getCached(assetId: string): CachedAssetAnalysis | undefined {
  const entry = f0Cache.get(assetId)
  if (!entry) {
    return undefined
  }
  f0Cache.delete(assetId)
  f0Cache.set(assetId, entry)
  return entry
}

function setCached(assetId: string, entry: CachedAssetAnalysis): void {
  f0Cache.delete(assetId)
  f0Cache.set(assetId, entry)
  while (f0Cache.size > MAX_F0_CACHE_ASSETS) {
    const oldestKey = f0Cache.keys().next().value
    if (oldestKey === undefined) break
    f0Cache.delete(oldestKey)
  }
}

scope.onmessage = (event: MessageEvent<WorkerIncoming>) => {
  const data = event.data
  if (!data) {
    return
  }

  if (data.type === 'ping') {
    scope.postMessage({ type: 'pong', id: data.id })
    return
  }

  if (data.type === 'clear') {
    f0Cache.clear()
    return
  }

  if (data.type === 'process') {
    try {
      let cached = getCached(data.assetId)
      if (data.samples) {
        const analysis = analyzeMonophonicPitch(data.samples, data.sampleRate)
        cached = {
          samples: data.samples,
          sampleRate: data.sampleRate,
          analysis,
        }
        setCached(data.assetId, cached)
      } else if (!cached || cached.sampleRate !== data.sampleRate) {
        scope.postMessage({
          type: 'result',
          jobId: data.jobId,
          assetId: data.assetId,
          ok: false,
          needSamples: true,
        })
        return
      }

      const output = synthesizeAutoPitch(cached.samples, cached.analysis, data.params)
      scope.postMessage(
        {
          type: 'result',
          jobId: data.jobId,
          assetId: data.assetId,
          ok: true,
          samples: output,
        },
        [output.buffer],
      )
    } catch (error) {
      scope.postMessage({
        type: 'result',
        jobId: data.jobId,
        assetId: data.assetId,
        ok: false,
        error: String(error),
      })
    }
  }
}
