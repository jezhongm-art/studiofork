import type {
  AssetPeaksResult,
  AssetStorePort,
  RecordingAssetMeta,
  RecordingAssetRecord,
  RemoteAssetFetcher,
} from '../types/studio.ts'
import { DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, selectOrphanRecAssets } from './assetGc.ts'

export const ASSET_DB_NAME = 'studiofork-assets-v1' as const
export const ASSET_DB_VERSION = 1 as const
export const RECORDINGS_STORE_NAME = 'recordings' as const
const MAX_REC_BUFFER_CACHE_BYTES = 256 * 1024 * 1024 // 256 MB LRU cap

export type AssetStoreErrorCode = 'quota' | 'security' | 'unavailable' | 'unknown'

export class AssetStoreError extends Error {
  readonly code: AssetStoreErrorCode

  constructor(code: AssetStoreErrorCode, message: string, cause?: unknown) {
    super(message, cause !== undefined ? { cause } : undefined)
    this.name = 'AssetStoreError'
    this.code = code
  }
}

interface CachedRecBufferEntry {
  readonly buffer: AudioBuffer
  readonly byteLength: number
}

function classifyIdbError(error: unknown): AssetStoreErrorCode {
  if (error && typeof error === 'object' && 'name' in error) {
    const name = String((error as { name: unknown }).name)
    if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      return 'quota'
    }
    if (name === 'SecurityError' || name === 'InvalidStateError') {
      return 'security'
    }
  }
  return 'unknown'
}

function estimateAudioBufferBytes(buffer: AudioBuffer): number {
  return buffer.length * buffer.numberOfChannels * 4
}

function isRecordingAssetId(assetId: string): boolean {
  return assetId.startsWith(REC_ASSET_PREFIX)
}

function wrapRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
  })
}

function waitForTransaction(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'))
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'))
  })
}

function isValidStoredRecord(value: unknown): value is RecordingAssetRecord {
  if (!value || typeof value !== 'object') {
    return false
  }
  const rec = value as Partial<RecordingAssetRecord>
  return (
    typeof rec.assetId === 'string' &&
    rec.wavBlob instanceof Blob &&
    Array.isArray(rec.peaks) &&
    typeof rec.durationSec === 'number' &&
    typeof rec.sampleRate === 'number' &&
    typeof rec.byteLength === 'number' &&
    typeof rec.createdAt === 'number'
  )
}

