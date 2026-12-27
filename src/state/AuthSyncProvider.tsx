import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  CloudApiError,
  deleteCloudProject,
  downloadRecordingAsset,
  fetchMe,
  listBands,
  listCloudProjects,
  loginAccount,
  logoutAccount,
  putCloudProject,
  registerAccount,
  removeProjectCollaborator,
  uploadRecordingAsset,
  type CloudUser,
  type PutProjectResponse,
} from '../cloud/cloudClient.ts'
import type { BandSummary } from '../domain/band.ts'
import { mergeCloudProjects, shouldSkipAutoPushForUser } from '../domain/cloudSync.ts'
import type { ProjectConflictState, ProjectRole } from '../domain/collab.ts'
import { collectReferencedAssetIds, REC_ASSET_PREFIX } from '../storage/assetGc.ts'
import { getAssetStore } from '../storage/assetStore.ts'
import { sanitizeProject } from '../storage/projectStore.ts'
import type { Project } from '../types/studio.ts'
import {
  AuthSyncContext,
  type AuthSyncContextValue,
  type ProjectSharingState,
  type SyncStatus,
} from './authSyncContext.ts'
import { useProjects } from './projectsContext.ts'

const PUSH_DEBOUNCE_MS = 1500
const VISIBILITY_SYNC_COOLDOWN_MS = 30_000
const PENDING_DELETES_KEY_PREFIX = 'studiofork:v1:pending_deletes'
const CLOUD_PROJECT_OWNERS_KEY = 'studiofork:v1:cloud_project_owners'

function readCloudProjectOwners(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(CLOUD_PROJECT_OWNERS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {}
    }
    const result: Record<string, string> = {}
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof key === 'string' && key.length > 0 && typeof val === 'string' && val.length > 0) {
        result[key] = val
      }
    }
    return result
  } catch {
    return {}
  }
}

function writeCloudProjectOwners(owners: Record<string, string>): void {
  try {
    if (Object.keys(owners).length === 0) {
      window.localStorage.removeItem(CLOUD_PROJECT_OWNERS_KEY)
    } else {
      window.localStorage.setItem(CLOUD_PROJECT_OWNERS_KEY, JSON.stringify(owners))
    }
  } catch {
    // Ignore storage errors for owner metadata cache
  }
}

function getPendingDeletesKey(userId: string): string {
  return `${PENDING_DELETES_KEY_PREFIX}:${userId}`
}

function readPendingDeletes(userId: string): string[] {
  try {
    const raw = window.localStorage.getItem(getPendingDeletesKey(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string' && id.length > 0)
      : []
  } catch {
    return []
  }
}

function writePendingDeletes(userId: string, ids: readonly string[]): void {
  const key = getPendingDeletesKey(userId)
  try {
    if (ids.length === 0) {
      window.localStorage.removeItem(key)
    } else {
      window.localStorage.setItem(key, JSON.stringify([...new Set(ids)]))
    }
  } catch {
    // Ignore storage errors for pending delete queue
  }
}

function addPendingDelete(userId: string, projectId: string): void {
  const current = readPendingDeletes(userId)
  if (!current.includes(projectId)) {
    writePendingDeletes(userId, [...current, projectId])
  }
}

function removePendingDelete(userId: string, projectId: string): void {
  const current = readPendingDeletes(userId)
  if (current.includes(projectId)) {
    writePendingDeletes(userId, current.filter((id) => id !== projectId))
  }
}

function omitKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  if (!(key in record)) return record
  const next = { ...record }
  delete next[key]
  return next
}

interface AuthSyncProviderProps {
  readonly children: ReactNode
}

function isBrowserOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine
}

function extractConflictState(
  projectId: string,
  expectedVersion: number | undefined,
  error: unknown,
): ProjectConflictState<Project> | null {
  if (!(error instanceof CloudApiError) || error.status !== 409 || !error.data) {
    return null
  }
  const remoteProject = sanitizeProject(error.data.project)
  if (!remoteProject) {
    return null
  }
  const remoteVersion =
    typeof error.data.version === 'number' && Number.isInteger(error.data.version)
      ? error.data.version
      : (expectedVersion ?? 1) + 1
  const remoteUpdatedAt =
    typeof error.data.updatedAt === 'number' && Number.isFinite(error.data.updatedAt)
      ? error.data.updatedAt
      : remoteProject.updatedAt
  return {
    projectId,
    expectedVersion: expectedVersion ?? 0,
    remoteVersion,
    remoteUpdatedAt,
    remoteProject: {
      ...remoteProject,
      id: projectId,
      updatedAt: Math.max(remoteProject.updatedAt, remoteUpdatedAt),
    },
  }
}

