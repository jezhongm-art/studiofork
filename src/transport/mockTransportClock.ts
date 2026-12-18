import {
  MAX_PROJECT_TICKS,
  PPQ,
  type LoopRange,
  type Tick,
  type TransportPort,
  type TransportSnapshot,
} from '../types/studio.ts'
import { clampBpm, clampTick, rebaseAnchor, wrapLoopTick } from '../domain/timebase.ts'

const MAX_FRAME_DELTA_MS = 100

/**
 * External rAF transport clock isolated outside React Context.
 * Emits frame ticks directly to DOM ref subscribers without triggering React re-renders.
 */
export function createMockTransportClock(
  initialBpm: number,
  initialLoop: LoopRange,
): TransportPort {
  let isPlaying = false
  let isRecording = false
  let bpm = clampBpm(initialBpm)
  let loop: LoopRange = { ...initialLoop }

  let anchorTick: Tick = 0
  let anchorPerfMs = 0
  let lastFrameMs = 0
  let rafId: number | null = null

  const discreteListeners = new Set<() => void>()
  const frameListeners = new Set<(tick: Tick) => void>()

  let snapshot: TransportSnapshot = {
    isPlaying,
    isRecording,
    bpm,
    loop,
  }

  function updateSnapshot(): void {
    snapshot = {
      isPlaying,
      isRecording,
      bpm,
      loop,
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

  function cancelFrame(): void {
    if (rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId)
    }
    rafId = null
  }

  function computeLiveTick(nowMs: number): { tick: Tick; reachedMax: boolean } {
    if (!isPlaying) {
      return { tick: anchorTick, reachedMax: false }
    }

    const rawDt = nowMs - lastFrameMs
    if (rawDt > MAX_FRAME_DELTA_MS) {
      anchorPerfMs += rawDt - MAX_FRAME_DELTA_MS
    }
    lastFrameMs = nowMs

    const elapsedSec = Math.max(0, (nowMs - anchorPerfMs) / 1000)
    const rawTick = anchorTick + Math.floor(elapsedSec * (bpm / 60) * PPQ)

    if (rawTick >= MAX_PROJECT_TICKS) {
      return { tick: MAX_PROJECT_TICKS, reachedMax: true }
    }

    if (isRecording) {
      return { tick: rawTick, reachedMax: false }
    }

    const wrapped = wrapLoopTick(rawTick, loop)
    if (wrapped !== rawTick) {
      anchorTick = wrapped
      anchorPerfMs = nowMs
    }
    return { tick: wrapped, reachedMax: false }
  }

  function onFrame(nowMs: number): void {
    if (!isPlaying) {
      rafId = null
      return
    }
    const { tick, reachedMax } = computeLiveTick(nowMs)
    if (reachedMax) {
      anchorTick = MAX_PROJECT_TICKS
      isPlaying = false
      rafId = null
      emitFrame(anchorTick)
      updateSnapshot()
      return
    }
    emitFrame(tick)
    rafId = requestAnimationFrame(onFrame)
  }

  function scheduleNextFrame(): void {
    cancelFrame()
    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(onFrame)
    }
  }

  return {
    getSnapshot(): TransportSnapshot {
      return snapshot
    },

    getCurrentTick(): Tick {
      if (!isPlaying) {
        return anchorTick
      }
      return computeLiveTick(performance.now()).tick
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
      if (isPlaying) {
        return
      }
      if (anchorTick >= MAX_PROJECT_TICKS) {
        anchorTick = 0
      }
      const nowMs = performance.now()
      anchorPerfMs = nowMs
      lastFrameMs = nowMs
      isPlaying = true
      updateSnapshot()
      emitFrame(anchorTick)
      scheduleNextFrame()
    },

    pause(): void {
      if (!isPlaying) {
        return
      }
      const nowMs = performance.now()
      anchorTick = computeLiveTick(nowMs).tick
      isPlaying = false
      cancelFrame()
      emitFrame(anchorTick)
      updateSnapshot()
    },

    stop(): void {
      cancelFrame()
      isPlaying = false
      isRecording = false
      anchorTick = 0
      const nowMs = performance.now()
      anchorPerfMs = nowMs
      lastFrameMs = nowMs
      emitFrame(0)
      updateSnapshot()
    },

    seek(tick: Tick): void {
      const nextTick = clampTick(tick)
      anchorTick = nextTick
      const nowMs = performance.now()
      anchorPerfMs = nowMs
      lastFrameMs = nowMs
      emitFrame(nextTick)
    },

    setBpm(nextBpm: number): void {
      const clamped = clampBpm(nextBpm)
      if (clamped === bpm) {
        return
      }
      if (isPlaying) {
        const nowMs = performance.now()
        const rebased = rebaseAnchor(anchorTick, anchorPerfMs, nowMs, bpm)
        anchorTick = isRecording ? rebased.anchorTick : wrapLoopTick(rebased.anchorTick, loop)
        anchorPerfMs = rebased.anchorPerfMs
        lastFrameMs = nowMs
      }
      bpm = clamped
      updateSnapshot()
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
      updateSnapshot()
    },

    setRecording(active: boolean): void {
      if (isRecording === active) {
        return
      }
      isRecording = active
      updateSnapshot()
    },

    dispose(): void {
      cancelFrame()
      isPlaying = false
      isRecording = false
      discreteListeners.clear()
      frameListeners.clear()
    },
  }
}
