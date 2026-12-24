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
  downloadRecordingAsset,
  fetchMe,
  listCloudProjects,
  loginAccount,
  logoutAccount,
  putCloudProject,
  registerAccount,
  uploadRecordingAsset,
  type CloudUser,
} from '../cloud/cloudClient.ts'
import { mergeCloudProjects } from '../domain/cloudSync.ts'
import { collectReferencedAssetIds, REC_ASSET_PREFIX } from '../storage/assetGc.ts'
import { getAssetStore } from '../storage/assetStore.ts'
import type { Project } from '../types/studio.ts'
import {
  AuthSyncContext,
  type AuthSyncContextValue,
  type ProjectSharingState,
  type SyncStatus,
} from './authSyncContext.ts'
import { useProjects } from './projectsContext.ts'

const PUSH_DEBOUNCE_MS = 1500

interface AuthSyncProviderProps {
  readonly children: ReactNode
}

function isBrowserOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine
}

export function AuthSyncProvider({ children }: AuthSyncProviderProps) {
  const { projects, hydrated, isReadOnly, mergeCloudProjects: applyMergedProjects } = useProjects()

  const [user, setUser] = useState<CloudUser | null>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local')
  const [syncError, setSyncError] = useState<string | null>(null)
  const [sharingByProjectId, setSharingByProjectId] = useState<
    Record<string, ProjectSharingState>
  >({})
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [publicViewingActive, setPublicViewingActiveState] = useState(false)

  const projectsRef = useRef(projects)
  const userRef = useRef(user)
  const syncInFlightRef = useRef(false)
  const lastSyncedUpdatedAtRef = useRef<Map<string, number>>(new Map())
  const uploadedAssetIdsRef = useRef<Set<string>>(new Set())

  useLayoutEffect(() => {
    projectsRef.current = projects
    userRef.current = user
  }, [projects, user])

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

  const syncNow = useCallback(async (): Promise<void> => {
    if (!userRef.current || syncInFlightRef.current) {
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
      const remoteProjects = await listCloudProjects()
      const nextSharing: Record<string, ProjectSharingState> = {}
      for (const remote of remoteProjects) {
        nextSharing[remote.id] = {
          isPublic: remote.isPublic,
          allowFork: remote.allowFork,
        }
      }
      setSharingByProjectId(nextSharing)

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

      for (const project of toPush) {
        await uploadProjectRecordings(project)
        const pushed = await putCloudProject(project)
        lastSyncedUpdatedAtRef.current.set(project.id, Math.max(project.updatedAt, pushed.updatedAt))
        setSharingByProjectId((prev) => ({
          ...prev,
          [project.id]: { isPublic: pushed.isPublic, allowFork: pushed.allowFork },
        }))
      }

      setSyncStatus('synced')
    } catch (error) {
      if (error instanceof CloudApiError && error.status === 401) {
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
    }
  }, [applyMergedProjects, isReadOnly, uploadProjectRecordings])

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

  // Auto-sync when returning online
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
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [syncNow])

  // Debounced 1.5s auto-push of edited non-seed projects while logged in
  useEffect(() => {
    if (!user || !hydrated || isReadOnly) {
      return
    }
    const dirtyProjects = Object.values(projects).filter((project) => {
      if (project.isSeedDemo) {
        return false
      }
      const lastSynced = lastSyncedUpdatedAtRef.current.get(project.id) ?? -1
      return project.updatedAt > lastSynced
    })
    if (dirtyProjects.length === 0) {
      return
    }

    const timer = window.setTimeout(() => {
      void (async () => {
        if (!userRef.current || syncInFlightRef.current) {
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
          for (const project of dirtyProjects) {
            const latest = projectsRef.current[project.id]
            if (!latest || latest.isSeedDemo) continue
            await uploadProjectRecordings(latest)
            const pushed = await putCloudProject(latest)
            lastSyncedUpdatedAtRef.current.set(
              latest.id,
              Math.max(latest.updatedAt, pushed.updatedAt),
            )
            setSharingByProjectId((prev) => ({
              ...prev,
              [latest.id]: { isPublic: pushed.isPublic, allowFork: pushed.allowFork },
            }))
          }
          setSyncStatus('synced')
        } catch (error) {
          if (error instanceof CloudApiError && error.status === 401) {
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
        }
      })()
    }, PUSH_DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timer)
    }
  }, [projects, user, hydrated, isReadOnly, uploadProjectRecordings])

  const login = useCallback(async (username: string, password: string) => {
    try {
      const authed = await loginAccount(username, password)
      lastSyncedUpdatedAtRef.current.clear()
      uploadedAssetIdsRef.current.clear()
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
    lastSyncedUpdatedAtRef.current.clear()
    uploadedAssetIdsRef.current.clear()
    setUser(null)
    setSharingByProjectId({})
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
        await uploadProjectRecordings(project)
        const pushed = await putCloudProject(project, sharing)
        lastSyncedUpdatedAtRef.current.set(
          project.id,
          Math.max(project.updatedAt, pushed.updatedAt),
        )
        setSharingByProjectId((prev) => ({
          ...prev,
          [project.id]: { isPublic: pushed.isPublic, allowFork: pushed.allowFork },
        }))
        return { ok: true }
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : '公開設定の保存に失敗しました。',
        }
      }
    },
    [uploadProjectRecordings],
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
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      login,
      register,
      logout,
      syncNow,
      updateProjectSharing,
      setPublicViewingActive,
    }),
    [
      user,
      authChecked,
      syncStatus,
      syncError,
      sharingByProjectId,
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      login,
      register,
      logout,
      syncNow,
      updateProjectSharing,
      setPublicViewingActive,
    ],
  )

  return <AuthSyncContext.Provider value={value}>{children}</AuthSyncContext.Provider>
}
