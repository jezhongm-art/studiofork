import { createSoftTapeSaturationCurve } from '../domain/aiMastering.ts'
import { isTrackAudible } from '../domain/audible.ts'
import {
  evaluateAutomation,
  isPanAutomationActive,
  isVolumeAutomationActive,
  planAutomationRamps,
  type AutomationRampOp,
} from '../domain/automation.ts'
import { buildAutoPitchCacheKey } from '../domain/autoPitchDsp.ts'
import {
  clampFilterHz,
  COMP_MAX_RATIO,
  COMP_MAX_THRESHOLD_DB,
  COMP_MIN_RATIO,
  COMP_MIN_THRESHOLD_DB,
  computeFxTopologyKey,
  dbToLinearGain,
  isAmpActive,
  resolveTrackAmpParams,
  resolveTrackAutoPitchParams,
} from '../domain/fx.ts'
import { isAutoWahActive, isNoiseGateActive } from '../domain/fxExtended.ts'
import { getFxAsset } from '../storage/fxAssetStore.ts'
import {
  buildTrackFxChain,
  decodeAndCacheCustomIr,
  disposeFxChain,
  ensureFxDynamicsWorklet,
  getCachedCustomIrBuffer,
  isFxDynamicsWorkletReady,
  updateFxChainParams,
  type FxChainHandle,
} from './fxGraphBuilder.ts'
import {
  createMonoInputMixer,
  createZeroLatencySoftClipCurve,
  type MonoInputMixerHandle,
} from './monoInputMixer.ts'
import { configureNativePlaybackOutput, getNativeAudioBackend } from './nativeAudioInput.ts'
import type { NativeOutputBridgeHandle } from './nativeOutputBridge.ts'
import { createNamAudioNode, type NamNodeHandle } from './namRuntime.ts'
import {
  clampBpm,
  clampTick,
  rebaseAudioAnchor,
  ticksToSeconds,
  wrapLoopTick,
} from '../domain/timebase.ts'
import { createMockTransportClock } from '../transport/mockTransportClock.ts'
import {
  MAX_PROJECT_TICKS,
  MIN_ANTICLICK_FADE_SEC,
  PPQ,
  type AssetStorePort,
  type AudioEnginePort,
  type AudioEngineStatus,
  type AudioLatencyBreakdown,
  type AudioTransportPort,
  type InputChannelMode,
  type LoopRange,
  type MeterLevel,
  type NamTrackStatus,
  type Project,
  type ProjectMasteringSettings,
  type StudioTransportSnapshot,
  type Tick,
  type Track,
  type TrackAutomation,
  type TrackFxSummary,
  type TransportPhase,
  type TransportPort,
} from '../types/studio.ts'
import {
  createStereoMeterTap,
  disconnectMeterTap,
  readMonoMeterLevel,
  readStereoMeterLevel,
  ZERO_METER_LEVEL,
  type StereoMeterTap,
} from './meterAnalyser.ts'
import { createAutoPitchClient } from './autoPitchClient.ts'
import {
  collectScheduledEvents,
  splitWindowSegments,
  type AudioScheduledEvent,
} from './scheduler.ts'
import {
  applyClipFadeEnvelope,
  createPolyVoicePool,
  scheduleDrumRow,
  scheduleDrumPad,
  scheduleMetronomeClick,
  scheduleSynthNote,
} from './synthPrimitives.ts'

const SCHEDULER_INTERVAL_MS = 25
const LOOKAHEAD_SEC = 0.12
const TAB_LAG_RESYNC_SEC = 0.25
const STALL_PROBE_MS = 500
const PARAM_TIME_CONSTANT_SEC = 0.015
const CANCEL_FADE_SEC = 0.005
const FX_CROSSFADE_SEC = 0.015
const FX_COMP_DIP_HALF_SEC = 0.005
const FX_DRAIN_MS = 30
const HOTSWAP_LEAD_SEC = 0.005
const HOTSWAP_FADE_SEC = 0.012
const HOTSWAP_MIN_REMAINING_SEC = 0.03

interface MasterChainNodes {
  readonly eqLow: BiquadFilterNode
  readonly eqMid: BiquadFilterNode
  readonly eqHigh: BiquadFilterNode
  readonly comp: DynamicsCompressorNode
  readonly shaper: WaveShaperNode
  readonly makeupGain: GainNode
  readonly wetGain: GainNode
  lastSaturationDrive: number
}

interface DrainingBranch {
  readonly handle: FxChainHandle
  timerId: ReturnType<typeof globalThis.setTimeout> | null
}

interface TrackBus {
  readonly fxInput: GainNode
  readonly fxOutput: GainNode
  readonly autoGain: GainNode
  readonly gain: GainNode
  readonly panner: StereoPannerNode
  readonly analyser: AnalyserNode | null
  activeBranch: FxChainHandle
  readonly drainingBranches: Set<DrainingBranch>
  lastMixKey: string
  lastFxRef: TrackFxSummary | null
  lastBpm: number
  lastLowLatency: boolean
  lastAutomationRef: TrackAutomation | undefined
  lastAutoPitchEnabled: boolean
  lastAutoPitchKey: string
  pendingNamId: string | null
  readyNamNode: NamNodeHandle | null
  failedNamId: string | null
  pendingCustomIrId: string | null
  failedCustomIrId: string | null
}

interface ActiveAudioSource {
  readonly source: AudioBufferSourceNode
  readonly gain: GainNode
  readonly trackId: string
  readonly clipId: string
  readonly assetId: string
  readonly clipStartAudioSec: number
  readonly baseOffsetSec: number
  readonly playbackRate: number
  readonly endAudioSec: number
  readonly fadeOutSec: number
  readonly appliedCacheKey: string | null
}

export interface CreateWebAudioEngineOptions {
  readonly initialProject: Project
  readonly assetStore: AssetStorePort
}

export interface WebAudioEngineInstance {
  readonly transport: AudioTransportPort
  readonly audioEngine: AudioEnginePort
}