export function createAssetStore(builtinCache?: AssetStorePort): AssetStorePort {
  let resolvedBuiltinCache: AssetStorePort | null = builtinCache ?? null
  let builtinCachePromise: Promise<AssetStorePort> | null = null

  function loadBuiltinCache(): Promise<AssetStorePort> {
    if (resolvedBuiltinCache) {
      return Promise.resolve(resolvedBuiltinCache)
    }
    if (!builtinCachePromise) {
      builtinCachePromise = import('../audio/builtinSynthCache.ts').then((mod) => {
        resolvedBuiltinCache = mod.getBuiltinSynthCache()
        return resolvedBuiltinCache
      })
    }
    return builtinCachePromise
  }
  const peaksCache = new Map<string, readonly number[]>()
  const bufferCache = new Map<string, CachedRecBufferEntry>()
  const inFlightDecodes = new Map<string, Promise<AudioBuffer | null>>()
  const inFlightRemoteFetches = new Map<string, Promise<RecordingAssetRecord | null>>()
  const pendingAssetIds = new Set<string>()
  const activeWriteIds = new Set<string>()

  let totalCachedBytes = 0
  let openDbPromise: Promise<IDBDatabase> | null = null
  let activeGcPromise: Promise<number> | null = null
  let remoteAssetFetcher: RemoteAssetFetcher | null = null

  function getDatabase(): Promise<IDBDatabase> {
    if (openDbPromise) {
      return openDbPromise
    }
    if (typeof globalThis.indexedDB === 'undefined') {
      return Promise.reject(
        new AssetStoreError('unavailable', 'IndexedDB is not available in this environment'),
      )
    }
    openDbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      let request: IDBOpenDBRequest
      try {
        request = globalThis.indexedDB.open(ASSET_DB_NAME, ASSET_DB_VERSION)
      } catch (error) {
        openDbPromise = null
        const code = classifyIdbError(error)
        reject(new AssetStoreError(code, 'Failed to open IndexedDB', error))
        return
      }

      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(RECORDINGS_STORE_NAME)) {
          db.createObjectStore(RECORDINGS_STORE_NAME, { keyPath: 'assetId' })
        }
      }

      request.onsuccess = () => {
        const db = request.result
        // Reset cached promise on close/versionchange so subsequent ops or StrictMode remounts reopen cleanly
        db.onclose = () => {
          openDbPromise = null
        }
        db.onversionchange = () => {
          openDbPromise = null
          try {
            db.close()
          } catch {
            // ignore
          }
        }
        resolve(db)
      }

      request.onerror = () => {
        openDbPromise = null
        const err = request.error
        const code = classifyIdbError(err)
        reject(new AssetStoreError(code, 'IndexedDB open error', err))
      }

      request.onblocked = () => {
        openDbPromise = null
        reject(new AssetStoreError('unavailable', 'IndexedDB open was blocked'))
      }
    })
    return openDbPromise
  }

  function touchBuffer(assetId: string, entry: CachedRecBufferEntry): void {
    bufferCache.delete(assetId)
    bufferCache.set(assetId, entry)
  }

  function evictIfOverBudget(): void {
    while (totalCachedBytes > MAX_REC_BUFFER_CACHE_BYTES && bufferCache.size > 0) {
      const oldestKey = bufferCache.keys().next().value
      if (oldestKey === undefined) break
      const entry = bufferCache.get(oldestKey)
      bufferCache.delete(oldestKey)
      if (entry) {
        totalCachedBytes -= entry.byteLength
        console.info('[asset-store]', { event: 'lru-evict', assetId: oldestKey })
      }
    }
  }

  async function readRecordingRecord(assetId: string): Promise<RecordingAssetRecord | null> {
    try {
      const db = await getDatabase()
      const tx = db.transaction(RECORDINGS_STORE_NAME, 'readonly')
      const store = tx.objectStore(RECORDINGS_STORE_NAME)
      const result = await wrapRequest<unknown>(store.get(assetId))
      if (!isValidStoredRecord(result)) {
        return null
      }
      return result
    } catch (error) {
      console.warn('[asset-store]', {
        event: 'read-failed',
        assetId,
        error: String(error),
      })
      return null
    }
  }

  async function writeRecordingInternal(record: RecordingAssetRecord): Promise<void> {
    activeWriteIds.add(record.assetId)
    try {
      const db = await getDatabase()
      const tx = db.transaction(RECORDINGS_STORE_NAME, 'readwrite')
      const store = tx.objectStore(RECORDINGS_STORE_NAME)
      store.put(record)
      await waitForTransaction(tx)
      peaksCache.set(record.assetId, record.peaks)
      console.info('[asset-store]', {
        event: 'put-ok',
        assetId: record.assetId,
        byteLength: record.byteLength,
        durationSec: Math.round(record.durationSec * 1000) / 1000,
        createdAt: record.createdAt,
      })
    } catch (error) {
      const code = error instanceof AssetStoreError ? error.code : classifyIdbError(error)
      console.warn('[asset-store]', {
        event: 'put-failed',
        assetId: record.assetId,
        errorCode: code,
        error: String(error),
      })
      if (error instanceof AssetStoreError) {
        throw error
      }
      throw new AssetStoreError(code, 'Failed to store recording in IndexedDB', error)
    } finally {
      activeWriteIds.delete(record.assetId)
    }
  }

  async function resolveRecordingRecord(assetId: string): Promise<RecordingAssetRecord | null> {
    const localRecord = await readRecordingRecord(assetId)
    if (localRecord) {
      return localRecord
    }
    const fetcher = remoteAssetFetcher
    if (!fetcher) {
      return null
    }
    const existingFetch = inFlightRemoteFetches.get(assetId)
    if (existingFetch) {
      return existingFetch
    }
    const remotePromise = (async (): Promise<RecordingAssetRecord | null> => {
      try {
        const fetched = await fetcher(assetId)
        if (!fetched) {
          return null
        }
        peaksCache.set(fetched.assetId, fetched.peaks)
        try {
          await writeRecordingInternal(fetched)
        } catch {
          // Cache write failure is non-fatal; still return fetched record for playback
        }
        return fetched
      } catch (error) {
        console.warn('[asset-store]', {
          event: 'remote-fetch-failed',
          assetId,
          error: String(error),
        })
        return null
      } finally {
        inFlightRemoteFetches.delete(assetId)
      }
    })()
    inFlightRemoteFetches.set(assetId, remotePromise)
    return remotePromise
  }

  function buildProtectedSet(): Set<string> {
    const protectedIds = new Set<string>(pendingAssetIds)
    for (const id of activeWriteIds) {
      protectedIds.add(id)
    }
    return protectedIds
  }

  async function listRecordingMetaInternal(): Promise<readonly RecordingAssetMeta[]> {
    const db = await getDatabase()
    const tx = db.transaction(RECORDINGS_STORE_NAME, 'readonly')
    const store = tx.objectStore(RECORDINGS_STORE_NAME)
    const metas: RecordingAssetMeta[] = []

    await new Promise<void>((resolve, reject) => {
      const cursorReq = store.openCursor()
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result
        if (!cursor) {
          resolve()
          return
        }
        const value = cursor.value as Partial<RecordingAssetRecord> | undefined
        if (
          value &&
          typeof value.assetId === 'string' &&
          typeof value.durationSec === 'number' &&
          typeof value.sampleRate === 'number' &&
          typeof value.byteLength === 'number' &&
          typeof value.createdAt === 'number'
        ) {
          metas.push({
            assetId: value.assetId,
            durationSec: value.durationSec,
            sampleRate: value.sampleRate,
            byteLength: value.byteLength,
            createdAt: value.createdAt,
          })
        }
        cursor.continue()
      }
      cursorReq.onerror = () => reject(cursorReq.error ?? new Error('Cursor scan failed'))
    })

    return metas
  }

  async function deleteRecordingInternal(assetId: string): Promise<void> {
    const removedBuffer = bufferCache.get(assetId)
    if (removedBuffer) {
      bufferCache.delete(assetId)
      totalCachedBytes = Math.max(0, totalCachedBytes - removedBuffer.byteLength)
    }
    peaksCache.delete(assetId)

    try {
      const db = await getDatabase()
      const tx = db.transaction(RECORDINGS_STORE_NAME, 'readwrite')
      const store = tx.objectStore(RECORDINGS_STORE_NAME)
      store.delete(assetId)
      await waitForTransaction(tx)
      console.info('[asset-store]', { event: 'deleted', assetId })
    } catch (error) {
      console.warn('[asset-store]', {
        event: 'delete-failed',
        assetId,
        error: String(error),
      })
    }
  }

  return {
    markPendingAsset(assetId: string): void {
      pendingAssetIds.add(assetId)
    },

    unmarkPendingAsset(assetId: string): void {
      pendingAssetIds.delete(assetId)
    },

    async putRecording(record: RecordingAssetRecord): Promise<void> {
      await writeRecordingInternal(record)
    },

    async getRecordingRecord(assetId: string): Promise<RecordingAssetRecord | null> {
      if (!isRecordingAssetId(assetId)) {
        return null
      }
      return readRecordingRecord(assetId)
    },

    setRemoteAssetFetcher(fetcher: RemoteAssetFetcher | null): void {
      remoteAssetFetcher = fetcher
    },

    async deleteRecording(assetId: string): Promise<void> {
      await deleteRecordingInternal(assetId)
    },

    async listRecordingMeta(): Promise<readonly RecordingAssetMeta[]> {
      try {
        return await listRecordingMetaInternal()
      } catch (error) {
        console.warn('[asset-store]', {
          event: 'list-meta-failed',
          error: String(error),
        })
        return []
      }
    },

    async getPeaks(assetId: string): Promise<AssetPeaksResult> {
      if (!isRecordingAssetId(assetId)) {
        const cache = await loadBuiltinCache()
        return cache.getPeaks(assetId)
      }
      const cached = peaksCache.get(assetId)
      if (cached) {
        return { status: 'ready', peaks: cached }
      }
      const record = await resolveRecordingRecord(assetId)
      if (!record || record.peaks.length === 0) {
        return { status: 'missing', peaks: null }
      }
      peaksCache.set(assetId, record.peaks)
      return { status: 'ready', peaks: record.peaks }
    },

    async getAudioBuffer(assetId: string, ctx: BaseAudioContext): Promise<AudioBuffer | null> {
      if (!isRecordingAssetId(assetId)) {
        const cache = await loadBuiltinCache()
        return cache.getAudioBuffer(assetId, ctx)
      }
      const cached = bufferCache.get(assetId)
      if (cached) {
        touchBuffer(assetId, cached)
        return cached.buffer
      }
      const inFlight = inFlightDecodes.get(assetId)
      if (inFlight) {
        return inFlight
      }

      const decodePromise = (async (): Promise<AudioBuffer | null> => {
        try {
          const record = await resolveRecordingRecord(assetId)
          if (!record) {
            return null
          }
          peaksCache.set(assetId, record.peaks)
          const rawBuf = await record.wavBlob.arrayBuffer()
          const decoded = await ctx.decodeAudioData(rawBuf.slice(0))
          const byteLength = estimateAudioBufferBytes(decoded)
          bufferCache.set(assetId, { buffer: decoded, byteLength })
          totalCachedBytes += byteLength
          evictIfOverBudget()
          console.info('[asset-store]', {
            event: 'decoded',
            assetId,
            bytes: byteLength,
          })
          return decoded
        } catch (error) {
          console.warn('[asset-store]', {
            event: 'decode-failed',
            assetId,
            error: String(error),
          })
          return null
        } finally {
          inFlightDecodes.delete(assetId)
        }
      })()

      inFlightDecodes.set(assetId, decodePromise)
      return decodePromise
    },

    releaseInactiveBuffers(activeAssetIds: ReadonlySet<string>): void {
      resolvedBuiltinCache?.releaseInactiveBuffers(activeAssetIds)
      for (const [assetId, entry] of bufferCache.entries()) {
        if (!activeAssetIds.has(assetId)) {
          bufferCache.delete(assetId)
          totalCachedBytes = Math.max(0, totalCachedBytes - entry.byteLength)
        }
      }
    },

    runStartupGc(referencedIds: ReadonlySet<string>, now: number = Date.now()): Promise<number> {
      if (activeGcPromise) {
        return activeGcPromise
      }
      const run = (async (): Promise<number> => {
        try {
          const metas = await listRecordingMetaInternal()
          const protectedIds = buildProtectedSet()
          const orphans = selectOrphanRecAssets(
            metas,
            referencedIds,
            protectedIds,
            now,
            DEFAULT_GC_GRACE_MS,
          )
          let deletedCount = 0
          for (const orphanId of orphans) {
            // Re-check pending protection right before delete in case a recording started during scan
            if (pendingAssetIds.has(orphanId) || activeWriteIds.has(orphanId)) {
              continue
            }
            await deleteRecordingInternal(orphanId)
            deletedCount += 1
          }
          console.info('[asset-store]', {
            event: 'startup-gc',
            scanned: metas.length,
            deleted: deletedCount,
          })
          return deletedCount
        } catch (error) {
          console.warn('[asset-store]', {
            event: 'startup-gc-failed',
            error: String(error),
          })
          return 0
        } finally {
          activeGcPromise = null
        }
      })()
      activeGcPromise = run
      return run
    },
  }
}

let sharedAssetStore: AssetStorePort | null = null

export function getAssetStore(): AssetStorePort {
  if (!sharedAssetStore) {
    sharedAssetStore = createAssetStore()
  }
  return sharedAssetStore
}
