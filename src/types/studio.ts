export const PPQ = 480 as const
export const MIN_CLIP_TICKS = 120 as const // 16th note at 480 PPQ
export const DEFAULT_SNAP_TICKS = 480 as const // 1 beat
export const MAX_PROJECT_BARS = 128 as const
export const MAX_PROJECT_TICKS = (MAX_PROJECT_BARS * 4 * PPQ) as number
export const STORAGE_SCHEMA_VERSION = 1 as const

/** 非負整数 tick（480 PPQ、0 始まり） */
export type Tick = number

export type TrackKind = 'audio' | 'midi' | 'drum'
export type ClipKind = 'audio' | 'midi' | 'pattern'

export interface TimeSignature {
  readonly numerator: 4
  readonly denominator: 4
}

export interface LoopRange {
  readonly enabled: boolean
  readonly startTick: Tick
  readonly endTick: Tick
}

export interface StepRow {
  readonly id: string
  readonly label: string // 'Kick' | 'Snare' | 'Hi-Hat' | 'Clap'
  readonly steps: readonly boolean[] // M0: 16 steps (1 bar)
}

export interface StepPattern {
  readonly stepsPerBar: 16
  readonly rows: readonly StepRow[]
}

export interface MidiNote {
  readonly id?: string // M2: optional for M1 compat, backfilled once in sanitizeProject()
  readonly startTick: Tick // クリップ先頭からの相対 tick
  readonly durationTicks: Tick
  readonly pitch: number // MIDI ノート番号 (0..127)
  readonly velocity?: number // 0.0..1.0 (既定 0.8)
}

/**
 * タイムライン上のクリップ。audio は外部バイナリ参照キー assetId を持ち（変更時は新 ID 発行）、
 * インライン JSON 完結の pattern / midi は assetId: null 固定とする。
 */
export interface Clip {
  readonly id: string
  readonly kind: ClipKind
  readonly name: string
  readonly startTick: Tick
  readonly durationTicks: Tick
  readonly assetId: string | null
  readonly pattern?: StepPattern // kind === 'pattern' 時のみ使用
  readonly notes?: readonly MidiNote[] // kind === 'midi' 用の最小ノート列 (M1)
  readonly durationSec?: number // マイク録音の実秒数 (playbackRate = 1.0 正本)
  readonly recordedBpm?: number // マイク録音時の BPM (乖離表示用)
  readonly sourceBpm?: number // デモ audio / MOCK_LOOPS の原曲 BPM (playbackRate 追従用)
}

export type AutoPitchScale = 'chromatic' | 'major' | 'minor' | 'minor_pentatonic'

export interface TrackEqParams {
  readonly enabled: boolean
  readonly lowDb: number // -24 .. +24 (120Hz Low Shelf)
  readonly midDb: number // -24 .. +24 (1kHz Peaking, Q=1.0)
  readonly highDb: number // -24 .. +24 (6kHz High Shelf)
}

export interface TrackCompressorParams {
  readonly enabled: boolean
  readonly thresholdDb: number // -60 .. 0
  readonly ratio: number // 1 .. 20
}

export interface TrackAmpParams {
  readonly enabled: boolean
  readonly drive: number // 0 .. 100
  readonly tone: number // 0 .. 100
}

export interface TrackAutoPitchParams {
  readonly key: number // 0..11 (C..B, default 0)
  readonly scale: AutoPitchScale // default 'chromatic'
  readonly amount: number // 0..100 (default 50)
}

export type AutoPitchTrackStatus =
  | 'idle'
  | 'processing'
  | 'ready'
  | 'unsupported-length'
  | 'error'

/** FX / AutoPitch 設定（M2 Phase 1 で詳細 DSP パラメータを optional 拡張） */
export interface TrackFxSummary {
  readonly fxEnabled: boolean
  readonly autoPitchEnabled: boolean
  readonly eq?: TrackEqParams
  readonly compressor?: TrackCompressorParams
  readonly amp?: TrackAmpParams
  readonly autoPitch?: TrackAutoPitchParams
}

export type AutomationLaneKind = 'volume' | 'pan'