function getAudioContextConstructor(): (typeof AudioContext) | null {
  const ctor =
    globalThis.AudioContext ??
    (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  return typeof ctor === 'function' ? ctor : null
}

interface AudioContextWithSinkId extends AudioContext {
  setSinkId(sinkId: string): Promise<void>
}

export function isAudioContextSetSinkIdSupported(): boolean {
  const ctor = getAudioContextConstructor()
  if (!ctor) {
    return false
  }
  return typeof (ctor.prototype as unknown as { setSinkId?: unknown }).setSinkId === 'function'
}

export function createWebAudioEngine({
  initialProject,
  assetStore,
}: CreateWebAudioEngineOptions): WebAudioEngineInstance {
  let project: Project = initialProject
  let bpm = clampBpm(initialProject.bpm)
  let loop: LoopRange = { ...initialProject.loop }
  let phase: TransportPhase = 'idle'
  let audioStatus: AudioEngineStatus = 'idle'
  let metronomeEnabled = false
  let metronomeVolume = 0.7
  let outputDeviceId = ''
  let countInEnabled = true
  let countInBeat: number | null = null
  let isRecording = false

  // AudioContext graph nodes (lazily created on first user interaction or sync)
  let ctx: AudioContext | null = null
  let masterGain: GainNode | null = null
  let masterDryGain: GainNode | null = null
  let masterPreLimiter: GainNode | null = null
  let masterMeterTap: StereoMeterTap | null = null
  const meterScratch = new Float32Array(256)

  function createMeterAnalyser(audioCtx: AudioContext): AnalyserNode | null {
    if (typeof audioCtx.createAnalyser !== 'function') {
      return null
    }
    const analyser = audioCtx.createAnalyser()
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0
    return analyser
  }
  let normalLimiterPathGain: GainNode | null = null
  let lowLatencyPathGain: GainNode | null = null
  let softClipLimiter: WaveShaperNode | null = null
  let masterOutputBus: GainNode | null = null
  let destinationGain: GainNode | null = null
  let nativeOutputBridge: NativeOutputBridgeHandle | null = null
  let nativeBridgeReadyPromise: Promise<void> | null = null
  let nativeBridgeRetryPromise: Promise<void> | null = null
  let lastOutputWarning: string | null = null
  let masterChain: MasterChainNodes | null = null
  let lastMasteringRef: ProjectMasteringSettings | undefined = undefined
  let lastMasteringBypassed = false
  let limiter: DynamicsCompressorNode | null = null
  let auditionGain: GainNode | null = null
  const trackBuses = new Map<string, TrackBus>()
  let monitorStream: MediaStream | null = null
  let monitorSourceNode: MediaStreamAudioSourceNode | null = null
  let monitorMixer: MonoInputMixerHandle | null = null
  let monitorExternalNode: AudioNode | null = null
  let monitorExternalGain: GainNode | null = null
  let monitorExternalGainDb = 0
  let monitorChannelMode: InputChannelMode = 'auto-mono'
  let monitorInputGainDb = 0
  let lowLatencyMonitorMode = true
  let lastLowLatencyActive = false
  let monitorTrackIds: string[] = []
  const connectedMonitorTrackIds = new Set<string>()
  const playbackVoicePool = createPolyVoicePool(14)
  const liveVoicePool = createPolyVoicePool(6)
  const liveRoutedTrackIds = new Set<string>()
  const activeAudioSources = new Set<ActiveAudioSource>()
  const missingLoggedAssets = new Set<string>()
  const preloadedAssets = new Set<string>()
  let lastProjectId = initialProject.id

  const autoPitchClient = createAutoPitchClient({
    getProtectedCacheKeys: () => {
      const protectedKeys = new Set<string>()
      for (const entry of activeAudioSources) {
        if (entry.appliedCacheKey) {
          protectedKeys.add(entry.appliedCacheKey)
        }
      }
      return protectedKeys
    },
  })

  // Clock anchor (AudioContext.currentTime single source of truth when active)
  let anchorTick: Tick = 0
  let anchorAudioSec = 0
  let scheduledOffsetTicks = 0
  let lastSchedulerAudioSec = 0
  let schedulerTimerId: number | null = null
  let rafId: number | null = null
  let stallProbeTimerId: number | null = null
  let monitorRecoveryTimerId: ReturnType<typeof globalThis.setTimeout> | null = null
  let monitorRecoveryResolve: ((status: AudioEngineStatus) => void) | null = null
  let probeStartAudioSec = 0
  let usingFallback = false
  let fallbackClock: TransportPort | null = null
  let fallbackUnsubFrame: (() => void) | null = null
  let fallbackUnsubSnap: (() => void) | null = null
  let lifecycleGen = 0
  let playStartGen = 0
  let pendingPlayStart = false
  let visibilityBound = false
  let stateChangeHandler: (() => void) | null = null

  const discreteListeners = new Set<() => void>()
  const frameListeners = new Set<(tick: Tick) => void>()
  const namStatusByTrack = new Map<string, NamTrackStatus>()
  const namStatusListeners = new Set<(statuses: ReadonlyMap<string, NamTrackStatus>) => void>()

  function emitNamStatuses(): void {
    const snap = new Map(namStatusByTrack)
    for (const listener of namStatusListeners) {
      listener(snap)
    }
  }

  function setTrackNamStatus(trackId: string, nextStatus: NamTrackStatus): void {
    if (namStatusByTrack.get(trackId) === nextStatus) {
      return
    }
    if (nextStatus === 'idle') {
      namStatusByTrack.delete(trackId)
    } else {
      namStatusByTrack.set(trackId, nextStatus)
    }
    emitNamStatuses()
  }

  let snapshot: StudioTransportSnapshot = {
    phase,
    audioStatus,
    isPlaying: false,
    isRecording: false,
    isInputLocked: false,
    bpm,
    loop,
    metronomeEnabled,
    countInEnabled,
    countInBeat,
  }

  function isPlayingState(): boolean {
    return phase === 'playing' || phase === 'recording'
  }

  function isInputLockedState(): boolean {
    return (
      phase === 'preparingMic' ||
      phase === 'countIn' ||
      phase === 'recording' ||
      phase === 'committing'
    )
  }

  function emitSnapshot(): void {
    const nextIsPlaying = isPlayingState()
    const nextIsRecording = phase === 'recording' || isRecording
    snapshot = {
      phase,
      audioStatus,
      isPlaying: nextIsPlaying,
      isRecording: nextIsRecording,
      isInputLocked: isInputLockedState(),
      bpm,
      loop,
      metronomeEnabled,
      countInEnabled,
      countInBeat,
    }
    for (const listener of discreteListeners) {
      listener()
    }
  }

  function emitFrame(tick: Tick): void {
    for (const listener of frameListeners) {
      listener(tick)
    }
  }

  function setAudioStatus(next: AudioEngineStatus): void {
    if (audioStatus === next) {
      return
    }
    audioStatus = next
    emitSnapshot()
  }

  function disconnectNodes(nodes: readonly AudioNode[]): void {
    for (const node of nodes) {
      try {
        node.disconnect()
      } catch {
        // ignore already disconnected nodes
      }
    }
  }

  function isLowLatencyMonitorActive(): boolean {
    return (
      lowLatencyMonitorMode &&
      (monitorStream !== null || monitorExternalNode !== null) &&
      monitorTrackIds.length > 0
    )
  }

  function createFxBranch(
    audioCtx: AudioContext,
    fx: TrackFxSummary,
    targetOutput: AudioNode,
    namNodeHandle: NamNodeHandle | null = null,
    customCabinetIrBuffer: AudioBuffer | null = null,
    lowLatency = false,
  ): FxChainHandle {
    return buildTrackFxChain(audioCtx, fx, bpm, targetOutput, {
      namNodeHandle,
      customCabinetIrBuffer,
      lowLatency,
    })
  }

  function triggerAsyncCustomAssets(
    audioCtx: AudioContext,
    trackId: string,
    bus: TrackBus,
    fx: TrackFxSummary,
  ): void {
    const ampOn = isAmpActive(fx)
    const amp = ampOn ? resolveTrackAmpParams(fx) : null

    // Custom Cabinet IR async load
    const wantCustomIrId =
      amp && amp.cabSimEnabled && amp.cabinetModel === 'custom_ir' ? amp.customIrId : null
    if (
      wantCustomIrId &&
      !getCachedCustomIrBuffer(audioCtx, wantCustomIrId) &&
      bus.pendingCustomIrId !== wantCustomIrId &&
      bus.failedCustomIrId !== wantCustomIrId
    ) {
      bus.pendingCustomIrId = wantCustomIrId
      const reqGen = lifecycleGen
      void (async () => {
        const record = await getFxAsset(wantCustomIrId)
        if (reqGen !== lifecycleGen || ctx !== audioCtx) return
        const decoded = record
          ? await decodeAndCacheCustomIr(audioCtx, wantCustomIrId, record.data)
          : null
        if (reqGen !== lifecycleGen || ctx !== audioCtx) return
        const latestBus = trackBuses.get(trackId)
        if (!latestBus) return
        if (latestBus.pendingCustomIrId === wantCustomIrId) {
          latestBus.pendingCustomIrId = null
        }
        if (!decoded) {
          latestBus.failedCustomIrId = wantCustomIrId
          return
        }
        latestBus.failedCustomIrId = null
        applyTrackBusParams(audioCtx, project)
      })()
    } else if (!wantCustomIrId) {
      bus.pendingCustomIrId = null
      bus.failedCustomIrId = null
    }

    // NAM Custom Amp async load
    const wantNam = Boolean(amp && amp.ampModel === 'nam_custom')
    const wantNamId = wantNam ? (amp?.namModelId ?? null) : null
    if (!wantNam) {
      bus.pendingNamId = null
      bus.failedNamId = null
      if (bus.readyNamNode) {
        bus.readyNamNode.dispose()
        bus.readyNamNode = null
      }
      setTrackNamStatus(trackId, 'idle')
      return
    }
    if (!wantNamId) {
      bus.pendingNamId = null
      bus.failedNamId = null
      if (bus.readyNamNode) {
        bus.readyNamNode.dispose()
        bus.readyNamNode = null
      }
      setTrackNamStatus(trackId, 'fallback')
      return
    }

    if (bus.activeBranch.namAssetId === wantNamId) {
      setTrackNamStatus(trackId, 'active')
      return
    }
    if (bus.readyNamNode?.assetId === wantNamId) {
      return
    }
    if (bus.failedNamId === wantNamId) {
      setTrackNamStatus(trackId, 'error')
      return
    }
    if (bus.pendingNamId === wantNamId) {
      setTrackNamStatus(trackId, 'loading')
      return
    }

    bus.pendingNamId = wantNamId
    setTrackNamStatus(trackId, 'loading')
    const reqGen = lifecycleGen
    void (async () => {
      const record = await getFxAsset(wantNamId)
      if (reqGen !== lifecycleGen || ctx !== audioCtx) return
      const handle = record
        ? await createNamAudioNode(audioCtx, record.data, wantNamId)
        : null
      if (reqGen !== lifecycleGen || ctx !== audioCtx) {
        handle?.dispose()
        return
      }
      const latestBus = trackBuses.get(trackId)
      const latestTrack = project.tracks.find((t) => t.id === trackId)
      const latestAmp = latestTrack && isAmpActive(latestTrack.fx) ? resolveTrackAmpParams(latestTrack.fx) : null
      const stillWanted =
        Boolean(latestBus && latestAmp && latestAmp.ampModel === 'nam_custom' && latestAmp.namModelId === wantNamId)
      if (!stillWanted || !latestBus) {
        handle?.dispose()
        return
      }
      if (latestBus.pendingNamId === wantNamId) {
        latestBus.pendingNamId = null
      }
      if (!handle) {
        latestBus.failedNamId = wantNamId
        setTrackNamStatus(trackId, 'error')
        return
      }
      latestBus.failedNamId = null
      if (latestBus.readyNamNode) {
        latestBus.readyNamNode.dispose()
      }
      latestBus.readyNamNode = handle
      applyTrackBusParams(audioCtx, project)
    })()
  }

  function syncTrackBusFx(audioCtx: AudioContext, trackId: string, bus: TrackBus, fx: TrackFxSummary): void {
    const needsWorklet = isNoiseGateActive(fx) || isAutoWahActive(fx)
    if (needsWorklet && !isFxDynamicsWorkletReady(audioCtx)) {
      const reqGen = lifecycleGen
      void ensureFxDynamicsWorklet(audioCtx).then((loaded) => {
        if (loaded && reqGen === lifecycleGen && ctx === audioCtx) {
          applyTrackBusParams(audioCtx, project)
        }
      })
    }

    triggerAsyncCustomAssets(audioCtx, trackId, bus, fx)

    const amp = isAmpActive(fx) ? resolveTrackAmpParams(fx) : null
    const wantCustomIrId =
      amp && amp.cabSimEnabled && amp.cabinetModel === 'custom_ir' ? amp.customIrId : null
    const cachedCustomIr = wantCustomIrId ? getCachedCustomIrBuffer(audioCtx, wantCustomIrId) : null
    const customIrJustBecameReady = Boolean(
      cachedCustomIr &&
        (!bus.activeBranch.hasCustomIr || bus.activeBranch.customIrId !== wantCustomIrId),
    )

    const wantNamId = amp && amp.ampModel === 'nam_custom' ? amp.namModelId : null
    const namJustBecameReady = Boolean(
      wantNamId && bus.readyNamNode && bus.readyNamNode.assetId === wantNamId,
    )

    const workletJustBecameReady =
      needsWorklet && !bus.activeBranch.hasWorklet && isFxDynamicsWorkletReady(audioCtx)
    const bpmChanged = bus.lastBpm !== bpm
    const wantLowLatency = isLowLatencyMonitorActive() && connectedMonitorTrackIds.has(trackId)
    const lowLatencyChanged = bus.lastLowLatency !== wantLowLatency

    if (
      bus.lastFxRef === fx &&
      !workletJustBecameReady &&
      !customIrJustBecameReady &&
      !namJustBecameReady &&
      !bpmChanged &&
      !lowLatencyChanged
    ) {
      return
    }
    bus.lastFxRef = fx
    bus.lastBpm = bpm
    bus.lastLowLatency = wantLowLatency

    const nextTopologyKey = computeFxTopologyKey(fx)
    if (
      nextTopologyKey === bus.activeBranch.topologyKey &&
      !workletJustBecameReady &&
      !customIrJustBecameReady &&
      !namJustBecameReady &&
      !lowLatencyChanged
    ) {
      updateFxChainParams(audioCtx, bus.activeBranch, fx, bpm, PARAM_TIME_CONSTANT_SEC)
      return
    }

    let namHandleForBranch: NamNodeHandle | null = null
    if (namJustBecameReady && bus.readyNamNode) {
      namHandleForBranch = bus.readyNamNode
      bus.readyNamNode = null
    }

    // Ping-pong shadow branch switch to avoid clicks and comb filtering across comp/convolver latency
    const now = audioCtx.currentTime
    const oldBranch = bus.activeBranch
    const newBranch = createFxBranch(
      audioCtx,
      fx,
      bus.fxOutput,
      namHandleForBranch,
      cachedCustomIr,
      wantLowLatency,
    )
    if (newBranch.namAssetId) {
      setTrackNamStatus(trackId, 'active')
    }
    const latencyChanged =
      oldBranch.hasComp !== newBranch.hasComp ||
      (oldBranch.ampCabConvolver !== null) !== (newBranch.ampCabConvolver !== null)

    bus.fxInput.connect(newBranch.branchGain)
    oldBranch.branchGain.gain.cancelScheduledValues(now)
    oldBranch.branchGain.gain.setValueAtTime(Math.max(0, oldBranch.branchGain.gain.value), now)
    newBranch.branchGain.gain.cancelScheduledValues(now)
    newBranch.branchGain.gain.setValueAtTime(0, now)

    if (latencyChanged) {
      // 10ms time-separated micro-dip: old 1->0 (0..5ms), new 0->1 (5..10ms)
      oldBranch.branchGain.gain.linearRampToValueAtTime(0, now + FX_COMP_DIP_HALF_SEC)
      newBranch.branchGain.gain.setValueAtTime(0, now + FX_COMP_DIP_HALF_SEC)
      newBranch.branchGain.gain.linearRampToValueAtTime(1, now + FX_COMP_DIP_HALF_SEC * 2)
    } else {
      // 15ms parallel crossfade
      oldBranch.branchGain.gain.linearRampToValueAtTime(0, now + FX_CROSSFADE_SEC)
      newBranch.branchGain.gain.linearRampToValueAtTime(1, now + FX_CROSSFADE_SEC)
    }

    bus.activeBranch = newBranch
    if (wantNamId && !newBranch.namAssetId) {
      triggerAsyncCustomAssets(audioCtx, trackId, bus, fx)
    }
    const draining: DrainingBranch = {
      handle: oldBranch,
      timerId: null,
    }
    draining.timerId = globalThis.setTimeout(() => {
      bus.drainingBranches.delete(draining)
      try {
        bus.fxInput.disconnect(oldBranch.branchGain)
      } catch {
        // ignore
      }
      disposeFxChain(draining.handle)
    }, FX_DRAIN_MS)
    bus.drainingBranches.add(draining)
  }

  function disposeTrackBus(bus: TrackBus): void {
    if (bus.readyNamNode) {
      bus.readyNamNode.dispose()
      bus.readyNamNode = null
    }
    for (const draining of bus.drainingBranches) {
      if (draining.timerId !== null) {
        globalThis.clearTimeout(draining.timerId)
      }
      disposeFxChain(draining.handle)
    }
    bus.drainingBranches.clear()
    disposeFxChain(bus.activeBranch)
    disconnectNodes([
      bus.fxInput,
      bus.fxOutput,
      bus.autoGain,
      bus.gain,
      bus.panner,
      ...(bus.analyser ? [bus.analyser] : []),
    ])
  }

  function applyAutomationOps(
    param: AudioParam,
    ops: readonly AutomationRampOp[],
    nowAudioSec: number,
  ): void {
    for (const op of ops) {
      const when = Math.max(nowAudioSec, op.timeSec)
      if (op.kind === 'set') {
        param.setValueAtTime(op.value, when)
      } else {
        param.linearRampToValueAtTime(op.value, when)
      }
    }
  }

  function reanchorTrackAutomation(
    bus: TrackBus,
    track: Track,
    tick: Tick,
    now: number,
    resetTailZeroOnIdle = false,
  ): void {
    bus.autoGain.gain.cancelScheduledValues(now)
    if (isVolumeAutomationActive(track)) {
      const volPoints = track.automation!.volume!.points
      const evalVol = resetTailZeroOnIdle
        ? 1
        : evaluateAutomation(volPoints, tick, 1)
      bus.autoGain.gain.setValueAtTime(evalVol, now)
    } else {
      bus.autoGain.gain.setValueAtTime(1, now)
    }

    bus.panner.pan.cancelScheduledValues(now)
    if (isPanAutomationActive(track)) {
      const panPoints = track.automation!.pan!.points
      const evalPan = evaluateAutomation(panPoints, tick, 0)
      bus.panner.pan.setValueAtTime(evalPan, now)
    } else {
      const manualPan = Math.min(1, Math.max(-1, track.pan))
      bus.panner.pan.setValueAtTime(manualPan, now)
    }
  }

  function reanchorAllAutomation(tick: Tick, resetTailZeroOnIdle = false): void {
    if (!ctx) {
      return
    }
    const now = ctx.currentTime
    for (const track of project.tracks) {
      const bus = trackBuses.get(track.id)
      if (bus) {
        reanchorTrackAutomation(bus, track, tick, now, resetTailZeroOnIdle)
      }
    }
  }

  function scheduleTrackAutomationForWindow(
    bus: TrackBus,
    track: Track,
    segments: readonly ReturnType<typeof splitWindowSegments>[number][],
    windowStartAudioSec: number,
    nowAudioSec: number,
  ): void {
    if (isVolumeAutomationActive(track)) {
      const ops = planAutomationRamps(
        track.automation?.volume,
        'volume',
        segments,
        bpm,
        windowStartAudioSec,
      )
      applyAutomationOps(bus.autoGain.gain, ops, nowAudioSec)
    }
    if (isPanAutomationActive(track)) {
      const ops = planAutomationRamps(
        track.automation?.pan,
        'pan',
        segments,
        bpm,
        windowStartAudioSec,
      )
      applyAutomationOps(bus.panner.pan, ops, nowAudioSec)
    }
  }

  function hotSwapActiveSources(
    audioCtx: AudioContext,
    trackId: string,
    assetId: string,
    nextBuffer: AudioBuffer,
    appliedCacheKey: string | null,
  ): void {
    const bus = trackBuses.get(trackId)
    if (!bus) {
      return
    }
    const now = audioCtx.currentTime
    const startWhen = now + HOTSWAP_LEAD_SEC
    const targets = Array.from(activeAudioSources).filter(
      (entry) =>
        entry.trackId === trackId &&
        entry.assetId === assetId &&
        entry.appliedCacheKey !== appliedCacheKey &&
        entry.endAudioSec - startWhen > HOTSWAP_MIN_REMAINING_SEC,
    )

    for (const oldEntry of targets) {
      const elapsedSec = startWhen - oldEntry.clipStartAudioSec
      const curOffset = oldEntry.baseOffsetSec + elapsedSec * oldEntry.playbackRate
      const remainingDur = oldEntry.endAudioSec - startWhen
      const maxAvailable = Math.max(0, nextBuffer.duration - curOffset)
      const playDurSec = Math.min(remainingDur, maxAvailable / oldEntry.playbackRate)
      if (curOffset < 0 || playDurSec <= HOTSWAP_MIN_REMAINING_SEC) {
        continue
      }

      const newSource = audioCtx.createBufferSource()
      newSource.buffer = nextBuffer
      newSource.playbackRate.setValueAtTime(oldEntry.playbackRate, startWhen)

      const newEndAudioSec = startWhen + playDurSec
      const tailFadeSec = Math.min(
        Math.max(0, playDurSec - HOTSWAP_FADE_SEC),
        Math.max(MIN_ANTICLICK_FADE_SEC, oldEntry.fadeOutSec),
      )
      const fadeOutStart = Math.max(startWhen + HOTSWAP_FADE_SEC, newEndAudioSec - tailFadeSec)

      const newGain = audioCtx.createGain()
      newGain.gain.setValueAtTime(0, startWhen)
      newGain.gain.linearRampToValueAtTime(1, startWhen + HOTSWAP_FADE_SEC)
      if (fadeOutStart > startWhen + HOTSWAP_FADE_SEC + 1e-6) {
        newGain.gain.setValueAtTime(1, fadeOutStart)
      }
      newGain.gain.linearRampToValueAtTime(0, newEndAudioSec)

      newSource.connect(newGain)
      newGain.connect(bus.fxInput)

      const nextEntry: ActiveAudioSource = {
        source: newSource,
        gain: newGain,
        trackId: oldEntry.trackId,
        clipId: oldEntry.clipId,
        assetId: oldEntry.assetId,
        clipStartAudioSec: oldEntry.clipStartAudioSec,
        baseOffsetSec: oldEntry.baseOffsetSec,
        playbackRate: oldEntry.playbackRate,
        endAudioSec: newEndAudioSec,
        fadeOutSec: oldEntry.fadeOutSec,
        appliedCacheKey,
      }
      activeAudioSources.add(nextEntry)
      newSource.onended = () => {
        activeAudioSources.delete(nextEntry)
        disconnectNodes([newSource, newGain])
      }

      // Crossfade old source down over 12ms and stop
      try {
        oldEntry.gain.gain.cancelScheduledValues(startWhen)
        oldEntry.gain.gain.setValueAtTime(Math.max(0, oldEntry.gain.gain.value), startWhen)
        oldEntry.gain.gain.linearRampToValueAtTime(0, startWhen + HOTSWAP_FADE_SEC)
        oldEntry.source.stop(startWhen + HOTSWAP_FADE_SEC + 0.01)
      } catch {
        // old source may already be stopping
      }

      newSource.start(startWhen, curOffset)
      newSource.stop(startWhen + playDurSec)
    }
  }

  function syncTrackAutoPitch(audioCtx: AudioContext, track: Track): void {
    const bus = trackBuses.get(track.id)
    if (!bus) {
      return
    }
    const enabled = track.kind === 'audio' && track.fx.autoPitchEnabled
    const params = resolveTrackAutoPitchParams(track.fx)
    const paramKey = `${params.key}|${params.scale}|${params.amount}|${params.pitchShiftSemitones}|${params.mix}|${params.bypassDurationLimit ? 1 : 0}`

    if (bus.lastAutoPitchEnabled === enabled && bus.lastAutoPitchKey === paramKey) {
      return
    }
    const wasEnabled = bus.lastAutoPitchEnabled
    bus.lastAutoPitchEnabled = enabled
    bus.lastAutoPitchKey = paramKey

    if (!enabled) {
      autoPitchClient.cancelTrack(track.id)
      if (wasEnabled && isPlayingState()) {
        for (const clip of track.clips) {
          if (clip.kind !== 'audio' || !clip.assetId) continue
          const assetId = clip.assetId
          void assetStore.getAudioBuffer(assetId, audioCtx).then((dry) => {
            if (dry && ctx && isPlayingState()) {
              hotSwapActiveSources(ctx, track.id, assetId, dry, null)
            }
          })
        }
      }
      return
    }

    const reqGen = lifecycleGen
    for (const clip of track.clips) {
      if (clip.kind !== 'audio' || !clip.assetId) continue
      const assetId = clip.assetId
      void assetStore.getAudioBuffer(assetId, audioCtx).then((dryBuffer) => {
        if (!dryBuffer || !ctx || reqGen !== lifecycleGen) {
          return
        }
        autoPitchClient.requestCorrection({
          trackId: track.id,
          assetId,
          sourceBuffer: dryBuffer,
          params,
          ctx,
          immediate: !wasEnabled,
          onReady: (cacheKey, corrected, status) => {
            if (reqGen !== lifecycleGen || !ctx || !isPlayingState()) {
              return
            }
            if (status === 'ready' && corrected) {
              hotSwapActiveSources(ctx, track.id, assetId, corrected, cacheKey)
            } else if (status === 'unsupported-length' || status === 'error') {
              hotSwapActiveSources(ctx, track.id, assetId, dryBuffer, null)
            }
          },
        })
      })
    }
  }

  function applyTrackBusParams(
    audioCtx: AudioContext,
    targetProject: Project,
    skipMonitorSync = false,
  ): void {
    if (lastProjectId !== targetProject.id) {
      lastProjectId = targetProject.id
      autoPitchClient.releaseAll()
    }
    const now = audioCtx.currentTime
    const currentTick = isPlayingState()
      ? computeAudioLiveTick(now).tick
      : anchorTick
    const activeIds = new Set<string>()
    for (const track of targetProject.tracks) {
      activeIds.add(track.id)
      const audible = isTrackAudible(track, targetProject.tracks)
      const targetGain = audible ? Math.min(1, Math.max(0, track.volume)) : 0
      const targetPan = Math.min(1, Math.max(-1, track.pan))
      const panAutoActive = isPanAutomationActive(track)
      const mixKey = `${targetGain.toFixed(4)}|${panAutoActive ? 'AUTO' : targetPan.toFixed(4)}`
      let bus = trackBuses.get(track.id)
      if (!bus && masterGain) {
        const fxInput = audioCtx.createGain()
        // Explicit 2-ch speaker upmix ensures mono monitor signals hit StereoPannerNode at unity (no -3dB mono pan-law drop)
        fxInput.channelCount = 2
        fxInput.channelCountMode = 'explicit'
        fxInput.channelInterpretation = 'speakers'
        const fxOutput = audioCtx.createGain()
        const autoGain = audioCtx.createGain()
        const gain = audioCtx.createGain()
        const panner = audioCtx.createStereoPanner()
        const analyser = createMeterAnalyser(audioCtx)
        fxInput.gain.setValueAtTime(1, now)
        fxOutput.gain.setValueAtTime(1, now)
        autoGain.gain.setValueAtTime(
          isVolumeAutomationActive(track)
            ? evaluateAutomation(track.automation!.volume!.points, currentTick, 1)
            : 1,
          now,
        )
        gain.gain.setValueAtTime(targetGain, now)
        panner.pan.setValueAtTime(
          panAutoActive
            ? evaluateAutomation(track.automation!.pan!.points, currentTick, 0)
            : targetPan,
          now,
        )

        const initAmp = isAmpActive(track.fx) ? resolveTrackAmpParams(track.fx) : null
        const initCustomIr =
          initAmp && initAmp.cabSimEnabled && initAmp.cabinetModel === 'custom_ir' && initAmp.customIrId
            ? getCachedCustomIrBuffer(audioCtx, initAmp.customIrId)
            : null
        const initLowLatency = isLowLatencyMonitorActive() && monitorTrackIds.includes(track.id)
        const activeBranch = createFxBranch(
          audioCtx,
          track.fx,
          fxOutput,
          null,
          initCustomIr,
          initLowLatency,
        )
        fxInput.connect(activeBranch.branchGain)
        fxOutput.connect(autoGain)
        autoGain.connect(gain)
        gain.connect(panner)
        panner.connect(masterGain)
        if (analyser) {
          panner.connect(analyser)
        }

        bus = {
          fxInput,
          fxOutput,
          autoGain,
          gain,
          panner,
          analyser,
          activeBranch,
          drainingBranches: new Set(),
          lastMixKey: mixKey,
          lastFxRef: track.fx,
          lastBpm: bpm,
          lastLowLatency: initLowLatency,
          lastAutomationRef: track.automation,
          lastAutoPitchEnabled: false,
          lastAutoPitchKey: '',
          pendingNamId: null,
          readyNamNode: null,
          failedNamId: null,
          pendingCustomIrId: null,
          failedCustomIrId: null,
        }
        trackBuses.set(track.id, bus)
        triggerAsyncCustomAssets(audioCtx, track.id, bus, track.fx)
        if ((isNoiseGateActive(track.fx) || isAutoWahActive(track.fx)) && !isFxDynamicsWorkletReady(audioCtx)) {
          const reqGen = lifecycleGen
          void ensureFxDynamicsWorklet(audioCtx).then((loaded) => {
            if (loaded && reqGen === lifecycleGen && ctx === audioCtx) {
              applyTrackBusParams(audioCtx, project)
            }
          })
        }
      } else if (bus) {
        if (bus.lastMixKey !== mixKey) {
          bus.lastMixKey = mixKey
          bus.gain.gain.setTargetAtTime(targetGain, now, PARAM_TIME_CONSTANT_SEC)
          if (!panAutoActive) {
            bus.panner.pan.setTargetAtTime(targetPan, now, PARAM_TIME_CONSTANT_SEC)
          }
        }
        if (bus.lastAutomationRef !== track.automation) {
          bus.lastAutomationRef = track.automation
          reanchorTrackAutomation(bus, track, currentTick, now)
          if (isPlayingState() && !usingFallback) {
            const rawWindowStart =
              anchorTick + Math.max(0, Math.floor((now - anchorAudioSec) * (bpm / 60) * PPQ))
            const windowEnd = anchorTick + scheduledOffsetTicks
            if (windowEnd > rawWindowStart) {
              const remainingSegments = splitWindowSegments(
                targetProject,
                rawWindowStart,
                windowEnd,
                isRecording,
                false,
              )
              scheduleTrackAutomationForWindow(bus, track, remainingSegments, now, now)
            }
          }
        }
        syncTrackBusFx(audioCtx, track.id, bus, track.fx)
      }
      syncTrackAutoPitch(audioCtx, track)
    }
    for (const [trackId, bus] of trackBuses.entries()) {
      if (!activeIds.has(trackId)) {
        if (connectedMonitorTrackIds.has(trackId)) {
          try {
            monitorMixer?.monoBus.disconnect(bus.fxInput)
          } catch {
            // ignore
          }
          try {
            monitorExternalGain?.disconnect(bus.fxInput)
          } catch {
            // ignore
          }
          connectedMonitorTrackIds.delete(trackId)
        }
        if (liveRoutedTrackIds.has(trackId)) {
          liveVoicePool.stopAll(CANCEL_FADE_SEC)
          liveRoutedTrackIds.delete(trackId)
        }
        autoPitchClient.cancelTrack(trackId)
        setTrackNamStatus(trackId, 'idle')
        disposeTrackBus(bus)
        trackBuses.delete(trackId)
      }
    }
    if (!skipMonitorSync) {
      syncMonitorRouting(audioCtx, false)
    }
  }

  function disconnectMonitorNode(): void {
    if (monitorMixer) {
      monitorMixer.disconnect()
      monitorMixer = null
    }
    if (monitorSourceNode) {
      try {
        monitorSourceNode.disconnect()
      } catch {
        // ignore
      }
      monitorSourceNode = null
    }
    if (monitorExternalGain) {
      if (monitorExternalNode) {
        try {
          monitorExternalNode.disconnect(monitorExternalGain)
        } catch {
          // ignore
        }
      }
      try {
        monitorExternalGain.disconnect()
      } catch {
        // ignore
      }
      monitorExternalGain = null
    }
    connectedMonitorTrackIds.clear()
  }

  function syncLowLatencyMonitorState(audioCtx: AudioContext): void {
    const active = isLowLatencyMonitorActive()
    const now = audioCtx.currentTime
    if (normalLimiterPathGain && lowLatencyPathGain && active !== lastLowLatencyActive) {
      lastLowLatencyActive = active
      const fromGain = active ? normalLimiterPathGain.gain : lowLatencyPathGain.gain
      const toGain = active ? lowLatencyPathGain.gain : normalLimiterPathGain.gain
      // 10ms time-separated micro-dip avoids brief comb filtering across limiter 6ms lookahead
      fromGain.cancelScheduledValues(now)
      fromGain.setValueAtTime(Math.max(0, fromGain.value), now)
      fromGain.linearRampToValueAtTime(0, now + FX_COMP_DIP_HALF_SEC)
      toGain.cancelScheduledValues(now)
      toGain.setValueAtTime(0, now)
      toGain.setValueAtTime(0, now + FX_COMP_DIP_HALF_SEC)
      toGain.linearRampToValueAtTime(1, now + FX_COMP_DIP_HALF_SEC * 2)
    }
    for (const [trackId, bus] of trackBuses.entries()) {
      const wantLowLatency = active && connectedMonitorTrackIds.has(trackId)
      if (bus.lastLowLatency !== wantLowLatency) {
        const track = project.tracks.find((item) => item.id === trackId)
        if (track) {
          syncTrackBusFx(audioCtx, track.id, bus, track.fx)
        }
      }
      const shaper = bus.activeBranch.ampShaper
      if (shaper) {
        const wantOversample: OverSampleType = wantLowLatency ? 'none' : '2x'
        if (shaper.oversample !== wantOversample) {
          shaper.oversample = wantOversample
        }
      }
    }
    syncMasterChain(audioCtx, project.mastering)
  }

  function syncMonitorRouting(audioCtx: AudioContext, allowEnsureBuses = true): boolean {
    if (monitorExternalNode !== null && monitorTrackIds.length > 0) {
      if (allowEnsureBuses && monitorTrackIds.some((id) => !trackBuses.has(id))) {
        applyTrackBusParams(audioCtx, project, true)
      }
      if (!monitorExternalGain) {
        disconnectMonitorNode()
        try {
          const gain = audioCtx.createGain()
          gain.gain.setValueAtTime(
            monitorExternalGainDb === 0 ? 1 : dbToLinearGain(monitorExternalGainDb),
            audioCtx.currentTime,
          )
          monitorExternalNode.connect(gain)
          monitorExternalGain = gain
        } catch (error) {
          disconnectMonitorNode()
          console.warn('[audio]', { event: 'monitor-external-node-error', error: String(error) })
          syncLowLatencyMonitorState(audioCtx)
          return false
        }
      } else {
        const targetGain = monitorExternalGainDb === 0 ? 1 : dbToLinearGain(monitorExternalGainDb)
        monitorExternalGain.gain.setTargetAtTime(
          targetGain,
          audioCtx.currentTime,
          PARAM_TIME_CONSTANT_SEC,
        )
      }
      const desiredSet = new Set(monitorTrackIds)
      for (const prevId of [...connectedMonitorTrackIds]) {
        if (!desiredSet.has(prevId) || !trackBuses.has(prevId)) {
          const bus = trackBuses.get(prevId)
          if (bus) {
            try {
              monitorExternalGain.disconnect(bus.fxInput)
            } catch {
              // ignore
            }
          }
          connectedMonitorTrackIds.delete(prevId)
        }
      }
      let connectFailed = false
      for (const trackId of desiredSet) {
        if (connectedMonitorTrackIds.has(trackId)) {
          continue
        }
        const bus = trackBuses.get(trackId)
        if (!bus) {
          continue
        }
        try {
          monitorExternalGain.connect(bus.fxInput)
          connectedMonitorTrackIds.add(trackId)
        } catch (error) {
          connectFailed = true
          console.warn('[audio]', {
            event: 'monitor-external-connect-error',
            trackId,
            error: String(error),
          })
        }
      }
      syncLowLatencyMonitorState(audioCtx)
      return !connectFailed && connectedMonitorTrackIds.size > 0
    }

    if (!monitorStream || monitorTrackIds.length === 0) {
      disconnectMonitorNode()
      syncLowLatencyMonitorState(audioCtx)
      return true
    }
    if (allowEnsureBuses && monitorTrackIds.some((id) => !trackBuses.has(id))) {
      applyTrackBusParams(audioCtx, project, true)
    }
    if (!monitorSourceNode || !monitorMixer) {
      disconnectMonitorNode()
      try {
        monitorSourceNode = audioCtx.createMediaStreamSource(monitorStream)
        const streamChannelCount = monitorStream.getAudioTracks()[0]?.getSettings?.().channelCount
        monitorMixer = createMonoInputMixer(
          audioCtx,
          monitorSourceNode,
          monitorChannelMode,
          streamChannelCount,
          monitorInputGainDb,
        )
      } catch (error) {
        disconnectMonitorNode()
        console.warn('[audio]', { event: 'monitor-source-error', error: String(error) })
        syncLowLatencyMonitorState(audioCtx)
        return false
      }
    } else {
      monitorMixer.setMode(monitorChannelMode)
      monitorMixer.setInputGainDb(monitorInputGainDb)
    }
    const desiredSet = new Set(monitorTrackIds)
    for (const prevId of [...connectedMonitorTrackIds]) {
      if (!desiredSet.has(prevId) || !trackBuses.has(prevId)) {
        const bus = trackBuses.get(prevId)
        if (bus) {
          try {
            monitorMixer.monoBus.disconnect(bus.fxInput)
          } catch {
            // ignore
          }
        }
        connectedMonitorTrackIds.delete(prevId)
      }
    }
    let connectFailed = false
    for (const trackId of desiredSet) {
      if (connectedMonitorTrackIds.has(trackId)) {
        continue
      }
      const bus = trackBuses.get(trackId)
      if (!bus) {
        continue
      }
      try {
        monitorMixer.monoBus.connect(bus.fxInput)
        connectedMonitorTrackIds.add(trackId)
      } catch (error) {
        connectFailed = true
        console.warn('[audio]', { event: 'monitor-connect-error', trackId, error: String(error) })
      }
    }
    syncLowLatencyMonitorState(audioCtx)
    return !connectFailed && connectedMonitorTrackIds.size > 0
  }

  function syncMasterChain(
    audioCtx: AudioContext,
    mastering: ProjectMasteringSettings | undefined,
  ): void {
    if (!masterGain || !masterDryGain || !masterPreLimiter || !limiter) {
      return
    }
    const bypassForLowLatency = isLowLatencyMonitorActive()
    if (
      lastMasteringRef === mastering &&
      lastMasteringBypassed === bypassForLowLatency &&
      (masterChain !== null || !mastering?.enabled || bypassForLowLatency)
    ) {
      return
    }
    lastMasteringRef = mastering
    lastMasteringBypassed = bypassForLowLatency
    const now = audioCtx.currentTime
    const enabled = !bypassForLowLatency && mastering?.enabled === true

    if (!enabled) {
      masterDryGain.gain.setTargetAtTime(1, now, PARAM_TIME_CONSTANT_SEC)
      if (masterChain) {
        masterChain.wetGain.gain.setTargetAtTime(0, now, PARAM_TIME_CONSTANT_SEC)
      }
      limiter.threshold.setTargetAtTime(-1, now, PARAM_TIME_CONSTANT_SEC)
      return
    }

    if (!masterChain) {
      const sr = audioCtx.sampleRate
      const eqLow = audioCtx.createBiquadFilter()
      eqLow.type = 'lowshelf'
      eqLow.frequency.setValueAtTime(clampFilterHz(120, sr), now)

      const eqMid = audioCtx.createBiquadFilter()
      eqMid.type = 'peaking'
      eqMid.frequency.setValueAtTime(clampFilterHz(1000, sr), now)
      eqMid.Q.setValueAtTime(0.8, now)

      const eqHigh = audioCtx.createBiquadFilter()
      eqHigh.type = 'highshelf'
      eqHigh.frequency.setValueAtTime(clampFilterHz(6000, sr), now)

      const comp = audioCtx.createDynamicsCompressor()
      comp.knee.setValueAtTime(6, now)
      comp.attack.setValueAtTime(0.01, now)
      comp.release.setValueAtTime(0.15, now)

      const shaper = audioCtx.createWaveShaper()
      shaper.curve = createSoftTapeSaturationCurve(mastering.saturationDrive)
      shaper.oversample = '2x'

      const makeupGain = audioCtx.createGain()
      const wetGain = audioCtx.createGain()
      wetGain.gain.setValueAtTime(0, now)

      masterGain.connect(eqLow)
      eqLow.connect(eqMid)
      eqMid.connect(eqHigh)
      eqHigh.connect(comp)
      comp.connect(shaper)
      shaper.connect(makeupGain)
      makeupGain.connect(wetGain)
      wetGain.connect(masterPreLimiter)

      masterChain = {
        eqLow,
        eqMid,
        eqHigh,
        comp,
        shaper,
        makeupGain,
        wetGain,
        lastSaturationDrive: mastering.saturationDrive,
      }
    }

    masterChain.eqLow.gain.setTargetAtTime(mastering.eqLowDb, now, PARAM_TIME_CONSTANT_SEC)
    masterChain.eqMid.gain.setTargetAtTime(mastering.eqMidDb, now, PARAM_TIME_CONSTANT_SEC)
    masterChain.eqHigh.gain.setTargetAtTime(mastering.eqHighDb, now, PARAM_TIME_CONSTANT_SEC)
    masterChain.comp.threshold.setTargetAtTime(
      Math.min(COMP_MAX_THRESHOLD_DB, Math.max(COMP_MIN_THRESHOLD_DB, mastering.compThresholdDb)),
      now,
      PARAM_TIME_CONSTANT_SEC,
    )
    masterChain.comp.ratio.setTargetAtTime(
      Math.min(COMP_MAX_RATIO, Math.max(COMP_MIN_RATIO, mastering.compRatio)),
      now,
      PARAM_TIME_CONSTANT_SEC,
    )
    if (Math.abs(masterChain.lastSaturationDrive - mastering.saturationDrive) > 0.05) {
      masterChain.shaper.curve = createSoftTapeSaturationCurve(mastering.saturationDrive)
      masterChain.lastSaturationDrive = mastering.saturationDrive
    }
    masterChain.makeupGain.gain.setTargetAtTime(
      dbToLinearGain(mastering.makeupGainDb),
      now,
      PARAM_TIME_CONSTANT_SEC,
    )
    limiter.threshold.setTargetAtTime(
      Math.min(0, Math.max(-6, mastering.ceilingDb)),
      now,
      PARAM_TIME_CONSTANT_SEC,
    )
    masterDryGain.gain.setTargetAtTime(0, now, PARAM_TIME_CONSTANT_SEC)
    masterChain.wetGain.gain.setTargetAtTime(1, now, PARAM_TIME_CONSTANT_SEC)
  }

  function ensureAudioContext(forceInteractive = false): AudioContext | null {
    if (ctx) {
      return ctx
    }
    const AudioCtx = getAudioContextConstructor()
    if (!AudioCtx) {
      console.warn('[audio]', { event: 'unavailable', reason: 'no-AudioContext' })
      setAudioStatus('fallback')
      return null
    }
    try {
      let created: AudioContext
      if (!forceInteractive && lowLatencyMonitorMode) {
        try {
          created = new AudioCtx({ latencyHint: 0.002 })
        } catch {
          try {
            created = new AudioCtx({ latencyHint: 'interactive' })
          } catch {
            created = new AudioCtx()
          }
        }
      } else {
        try {
          created = new AudioCtx({ latencyHint: 'interactive' })
        } catch {
          created = new AudioCtx()
        }
      }
      const nextMaster = created.createGain()
      nextMaster.gain.value = 0.9

      const nextMasterDry = created.createGain()
      nextMasterDry.gain.setValueAtTime(1, created.currentTime)

      const nextMasterPreLimiter = created.createGain()
      nextMasterPreLimiter.gain.setValueAtTime(1, created.currentTime)
      const nextMasterMeterTap = createStereoMeterTap(created, nextMasterPreLimiter)

      const initialLowLatency = isLowLatencyMonitorActive()
      lastLowLatencyActive = initialLowLatency
      const nextNormalPath = created.createGain()
      nextNormalPath.gain.setValueAtTime(initialLowLatency ? 0 : 1, created.currentTime)

      const nextLimiter = created.createDynamicsCompressor()
      nextLimiter.threshold.setValueAtTime(-1, created.currentTime)
      nextLimiter.knee.setValueAtTime(6, created.currentTime)
      nextLimiter.ratio.setValueAtTime(20, created.currentTime)
      nextLimiter.attack.setValueAtTime(0.003, created.currentTime)
      nextLimiter.release.setValueAtTime(0.1, created.currentTime)

      const nextLowLatencyPath = created.createGain()
      nextLowLatencyPath.gain.setValueAtTime(initialLowLatency ? 1 : 0, created.currentTime)

      const nextSoftClip = created.createWaveShaper()
      nextSoftClip.curve = createZeroLatencySoftClipCurve()
      nextSoftClip.oversample = 'none'

      const nextMasterOutputBus = created.createGain()
      nextMasterOutputBus.gain.setValueAtTime(1, created.currentTime)

      const isWindowsNative = getNativeAudioBackend() === 'windows'
      const nextDestinationGain = created.createGain()
      // Mute WebView2 direct output when routing via Windows native ASIO/WASAPI bridge;
      // keep ctx.destination connected so Chromium's AudioContext clock keeps advancing.
      nextDestinationGain.gain.setValueAtTime(isWindowsNative ? 0 : 1, created.currentTime)

      const nextAudition = created.createGain()
      nextAudition.gain.value = 0.85

      nextAudition.connect(nextMaster)
      nextMaster.connect(nextMasterDry)
      nextMasterDry.connect(nextMasterPreLimiter)
      nextMasterPreLimiter.connect(nextNormalPath)
      nextNormalPath.connect(nextLimiter)
      nextLimiter.connect(nextMasterOutputBus)
      nextMasterPreLimiter.connect(nextLowLatencyPath)
      nextLowLatencyPath.connect(nextSoftClip)
      nextSoftClip.connect(nextMasterOutputBus)
      nextMasterOutputBus.connect(nextDestinationGain)
      nextDestinationGain.connect(created.destination)

      ctx = created
      masterGain = nextMaster
      masterDryGain = nextMasterDry
      masterPreLimiter = nextMasterPreLimiter
      masterMeterTap = nextMasterMeterTap
      normalLimiterPathGain = nextNormalPath
      lowLatencyPathGain = nextLowLatencyPath
      softClipLimiter = nextSoftClip
      masterOutputBus = nextMasterOutputBus
      destinationGain = nextDestinationGain
      masterChain = null
      lastMasteringRef = undefined
      lastMasteringBypassed = false
      limiter = nextLimiter
      auditionGain = nextAudition

      const createdGen = lifecycleGen
      stateChangeHandler = () => {
        if (!ctx || createdGen !== lifecycleGen) return
        const state = ctx.state as string
        if (state === 'interrupted') {
          console.info('[audio]', { event: 'interrupted' })
          liveVoicePool.stopAll(CANCEL_FADE_SEC)
          liveRoutedTrackIds.clear()
          if (isPlayingState()) {
            pauseInternal()
          }
          setAudioStatus('interrupted')
        } else if (state === 'running') {
          if (!usingFallback) {
            setAudioStatus('running')
          }
        } else if (state === 'suspended') {
          if (!usingFallback && audioStatus !== 'idle') {
            setAudioStatus('suspended')
          }
        }
      }
      created.addEventListener('statechange', stateChangeHandler)
      if (!visibilityBound && typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', handleVisibilityChange)
        visibilityBound = true
      }
      applyTrackBusParams(created, project)
      syncMasterChain(created, project.mastering)
      if (isWindowsNative) {
        const initPromise = import('./nativeOutputBridge.ts')
          .then(({ createNativeOutputBridge }) =>
            createNativeOutputBridge(created, nextMasterOutputBus, {
              outputDeviceId,
            }),
          )
          .then((handle) => {
            if (createdGen !== lifecycleGen || ctx !== created || nativeOutputBridge !== null) {
              handle.dispose()
              return
            }
            nativeOutputBridge = handle
            lastOutputWarning = handle.getLastOutputInfo()?.outputWarning ?? null
            if (destinationGain) {
              destinationGain.gain.setValueAtTime(0, created.currentTime)
            }
          })
          .catch((err) => {
            console.warn('[audio]', {
              event: 'native-output-bridge-fallback',
              error: String(err),
            })
            if (createdGen === lifecycleGen && ctx === created && destinationGain) {
              destinationGain.gain.setValueAtTime(1, created.currentTime)
            }
          })
          .finally(() => {
            if (nativeBridgeReadyPromise === initPromise) {
              nativeBridgeReadyPromise = null
            }
          })
        nativeBridgeReadyPromise = initPromise
      } else if (
        outputDeviceId &&
        typeof (created as Partial<AudioContextWithSinkId>).setSinkId === 'function'
      ) {
        void (created as AudioContextWithSinkId).setSinkId(outputDeviceId).catch((err) => {
          console.warn('[audio]', { event: 'set-sink-id-init-failed', error: String(err) })
        })
      }
      return created
    } catch (error) {
      console.warn('[audio]', { event: 'init-error', error: String(error) })
      setAudioStatus('error')
      return null
    }
  }

  function preloadAudioAssets(targetProject: Project): void {
    const audioCtx = ctx
    if (!audioCtx) {
      return
    }
    for (const track of targetProject.tracks) {
      for (const clip of track.clips) {
        if (clip.kind === 'audio' && clip.assetId && !preloadedAssets.has(clip.assetId)) {
          preloadedAssets.add(clip.assetId)
          void assetStore.getAudioBuffer(clip.assetId, audioCtx).catch((error) => {
            console.warn('[audio]', {
              event: 'preload-failed',
              assetId: clip.assetId,
              error: String(error),
            })
          })
        }
      }
    }
  }

  function cancelActiveSources(fadeSec = CANCEL_FADE_SEC): void {
    // Only stop scheduled playback voices; liveVoicePool stays alive across seek/loop wrap
    playbackVoicePool.stopAll(fadeSec)
    const now = ctx?.currentTime ?? 0
    for (const entry of activeAudioSources) {
      try {
        entry.gain.gain.cancelScheduledValues(now)
        entry.gain.gain.setValueAtTime(Math.max(0.0001, entry.gain.gain.value), now)
        entry.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec)
        entry.source.stop(now + fadeSec + 0.015)
      } catch {
        // source may already have ended
      }
    }
    activeAudioSources.clear()
  }

  function clearStallProbe(): void {
    if (stallProbeTimerId !== null) {
      window.clearTimeout(stallProbeTimerId)
      stallProbeTimerId = null
    }
  }

  function stopAudioTimers(): void {
    if (schedulerTimerId !== null) {
      window.clearInterval(schedulerTimerId)
      schedulerTimerId = null
    }
    if (rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    clearStallProbe()
  }

  function teardownFallback(): void {
    if (fallbackUnsubFrame) {
      fallbackUnsubFrame()
      fallbackUnsubFrame = null
    }
    if (fallbackUnsubSnap) {
      fallbackUnsubSnap()
      fallbackUnsubSnap = null
    }
    if (fallbackClock) {
      fallbackClock.dispose()
      fallbackClock = null
    }
    usingFallback = false
  }

  function engageFallbackClock(): void {
    if (usingFallback) {
      return
    }
    console.warn('[audio]', {
      event: 'clock-fallback',
      reason: 'currentTime-stalled',
      probeMs: STALL_PROBE_MS,
    })
    stopAudioTimers()
    cancelActiveSources()
    usingFallback = true
    const fb = createMockTransportClock(bpm, loop)
    fallbackClock = fb
    fb.seek(anchorTick)
    fb.setRecording(isRecording)
    fallbackUnsubFrame = fb.subscribeFrame((tick) => {
      anchorTick = tick
      emitFrame(tick)
    })
    fallbackUnsubSnap = fb.subscribe(() => {
      const fbSnap = fb.getSnapshot()
      if (!fbSnap.isPlaying && isPlayingState()) {
        anchorTick = fb.getCurrentTick()
        phase = 'idle'
        emitSnapshot()
      }
    })
    audioStatus = 'fallback'
    if (isPlayingState()) {
      fb.play()
    }
    emitSnapshot()
  }

  function startStallProbe(audioCtx: AudioContext): void {
    clearStallProbe()
    const probeGen = lifecycleGen
    probeStartAudioSec = audioCtx.currentTime
    stallProbeTimerId = window.setTimeout(() => {
      stallProbeTimerId = null
      if (probeGen !== lifecycleGen || usingFallback || !isPlayingState() || !ctx) {
        return
      }
      if (ctx.currentTime > probeStartAudioSec + 0.001) {
        setAudioStatus('running')
      } else {
        engageFallbackClock()
      }
    }, STALL_PROBE_MS)
  }

  function scheduleAudioClipEvent(
    audioCtx: AudioContext,
    event: AudioScheduledEvent,
    whenAudioSec: number,
  ): void {
    const bus = trackBuses.get(event.trackId)
    if (!bus) {
      return
    }
    const reqGen = lifecycleGen
    void assetStore
      .getAudioBuffer(event.assetId, audioCtx)
      .then((buffer) => {
        if (reqGen !== lifecycleGen || usingFallback || !isPlayingState() || !ctx) {
          return
        }
        if (!buffer) {
          if (!missingLoggedAssets.has(event.assetId)) {
            missingLoggedAssets.add(event.assetId)
            console.warn('[audio]', { event: 'asset-missing', assetId: event.assetId })
          }
          return
        }
        const now = ctx.currentTime
        let startWhen = whenAudioSec
        let offsetSec = event.audioOffsetSec
        let durationSec = event.remainingDurationSec

        if (startWhen < now - 0.02) {
          const lateSec = now - startWhen
          startWhen = now
          offsetSec += lateSec * event.playbackRate
          durationSec -= lateSec
        } else if (startWhen < now) {
          startWhen = now
        }

        if (durationSec <= 0.01 || offsetSec >= buffer.duration - 0.005) {
          return
        }

        const safePlaybackRate = Math.max(0.25, Math.min(4.0, event.playbackRate))
        const maxAvailableSourceSec = Math.max(0, buffer.duration - offsetSec)
        const playDurSec = Math.min(durationSec, maxAvailableSourceSec / safePlaybackRate)
        if (playDurSec <= 0.01) {
          return
        }

        const currentBus = trackBuses.get(event.trackId)
        if (!currentBus) {
          return
        }

        // Use cached AutoPitch buffer if enabled & ready; otherwise play dry immediately and synthesize in background
        const track = project.tracks.find((t) => t.id === event.trackId)
        let playbackBuffer: AudioBuffer = buffer
        let appliedCacheKey: string | null = null
        if (track && track.kind === 'audio' && track.fx.autoPitchEnabled) {
          const apParams = resolveTrackAutoPitchParams(track.fx)
          const cachedAp = autoPitchClient.getCachedBuffer(
            event.assetId,
            apParams,
            buffer.sampleRate,
            ctx,
          )
          if (cachedAp) {
            playbackBuffer = cachedAp
            appliedCacheKey = buildAutoPitchCacheKey(event.assetId, apParams, buffer.sampleRate)
          } else {
            autoPitchClient.requestCorrection({
              trackId: track.id,
              assetId: event.assetId,
              sourceBuffer: buffer,
              params: apParams,
              ctx,
              immediate: true,
              onReady: (cacheKey, corrected, status) => {
                if (reqGen === lifecycleGen && ctx && isPlayingState() && status === 'ready' && corrected) {
                  hotSwapActiveSources(ctx, track.id, event.assetId, corrected, cacheKey)
                }
              },
            })
          }
        }

        const source = ctx.createBufferSource()
        source.buffer = playbackBuffer
        source.playbackRate.setValueAtTime(safePlaybackRate, startWhen)

        const clipGain = ctx.createGain()
        const lateElapsedSec = Math.max(0, startWhen - whenAudioSec)
        applyClipFadeEnvelope(clipGain.gain, startWhen, playDurSec, {
          fadeInSec: event.fadeInSec,
          fadeOutSec: event.fadeOutSec,
          clipElapsedSec: event.clipElapsedSec + lateElapsedSec,
          clipTotalDurationSec: event.clipTotalDurationSec,
        })

        source.connect(clipGain)
        clipGain.connect(currentBus.fxInput)

        const endAudioSec = startWhen + playDurSec
        const entry: ActiveAudioSource = {
          source,
          gain: clipGain,
          trackId: event.trackId,
          clipId: event.clipId,
          assetId: event.assetId,
          clipStartAudioSec: startWhen,
          baseOffsetSec: offsetSec,
          playbackRate: safePlaybackRate,
          endAudioSec,
          fadeOutSec: event.fadeOutSec,
          appliedCacheKey,
        }
        activeAudioSources.add(entry)
        source.onended = () => {
          activeAudioSources.delete(entry)
          disconnectNodes([source, clipGain])
        }

        source.start(startWhen, offsetSec)
        source.stop(endAudioSec)
      })
      .catch((error) => {
        console.warn('[audio]', {
          event: 'audio-schedule-failed',
          assetId: event.assetId,
          error: String(error),
        })
      })
  }

  function runSchedulerTick(): void {
    if (usingFallback || !isPlayingState() || !ctx) {
      return
    }
    const nowAudioSec = ctx.currentTime
    // Detect real advancement early to clear probe without waiting full 500ms
    if (stallProbeTimerId !== null && nowAudioSec > probeStartAudioSec + 0.001) {
      clearStallProbe()
      if (audioStatus !== 'running') {
        setAudioStatus('running')
      }
    }

    if (nowAudioSec < anchorAudioSec) {
      return
    }

    // Background tab resume: avoid bursting past events when delayed > 250ms
    if (lastSchedulerAudioSec > 0 && nowAudioSec - lastSchedulerAudioSec > TAB_LAG_RESYNC_SEC) {
      const liveTick = computeAudioLiveTick(nowAudioSec).tick
      console.info('[audio]', { event: 'tab-resync', lagSec: nowAudioSec - lastSchedulerAudioSec })
      cancelActiveSources()
      anchorTick = liveTick
      anchorAudioSec = nowAudioSec
      scheduledOffsetTicks = 0
      reanchorAllAutomation(liveTick)
    }
    lastSchedulerAudioSec = nowAudioSec

    const currentOffsetTicks = Math.max(0, Math.floor((nowAudioSec - anchorAudioSec) * (bpm / 60) * PPQ))
    const lookaheadTicks = Math.max(1, Math.ceil(LOOKAHEAD_SEC * (bpm / 60) * PPQ))
    const targetOffsetTicks = currentOffsetTicks + lookaheadTicks

    if (targetOffsetTicks <= scheduledOffsetTicks) {
      return
    }

    const windowStart = anchorTick + scheduledOffsetTicks
    const windowEnd = anchorTick + targetOffsetTicks
    const windowStartAudioSec = anchorAudioSec + ticksToSeconds(scheduledOffsetTicks, bpm)
    const segments = splitWindowSegments(
      project,
      windowStart,
      windowEnd,
      isRecording,
      scheduledOffsetTicks === 0,
    )

    for (const track of project.tracks) {
      const bus = trackBuses.get(track.id)
      if (bus) {
        scheduleTrackAutomationForWindow(bus, track, segments, windowStartAudioSec, nowAudioSec)
      }
    }

    const events = collectScheduledEvents(project, windowStart, windowEnd, {
      bpm,
      metronomeEnabled,
      isRecording,
      includeMidClipAudio: scheduledOffsetTicks === 0,
    })

    const baseWindowOffset = scheduledOffsetTicks
    for (const event of events) {
      const whenAudioSec = Math.max(
        nowAudioSec,
        anchorAudioSec + ticksToSeconds(baseWindowOffset + event.offsetTicks, bpm),
      )

      if (event.kind === 'metronome') {
        if (masterGain) {
          scheduleMetronomeClick(ctx, masterGain, whenAudioSec, event.isAccent, metronomeVolume)
        }
        continue
      }

      const bus = trackBuses.get(event.trackId)
      if (!bus) {
        continue
      }

      if (event.kind === 'drum') {
        scheduleDrumRow(ctx, bus.fxInput, whenAudioSec, event.rowId, event.rowLabel, 0.85)
        continue
      }

      if (event.kind === 'midi') {
        const durSec = Math.max(0.03, ticksToSeconds(event.durationTicks, bpm))
        let handleRef: ReturnType<typeof scheduleSynthNote> | null = null
        const handle = scheduleSynthNote(
          ctx,
          bus.fxInput,
          whenAudioSec,
          event.pitch,
          durSec,
          event.velocity,
          {
            onEnded: () => {
              if (handleRef) {
                playbackVoicePool.removeVoice(handleRef)
              }
            },
          },
        )
        handleRef = handle
        playbackVoicePool.addVoice(null, handle)
        continue
      }

      if (event.kind === 'audio') {
        scheduleAudioClipEvent(ctx, event, whenAudioSec)
      }
    }

    scheduledOffsetTicks = targetOffsetTicks
  }

  function computeAudioLiveTick(nowAudioSec: number): { tick: Tick; reachedMax: boolean } {
    if (!isPlayingState()) {
      return { tick: anchorTick, reachedMax: false }
    }
    const elapsedSec = Math.max(0, nowAudioSec - anchorAudioSec)
    const rawTick = anchorTick + Math.floor(elapsedSec * (bpm / 60) * PPQ)
    if (rawTick >= MAX_PROJECT_TICKS) {
      return { tick: MAX_PROJECT_TICKS, reachedMax: true }
    }
    if (isRecording) {
      return { tick: rawTick, reachedMax: false }
    }
    return { tick: wrapLoopTick(rawTick, loop), reachedMax: false }
  }

  function onAnimationFrame(): void {
    if (usingFallback || !isPlayingState()) {
      rafId = null
      return
    }
    const nowAudioSec = ctx?.currentTime ?? anchorAudioSec
    const { tick, reachedMax } = computeAudioLiveTick(nowAudioSec)
    if (reachedMax) {
      anchorTick = MAX_PROJECT_TICKS
      phase = 'idle'
      stopAudioTimers()
      cancelActiveSources()
      reanchorAllAutomation(MAX_PROJECT_TICKS, true)
      emitFrame(anchorTick)
      emitSnapshot()
      return
    }
    emitFrame(tick)
    rafId = requestAnimationFrame(onAnimationFrame)
  }

  function startAudioLoops(): void {
    stopAudioTimers()
    if (ctx) {
      anchorAudioSec = ctx.currentTime
      lastSchedulerAudioSec = ctx.currentTime
      scheduledOffsetTicks = 0
      runSchedulerTick()
      schedulerTimerId = window.setInterval(runSchedulerTick, SCHEDULER_INTERVAL_MS)
      startStallProbe(ctx)
    }
    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(onAnimationFrame)
    }
  }

  function pauseInternal(): void {
    playStartGen += 1
    if (usingFallback && fallbackClock) {
      pendingPlayStart = false
      anchorTick = fallbackClock.getCurrentTick()
      fallbackClock.pause()
      phase = 'idle'
      emitFrame(anchorTick)
      emitSnapshot()
      return
    }
    if (ctx && isPlayingState() && !pendingPlayStart) {
      anchorTick = computeAudioLiveTick(ctx.currentTime).tick
    }
    pendingPlayStart = false
    phase = 'idle'
    stopAudioTimers()
    cancelActiveSources()
    reanchorAllAutomation(anchorTick)
    emitFrame(anchorTick)
    emitSnapshot()
  }

  function clearMonitorRecoveryProbe(): void {
    if (monitorRecoveryTimerId !== null) {
      globalThis.clearTimeout(monitorRecoveryTimerId)
      monitorRecoveryTimerId = null
    }
    if (monitorRecoveryResolve) {
      const resolve = monitorRecoveryResolve
      monitorRecoveryResolve = null
      resolve(audioStatus)
    }
  }

  function teardownAudioContextGraph(): void {
    playStartGen += 1
    pendingPlayStart = false
    if (nativeOutputBridge) {
      nativeOutputBridge.dispose()
      nativeOutputBridge = null
    }
    nativeBridgeReadyPromise = null
    nativeBridgeRetryPromise = null
    disconnectMonitorNode()
    liveVoicePool.stopAll(CANCEL_FADE_SEC)
    liveRoutedTrackIds.clear()
    for (const bus of trackBuses.values()) {
      disposeTrackBus(bus)
    }
    trackBuses.clear()
    if (ctx) {
      if (stateChangeHandler) {
        ctx.removeEventListener('statechange', stateChangeHandler)
        stateChangeHandler = null
      }
      try {
        if (masterChain) {
          disconnectNodes([
            masterChain.eqLow,
            masterChain.eqMid,
            masterChain.eqHigh,
            masterChain.comp,
            masterChain.shaper,
            masterChain.makeupGain,
            masterChain.wetGain,
          ])
        }
        masterDryGain?.disconnect()
        masterGain?.disconnect()
        masterPreLimiter?.disconnect()
        disconnectMeterTap(masterMeterTap)
        normalLimiterPathGain?.disconnect()
        lowLatencyPathGain?.disconnect()
        softClipLimiter?.disconnect()
        masterOutputBus?.disconnect()
        destinationGain?.disconnect()
        limiter?.disconnect()
        auditionGain?.disconnect()
      } catch {
        // ignore
      }
      if ((ctx.state as string) !== 'closed') {
        void ctx.close().catch(() => {
          // ignore close errors
        })
      }
      ctx = null
      masterGain = null
      masterDryGain = null
      masterPreLimiter = null
      masterMeterTap = null
      normalLimiterPathGain = null
      lowLatencyPathGain = null
      softClipLimiter = null
      masterOutputBus = null
      destinationGain = null
      masterChain = null
      lastMasteringRef = undefined
      lastMasteringBypassed = false
      lastLowLatencyActive = false
      limiter = null
      auditionGain = null
    }
    preloadedAssets.clear()
  }

  function resumeAudioContextSync(): Promise<AudioEngineStatus> {
    const audioCtx = ensureAudioContext()
    if (!audioCtx) {
      return Promise.resolve(audioStatus)
    }
    preloadAudioAssets(project)
    if (audioCtx.state === 'running') {
      if (usingFallback) {
        teardownFallback()
      }
      setAudioStatus('running')
      return Promise.resolve('running')
    }
    try {
      const resumeGen = lifecycleGen
      const resumePromise = audioCtx.resume()
      return resumePromise
        .then(() => {
          if (resumeGen !== lifecycleGen || !ctx) {
            return audioStatus
          }
          if (ctx.state === 'running') {
            if (usingFallback) {
              const savedTick = anchorTick
              teardownFallback()
              anchorTick = savedTick
              if (isPlayingState() && !pendingPlayStart) {
                startAudioLoops()
              }
            }
            setAudioStatus('running')
            return 'running' as const
          }
          const mapped: AudioEngineStatus =
            (ctx.state as string) === 'interrupted' ? 'interrupted' : 'suspended'
          setAudioStatus(mapped)
          return mapped
        })
        .catch((error) => {
          console.warn('[audio]', { event: 'resume-failed', error: String(error) })
          setAudioStatus('suspended')
          return 'suspended' as const
        })
    } catch (error) {
      console.warn('[audio]', { event: 'resume-sync-error', error: String(error) })
      setAudioStatus('error')
      return Promise.resolve('error')
    }
  }

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      liveVoicePool.stopAll(CANCEL_FADE_SEC)
      liveRoutedTrackIds.clear()
      return
    }
    if (document.visibilityState === 'visible' && isPlayingState() && !usingFallback && ctx) {
      const lag = ctx.currentTime - lastSchedulerAudioSec
      if (lastSchedulerAudioSec > 0 && lag > TAB_LAG_RESYNC_SEC) {
        anchorTick = computeAudioLiveTick(ctx.currentTime).tick
        anchorAudioSec = ctx.currentTime
        lastSchedulerAudioSec = ctx.currentTime
        scheduledOffsetTicks = 0
        cancelActiveSources()
        reanchorAllAutomation(anchorTick)
      }
    }
  }

  const transport: AudioTransportPort = {
    getSnapshot(): StudioTransportSnapshot {
      return snapshot
    },

    getCurrentTick(): Tick {
      if (usingFallback && fallbackClock) {
        return fallbackClock.getCurrentTick()
      }
      if (!isPlayingState() || !ctx || pendingPlayStart) {
        return anchorTick
      }
      return computeAudioLiveTick(ctx.currentTime).tick
    },

    subscribe(listener: () => void): () => void {
      discreteListeners.add(listener)
      return () => {
        discreteListeners.delete(listener)
      }
    },

    subscribeFrame(listener: (tick: Tick) => void): () => void {
      frameListeners.add(listener)
      return () => {
        frameListeners.delete(listener)
      }
    },

    play(): void {
      if (isPlayingState()) {
        return
      }
      if (anchorTick >= MAX_PROJECT_TICKS) {
        anchorTick = 0
      }

      // Trigger AudioContext.resume() synchronously inside user gesture call stack
      const audioCtx = ensureAudioContext()
      if (!audioCtx) {
        phase = isRecording ? 'recording' : 'playing'
        engageFallbackClock()
        return
      }

      if (usingFallback) {
        teardownFallback()
      }

      void resumeAudioContextSync()
      applyTrackBusParams(audioCtx, project)
      reanchorAllAutomation(anchorTick)
      preloadAudioAssets(project)

      phase = isRecording ? 'recording' : 'playing'
      countInBeat = null
      anchorAudioSec = audioCtx.currentTime
      lastSchedulerAudioSec = audioCtx.currentTime
      scheduledOffsetTicks = 0
      emitSnapshot()
      emitFrame(anchorTick)

      const pendingBridge = nativeBridgeReadyPromise
      if (pendingBridge && getNativeAudioBackend() === 'windows') {
        const startGen = ++playStartGen
        const expectedLifecycleGen = lifecycleGen
        pendingPlayStart = true
        void pendingBridge.finally(() => {
          if (
            startGen !== playStartGen ||
            expectedLifecycleGen !== lifecycleGen ||
            ctx !== audioCtx ||
            !isPlayingState() ||
            usingFallback
          ) {
            return
          }
          pendingPlayStart = false
          reanchorAllAutomation(anchorTick)
          startAudioLoops()
        })
      } else {
        pendingPlayStart = false
        startAudioLoops()
      }
    },

    pause(): void {
      if (!isPlayingState()) {
        return
      }
      pauseInternal()
    },

    stop(): void {
      playStartGen += 1
      pendingPlayStart = false
      stopAudioTimers()
      cancelActiveSources()
      isRecording = false
      phase = 'idle'
      countInBeat = null
      anchorTick = 0
      scheduledOffsetTicks = 0
      reanchorAllAutomation(0, true)
      if (usingFallback && fallbackClock) {
        fallbackClock.stop()
      }
      emitFrame(0)
      emitSnapshot()
    },

    seek(tick: Tick): void {
      const nextTick = clampTick(tick)
      anchorTick = nextTick
      if (usingFallback && fallbackClock) {
        fallbackClock.seek(nextTick)
        return
      }
      if (isPlayingState() && ctx) {
        cancelActiveSources()
        anchorAudioSec = ctx.currentTime
        lastSchedulerAudioSec = ctx.currentTime
        scheduledOffsetTicks = 0
      }
      reanchorAllAutomation(nextTick)
      emitFrame(nextTick)
    },

    setBpm(nextBpm: number): void {
      const clamped = clampBpm(nextBpm)
      if (clamped === bpm) {
        return
      }
      if (usingFallback && fallbackClock) {
        fallbackClock.setBpm(clamped)
      } else if (isPlayingState() && !pendingPlayStart && ctx) {
        const rebased = rebaseAudioAnchor(anchorTick, anchorAudioSec, ctx.currentTime, bpm)
        anchorTick = isRecording ? rebased.anchorTick : wrapLoopTick(rebased.anchorTick, loop)
        anchorAudioSec = rebased.anchorAudioSec
        lastSchedulerAudioSec = ctx.currentTime
        scheduledOffsetTicks = 0
        cancelActiveSources()
        reanchorAllAutomation(anchorTick)
      }
      bpm = clamped
      if (ctx) {
        applyTrackBusParams(ctx, project)
      }
      emitSnapshot()
    },

    setLoop(nextLoop: LoopRange): void {
      if (
        loop.enabled === nextLoop.enabled &&
        loop.startTick === nextLoop.startTick &&
        loop.endTick === nextLoop.endTick
      ) {
        return
      }
      loop = { ...nextLoop }
      if (usingFallback && fallbackClock) {
        fallbackClock.setLoop(loop)
      } else if (ctx) {
        if (isPlayingState() && !pendingPlayStart) {
          const liveTick = computeAudioLiveTick(ctx.currentTime).tick
          anchorTick = liveTick
          anchorAudioSec = ctx.currentTime
          lastSchedulerAudioSec = ctx.currentTime
          scheduledOffsetTicks = 0
          cancelActiveSources()
          reanchorAllAutomation(liveTick)
        } else {
          reanchorAllAutomation(anchorTick)
        }
      }
      emitSnapshot()
    },

    setRecording(active: boolean): void {
      if (isRecording === active) {
        return
      }
      isRecording = active
      if (active && phase === 'playing') {
        phase = 'recording'
      } else if (!active && phase === 'recording') {
        phase = 'playing'
      }
      if (usingFallback && fallbackClock) {
        fallbackClock.setRecording(active)
      }
      emitSnapshot()
    },

    setMetronomeEnabled(enabled: boolean): void {
      if (metronomeEnabled === enabled) {
        return
      }
      metronomeEnabled = enabled
      emitSnapshot()
    },

    setCountInEnabled(enabled: boolean): void {
      if (countInEnabled === enabled) {
        return
      }
      countInEnabled = enabled
      emitSnapshot()
    },

    resumeAudio(): Promise<AudioEngineStatus> {
      return resumeAudioContextSync()
    },

    setPhase(nextPhase: TransportPhase, nextCountInBeat: number | null = null): void {
      if (phase === nextPhase && countInBeat === nextCountInBeat) {
        return
      }
      phase = nextPhase
      countInBeat = nextCountInBeat
      emitSnapshot()
    },

    dispose(): void {
      lifecycleGen += 1
      clearMonitorRecoveryProbe()
      stopAudioTimers()
      cancelActiveSources()
      monitorStream = null
      monitorExternalNode = null
      monitorTrackIds = []
      teardownFallback()
      autoPitchClient.dispose()
      teardownAudioContextGraph()
      if (visibilityBound && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange)
        visibilityBound = false
      }
      missingLoggedAssets.clear()
      discreteListeners.clear()
      frameListeners.clear()
      namStatusByTrack.clear()
      namStatusListeners.clear()
      phase = 'idle'
      audioStatus = 'idle'
      isRecording = false
      countInBeat = null
      snapshot = {
        phase,
        audioStatus,
        isPlaying: false,
        isRecording: false,
        isInputLocked: false,
        bpm,
        loop,
        metronomeEnabled,
        countInEnabled,
        countInBeat,
      }
    },
  }

  function hasProjectClipTimingChanged(prev: Project, next: Project): boolean {
    if (prev === next || prev.tracks === next.tracks) {
      return false
    }
    if (prev.tracks.length !== next.tracks.length) {
      return true
    }
    for (let i = 0; i < prev.tracks.length; i++) {
      const prevTrack = prev.tracks[i]
      const nextTrack = next.tracks[i]
      if (prevTrack === nextTrack) {
        continue
      }
      if (prevTrack.id !== nextTrack.id || prevTrack.clips.length !== nextTrack.clips.length) {
        return true
      }
      for (let j = 0; j < prevTrack.clips.length; j++) {
        const a = prevTrack.clips[j]
        const b = nextTrack.clips[j]
        if (a === b) {
          continue
        }
        if (
          a.id !== b.id ||
          a.startTick !== b.startTick ||
          a.durationTicks !== b.durationTicks ||
          a.durationSec !== b.durationSec ||
          a.sourceOffsetSec !== b.sourceOffsetSec ||
          a.trimStartTicks !== b.trimStartTicks ||
          a.fadeInSec !== b.fadeInSec ||
          a.fadeOutSec !== b.fadeOutSec
        ) {
          return true
        }
      }
    }
    return false
  }

  const audioEngine: AudioEnginePort = {
    syncProject(nextProject: Project): void {
      const prevProject = project
      project = nextProject
      if (ctx) {
        applyTrackBusParams(ctx, nextProject)
        syncMasterChain(ctx, nextProject.mastering)
        preloadAudioAssets(nextProject)
        if (
          isPlayingState() &&
          !isRecording &&
          hasProjectClipTimingChanged(prevProject, nextProject)
        ) {
          const liveTick = computeAudioLiveTick(ctx.currentTime).tick
          anchorTick = liveTick
          anchorAudioSec = ctx.currentTime
          lastSchedulerAudioSec = ctx.currentTime
          scheduledOffsetTicks = 0
          cancelActiveSources()
          runSchedulerTick()
        }
      }
    },

    getAudioContext(): AudioContext | null {
      return ctx
    },

    getEstimatedRoundTripLatencyMs(): number {
      if (!ctx) {
        return 0
      }
      const base =
        typeof ctx.baseLatency === 'number' && Number.isFinite(ctx.baseLatency)
          ? ctx.baseLatency
          : 0
      const out =
        typeof ctx.outputLatency === 'number' && Number.isFinite(ctx.outputLatency)
          ? ctx.outputLatency
          : 0
      return Math.round((base + out) * 1000 * 10) / 10
    },

    getAudioLatencyBreakdown(): AudioLatencyBreakdown {
      const round1Ms = (sec: number): number => Math.round(sec * 1000 * 10) / 10
      const baseLatencyMs =
        ctx &&
        typeof ctx.baseLatency === 'number' &&
        Number.isFinite(ctx.baseLatency) &&
        ctx.baseLatency >= 0
          ? round1Ms(ctx.baseLatency)
          : 0
      const outputLatencyMs =
        ctx &&
        typeof ctx.outputLatency === 'number' &&
        Number.isFinite(ctx.outputLatency) &&
        ctx.outputLatency >= 0
          ? round1Ms(ctx.outputLatency)
          : 0
      const outputSampleRate =
        ctx &&
        typeof ctx.sampleRate === 'number' &&
        Number.isFinite(ctx.sampleRate) &&
        ctx.sampleRate > 0
          ? Math.round(ctx.sampleRate)
          : null
      const inputSettings = monitorStream?.getAudioTracks()[0]?.getSettings?.() as
        | (MediaTrackSettings & { latency?: number })
        | undefined
      const rawInputLatency = inputSettings?.latency
      const inputLatencyMs =
        typeof rawInputLatency === 'number' &&
        Number.isFinite(rawInputLatency) &&
        rawInputLatency >= 0
          ? round1Ms(rawInputLatency)
          : null
      const rawInputSampleRate = inputSettings?.sampleRate
      const inputSampleRate =
        typeof rawInputSampleRate === 'number' &&
        Number.isFinite(rawInputSampleRate) &&
        rawInputSampleRate > 0
          ? Math.round(rawInputSampleRate)
          : null
      return {
        baseLatencyMs,
        outputLatencyMs,
        inputLatencyMs,
        inputSampleRate,
        outputSampleRate,
        lowLatencyActive: isLowLatencyMonitorActive(),
      }
    },

    setMonitorInput(
      trackIds: readonly string[],
      stream: MediaStream | null,
      channelMode?: InputChannelMode,
      inputGainDb?: number,
    ): boolean {
      if (channelMode !== undefined) {
        monitorChannelMode = channelMode
      }
      if (inputGainDb !== undefined) {
        monitorInputGainDb = inputGainDb
      }
      if (monitorExternalNode !== null) {
        disconnectMonitorNode()
        monitorExternalNode = null
      }
      if (monitorStream !== stream) {
        disconnectMonitorNode()
      }
      monitorStream = stream
      monitorTrackIds = [...trackIds]
      if (!stream || monitorTrackIds.length === 0) {
        disconnectMonitorNode()
        if (ctx) {
          syncLowLatencyMonitorState(ctx)
        }
        return true
      }
      const audioCtx = ensureAudioContext()
      if (!audioCtx) {
        return false
      }
      return syncMonitorRouting(audioCtx)
    },

    setMonitorInputNode(
      trackIds: readonly string[],
      sourceNode: AudioNode | null,
      inputGainDb?: number,
    ): boolean {
      if (monitorStream !== null) {
        disconnectMonitorNode()
        monitorStream = null
      }
      if (monitorExternalNode !== sourceNode) {
        disconnectMonitorNode()
      }
      monitorExternalNode = sourceNode
      monitorExternalGainDb =
        typeof inputGainDb === 'number' && Number.isFinite(inputGainDb) ? inputGainDb : 0
      monitorTrackIds = [...trackIds]
      if (!sourceNode || monitorTrackIds.length === 0) {
        disconnectMonitorNode()
        if (ctx) {
          syncLowLatencyMonitorState(ctx)
        }
        return true
      }
      const audioCtx = ensureAudioContext()
      if (!audioCtx) {
        return false
      }
      const ok = syncMonitorRouting(audioCtx)
      if (ok && audioCtx.state !== 'running') {
        void resumeAudioContextSync()
      }
      return ok
    },

    async ensureNativeOutputBridge(preferredBufferSize?: number): Promise<boolean> {
      if (getNativeAudioBackend() !== 'windows') {
        return true
      }
      const audioCtx = ensureAudioContext()
      if (!audioCtx || !masterOutputBus) {
        return false
      }
      if (nativeOutputBridge) {
        return true
      }
      if (nativeBridgeReadyPromise) {
        await nativeBridgeReadyPromise
      }
      if (nativeOutputBridge) {
        return true
      }
      if (nativeBridgeRetryPromise) {
        await nativeBridgeRetryPromise
        return nativeOutputBridge !== null
      }
      if (ctx !== audioCtx || !masterOutputBus) {
        return false
      }
      const targetCtx = audioCtx
      const targetBus = masterOutputBus
      const bridgeGen = lifecycleGen
      const retryPromise = import('./nativeOutputBridge.ts')
        .then(({ createNativeOutputBridge }) =>
          createNativeOutputBridge(targetCtx, targetBus, {
            outputDeviceId,
            ...(preferredBufferSize !== undefined ? { preferredBufferSize } : {}),
          }),
        )
        .then((handle) => {
          if (bridgeGen !== lifecycleGen || ctx !== targetCtx || nativeOutputBridge !== null) {
            handle.dispose()
            return
          }
          nativeOutputBridge = handle
          lastOutputWarning = handle.getLastOutputInfo()?.outputWarning ?? null
          if (destinationGain) {
            destinationGain.gain.setValueAtTime(0, targetCtx.currentTime)
          }
        })
        .catch((err) => {
          console.warn('[audio]', {
            event: 'native-output-bridge-retry-failed',
            error: String(err),
          })
          if (bridgeGen === lifecycleGen && ctx === targetCtx && destinationGain) {
            destinationGain.gain.setValueAtTime(1, targetCtx.currentTime)
          }
        })
        .finally(() => {
          if (nativeBridgeRetryPromise === retryPromise) {
            nativeBridgeRetryPromise = null
          }
          if (nativeBridgeReadyPromise === retryPromise) {
            nativeBridgeReadyPromise = null
          }
        })
      nativeBridgeRetryPromise = retryPromise
      nativeBridgeReadyPromise = retryPromise
      await retryPromise
      return nativeOutputBridge !== null
    },

    isNativeOutputBridgeActive(): boolean {
      return nativeOutputBridge !== null
    },

    async recoverMonitorAudio(): Promise<AudioEngineStatus> {
      clearMonitorRecoveryProbe()
      const probeGen = lifecycleGen
      if (!ctx || (ctx.state as string) === 'closed') {
        if (ctx) {
          teardownAudioContextGraph()
        }
        ensureAudioContext()
        return resumeAudioContextSync()
      }
      if (ctx.state !== 'running') {
        await resumeAudioContextSync()
        if (probeGen !== lifecycleGen || !ctx) {
          return audioStatus
        }
      }
      if (!monitorStream || monitorTrackIds.length === 0 || isPlayingState()) {
        return audioStatus
      }
      const probedCtx = ctx
      const t0 = probedCtx.currentTime
      return new Promise<AudioEngineStatus>((resolve) => {
        monitorRecoveryResolve = resolve
        monitorRecoveryTimerId = globalThis.setTimeout(() => {
          monitorRecoveryTimerId = null
          monitorRecoveryResolve = null
          if (
            probeGen !== lifecycleGen ||
            ctx !== probedCtx ||
            !monitorStream ||
            monitorTrackIds.length === 0 ||
            isPlayingState()
          ) {
            resolve(audioStatus)
            return
          }
          const stalled = probedCtx.currentTime <= t0 + 0.001 || probedCtx.state !== 'running'
          if (!stalled) {
            resolve('running')
            return
          }
          console.warn('[audio]', {
            event: 'monitor-context-recover',
            state: probedCtx.state,
            currentTime: probedCtx.currentTime,
          })
          teardownAudioContextGraph()
          const recreated = ensureAudioContext(true)
          if (!recreated) {
            resolve(audioStatus)
            return
          }
          syncMonitorRouting(recreated)
          void resumeAudioContextSync().then(resolve)
        }, 220)
      })
    },

    setMonitorChannelMode(mode: InputChannelMode): void {
      monitorChannelMode = mode
      if (monitorMixer) {
        monitorMixer.setMode(mode)
      }
    },

    setMonitorInputGainDb(gainDb: number): void {
      monitorInputGainDb = gainDb
      if (monitorMixer) {
        monitorMixer.setInputGainDb(gainDb)
      }
    },

    setLowLatencyMonitorMode(enabled: boolean): void {
      if (lowLatencyMonitorMode === enabled) {
        return
      }
      lowLatencyMonitorMode = enabled
      if (ctx) {
        syncLowLatencyMonitorState(ctx)
      }
    },

    setMetronomeVolume(volume: number): void {
      metronomeVolume = Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0.7
    },

    async setOutputDeviceId(deviceId: string): Promise<boolean> {
      const normalized = typeof deviceId === 'string' ? deviceId.trim().slice(0, 256) : ''
      if (getNativeAudioBackend() === 'windows') {
        if (ctx === null && nativeOutputBridge === null) {
          outputDeviceId = normalized
          lastOutputWarning = null
          return true
        }
        try {
          const info = nativeOutputBridge
            ? await nativeOutputBridge.setOutputDeviceId(normalized)
            : await configureNativePlaybackOutput({
                outputDeviceId: normalized,
                playbackSampleRate: Math.round(ctx?.sampleRate || 48000),
                enabled: true,
              })
          outputDeviceId = normalized
          lastOutputWarning = info.outputWarning ?? null
          return true
        } catch (error) {
          console.warn('[audio]', {
            event: 'native-set-output-device-failed',
            error: String(error),
          })
          return false
        }
      }
      if (!isAudioContextSetSinkIdSupported()) {
        return false
      }
      if (!ctx) {
        outputDeviceId = normalized
        return true
      }
      try {
        await (ctx as AudioContextWithSinkId).setSinkId(normalized)
        outputDeviceId = normalized
        return true
      } catch (error) {
        console.warn('[audio]', { event: 'set-sink-id-failed', error: String(error) })
        return false
      }
    },

    supportsOutputDeviceSelection(): boolean {
      return getNativeAudioBackend() === 'windows' || isAudioContextSetSinkIdSupported()
    },

    getLastOutputWarning(): string | null {
      return lastOutputWarning
    },

    playOutputTestTone(): void {
      const audioCtx = ensureAudioContext()
      if (!audioCtx || !masterGain) {
        return
      }
      const targetMaster = masterGain
      const toneGen = lifecycleGen
      const scheduleTone = () => {
        if (toneGen !== lifecycleGen || ctx !== audioCtx) {
          return
        }
        const now = audioCtx.currentTime
        const osc = audioCtx.createOscillator()
        const gain = audioCtx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(440, now)
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.linearRampToValueAtTime(0.25, now + 0.015)
        gain.gain.setValueAtTime(0.25, now + 0.45)
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.5)
        osc.connect(gain)
        gain.connect(targetMaster)
        osc.start(now)
        osc.stop(now + 0.52)
      }
      const pendingBridge = nativeBridgeReadyPromise
      void resumeAudioContextSync().then(() => {
        if (pendingBridge) {
          void pendingBridge.finally(scheduleTone)
        } else {
          scheduleTone()
        }
      })
    },

    resumeAudio(): Promise<AudioEngineStatus> {
      return resumeAudioContextSync()
    },

    triggerKeyNoteOn(
      noteId: string,
      pitch: number,
      velocity = 0.8,
      targetTrackId: string | null = null,
    ): void {
      const audioCtx = ensureAudioContext()
      if (!audioCtx || !auditionGain) {
        return
      }
      void resumeAudioContextSync()

      let destination: AudioNode = auditionGain
      if (targetTrackId) {
        const track = project.tracks.find((item) => item.id === targetTrackId)
        const bus = trackBuses.get(targetTrackId)
        if (track && track.kind === 'midi' && bus && isTrackAudible(track, project.tracks)) {
          destination = bus.fxInput
          liveRoutedTrackIds.add(targetTrackId)
        }
      }

      const handle = scheduleSynthNote(
        audioCtx,
        destination,
        audioCtx.currentTime,
        pitch,
        null,
        velocity,
        { voice: 'triangle', filterHz: 2600, attackSec: 0.008, releaseSec: 0.14 },
      )
      liveVoicePool.addVoice(`key:${noteId}`, handle)
    },

    triggerKeyNoteOff(noteId: string): void {
      liveVoicePool.releaseById(`key:${noteId}`, 0.1)
    },

    triggerPad(padIndex: number, velocity = 0.9): void {
      const audioCtx = ensureAudioContext()
      if (!audioCtx || !auditionGain) {
        return
      }
      void resumeAudioContextSync()
      scheduleDrumPad(audioCtx, auditionGain, audioCtx.currentTime, padIndex, velocity)
    },

    playCountInClick(isAccent: boolean): void {
      const audioCtx = ensureAudioContext()
      if (!audioCtx || !masterGain) {
        return
      }
      const targetMaster = masterGain
      const clickGen = lifecycleGen
      const pendingBridge = nativeBridgeReadyPromise
      if (pendingBridge && getNativeAudioBackend() === 'windows') {
        void pendingBridge.finally(() => {
          if (clickGen !== lifecycleGen || ctx !== audioCtx) {
            return
          }
          scheduleMetronomeClick(audioCtx, targetMaster, audioCtx.currentTime, isAccent, metronomeVolume)
        })
        return
      }
      scheduleMetronomeClick(audioCtx, targetMaster, audioCtx.currentTime, isAccent, metronomeVolume)
    },

    subscribeAutoPitchStatus(listener) {
      return autoPitchClient.subscribeStatus(listener)
    },

    subscribeNamStatus(listener) {
      namStatusListeners.add(listener)
      listener(new Map(namStatusByTrack))
      return () => {
        namStatusListeners.delete(listener)
      }
    },

    getCompressorReduction(trackId: string): number {
      const comp = trackBuses.get(trackId)?.activeBranch.comp
      if (!comp) {
        return 0
      }
      const value = comp.reduction
      return Number.isFinite(value) ? value : 0
    },

    getMasterMeterLevel(): MeterLevel {
      return readStereoMeterLevel(ctx?.state, masterMeterTap, meterScratch)
    },

    getTrackMeterLevel(trackId: string): MeterLevel {
      const bus = trackBuses.get(trackId)
      return bus ? readMonoMeterLevel(ctx?.state, bus.analyser, meterScratch) : ZERO_METER_LEVEL
    },

    dispose(): void {
      transport.dispose()
    },
  }

  return { transport, audioEngine }
}
