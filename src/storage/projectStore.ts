import {
  STORAGE_SCHEMA_VERSION,
  type Clip,
  type MidiNote,
  type Project,
  type ProjectStoreLoadResult,
  type ProjectStorePort,
  type StorageEnvelopeV1,
  type StorageLike,
  type Track,
} from '../types/studio.ts'
import { sanitizeProjectMastering } from '../domain/aiMastering.ts'
import { sanitizeTrackAutomation } from '../domain/automation.ts'
import { sanitizeBandId } from '../domain/band.ts'
import { sanitizeFolderName } from '../domain/bandFolder.ts'
import { clampClipFadeSec } from '../domain/clipEdit.ts'
import { sanitizeTrackFxSummary } from '../domain/fx.ts'
import { MAX_MIDI_NOTES_PER_CLIP } from '../domain/midi.ts'
import {
  BUILTIN_AUDIO_RECIPES,
  createSeedProjects,
  DEFAULT_SEED_MIDI_NOTES,
} from '../domain/seedProjects.ts'
import { sanitizeGitBranchName, sanitizeGitRepoId } from '../domain/songGit.ts'
import { clampBpm, MAX_BPM, MIN_BPM, sanitizeTimeSignature } from '../domain/timebase.ts'

export const STORE_KEY = 'studiofork:v1:store'
export const CORRUPT_BACKUP_KEY = 'studiofork:v1:corrupt_backup'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function sanitizeMidiNotes(rawNotes: unknown, clipId: string): MidiNote[] | undefined {
  if (!Array.isArray(rawNotes)) {
    return undefined
  }
  const result: MidiNote[] = []
  const usedIds = new Set<string>()
  const prefix = clipId.length > 0 ? clipId : 'clip'

  for (let idx = 0; idx < rawNotes.length && result.length < MAX_MIDI_NOTES_PER_CLIP; idx++) {
    const entry = rawNotes[idx]
    if (!isRecord(entry)) continue
    const { id, startTick, durationTicks, pitch, velocity } = entry
    if (
      typeof startTick !== 'number' ||
      !Number.isFinite(startTick) ||
      !Number.isInteger(startTick) ||
      startTick < 0
    ) {
      continue
    }
    if (
      typeof durationTicks !== 'number' ||
      !Number.isFinite(durationTicks) ||
      !Number.isInteger(durationTicks) ||
      durationTicks <= 0
    ) {
      continue
    }
    if (typeof pitch !== 'number' || !Number.isFinite(pitch)) {
      continue
    }
    const clampedPitch = Math.min(127, Math.max(0, Math.round(pitch)))
    const safeVelocity =
      typeof velocity === 'number' && Number.isFinite(velocity) && velocity >= 0 && velocity <= 1
        ? velocity
        : undefined
    let safeId =
      typeof id === 'string' && id.trim().length > 0 ? id.trim() : `${prefix}:note:${idx}`
    if (usedIds.has(safeId)) {
      let suffix = 1
      while (usedIds.has(`${safeId}:${suffix}`)) {
        suffix += 1
      }
      safeId = `${safeId}:${suffix}`
    }
    usedIds.add(safeId)

    result.push({
      id: safeId,
      startTick,
      durationTicks,
      pitch: clampedPitch,
      ...(safeVelocity !== undefined ? { velocity: safeVelocity } : {}),
    })
  }
  return result
}

function isValidOptionalBpm(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= MIN_BPM && value <= MAX_BPM
}

