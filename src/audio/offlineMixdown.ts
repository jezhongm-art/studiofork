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
  AMP_CAB_Q,
  AMP_HPF_HZ,
  AMP_HPF_Q,
  COMP_ATTACK_SEC,
  COMP_KNEE_DB,
  COMP_RELEASE_SEC,
  computeAmpCabinetCutoffHz,
  computeAmpMakeupGain,
  computeAmpPreGain,
  computeCompressorMakeupGain,
  createGuitarAmpCurve,
  EQ_HIGH_HZ,
  EQ_LOW_HZ,
  EQ_MID_HZ,
  EQ_MID_Q,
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
  getEffectiveClipDurationTicks,
  TICKS_PER_BAR,
  ticksToSeconds,
} from '../domain/timebase.ts'
import {
  MAX_PROJECT_TICKS,
  type AssetStorePort,
  type Project,
  type Tick,
  type Track,
} from '../types/studio.ts'
import { collectScheduledEvents, type AudioScheduledEvent } from './scheduler.ts'
import { scheduleDrumRow, scheduleSynthNote } from './synthPrimitives.ts'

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

function computeProjectEndTick(project: Project, bpm: number): Tick {
  const audibleTracks = project.tracks.filter((track) => isTrackAudible(track, project.tracks))
  let maxEnd = 0
  for (const track of audibleTracks) {
    for (const clip of track.clips) {
      const end = clip.startTick + getEffectiveClipDurationTicks(clip, bpm)
      if (end > maxEnd) {
        maxEnd = end
      }
    }
  }
  if (maxEnd <= 0) {
    maxEnd = project.loop.endTick > 0 ? project.loop.endTick : TICKS_PER_BAR
  }
  return Math.min(MAX_PROJECT_TICKS, Math.max(TICKS_PER_BAR, maxEnd))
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
): GainNode {
  const fxInput = ctx.createGain()
  fxInput.gain.setValueAtTime(1, 0)
  let head: AudioNode = fxInput

  if (isEqActive(track.fx)) {
    const eq = resolveTrackEqParams(track.fx)
    const low = ctx.createBiquadFilter()
    low.type = 'lowshelf'
    low.frequency.setValueAtTime(EQ_LOW_HZ, 0)
    low.gain.setValueAtTime(eq.lowDb, 0)

    const mid = ctx.createBiquadFilter()
    mid.type = 'peaking'
    mid.frequency.setValueAtTime(EQ_MID_HZ, 0)
    mid.Q.setValueAtTime(EQ_MID_Q, 0)
    mid.gain.setValueAtTime(eq.midDb, 0)

    const high = ctx.createBiquadFilter()
    high.type = 'highshelf'
    high.frequency.setValueAtTime(EQ_HIGH_HZ, 0)
    high.gain.setValueAtTime(eq.highDb, 0)

    head.connect(low)
    low.connect(mid)
    mid.connect(high)
    head = high
  }

  if (isCompressorActive(track.fx)) {
    const c = resolveTrackCompressorParams(track.fx)
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.setValueAtTime(c.thresholdDb, 0)
    comp.ratio.setValueAtTime(c.ratio, 0)
    comp.knee.setValueAtTime(COMP_KNEE_DB, 0)
    comp.attack.setValueAtTime(COMP_ATTACK_SEC, 0)
    comp.release.setValueAtTime(COMP_RELEASE_SEC, 0)

    const makeup = ctx.createGain()
    makeup.gain.setValueAtTime(computeCompressorMakeupGain(c.thresholdDb, c.ratio), 0)

    head.connect(comp)
    comp.connect(makeup)
    head = makeup
  }

  if (isAmpActive(track.fx)) {
    const a = resolveTrackAmpParams(track.fx)
    const hpf = ctx.createBiquadFilter()
    hpf.type = 'highpass'
    hpf.frequency.setValueAtTime(AMP_HPF_HZ, 0)
    hpf.Q.setValueAtTime(AMP_HPF_Q, 0)

    const preGain = ctx.createGain()
    preGain.gain.setValueAtTime(computeAmpPreGain(a.drive), 0)

    const shaper = ctx.createWaveShaper()
    shaper.curve = createGuitarAmpCurve(a.drive)
    shaper.oversample = '2x'

    const cab = ctx.createBiquadFilter()
    cab.type = 'lowpass'
    cab.frequency.setValueAtTime(computeAmpCabinetCutoffHz(a.tone), 0)
    cab.Q.setValueAtTime(AMP_CAB_Q, 0)

    const makeup = ctx.createGain()
    makeup.gain.setValueAtTime(computeAmpMakeupGain(a.drive), 0)

    head.connect(hpf)
    hpf.connect(preGain)
    preGain.connect(shaper)
    shaper.connect(cab)
    cab.connect(makeup)
    head = makeup
  }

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

  head.connect(autoGain)
  autoGain.connect(gain)
  gain.connect(panner)
  panner.connect(masterGain)

  return fxInput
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
  if (!isWithinAutoPitchDurationLimit(dryBuffer.duration)) {
    return dryBuffer
  }
  const params = resolveTrackAutoPitchParams(track.fx)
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
}: RenderProjectMixdownOptions): Promise<MixdownResult> {
  throwIfAborted(signal)
  onPhase?.('preparing')

  const bpm = clampBpm(project.bpm)
  const endTick = computeProjectEndTick(project, bpm)
  const contentDurationSec = ticksToSeconds(endTick, bpm)
  const totalDurationSec = contentDurationSec + MIXDOWN_RELEASE_TAIL_SEC
  const totalFrames = Math.max(1, Math.ceil(totalDurationSec * MIXDOWN_SAMPLE_RATE))

  const offlineCtx = new OfflineAudioContext(2, totalFrames, MIXDOWN_SAMPLE_RATE)

  // Master gain + safety limiter matching live engine
  const masterGain = offlineCtx.createGain()
  masterGain.gain.setValueAtTime(0.9, 0)

  const limiter = offlineCtx.createDynamicsCompressor()
  limiter.threshold.setValueAtTime(-1, 0)
  limiter.knee.setValueAtTime(6, 0)
  limiter.ratio.setValueAtTime(20, 0)
  limiter.attack.setValueAtTime(0.003, 0)
  limiter.release.setValueAtTime(0.1, 0)

  masterGain.connect(limiter)
  limiter.connect(offlineCtx.destination)

  const audibleTracks = project.tracks.filter((track) => isTrackAudible(track, project.tracks))
  const trackMap = new Map<string, Track>()
  const trackInputs = new Map<string, GainNode>()
  for (const track of audibleTracks) {
    trackMap.set(track.id, track)
    trackInputs.set(track.id, buildTrackChain(offlineCtx, track, masterGain, bpm, endTick))
  }

  // Disable loop wrapping for linear offline mixdown
  const linearProject: Project = {
    ...project,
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
    source.connect(input)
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
}
