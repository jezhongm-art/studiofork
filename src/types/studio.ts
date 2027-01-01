export const PPQ = 480 as const
export const MIN_CLIP_TICKS = 120 as const // 16th note at 480 PPQ
export const DEFAULT_SNAP_TICKS = 480 as const // 1 beat
export const MAX_PROJECT_BARS = 512 as const
export const MAX_PROJECT_TICKS = (MAX_PROJECT_BARS * 4 * PPQ) as number
export const STORAGE_SCHEMA_VERSION = 1 as const
export const MAX_CLIP_FADE_SEC = 10 as const
export const MIN_ANTICLICK_FADE_SEC = 0.004 as const

/** 非負整数 tick（480 PPQ、0 始まり） */
export type Tick = number

export type TrackKind = 'audio' | 'midi' | 'drum'
export type ClipKind = 'audio' | 'midi' | 'pattern'

export interface TimeSignature {
  readonly numerator: number
  readonly denominator: number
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
  readonly stepsPerBar: number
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
  readonly trimStartTicks?: Tick // MIDI クリップ左端非破壊トリム量 (非負整数 tick、既定 0)
  readonly durationSec?: number // マイク録音の実秒数 (playbackRate = 1.0 正本)
  readonly sourceOffsetSec?: number // Audio クリップの元音声内開始オフセット秒 (非破壊分割用、既定 0)
  readonly sourceTotalDurationSec?: number // 元音声の総秒数 (波形切り出し比率算出用)
  readonly recordedBpm?: number // マイク録音時の BPM (乖離表示用)
  readonly sourceBpm?: number // デモ audio / MOCK_LOOPS の原曲 BPM (playbackRate 追従用)
  readonly fadeInSec?: number // クリップ先頭フェードイン秒 (0..10、既定 0)
  readonly fadeOutSec?: number // クリップ末尾フェードアウト秒 (0..10、既定 0)
}

export type AutoPitchScale = 'chromatic' | 'major' | 'minor' | 'minor_pentatonic'
export type AmpDistortionMode = 'tube' | 'overdrive' | 'fuzz' | 'rectify'
export type AmpModel =
  | 'clean_jc'
  | 'american_twin'
  | 'vintage_tweed'
  | 'british_vox'
  | 'british_plexi'
  | 'modern_metal'
  | 'mesa_boogie'
  | 'vintage_fuzz'
  | 'bass_svt'
  | 'nam_custom'
export type CabinetModel =
  | 'off'
  | '1x12_combo'
  | '2x12_open'
  | '4x12_v30'
  | '4x10_bass'
  | 'custom_ir'
export type FxSyncDivision = 'free' | '1/4' | '1/8' | '1/8d' | '1/16'
export type TremoloWaveform = 'sine' | 'triangle' | 'square'
export type PhaserStages = 4 | 6 | 8
export type ReverbMode = 'room' | 'hall' | 'plate' | 'spring' | 'cathedral'

export interface TrackEqParams {
  readonly enabled: boolean
  readonly lowDb: number // free dB (unrestricted finite)
  readonly midDb: number // free dB (unrestricted finite)
  readonly highDb: number // free dB (unrestricted finite)
  readonly lowHz?: number // default 120 Hz (20..20000)
  readonly midHz?: number // default 1000 Hz (20..20000)
  readonly midQ?: number // default 1.0 (> 0)
  readonly highHz?: number // default 6000 Hz (20..20000)
  readonly hpfEnabled?: boolean // default false
  readonly hpfHz?: number // default 80 Hz
  readonly lpfEnabled?: boolean // default false
  readonly lpfHz?: number // default 18000 Hz
}

export interface TrackCompressorParams {
  readonly enabled: boolean
  readonly thresholdDb: number // -100 .. 0
  readonly ratio: number // >= 1 (clamped to Web Audio node max at audio boundary)
  readonly kneeDb?: number // 0 .. 40 (default 6)
  readonly attackMs?: number // 0 .. 1000 ms (default 5)
  readonly releaseMs?: number // 0 .. 1000 ms (default 150)
  readonly autoMakeup?: boolean // default true
  readonly makeupDb?: number // free dB (default 0, used when autoMakeup is false)
}

