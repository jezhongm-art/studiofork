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
}

/** Tier 2 FX / AutoPitch 用の最小トグル状態（詳細 DSP パラメータ群は M2+ へ送る） */
export interface TrackFxSummary {
  readonly fxEnabled: boolean
  readonly autoPitchEnabled: boolean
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

/** useSyncExternalStore 用のキャッシュ済み離散スナップショット（currentTick を含めない） */
export interface TransportSnapshot {
  readonly isPlaying: boolean
  readonly isRecording: boolean
  readonly bpm: number
  readonly loop: LoopRange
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
  dispose(): void
}

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export interface ProjectStoreLoadResult {
  readonly projects: Record<string, Project>
  readonly status: 'ok' | 'seeded' | 'recovered-corrupt' | 'future-schema-readonly'
  readonly message?: string
}

export interface ProjectStorePort {
  load(): Promise<ProjectStoreLoadResult>
  save(
    projects: Record<string, Project>,
  ): Promise<{ readonly ok: boolean; readonly errorCode?: 'quota' | 'security' | 'readonly' | 'unknown' }>
}

export type DockTab = 'instrument' | 'sequencer' | 'fx' | 'ai' | 'mixer'
export type DrawerTab = 'loops' | 'collab'
export type MobileOverlay = 'none' | 'dock' | 'drawer' | 'trackDetail'
export type ActiveModal = 'none' | 'newTrack' | 'exportShare'

export interface StudioUiState {
  readonly selectedTrackId: string | null
  readonly pxPerBeat: number
  readonly dockOpen: boolean
  readonly activeDockTab: DockTab
  readonly drawerOpen: boolean
  readonly activeDrawerTab: DrawerTab
  readonly mobileOverlay: MobileOverlay
  readonly activeModal: ActiveModal
  readonly notice: string | null
}
