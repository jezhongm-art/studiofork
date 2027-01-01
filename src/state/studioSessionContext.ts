import { createContext, useContext } from 'react'
import type { ClipTrimEdge } from '../domain/clipEdit.ts'
import type { NativeBufferSize, NativeMonitorMode } from '../storage/audioCalibrationStore.ts'
import type {
  ActiveModal,
  AssetPeaksResult,
  AudioLatencyBreakdown,
  AudioTransportPort,
  AutomationLaneKind,
  AutoPitchTrackStatus,
  Clip,
  DockTab,
  DrawerTab,
  FxCategory,
  InputChannelMode,
  MeterLevel,
  MobileOverlay,
  NamTrackStatus,
  Project,
  StudioUiState,
  Tick,
  Track,
  TrackKind,
  WebMidiStatus,
} from '../types/studio.ts'

export interface LiveMidiTarget {
  readonly track: Track | null
  readonly isMutedFallback: boolean
}

export interface CopiedClipState {
  readonly clip: Clip
  readonly sourceTrackKind: TrackKind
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
  readonly rewindScrollSeq: number
  readonly toggleRecord: () => void
  readonly toggleMetronome: () => void
  readonly toggleCountIn: () => void
  readonly cancelCountIn: () => void
  readonly subscribeMicLevel: (listener: (level: number) => void) => () => void
  readonly manualLatencyOffsetMs: number
  readonly setManualLatencyOffsetMs: (offsetMs: number) => void
  readonly inputChannelMode: InputChannelMode
  readonly setInputChannelMode: (mode: InputChannelMode) => void
  readonly inputDeviceId: string
  readonly setInputDeviceId: (deviceId: string) => void
  readonly inputGainDb: number
  readonly setInputGainDb: (gainDb: number) => void
  readonly preferredBufferSize: NativeBufferSize
  readonly setPreferredBufferSize: (size: NativeBufferSize) => void
  readonly nativeMonitorMode: NativeMonitorMode
  readonly setNativeMonitorMode: (mode: NativeMonitorMode) => void
  readonly outputDeviceId: string
  readonly outputDeviceWarning: string | null
  readonly setOutputDeviceId: (deviceId: string) => Promise<boolean>
  readonly supportsOutputDeviceSelection: boolean
  readonly metronomeVolume: number
  readonly setMetronomeVolume: (volume: number) => void
  readonly lowLatencyMonitorMode: boolean
  readonly setLowLatencyMonitorMode: (enabled: boolean) => void
  readonly importAudioFiles: (
    files: readonly File[],
    options?: {
      readonly targetTrackId?: string | null
      readonly startTick?: Tick
      readonly preferredTrackName?: string
    },
  ) => Promise<{ readonly importedCount: number; readonly failedCount: number }>
  readonly getEstimatedRoundTripLatencyMs: () => number
  readonly getAudioLatencyBreakdown: () => AudioLatencyBreakdown
  readonly playCalibrationClick: (isAccent: boolean) => void
  readonly playOutputTestTone: () => void
  readonly toggleTrackMonitor: (trackId: string) => void
  readonly getLiveSharedMonitorStream: () => MediaStream | null
  readonly resumeAudio: () => Promise<void>
  readonly triggerKeyNoteOn: (noteId: string, pitch: number, velocity?: number) => void
  readonly triggerKeyNoteOff: (noteId: string) => void
  readonly triggerPad: (padIndex: number, velocity?: number) => void
  readonly getAssetPeaks: (assetId: string | null) => AssetPeaksResult
  readonly getAssetAudioBuffer: (assetId: string | null) => AudioBuffer | null
  readonly getCompressorReduction: (trackId: string) => number
  readonly getMasterMeterLevel: () => MeterLevel
  readonly getTrackMeterLevel: (trackId: string) => MeterLevel
  readonly autoPitchStatusByTrack: Readonly<Record<string, AutoPitchTrackStatus>>
  readonly namStatusByTrack: Readonly<Record<string, NamTrackStatus>>
  readonly openTrackFx: (trackId: string, category?: FxCategory) => void
  readonly setActiveFxCategory: (category: FxCategory) => void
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
  readonly pendingDeleteTrackId: string | null
  readonly requestDeleteTrack: (trackId: string) => void
  readonly confirmDeleteTrack: () => void
  readonly copiedClip: CopiedClipState | null
  readonly copySelectedClip: () => boolean
  readonly pasteCopiedClip: () => boolean
  readonly splitSelectedClipAtPlayhead: () => boolean
  readonly nudgeSelectedClip: (deltaTicks: number) => boolean
  readonly trimClip: (
    projectId: string,
    trackId: string,
    clipId: string,
    edge: ClipTrimEdge,
    nextEdgeTick: Tick,
  ) => void
  readonly nudgeSelectedAudioClipTimingMs: (deltaMs: number) => number
  readonly moveSelectedClipToPlayhead: () => boolean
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
