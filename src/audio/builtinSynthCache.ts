import {
  BUILTIN_AUDIO_RECIPES,
  type BuiltinAudioRecipe,
} from '../domain/seedProjects.ts'
import { TICKS_PER_BAR, TICKS_PER_SIXTEENTH, ticksToSeconds } from '../domain/timebase.ts'
import type { AssetPeaksResult, AssetStorePort } from '../types/studio.ts'
import { computePeaksFromSamples, DEFAULT_PEAK_BINS } from './peaks.ts'
import { scheduleDrumPad, scheduleSynthNote } from './synthPrimitives.ts'

const MAX_BUFFER_CACHE_BYTES = 64 * 1024 * 1024 // 64 MB LRU cap
const OFFLINE_SAMPLE_RATE = 44100

interface CachedBufferEntry {
  readonly buffer: AudioBuffer
  readonly byteLength: number
}

function estimateBufferBytes(buffer: AudioBuffer): number {
  return buffer.length * buffer.numberOfChannels * 4
}

async function renderRecipe(recipe: BuiltinAudioRecipe): Promise<AudioBuffer> {
  const OfflineCtx =
    globalThis.OfflineAudioContext ??
    (globalThis as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
      .webkitOfflineAudioContext
  if (!OfflineCtx) {
    throw new Error('OfflineAudioContext is not available in this environment')
  }

  const totalTicks = recipe.bars * TICKS_PER_BAR
  const durationSec = Math.max(0.25, ticksToSeconds(totalTicks, recipe.bpm))
  const frameCount = Math.ceil(durationSec * OFFLINE_SAMPLE_RATE)
  const offline = new OfflineCtx(1, frameCount, OFFLINE_SAMPLE_RATE)

  const master = offline.createGain()
  master.gain.value = recipe.gain ?? 0.5
  master.connect(offline.destination)

  if (recipe.drums) {
    for (const hit of recipe.drums) {
      const when = ticksToSeconds(hit.step * TICKS_PER_SIXTEENTH, recipe.bpm)
      if (when < durationSec) {
        scheduleDrumPad(offline, master, when, hit.padIndex, hit.velocity ?? 0.85)
      }
    }
  }

  if (recipe.notes) {
    for (const note of recipe.notes) {
      const when = ticksToSeconds(note.startTick, recipe.bpm)
      if (when >= durationSec) continue
      const dur = Math.min(durationSec - when, Math.max(0.03, ticksToSeconds(note.durationTicks, recipe.bpm)))
      scheduleSynthNote(offline, master, when, note.pitch, dur, note.velocity ?? 0.72, {
        voice: recipe.voice,
        filterHz: recipe.filterHz,
        attackSec: 0.012,
        releaseSec: 0.14,
      })
    }
  }

  return offline.startRendering()
}

export function createBuiltinSynthCache(): AssetStorePort {
  const peaksCache = new Map<string, readonly number[]>()
  const bufferCache = new Map<string, CachedBufferEntry>()
  const inFlight = new Map<string, Promise<AudioBuffer | null>>()

  let totalCachedBytes = 0
  let queueTail: Promise<void> = Promise.resolve()

  function touchBuffer(assetId: string, entry: CachedBufferEntry): void {
    bufferCache.delete(assetId)
    bufferCache.set(assetId, entry)
  }

  function evictIfOverBudget(): void {
    while (totalCachedBytes > MAX_BUFFER_CACHE_BYTES && bufferCache.size > 0) {
      const oldestKey = bufferCache.keys().next().value
      if (oldestKey === undefined) break
      const entry = bufferCache.get(oldestKey)
      bufferCache.delete(oldestKey)
      if (entry) {
        totalCachedBytes -= entry.byteLength
        console.info('[synth-cache]', { event: 'lru-evict', assetId: oldestKey })
      }
    }
  }

  function synthesizeSerial(assetId: string): Promise<AudioBuffer | null> {
    const existingBuffer = bufferCache.get(assetId)
    if (existingBuffer) {
      touchBuffer(assetId, existingBuffer)
      return Promise.resolve(existingBuffer.buffer)
    }

    const pending = inFlight.get(assetId)
    if (pending) {
      return pending
    }

    const recipe = Object.prototype.hasOwnProperty.call(BUILTIN_AUDIO_RECIPES, assetId)
      ? BUILTIN_AUDIO_RECIPES[assetId]
      : undefined
    if (!recipe) {
      return Promise.resolve(null)
    }

    const work = new Promise<AudioBuffer | null>((resolve) => {
      queueTail = queueTail.then(async () => {
        try {
          const startedAt = performance.now()
          const buffer = await renderRecipe(recipe)
          const peaks = computePeaksFromSamples(buffer.getChannelData(0), DEFAULT_PEAK_BINS)
          const byteLength = estimateBufferBytes(buffer)
          peaksCache.set(assetId, peaks)
          bufferCache.set(assetId, { buffer, byteLength })
          totalCachedBytes += byteLength
          evictIfOverBudget()
          console.info('[synth-cache]', {
            event: 'rendered',
            assetId,
            durationMs: Math.round(performance.now() - startedAt),
            bytes: byteLength,
          })
          resolve(buffer)
        } catch (error) {
          console.warn('[synth-cache]', {
            event: 'render-failed',
            assetId,
            error: String(error),
          })
          resolve(null)
        } finally {
          inFlight.delete(assetId)
        }
      })
    })

    inFlight.set(assetId, work)
    return work
  }

  return {
    async getPeaks(assetId: string): Promise<AssetPeaksResult> {
      const cached = peaksCache.get(assetId)
      if (cached) {
        return { status: 'ready', peaks: cached }
      }
      if (!Object.prototype.hasOwnProperty.call(BUILTIN_AUDIO_RECIPES, assetId)) {
        return { status: 'missing', peaks: null }
      }
      const buffer = await synthesizeSerial(assetId)
      if (!buffer) {
        return { status: 'missing', peaks: null }
      }
      const peaks = peaksCache.get(assetId) ?? null
      return peaks ? { status: 'ready', peaks } : { status: 'missing', peaks: null }
    },

    async getAudioBuffer(assetId: string): Promise<AudioBuffer | null> {
      const cached = bufferCache.get(assetId)
      if (cached) {
        touchBuffer(assetId, cached)
        return cached.buffer
      }
      return synthesizeSerial(assetId)
    },

    releaseInactiveBuffers(activeAssetIds: ReadonlySet<string>): void {
      for (const [assetId, entry] of bufferCache.entries()) {
        if (!activeAssetIds.has(assetId)) {
          bufferCache.delete(assetId)
          totalCachedBytes -= entry.byteLength
        }
      }
    },
  }
}

let sharedBuiltinSynthCache: AssetStorePort | null = null

export function getBuiltinSynthCache(): AssetStorePort {
  if (!sharedBuiltinSynthCache) {
    sharedBuiltinSynthCache = createBuiltinSynthCache()
  }
  return sharedBuiltinSynthCache
}