export interface TrackAmpParams {
  readonly enabled: boolean
  readonly drive: number // >= 0 (unrestricted upper bound; 100%+ high-gain/fuzz)
  readonly tone: number // legacy 0..100 (fallback when toneHz is omitted)
  readonly mode?: AmpDistortionMode // default 'tube'
  readonly toneHz?: number // free Hz (20..20000)
  readonly cabSimEnabled?: boolean // default true
  readonly mix?: number // Dry/Wet 0..100 (default 100)
  readonly outputGainDb?: number // free dB (default 0)
  readonly ampModel?: AmpModel
  readonly cabinetModel?: CabinetModel
  readonly bassDb?: number
  readonly midDb?: number
  readonly trebleDb?: number
  readonly namModelId?: string | null
  readonly namModelName?: string | null
  readonly customIrId?: string | null
  readonly customIrName?: string | null
}

export interface TrackNoiseGateParams {
  readonly enabled: boolean
  readonly thresholdDb: number
  readonly attackMs: number
  readonly holdMs: number
  readonly releaseMs: number
  readonly rangeDb: number
}

export interface TrackAutoWahParams {
  readonly enabled: boolean
  readonly sensitivity: number
  readonly baseHz: number
  readonly maxHz: number
  readonly q: number
  readonly attackMs: number
  readonly releaseMs: number
  readonly mix: number
}

export interface TrackChorusParams {
  readonly enabled: boolean
  readonly rateHz: number
  readonly depthMs: number
  readonly delayMs: number
  readonly mix: number
}

export interface TrackFlangerParams {
  readonly enabled: boolean
  readonly rateHz: number
  readonly depthMs: number
  readonly delayMs: number
  readonly feedback: number
  readonly mix: number
}

export interface TrackPhaserParams {
  readonly enabled: boolean
  readonly stages: PhaserStages
  readonly rateHz: number
  readonly depth: number
  readonly baseHz: number
  readonly feedback: number
  readonly mix: number
}

export interface TrackTremoloParams {
  readonly enabled: boolean
  readonly rateHz: number
  readonly syncDivision?: FxSyncDivision
  readonly depth: number
  readonly waveform: TremoloWaveform
  readonly stereoPhaseDeg: number
}

export interface TrackDelayParams {
  readonly enabled: boolean
  readonly timeMs: number
  readonly syncDivision?: FxSyncDivision
  readonly feedback: number
  readonly toneHz: number
  readonly pingPong: boolean
  readonly mix: number
}

export interface TrackReverbParams {
  readonly enabled: boolean
  readonly mode: ReverbMode
  readonly preDelayMs: number
  readonly decaySec: number
  readonly dampingHz: number
  readonly mix: number
}

export interface TrackAutoPitchParams {
  readonly key: number // 0..11 (C..B, default 0)
  readonly scale: AutoPitchScale // default 'chromatic'
  readonly amount: number // 0..100 (default 50)
  readonly pitchShiftSemitones?: number // free semitone shift (default 0)
  readonly mix?: number // Dry/Wet 0..100 (default 100)
  readonly bypassDurationLimit?: boolean // default false (unlocks 90s limit when true)
}

export type AutoPitchTrackStatus =
  | 'idle'
  | 'processing'
  | 'ready'
  | 'unsupported-length'
  | 'error'

export type NamTrackStatus = 'idle' | 'loading' | 'active' | 'fallback' | 'error'

/** FX / AutoPitch 設定（M2 Phase 1 + M6 拡張 DSP パラメータを optional 維持） */
export interface TrackFxSummary {
  readonly fxEnabled: boolean
  readonly autoPitchEnabled: boolean
  readonly eq?: TrackEqParams
  readonly compressor?: TrackCompressorParams
  readonly amp?: TrackAmpParams
  readonly autoPitch?: TrackAutoPitchParams
  readonly noiseGate?: TrackNoiseGateParams
  readonly autoWah?: TrackAutoWahParams
  readonly chorus?: TrackChorusParams
  readonly flanger?: TrackFlangerParams
  readonly phaser?: TrackPhaserParams
  readonly tremolo?: TrackTremoloParams
  readonly delay?: TrackDelayParams
  readonly reverb?: TrackReverbParams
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
  readonly monitorEnabled?: boolean
  readonly fx: TrackFxSummary
  readonly automation?: TrackAutomation
  readonly clips: readonly Clip[]
}

export type MasteringPreset = 'streaming' | 'club' | 'warm_tape' | 'clarity'

export interface MasteringAnalysis {
  readonly inputLufs: number
  readonly outputLufs: number
  readonly inputPeakDb: number
  readonly lowRatio: number
  readonly midRatio: number
  readonly highRatio: number
  readonly analyzedAt: number
}

