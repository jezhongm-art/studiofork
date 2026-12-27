import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { downloadRecordingAsset } from '../cloud/cloudClient.ts'
import {
  clampAbSwitchTick,
  clampUnitRatio,
  computeAbProgressPercent,
  resolveAbSeekTick,
  type SongProjectSnapshot,
} from '../domain/songGit.ts'
import { getAssetStore } from '../storage/assetStore.ts'
import { sanitizeProject } from '../storage/projectStore.ts'
import { computePreviewTotalTicks, preloadPreviewEngine, resolvePreviewLoop } from './useHomePreviewPlayer.ts'
import type { WebAudioEngineInstance } from './webAudioEngine.ts'

export type PrAbSide = 'base' | 'head'

export interface UsePrAbPreviewOptions {
  readonly prId: string | null
  readonly baseSnapshot?: SongProjectSnapshot | null
  readonly headSnapshot?: SongProjectSnapshot | null
  readonly onBeforePlay?: () => void
}

export interface PrAbPreviewController {
  readonly activeSide: PrAbSide | null
  readonly loadingSide: PrAbSide | null
  readonly error: string | null
  readonly canPlayBase: boolean
  readonly canPlayHead: boolean
  readonly playOrSwitch: (side: PrAbSide) => void
  readonly seekByRatio: (ratio: number) => void
  readonly stop: () => void
  readonly progressBarRef: RefObject<HTMLDivElement | null>
}


/**
 * Single-instance, lazy-loaded A/B comparison player for PR detail view.
 * Dynamically imports webAudioEngine.ts on first play, switches between
 * base (targetBranch) and head (sourceBranch) at the same tick position,
 * updates the progress bar via direct DOM ref (60fps, 0 React re-renders),
 * and disposes audio cleanly on PR change or React 19 StrictMode unmount.
 */
