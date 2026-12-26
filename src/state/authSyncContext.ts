import { createContext, useContext } from 'react'
import type { CloudUser } from '../cloud/cloudClient.ts'
import type { BandSummary } from '../domain/band.ts'
import type { ProjectConflictState, ProjectRole } from '../domain/collab.ts'
import type { Project } from '../types/studio.ts'

export type SyncStatus = 'local' | 'synced' | 'syncing' | 'offline' | 'error'

export interface ProjectSharingState {
  readonly isPublic: boolean
  readonly allowFork: boolean
}

export interface AuthSyncContextValue {
  readonly user: CloudUser | null
  readonly authChecked: boolean
  readonly syncStatus: SyncStatus
  readonly syncError: string | null
  readonly sharingByProjectId: Readonly<Record<string, ProjectSharingState>>
  readonly remoteVersionByProjectId: Readonly<Record<string, number>>
  readonly roleByProjectId: Readonly<Record<string, ProjectRole>>
  readonly accessSourceByProjectId: Readonly<Record<string, 'owner' | 'collaborator' | 'band'>>
  readonly collaboratorCountByProjectId: Readonly<Record<string, number>>
  readonly ownerUsernameByProjectId: Readonly<Record<string, string>>
  readonly conflictByProjectId: Readonly<Record<string, ProjectConflictState<Project>>>
  readonly bands: readonly BandSummary[]
  readonly bandsLoading: boolean
  readonly refreshBands: () => Promise<readonly BandSummary[]>
  readonly authModalOpen: boolean
  readonly openAuthModal: () => void
  readonly closeAuthModal: () => void
  readonly login: (username: string, password: string) => Promise<{ readonly ok: boolean; readonly error?: string }>
  readonly register: (username: string, password: string) => Promise<{ readonly ok: boolean; readonly error?: string }>
  readonly logout: () => Promise<void>
  readonly syncNow: () => Promise<void>
  readonly updateProjectSharing: (
    project: Project,
    sharing: ProjectSharingState,
  ) => Promise<{ readonly ok: boolean; readonly error?: string }>
  readonly resolveProjectConflict: (
    projectId: string,
    strategy: 'take-remote' | 'force-local',
  ) => Promise<{ readonly ok: boolean; readonly error?: string }>
  readonly deleteProjectEverywhere: (
    projectId: string,
  ) => Promise<{ readonly ok: boolean; readonly error?: string }>
  readonly offloadProjectToLocal: (
    projectId: string,
  ) => Promise<{
    readonly ok: boolean
    readonly error?: string
    readonly downloadedAssets?: number
  }>
  readonly enableProjectCloudSync: (
    projectId: string,
  ) => Promise<{ readonly ok: boolean; readonly error?: string }>
  readonly updateProjectCollabMeta: (
    projectId: string,
    meta: {
      readonly version?: number
      readonly role?: ProjectRole
      readonly collaboratorCount?: number
    },
  ) => void
  readonly setPublicViewingActive: (active: boolean) => void
}

export const AuthSyncContext = createContext<AuthSyncContextValue | null>(null)

export function useAuthSync(): AuthSyncContextValue {
  const ctx = useContext(AuthSyncContext)
  if (!ctx) {
    throw new Error('useAuthSync must be used within AuthSyncProvider')
  }
  return ctx
}
