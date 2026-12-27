import { AlertTriangle } from 'lucide-react'
import { memo, useEffect, useRef, type RefObject } from 'react'
import {
  computeChannelPeak,
  computePcmColumnMetrics,
  computeVisibleWaveformSlice,
} from '../../audio/waveformViewport.ts'
import type { AssetPeaksStatus } from '../../types/studio.ts'

const MAX_CANVAS_BACKING_WIDTH = 8192
const VIEWPORT_OVERSCAN_PX = 240
const audioBufferPeakCache = new WeakMap<AudioBuffer, number>()

export interface WaveformCanvasProps {
  readonly assetId: string | null
  readonly peaks: readonly number[] | null
  readonly audioBuffer?: AudioBuffer | null
  readonly status: AssetPeaksStatus
  readonly color: string
  readonly clipName: string
  readonly startRatio?: number
  readonly endRatio?: number
  readonly gain?: number
  readonly scrollContainerRef?: RefObject<HTMLElement | null>
  readonly clipLeftPx?: number
  readonly clipWidthPx?: number
}

function WaveformCanvasInner({
  assetId,
  peaks,
  audioBuffer = null,
  status,
  color,
  clipName,
  startRatio = 0,
  endRatio = 1,
  gain = 1,
  scrollContainerRef,
  clipLeftPx = 0,
  clipWidthPx,
}: WaveformCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const safeStartRatio = Math.max(0, Math.min(1, Number.isFinite(startRatio) ? startRatio : 0))
  const safeEndRatio = Math.max(
    safeStartRatio,
    Math.min(1, Number.isFinite(endRatio) ? endRatio : 1),
  )
  const safeGain = Number.isFinite(gain) ? Math.max(0, Math.min(2, gain)) : 1

  const hasBuffer = Boolean(audioBuffer && audioBuffer.length > 0)
  const hasPeaks = Boolean(peaks && peaks.length > 0)

  useEffect(() => {
    if (status === 'missing' || (!hasBuffer && (status !== 'ready' || !hasPeaks))) {
      return
    }
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) {
      return
    }

    let rafId: number | null = null
    let lastDrawKey: {
      offsetPx: number
      drawWidthPx: number
      sliceStartRatio: number
      sliceEndRatio: number
      height: number
      dpr: number
      gain: number
    } | null = null

    const draw = () => {
      const containerWidth = Math.max(1, Math.floor(container.clientWidth))
      const height = Math.max(1, Math.floor(container.clientHeight))
      const effectiveClipWidth =
        clipWidthPx !== undefined && Number.isFinite(clipWidthPx) && clipWidthPx > 0
          ? clipWidthPx
          : containerWidth
      const scrollEl = scrollContainerRef?.current ?? null
      const viewportLeftPx = scrollEl ? scrollEl.scrollLeft : 0
      const viewportWidthPx =
        scrollEl && scrollEl.clientWidth > 0 ? scrollEl.clientWidth : effectiveClipWidth

      const slice = computeVisibleWaveformSlice({
        clipLeftPx,
        clipWidthPx: effectiveClipWidth,
        viewportLeftPx,
        viewportWidthPx,
        overscanPx: VIEWPORT_OVERSCAN_PX,
        startRatio: safeStartRatio,
        endRatio: safeEndRatio,
      })

      if (!slice.isVisible || slice.drawWidthPx <= 0) {
        return
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (
        lastDrawKey &&
        lastDrawKey.offsetPx === slice.offsetPx &&
        lastDrawKey.drawWidthPx === slice.drawWidthPx &&
        lastDrawKey.sliceStartRatio === slice.sliceStartRatio &&
        lastDrawKey.sliceEndRatio === slice.sliceEndRatio &&
        lastDrawKey.height === height &&
        lastDrawKey.dpr === dpr &&
        lastDrawKey.gain === safeGain
      ) {
        return
      }
      lastDrawKey = {
        offsetPx: slice.offsetPx,
        drawWidthPx: slice.drawWidthPx,
        sliceStartRatio: slice.sliceStartRatio,
        sliceEndRatio: slice.sliceEndRatio,
        height,
        dpr,
        gain: safeGain,
      }
      const cssDrawWidth = Math.max(1, slice.drawWidthPx)
      const backingCssWidth = Math.max(
        1,
        Math.min(Math.ceil(cssDrawWidth), Math.floor(MAX_CANVAS_BACKING_WIDTH / dpr)),
      )

      canvas.width = Math.floor(backingCssWidth * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${cssDrawWidth}px`
      canvas.style.height = `${height}px`
      canvas.style.transform = `translate3d(${slice.offsetPx}px, 0, 0)`

      const context = canvas.getContext('2d')
      if (!context) {
        return
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.clearRect(0, 0, backingCssWidth, height)

      const centerY = height / 2
      const maxHalfHeight = Math.max(2, height * 0.48)
      const barStep = 2
      const barWidth = 1
      const barCount = Math.max(1, Math.ceil(backingCssWidth / barStep))

      context.fillStyle = color

      if (safeGain > 0 && audioBuffer && audioBuffer.length > 0) {
        const channelData = audioBuffer.getChannelData(0)
        let sourcePeak = audioBufferPeakCache.get(audioBuffer)
        if (sourcePeak === undefined) {
          sourcePeak = computeChannelPeak(channelData)
          audioBufferPeakCache.set(audioBuffer, sourcePeak)
        }
        const { peaks: colPeaks, rms: colRms } = computePcmColumnMetrics(
          channelData,
          slice.sliceStartRatio,
          slice.sliceEndRatio,
          barCount,
          sourcePeak,
        )

        context.globalAlpha = 0.36
        for (let i = 0; i < barCount; i++) {
          const peakVal = Math.min(1, colPeaks[i] * safeGain)
          if (peakVal <= 0.001) continue
          const half = Math.max(1, peakVal * maxHalfHeight)
          context.fillRect(i * barStep, centerY - half, barWidth, half * 2)
        }

        context.globalAlpha = 0.92
        for (let i = 0; i < barCount; i++) {
          const rmsVal = Math.min(1, colRms[i] * safeGain)
          if (rmsVal <= 0.001) continue
          const half = Math.max(1, rmsVal * maxHalfHeight)
          context.fillRect(i * barStep, centerY - half, barWidth, half * 2)
        }
      } else if (safeGain > 0 && peaks && peaks.length > 0) {
        const startPeakIndex = Math.min(
          peaks.length - 1,
          Math.floor(slice.sliceStartRatio * peaks.length),
        )
        const endPeakIndex = Math.max(
          startPeakIndex + 1,
          Math.min(peaks.length, Math.ceil(slice.sliceEndRatio * peaks.length)),
        )
        const sliceLength = Math.max(1, endPeakIndex - startPeakIndex)

        context.globalAlpha = 0.82
        for (let i = 0; i < barCount; i++) {
          let maxVal = 0
          if (sliceLength >= barCount) {
            const peakIdx =
              startPeakIndex +
              Math.min(sliceLength - 1, Math.floor((i * sliceLength) / barCount))
            const endIdx = Math.min(
              endPeakIndex,
              Math.max(
                peakIdx + 1,
                startPeakIndex + Math.floor(((i + 1) * sliceLength) / barCount),
              ),
            )
            for (let j = peakIdx; j < endIdx && j < peaks.length; j++) {
              const val = peaks[j]
              if (val > maxVal) {
                maxVal = val
              }
            }
          } else {
            const pos = barCount === 1 ? 0 : (i * (sliceLength - 1)) / (barCount - 1)
            const leftIdx = startPeakIndex + Math.floor(pos)
            const rightIdx = Math.min(endPeakIndex - 1, leftIdx + 1)
            const frac = pos - Math.floor(pos)
            const leftVal = peaks[leftIdx] ?? 0
            const rightVal = peaks[rightIdx] ?? leftVal
            maxVal = leftVal + (rightVal - leftVal) * frac
          }
          const shaped = Math.pow(Math.max(0, Math.min(1, maxVal)), 1.4)
          const scaled = Math.min(1, shaped * safeGain)
          if (scaled <= 0.001) continue
          const half = Math.max(1, scaled * maxHalfHeight)
          context.fillRect(i * barStep, centerY - half, barWidth, half * 2)
        }
      }

      context.globalAlpha = 0.25
      context.fillRect(0, centerY - 0.5, backingCssWidth, 1)
    }

    const scheduleDraw = () => {
      if (rafId !== null) {
        return
      }
      rafId = window.requestAnimationFrame(() => {
        rafId = null
        draw()
      })
    }

    draw()

    const scrollEl = scrollContainerRef?.current ?? null
    if (scrollEl) {
      scrollEl.addEventListener('scroll', scheduleDraw, { passive: true })
    }

    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(scheduleDraw)
      observer.observe(container)
      if (scrollEl) {
        observer.observe(scrollEl)
      }
    }

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
      }
      if (scrollEl) {
        scrollEl.removeEventListener('scroll', scheduleDraw)
      }
      observer?.disconnect()
    }
  }, [
    status,
    peaks,
    audioBuffer,
    hasBuffer,
    hasPeaks,
    color,
    safeStartRatio,
    safeEndRatio,
    safeGain,
    scrollContainerRef,
    clipLeftPx,
    clipWidthPx,
  ])

  if (status === 'missing') {
    return (
      <div
        data-waveform-status="missing"
        data-asset-id={assetId ?? undefined}
        style={{
          flex: '1 1 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '4px',
          padding: '2px 6px',
          fontSize: '0.65rem',
          color: '#fca5a5',
          backgroundColor: 'rgba(239, 68, 68, 0.12)',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
        }}
        title={`${clipName}: 音声データ欠損`}
      >
        <AlertTriangle size={12} aria-hidden="true" style={{ flexShrink: 0 }} />
        <span>音声データ欠損</span>
      </div>
    )
  }

  if (!hasBuffer && (status === 'loading' || !hasPeaks)) {
    return (
      <div
        data-waveform-status="loading"
        data-asset-id={assetId ?? undefined}
        aria-hidden="true"
        style={{
          flex: '1 1 auto',
          display: 'flex',
          alignItems: 'center',
          padding: '0 6px',
        }}
      >
        <span
          style={{
            display: 'block',
            width: '100%',
            height: '2px',
            borderRadius: '999px',
            backgroundColor: color,
            opacity: 0.25,
          }}
        />
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      style={{
        flex: '1 1 auto',
        position: 'relative',
        minHeight: 0,
        width: '100%',
        overflow: 'hidden',
      }}
    >
      <canvas
        ref={canvasRef}
        data-waveform-status="ready"
        data-asset-id={assetId ?? undefined}
        data-slice-start={safeStartRatio.toFixed(3)}
        data-slice-end={safeEndRatio.toFixed(3)}
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          pointerEvents: 'none',
          display: 'block',
        }}
      />
    </div>
  )
}

export const WaveformCanvas = memo(WaveformCanvasInner)