export function AuthSyncProvider({ children }: AuthSyncProviderProps) {
  const {
    projects,
    hydrated,
    isReadOnly,
    mergeCloudProjects: applyMergedProjects,
    deleteProject: deleteLocalProject,
    setProjectSyncMode,
    flushNow,
  } = useProjects()

  const [user, setUser] = useState<CloudUser | null>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local')
  const [syncError, setSyncError] = useState<string | null>(null)
  const [sharingByProjectId, setSharingByProjectId] = useState<
    Record<string, ProjectSharingState>
  >({})
  const [remoteVersionByProjectId, setRemoteVersionByProjectId] = useState<
    Record<string, number>
  >({})
  const [roleByProjectId, setRoleByProjectId] = useState<Record<string, ProjectRole>>({})
  const [accessSourceByProjectId, setAccessSourceByProjectId] = useState<
    Record<string, 'owner' | 'collaborator' | 'band'>
  >({})
  const [collaboratorCountByProjectId, setCollaboratorCountByProjectId] = useState<
    Record<string, number>
  >({})
  const [ownerUsernameByProjectId, setOwnerUsernameByProjectId] = useState<
    Record<string, string>
  >({})
  const [conflictByProjectId, setConflictByProjectId] = useState<
    Record<string, ProjectConflictState<Project>>
  >({})
  const [bands, setBands] = useState<readonly BandSummary[]>([])
  const [bandsLoading, setBandsLoading] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [publicViewingActive, setPublicViewingActiveState] = useState(false)

  const projectsRef = useRef(projects)
  const userRef = useRef(user)
  const remoteVersionRef = useRef(remoteVersionByProjectId)
  const roleRef = useRef(roleByProjectId)
  const accessSourceRef = useRef(accessSourceByProjectId)
  const conflictRef = useRef(conflictByProjectId)
  const bandsRef = useRef(bands)
  const syncInFlightRef = useRef(false)
  const pendingPushRef = useRef(false)
  const lastVisibilitySyncAtRef = useRef(0)
  const pushDirtyProjectsRef = useRef<() => Promise<void>>(async () => {})
  const lastSyncedUpdatedAtRef = useRef<Map<string, number>>(new Map())
  const uploadedAssetIdsRef = useRef<Set<string>>(new Set())
  const forbiddenPushProjectIdsRef = useRef<Set<string>>(new Set())
  const cloudOwnersRef = useRef<Record<string, string>>(readCloudProjectOwners())

  const recordOwnerInMemory = useCallback((projectId: string, userId: string) => {
    if (cloudOwnersRef.current[projectId] === userId) return
    cloudOwnersRef.current = { ...cloudOwnersRef.current, [projectId]: userId }
    writeCloudProjectOwners(cloudOwnersRef.current)
  }, [])

  const removeOwnerInMemory = useCallback((projectId: string) => {
    if (!(projectId in cloudOwnersRef.current)) return
    cloudOwnersRef.current = omitKey(cloudOwnersRef.current, projectId)
    writeCloudProjectOwners(cloudOwnersRef.current)
  }, [])

  useLayoutEffect(() => {
    projectsRef.current = projects
    userRef.current = user
    remoteVersionRef.current = remoteVersionByProjectId
    roleRef.current = roleByProjectId
    accessSourceRef.current = accessSourceByProjectId
    conflictRef.current = conflictByProjectId
    bandsRef.current = bands
  }, [
    projects,
    user,
    remoteVersionByProjectId,
    roleByProjectId,
    accessSourceByProjectId,
    conflictByProjectId,
    bands,
  ])

  // Check session on startup (offline-first: never crash on 404 or network failure)
  useEffect(() => {
    let active = true
    void fetchMe()
      .then((me) => {
        if (!active) return
        setUser(me)
        setSyncStatus(me ? (isBrowserOnline() ? 'synced' : 'offline') : 'local')
      })
      .catch(() => {
        if (!active) return
        setUser(null)
        setSyncStatus('local')
      })
      .finally(() => {
        if (active) {
          setAuthChecked(true)
        }
      })
    return () => {
      active = false
    }
  }, [])

  // Enable on-demand cloud audio download when logged in OR viewing a public project
  useEffect(() => {
    const assetStore = getAssetStore()
    if (user !== null || publicViewingActive) {
      assetStore.setRemoteAssetFetcher?.(downloadRecordingAsset)
    } else {
      assetStore.setRemoteAssetFetcher?.(null)
    }
    return () => {
      assetStore.setRemoteAssetFetcher?.(null)
    }
  }, [user, publicViewingActive])

  const uploadProjectRecordings = useCallback(async (project: Project): Promise<void> => {
    const assetStore = getAssetStore()
    const referenced = collectReferencedAssetIds({ [project.id]: project })
    for (const assetId of referenced) {
      if (!assetId.startsWith(REC_ASSET_PREFIX)) {
        continue
      }
      if (uploadedAssetIdsRef.current.has(assetId)) {
        continue
      }
      const record = await assetStore.getRecordingRecord?.(assetId)
      if (!record) {
        continue
      }
      await uploadRecordingAsset(record)
      uploadedAssetIdsRef.current.add(assetId)
    }
  }, [])

  const applyPushedSuccess = useCallback((project: Project, pushed: PutProjectResponse) => {
    lastSyncedUpdatedAtRef.current.set(project.id, Math.max(project.updatedAt, pushed.updatedAt))
    forbiddenPushProjectIdsRef.current.delete(project.id)
    if (userRef.current) {
      recordOwnerInMemory(project.id, userRef.current.id)
    }
    setSharingByProjectId((prev) => ({
      ...prev,
      [project.id]: { isPublic: pushed.isPublic, allowFork: pushed.allowFork },
    }))
    setRemoteVersionByProjectId((prev) => ({
      ...prev,
      [project.id]: pushed.version,
    }))
    setRoleByProjectId((prev) => (prev[project.id] ? prev : { ...prev, [project.id]: 'owner' }))
    setConflictByProjectId((prev) => {
      if (!prev[project.id]) return prev
      const next = { ...prev }
      delete next[project.id]
      return next
    })
  }, [recordOwnerInMemory])

  const pushProjectWithLock = useCallback(
    async (
      project: Project,
      options?: {
        readonly isPublic?: boolean
        readonly allowFork?: boolean
        readonly expectedVersionOverride?: number
      },
    ): Promise<
      | { readonly status: 'ok'; readonly response: PutProjectResponse }
      | { readonly status: 'conflict'; readonly conflict: ProjectConflictState<Project> }
      | { readonly status: 'forbidden' }
    > => {
      await uploadProjectRecordings(project)
      const expectedVersion =
        options?.expectedVersionOverride ?? remoteVersionRef.current[project.id]
      try {
        const pushed = await putCloudProject(project, {
          ...(options?.isPublic !== undefined ? { isPublic: options.isPublic } : {}),
          ...(options?.allowFork !== undefined ? { allowFork: options.allowFork } : {}),
          ...(expectedVersion !== undefined ? { expectedVersion } : {}),
        })
        applyPushedSuccess(project, pushed)
        return { status: 'ok', response: pushed }
      } catch (error) {
        if (error instanceof CloudApiError && error.status === 403) {
          // Exclude forbidden projects from infinite auto-push retries (e.g. cached from another account)
          forbiddenPushProjectIdsRef.current.add(project.id)
          lastSyncedUpdatedAtRef.current.set(project.id, project.updatedAt)
          return { status: 'forbidden' }
        }
        const conflict = extractConflictState(project.id, expectedVersion, error)
        if (conflict) {
          // Stop automatic retry loop until user resolves the conflict
          lastSyncedUpdatedAtRef.current.set(project.id, project.updatedAt)
          setConflictByProjectId((prev) => ({
            ...prev,
            [project.id]: conflict,
          }))
          return { status: 'conflict', conflict }
        }
        throw error
      }
    },
    [applyPushedSuccess, uploadProjectRecordings],
  )

  const refreshBands = useCallback(async (): Promise<readonly BandSummary[]> => {
    if (!userRef.current || !isBrowserOnline()) {
      return bandsRef.current
    }
    setBandsLoading(true)
    try {
      const fetched = await listBands()
      setBands(fetched)
      bandsRef.current = fetched
      return fetched
    } catch {
      return bandsRef.current
    } finally {
      setBandsLoading(false)
    }
  }, [])

  const pushDirtyProjects = useCallback(async (): Promise<void> => {
    const currentUser = userRef.current
    if (!currentUser || isReadOnly) {
      return
    }
    if (syncInFlightRef.current) {
      pendingPushRef.current = true
      return
    }
    const cloudOwners = cloudOwnersRef.current
    const accessibleRemoteIds = new Set(Object.keys(remoteVersionRef.current))
    const dirtyProjects = Object.values(projectsRef.current).filter((project) => {
      if (project.isSeedDemo || project.syncMode === 'local') {
        return false
      }
      if (conflictRef.current[project.id]) {
        return false
      }
      if (
        shouldSkipAutoPushForUser(project.id, currentUser.id, {
          cloudOwnerByProjectId: cloudOwners,
          accessibleRemoteProjectIds: accessibleRemoteIds,
          forbiddenProjectIds: forbiddenPushProjectIdsRef.current,
        })
      ) {
        return false
      }
      const lastSynced = lastSyncedUpdatedAtRef.current.get(project.id) ?? -1
      return project.updatedAt > lastSynced
    })
    if (dirtyProjects.length === 0) {
      return
    }
    if (!isBrowserOnline()) {
      setSyncStatus('offline')
      return
    }

    syncInFlightRef.current = true
    setSyncStatus('syncing')
    setSyncError(null)
    try {
      let hasConflict = false
      for (const project of dirtyProjects) {
        const latest = projectsRef.current[project.id]
        if (
          !latest ||
          latest.isSeedDemo ||
          latest.syncMode === 'local' ||
          conflictRef.current[latest.id] ||
          forbiddenPushProjectIdsRef.current.has(latest.id)
        ) {
          continue
        }
        const res = await pushProjectWithLock(latest)
        if (res.status === 'conflict') {
          hasConflict = true
        }
      }
      if (hasConflict) {
        setSyncStatus('error')
        setSyncError('他のメンバーと編集が競合しました。コラボパネルから解決してください。')
      } else {
        setSyncStatus('synced')
      }
    } catch (error) {
      if (error instanceof CloudApiError && error.status === 401) {
        pendingPushRef.current = false
        setUser(null)
        setSyncStatus('local')
        setSyncError(null)
      } else if (!isBrowserOnline()) {
        setSyncStatus('offline')
      } else {
        setSyncStatus('error')
        setSyncError(error instanceof Error ? error.message : 'クラウド同期に失敗しました。')
      }
    } finally {
      syncInFlightRef.current = false
      if (pendingPushRef.current && userRef.current && isBrowserOnline() && !isReadOnly) {
        pendingPushRef.current = false
        window.setTimeout(() => {
          void pushDirtyProjectsRef.current()
        }, 0)
      }
    }
  }, [isReadOnly, pushProjectWithLock])

  useLayoutEffect(() => {
    pushDirtyProjectsRef.current = pushDirtyProjects
  }, [pushDirtyProjects])

  const syncNow = useCallback(async (): Promise<void> => {
    if (!userRef.current || syncInFlightRef.current) {
      return
    }
    if (!isBrowserOnline()) {
      setSyncStatus('offline')
      return
    }
    const syncUserId = userRef.current.id
    syncInFlightRef.current = true
    setSyncStatus('syncing')
    setSyncError(null)

    try {
      const pendingDeletes = readPendingDeletes(syncUserId)
      const remainingPending: string[] = []
      for (const pendingId of pendingDeletes) {
        try {
          await deleteCloudProject(pendingId)
        } catch (error) {
          if (error instanceof CloudApiError && error.status === 401) {
            throw error
          }
          remainingPending.push(pendingId)
        }
      }
      if (pendingDeletes.length > 0) {
        writePendingDeletes(syncUserId, remainingPending)
      }
      const pendingSet = new Set(remainingPending)

      const [fetchedRemoteProjects, fetchedBands] = await Promise.all([
        listCloudProjects(),
        listBands().catch(() => bandsRef.current),
      ])
      setBands(fetchedBands)
      bandsRef.current = fetchedBands
      const remoteProjects =
        pendingSet.size > 0
          ? fetchedRemoteProjects.filter((remote) => !pendingSet.has(remote.id))
          : fetchedRemoteProjects
      const nextSharing: Record<string, ProjectSharingState> = {}
      const nextVersions: Record<string, number> = {}
      const nextRoles: Record<string, ProjectRole> = {}
      const nextAccessSources: Record<string, 'owner' | 'collaborator' | 'band'> = {}
      const nextCollabCounts: Record<string, number> = {}
      const nextOwners: Record<string, string> = {}

      for (const remote of remoteProjects) {
        nextSharing[remote.id] = {
          isPublic: remote.isPublic,
          allowFork: remote.allowFork,
        }
        nextVersions[remote.id] = remote.version
        nextRoles[remote.id] = remote.role === 'editor' ? 'editor' : 'owner'
        nextAccessSources[remote.id] =
          remote.accessSource ?? (remote.role === 'editor' ? 'collaborator' : 'owner')
        nextCollabCounts[remote.id] = remote.collaboratorCount ?? 0
        if (remote.ownerUsername) {
          nextOwners[remote.id] = remote.ownerUsername
        }
      }
      setSharingByProjectId(nextSharing)
      setRemoteVersionByProjectId(nextVersions)
      remoteVersionRef.current = nextVersions
      setRoleByProjectId(nextRoles)
      setAccessSourceByProjectId(nextAccessSources)
      accessSourceRef.current = nextAccessSources
      setCollaboratorCountByProjectId(nextCollabCounts)
      setOwnerUsernameByProjectId(nextOwners)

      let ownersChanged = false
      const cloudOwners = { ...cloudOwnersRef.current }
      const accessibleRemoteIds = new Set<string>()
      for (const remote of remoteProjects) {
        accessibleRemoteIds.add(remote.id)
        forbiddenPushProjectIdsRef.current.delete(remote.id)
        if (cloudOwners[remote.id] !== syncUserId) {
          cloudOwners[remote.id] = syncUserId
          ownersChanged = true
        }
      }
      if (ownersChanged) {
        cloudOwnersRef.current = cloudOwners
        writeCloudProjectOwners(cloudOwners)
      }

      const { merged, toPush, remoteChanged } = mergeCloudProjects(
        projectsRef.current,
        remoteProjects,
      )

      // Mark remote timestamps as synced before applying merge so debounced watcher doesn't echo back
      for (const remote of remoteProjects) {
        const current = merged[remote.id]
        if (current) {
          lastSyncedUpdatedAtRef.current.set(remote.id, current.updatedAt)
        }
      }

      if (remoteChanged && !isReadOnly) {
        applyMergedProjects(merged)
      }

      let hasConflict = false
      for (const project of toPush) {
        if (
          shouldSkipAutoPushForUser(project.id, syncUserId, {
            cloudOwnerByProjectId: cloudOwners,
            accessibleRemoteProjectIds: accessibleRemoteIds,
            forbiddenProjectIds: forbiddenPushProjectIdsRef.current,
          })
        ) {
          // Mark cached project owned by another account as skipped so auto-push does not spam PUT 403
          lastSyncedUpdatedAtRef.current.set(project.id, project.updatedAt)
          continue
        }
        if (conflictRef.current[project.id]) {
          hasConflict = true
          continue
        }
        const res = await pushProjectWithLock(project)
        if (res.status === 'conflict') {
          hasConflict = true
        }
      }

      setSyncStatus(hasConflict ? 'error' : 'synced')
      if (hasConflict) {
        setSyncError('他のメンバーと編集が競合しました。コラボパネルから解決してください。')
      }
    } catch (error) {
      if (error instanceof CloudApiError && error.status === 401) {
        pendingPushRef.current = false
        setUser(null)
        setSyncStatus('local')
        setSyncError(null)
      } else if (!isBrowserOnline()) {
        setSyncStatus('offline')
      } else {
        setSyncStatus('error')
        setSyncError(error instanceof Error ? error.message : '同期に失敗しました。')
      }
    } finally {
      syncInFlightRef.current = false
      if (pendingPushRef.current && userRef.current && isBrowserOnline() && !isReadOnly) {
        pendingPushRef.current = false
        window.setTimeout(() => {
          void pushDirtyProjectsRef.current()
        }, 0)
      }
    }
  }, [applyMergedProjects, isReadOnly, pushProjectWithLock])

  // Initial sync upon login + local hydration
  useEffect(() => {
    if (!user || !hydrated) {
      return
    }
    const timer = window.setTimeout(() => {
      void syncNow()
    }, 0)
    return () => {
      window.clearTimeout(timer)
    }
  }, [user, hydrated, syncNow])

  // Auto-sync when returning online or when tab becomes visible
  useEffect(() => {
    const onOnline = () => {
      if (userRef.current) {
        void syncNow()
      }
    }
    const onOffline = () => {
      if (userRef.current) {
        setSyncStatus('offline')
      }
    }
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        return
      }
      if (
        !userRef.current ||
        !isBrowserOnline() ||
        syncInFlightRef.current ||
        Object.keys(conflictRef.current).length > 0
      ) {
        return
      }
      const now = Date.now()
      if (now - lastVisibilitySyncAtRef.current < VISIBILITY_SYNC_COOLDOWN_MS) {
        return
      }
      lastVisibilitySyncAtRef.current = now
      void syncNow()
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [syncNow])

  // Debounced 1.5s auto-push of edited non-seed cloud-mode projects while logged in
  useEffect(() => {
    if (!user || !hydrated || isReadOnly) {
      return
    }
    const cloudOwners = cloudOwnersRef.current
    const accessibleRemoteIds = new Set(Object.keys(remoteVersionRef.current))
    const dirtyProjects = Object.values(projects).filter((project) => {
      if (project.isSeedDemo || project.syncMode === 'local') {
        return false
      }
      if (conflictRef.current[project.id]) {
        return false
      }
      if (
        shouldSkipAutoPushForUser(project.id, user.id, {
          cloudOwnerByProjectId: cloudOwners,
          accessibleRemoteProjectIds: accessibleRemoteIds,
          forbiddenProjectIds: forbiddenPushProjectIdsRef.current,
        })
      ) {
        return false
      }
      const lastSynced = lastSyncedUpdatedAtRef.current.get(project.id) ?? -1
      return project.updatedAt > lastSynced
    })
    if (dirtyProjects.length === 0) {
      return
    }

    const timer = window.setTimeout(() => {
      if (!userRef.current) {
        return
      }
      if (syncInFlightRef.current) {
        pendingPushRef.current = true
        return
      }
      void pushDirtyProjects()
    }, PUSH_DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timer)
    }
  }, [projects, user, hydrated, isReadOnly, pushDirtyProjects])

  const login = useCallback(async (username: string, password: string) => {
    try {
      const authed = await loginAccount(username, password)
      lastSyncedUpdatedAtRef.current.clear()
      uploadedAssetIdsRef.current.clear()
      forbiddenPushProjectIdsRef.current.clear()
      setConflictByProjectId({})
      setUser(authed)
      setSyncError(null)
      setAuthModalOpen(false)
      return { ok: true }
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'ログインに失敗しました。',
      }
    }
  }, [])

  const register = useCallback(async (username: string, password: string) => {
    try {
      const authed = await registerAccount(username, password)
      lastSyncedUpdatedAtRef.current.clear()
      uploadedAssetIdsRef.current.clear()
      forbiddenPushProjectIdsRef.current.clear()
      setConflictByProjectId({})
      setUser(authed)
      setSyncError(null)
      setAuthModalOpen(false)
      return { ok: true }
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : '新規登録に失敗しました。',
      }
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await logoutAccount()
    } catch {
      // Clear local auth state even if offline
    }
    pendingPushRef.current = false
    lastSyncedUpdatedAtRef.current.clear()
    uploadedAssetIdsRef.current.clear()
    forbiddenPushProjectIdsRef.current.clear()
    setUser(null)
    setSharingByProjectId({})
    setRemoteVersionByProjectId({})
    remoteVersionRef.current = {}
    setRoleByProjectId({})
    roleRef.current = {}
    setAccessSourceByProjectId({})
    accessSourceRef.current = {}
    setCollaboratorCountByProjectId({})
    setOwnerUsernameByProjectId({})
    setConflictByProjectId({})
    conflictRef.current = {}
    setBands([])
    bandsRef.current = []
    setSyncStatus('local')
    setSyncError(null)
  }, [])

  const updateProjectSharing = useCallback(
    async (project: Project, sharing: ProjectSharingState) => {
      if (!userRef.current) {
        return { ok: false, error: 'ログインが必要です。' }
      }
      if (!isBrowserOnline()) {
        return { ok: false, error: 'オフライン中は公開設定を変更できません。' }
      }
      try {
        const res = await pushProjectWithLock(project, sharing)
        if (res.status === 'forbidden') {
          return {
            ok: false,
            error: 'このプロジェクトの公開設定を変更する権限がありません。',
          }
        }
        if (res.status === 'conflict') {
          return {
            ok: false,
            error: '他のメンバーによる更新と競合しました。先に競合を解決してください。',
          }
        }
        return { ok: true }
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : '公開設定の保存に失敗しました。',
        }
      }
    },
    [pushProjectWithLock],
  )

  const resolveProjectConflict = useCallback(
    async (
      projectId: string,
      strategy: 'take-remote' | 'force-local',
    ): Promise<{ readonly ok: boolean; readonly error?: string }> => {
      const conflict = conflictRef.current[projectId]
      if (!conflict) {
        return { ok: true }
      }
      if (strategy === 'take-remote') {
        lastSyncedUpdatedAtRef.current.set(projectId, conflict.remoteProject.updatedAt)
        applyMergedProjects({
          ...projectsRef.current,
          [projectId]: conflict.remoteProject,
        })
        setRemoteVersionByProjectId((prev) => ({
          ...prev,
          [projectId]: conflict.remoteVersion,
        }))
        setConflictByProjectId((prev) => {
          const next = { ...prev }
          delete next[projectId]
          return next
        })
        setSyncStatus('synced')
        setSyncError(null)
        return { ok: true }
      }

      const localProject = projectsRef.current[projectId]
      if (!localProject) {
        return { ok: false, error: 'ローカルプロジェクトが見つかりません。' }
      }
      try {
        const forcedProject: Project = {
          ...localProject,
          updatedAt: Math.max(Date.now(), conflict.remoteUpdatedAt + 1),
        }
        const res = await pushProjectWithLock(forcedProject, {
          expectedVersionOverride: conflict.remoteVersion,
        })
        if (res.status === 'forbidden') {
          return {
            ok: false,
            error: 'このプロジェクトをクラウドへ上書きする権限がありません。',
          }
        }
        if (res.status === 'conflict') {
          return {
            ok: false,
            error: 'さらに新しい更新が検出されました。もう一度選択してください。',
          }
        }
        setSyncStatus('synced')
        setSyncError(null)
        return { ok: true }
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : '上書き保存に失敗しました。',
        }
      }
    },
    [applyMergedProjects, pushProjectWithLock],
  )

  const updateProjectCollabMeta = useCallback(
    (
      projectId: string,
      meta: {
        readonly version?: number
        readonly role?: ProjectRole
        readonly collaboratorCount?: number
      },
    ) => {
      if (meta.version !== undefined) {
        setRemoteVersionByProjectId((prev) =>
          prev[projectId] === meta.version ? prev : { ...prev, [projectId]: meta.version! },
        )
      }
      if (meta.role !== undefined) {
        setRoleByProjectId((prev) =>
          prev[projectId] === meta.role ? prev : { ...prev, [projectId]: meta.role! },
        )
      }
      if (meta.collaboratorCount !== undefined) {
        setCollaboratorCountByProjectId((prev) =>
          prev[projectId] === meta.collaboratorCount
            ? prev
            : { ...prev, [projectId]: meta.collaboratorCount! },
        )
      }
    },
    [],
  )

  const cleanupProjectSyncState = useCallback((projectId: string) => {
    lastSyncedUpdatedAtRef.current.delete(projectId)
    forbiddenPushProjectIdsRef.current.delete(projectId)
    removeOwnerInMemory(projectId)
    setSharingByProjectId((prev) => omitKey(prev, projectId))
    setRemoteVersionByProjectId((prev) => {
      const next = omitKey(prev, projectId)
      remoteVersionRef.current = next
      return next
    })
    setRoleByProjectId((prev) => {
      const next = omitKey(prev, projectId)
      roleRef.current = next
      return next
    })
    setAccessSourceByProjectId((prev) => {
      const next = omitKey(prev, projectId)
      accessSourceRef.current = next
      return next
    })
    setCollaboratorCountByProjectId((prev) => omitKey(prev, projectId))
    setOwnerUsernameByProjectId((prev) => omitKey(prev, projectId))
    setConflictByProjectId((prev) => {
      const next = omitKey(prev, projectId)
      conflictRef.current = next
      return next
    })
  }, [removeOwnerInMemory])

  const deleteProjectEverywhere = useCallback(
    async (projectId: string): Promise<{ readonly ok: boolean; readonly error?: string }> => {
      const target = projectsRef.current[projectId]
      if (!target) {
        return { ok: false, error: 'プロジェクトが見つかりません。' }
      }
      if (isReadOnly) {
        return { ok: false, error: '読み取り専用モードのため削除できません。' }
      }

      const currentUser = userRef.current
      if (currentUser && roleRef.current[projectId] === 'editor') {
        if (accessSourceRef.current[projectId] === 'band') {
          return {
            ok: false,
            error:
              'バンド共有中の曲は個別に退出・削除できません。バンド管理画面からバンドを退出してください。',
          }
        }
        if (!isBrowserOnline()) {
          return { ok: false, error: 'オフライン中はコラボプロジェクトから退出できません。' }
        }
        try {
          await removeProjectCollaborator(projectId, currentUser.id)
        } catch (error) {
          return {
            ok: false,
            error: error instanceof Error ? error.message : 'プロジェクトからの退出に失敗しました。',
          }
        }
        deleteLocalProject(projectId)
        cleanupProjectSyncState(projectId)
        return { ok: true }
      }

      const deleted = deleteLocalProject(projectId)
      if (!deleted) {
        return { ok: false, error: 'プロジェクトを削除できませんでした。' }
      }
      cleanupProjectSyncState(projectId)

      if (currentUser && !target.isSeedDemo) {
        if (!isBrowserOnline()) {
          addPendingDelete(currentUser.id, projectId)
          return { ok: true }
        }
        try {
          await deleteCloudProject(projectId)
          removePendingDelete(currentUser.id, projectId)
        } catch {
          addPendingDelete(currentUser.id, projectId)
        }
      }
      return { ok: true }
    },
    [cleanupProjectSyncState, deleteLocalProject, isReadOnly],
  )

  const offloadProjectToLocal = useCallback(
    async (
      projectId: string,
    ): Promise<{
      readonly ok: boolean
      readonly error?: string
      readonly downloadedAssets?: number
    }> => {
      const target = projectsRef.current[projectId]
      if (!target) {
        return { ok: false, error: 'プロジェクトが見つかりません。' }
      }
      if (isReadOnly) {
        return { ok: false, error: '読み取り専用モードのため退避できません。' }
      }
      if (target.isSeedDemo) {
        return { ok: false, error: '初期デモはクラウド容量を消費しないため退避不要です。' }
      }

      const currentUser = userRef.current
      if (currentUser && roleRef.current[projectId] === 'editor') {
        return {
          ok: false,
          error: 'この曲のオーナーのみローカル退避を実行できます。',
        }
      }
      if (currentUser && !isBrowserOnline()) {
        return {
          ok: false,
          error: 'オフライン中はクラウドから音声を保全・解放できません。オンライン復帰後に実行してください。',
        }
      }

      const assetStore = getAssetStore()
      const referenced = collectReferencedAssetIds({ [target.id]: target })
      const recAssetIds = [...referenced].filter((id) => id.startsWith(REC_ASSET_PREFIX))
      let downloadedAssets = 0

      // Zero data-loss guarantee: verify/download every recording into local IndexedDB before touching cloud
      for (const assetId of recAssetIds) {
        const localRecord = await assetStore.getRecordingRecord?.(assetId)
        if (localRecord) {
          continue
        }
        if (!currentUser) {
          return {
            ok: false,
            error: 'この曲の一部の録音データが端末に見つかりません。ログインして同期後に再試行してください。',
          }
        }
        let downloaded: Awaited<ReturnType<typeof downloadRecordingAsset>>
        try {
          downloaded = await downloadRecordingAsset(assetId)
        } catch (error) {
          return {
            ok: false,
            error:
              error instanceof Error
                ? `クラウド音声の取得に失敗したため安全に中断しました（${error.message}）`
                : 'クラウド音声の取得に失敗したため安全に中断しました。',
          }
        }
        if (!downloaded) {
          return {
            ok: false,
            error: 'クラウド上の録音データ取得に失敗したため、データ保護のため退避を中断しました。',
          }
        }
        if (!assetStore.putRecording) {
          return {
            ok: false,
            error: 'このブラウザではローカル IndexedDB へ録音を保存できないため退避を中断しました。',
          }
        }
        assetStore.markPendingAsset?.(assetId)
        try {
          await assetStore.putRecording(downloaded)
          downloadedAssets += 1
        } catch (error) {
          return {
            ok: false,
            error:
              error instanceof Error
                ? `端末への録音保存に失敗したため退避を中断しました（${error.message}）`
                : '端末への録音保存に失敗したため退避を中断しました。',
          }
        } finally {
          assetStore.unmarkPendingAsset?.(assetId)
        }
      }

      setProjectSyncMode(projectId, 'local')
      const flushed = await flushNow()
      if (!flushed.ok) {
        return {
          ok: false,
          error: 'ローカル設定の保存に失敗したため、クラウド解放を中断しました。',
        }
      }

      if (currentUser) {
        try {
          await deleteCloudProject(projectId, { gc: true })
          removePendingDelete(currentUser.id, projectId)
          cleanupProjectSyncState(projectId)
          // Clear cached upload markers so re-enabling cloud sync later re-uploads GC'd audio safely
          for (const assetId of recAssetIds) {
            uploadedAssetIdsRef.current.delete(assetId)
          }
        } catch (error) {
          if (error instanceof CloudApiError && error.status === 401) {
            setUser(null)
            setSyncStatus('local')
          }
          return {
            ok: false,
            error:
              error instanceof Error
                ? `端末への退避は完了しましたが、クラウド側の解放に失敗しました（${error.message}）`
                : '端末への退避は完了しましたが、クラウド側の解放に失敗しました。',
          }
        }
      }

      return { ok: true, downloadedAssets }
    },
    [cleanupProjectSyncState, flushNow, isReadOnly, setProjectSyncMode],
  )

  const enableProjectCloudSync = useCallback(
    async (projectId: string): Promise<{ readonly ok: boolean; readonly error?: string }> => {
      const target = projectsRef.current[projectId]
      if (!target) {
        return { ok: false, error: 'プロジェクトが見つかりません。' }
      }
      if (isReadOnly) {
        return { ok: false, error: '読み取り専用モードのため変更できません。' }
      }

      const now = Date.now()
      setProjectSyncMode(projectId, 'cloud')
      const flushed = await flushNow()
      if (!flushed.ok) {
        return { ok: false, error: '設定の保存に失敗しました。' }
      }

      const currentUser = userRef.current
      if (!currentUser || !isBrowserOnline() || target.isSeedDemo) {
        return { ok: true }
      }

      const projectToPush: Project = {
        ...target,
        syncMode: 'cloud',
        updatedAt: Math.max(now, target.updatedAt + 1),
      }

      setSyncStatus('syncing')
      setSyncError(null)
      try {
        const res = await pushProjectWithLock(projectToPush)
        if (res.status === 'forbidden') {
          setSyncStatus('synced')
          return {
            ok: false,
            error: 'このプロジェクトをクラウドへ同期する権限がありません。',
          }
        }
        if (res.status === 'conflict') {
          setSyncStatus('error')
          setSyncError('他のメンバーと編集が競合しました。コラボパネルから解決してください。')
          return {
            ok: false,
            error: '他のメンバーの更新と競合しました。コラボパネルから解決してください。',
          }
        }
        setSyncStatus('synced')
        return { ok: true }
      } catch (error) {
        if (error instanceof CloudApiError && error.status === 401) {
          setUser(null)
          setSyncStatus('local')
          setSyncError(null)
          return { ok: false, error: 'セッションの有効期限が切れました。再ログインしてください。' }
        }
        const message =
          error instanceof Error ? error.message : 'クラウドへのアップロードに失敗しました。'
        setSyncStatus('error')
        setSyncError(message)
        return { ok: false, error: message }
      }
    },
    [flushNow, isReadOnly, pushProjectWithLock, setProjectSyncMode],
  )

  const openAuthModal = useCallback(() => setAuthModalOpen(true), [])
  const closeAuthModal = useCallback(() => setAuthModalOpen(false), [])
  const setPublicViewingActive = useCallback((active: boolean) => {
    setPublicViewingActiveState(active)
  }, [])

  const value = useMemo<AuthSyncContextValue>(
    () => ({
      user,
      authChecked,
      syncStatus,
      syncError,
      sharingByProjectId,
      remoteVersionByProjectId,
      roleByProjectId,
      accessSourceByProjectId,
      collaboratorCountByProjectId,
      ownerUsernameByProjectId,
      conflictByProjectId,
      bands,
      bandsLoading,
      refreshBands,
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      login,
      register,
      logout,
      syncNow,
      updateProjectSharing,
      resolveProjectConflict,
      deleteProjectEverywhere,
      offloadProjectToLocal,
      enableProjectCloudSync,
      updateProjectCollabMeta,
      setPublicViewingActive,
    }),
    [
      user,
      authChecked,
      syncStatus,
      syncError,
      sharingByProjectId,
      remoteVersionByProjectId,
      roleByProjectId,
      accessSourceByProjectId,
      collaboratorCountByProjectId,
      ownerUsernameByProjectId,
      conflictByProjectId,
      bands,
      bandsLoading,
      refreshBands,
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      login,
      register,
      logout,
      syncNow,
      updateProjectSharing,
      resolveProjectConflict,
      deleteProjectEverywhere,
      offloadProjectToLocal,
      enableProjectCloudSync,
      updateProjectCollabMeta,
      setPublicViewingActive,
    ],
  )

  return <AuthSyncContext.Provider value={value}>{children}</AuthSyncContext.Provider>
}
