import { isTrackAudible } from '../domain/audible.ts'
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
  type StudioTransportSnapshot,
  type Tick,
  type TransportPhase,
  type TransportPort,
} from '../types/studio.ts'
import { collectScheduledEvents, type AudioScheduledEvent } from './scheduler.ts'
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

interface TrackBus {
  readonly gain: GainNode
  readonly panner: StereoPannerNode
}

interface ActiveAudioSource {
  readonly source: AudioBufferSourceNode
  readonly gain: GainNode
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
  let limiter: DynamicsCompressorNode | null = null
  let auditionGain: GainNode | null = null
  const trackBuses = new Map<string, TrackBus>()
  const polyPool = createPolyVoicePool(20)
  const activeAudioSources = new Set<ActiveAudioSource>()
  const missingLoggedAssets = new Set<string>()
  const preloadedAssets = new Set<string>()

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

  function applyTrackBusParams(audioCtx: AudioContext, targetProject: Project): void {
    const now = audioCtx.currentTime
    const activeIds = new Set<string>()
    for (const track of targetProject.tracks) {
      activeIds.add(track.id)
      const audible = isTrackAudible(track, targetProject.tracks)
      const targetGain = audible ? Math.min(1, Math.max(0, track.volume)) : 0
      const targetPan = Math.min(1, Math.max(-1, track.pan))
      let bus = trackBuses.get(track.id)
      if (!bus && masterGain) {
        const gain = audioCtx.createGain()
        const panner = audioCtx.createStereoPanner()
        gain.gain.setValueAtTime(targetGain, now)
        panner.pan.setValueAtTime(targetPan, now)
        gain.connect(panner)
        panner.connect(masterGain)
        bus = { gain, panner }
        trackBuses.set(track.id, bus)
      } else if (bus) {
        bus.gain.gain.setTargetAtTime(targetGain, now, PARAM_TIME_CONSTANT_SEC)
        bus.panner.pan.setTargetAtTime(targetPan, now, PARAM_TIME_CONSTANT_SEC)
      }
    }
    for (const [trackId, bus] of trackBuses.entries()) {
      if (!activeIds.has(trackId)) {
        try {
          bus.gain.disconnect()
          bus.panner.disconnect()
        } catch {
          // ignore
        }
        trackBuses.delete(trackId)
      }
    }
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

      const nextLimiter = created.createDynamicsCompressor()
      nextLimiter.threshold.setValueAtTime(-1, created.currentTime)
      nextLimiter.knee.setValueAtTime(6, created.currentTime)
      nextLimiter.ratio.setValueAtTime(12, created.currentTime)
      nextLimiter.attack.setValueAtTime(0.003, created.currentTime)
      nextLimiter.release.setValueAtTime(0.1, created.currentTime)

      const nextAudition = created.createGain()
      nextAudition.gain.value = 0.85

      nextAudition.connect(nextMaster)
      nextMaster.connect(nextLimiter)
      nextLimiter.connect(created.destination)

      ctx = created
      masterGain = nextMaster
      limiter = nextLimiter
      auditionGain = nextAudition

      const createdGen = lifecycleGen
      stateChangeHandler = () => {
        if (!ctx || createdGen !== lifecycleGen) return
        const state = ctx.state as string
        if (state === 'interrupted') {
          console.info('[audio]', { event: 'interrupted' })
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
    polyPool.stopAll(fadeSec)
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

        const source = ctx.createBufferSource()
        source.buffer = buffer
        source.playbackRate.setValueAtTime(safePlaybackRate, startWhen)

        const clipGain = ctx.createGain()
        clipGain.gain.setValueAtTime(1.0, startWhen)

        source.connect(clipGain)
        clipGain.connect(currentBus.gain)

        const entry: ActiveAudioSource = { source, gain: clipGain }
        activeAudioSources.add(entry)
        source.onended = () => {
          activeAudioSources.delete(entry)
          try {
            source.disconnect()
            clipGain.disconnect()
          } catch {
            // ignore
          }
        }

        source.start(startWhen, offsetSec)
        source.stop(startWhen + playDurSec)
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
        scheduleDrumRow(ctx, bus.gain, whenAudioSec, event.rowId, event.rowLabel, 0.85)
        continue
      }

      if (event.kind === 'midi') {
        const durSec = Math.max(0.03, ticksToSeconds(event.durationTicks, bpm))
        let handleRef: ReturnType<typeof scheduleSynthNote> | null = null
        const handle = scheduleSynthNote(
          ctx,
          bus.gain,
          whenAudioSec,
          event.pitch,
          durSec,
          event.velocity,
          {
            onEnded: () => {
              if (handleRef) {
                polyPool.removeVoice(handleRef)
              }
            },
          },
        )
        handleRef = handle
        polyPool.addVoice(null, handle)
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
    if (document.visibilityState === 'visible' && isPlayingState() && !usingFallback && ctx) {
      const lag = ctx.currentTime - lastSchedulerAudioSec
      if (lastSchedulerAudioSec > 0 && lag > TAB_LAG_RESYNC_SEC) {
        anchorTick = computeAudioLiveTick(ctx.currentTime).tick
        anchorAudioSec = ctx.currentTime
        lastSchedulerAudioSec = ctx.currentTime
        scheduledOffsetTicks = 0
        cancelActiveSources()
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
      teardownFallback()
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
        preloadAudioAssets(nextProject)
      }
    },

    getAudioContext(): AudioContext | null {
      return ctx
    },

    resumeAudio(): Promise<AudioEngineStatus> {
      return resumeAudioContextSync()
    },

    triggerKeyNoteOn(noteId: string, pitch: number, velocity = 0.8): void {
      const audioCtx = ensureAudioContext()
      if (!audioCtx || !auditionGain) {
        return
      }
      void resumeAudioContextSync()
      const handle = scheduleSynthNote(
        audioCtx,
        auditionGain,
        audioCtx.currentTime,
        pitch,
        null,
        velocity,
        { voice: 'triangle', filterHz: 2600, attackSec: 0.008, releaseSec: 0.14 },
      )
      polyPool.addVoice(`key:${noteId}`, handle)
    },

    triggerKeyNoteOff(noteId: string): void {
      polyPool.releaseById(`key:${noteId}`, 0.1)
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

    dispose(): void {
      transport.dispose()
    },
  }

  return { transport, audioEngine }
}