function sanitizeClip(rawClip: Record<string, unknown>, isSeedDemo: boolean): Clip {
  const base = rawClip as unknown as Clip
  const {
    notes: _rawNotes,
    trimStartTicks: _rawTrimStart,
    durationSec: _rawDurSec,
    sourceOffsetSec: _rawSrcOffset,
    sourceTotalDurationSec: _rawSrcTotal,
    recordedBpm: _rawRecBpm,
    sourceBpm: _rawSrcBpm,
    fadeInSec: _rawFadeIn,
    fadeOutSec: _rawFadeOut,
    ...rest
  } = rawClip
  void _rawNotes
  void _rawTrimStart
  void _rawDurSec
  void _rawSrcOffset
  void _rawSrcTotal
  void _rawRecBpm
  void _rawSrcBpm
  void _rawFadeIn
  void _rawFadeOut

  const clipId = typeof base.id === 'string' ? base.id : ''
  let notes = sanitizeMidiNotes(rawClip.notes, clipId)
  if (
    isSeedDemo &&
    base.kind === 'midi' &&
    notes === undefined &&
    typeof base.id === 'string' &&
    Object.prototype.hasOwnProperty.call(DEFAULT_SEED_MIDI_NOTES, base.id)
  ) {
    notes = DEFAULT_SEED_MIDI_NOTES[base.id].map((n) => ({ ...n }))
  }

  const trimStartTicks =
    base.kind === 'midi' &&
    typeof rawClip.trimStartTicks === 'number' &&
    Number.isFinite(rawClip.trimStartTicks) &&
    Number.isInteger(rawClip.trimStartTicks) &&
    rawClip.trimStartTicks > 0
      ? rawClip.trimStartTicks
      : undefined

  const durationSec =
    typeof rawClip.durationSec === 'number' &&
    Number.isFinite(rawClip.durationSec) &&
    rawClip.durationSec > 0
      ? rawClip.durationSec
      : undefined

  const sourceOffsetSec =
    typeof rawClip.sourceOffsetSec === 'number' &&
    Number.isFinite(rawClip.sourceOffsetSec) &&
    rawClip.sourceOffsetSec >= 0
      ? rawClip.sourceOffsetSec
      : undefined

  const sourceTotalDurationSec =
    typeof rawClip.sourceTotalDurationSec === 'number' &&
    Number.isFinite(rawClip.sourceTotalDurationSec) &&
    rawClip.sourceTotalDurationSec > 0
      ? rawClip.sourceTotalDurationSec
      : undefined

  const recordedBpm = isValidOptionalBpm(rawClip.recordedBpm) ? rawClip.recordedBpm : undefined
  let sourceBpm = isValidOptionalBpm(rawClip.sourceBpm) ? rawClip.sourceBpm : undefined
  if (
    base.kind === 'audio' &&
    sourceBpm === undefined &&
    durationSec === undefined &&
    typeof base.assetId === 'string' &&
    Object.prototype.hasOwnProperty.call(BUILTIN_AUDIO_RECIPES, base.assetId)
  ) {
    sourceBpm = BUILTIN_AUDIO_RECIPES[base.assetId].bpm
  }

  const fadeInSec = base.kind === 'audio' ? clampClipFadeSec(rawClip.fadeInSec) : 0
  const fadeOutSec = base.kind === 'audio' ? clampClipFadeSec(rawClip.fadeOutSec) : 0

  return {
    ...(rest as unknown as Clip),
    ...(notes !== undefined ? { notes } : {}),
    ...(trimStartTicks !== undefined ? { trimStartTicks } : {}),
    ...(durationSec !== undefined ? { durationSec } : {}),
    ...(sourceOffsetSec !== undefined ? { sourceOffsetSec } : {}),
    ...(sourceTotalDurationSec !== undefined ? { sourceTotalDurationSec } : {}),
    ...(recordedBpm !== undefined ? { recordedBpm } : {}),
    ...(sourceBpm !== undefined ? { sourceBpm } : {}),
    ...(fadeInSec > 0 ? { fadeInSec } : {}),
    ...(fadeOutSec > 0 ? { fadeOutSec } : {}),
  }
}

