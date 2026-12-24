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
  AMP_CAB_Q,
  AMP_DC_BLOCK_HZ,
  AMP_HPF_HZ,
  AMP_HPF_Q,
  clampFilterHz,
  COMP_MAX_KNEE_DB,
  COMP_MAX_RATIO,
  COMP_MAX_THRESHOLD_DB,
  COMP_MIN_KNEE_DB,
  COMP_MIN_RATIO,
  COMP_MIN_THRESHOLD_DB,
  computeAmpMakeupGain,
  computeAmpPreGain,
  computeCompressorEffectiveMakeupGain,
  computeFxTopologyKey,
  createGuitarAmpCurve,
  dbToLinearGain,
  EQ_HPF_LPF_Q,
  isAmpActive,
  isCompressorActive,
  isEqActive,
  resolveTrackAmpParams,
  resolveTrackAutoPitchParams,
  resolveTrackCompressorParams,
  resolveTrackEqParams,
} from '../domain/fx.ts'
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
  PPQ,
  type AssetStorePort,
  type AudioEnginePort,
  type AudioEngineStatus,
  type AudioTransportPort,
  type LoopRange,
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
import { createAutoPitchClient } from './autoPitchClient.ts'
import {
  collectScheduledEvents,
  splitWindowSegments,
  type AudioScheduledEvent,
} from './scheduler.ts'
import {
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

interface FxBranch {
  readonly topologyKey: string
  readonly hasComp: boolean
  readonly branchGain: GainNode
  readonly eqHpf: BiquadFilterNode | null
  readonly eqLow: BiquadFilterNode | null
  readonly eqMid: BiquadFilterNode | null
  readonly eqHigh: BiquadFilterNode | null
  readonly eqLpf: BiquadFilterNode | null
  readonly comp: DynamicsCompressorNode | null
  readonly compMakeup: GainNode | null
  readonly ampDryGain: GainNode | null
  readonly ampHpf: BiquadFilterNode | null
  readonly ampPreGain: GainNode | null
  readonly ampShaper: WaveShaperNode | null
  readonly ampDcBlock: BiquadFilterNode | null
  readonly ampCab: BiquadFilterNode | null
  readonly ampMakeup: GainNode | null
  readonly ampWetGain: GainNode | null
  readonly ampOutputGain: GainNode | null
  readonly allNodes: AudioNode[]
}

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
  readonly nodes: AudioNode[]
  timerId: number
}

interface TrackBus {
  readonly fxInput: GainNode
  readonly fxOutput: GainNode
  readonly autoGain: GainNode
  readonly gain: GainNode
  readonly panner: StereoPannerNode
  activeBranch: FxBranch
  readonly drainingBranches: Set<DrainingBranch>
  lastMixKey: string
  lastFxRef: TrackFxSummary | null
  lastAutomationRef: TrackAutomation | undefined
  lastAutoPitchEnabled: boolean
  lastAutoPitchKey: string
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
  let countInEnabled = true
  let countInBeat: number | null = null
  let isRecording = false

  // AudioContext graph nodes (lazily created on first user interaction or sync)
  let ctx: AudioContext | null = null
  let masterGain: GainNode | null = null
  let masterDryGain: GainNode | null = null
  let masterChain: MasterChainNodes | null = null
  let lastMasteringRef: ProjectMasteringSettings | undefined = undefined
  let limiter: DynamicsCompressorNode | null = null
  let auditionGain: GainNode | null = null
  const trackBuses = new Map<string, TrackBus>()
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
  let probeStartAudioSec = 0
  let usingFallback = false
  let fallbackClock: TransportPort | null = null
  let fallbackUnsubFrame: (() => void) | null = null
  let fallbackUnsubSnap: (() => void) | null = null
  let lifecycleGen = 0
  let visibilityBound = false
  let stateChangeHandler: (() => void) | null = null

  const discreteListeners = new Set<() => void>()
  const frameListeners = new Set<(tick: Tick) => void>()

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

