import { createContext, useContext } from 'react'
import type { CloudUser } from '../cloud/cloudClient.ts'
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
