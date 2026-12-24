import { createId } from '../domain/uuid.ts'

export const FX_ASSET_DB_NAME = 'studiofork-fx-assets-v1' as const
export const FX_ASSET_DB_VERSION = 1 as const
export const FX_ASSETS_STORE_NAME = 'fx_assets' as const

export type FxCustomAssetKind = 'nam' | 'ir'

export interface FxCustomAssetRecord {
  readonly id: string
  readonly kind: FxCustomAssetKind
  readonly name: string
  readonly data: ArrayBuffer
  readonly byteLength: number
  readonly createdAt: number
}

export function createFxAssetId(kind: FxCustomAssetKind): string {
  return `fxasset:${kind}:${createId()}`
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

function isValidFxCustomAssetRecord(value: unknown): value is FxCustomAssetRecord {
  if (!value || typeof value !== 'object') {
    return false
  }
  const rec = value as Partial<FxCustomAssetRecord>
  return (
    typeof rec.id === 'string' &&
    (rec.kind === 'nam' || rec.kind === 'ir') &&
    typeof rec.name === 'string' &&
    rec.data instanceof ArrayBuffer &&
    typeof rec.byteLength === 'number' &&
    typeof rec.createdAt === 'number'
  )
}

let openDbPromise: Promise<IDBDatabase> | null = null

function getDatabase(): Promise<IDBDatabase> {
  if (openDbPromise) {
    return openDbPromise
  }
  if (typeof globalThis.indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is not available in this environment'))
  }
  openDbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    let request: IDBOpenDBRequest
    try {
      request = globalThis.indexedDB.open(FX_ASSET_DB_NAME, FX_ASSET_DB_VERSION)
    } catch (error) {
      openDbPromise = null
      reject(error)
      return
    }

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(FX_ASSETS_STORE_NAME)) {
        db.createObjectStore(FX_ASSETS_STORE_NAME, { keyPath: 'id' })
      }
    }

    request.onsuccess = () => {
      const db = request.result
      db.onclose = () => {
        openDbPromise = null
      }
      db.onversionchange = () => {
        openDbPromise = null
        try {
          db.close()
        } catch {
          // ignore close errors
        }
      }
      resolve(db)
    }

    request.onerror = () => {
      openDbPromise = null
      reject(request.error ?? new Error('Failed to open FX asset IndexedDB'))
    }

    request.onblocked = () => {
      openDbPromise = null
      reject(new Error('FX asset IndexedDB open was blocked'))
    }
  })
  return openDbPromise
}

export async function putFxAsset(record: FxCustomAssetRecord): Promise<void> {
  const db = await getDatabase()
  const tx = db.transaction(FX_ASSETS_STORE_NAME, 'readwrite')
  const store = tx.objectStore(FX_ASSETS_STORE_NAME)
  store.put(record)
  await waitForTransaction(tx)
}

export async function getFxAsset(id: string): Promise<FxCustomAssetRecord | null> {
  try {
    const db = await getDatabase()
    const tx = db.transaction(FX_ASSETS_STORE_NAME, 'readonly')
    const store = tx.objectStore(FX_ASSETS_STORE_NAME)
    const result = await wrapRequest<unknown>(store.get(id))
    return isValidFxCustomAssetRecord(result) ? result : null
  } catch (error) {
    console.warn('[fx-asset-store]', { event: 'get-failed', id, error: String(error) })
    return null
  }
}

export async function listFxAssets(
  kind?: FxCustomAssetKind,
): Promise<readonly FxCustomAssetRecord[]> {
  try {
    const db = await getDatabase()
    const tx = db.transaction(FX_ASSETS_STORE_NAME, 'readonly')
    const store = tx.objectStore(FX_ASSETS_STORE_NAME)
    const rawList = await wrapRequest<unknown[]>(store.getAll())
    const items: FxCustomAssetRecord[] = []
    for (const entry of rawList) {
      if (isValidFxCustomAssetRecord(entry) && (kind === undefined || entry.kind === kind)) {
        items.push(entry)
      }
    }
    items.sort((a, b) => b.createdAt - a.createdAt)
    return items
  } catch (error) {
    console.warn('[fx-asset-store]', { event: 'list-failed', kind, error: String(error) })
    return []
  }
}

export async function deleteFxAsset(id: string): Promise<void> {
  try {
    const db = await getDatabase()
    const tx = db.transaction(FX_ASSETS_STORE_NAME, 'readwrite')
    const store = tx.objectStore(FX_ASSETS_STORE_NAME)
    store.delete(id)
    await waitForTransaction(tx)
  } catch (error) {
    console.warn('[fx-asset-store]', { event: 'delete-failed', id, error: String(error) })
  }
}