  function createFxBranch(audioCtx: AudioContext, fx: TrackFxSummary, targetOutput: AudioNode): FxBranch {
    const eqActive = isEqActive(fx)
    const compActive = isCompressorActive(fx)
    const ampActive = isAmpActive(fx)
    const topologyKey = computeFxTopologyKey(fx)
    const now = audioCtx.currentTime
    const sr = audioCtx.sampleRate

    const branchGain = audioCtx.createGain()
    branchGain.gain.setValueAtTime(1, now)
    const allNodes: AudioNode[] = [branchGain]
    let head: AudioNode = branchGain

    let eqHpf: BiquadFilterNode | null = null
    let eqLow: BiquadFilterNode | null = null
    let eqMid: BiquadFilterNode | null = null
    let eqHigh: BiquadFilterNode | null = null
    let eqLpf: BiquadFilterNode | null = null
    if (eqActive) {
      const eq = resolveTrackEqParams(fx)
      if (eq.hpfEnabled) {
        eqHpf = audioCtx.createBiquadFilter()
        eqHpf.type = 'highpass'
        eqHpf.frequency.setValueAtTime(clampFilterHz(eq.hpfHz, sr), now)
        eqHpf.Q.setValueAtTime(EQ_HPF_LPF_Q, now)
        head.connect(eqHpf)
        head = eqHpf
        allNodes.push(eqHpf)
      }

      eqLow = audioCtx.createBiquadFilter()
      eqLow.type = 'lowshelf'
      eqLow.frequency.setValueAtTime(clampFilterHz(eq.lowHz, sr), now)
      eqLow.gain.setValueAtTime(eq.lowDb, now)

      eqMid = audioCtx.createBiquadFilter()
      eqMid.type = 'peaking'
      eqMid.frequency.setValueAtTime(clampFilterHz(eq.midHz, sr), now)
      eqMid.Q.setValueAtTime(eq.midQ, now)
      eqMid.gain.setValueAtTime(eq.midDb, now)

      eqHigh = audioCtx.createBiquadFilter()
      eqHigh.type = 'highshelf'
      eqHigh.frequency.setValueAtTime(clampFilterHz(eq.highHz, sr), now)
      eqHigh.gain.setValueAtTime(eq.highDb, now)

      head.connect(eqLow)
      eqLow.connect(eqMid)
      eqMid.connect(eqHigh)
      head = eqHigh
      allNodes.push(eqLow, eqMid, eqHigh)

      if (eq.lpfEnabled) {
        eqLpf = audioCtx.createBiquadFilter()
        eqLpf.type = 'lowpass'
        eqLpf.frequency.setValueAtTime(clampFilterHz(eq.lpfHz, sr), now)
        eqLpf.Q.setValueAtTime(EQ_HPF_LPF_Q, now)
        head.connect(eqLpf)
        head = eqLpf
        allNodes.push(eqLpf)
      }
    }

    let comp: DynamicsCompressorNode | null = null
    let compMakeup: GainNode | null = null
    if (compActive) {
      const c = resolveTrackCompressorParams(fx)
      comp = audioCtx.createDynamicsCompressor()
      comp.threshold.setValueAtTime(
        Math.min(COMP_MAX_THRESHOLD_DB, Math.max(COMP_MIN_THRESHOLD_DB, c.thresholdDb)),
        now,
      )
      comp.ratio.setValueAtTime(
        Math.min(COMP_MAX_RATIO, Math.max(COMP_MIN_RATIO, c.ratio)),
        now,
      )
      comp.knee.setValueAtTime(
        Math.min(COMP_MAX_KNEE_DB, Math.max(COMP_MIN_KNEE_DB, c.kneeDb)),
        now,
      )
      comp.attack.setValueAtTime(Math.min(1, Math.max(0, c.attackMs / 1000)), now)
      comp.release.setValueAtTime(Math.min(1, Math.max(0, c.releaseMs / 1000)), now)

      compMakeup = audioCtx.createGain()
      compMakeup.gain.setValueAtTime(computeCompressorEffectiveMakeupGain(c), now)

      head.connect(comp)
      comp.connect(compMakeup)
      head = compMakeup
      allNodes.push(comp, compMakeup)
    }

    let ampDryGain: GainNode | null = null
    let ampHpf: BiquadFilterNode | null = null
    let ampPreGain: GainNode | null = null
    let ampShaper: WaveShaperNode | null = null
    let ampDcBlock: BiquadFilterNode | null = null
    let ampCab: BiquadFilterNode | null = null
    let ampMakeup: GainNode | null = null
    let ampWetGain: GainNode | null = null
    let ampOutputGain: GainNode | null = null
    if (ampActive) {
      const a = resolveTrackAmpParams(fx)
      const wetRatio = Math.min(1, Math.max(0, a.mix / 100))

      ampDryGain = audioCtx.createGain()
      ampDryGain.gain.setValueAtTime(1 - wetRatio, now)

      ampHpf = audioCtx.createBiquadFilter()
      ampHpf.type = 'highpass'
      ampHpf.frequency.setValueAtTime(clampFilterHz(AMP_HPF_HZ, sr), now)
      ampHpf.Q.setValueAtTime(AMP_HPF_Q, now)

      ampPreGain = audioCtx.createGain()
      ampPreGain.gain.setValueAtTime(computeAmpPreGain(a.drive), now)

      ampShaper = audioCtx.createWaveShaper()
      ampShaper.curve = createGuitarAmpCurve(a.drive, a.mode)
      ampShaper.oversample = '2x'

      ampDcBlock = audioCtx.createBiquadFilter()
      ampDcBlock.type = 'highpass'
      ampDcBlock.frequency.setValueAtTime(clampFilterHz(AMP_DC_BLOCK_HZ, sr), now)
      ampDcBlock.Q.setValueAtTime(AMP_HPF_Q, now)

      ampMakeup = audioCtx.createGain()
      ampMakeup.gain.setValueAtTime(computeAmpMakeupGain(a.drive), now)

      ampWetGain = audioCtx.createGain()
      ampWetGain.gain.setValueAtTime(wetRatio, now)

      ampOutputGain = audioCtx.createGain()
      ampOutputGain.gain.setValueAtTime(dbToLinearGain(a.outputGainDb), now)

      head.connect(ampDryGain)
      ampDryGain.connect(ampOutputGain)

      head.connect(ampHpf)
      ampHpf.connect(ampPreGain)
      ampPreGain.connect(ampShaper)
      ampShaper.connect(ampDcBlock)

      if (a.cabSimEnabled) {
        ampCab = audioCtx.createBiquadFilter()
        ampCab.type = 'lowpass'
        ampCab.frequency.setValueAtTime(clampFilterHz(a.toneHz, sr), now)
        ampCab.Q.setValueAtTime(AMP_CAB_Q, now)
        ampDcBlock.connect(ampCab)
        ampCab.connect(ampMakeup)
        allNodes.push(ampCab)
      } else {
        ampDcBlock.connect(ampMakeup)
      }

      ampMakeup.connect(ampWetGain)
      ampWetGain.connect(ampOutputGain)
      head = ampOutputGain
      allNodes.push(
        ampDryGain,
        ampHpf,
        ampPreGain,
        ampShaper,
        ampDcBlock,
        ampMakeup,
        ampWetGain,
        ampOutputGain,
      )
    }

    head.connect(targetOutput)

    return {
      topologyKey,
      hasComp: compActive,
      branchGain,
      eqHpf,
      eqLow,
      eqMid,
      eqHigh,
      eqLpf,
      comp,
      compMakeup,
      ampDryGain,
      ampHpf,
      ampPreGain,
      ampShaper,
      ampDcBlock,
      ampCab,
      ampMakeup,
      ampWetGain,
      ampOutputGain,
      allNodes,
    }
  }

