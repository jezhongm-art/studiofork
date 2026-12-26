import type { StorageLike } from '../types/studio.ts'

export const CLOUD_STORAGE_PREFS_KEY = 'studiofork:v1:cloud_storage_prefs'

export type UploadAudioQuality = 'mp3-128' | 'mp3-96' | 'wav'

export interface CloudStoragePrefs {
  readonly uploadAudioQuality: UploadAudioQuality
  readonly autoTrimRecordingSilence: boolean
}

export const DEFAULT_CLOUD_STORAGE_PREFS: CloudStoragePrefs = {
  uploadAudioQuality: 'mp3-128',
  autoTrimRecordingSilence: true,
}

const VALID_QUALITIES: ReadonlySet<string> = new Set(['mp3-128', 'mp3-96', 'wav'])
const listeners = new Set<() => void>()
let cachedSnapshot: CloudStoragePrefs | null = null

function resolveStorage(injected?: StorageLike): StorageLike | null {
  if (injected) return injected
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function normalizePrefs(raw: unknown): CloudStoragePrefs {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_CLOUD_STORAGE_PREFS
  }
  const rec = raw as Record<string, unknown>
  const uploadAudioQuality: UploadAudioQuality =
    typeof rec.uploadAudioQuality === 'string' && VALID_QUALITIES.has(rec.uploadAudioQuality)
      ? (rec.uploadAudioQuality as UploadAudioQuality)
      : DEFAULT_CLOUD_STORAGE_PREFS.uploadAudioQuality
  const autoTrimRecordingSilence =
    typeof rec.autoTrimRecordingSilence === 'boolean'
      ? rec.autoTrimRecordingSilence
      : DEFAULT_CLOUD_STORAGE_PREFS.autoTrimRecordingSilence
  return {
    uploadAudioQuality,
    autoTrimRecordingSilence,
  }
}

function emitChange(): void {
  for (const listener of listeners) {
    listener()
  }
}

export function loadCloudStoragePrefs(storage?: StorageLike): CloudStoragePrefs {
  const target = resolveStorage(storage)
  if (!target) return DEFAULT_CLOUD_STORAGE_PREFS
  try {
    const raw = target.getItem(CLOUD_STORAGE_PREFS_KEY)
    if (!raw) return DEFAULT_CLOUD_STORAGE_PREFS
    return normalizePrefs(JSON.parse(raw) as unknown)
  } catch {
    return DEFAULT_CLOUD_STORAGE_PREFS
  }
}

export function saveCloudStoragePrefs(
  prefs: CloudStoragePrefs,
  storage?: StorageLike,
): CloudStoragePrefs {
  const normalized = normalizePrefs(prefs)
  const target = resolveStorage(storage)
  if (target) {
    try {
      target.setItem(CLOUD_STORAGE_PREFS_KEY, JSON.stringify(normalized))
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

export function updateCloudStoragePrefs(
  patch: Partial<CloudStoragePrefs>,
  storage?: StorageLike,
): CloudStoragePrefs {
  const current = storage ? loadCloudStoragePrefs(storage) : getCloudStoragePrefsSnapshot()
  return saveCloudStoragePrefs({ ...current, ...patch }, storage)
}

export function getCloudStoragePrefsSnapshot(): CloudStoragePrefs {
  if (cachedSnapshot === null) {
    cachedSnapshot = loadCloudStoragePrefs()
  }
  return cachedSnapshot
}

export function subscribeCloudStoragePrefs(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