export function sanitizeProject(raw: unknown): Project | null {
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

  const isSeedDemo = raw.isSeedDemo === true
  let foundArmedTrack = false
  const tracks: Track[] = []

  for (const rawTrack of raw.tracks) {
    if (!isRecord(rawTrack)) return null
    if (typeof rawTrack.id !== 'string' || typeof rawTrack.name !== 'string') return null
    if (!Array.isArray(rawTrack.clips)) return null

    const clips: Clip[] = []
    for (const rawClip of rawTrack.clips) {
      if (!isRecord(rawClip)) return null
      clips.push(sanitizeClip(rawClip, isSeedDemo))
    }

    const baseTrack = rawTrack as unknown as Track
    let armed = false
    if (
      (baseTrack.kind === 'audio' || baseTrack.kind === 'midi') &&
      baseTrack.armed === true &&
      !foundArmedTrack
    ) {
      armed = true
      foundArmedTrack = true
    }

    const automation = sanitizeTrackAutomation(rawTrack.automation)
    const monitorEnabled = baseTrack.kind === 'audio' && rawTrack.monitorEnabled === true
    const { automation: _rawAuto, monitorEnabled: _rawMonitor, ...trackRest } = baseTrack
    void _rawAuto
    void _rawMonitor

    tracks.push({
      ...trackRest,
      armed,
      ...(monitorEnabled ? { monitorEnabled: true } : {}),
      fx: sanitizeTrackFxSummary(rawTrack.fx),
      ...(automation ? { automation } : {}),
      clips,
    })
  }

  const mastering = sanitizeProjectMastering(raw.mastering)
  const bandId = sanitizeBandId(raw.bandId)
  const folderName = sanitizeFolderName(raw.folderName)
  const gitRepoId = sanitizeGitRepoId(raw.gitRepoId)
  const gitBranchName = sanitizeGitBranchName(raw.gitBranchName)
  const syncMode =
    raw.syncMode === 'local' ? 'local' : raw.syncMode === 'cloud' ? 'cloud' : undefined
  const {
    mastering: _rawMastering,
    bandId: _rawBandId,
    folderName: _rawFolderName,
    gitRepoId: _rawGitRepoId,
    gitBranchName: _rawGitBranchName,
    syncMode: _rawSyncMode,
    ...projectRest
  } = raw as unknown as Project
  void _rawMastering
  void _rawBandId
  void _rawFolderName
  void _rawGitRepoId
  void _rawGitBranchName
  void _rawSyncMode

  return {
    ...projectRest,
    ...(bandId ? { bandId } : {}),
    ...(folderName ? { folderName } : {}),
    ...(gitRepoId ? { gitRepoId } : {}),
    ...(gitBranchName ? { gitBranchName } : {}),
    ...(syncMode ? { syncMode } : {}),
    bpm: clampBpm(raw.bpm),
    timeSignature: sanitizeTimeSignature(raw.timeSignature),
    tracks,
    ...(mastering ? { mastering } : {}),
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

    // Side-effect-free read for startup GC: never writes localStorage or sets readOnlyLatch
    peek(): Promise<ProjectStoreLoadResult> {
      const storage = getStorage()
      if (!storage) {
        return Promise.resolve({ projects: {}, status: 'seeded' })
      }
      let raw: string | null = null
      try {
        raw = storage.getItem(STORE_KEY)
      } catch {
        return Promise.resolve({ projects: {}, status: 'recovered-corrupt' })
      }
      if (raw === null) {
        return Promise.resolve({ projects: {}, status: 'seeded' })
      }
      let parsed: unknown
      try {
        parsed = JSON.parse(raw)
      } catch {
        return Promise.resolve({ projects: {}, status: 'recovered-corrupt' })
      }
      if (!isRecord(parsed) || typeof parsed.schemaVersion !== 'number') {
        return Promise.resolve({ projects: {}, status: 'recovered-corrupt' })
      }
      if (parsed.schemaVersion > STORAGE_SCHEMA_VERSION) {
        return Promise.resolve({ projects: {}, status: 'future-schema-readonly' })
      }
      if (parsed.schemaVersion !== STORAGE_SCHEMA_VERSION || !isRecord(parsed.projects)) {
        return Promise.resolve({ projects: {}, status: 'recovered-corrupt' })
      }
      const validated: Record<string, Project> = {}
      for (const [id, candidate] of Object.entries(parsed.projects)) {
        const sanitized = sanitizeProject(candidate)
        if (!sanitized) {
          return Promise.resolve({ projects: {}, status: 'recovered-corrupt' })
        }
        validated[id] = sanitized
      }
      return Promise.resolve({ projects: validated, status: 'ok' })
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
