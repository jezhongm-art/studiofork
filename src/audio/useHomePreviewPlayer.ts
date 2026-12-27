import { useCallback, useEffect, useRef, useState } from 'react'
import { downloadRecordingAsset, fetchPublicProject } from '../cloud/cloudClient.ts'
import { getEffectiveClipDurationTicks } from '../domain/timebase.ts'
import { getAssetStore } from '../storage/assetStore.ts'
import { sanitizeProject } from '../storage/projectStore.ts'
import type { LoopRange, Project } from '../types/studio.ts'
import type { WebAudioEngineInstance } from './webAudioEngine.ts'

type WebAudioEngineModule = typeof import('./webAudioEngine.ts')

let cachedWebAudioModule: WebAudioEngineModule | null = null
let preloadPromise: Promise<WebAudioEngineModule> | null = null

/**
 * Dynamically preloads webAudioEngine.ts without inflating the initial JS bundle.
 * Once resolved, cachedWebAudioModule allows synchronous AudioContext creation on
 * the first tap (preventing iOS Safari gesture-expiry silence).
 */
export function preloadPreviewEngine(): Promise<WebAudioEngineModule> {
  if (!preloadPromise) {
    preloadPromise = import('./webAudioEngine.ts')
      .then((mod) => {
        cachedWebAudioModule = mod
        return mod
      })
      .catch((error) => {
        preloadPromise = null
        throw error
      })
  }
  return preloadPromise
}

export function computePreviewTotalTicks(project: Project): number {
  const maxClipEndTick = project.tracks.reduce(
    (projectMax, track) =>
      track.clips.reduce(
        (trackMax, clip) =>
          Math.max(trackMax, clip.startTick + getEffectiveClipDurationTicks(clip, project.bpm)),
        projectMax,
      ),
    0,
  )
  return Math.max(project.loop.endTick, maxClipEndTick, 1)
}

export function resolvePreviewLoop(project: Project, totalTicks: number): LoopRange {
  if (project.loop.enabled && project.loop.endTick > project.loop.startTick) {
    return project.loop
  }
  return {
    enabled: true,
    startTick: 0,
    endTick: totalTicks,
  }
}

export type PreviewSeekTarget =
  | { readonly kind: 'local'; readonly project: Project }
  | { readonly kind: 'public'; readonly feedProjectId: string }

export interface HomePreviewPlayer {
  readonly activeId: string | null
  readonly loadingId: string | null
  readonly previewError: string | null
  readonly toggleLocalPreview: (cardId: string, project: Project) => void
  readonly togglePublicPreview: (cardId: string, feedProjectId: string) => void
  readonly seekPreview: (cardId: string, ratio: number, target: PreviewSeekTarget) => void
  readonly stopPreview: () => void
  readonly setPlayheadRef: (cardId: string, el: HTMLElement | null) => void
}

/**
 * Single-instance, lazy-loaded inline preview player for HomePage cards.
 * Dynamically imports webAudioEngine.ts on first play so the initial JS bundle stays lean,
 * updates mini-timeline playheads via direct DOM refs (60fps, 0 React re-renders),
 * and reliably disposes audio on unmount / React 19 StrictMode cleanup.
 */
