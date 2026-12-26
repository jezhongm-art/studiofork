import { createSoftTapeSaturationCurve } from '../domain/aiMastering.ts'
import { isTrackAudible } from '../domain/audible.ts'
import {
  evaluateAutomation,
  isPanAutomationActive,
  isVolumeAutomationActive,
  planAutomationRamps,
  type AutomationRampOp,
} from '../domain/automation.ts'
import {
  analyzeMonophonicPitch,
  buildAutoPitchCacheKey,
  isWithinAutoPitchDurationLimit,
  synthesizeAutoPitch,
} from '../domain/autoPitchDsp.ts'
import {
  clampFilterHz,
  COMP_MAX_RATIO,
  COMP_MAX_THRESHOLD_DB,
  COMP_MIN_RATIO,
  COMP_MIN_THRESHOLD_DB,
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
  type FxChainHandle,
} from './fxGraphBuilder.ts'
import { createNamAudioNode, type NamNodeHandle } from './namRuntime.ts'
import {
  clampBpm,
  getEffectiveClipDurationTicks,
  getTicksPerBar,
  ticksToSeconds,
} from '../domain/timebase.ts'
import {
  MAX_PROJECT_TICKS,
  type AssetStorePort,
  type Project,
  type ProjectMasteringSettings,
  type Tick,
  type Track,
} from '../types/studio.ts'
import { collectScheduledEvents, type AudioScheduledEvent } from './scheduler.ts'
import {
  applyClipFadeEnvelope,
  scheduleDrumRow,
  scheduleSynthNote,
} from './synthPrimitives.ts'

export const MIXDOWN_SAMPLE_RATE = 44100 as const
export const MIXDOWN_RELEASE_TAIL_SEC = 1.5 as const

export type MixdownPhase = 'preparing' | 'rendering' | 'encoding'

export interface MixdownResult {
  readonly left: Float32Array
  readonly right: Float32Array
  readonly sampleRate: number
  readonly durationSec: number
}

export interface RenderProjectMixdownOptions {
  readonly project: Project
  readonly assetStore: AssetStorePort
  readonly onPhase?: (phase: MixdownPhase) => void
  readonly signal?: AbortSignal
  readonly applyMastering?: boolean
  readonly masteringOverride?: ProjectMasteringSettings | null
  readonly onlyTrackId?: string
}

function createAbortError(): Error {
  if (typeof DOMException === 'function') {
    return new DOMException('Export cancelled', 'AbortError')
  }
  const error = new Error('Export cancelled')
  error.name = 'AbortError'
  return error
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw createAbortError()
  }
}

export function computeProjectEndTick(
  project: Project,
  bpm: number,
  targetTracks: readonly Track[],
): Tick {
  const ticksPerBar = getTicksPerBar(project.timeSignature)
  let maxEnd = 0
  for (const track of targetTracks) {
    for (const clip of track.clips) {
      const end = clip.startTick + getEffectiveClipDurationTicks(clip, bpm)
      if (end > maxEnd) {
        maxEnd = end
      }
    }
  }
  if (maxEnd <= 0) {
    maxEnd = project.loop.endTick > 0 ? project.loop.endTick : ticksPerBar
  }
  return Math.min(MAX_PROJECT_TICKS, Math.max(ticksPerBar, maxEnd))
}

function applyAutomationOps(param: AudioParam, ops: readonly AutomationRampOp[]): void {
  for (const op of ops) {
    if (op.kind === 'set') {
      param.setValueAtTime(op.value, op.timeSec)
    } else {
      param.linearRampToValueAtTime(op.value, op.timeSec)
    }
  }
}

