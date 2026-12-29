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
  resolveTrackCompressorParams,
  resolveTrackEqParams,
} from '../domain/fx.ts'
import {
  AMP_MODEL_PROFILES,
  CABINET_SPECS,
  createAmpModelCurve,
  generateCabinetIrSamples,
  generateReverbIrSamples,
  isAutoWahActive,
  isChorusActive,
  isDelayActive,
  isFlangerActive,
  isNoiseGateActive,
  isPhaserActive,
  isReverbActive,
  isTremoloActive,
  resolveTrackAutoWahParams,
  resolveTrackChorusParams,
  resolveTrackDelayParams,
  resolveTrackFlangerParams,
  resolveTrackNoiseGateParams,
  resolveTrackPhaserParams,
  resolveTrackReverbParams,
  resolveTrackTremoloParams,
  syncDivisionToHz,
  syncDivisionToSeconds,
} from '../domain/fxExtended.ts'
import type { CabinetModel, ReverbMode, TrackFxSummary } from '../types/studio.ts'
import type { NamNodeHandle } from './namRuntime.ts'

export const FX_DYNAMICS_WORKLET_URL = '/worklets/fx-dynamics-processor.js'
export const NOISE_GATE_PROCESSOR_NAME = 'studiofork-noise-gate-processor'
export const AUTOWAH_PROCESSOR_NAME = 'studiofork-autowah-processor'

const MAX_IR_CACHE_PER_CONTEXT = 32
const workletLoadedContexts = new WeakSet<BaseAudioContext>()
const workletLoadingPromises = new WeakMap<BaseAudioContext, Promise<boolean>>()
const irBufferCache = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>()

export function isFxDynamicsWorkletReady(ctx: BaseAudioContext): boolean {
  return workletLoadedContexts.has(ctx)
}

export function ensureFxDynamicsWorklet(ctx: BaseAudioContext): Promise<boolean> {
  if (workletLoadedContexts.has(ctx)) {
    return Promise.resolve(true)
  }
  const pending = workletLoadingPromises.get(ctx)
  if (pending) {
    return pending
  }
  if (!ctx.audioWorklet || typeof ctx.audioWorklet.addModule !== 'function') {
    return Promise.resolve(false)
  }
  const promise = ctx.audioWorklet
    .addModule(FX_DYNAMICS_WORKLET_URL)
    .then(() => {
      workletLoadedContexts.add(ctx)
      workletLoadingPromises.delete(ctx)
      return true
    })
    .catch((error) => {
      console.warn('[audio]', { event: 'fx-worklet-load-failed', error: String(error) })
      workletLoadingPromises.delete(ctx)
      return false
    })
  workletLoadingPromises.set(ctx, promise)
  return promise
}

function getContextIrCache(ctx: BaseAudioContext): Map<string, AudioBuffer> {
  let map = irBufferCache.get(ctx)
  if (!map) {
    map = new Map()
    irBufferCache.set(ctx, map)
  }
  return map
}

function cacheIrBuffer(ctx: BaseAudioContext, key: string, buffer: AudioBuffer): AudioBuffer {
  const map = getContextIrCache(ctx)
  if (map.has(key)) {
    map.delete(key)
  } else if (map.size >= MAX_IR_CACHE_PER_CONTEXT) {
    const oldest = map.keys().next().value
    if (oldest !== undefined) {
      map.delete(oldest)
    }
  }
  map.set(key, buffer)
  return buffer
}

function getCabinetIrBuffer(ctx: BaseAudioContext, model: CabinetModel): AudioBuffer | null {
  if (model === 'off' || model === 'custom_ir') {
    return null
  }
  const key = `cab:${model}:${ctx.sampleRate}`
  const map = getContextIrCache(ctx)
  const cached = map.get(key)
  if (cached) {
    // Refresh LRU order
    map.delete(key)
    map.set(key, cached)
    return cached
  }
  const samples = generateCabinetIrSamples(model, ctx.sampleRate)
  if (samples.length === 0) {
    return null
  }
  const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate)
  buffer.copyToChannel(samples, 0)
  return cacheIrBuffer(ctx, key, buffer)
}

export function getCachedCustomIrBuffer(
  ctx: BaseAudioContext,
  customIrId: string,
): AudioBuffer | null {
  const key = `custom-ir:${customIrId}:${ctx.sampleRate}`
  const map = getContextIrCache(ctx)
  const cached = map.get(key)
  if (cached) {
    map.delete(key)
    map.set(key, cached)
    return cached
  }
  return null
}

export async function decodeAndCacheCustomIr(
  ctx: BaseAudioContext,
  customIrId: string,
  rawData: ArrayBuffer,
): Promise<AudioBuffer | null> {
  const existing = getCachedCustomIrBuffer(ctx, customIrId)
  if (existing) {
    return existing
  }
  try {
    const decoded = await ctx.decodeAudioData(rawData.slice(0))
    const key = `custom-ir:${customIrId}:${ctx.sampleRate}`
    return cacheIrBuffer(ctx, key, decoded)
  } catch (error) {
    console.warn('[audio]', {
      event: 'custom-ir-decode-failed',
      customIrId,
      error: String(error),
    })
    return null
  }
}

function getReverbIrBuffer(
  ctx: BaseAudioContext,
  mode: ReverbMode,
  decaySec: number,
  dampingHz: number,
): AudioBuffer {
  const qDecay = Math.round(decaySec * 20) / 20
  const qDamp = Math.round(dampingHz / 50) * 50
  const key = `rev:${mode}:${qDecay}:${qDamp}:${ctx.sampleRate}`
  const map = getContextIrCache(ctx)
  const cached = map.get(key)
  if (cached) {
    map.delete(key)
    map.set(key, cached)
    return cached
  }
  const { left, right } = generateReverbIrSamples(mode, qDecay, qDamp, ctx.sampleRate)
  const buffer = ctx.createBuffer(2, left.length, ctx.sampleRate)
  buffer.copyToChannel(left, 0)
  buffer.copyToChannel(right, 1)
  return cacheIrBuffer(ctx, key, buffer)
}

function setParam(
  param: AudioParam,
  value: number,
  now: number,
  timeConstantSec: number,
): void {
  if (timeConstantSec > 0) {
    param.setTargetAtTime(value, now, timeConstantSec)
  } else {
    param.setValueAtTime(value, now)
  }
}

export interface BuildTrackFxChainOptions {
  readonly startTime?: number
  readonly customCabinetIrBuffer?: AudioBuffer | null
  readonly namNodeHandle?: NamNodeHandle | null
  readonly lowLatency?: boolean
}