export function useHomePreviewPlayer(): HomePreviewPlayer {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [previewError, setPreviewError] = useState<string | null>(null)

  const engineRef = useRef<WebAudioEngineInstance | null>(null)
  const unsubscribeFrameRef = useRef<(() => void) | null>(null)
  const activeCardIdRef = useRef<string | null>(null)
  const activeTotalTicksRef = useRef<number>(1)
  const playheadRefsRef = useRef<Map<string, HTMLElement>>(new Map())
  const publicCacheRef = useRef<Map<string, Project>>(new Map())
  const requestGenRef = useRef<number>(0)
  const disposedRef = useRef<boolean>(false)

  const hidePlayheadDom = useCallback((cardId: string | null) => {
    if (!cardId) return
    const el = playheadRefsRef.current.get(cardId)
    if (el) {
      el.style.opacity = '0'
      el.style.width = '0%'
    }
  }, [])

  const updatePlayheadDom = useCallback(
    (cardId: string | null, tick: number, totalTicks: number) => {
      if (!cardId) return
      const el = playheadRefsRef.current.get(cardId)
      if (!el) return
      const pct = Math.min(100, Math.max(0, (tick / Math.max(totalTicks, 1)) * 100))
      el.style.width = `${pct.toFixed(2)}%`
      el.style.opacity = '1'
    },
    [],
  )

  const setPlayheadRef = useCallback(
    (cardId: string, el: HTMLElement | null) => {
      if (el) {
        playheadRefsRef.current.set(cardId, el)
        if (activeCardIdRef.current === cardId && engineRef.current) {
          updatePlayheadDom(
            cardId,
            engineRef.current.transport.getCurrentTick(),
            activeTotalTicksRef.current,
          )
        } else {
          el.style.opacity = '0'
          el.style.width = '0%'
        }
      } else {
        playheadRefsRef.current.delete(cardId)
      }
    },
    [updatePlayheadDom],
  )

  const beginSwitch = useCallback((): number => {
    const gen = ++requestGenRef.current
    hidePlayheadDom(activeCardIdRef.current)
    activeCardIdRef.current = null
    if (engineRef.current) {
      engineRef.current.transport.stop()
    }
    return gen
  }, [hidePlayheadDom])

  const stopPreview = useCallback(() => {
    beginSwitch()
    setLoadingId(null)
    setActiveId(null)
  }, [beginSwitch])

  const mountAndStartEngine = useCallback(
    (
      mod: WebAudioEngineModule,
      cardId: string,
      project: Project,
      totalTicks: number,
      previewLoop: LoopRange,
      startTick: number,
      gen: number,
    ) => {
      if (disposedRef.current || gen !== requestGenRef.current) {
        return
      }
      const created = mod.createWebAudioEngine({
        initialProject: project,
        assetStore: getAssetStore(),
      })
      if (disposedRef.current || gen !== requestGenRef.current) {
        created.audioEngine.dispose()
        return
      }
      engineRef.current = created
      unsubscribeFrameRef.current = created.transport.subscribeFrame((tick) => {
        updatePlayheadDom(activeCardIdRef.current, tick, activeTotalTicksRef.current)
      })
      created.transport.setBpm(project.bpm)
      created.transport.setLoop(previewLoop)
      created.transport.seek(startTick)
      activeCardIdRef.current = cardId
      activeTotalTicksRef.current = totalTicks
      setLoadingId(null)
      setPreviewError(null)
      setActiveId(cardId)
      created.transport.play()
      void created.audioEngine.resumeAudio()
      updatePlayheadDom(cardId, startTick, totalTicks)
    },
    [updatePlayheadDom],
  )

  const startProjectWithGen = useCallback(
    async (
      cardId: string,
      project: Project,
      startRatio: number | undefined,
      gen: number,
    ): Promise<void> => {
      const totalTicks = computePreviewTotalTicks(project)
      const previewLoop = resolvePreviewLoop(project, totalTicks)
      const clampedRatio =
        startRatio !== undefined ? Math.min(1, Math.max(0, startRatio)) : 0
      const startTick = Math.round(clampedRatio * totalTicks)

      const existingEngine = engineRef.current
      if (existingEngine) {
        if (disposedRef.current || gen !== requestGenRef.current) {
          return
        }
        existingEngine.transport.stop()
        existingEngine.audioEngine.syncProject(project)
        existingEngine.transport.setBpm(project.bpm)
        existingEngine.transport.setLoop(previewLoop)
        existingEngine.transport.seek(startTick)
        activeCardIdRef.current = cardId
        activeTotalTicksRef.current = totalTicks
        setLoadingId(null)
        setPreviewError(null)
        setActiveId(cardId)
        existingEngine.transport.play()
        updatePlayheadDom(cardId, startTick, totalTicks)
        return
      }

      if (cachedWebAudioModule) {
        mountAndStartEngine(
          cachedWebAudioModule,
          cardId,
          project,
          totalTicks,
          previewLoop,
          startTick,
          gen,
        )
        return
      }

      setLoadingId(cardId)
      setPreviewError(null)

      try {
        const mod = await preloadPreviewEngine()
        mountAndStartEngine(mod, cardId, project, totalTicks, previewLoop, startTick, gen)
      } catch {
        if (disposedRef.current || gen !== requestGenRef.current) {
          return
        }
        setLoadingId(null)
        setPreviewError('試聴エンジンの初期化に失敗しました。')
      }
    },
    [mountAndStartEngine, updatePlayheadDom],
  )

  const toggleLocalPreview = useCallback(
    (cardId: string, project: Project) => {
      if (activeCardIdRef.current === cardId) {
        stopPreview()
        return
      }
      const gen = beginSwitch()
      void startProjectWithGen(cardId, project, undefined, gen)
    },
    [beginSwitch, startProjectWithGen, stopPreview],
  )

  const playPublicWithRatio = useCallback(
    (cardId: string, feedProjectId: string, startRatio?: number) => {
      const gen = beginSwitch()

      getAssetStore().setRemoteAssetFetcher?.(downloadRecordingAsset)

      const cached = publicCacheRef.current.get(feedProjectId)
      if (cached) {
        void startProjectWithGen(cardId, cached, startRatio, gen)
        return
      }

      setActiveId(null)
      setLoadingId(cardId)
      setPreviewError(null)

      void (async () => {
        try {
          const record = await fetchPublicProject(feedProjectId)
          if (disposedRef.current || gen !== requestGenRef.current) {
            return
          }
          const sanitized = record ? sanitizeProject(record.payload) : null
          if (!sanitized) {
            setLoadingId(null)
            setPreviewError('公開楽曲の試聴データを読み込めませんでした。')
            return
          }
          const resolved: Project = { ...sanitized, id: feedProjectId }
          publicCacheRef.current.set(feedProjectId, resolved)
          await startProjectWithGen(cardId, resolved, startRatio, gen)
        } catch {
          if (disposedRef.current || gen !== requestGenRef.current) {
            return
          }
          setLoadingId(null)
          setPreviewError('公開楽曲の取得に失敗しました。通信環境を確認してください。')
        }
      })()
    },
    [beginSwitch, startProjectWithGen],
  )

  const togglePublicPreview = useCallback(
    (cardId: string, feedProjectId: string) => {
      if (activeCardIdRef.current === cardId) {
        stopPreview()
        return
      }
      playPublicWithRatio(cardId, feedProjectId)
    },
    [playPublicWithRatio, stopPreview],
  )

  const seekPreview = useCallback(
    (cardId: string, ratio: number, target: PreviewSeekTarget) => {
      const clamped = Math.min(1, Math.max(0, ratio))
      if (activeCardIdRef.current === cardId && engineRef.current) {
        const tick = Math.round(clamped * activeTotalTicksRef.current)
        engineRef.current.transport.seek(tick)
        updatePlayheadDom(cardId, tick, activeTotalTicksRef.current)
        return
      }
      if (target.kind === 'local') {
        const gen = beginSwitch()
        void startProjectWithGen(cardId, target.project, clamped, gen)
      } else {
        playPublicWithRatio(cardId, target.feedProjectId, clamped)
      }
    },
    [beginSwitch, playPublicWithRatio, startProjectWithGen, updatePlayheadDom],
  )

  useEffect(() => {
    disposedRef.current = false
    const playheadRefs = playheadRefsRef.current
    return () => {
      disposedRef.current = true
      requestGenRef.current += 1
      unsubscribeFrameRef.current?.()
      unsubscribeFrameRef.current = null
      if (engineRef.current) {
        engineRef.current.audioEngine.dispose()
        engineRef.current = null
      }
      activeCardIdRef.current = null
      playheadRefs.clear()
    }
  }, [])

  return {
    activeId,
    loadingId,
    previewError,
    toggleLocalPreview,
    togglePublicPreview,
    seekPreview,
    stopPreview,
    setPlayheadRef,
  }
}