function buildTrackChain(
  ctx: OfflineAudioContext,
  track: Track,
  masterGain: GainNode,
  bpm: number,
  endTick: Tick,
  namNodeHandle: NamNodeHandle | null,
  customCabinetIrBuffer: AudioBuffer | null,
): { readonly input: GainNode; readonly fxChain: FxChainHandle } {
  const segment = [{ startTick: 0, endTick, baseOffsetTicks: 0 }]

  const autoGain = ctx.createGain()
  if (isVolumeAutomationActive(track)) {
    const lane = track.automation!.volume!
    autoGain.gain.setValueAtTime(evaluateAutomation(lane.points, 0, 1), 0)
    applyAutomationOps(
      autoGain.gain,
      planAutomationRamps(lane, 'volume', segment, bpm, 0),
    )
  } else {
    autoGain.gain.setValueAtTime(1, 0)
  }

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(track.volume, 0)

  const panner = ctx.createStereoPanner()
  if (isPanAutomationActive(track)) {
    const lane = track.automation!.pan!
    panner.pan.setValueAtTime(evaluateAutomation(lane.points, 0, 0), 0)
    applyAutomationOps(
      panner.pan,
      planAutomationRamps(lane, 'pan', segment, bpm, 0),
    )
  } else {
    panner.pan.setValueAtTime(track.pan, 0)
  }

  const fxChain = buildTrackFxChain(ctx, track.fx, bpm, autoGain, {
    startTime: 0,
    namNodeHandle,
    customCabinetIrBuffer,
  })
  // Match live webAudioEngine fxInput: explicit 2-ch speaker upmix avoids -3dB StereoPanner mono pan-law mismatch
  fxChain.branchGain.channelCount = 2
  fxChain.branchGain.channelCountMode = 'explicit'
  fxChain.branchGain.channelInterpretation = 'speakers'
  autoGain.connect(gain)
  gain.connect(panner)
  panner.connect(masterGain)

  return { input: fxChain.branchGain, fxChain }
}

function getOrComputeAutoPitchBuffer(
  ctx: OfflineAudioContext,
  track: Track,
  assetId: string,
  dryBuffer: AudioBuffer,
  apCache: Map<string, AudioBuffer>,
): AudioBuffer {
  if (track.kind !== 'audio' || !track.fx.autoPitchEnabled) {
    return dryBuffer
  }
  const params = resolveTrackAutoPitchParams(track.fx)
  if (!isWithinAutoPitchDurationLimit(dryBuffer.duration, params.bypassDurationLimit)) {
    return dryBuffer
  }
  const cacheKey = buildAutoPitchCacheKey(assetId, params, dryBuffer.sampleRate)
  const cached = apCache.get(cacheKey)
  if (cached) {
    return cached
  }
  try {
    const mono = dryBuffer.getChannelData(0)
    const analysis = analyzeMonophonicPitch(mono, dryBuffer.sampleRate)
    const corrected = synthesizeAutoPitch(mono, analysis, params)
    const outBuffer = ctx.createBuffer(1, corrected.length, dryBuffer.sampleRate)
    outBuffer.copyToChannel(corrected, 0)
    apCache.set(cacheKey, outBuffer)
    return outBuffer
  } catch {
    return dryBuffer
  }
}

/**
 * Render all audible tracks of a project into stereo Float32 PCM via OfflineAudioContext,
 * matching live playback (FX chain, automation, AutoPitch with dry fallback, and master limiter).
 */