export interface AutomationPoint {
  readonly id: string
  readonly tick: Tick // 0 .. MAX_PROJECT_TICKS (integer)
  readonly value: number // volume: 0..1, pan: -1..1 (2 decimal places)
}

export interface AutomationLane {
  readonly enabled: boolean
  readonly points: readonly AutomationPoint[] // max 128
}

export interface TrackAutomation {
  readonly volume?: AutomationLane
  readonly pan?: AutomationLane
}

export type WebMidiConnectionState =
  | 'unsupported'
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'denied'
  | 'error'

export interface WebMidiStatus {
  readonly state: WebMidiConnectionState
  readonly inputNames: readonly string[]
  readonly message?: string
}

export interface Track {
  readonly id: string
  readonly name: string
  readonly kind: TrackKind
  readonly color: string
  readonly volume: number // 0.0 .. 1.0
  readonly pan: number // -1.0 .. 1.0
  readonly muted: boolean
  readonly solo: boolean
  readonly armed: boolean
  readonly fx: TrackFxSummary
  readonly automation?: TrackAutomation
  readonly clips: readonly Clip[]
}

export interface Project {
  readonly id: string
  readonly title: string
  readonly bpm: number // 40 .. 240
  readonly timeSignature: TimeSignature
  readonly loop: LoopRange
  readonly tracks: readonly Track[]
  readonly isSeedDemo: boolean
  readonly forkedFromId: string | null
  readonly forkedFromTitle: string | null
  readonly forkedAt: number | null
  readonly createdAt: number
  readonly updatedAt: number
}

export interface StorageEnvelopeV1 {
  readonly schemaVersion: typeof STORAGE_SCHEMA_VERSION
  readonly updatedAt: number
  readonly projects: Record<string, Project>
}

export type TransportPhase =
  | 'idle'
  | 'preparingMic'
  | 'countIn'
  | 'playing'
  | 'recording'
  | 'committing'

export type AudioEngineStatus =
  | 'idle'
  | 'running'
  | 'suspended'
  | 'interrupted'
  | 'fallback'
  | 'error'

/** useSyncExternalStore 用のキャッシュ済み離散スナップショット（currentTick を含めない） */
export interface TransportSnapshot {
  readonly isPlaying: boolean
  readonly isRecording: boolean
  readonly bpm: number
  readonly loop: LoopRange
  readonly phase?: TransportPhase
  readonly audioStatus?: AudioEngineStatus
  readonly metronomeEnabled?: boolean
  readonly countInEnabled?: boolean
  readonly countInBeat?: number | null
}

export interface StudioTransportSnapshot extends TransportSnapshot {
  readonly phase: TransportPhase
  readonly audioStatus: AudioEngineStatus
  readonly isInputLocked: boolean
  readonly metronomeEnabled: boolean
  readonly countInEnabled: boolean
  readonly countInBeat: number | null
}

export interface TransportPort {
  getSnapshot(): TransportSnapshot
  getCurrentTick(): Tick
  subscribe(listener: () => void): () => void
  subscribeFrame(listener: (tick: Tick) => void): () => void
  play(): void
  pause(): void
  stop(): void
  seek(tick: Tick): void
  setBpm(bpm: number): void
  setLoop(loop: LoopRange): void
  setRecording(active: boolean): void
  setMetronomeEnabled?(enabled: boolean): void
  setCountInEnabled?(enabled: boolean): void
  resumeAudio?(): Promise<AudioEngineStatus>
  setPhase?(phase: TransportPhase, countInBeat?: number | null): void
  dispose(): void
}

export interface AudioTransportPort extends TransportPort {
  getSnapshot(): StudioTransportSnapshot
  setMetronomeEnabled(enabled: boolean): void
  setCountInEnabled(enabled: boolean): void
  resumeAudio(): Promise<AudioEngineStatus>
  setPhase(phase: TransportPhase, countInBeat?: number | null): void
}

export interface RecordingAssetRecord {
  readonly assetId: string
  readonly wavBlob: Blob
  readonly peaks: readonly number[] // 正規化 0..1 ピーク配列 (既定 512..1024 点)
  readonly durationSec: number
  readonly sampleRate: number
  readonly byteLength: number
  readonly createdAt: number
}