  function updateFxBranchParams(audioCtx: AudioContext, branch: FxBranch, fx: TrackFxSummary): void {
    const now = audioCtx.currentTime
    const sr = audioCtx.sampleRate
    if (branch.eqLow && branch.eqMid && branch.eqHigh) {
      const eq = resolveTrackEqParams(fx)
      if (branch.eqHpf) {
        branch.eqHpf.frequency.setTargetAtTime(clampFilterHz(eq.hpfHz, sr), now, PARAM_TIME_CONSTANT_SEC)
      }
      branch.eqLow.frequency.setTargetAtTime(clampFilterHz(eq.lowHz, sr), now, PARAM_TIME_CONSTANT_SEC)
      branch.eqLow.gain.setTargetAtTime(eq.lowDb, now, PARAM_TIME_CONSTANT_SEC)
      branch.eqMid.frequency.setTargetAtTime(clampFilterHz(eq.midHz, sr), now, PARAM_TIME_CONSTANT_SEC)
      branch.eqMid.Q.setTargetAtTime(eq.midQ, now, PARAM_TIME_CONSTANT_SEC)
      branch.eqMid.gain.setTargetAtTime(eq.midDb, now, PARAM_TIME_CONSTANT_SEC)
      branch.eqHigh.frequency.setTargetAtTime(clampFilterHz(eq.highHz, sr), now, PARAM_TIME_CONSTANT_SEC)
      branch.eqHigh.gain.setTargetAtTime(eq.highDb, now, PARAM_TIME_CONSTANT_SEC)
      if (branch.eqLpf) {
        branch.eqLpf.frequency.setTargetAtTime(clampFilterHz(eq.lpfHz, sr), now, PARAM_TIME_CONSTANT_SEC)
      }
    }
    if (branch.comp && branch.compMakeup) {
      const c = resolveTrackCompressorParams(fx)
      branch.comp.threshold.setTargetAtTime(
        Math.min(COMP_MAX_THRESHOLD_DB, Math.max(COMP_MIN_THRESHOLD_DB, c.thresholdDb)),
        now,
        PARAM_TIME_CONSTANT_SEC,
      )
      branch.comp.ratio.setTargetAtTime(
        Math.min(COMP_MAX_RATIO, Math.max(COMP_MIN_RATIO, c.ratio)),
        now,
        PARAM_TIME_CONSTANT_SEC,
      )
      branch.comp.knee.setTargetAtTime(
        Math.min(COMP_MAX_KNEE_DB, Math.max(COMP_MIN_KNEE_DB, c.kneeDb)),
        now,
        PARAM_TIME_CONSTANT_SEC,
      )
      branch.comp.attack.setTargetAtTime(
        Math.min(1, Math.max(0, c.attackMs / 1000)),
        now,
        PARAM_TIME_CONSTANT_SEC,
      )
      branch.comp.release.setTargetAtTime(
        Math.min(1, Math.max(0, c.releaseMs / 1000)),
        now,
        PARAM_TIME_CONSTANT_SEC,
      )
      branch.compMakeup.gain.setTargetAtTime(
        computeCompressorEffectiveMakeupGain(c),
        now,
        PARAM_TIME_CONSTANT_SEC,
      )
    }
    if (
      branch.ampPreGain &&
      branch.ampShaper &&
      branch.ampMakeup &&
      branch.ampDryGain &&
      branch.ampWetGain &&
      branch.ampOutputGain
    ) {
      const a = resolveTrackAmpParams(fx)
      const wetRatio = Math.min(1, Math.max(0, a.mix / 100))
      branch.ampPreGain.gain.setTargetAtTime(computeAmpPreGain(a.drive), now, PARAM_TIME_CONSTANT_SEC)
      branch.ampShaper.curve = createGuitarAmpCurve(a.drive, a.mode)
      if (branch.ampCab) {
        branch.ampCab.frequency.setTargetAtTime(
          clampFilterHz(a.toneHz, sr),
          now,
          PARAM_TIME_CONSTANT_SEC,
        )
      }
      branch.ampMakeup.gain.setTargetAtTime(
        computeAmpMakeupGain(a.drive),
        now,
        PARAM_TIME_CONSTANT_SEC,
      )
      branch.ampDryGain.gain.setTargetAtTime(1 - wetRatio, now, PARAM_TIME_CONSTANT_SEC)
      branch.ampWetGain.gain.setTargetAtTime(wetRatio, now, PARAM_TIME_CONSTANT_SEC)
      branch.ampOutputGain.gain.setTargetAtTime(
        dbToLinearGain(a.outputGainDb),
        now,
        PARAM_TIME_CONSTANT_SEC,
      )
    }
  }

