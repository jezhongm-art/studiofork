import { createContext, useContext } from 'react'
import type {
  ActiveModal,
  AssetPeaksResult,
  AudioTransportPort,
  AutomationLaneKind,
  AutoPitchTrackStatus,
  DockTab,
  DrawerTab,
  MobileOverlay,
  NamTrackStatus,
  Project,
  StudioUiState,
  Tick,
  Track,
  WebMidiStatus,
} from '../types/studio.ts'

export interface LiveMidiTarget {
  readonly track: Track | null
  readonly isMutedFallback: boolean
}

export interface StudioSessionContextValue {
  readonly project: Project
  readonly transport: AudioTransportPort
  readonly ui: StudioUiState
  readonly recordingKind: 'audio' | 'midi' | null
  readonly midiStatus: WebMidiStatus
  readonly subscribeLastMidiNote: (listener: (label: string | null) => void) => () => void
  readonly liveMidiTarget: LiveMidiTarget
  readonly connectMidi: () => Promise<void>
  readonly disconnectMidi: () => void
  readonly togglePlay: () => void
  readonly stop: () => void
  readonly rewind: () => void
  readonly toggleRecord: () => void
  readonly toggleMetronome: () => void
  readonly toggleCountIn: () => void
  readonly cancelCountIn: () => void
  readonly subscribeMicLevel: (listener: (level: number) => void) => () => void
  readonly resumeAudio: () => Promise<void>
  readonly triggerKeyNoteOn: (noteId: string, pitch: number, velocity?: number) => void
  readonly triggerKeyNoteOff: (noteId: string) => void
  readonly triggerPad: (padIndex: number, velocity?: number) => void
  readonly getAssetPeaks: (assetId: string | null) => AssetPeaksResult
  readonly getCompressorReduction: (trackId: string) => number
  readonly autoPitchStatusByTrack: Readonly<Record<string, AutoPitchTrackStatus>>
  readonly namStatusByTrack: Readonly<Record<string, NamTrackStatus>>
  readonly openTrackFx: (trackId: string) => void
  readonly openTrackAutomation: (trackId: string, lane?: AutomationLaneKind) => void
  readonly toggleAutomationOverlay: (trackId: string) => void
  readonly setActiveAutomationLane: (lane: AutomationLaneKind) => void
  readonly seek: (tick: Tick) => void
  readonly selectTrack: (trackId: string | null) => void
  readonly selectClip: (trackId: string, clipId: string | null) => void
  readonly selectNote: (noteId: string | null) => void
  readonly selectAutomationPoint: (pointId: string | null) => void
  readonly deleteSelectedNote: () => boolean
  readonly deleteSelectedAutomationPoint: () => boolean
  readonly deleteSelectedClip: () => void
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
