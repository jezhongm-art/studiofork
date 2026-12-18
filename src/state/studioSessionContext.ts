import { createContext, useContext } from 'react'
import type {
  ActiveModal,
  DockTab,
  DrawerTab,
  MobileOverlay,
  Project,
  StudioUiState,
  Tick,
  TransportPort,
} from '../types/studio.ts'

export interface StudioSessionContextValue {
  readonly project: Project
  readonly transport: TransportPort
  readonly ui: StudioUiState
  readonly togglePlay: () => void
  readonly stop: () => void
  readonly rewind: () => void
  readonly toggleRecord: () => void
  readonly seek: (tick: Tick) => void
  readonly selectTrack: (trackId: string | null) => void
  readonly setPxPerBeat: (pxPerBeat: number) => void
  readonly toggleDock: (tab?: DockTab) => void
  readonly setActiveDockTab: (tab: DockTab) => void
  readonly toggleDrawer: (tab?: DrawerTab) => void
  readonly setActiveDrawerTab: (tab: DrawerTab) => void
  readonly setMobileOverlay: (overlay: MobileOverlay) => void
  readonly openModal: (modal: Exclude<ActiveModal, 'none'>) => void
  readonly closeModal: () => void
  readonly setNotice: (notice: string | null) => void
  readonly collapseDesktopPanelsForMobile: () => void
}

export const StudioSessionContext = createContext<StudioSessionContextValue | null>(null)

export function useStudioSession(): StudioSessionContextValue {
  const ctx = useContext(StudioSessionContext)
  if (!ctx) {
    throw new Error('useStudioSession must be used within StudioSessionProvider')
  }
  return ctx
}
