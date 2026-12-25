import { sanitizeFolderName } from '../domain/bandFolder.ts'
import type { StorageLike } from '../types/studio.ts'

export const BAND_FOLDERS_STORE_KEY = 'studiofork:v1:band_folders'

const listeners = new Set<() => void>()
let cachedSnapshot: readonly string[] | null = null

function resolveStorage(injected?: StorageLike): StorageLike | null {
  if (injected) return injected
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function normalizeFolderList(rawList: readonly unknown[]): readonly string[] {
  const unique = new Set<string>()
  for (const entry of rawList) {
    const clean = sanitizeFolderName(entry)
    if (clean) {
      unique.add(clean)
    }
  }
  return Array.from(unique).sort((a, b) => a.localeCompare(b, 'ja'))
}

function emitChange(): void {
  for (const listener of listeners) {
    listener()
  }
}

export function loadBandFolders(storage?: StorageLike): readonly string[] {
  const target = resolveStorage(storage)
  if (!target) return []
  try {
    const raw = target.getItem(BAND_FOLDERS_STORE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return normalizeFolderList(parsed)
  } catch {
    return []
  }
}

export function saveBandFolders(
  folders: readonly string[],
  storage?: StorageLike,
): readonly string[] {
  const normalized = normalizeFolderList(folders)
  const target = resolveStorage(storage)
  if (target) {
    try {
      target.setItem(BAND_FOLDERS_STORE_KEY, JSON.stringify(normalized))
    } catch {
      // Ignore storage quota/security errors
    }
  }
  if (!storage) {
    cachedSnapshot = normalized
    emitChange()
  }
  return normalized
}

export function addBandFolder(
  name: string,
  storage?: StorageLike,
): readonly string[] {
  const clean = sanitizeFolderName(name)
  const current = storage ? loadBandFolders(storage) : getBandFoldersSnapshot()
  if (!clean) {
    return current
  }
  if (current.includes(clean)) {
    return current
  }
  return saveBandFolders([...current, clean], storage)
}

export function removeBandFolder(
  name: string,
  storage?: StorageLike,
): readonly string[] {
  const clean = sanitizeFolderName(name)
  const current = storage ? loadBandFolders(storage) : getBandFoldersSnapshot()
  if (!clean || !current.includes(clean)) {
    return current
  }
  return saveBandFolders(
    current.filter((entry) => entry !== clean),
    storage,
  )
}

export function renameBandFolder(
  oldName: string,
  newName: string,
  storage?: StorageLike,
): readonly string[] {
  const cleanOld = sanitizeFolderName(oldName)
  const cleanNew = sanitizeFolderName(newName)
  const current = storage ? loadBandFolders(storage) : getBandFoldersSnapshot()
  if (!cleanOld || !cleanNew || cleanOld === cleanNew) {
    return current
  }
  const next = current.map((entry) => (entry === cleanOld ? cleanNew : entry))
  if (!next.includes(cleanNew)) {
    next.push(cleanNew)
  }
  return saveBandFolders(next, storage)
}

export function getBandFoldersSnapshot(): readonly string[] {
  if (cachedSnapshot === null) {
    cachedSnapshot = loadBandFolders()
  }
  return cachedSnapshot
}

export function subscribeBandFolders(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