export async function renderProjectMixdown({
  project,
  assetStore,
  onPhase,
  signal,
  applyMastering,
  masteringOverride,
  onlyTrackId,
}: RenderProjectMixdownOptions): Promise<MixdownResult> {
  throwIfAborted(signal)
  onPhase?.('preparing')

  const bpm = clampBpm(project.bpm)
  const targetTracks: readonly Track[] = onlyTrackId
    ? project.tracks
        .filter((track) => track.id === onlyTrackId)
        .map((track) => ({ ...track, muted: false, solo: false }))
    : project.tracks.filter((track) => isTrackAudible(track, project.tracks))

  // Keep every stem aligned to the full project length when exporting an individual track
  const endTick = computeProjectEndTick(
    project,
    bpm,
    onlyTrackId ? project.tracks : targetTracks,
  )
  const contentDurationSec = ticksToSeconds(endTick, bpm)
  const totalDurationSec = contentDurationSec + MIXDOWN_RELEASE_TAIL_SEC
  const totalFrames = Math.max(1, Math.ceil(totalDurationSec * MIXDOWN_SAMPLE_RATE))

  const offlineCtx = new OfflineAudioContext(2, totalFrames, MIXDOWN_SAMPLE_RATE)

  // Master gain + optional AI mastering DSP chain + safety limiter matching live engine
  const masterGain = offlineCtx.createGain()
  masterGain.gain.setValueAtTime(0.9, 0)

  const effectiveMastering: ProjectMasteringSettings | null =
    applyMastering === false
      ? null
      : masteringOverride !== undefined
        ? masteringOverride?.enabled
          ? masteringOverride
          : null
        : project.mastering?.enabled
          ? project.mastering
          : null

  const limiter = offlineCtx.createDynamicsCompressor()
  limiter.threshold.setValueAtTime(
    effectiveMastering ? Math.min(0, Math.max(-6, effectiveMastering.ceilingDb)) : -1,
    0,
  )
  limiter.knee.setValueAtTime(6, 0)
  limiter.ratio.setValueAtTime(20, 0)
  limiter.attack.setValueAtTime(0.003, 0)
  limiter.release.setValueAtTime(0.1, 0)

  if (effectiveMastering) {
    const sr = offlineCtx.sampleRate
    const eqLow = offlineCtx.createBiquadFilter()
    eqLow.type = 'lowshelf'
    eqLow.frequency.setValueAtTime(clampFilterHz(120, sr), 0)
    eqLow.gain.setValueAtTime(effectiveMastering.eqLowDb, 0)

    const eqMid = offlineCtx.createBiquadFilter()
    eqMid.type = 'peaking'
    eqMid.frequency.setValueAtTime(clampFilterHz(1000, sr), 0)
    eqMid.Q.setValueAtTime(0.8, 0)
    eqMid.gain.setValueAtTime(effectiveMastering.eqMidDb, 0)

    const eqHigh = offlineCtx.createBiquadFilter()
    eqHigh.type = 'highshelf'
    eqHigh.frequency.setValueAtTime(clampFilterHz(6000, sr), 0)
    eqHigh.gain.setValueAtTime(effectiveMastering.eqHighDb, 0)

    const comp = offlineCtx.createDynamicsCompressor()
    comp.threshold.setValueAtTime(
      Math.min(
        COMP_MAX_THRESHOLD_DB,
        Math.max(COMP_MIN_THRESHOLD_DB, effectiveMastering.compThresholdDb),
      ),
      0,
    )
    comp.ratio.setValueAtTime(
      Math.min(COMP_MAX_RATIO, Math.max(COMP_MIN_RATIO, effectiveMastering.compRatio)),
      0,
    )
    comp.knee.setValueAtTime(6, 0)
    comp.attack.setValueAtTime(0.01, 0)
    comp.release.setValueAtTime(0.15, 0)

    const makeupGain = offlineCtx.createGain()
    makeupGain.gain.setValueAtTime(dbToLinearGain(effectiveMastering.makeupGainDb), 0)

    masterGain.connect(eqLow)
    eqLow.connect(eqMid)
    eqMid.connect(eqHigh)
    eqHigh.connect(comp)

    if (effectiveMastering.saturationDrive > 0.1) {
      const shaper = offlineCtx.createWaveShaper()
      shaper.curve = createSoftTapeSaturationCurve(effectiveMastering.saturationDrive)
      shaper.oversample = '2x'
      comp.connect(shaper)
      shaper.connect(makeupGain)
    } else {
      comp.connect(makeupGain)
    }

    makeupGain.connect(limiter)
  } else {
    masterGain.connect(limiter)
  }
  limiter.connect(offlineCtx.destination)

  const audibleTracks = targetTracks
  const needsDynamicsWorklet = audibleTracks.some(
    (track) => isNoiseGateActive(track.fx) || isAutoWahActive(track.fx),
  )
  if (needsDynamicsWorklet) {
    await ensureFxDynamicsWorklet(offlineCtx)
    throwIfAborted(signal)
  }
  const trackMap = new Map<string, Track>()
  const trackInputs = new Map<string, GainNode>()
  const builtFxChains: FxChainHandle[] = []

  try {
    for (const track of audibleTracks) {
      throwIfAborted(signal)
      let customIrBuf: AudioBuffer | null = null
      let namHandle: NamNodeHandle | null = null

      if (isAmpActive(track.fx)) {
        const amp = resolveTrackAmpParams(track.fx)
        if (amp.cabSimEnabled && amp.cabinetModel === 'custom_ir' && amp.customIrId) {
          const irRecord = await getFxAsset(amp.customIrId)
          if (irRecord) {
            customIrBuf = await decodeAndCacheCustomIr(offlineCtx, amp.customIrId, irRecord.data)
          }
          throwIfAborted(signal)
        }
        if (amp.ampModel === 'nam_custom' && amp.namModelId) {
          const namRecord = await getFxAsset(amp.namModelId)
          if (namRecord) {
            namHandle = await createNamAudioNode(offlineCtx, namRecord.data, amp.namModelId)
          }
          if (signal?.aborted) {
            namHandle?.dispose()
            throw createAbortError()
          }
        }
      }

      trackMap.set(track.id, track)
      const built = buildTrackChain(
        offlineCtx,
        track,
        masterGain,
        bpm,
        endTick,
        namHandle,
        customIrBuf,
      )
      trackInputs.set(track.id, built.input)
      builtFxChains.push(built.fxChain)
    }

    // Disable loop wrapping for linear offline mixdown (using isolated targetTracks when onlyTrackId is set)
    const linearProject: Project = {
      ...project,
      tracks: targetTracks,
      loop: { ...project.loop, enabled: false },
    }
    const events = collectScheduledEvents(linearProject, 0, endTick, {
      bpm,
      metronomeEnabled: false,
      isRecording: false,
      includeMidClipAudio: false,
    })

    // Preload audio buffers before scheduling
    const audioEvents: AudioScheduledEvent[] = []
    const uniqueAssetIds = new Set<string>()
    for (const event of events) {
      if (event.kind === 'audio') {
        audioEvents.push(event)
        uniqueAssetIds.add(event.assetId)
      }
    }

    const loadedBuffers = new Map<string, AudioBuffer>()
    for (const assetId of uniqueAssetIds) {
      throwIfAborted(signal)
      const buffer = await assetStore.getAudioBuffer(assetId, offlineCtx)
      if (buffer) {
        loadedBuffers.set(assetId, buffer)
      }
    }

    throwIfAborted(signal)

    // Schedule drum and MIDI events
    for (const event of events) {
      const input = event.kind === 'metronome' ? undefined : trackInputs.get(event.trackId)
      if (!input) {
        continue
      }
      const when = Math.max(0, ticksToSeconds(event.offsetTicks, bpm))
      if (event.kind === 'drum') {
        scheduleDrumRow(offlineCtx, input, when, event.rowId, event.rowLabel)
      } else if (event.kind === 'midi') {
        const durationSec = Math.max(0.02, ticksToSeconds(event.durationTicks, bpm))
        scheduleSynthNote(offlineCtx, input, when, event.pitch, durationSec, event.velocity)
      }
    }

    // Schedule audio events (with optional offline AutoPitch and dry fallback)
    const autoPitchCache = new Map<string, AudioBuffer>()
    for (const event of audioEvents) {
      throwIfAborted(signal)
      const input = trackInputs.get(event.trackId)
      const track = trackMap.get(event.trackId)
      const dryBuffer = loadedBuffers.get(event.assetId)
      if (!input || !track || !dryBuffer) {
        continue
      }

      const playbackBuffer = getOrComputeAutoPitchBuffer(
        offlineCtx,
        track,
        event.assetId,
        dryBuffer,
        autoPitchCache,
      )
      if (track.fx.autoPitchEnabled) {
        await new Promise<void>((resolve) => {
          globalThis.setTimeout(resolve, 0)
        })
      }

      const when = Math.max(0, ticksToSeconds(event.offsetTicks, bpm))
      const safePlaybackRate = Math.max(0.25, Math.min(4.0, event.playbackRate))
      const offsetSec = Math.max(0, event.audioOffsetSec)
      const maxAvailableSourceSec = Math.max(0, playbackBuffer.duration - offsetSec)
      const playDurSec = Math.min(event.remainingDurationSec, maxAvailableSourceSec / safePlaybackRate)
      if (playDurSec <= 0.01) {
        continue
      }

      const source = offlineCtx.createBufferSource()
      source.buffer = playbackBuffer
      source.playbackRate.setValueAtTime(safePlaybackRate, when)

      const clipGain = offlineCtx.createGain()
      applyClipFadeEnvelope(clipGain.gain, when, playDurSec, {
        fadeInSec: event.fadeInSec,
        fadeOutSec: event.fadeOutSec,
        clipElapsedSec: event.clipElapsedSec,
        clipTotalDurationSec: event.clipTotalDurationSec,
      })

      source.connect(clipGain)
      clipGain.connect(input)
      source.start(when, offsetSec, playDurSec)
    }

    throwIfAborted(signal)
    onPhase?.('rendering')

    const rendered = await offlineCtx.startRendering()
    throwIfAborted(signal)

    const left = rendered.getChannelData(0).slice()
    const right = rendered.numberOfChannels > 1 ? rendered.getChannelData(1).slice() : left.slice()

    return {
      left,
      right,
      sampleRate: rendered.sampleRate,
      durationSec: rendered.duration,
    }
  } finally {
    for (const chain of builtFxChains) {
      disposeFxChain(chain)
    }
  }
}