  function syncTrackBusFx(audioCtx: AudioContext, bus: TrackBus, fx: TrackFxSummary): void {
    if (bus.lastFxRef === fx) {
      return
    }
    bus.lastFxRef = fx
    const nextTopologyKey = computeFxTopologyKey(fx)
    if (nextTopologyKey === bus.activeBranch.topologyKey) {
      updateFxBranchParams(audioCtx, bus.activeBranch, fx)
      return
    }

    // Ping-pong shadow branch switch to avoid clicks and comb filtering across comp latency (~6ms)
    const now = audioCtx.currentTime
    const oldBranch = bus.activeBranch
    const newBranch = createFxBranch(audioCtx, fx, bus.fxOutput)
    const compChanged = oldBranch.hasComp !== newBranch.hasComp

    bus.fxInput.connect(newBranch.branchGain)
    oldBranch.branchGain.gain.cancelScheduledValues(now)
    oldBranch.branchGain.gain.setValueAtTime(Math.max(0, oldBranch.branchGain.gain.value), now)
    newBranch.branchGain.gain.cancelScheduledValues(now)
    newBranch.branchGain.gain.setValueAtTime(0, now)

    if (compChanged) {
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
    const draining: DrainingBranch = {
      nodes: oldBranch.allNodes,
      timerId: 0,
    }
    draining.timerId = globalThis.setTimeout(() => {
      bus.drainingBranches.delete(draining)
      try {
        bus.fxInput.disconnect(oldBranch.branchGain)
      } catch {
        // ignore
      }
      disconnectNodes(draining.nodes)
    }, FX_DRAIN_MS)
    bus.drainingBranches.add(draining)
  }

  function disposeTrackBus(bus: TrackBus): void {
    for (const draining of bus.drainingBranches) {
      globalThis.clearTimeout(draining.timerId)
      disconnectNodes(draining.nodes)
    }
    bus.drainingBranches.clear()
    disconnectNodes(bus.activeBranch.allNodes)
    disconnectNodes([bus.fxInput, bus.fxOutput, bus.autoGain, bus.gain, bus.panner])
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

      const newGain = audioCtx.createGain()
      newGain.gain.setValueAtTime(0, startWhen)
      newGain.gain.linearRampToValueAtTime(1, startWhen + HOTSWAP_FADE_SEC)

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
        endAudioSec: startWhen + playDurSec,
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

  function applyTrackBusParams(audioCtx: AudioContext, targetProject: Project): void {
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
        const fxOutput = audioCtx.createGain()
        const autoGain = audioCtx.createGain()
        const gain = audioCtx.createGain()
        const panner = audioCtx.createStereoPanner()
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

        const activeBranch = createFxBranch(audioCtx, track.fx, fxOutput)
        fxInput.connect(activeBranch.branchGain)
        fxOutput.connect(autoGain)
        autoGain.connect(gain)
        gain.connect(panner)
        panner.connect(masterGain)

        bus = {
          fxInput,
          fxOutput,
          autoGain,
          gain,
          panner,
          activeBranch,
          drainingBranches: new Set(),
          lastMixKey: mixKey,
          lastFxRef: track.fx,
          lastAutomationRef: track.automation,
          lastAutoPitchEnabled: false,
          lastAutoPitchKey: '',
        }
        trackBuses.set(track.id, bus)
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
        syncTrackBusFx(audioCtx, bus, track.fx)
      }
      syncTrackAutoPitch(audioCtx, track)
    }
    for (const [trackId, bus] of trackBuses.entries()) {
      if (!activeIds.has(trackId)) {
        if (liveRoutedTrackIds.has(trackId)) {
          liveVoicePool.stopAll(CANCEL_FADE_SEC)
          liveRoutedTrackIds.delete(trackId)
        }
        autoPitchClient.cancelTrack(trackId)
        disposeTrackBus(bus)
        trackBuses.delete(trackId)
      }
    }
  }