export interface FxChainHandle {
  readonly topologyKey: string
  readonly hasComp: boolean
  readonly hasWorklet: boolean
  readonly namNodeHandle: NamNodeHandle | null
  readonly namAssetId: string | null
  readonly hasCustomIr: boolean
  readonly customIrId: string | null
  readonly branchGain: GainNode
  readonly comp: DynamicsCompressorNode | null
  readonly allNodes: AudioNode[]
  readonly oscillators: OscillatorNode[]
  // Internal updatable node handles
  readonly noiseGateNode: AudioWorkletNode | null
  readonly autoWahNode: AudioWorkletNode | null
  readonly compMakeup: GainNode | null
  readonly ampDryGain: GainNode | null
  readonly ampHpf: BiquadFilterNode | null
  readonly ampMidContour: BiquadFilterNode | null
  readonly ampPreGain: GainNode | null
  readonly ampShaper: WaveShaperNode | null
  readonly ampBass: BiquadFilterNode | null
  readonly ampMid: BiquadFilterNode | null
  readonly ampTreble: BiquadFilterNode | null
  readonly ampCabConvolver: ConvolverNode | null
  readonly ampCabLpf: BiquadFilterNode | null
  readonly ampMakeup: GainNode | null
  readonly ampWetGain: GainNode | null
  readonly ampOutputGain: GainNode | null
  readonly eqHpf: BiquadFilterNode | null
  readonly eqLow: BiquadFilterNode | null
  readonly eqMid: BiquadFilterNode | null
  readonly eqHigh: BiquadFilterNode | null
  readonly eqLpf: BiquadFilterNode | null
  readonly phaserFilters: readonly BiquadFilterNode[]
  readonly phaserLfo: OscillatorNode | null
  readonly phaserLfoDepth: GainNode | null
  readonly phaserFeedback: GainNode | null
  readonly phaserDry: GainNode | null
  readonly phaserWet: GainNode | null
  readonly flangerDelay: DelayNode | null
  readonly flangerLfo: OscillatorNode | null
  readonly flangerLfoDepth: GainNode | null
  readonly flangerFeedback: GainNode | null
  readonly flangerDry: GainNode | null
  readonly flangerWet: GainNode | null
  readonly chorusDelayL: DelayNode | null
  readonly chorusDelayR: DelayNode | null
  readonly chorusLfo: OscillatorNode | null
  readonly chorusDepthL: GainNode | null
  readonly chorusDepthR: GainNode | null
  readonly chorusDry: GainNode | null
  readonly chorusWet: GainNode | null
  readonly tremGain: GainNode | null
  readonly tremLfo: OscillatorNode | null
  readonly tremDepthGain: GainNode | null
  readonly tremPan: StereoPannerNode | null
  readonly tremPanDepth: GainNode | null
  readonly delayNodeL: DelayNode | null
  readonly delayNodeR: DelayNode | null
  readonly delayFeedbackL: GainNode | null
  readonly delayFeedbackR: GainNode | null
  readonly delayToneL: BiquadFilterNode | null
  readonly delayToneR: BiquadFilterNode | null
  readonly delayDry: GainNode | null
  readonly delayWet: GainNode | null
  readonly delayPingPong: boolean
  readonly reverbPreDelay: DelayNode | null
  readonly reverbConvolver: ConvolverNode | null
  readonly reverbDry: GainNode | null
  readonly reverbWet: GainNode | null
  lastReverbIrKey: string
}

export function disposeFxChain(handle: FxChainHandle): void {
  for (const osc of handle.oscillators) {
    try {
      osc.stop()
    } catch {
      // ignore already stopped oscillator
    }
  }
  if (handle.namNodeHandle) {
    handle.namNodeHandle.dispose()
  }
  for (const node of handle.allNodes) {
    try {
      node.disconnect()
    } catch {
      // ignore already disconnected node
    }
  }
}

/**
 * Unified lazy FX chain builder shared identically between live WebAudio playback and OfflineAudioContext export.
 * Chain order:
 * Input -> Noise Gate -> Auto-Wah -> Compressor -> Amp -> Parametric EQ -> Phaser -> Flanger -> Chorus -> Tremolo -> Delay -> Reverb -> Output
 */
