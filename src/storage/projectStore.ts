import {
  STORAGE_SCHEMA_VERSION,
  type Project,
  type ProjectStoreLoadResult,
  type ProjectStorePort,
  type StorageEnvelopeV1,
  type StorageLike,
} from '../types/studio.ts'
import { createSeedProjects } from '../domain/seedProjects.ts'
import { clampBpm } from '../domain/timebase.ts'

export const STORE_KEY = 'studiofork:v1:store'
export const CORRUPT_BACKUP_KEY = 'studiofork:v1:corrupt_backup'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function sanitizeProject(raw: unknown): Project | null {
  if (!isRecord(raw)) return null
  if (typeof raw.id !== 'string' || raw.id.length === 0) return null
  if (typeof raw.title !== 'string') return null
  if (typeof raw.bpm !== 'number' || !Number.isFinite(raw.bpm)) return null
  if (!Array.isArray(raw.tracks)) return null
  if (!isRecord(raw.loop)) return null

  const loop = raw.loop
  if (
    typeof loop.enabled !== 'boolean' ||
    typeof loop.startTick !== 'number' ||
    !Number.isFinite(loop.startTick) ||
    typeof loop.endTick !== 'number' ||
    !Number.isFinite(loop.endTick)
  ) {
    return null
  }

  for (const track of raw.tracks) {
    if (!isRecord(track)) return null
    if (typeof track.id !== 'string' || typeof track.name !== 'string') return null
    if (!Array.isArray(track.clips)) return null
  }

  return {
    ...(raw as unknown as Project),
    bpm: clampBpm(raw.bpm),
  }
}

function classifyStorageError(error: unknown): 'quota' | 'security' | 'unknown' {
  if (error && typeof error === 'object' && 'name' in error) {
    const name = String((error as { name: unknown }).name)
    if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      return 'quota'
    }
    if (name === 'SecurityError') {
      return 'security'
    }
  }
  return 'unknown'
}

function backupCorruptRaw(storage: StorageLike, raw: string): void {
  try {
    storage.setItem(CORRUPT_BACKUP_KEY, raw)
  } catch (backupError) {
    console.warn('[storage]', {
      code: 'corrupt-backup-failed',
      error: classifyStorageError(backupError),
    })
  }
}

function resolveDefaultStorage(): StorageLike | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function createLocalProjectStore(
  injectedStorage?: StorageLike,
): ProjectStorePort {
  let readOnlyLatch = false

  function getStorage(): StorageLike | null {
    return injectedStorage ?? resolveDefaultStorage()
  }

  function recoverCorrupt(
    storage: StorageLike,
    raw: string,
    reason: string,
  ): ProjectStoreLoadResult {
    console.warn('[storage]', { code: 'corrupt', reason })
    backupCorruptRaw(storage, raw)
    const seeded = createSeedProjects(Date.now())
    const envelope: StorageEnvelopeV1 = {
      schemaVersion: STORAGE_SCHEMA_VERSION,
      updatedAt: Date.now(),
      projects: seeded,
    }
    try {
      storage.setItem(STORE_KEY, JSON.stringify(envelope))
    } catch {
      // Recovery continues in memory even if storage write fails
    }
    return {
      projects: seeded,
      status: 'recovered-corrupt',
      message: '保存データの破損を検知したため退避し、初期デモを復元しました。',
    }
  }

  return {
    load(): Promise<ProjectStoreLoadResult> {
      const storage = getStorage()
      if (!storage) {
        return Promise.resolve({
          projects: createSeedProjects(Date.now()),
          status: 'seeded',
        })
      }

      let raw: string | null = null
      try {
        raw = storage.getItem(STORE_KEY)
      } catch (error) {
        console.warn('[storage]', {
          code: 'read-failed',
          error: classifyStorageError(error),
        })
        return Promise.resolve({
          projects: createSeedProjects(Date.now()),
          status: 'seeded',
        })
      }

      if (raw === null) {
        const seeded = createSeedProjects(Date.now())
        const envelope: StorageEnvelopeV1 = {
          schemaVersion: STORAGE_SCHEMA_VERSION,
          updatedAt: Date.now(),
          projects: seeded,
        }
        try {
          storage.setItem(STORE_KEY, JSON.stringify(envelope))
        } catch {
          // Non-fatal on first seed
        }
        return Promise.resolve({ projects: seeded, status: 'seeded' })
      }

      let parsed: unknown
      try {
        parsed = JSON.parse(raw)
      } catch {
        return Promise.resolve(recoverCorrupt(storage, raw, 'invalid-json'))
      }

      if (!isRecord(parsed) || typeof parsed.schemaVersion !== 'number') {
        return Promise.resolve(recoverCorrupt(storage, raw, 'invalid-envelope'))
      }

      if (parsed.schemaVersion > STORAGE_SCHEMA_VERSION) {
        readOnlyLatch = true
        console.warn('[storage]', {
          code: 'future-schema-readonly',
          schemaVersion: parsed.schemaVersion,
        })
        const readable: Record<string, Project> = {}
        if (isRecord(parsed.projects)) {
          for (const [id, candidate] of Object.entries(parsed.projects)) {
            const sanitized = sanitizeProject(candidate)
            if (sanitized) {
              readable[id] = sanitized
            }
          }
        }
        const projects =
          Object.keys(readable).length > 0 ? readable : createSeedProjects(Date.now())
        return Promise.resolve({
          projects,
          status: 'future-schema-readonly',
          message:
            '新しいバージョンの保存データを検知しました。データ保護のため読み取り専用で表示しています。',
        })
      }

      if (parsed.schemaVersion !== STORAGE_SCHEMA_VERSION || !isRecord(parsed.projects)) {
        return Promise.resolve(recoverCorrupt(storage, raw, 'invalid-schema'))
      }

      const validated: Record<string, Project> = {}
      for (const [id, candidate] of Object.entries(parsed.projects)) {
        const sanitized = sanitizeProject(candidate)
        if (!sanitized) {
          return Promise.resolve(recoverCorrupt(storage, raw, 'invalid-project-shape'))
        }
        validated[id] = sanitized
      }

      return Promise.resolve({
        projects: validated,
        status: 'ok',
      })
    },

    save(
      projects: Record<string, Project>,
    ): Promise<{
      readonly ok: boolean
      readonly errorCode?: 'quota' | 'security' | 'readonly' | 'unknown'
    }> {
      if (readOnlyLatch) {
        return Promise.resolve({ ok: false, errorCode: 'readonly' })
      }
      const storage = getStorage()
      if (!storage) {
        return Promise.resolve({ ok: false, errorCode: 'security' })
      }
      const envelope: StorageEnvelopeV1 = {
        schemaVersion: STORAGE_SCHEMA_VERSION,
        updatedAt: Date.now(),
        projects,
      }
      try {
        // Synchronous write before returning Promise ensures pagehide flush completes reliably
        storage.setItem(STORE_KEY, JSON.stringify(envelope))
        return Promise.resolve({ ok: true })
      } catch (error) {
        const errorCode = classifyStorageError(error)
        console.warn('[storage]', { code: 'save-failed', errorCode })
        return Promise.resolve({ ok: false, errorCode })
      }
    },
  }
}