  function syncMasterChain(
    audioCtx: AudioContext,
    mastering: ProjectMasteringSettings | undefined,
  ): void {
    if (!masterGain || !masterDryGain || !limiter) {
      return
    }
    if (lastMasteringRef === mastering && (masterChain !== null || !mastering?.enabled)) {
      return
    }
    lastMasteringRef = mastering
    const now = audioCtx.currentTime
    const enabled = mastering?.enabled === true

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
      wetGain.connect(limiter)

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

  function ensureAudioContext(): AudioContext | null {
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
      const created = new AudioCtx()
      const nextMaster = created.createGain()
      nextMaster.gain.value = 0.9

      const nextMasterDry = created.createGain()
      nextMasterDry.gain.setValueAtTime(1, created.currentTime)

      const nextLimiter = created.createDynamicsCompressor()
      nextLimiter.threshold.setValueAtTime(-1, created.currentTime)
      nextLimiter.knee.setValueAtTime(6, created.currentTime)
      nextLimiter.ratio.setValueAtTime(20, created.currentTime)
      nextLimiter.attack.setValueAtTime(0.003, created.currentTime)
      nextLimiter.release.setValueAtTime(0.1, created.currentTime)

      const nextAudition = created.createGain()
      nextAudition.gain.value = 0.85

      nextAudition.connect(nextMaster)
      nextMaster.connect(nextMasterDry)
      nextMasterDry.connect(nextLimiter)
      nextLimiter.connect(created.destination)

      ctx = created
      masterGain = nextMaster
      masterDryGain = nextMasterDry
      masterChain = null
      lastMasteringRef = undefined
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
        clipGain.gain.setValueAtTime(1.0, startWhen)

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
          scheduleMetronomeClick(ctx, masterGain, whenAudioSec, event.isAccent)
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
    if (usingFallback && fallbackClock) {
      anchorTick = fallbackClock.getCurrentTick()
      fallbackClock.pause()
      phase = 'idle'
      emitFrame(anchorTick)
      emitSnapshot()
      return
    }
    if (ctx && isPlayingState()) {
      anchorTick = computeAudioLiveTick(ctx.currentTime).tick
    }
    phase = 'idle'
    stopAudioTimers()
    cancelActiveSources()
    reanchorAllAutomation(anchorTick)
    emitFrame(anchorTick)
    emitSnapshot()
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
              if (isPlayingState()) {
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
      if (!isPlayingState() || !ctx) {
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
      emitSnapshot()
      emitFrame(anchorTick)
      startAudioLoops()
    },

    pause(): void {
      if (!isPlayingState()) {
        return
      }
      pauseInternal()
    },

    stop(): void {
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
      } else if (isPlayingState() && ctx) {
        const rebased = rebaseAudioAnchor(anchorTick, anchorAudioSec, ctx.currentTime, bpm)
        anchorTick = isRecording ? rebased.anchorTick : wrapLoopTick(rebased.anchorTick, loop)
        anchorAudioSec = rebased.anchorAudioSec
        lastSchedulerAudioSec = ctx.currentTime
        scheduledOffsetTicks = 0
        cancelActiveSources()
        reanchorAllAutomation(anchorTick)
      }
      bpm = clamped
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
        if (isPlayingState()) {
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
      stopAudioTimers()
      cancelActiveSources()
      liveVoicePool.stopAll(CANCEL_FADE_SEC)
      liveRoutedTrackIds.clear()
      teardownFallback()
      autoPitchClient.dispose()
      for (const bus of trackBuses.values()) {
        disposeTrackBus(bus)
      }
      trackBuses.clear()
      if (visibilityBound && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange)
        visibilityBound = false
      }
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
          limiter?.disconnect()
          auditionGain?.disconnect()
        } catch {
          // ignore
        }
        void ctx.close().catch(() => {
          // ignore close errors
        })
        ctx = null
        masterGain = null
        masterDryGain = null
        masterChain = null
        lastMasteringRef = undefined
        limiter = null
        auditionGain = null
      }
      trackBuses.clear()
      preloadedAssets.clear()
      missingLoggedAssets.clear()
      discreteListeners.clear()
      frameListeners.clear()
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

  const audioEngine: AudioEnginePort = {
    syncProject(nextProject: Project): void {
      project = nextProject
      if (ctx) {
        applyTrackBusParams(ctx, nextProject)
        syncMasterChain(ctx, nextProject.mastering)
        preloadAudioAssets(nextProject)
      }
    },

    getAudioContext(): AudioContext | null {
      return ctx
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
      scheduleMetronomeClick(audioCtx, masterGain, audioCtx.currentTime, isAccent)
    },

    subscribeAutoPitchStatus(listener) {
      return autoPitchClient.subscribeStatus(listener)
    },

    getCompressorReduction(trackId: string): number {
      const comp = trackBuses.get(trackId)?.activeBranch.comp
      if (!comp) {
        return 0
      }
      const value = comp.reduction
      return Number.isFinite(value) ? value : 0
    },

    dispose(): void {
      transport.dispose()
    },
  }

  return { transport, audioEngine }
}