export interface ProjectMasteringSettings {
  readonly enabled: boolean
  readonly preset: MasteringPreset
  readonly eqLowDb: number
  readonly eqMidDb: number
  readonly eqHighDb: number
  readonly compThresholdDb: number
  readonly compRatio: number
  readonly saturationDrive: number // 0..100
  readonly makeupGainDb: number
  readonly ceilingDb: number
  readonly analysis?: MasteringAnalysis
}

export type ProjectSyncMode = 'cloud' | 'local'

export interface Project {
  readonly id: string
  readonly title: string
  readonly bandId?: string
  readonly folderName?: string
  readonly gitRepoId?: string
  readonly gitBranchName?: string
  readonly syncMode?: ProjectSyncMode
  readonly bpm: number // 40 .. 240
  readonly timeSignature: TimeSignature
  readonly loop: LoopRange
  readonly tracks: readonly Track[]
  readonly mastering?: ProjectMasteringSettings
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

export type InputChannelMode = 'auto-mono' | 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch3-4'

export interface MeterLevel {
  readonly peak: number // linear peak amplitude (0..1+)
  readonly clipped: boolean // true when peak hits >= 0 dBFS (~0.995)
}

export interface AudioLatencyBreakdown {
  readonly baseLatencyMs: number
  readonly outputLatencyMs: number
  readonly inputLatencyMs: number | null
  readonly inputSampleRate: number | null
  readonly outputSampleRate: number | null
  readonly lowLatencyActive: boolean
}

export interface AudioEnginePort {
  syncProject(project: Project): void
  getAudioContext(): AudioContext | null
  getEstimatedRoundTripLatencyMs(): number
  getAudioLatencyBreakdown(): AudioLatencyBreakdown
  setMonitorInput(
    trackIds: readonly string[],
    stream: MediaStream | null,
    channelMode?: InputChannelMode,
    inputGainDb?: number,
  ): boolean
  setMonitorInputNode?(
    trackIds: readonly string[],
    sourceNode: AudioNode | null,
    inputGainDb?: number,
  ): boolean
  ensureNativeOutputBridge?(preferredBufferSize?: number): Promise<boolean>
  isNativeOutputBridgeActive?(): boolean
  recoverMonitorAudio(): Promise<AudioEngineStatus>
  setMonitorChannelMode(mode: InputChannelMode): void
  setMonitorInputGainDb(gainDb: number): void
  setLowLatencyMonitorMode(enabled: boolean): void
  setMetronomeVolume(volume: number): void
  setOutputDeviceId(deviceId: string): Promise<boolean>
  supportsOutputDeviceSelection(): boolean
  getLastOutputWarning?(): string | null
  playOutputTestTone?(): void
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
  subscribeNamStatus(
    listener: (statuses: ReadonlyMap<string, NamTrackStatus>) => void,
  ): () => void
  getCompressorReduction(trackId: string): number
  getMasterMeterLevel(): MeterLevel
  getTrackMeterLevel(trackId: string): MeterLevel
  dispose(): void
}

export interface StopRecordingOptions {
  readonly rawStartTick: Tick
  readonly bpm: number
  readonly assetId?: string
  readonly manualOffsetMs?: number
  readonly autoTrimSilence?: boolean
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
  readonly trimmedLeadingSec?: number
  readonly limitReached: boolean
}

export interface PrepareMicOptions {
  readonly sharedStream?: MediaStream | null
  readonly inputChannelMode?: InputChannelMode
  readonly inputDeviceId?: string
  readonly inputGainDb?: number
  readonly preferredBufferSize?: number
}

export interface MicRecorderPort {
  prepare(options?: PrepareMicOptions): Promise<void>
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
export type FxCategory = 'dynamics' | 'amp' | 'modulation' | 'space' | 'autopitch'
export type DrawerTab = 'loops' | 'collab' | 'git'
export type MobileOverlay = 'none' | 'dock' | 'drawer' | 'trackDetail'
export type ActiveModal =
  | 'none'
  | 'newTrack'
  | 'exportShare'
  | 'deleteClip'
  | 'deleteTrack'
  | 'latencyCalibration'
  | 'shortcuts'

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
  readonly activeFxCategory: FxCategory
  readonly drawerOpen: boolean
  readonly activeDrawerTab: DrawerTab
  readonly mobileOverlay: MobileOverlay
  readonly activeModal: ActiveModal
  readonly notice: string | null
}