export function buildTrackFxChain(
  ctx: BaseAudioContext,
  fx: TrackFxSummary,
  bpm: number,
  targetOutput: AudioNode,
  options: BuildTrackFxChainOptions = {},
): FxChainHandle {
  const now = options.startTime ?? ctx.currentTime
  const sr = ctx.sampleRate
  const topologyKey = computeFxTopologyKey(fx)
  const workletReady = isFxDynamicsWorkletReady(ctx) && typeof AudioWorkletNode === 'function'

  const branchGain = ctx.createGain()
  branchGain.gain.setValueAtTime(1, now)
  const allNodes: AudioNode[] = [branchGain]
  const oscillators: OscillatorNode[] = []
  let head: AudioNode = branchGain
  let hasWorklet = false

  // 1. Noise Gate (AudioWorklet, safe bypass fallback)
  let noiseGateNode: AudioWorkletNode | null = null
  if (isNoiseGateActive(fx) && workletReady) {
    try {
      const ng = resolveTrackNoiseGateParams(fx)
      noiseGateNode = new AudioWorkletNode(ctx, NOISE_GATE_PROCESSOR_NAME, {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
      })
      noiseGateNode.parameters.get('thresholdDb')?.setValueAtTime(ng.thresholdDb, now)
      noiseGateNode.parameters.get('attackMs')?.setValueAtTime(ng.attackMs, now)
      noiseGateNode.parameters.get('holdMs')?.setValueAtTime(ng.holdMs, now)
      noiseGateNode.parameters.get('releaseMs')?.setValueAtTime(ng.releaseMs, now)
      noiseGateNode.parameters.get('rangeDb')?.setValueAtTime(ng.rangeDb, now)
      head.connect(noiseGateNode)
      head = noiseGateNode
      allNodes.push(noiseGateNode)
      hasWorklet = true
    } catch {
      noiseGateNode = null
    }
  }

  // 2. Auto-Wah (AudioWorklet SVF, safe bypass fallback)
  let autoWahNode: AudioWorkletNode | null = null
  if (isAutoWahActive(fx) && workletReady) {
    try {
      const aw = resolveTrackAutoWahParams(fx)
      autoWahNode = new AudioWorkletNode(ctx, AUTOWAH_PROCESSOR_NAME, {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
      })
      autoWahNode.parameters.get('sensitivity')?.setValueAtTime(aw.sensitivity, now)
      autoWahNode.parameters.get('baseHz')?.setValueAtTime(aw.baseHz, now)
      autoWahNode.parameters.get('maxHz')?.setValueAtTime(aw.maxHz, now)
      autoWahNode.parameters.get('q')?.setValueAtTime(aw.q, now)
      autoWahNode.parameters.get('attackMs')?.setValueAtTime(aw.attackMs, now)
      autoWahNode.parameters.get('releaseMs')?.setValueAtTime(aw.releaseMs, now)
      autoWahNode.parameters.get('mix')?.setValueAtTime(aw.mix, now)
      head.connect(autoWahNode)
      head = autoWahNode
      allNodes.push(autoWahNode)
      hasWorklet = true
    } catch {
      autoWahNode = null
    }
  }

  // 3. Compressor (bypassed in low-latency live monitor mode to avoid 6ms lookahead)
  const compActive = isCompressorActive(fx) && !options.lowLatency
  let comp: DynamicsCompressorNode | null = null
  let compMakeup: GainNode | null = null
  if (compActive) {
    const c = resolveTrackCompressorParams(fx)
    comp = ctx.createDynamicsCompressor()
    comp.threshold.setValueAtTime(
      Math.min(COMP_MAX_THRESHOLD_DB, Math.max(COMP_MIN_THRESHOLD_DB, c.thresholdDb)),
      now,
    )
    comp.ratio.setValueAtTime(Math.min(COMP_MAX_RATIO, Math.max(COMP_MIN_RATIO, c.ratio)), now)
    comp.knee.setValueAtTime(Math.min(COMP_MAX_KNEE_DB, Math.max(COMP_MIN_KNEE_DB, c.kneeDb)), now)
    comp.attack.setValueAtTime(Math.min(1, Math.max(0, c.attackMs / 1000)), now)
    comp.release.setValueAtTime(Math.min(1, Math.max(0, c.releaseMs / 1000)), now)

    compMakeup = ctx.createGain()
    compMakeup.gain.setValueAtTime(computeCompressorEffectiveMakeupGain(c), now)

    head.connect(comp)
    comp.connect(compMakeup)
    head = compMakeup
    allNodes.push(comp, compMakeup)
  }

  // 4. Amp (8 Built-in Models + NAM Custom AudioWorklet + 3-Band Tone Stack + ConvolverNode Cab/Custom IR)
  let ampDryGain: GainNode | null = null
  let ampHpf: BiquadFilterNode | null = null
  let ampMidContour: BiquadFilterNode | null = null
  let ampPreGain: GainNode | null = null
  let ampShaper: WaveShaperNode | null = null
  let ampBass: BiquadFilterNode | null = null
  let ampMid: BiquadFilterNode | null = null
  let ampTreble: BiquadFilterNode | null = null
  let ampCabConvolver: ConvolverNode | null = null
  let ampCabLpf: BiquadFilterNode | null = null
  let ampMakeup: GainNode | null = null
  let ampWetGain: GainNode | null = null
  let ampOutputGain: GainNode | null = null
  let activeNamHandle: NamNodeHandle | null = null
  let activeNamAssetId: string | null = null
  let hasCustomIr = false
  let activeCustomIrId: string | null = null
  if (isAmpActive(fx)) {
    const a = resolveTrackAmpParams(fx)
    const useNam = a.ampModel === 'nam_custom' && Boolean(options.namNodeHandle)
    const effectiveAmpModel =
      a.ampModel === 'nam_custom' && !useNam ? 'british_plexi' : a.ampModel
    const profile = effectiveAmpModel ? AMP_MODEL_PROFILES[effectiveAmpModel] : null
    const wetRatio = Math.min(1, Math.max(0, a.mix / 100))

    ampDryGain = ctx.createGain()
    ampDryGain.gain.setValueAtTime(1 - wetRatio, now)

    ampPreGain = ctx.createGain()
    ampPreGain.gain.setValueAtTime(
      useNam
        ? computeAmpPreGain(a.drive)
        : computeAmpPreGain(a.drive) * (profile ? profile.preGainScale : 1),
      now,
    )

    const ampDcBlock = ctx.createBiquadFilter()
    ampDcBlock.type = 'highpass'
    ampDcBlock.frequency.setValueAtTime(clampFilterHz(AMP_DC_BLOCK_HZ, sr), now)
    ampDcBlock.Q.setValueAtTime(AMP_HPF_Q, now)

    // 3-Band Amp Tone Stack
    ampBass = ctx.createBiquadFilter()
    ampBass.type = 'lowshelf'
    ampBass.frequency.setValueAtTime(clampFilterHz(120, sr), now)
    ampBass.gain.setValueAtTime(a.bassDb, now)

    ampMid = ctx.createBiquadFilter()
    ampMid.type = 'peaking'
    ampMid.frequency.setValueAtTime(clampFilterHz(750, sr), now)
    ampMid.Q.setValueAtTime(0.9, now)
    ampMid.gain.setValueAtTime(a.midDb, now)

    ampTreble = ctx.createBiquadFilter()
    ampTreble.type = 'highshelf'
    ampTreble.frequency.setValueAtTime(clampFilterHz(3200, sr), now)
    ampTreble.gain.setValueAtTime(a.trebleDb, now)

    ampMakeup = ctx.createGain()
    ampMakeup.gain.setValueAtTime(
      useNam
        ? 1
        : computeAmpMakeupGain(a.drive) * (profile ? dbToLinearGain(profile.makeupDb) : 1),
      now,
    )

    ampWetGain = ctx.createGain()
    ampWetGain.gain.setValueAtTime(wetRatio, now)

    ampOutputGain = ctx.createGain()
    ampOutputGain.gain.setValueAtTime(dbToLinearGain(a.outputGainDb), now)

    head.connect(ampDryGain)
    ampDryGain.connect(ampOutputGain)

    if (useNam && options.namNodeHandle) {
      activeNamHandle = options.namNodeHandle
      activeNamAssetId = options.namNodeHandle.assetId
      head.connect(ampPreGain)
      ampPreGain.connect(activeNamHandle.audioNode)
      activeNamHandle.audioNode.connect(ampDcBlock)
      allNodes.push(activeNamHandle.audioNode)
    } else {
      ampHpf = ctx.createBiquadFilter()
      ampHpf.type = 'highpass'
      ampHpf.frequency.setValueAtTime(clampFilterHz(profile ? profile.hpfHz : AMP_HPF_HZ, sr), now)
      ampHpf.Q.setValueAtTime(AMP_HPF_Q, now)

      ampMidContour = ctx.createBiquadFilter()
      ampMidContour.type = 'peaking'
      ampMidContour.frequency.setValueAtTime(
        clampFilterHz(profile ? profile.midContourHz : 1000, sr),
        now,
      )
      ampMidContour.Q.setValueAtTime(profile ? profile.midContourQ : 1.0, now)
      ampMidContour.gain.setValueAtTime(profile ? profile.midContourDb : 0, now)

      ampShaper = ctx.createWaveShaper()
      ampShaper.curve = effectiveAmpModel
        ? createAmpModelCurve(a.drive, effectiveAmpModel)
        : createGuitarAmpCurve(a.drive, a.mode)
      ampShaper.oversample = options.lowLatency ? 'none' : '2x'

      head.connect(ampHpf)
      ampHpf.connect(ampMidContour)
      ampMidContour.connect(ampPreGain)
      ampPreGain.connect(ampShaper)
      ampShaper.connect(ampDcBlock)
      allNodes.push(ampHpf, ampMidContour, ampShaper)
    }

    ampDcBlock.connect(ampBass)
    ampBass.connect(ampMid)
    ampMid.connect(ampTreble)

    let ampPost: AudioNode = ampTreble
    if (a.cabSimEnabled) {
      if (
        options.lowLatency === true &&
        a.cabinetModel !== 'off' &&
        a.cabinetModel !== 'custom_ir'
      ) {
        // Invariant: cabinetModel changes mutate computeFxTopologyKey(fx) and trigger a full branch rebuild, so these local IIR nodes are safely recreated.
        const spec = CABINET_SPECS[a.cabinetModel]
        const cabHpf = ctx.createBiquadFilter()
        cabHpf.type = 'highpass'
        cabHpf.frequency.setValueAtTime(clampFilterHz(spec.hpfHz, sr), now)
        cabHpf.Q.setValueAtTime(0.707, now)

        const cabRes = ctx.createBiquadFilter()
        cabRes.type = 'peaking'
        cabRes.frequency.setValueAtTime(clampFilterHz(spec.resHz, sr), now)
        cabRes.Q.setValueAtTime(spec.resQ, now)
        cabRes.gain.setValueAtTime(spec.resDb, now)

        const cabMid = ctx.createBiquadFilter()
        cabMid.type = 'peaking'
        cabMid.frequency.setValueAtTime(clampFilterHz(spec.midHz, sr), now)
        cabMid.Q.setValueAtTime(spec.midQ, now)
        cabMid.gain.setValueAtTime(spec.midDb, now)

        const cabNotch = ctx.createBiquadFilter()
        cabNotch.type = 'peaking'
        cabNotch.frequency.setValueAtTime(clampFilterHz(spec.notchHz, sr), now)
        cabNotch.Q.setValueAtTime(2.5, now)
        cabNotch.gain.setValueAtTime(spec.notchDb, now)

        const cabLpf = ctx.createBiquadFilter()
        cabLpf.type = 'lowpass'
        cabLpf.frequency.setValueAtTime(clampFilterHz(spec.lpfHz, sr), now)
        cabLpf.Q.setValueAtTime(spec.lpfQ, now)

        const cabLevel = ctx.createGain()
        cabLevel.gain.setValueAtTime(0.68, now)

        ampPost.connect(cabHpf)
        cabHpf.connect(cabRes)
        cabRes.connect(cabMid)
        cabMid.connect(cabNotch)
        cabNotch.connect(cabLpf)
        cabLpf.connect(cabLevel)
        ampPost = cabLevel
        allNodes.push(cabHpf, cabRes, cabMid, cabNotch, cabLpf, cabLevel)
      } else {
        let cabIr: AudioBuffer | null = null
        if (a.cabinetModel === 'custom_ir') {
          if (options.customCabinetIrBuffer) {
            cabIr = options.customCabinetIrBuffer
            hasCustomIr = true
            activeCustomIrId = a.customIrId
          } else {
            // Safe fallback to built-in 4x12 V30 while custom IR is loading or missing
            cabIr = getCabinetIrBuffer(ctx, '4x12_v30')
          }
        } else {
          cabIr = getCabinetIrBuffer(ctx, a.cabinetModel)
        }
        if (cabIr) {
          ampCabConvolver = ctx.createConvolver()
          ampCabConvolver.normalize = false
          ampCabConvolver.buffer = cabIr
          ampPost.connect(ampCabConvolver)
          ampPost = ampCabConvolver
          allNodes.push(ampCabConvolver)
        }
      }
      ampCabLpf = ctx.createBiquadFilter()
      ampCabLpf.type = 'lowpass'
      ampCabLpf.frequency.setValueAtTime(clampFilterHz(a.toneHz, sr), now)
      ampCabLpf.Q.setValueAtTime(AMP_CAB_Q, now)
      ampPost.connect(ampCabLpf)
      ampPost = ampCabLpf
      allNodes.push(ampCabLpf)
    }

    ampPost.connect(ampMakeup)
    ampMakeup.connect(ampWetGain)
    ampWetGain.connect(ampOutputGain)
    head = ampOutputGain

    allNodes.push(
      ampDryGain,
      ampPreGain,
      ampDcBlock,
      ampBass,
      ampMid,
      ampTreble,
      ampMakeup,
      ampWetGain,
      ampOutputGain,
    )
  }

  // 5. Parametric EQ
  let eqHpf: BiquadFilterNode | null = null
  let eqLow: BiquadFilterNode | null = null
  let eqMid: BiquadFilterNode | null = null
  let eqHigh: BiquadFilterNode | null = null
  let eqLpf: BiquadFilterNode | null = null
  if (isEqActive(fx)) {
    const eq = resolveTrackEqParams(fx)
    if (eq.hpfEnabled) {
      eqHpf = ctx.createBiquadFilter()
      eqHpf.type = 'highpass'
      eqHpf.frequency.setValueAtTime(clampFilterHz(eq.hpfHz, sr), now)
      eqHpf.Q.setValueAtTime(EQ_HPF_LPF_Q, now)
      head.connect(eqHpf)
      head = eqHpf
      allNodes.push(eqHpf)
    }

    eqLow = ctx.createBiquadFilter()
    eqLow.type = 'lowshelf'
    eqLow.frequency.setValueAtTime(clampFilterHz(eq.lowHz, sr), now)
    eqLow.gain.setValueAtTime(eq.lowDb, now)

    eqMid = ctx.createBiquadFilter()
    eqMid.type = 'peaking'
    eqMid.frequency.setValueAtTime(clampFilterHz(eq.midHz, sr), now)
    eqMid.Q.setValueAtTime(eq.midQ, now)
    eqMid.gain.setValueAtTime(eq.midDb, now)

    eqHigh = ctx.createBiquadFilter()
    eqHigh.type = 'highshelf'
    eqHigh.frequency.setValueAtTime(clampFilterHz(eq.highHz, sr), now)
    eqHigh.gain.setValueAtTime(eq.highDb, now)

    head.connect(eqLow)
    eqLow.connect(eqMid)
    eqMid.connect(eqHigh)
    head = eqHigh
    allNodes.push(eqLow, eqMid, eqHigh)

    if (eq.lpfEnabled) {
      eqLpf = ctx.createBiquadFilter()
      eqLpf.type = 'lowpass'
      eqLpf.frequency.setValueAtTime(clampFilterHz(eq.lpfHz, sr), now)
      eqLpf.Q.setValueAtTime(EQ_HPF_LPF_Q, now)
      head.connect(eqLpf)
      head = eqLpf
      allNodes.push(eqLpf)
    }
  }

  // 6. Phaser (4/6/8 Allpass + LFO + Feedback)
  const phaserFilters: BiquadFilterNode[] = []
  let phaserLfo: OscillatorNode | null = null
  let phaserLfoDepth: GainNode | null = null
  let phaserFeedback: GainNode | null = null
  let phaserDry: GainNode | null = null
  let phaserWet: GainNode | null = null
  if (isPhaserActive(fx)) {
    const ph = resolveTrackPhaserParams(fx)
    const wetRatio = ph.mix / 100
    const phaserIn = ctx.createGain()
    const phaserOut = ctx.createGain()
    phaserDry = ctx.createGain()
    phaserDry.gain.setValueAtTime(1 - wetRatio * 0.5, now)
    phaserWet = ctx.createGain()
    phaserWet.gain.setValueAtTime(wetRatio, now)
    phaserFeedback = ctx.createGain()
    phaserFeedback.gain.setValueAtTime(ph.feedback / 100, now)

    phaserLfo = ctx.createOscillator()
    phaserLfo.type = 'sine'
    phaserLfo.frequency.setValueAtTime(ph.rateHz, now)
    phaserLfoDepth = ctx.createGain()
    phaserLfoDepth.gain.setValueAtTime(ph.baseHz * (ph.depth / 100) * 1.8, now)
    phaserLfo.connect(phaserLfoDepth)
    phaserLfo.start(now)
    oscillators.push(phaserLfo)

    head.connect(phaserDry)
    phaserDry.connect(phaserOut)
    head.connect(phaserIn)

    let stageHead: AudioNode = phaserIn
    for (let i = 0; i < ph.stages; i++) {
      const ap = ctx.createBiquadFilter()
      ap.type = 'allpass'
      ap.frequency.setValueAtTime(clampFilterHz(ph.baseHz * (1 + i * 0.35), sr), now)
      ap.Q.setValueAtTime(0.7, now)
      phaserLfoDepth.connect(ap.frequency)
      stageHead.connect(ap)
      stageHead = ap
      phaserFilters.push(ap)
      allNodes.push(ap)
    }

    stageHead.connect(phaserFeedback)
    phaserFeedback.connect(phaserIn)
    stageHead.connect(phaserWet)
    phaserWet.connect(phaserOut)
    head = phaserOut
    allNodes.push(phaserIn, phaserOut, phaserDry, phaserWet, phaserFeedback, phaserLfo, phaserLfoDepth)
  }

  // 7. Flanger (Short Delay + LFO + Feedback)
  let flangerDelay: DelayNode | null = null
  let flangerLfo: OscillatorNode | null = null
  let flangerLfoDepth: GainNode | null = null
  let flangerFeedback: GainNode | null = null
  let flangerDry: GainNode | null = null
  let flangerWet: GainNode | null = null
  if (isFlangerActive(fx)) {
    const fl = resolveTrackFlangerParams(fx)
    const wetRatio = fl.mix / 100
    const flOut = ctx.createGain()
    flangerDry = ctx.createGain()
    flangerDry.gain.setValueAtTime(1 - wetRatio * 0.5, now)
    flangerWet = ctx.createGain()
    flangerWet.gain.setValueAtTime(wetRatio, now)
    flangerDelay = ctx.createDelay(0.05)
    flangerDelay.delayTime.setValueAtTime(Math.max(0.0002, fl.delayMs / 1000), now)
    flangerFeedback = ctx.createGain()
    flangerFeedback.gain.setValueAtTime(fl.feedback / 100, now)

    flangerLfo = ctx.createOscillator()
    flangerLfo.type = 'triangle'
    flangerLfo.frequency.setValueAtTime(fl.rateHz, now)
    flangerLfoDepth = ctx.createGain()
    flangerLfoDepth.gain.setValueAtTime(Math.min(fl.delayMs * 0.85, fl.depthMs) / 1000, now)
    flangerLfo.connect(flangerLfoDepth)
    flangerLfoDepth.connect(flangerDelay.delayTime)
    flangerLfo.start(now)
    oscillators.push(flangerLfo)

    head.connect(flangerDry)
    flangerDry.connect(flOut)
    head.connect(flangerDelay)
    flangerDelay.connect(flangerFeedback)
    flangerFeedback.connect(flangerDelay)
    flangerDelay.connect(flangerWet)
    flangerWet.connect(flOut)
    head = flOut
    allNodes.push(flOut, flangerDry, flangerWet, flangerDelay, flangerFeedback, flangerLfo, flangerLfoDepth)
  }

  // 8. Chorus (Stereo LFO Delay)
  let chorusDelayL: DelayNode | null = null
  let chorusDelayR: DelayNode | null = null
  let chorusLfo: OscillatorNode | null = null
  let chorusDepthL: GainNode | null = null
  let chorusDepthR: GainNode | null = null
  let chorusDry: GainNode | null = null
  let chorusWet: GainNode | null = null
  if (isChorusActive(fx)) {
    const ch = resolveTrackChorusParams(fx)
    const wetRatio = ch.mix / 100
    const chOut = ctx.createGain()
    chorusDry = ctx.createGain()
    chorusDry.gain.setValueAtTime(1 - wetRatio * 0.4, now)
    chorusWet = ctx.createGain()
    chorusWet.gain.setValueAtTime(wetRatio, now)

    chorusDelayL = ctx.createDelay(0.08)
    chorusDelayR = ctx.createDelay(0.08)
    const baseSec = Math.max(0.002, ch.delayMs / 1000)
    chorusDelayL.delayTime.setValueAtTime(baseSec, now)
    chorusDelayR.delayTime.setValueAtTime(baseSec * 1.12, now)

    const depthSec = Math.min(baseSec * 0.8, ch.depthMs / 1000)
    chorusLfo = ctx.createOscillator()
    chorusLfo.type = 'sine'
    chorusLfo.frequency.setValueAtTime(ch.rateHz, now)
    chorusDepthL = ctx.createGain()
    chorusDepthL.gain.setValueAtTime(depthSec, now)
    chorusDepthR = ctx.createGain()
    chorusDepthR.gain.setValueAtTime(-depthSec, now)
    chorusLfo.connect(chorusDepthL)
    chorusLfo.connect(chorusDepthR)
    chorusDepthL.connect(chorusDelayL.delayTime)
    chorusDepthR.connect(chorusDelayR.delayTime)
    chorusLfo.start(now)
    oscillators.push(chorusLfo)

    const merger = ctx.createChannelMerger(2)
    head.connect(chorusDry)
    chorusDry.connect(chOut)
    head.connect(chorusDelayL)
    head.connect(chorusDelayR)
    chorusDelayL.connect(merger, 0, 0)
    chorusDelayR.connect(merger, 0, 1)
    merger.connect(chorusWet)
    chorusWet.connect(chOut)
    head = chOut
    allNodes.push(
      chOut,
      chorusDry,
      chorusWet,
      chorusDelayL,
      chorusDelayR,
      chorusLfo,
      chorusDepthL,
      chorusDepthR,
      merger,
    )
  }

  // 9. Tremolo (LFO Gain / Stereo Pan)
  let tremGain: GainNode | null = null
  let tremLfo: OscillatorNode | null = null
  let tremDepthGain: GainNode | null = null
  let tremPan: StereoPannerNode | null = null
  let tremPanDepth: GainNode | null = null
  if (isTremoloActive(fx)) {
    const tr = resolveTrackTremoloParams(fx)
    const rateHz = syncDivisionToHz(bpm, tr.syncDivision, tr.rateHz)
    const depthRatio = tr.depth / 100
    const stereoAmount = Math.sin(((tr.stereoPhaseDeg / 180) * Math.PI) / 2)

    tremGain = ctx.createGain()
    tremGain.gain.setValueAtTime(1 - depthRatio * 0.5, now)

    tremLfo = ctx.createOscillator()
    tremLfo.type = tr.waveform
    tremLfo.frequency.setValueAtTime(rateHz, now)

    tremDepthGain = ctx.createGain()
    tremDepthGain.gain.setValueAtTime(depthRatio * 0.5 * (1 - stereoAmount * 0.5), now)
    tremLfo.connect(tremDepthGain)
    tremDepthGain.connect(tremGain.gain)

    tremPan = ctx.createStereoPanner()
    tremPan.pan.setValueAtTime(0, now)
    tremPanDepth = ctx.createGain()
    tremPanDepth.gain.setValueAtTime(stereoAmount * depthRatio * 0.85, now)
    tremLfo.connect(tremPanDepth)
    tremPanDepth.connect(tremPan.pan)

    tremLfo.start(now)
    oscillators.push(tremLfo)

    head.connect(tremGain)
    tremGain.connect(tremPan)
    head = tremPan
    allNodes.push(tremGain, tremLfo, tremDepthGain, tremPan, tremPanDepth)
  }

  // 10. Delay (Stereo / Ping-Pong + Tone + BPM Sync)
  let delayNodeL: DelayNode | null = null
  let delayNodeR: DelayNode | null = null
  let delayFeedbackL: GainNode | null = null
  let delayFeedbackR: GainNode | null = null
  let delayToneL: BiquadFilterNode | null = null
  let delayToneR: BiquadFilterNode | null = null
  let delayDry: GainNode | null = null
  let delayWet: GainNode | null = null
  let delayPingPong = false
  if (isDelayActive(fx)) {
    const dl = resolveTrackDelayParams(fx)
    delayPingPong = dl.pingPong
    const timeSec = Math.min(2.0, Math.max(0.001, syncDivisionToSeconds(bpm, dl.syncDivision, dl.timeMs)))
    const fbGain = Math.min(0.95, Math.max(0, dl.feedback / 100))
    const wetRatio = dl.mix / 100

    const delayOut = ctx.createGain()
    delayDry = ctx.createGain()
    delayDry.gain.setValueAtTime(1 - wetRatio * 0.35, now)
    delayWet = ctx.createGain()
    delayWet.gain.setValueAtTime(wetRatio, now)

    delayNodeL = ctx.createDelay(2.1)
    delayNodeR = ctx.createDelay(2.1)
    delayNodeL.delayTime.setValueAtTime(timeSec, now)
    delayNodeR.delayTime.setValueAtTime(dl.pingPong ? timeSec : Math.min(2.0, timeSec * 1.015), now)

    delayToneL = ctx.createBiquadFilter()
    delayToneL.type = 'lowpass'
    delayToneL.frequency.setValueAtTime(clampFilterHz(dl.toneHz, sr), now)
    delayToneR = ctx.createBiquadFilter()
    delayToneR.type = 'lowpass'
    delayToneR.frequency.setValueAtTime(clampFilterHz(dl.toneHz, sr), now)

    delayFeedbackL = ctx.createGain()
    delayFeedbackR = ctx.createGain()
    delayFeedbackL.gain.setValueAtTime(fbGain, now)
    delayFeedbackR.gain.setValueAtTime(fbGain, now)

    const merger = ctx.createChannelMerger(2)
    head.connect(delayDry)
    delayDry.connect(delayOut)

    if (dl.pingPong) {
      // L -> ToneL -> FB_L -> R -> ToneR -> FB_R -> L
      head.connect(delayNodeL)
      delayNodeL.connect(delayToneL)
      delayToneL.connect(merger, 0, 0)
      delayToneL.connect(delayFeedbackL)
      delayFeedbackL.connect(delayNodeR)

      delayNodeR.connect(delayToneR)
      delayToneR.connect(merger, 0, 1)
      delayToneR.connect(delayFeedbackR)
      delayFeedbackR.connect(delayNodeL)
    } else {
      head.connect(delayNodeL)
      head.connect(delayNodeR)
      delayNodeL.connect(delayToneL)
      delayToneL.connect(delayFeedbackL)
      delayFeedbackL.connect(delayNodeL)
      delayToneL.connect(merger, 0, 0)

      delayNodeR.connect(delayToneR)
      delayToneR.connect(delayFeedbackR)
      delayFeedbackR.connect(delayNodeR)
      delayToneR.connect(merger, 0, 1)
    }

    merger.connect(delayWet)
    delayWet.connect(delayOut)
    head = delayOut
    allNodes.push(
      delayOut,
      delayDry,
      delayWet,
      delayNodeL,
      delayNodeR,
      delayToneL,
      delayToneR,
      delayFeedbackL,
      delayFeedbackR,
      merger,
    )
  }

  // 11. Reverb (Pre-Delay + ConvolverNode 5 Modes)
  let reverbPreDelay: DelayNode | null = null
  let reverbConvolver: ConvolverNode | null = null
  let reverbDry: GainNode | null = null
  let reverbWet: GainNode | null = null
  let lastReverbIrKey = ''
  if (isReverbActive(fx)) {
    const rv = resolveTrackReverbParams(fx)
    const wetRatio = rv.mix / 100
    const revOut = ctx.createGain()
    reverbDry = ctx.createGain()
    reverbDry.gain.setValueAtTime(1 - wetRatio * 0.4, now)
    reverbWet = ctx.createGain()
    reverbWet.gain.setValueAtTime(wetRatio, now)

    reverbPreDelay = ctx.createDelay(0.3)
    reverbPreDelay.delayTime.setValueAtTime(Math.min(0.25, Math.max(0, rv.preDelayMs / 1000)), now)

    reverbConvolver = ctx.createConvolver()
    reverbConvolver.normalize = false
    reverbConvolver.buffer = getReverbIrBuffer(ctx, rv.mode, rv.decaySec, rv.dampingHz)
    lastReverbIrKey = `${rv.mode}:${Math.round(rv.decaySec * 20) / 20}:${Math.round(rv.dampingHz / 50) * 50}`

    head.connect(reverbDry)
    reverbDry.connect(revOut)
    head.connect(reverbPreDelay)
    reverbPreDelay.connect(reverbConvolver)
    reverbConvolver.connect(reverbWet)
    reverbWet.connect(revOut)
    head = revOut
    allNodes.push(revOut, reverbDry, reverbWet, reverbPreDelay, reverbConvolver)
  }

  head.connect(targetOutput)

  return {
    topologyKey,
    hasComp: compActive,
    hasWorklet,
    namNodeHandle: activeNamHandle,
    namAssetId: activeNamAssetId,
    hasCustomIr,
    customIrId: activeCustomIrId,
    branchGain,
    comp,
    allNodes,
    oscillators,
    noiseGateNode,
    autoWahNode,
    compMakeup,
    ampDryGain,
    ampHpf,
    ampMidContour,
    ampPreGain,
    ampShaper,
    ampBass,
    ampMid,
    ampTreble,
    ampCabConvolver,
    ampCabLpf,
    ampMakeup,
    ampWetGain,
    ampOutputGain,
    eqHpf,
    eqLow,
    eqMid,
    eqHigh,
    eqLpf,
    phaserFilters,
    phaserLfo,
    phaserLfoDepth,
    phaserFeedback,
    phaserDry,
    phaserWet,
    flangerDelay,
    flangerLfo,
    flangerLfoDepth,
    flangerFeedback,
    flangerDry,
    flangerWet,
    chorusDelayL,
    chorusDelayR,
    chorusLfo,
    chorusDepthL,
    chorusDepthR,
    chorusDry,
    chorusWet,
    tremGain,
    tremLfo,
    tremDepthGain,
    tremPan,
    tremPanDepth,
    delayNodeL,
    delayNodeR,
    delayFeedbackL,
    delayFeedbackR,
    delayToneL,
    delayToneR,
    delayDry,
    delayWet,
    delayPingPong,
    reverbPreDelay,
    reverbConvolver,
    reverbDry,
    reverbWet,
    lastReverbIrKey,
  }
}