export function usePrAbPreview({
  prId,
  baseSnapshot,
  headSnapshot,
  onBeforePlay,
}: UsePrAbPreviewOptions): PrAbPreviewController {
  const [activeSide, setActiveSide] = useState<PrAbSide | null>(null)
  const [loadingSide, setLoadingSide] = useState<PrAbSide | null>(null)
  const [error, setError] = useState<string | null>(null)

  const baseProject = useMemo(
    () => (baseSnapshot ? sanitizeProject(baseSnapshot) : null),
    [baseSnapshot],
  )
  const headProject = useMemo(
    () => (headSnapshot ? sanitizeProject(headSnapshot) : null),
    [headSnapshot],
  )

  const progressBarRef = useRef<HTMLDivElement | null>(null)
  const engineRef = useRef<WebAudioEngineInstance | null>(null)
  const unsubscribeFrameRef = useRef<(() => void) | null>(null)
  const activeSideRef = useRef<PrAbSide | null>(null)
  const activeTotalTicksRef = useRef<number>(1)
  const pendingRatioRef = useRef<number>(0)
  const requestGenRef = useRef<number>(0)
  const disposedRef = useRef<boolean>(false)
  const onBeforePlayRef = useRef<(() => void) | undefined>(onBeforePlay)

  useEffect(() => {
    onBeforePlayRef.current = onBeforePlay
  }, [onBeforePlay])

  const setProgressWidth = useCallback((pct: number) => {
    const el = progressBarRef.current
    if (!el) return
    const clamped = Math.min(100, Math.max(0, pct))
    el.style.width = `${clamped.toFixed(2)}%`
    const slider = el.closest('[role="slider"]')
    if (slider) {
      const rounded = Math.round(clamped)
      const nextVal = String(rounded)
      if (slider.getAttribute('aria-valuenow') !== nextVal) {
        slider.setAttribute('aria-valuenow', nextVal)
        slider.setAttribute('aria-valuetext', `${rounded}%`)
      }
    }
  }, [])

  const updateProgressDom = useCallback(
    (tick: number, totalTicks: number) => {
      setProgressWidth(computeAbProgressPercent(tick, totalTicks))
    },
    [setProgressWidth],
  )

  const stop = useCallback(() => {
    requestGenRef.current += 1
    activeSideRef.current = null
    pendingRatioRef.current = 0
    if (engineRef.current) {
      engineRef.current.transport.stop()
    }
    setProgressWidth(0)
    setLoadingSide(null)
    setActiveSide(null)
  }, [setProgressWidth])

  const playOrSwitch = useCallback(
    (side: PrAbSide) => {
      const nextProject = side === 'base' ? baseProject : headProject
      if (!nextProject) return

      if (activeSideRef.current === side) {
        stop()
        return
      }

      const nextTotalTicks = computePreviewTotalTicks(nextProject)
      const nextLoop = resolvePreviewLoop(nextProject, nextTotalTicks)

      let startTick = 0
      if (activeSideRef.current !== null && engineRef.current) {
        const currentTick = engineRef.current.transport.getCurrentTick()
        startTick = clampAbSwitchTick(currentTick, nextTotalTicks)
      } else if (pendingRatioRef.current > 0) {
        startTick = resolveAbSeekTick(pendingRatioRef.current, nextTotalTicks)
      }

      onBeforePlayRef.current?.()
      getAssetStore().setRemoteAssetFetcher?.(downloadRecordingAsset)

      const gen = ++requestGenRef.current
      const existingEngine = engineRef.current
      if (existingEngine) {
        if (disposedRef.current || gen !== requestGenRef.current) {
          return
        }
        existingEngine.transport.stop()
        existingEngine.audioEngine.syncProject(nextProject)
        existingEngine.transport.setBpm(nextProject.bpm)
        existingEngine.transport.setLoop(nextLoop)
        existingEngine.transport.seek(startTick)
        activeSideRef.current = side
        activeTotalTicksRef.current = nextTotalTicks
        pendingRatioRef.current = 0
        setLoadingSide(null)
        setError(null)
        setActiveSide(side)
        existingEngine.transport.play()
        void existingEngine.audioEngine.resumeAudio()
        updateProgressDom(startTick, nextTotalTicks)
        return
      }

      setLoadingSide(side)
      setError(null)

      void (async () => {
        try {
          const mod = await preloadPreviewEngine()
          if (disposedRef.current || gen !== requestGenRef.current) {
            return
          }
          const created = mod.createWebAudioEngine({
            initialProject: nextProject,
            assetStore: getAssetStore(),
          })
          if (disposedRef.current || gen !== requestGenRef.current) {
            created.audioEngine.dispose()
            return
          }
          engineRef.current = created
          unsubscribeFrameRef.current = created.transport.subscribeFrame((tick) => {
            if (activeSideRef.current === null) return
            updateProgressDom(tick, activeTotalTicksRef.current)
          })
          created.transport.setBpm(nextProject.bpm)
          created.transport.setLoop(nextLoop)
          created.transport.seek(startTick)
          activeSideRef.current = side
          activeTotalTicksRef.current = nextTotalTicks
          pendingRatioRef.current = 0
          setLoadingSide(null)
          setError(null)
          setActiveSide(side)
          created.transport.play()
          void created.audioEngine.resumeAudio()
          updateProgressDom(startTick, nextTotalTicks)
        } catch {
          if (disposedRef.current || gen !== requestGenRef.current) {
            return
          }
          setLoadingSide(null)
          setError('聴き比べプレーヤーの初期化に失敗しました。')
        }
      })()
    },
    [baseProject, headProject, stop, updateProgressDom],
  )

  const seekByRatio = useCallback(
    (ratio: number) => {
      const clamped = clampUnitRatio(ratio)
      if (activeSideRef.current !== null && engineRef.current) {
        const tick = resolveAbSeekTick(clamped, activeTotalTicksRef.current)
        engineRef.current.transport.seek(tick)
        updateProgressDom(tick, activeTotalTicksRef.current)
        return
      }
      pendingRatioRef.current = clamped
      setProgressWidth(clamped * 100)
    },
    [setProgressWidth, updateProgressDom],
  )

  useEffect(() => {
    disposedRef.current = false
    const progressEl = progressBarRef.current
    return () => {
      disposedRef.current = true
      requestGenRef.current += 1
      unsubscribeFrameRef.current?.()
      unsubscribeFrameRef.current = null
      if (engineRef.current) {
        engineRef.current.transport.stop()
        engineRef.current.audioEngine.dispose()
        engineRef.current = null
      }
      activeSideRef.current = null
      pendingRatioRef.current = 0
      if (progressEl) {
        progressEl.style.width = '0%'
      }
      setActiveSide(null)
      setLoadingSide(null)
      setError(null)
    }
  }, [prId])

  return {
    activeSide,
    loadingSide,
    error,
    canPlayBase: baseProject !== null,
    canPlayHead: headProject !== null,
    playOrSwitch,
    seekByRatio,
    stop,
    progressBarRef,
  }
}