export interface RecordingAssetMeta {
  readonly assetId: string
  readonly durationSec: number
  readonly sampleRate: number
  readonly byteLength: number
  readonly createdAt: number
}

export type AssetPeaksStatus = 'loading' | 'ready' | 'missing'

export interface AssetPeaksResult {
  readonly status: AssetPeaksStatus
  readonly peaks: readonly number[] | null
}

export interface AudioEnginePort {
  syncProject(project: Project): void
  getAudioContext(): AudioContext | null
  resumeAudio(): Promise<AudioEngineStatus>
  triggerKeyNoteOn(
    noteId: string,
    pitch: number,
    velocity?: number,
    targetTrackId?: string | null,
  ): void
  triggerKeyNoteOff(noteId: string): void
  triggerPad(padIndex: number, velocity?: number): void
  playCountInClick(isAccent: boolean): void
  subscribeAutoPitchStatus(
    listener: (statuses: ReadonlyMap<string, AutoPitchTrackStatus>) => void,
  ): () => void
  dispose(): void
}

export interface StopRecordingOptions {
  readonly rawStartTick: Tick
  readonly bpm: number
  readonly assetId?: string
}

export interface MicRecordingResult {
  readonly wavBlob: Blob
  readonly peaks: readonly number[]
  readonly durationSec: number
  readonly durationTicks: Tick
  readonly startTick: Tick
  readonly sampleRate: number
  readonly byteLength: number
  readonly trimmedSamples: number
  readonly limitReached: boolean
}

export interface MicRecorderPort {
  prepare(): Promise<void>
  start(): void
  stop(options?: StopRecordingOptions): Promise<MicRecordingResult | null>
  abort(): void
  subscribeLevel(listener: (level: number) => void): () => void
}

export type RemoteAssetFetcher = (assetId: string) => Promise<RecordingAssetRecord | null>

export interface AssetStorePort {
  getPeaks(assetId: string): Promise<AssetPeaksResult>
  getAudioBuffer(assetId: string, ctx: BaseAudioContext): Promise<AudioBuffer | null>
  releaseInactiveBuffers(activeAssetIds: ReadonlySet<string>): void
  markPendingAsset?(assetId: string): void
  unmarkPendingAsset?(assetId: string): void
  putRecording?(record: RecordingAssetRecord): Promise<void>
  getRecordingRecord?(assetId: string): Promise<RecordingAssetRecord | null>
  setRemoteAssetFetcher?(fetcher: RemoteAssetFetcher | null): void
  deleteRecording?(assetId: string): Promise<void>
  listRecordingMeta?(): Promise<readonly RecordingAssetMeta[]>
  runStartupGc?(referencedIds: ReadonlySet<string>, now?: number): Promise<number>
}

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export interface ProjectStoreLoadResult {
  readonly projects: Record<string, Project>
  readonly status: 'ok' | 'seeded' | 'recovered-corrupt' | 'future-schema-readonly'
  readonly message?: string
}

export interface ProjectStorePort {
  load(): Promise<ProjectStoreLoadResult>
  peek?(): Promise<ProjectStoreLoadResult>
  save(
    projects: Record<string, Project>,
  ): Promise<{ readonly ok: boolean; readonly errorCode?: 'quota' | 'security' | 'readonly' | 'unknown' }>
}

export type DockTab = 'instrument' | 'sequencer' | 'fx' | 'ai' | 'mixer'
export type DrawerTab = 'loops' | 'collab'
export type MobileOverlay = 'none' | 'dock' | 'drawer' | 'trackDetail'
export type ActiveModal = 'none' | 'newTrack' | 'exportShare' | 'deleteClip'

export interface StudioUiState {
  readonly selectedTrackId: string | null
  readonly selectedClipId: string | null
  readonly selectedNoteId: string | null
  readonly selectedAutomationPointId: string | null
  readonly automationTrackId: string | null
  readonly activeAutomationLane: AutomationLaneKind
  readonly pxPerBeat: number
  readonly dockOpen: boolean
  readonly activeDockTab: DockTab
  readonly drawerOpen: boolean
  readonly activeDrawerTab: DrawerTab
  readonly mobileOverlay: MobileOverlay
  readonly activeModal: ActiveModal
  readonly notice: string | null
}