/**
 * Smoothly updates live parameters of an existing FxChainHandle when topology hasn't changed.
 */
export function updateFxChainParams(
  ctx: BaseAudioContext,
  handle: FxChainHandle,
  fx: TrackFxSummary,
  bpm: number,
  timeConstantSec = 0.015,
): void {
  const now = ctx.currentTime
  const sr = ctx.sampleRate

  if (handle.noiseGateNode) {
    const ng = resolveTrackNoiseGateParams(fx)
    const p = handle.noiseGateNode.parameters
    const t = p.get('thresholdDb')
    const a = p.get('attackMs')
    const h = p.get('holdMs')
    const r = p.get('releaseMs')
    const rg = p.get('rangeDb')
    if (t) setParam(t, ng.thresholdDb, now, timeConstantSec)
    if (a) setParam(a, ng.attackMs, now, timeConstantSec)
    if (h) setParam(h, ng.holdMs, now, timeConstantSec)
    if (r) setParam(r, ng.releaseMs, now, timeConstantSec)
    if (rg) setParam(rg, ng.rangeDb, now, timeConstantSec)
  }

  if (handle.autoWahNode) {
    const aw = resolveTrackAutoWahParams(fx)
    const p = handle.autoWahNode.parameters
    const s = p.get('sensitivity')
    const b = p.get('baseHz')
    const m = p.get('maxHz')
    const q = p.get('q')
    const a = p.get('attackMs')
    const r = p.get('releaseMs')
    const mx = p.get('mix')
    if (s) setParam(s, aw.sensitivity, now, timeConstantSec)
    if (b) setParam(b, aw.baseHz, now, timeConstantSec)
    if (m) setParam(m, aw.maxHz, now, timeConstantSec)
    if (q) setParam(q, aw.q, now, timeConstantSec)
    if (a) setParam(a, aw.attackMs, now, timeConstantSec)
    if (r) setParam(r, aw.releaseMs, now, timeConstantSec)
    if (mx) setParam(mx, aw.mix, now, timeConstantSec)
  }

  if (handle.comp && handle.compMakeup) {
    const c = resolveTrackCompressorParams(fx)
    setParam(
      handle.comp.threshold,
      Math.min(COMP_MAX_THRESHOLD_DB, Math.max(COMP_MIN_THRESHOLD_DB, c.thresholdDb)),
      now,
      timeConstantSec,
    )
    setParam(
      handle.comp.ratio,
      Math.min(COMP_MAX_RATIO, Math.max(COMP_MIN_RATIO, c.ratio)),
      now,
      timeConstantSec,
    )
    setParam(
      handle.comp.knee,
      Math.min(COMP_MAX_KNEE_DB, Math.max(COMP_MIN_KNEE_DB, c.kneeDb)),
      now,
      timeConstantSec,
    )
    setParam(handle.comp.attack, Math.min(1, Math.max(0, c.attackMs / 1000)), now, timeConstantSec)
    setParam(handle.comp.release, Math.min(1, Math.max(0, c.releaseMs / 1000)), now, timeConstantSec)
    setParam(handle.compMakeup.gain, computeCompressorEffectiveMakeupGain(c), now, timeConstantSec)
  }

  if (
    handle.ampPreGain &&
    handle.ampBass &&
    handle.ampMid &&
    handle.ampTreble &&
    handle.ampMakeup &&
    handle.ampDryGain &&
    handle.ampWetGain &&
    handle.ampOutputGain
  ) {
    const a = resolveTrackAmpParams(fx)
    const wetRatio = Math.min(1, Math.max(0, a.mix / 100))
    if (handle.namNodeHandle) {
      setParam(handle.ampPreGain.gain, computeAmpPreGain(a.drive), now, timeConstantSec)
      setParam(handle.ampMakeup.gain, 1, now, timeConstantSec)
    } else if (handle.ampHpf && handle.ampMidContour && handle.ampShaper) {
      const effectiveAmpModel = a.ampModel === 'nam_custom' ? 'british_plexi' : a.ampModel
      const profile = effectiveAmpModel ? AMP_MODEL_PROFILES[effectiveAmpModel] : null
      setParam(
        handle.ampHpf.frequency,
        clampFilterHz(profile ? profile.hpfHz : AMP_HPF_HZ, sr),
        now,
        timeConstantSec,
      )
      setParam(
        handle.ampMidContour.frequency,
        clampFilterHz(profile ? profile.midContourHz : 1000, sr),
        now,
        timeConstantSec,
      )
      setParam(handle.ampMidContour.Q, profile ? profile.midContourQ : 1.0, now, timeConstantSec)
      setParam(handle.ampMidContour.gain, profile ? profile.midContourDb : 0, now, timeConstantSec)
      setParam(
        handle.ampPreGain.gain,
        computeAmpPreGain(a.drive) * (profile ? profile.preGainScale : 1),
        now,
        timeConstantSec,
      )
      handle.ampShaper.curve = effectiveAmpModel
        ? createAmpModelCurve(a.drive, effectiveAmpModel)
        : createGuitarAmpCurve(a.drive, a.mode)
      setParam(
        handle.ampMakeup.gain,
        computeAmpMakeupGain(a.drive) * (profile ? dbToLinearGain(profile.makeupDb) : 1),
        now,
        timeConstantSec,
      )
    }
    setParam(handle.ampBass.gain, a.bassDb, now, timeConstantSec)
    setParam(handle.ampMid.gain, a.midDb, now, timeConstantSec)
    setParam(handle.ampTreble.gain, a.trebleDb, now, timeConstantSec)
    if (handle.ampCabLpf) {
      setParam(handle.ampCabLpf.frequency, clampFilterHz(a.toneHz, sr), now, timeConstantSec)
    }
    setParam(handle.ampDryGain.gain, 1 - wetRatio, now, timeConstantSec)
    setParam(handle.ampWetGain.gain, wetRatio, now, timeConstantSec)
    setParam(handle.ampOutputGain.gain, dbToLinearGain(a.outputGainDb), now, timeConstantSec)
  }

  if (handle.eqLow && handle.eqMid && handle.eqHigh) {
    const eq = resolveTrackEqParams(fx)
    if (handle.eqHpf) {
      setParam(handle.eqHpf.frequency, clampFilterHz(eq.hpfHz, sr), now, timeConstantSec)
    }
    setParam(handle.eqLow.frequency, clampFilterHz(eq.lowHz, sr), now, timeConstantSec)
    setParam(handle.eqLow.gain, eq.lowDb, now, timeConstantSec)
    setParam(handle.eqMid.frequency, clampFilterHz(eq.midHz, sr), now, timeConstantSec)
    setParam(handle.eqMid.Q, eq.midQ, now, timeConstantSec)
    setParam(handle.eqMid.gain, eq.midDb, now, timeConstantSec)
    setParam(handle.eqHigh.frequency, clampFilterHz(eq.highHz, sr), now, timeConstantSec)
    setParam(handle.eqHigh.gain, eq.highDb, now, timeConstantSec)
    if (handle.eqLpf) {
      setParam(handle.eqLpf.frequency, clampFilterHz(eq.lpfHz, sr), now, timeConstantSec)
    }
  }

  if (
    handle.phaserLfo &&
    handle.phaserLfoDepth &&
    handle.phaserFeedback &&
    handle.phaserDry &&
    handle.phaserWet
  ) {
    const ph = resolveTrackPhaserParams(fx)
    const wetRatio = ph.mix / 100
    setParam(handle.phaserLfo.frequency, ph.rateHz, now, timeConstantSec)
    setParam(handle.phaserLfoDepth.gain, ph.baseHz * (ph.depth / 100) * 1.8, now, timeConstantSec)
    setParam(handle.phaserFeedback.gain, ph.feedback / 100, now, timeConstantSec)
    setParam(handle.phaserDry.gain, 1 - wetRatio * 0.5, now, timeConstantSec)
    setParam(handle.phaserWet.gain, wetRatio, now, timeConstantSec)
    for (let i = 0; i < handle.phaserFilters.length; i++) {
      setParam(
        handle.phaserFilters[i].frequency,
        clampFilterHz(ph.baseHz * (1 + i * 0.35), sr),
        now,
        timeConstantSec,
      )
    }
  }

  if (
    handle.flangerDelay &&
    handle.flangerLfo &&
    handle.flangerLfoDepth &&
    handle.flangerFeedback &&
    handle.flangerDry &&
    handle.flangerWet
  ) {
    const fl = resolveTrackFlangerParams(fx)
    const wetRatio = fl.mix / 100
    setParam(handle.flangerDelay.delayTime, Math.max(0.0002, fl.delayMs / 1000), now, timeConstantSec)
    setParam(handle.flangerLfo.frequency, fl.rateHz, now, timeConstantSec)
    setParam(
      handle.flangerLfoDepth.gain,
      Math.min(fl.delayMs * 0.85, fl.depthMs) / 1000,
      now,
      timeConstantSec,
    )
    setParam(handle.flangerFeedback.gain, fl.feedback / 100, now, timeConstantSec)
    setParam(handle.flangerDry.gain, 1 - wetRatio * 0.5, now, timeConstantSec)
    setParam(handle.flangerWet.gain, wetRatio, now, timeConstantSec)
  }

  if (
    handle.chorusDelayL &&
    handle.chorusDelayR &&
    handle.chorusLfo &&
    handle.chorusDepthL &&
    handle.chorusDepthR &&
    handle.chorusDry &&
    handle.chorusWet
  ) {
    const ch = resolveTrackChorusParams(fx)
    const wetRatio = ch.mix / 100
    const baseSec = Math.max(0.002, ch.delayMs / 1000)
    const depthSec = Math.min(baseSec * 0.8, ch.depthMs / 1000)
    setParam(handle.chorusDelayL.delayTime, baseSec, now, timeConstantSec)
    setParam(handle.chorusDelayR.delayTime, baseSec * 1.12, now, timeConstantSec)
    setParam(handle.chorusLfo.frequency, ch.rateHz, now, timeConstantSec)
    setParam(handle.chorusDepthL.gain, depthSec, now, timeConstantSec)
    setParam(handle.chorusDepthR.gain, -depthSec, now, timeConstantSec)
    setParam(handle.chorusDry.gain, 1 - wetRatio * 0.4, now, timeConstantSec)
    setParam(handle.chorusWet.gain, wetRatio, now, timeConstantSec)
  }

  if (
    handle.tremGain &&
    handle.tremLfo &&
    handle.tremDepthGain &&
    handle.tremPanDepth
  ) {
    const tr = resolveTrackTremoloParams(fx)
    const rateHz = syncDivisionToHz(bpm, tr.syncDivision, tr.rateHz)
    const depthRatio = tr.depth / 100
    const stereoAmount = Math.sin(((tr.stereoPhaseDeg / 180) * Math.PI) / 2)
    if (handle.tremLfo.type !== tr.waveform) {
      handle.tremLfo.type = tr.waveform
    }
    setParam(handle.tremLfo.frequency, rateHz, now, timeConstantSec)
    setParam(handle.tremGain.gain, 1 - depthRatio * 0.5, now, timeConstantSec)
    setParam(
      handle.tremDepthGain.gain,
      depthRatio * 0.5 * (1 - stereoAmount * 0.5),
      now,
      timeConstantSec,
    )
    setParam(handle.tremPanDepth.gain, stereoAmount * depthRatio * 0.85, now, timeConstantSec)
  }

  if (
    handle.delayNodeL &&
    handle.delayNodeR &&
    handle.delayFeedbackL &&
    handle.delayFeedbackR &&
    handle.delayToneL &&
    handle.delayToneR &&
    handle.delayDry &&
    handle.delayWet
  ) {
    const dl = resolveTrackDelayParams(fx)
    const timeSec = Math.min(2.0, Math.max(0.001, syncDivisionToSeconds(bpm, dl.syncDivision, dl.timeMs)))
    const fbGain = Math.min(0.95, Math.max(0, dl.feedback / 100))
    const wetRatio = dl.mix / 100
    setParam(handle.delayNodeL.delayTime, timeSec, now, timeConstantSec)
    setParam(
      handle.delayNodeR.delayTime,
      handle.delayPingPong ? timeSec : Math.min(2.0, timeSec * 1.015),
      now,
      timeConstantSec,
    )
    setParam(handle.delayFeedbackL.gain, fbGain, now, timeConstantSec)
    setParam(handle.delayFeedbackR.gain, fbGain, now, timeConstantSec)
    setParam(handle.delayToneL.frequency, clampFilterHz(dl.toneHz, sr), now, timeConstantSec)
    setParam(handle.delayToneR.frequency, clampFilterHz(dl.toneHz, sr), now, timeConstantSec)
    setParam(handle.delayDry.gain, 1 - wetRatio * 0.35, now, timeConstantSec)
    setParam(handle.delayWet.gain, wetRatio, now, timeConstantSec)
  }

  if (
    handle.reverbPreDelay &&
    handle.reverbConvolver &&
    handle.reverbDry &&
    handle.reverbWet
  ) {
    const rv = resolveTrackReverbParams(fx)
    const wetRatio = rv.mix / 100
    setParam(
      handle.reverbPreDelay.delayTime,
      Math.min(0.25, Math.max(0, rv.preDelayMs / 1000)),
      now,
      timeConstantSec,
    )
    setParam(handle.reverbDry.gain, 1 - wetRatio * 0.4, now, timeConstantSec)
    setParam(handle.reverbWet.gain, wetRatio, now, timeConstantSec)
    const irKey = `${rv.mode}:${Math.round(rv.decaySec * 20) / 20}:${Math.round(rv.dampingHz / 50) * 50}`
    if (handle.lastReverbIrKey !== irKey) {
      handle.reverbConvolver.buffer = getReverbIrBuffer(ctx, rv.mode, rv.decaySec, rv.dampingHz)
      handle.lastReverbIrKey = irKey
    }
  }
}
