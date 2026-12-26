import { AlertTriangle } from 'lucide-react'
import { memo, useEffect, useRef } from 'react'
import type { AssetPeaksStatus } from '../../types/studio.ts'

export interface WaveformCanvasProps {
  readonly assetId: string | null
  readonly peaks: readonly number[] | null
  readonly status: AssetPeaksStatus
  readonly color: string
  readonly clipName: string
  readonly startRatio?: number
  readonly endRatio?: number
}

function WaveformCanvasInner({
  assetId,
  peaks,
  status,
  color,
  clipName,
  startRatio = 0,
  endRatio = 1,
}: WaveformCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const safeStartRatio = Math.max(0, Math.min(1, Number.isFinite(startRatio) ? startRatio : 0))
  const safeEndRatio = Math.max(
    safeStartRatio,
    Math.min(1, Number.isFinite(endRatio) ? endRatio : 1),
  )

  useEffect(() => {
    if (status !== 'ready' || !peaks || peaks.length === 0) {
      return
    }
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) {
      return
    }

    const draw = () => {
      const width = Math.max(1, Math.floor(container.clientWidth))
      const height = Math.max(1, Math.floor(container.clientHeight))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)

      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`

      const context = canvas.getContext('2d')
      if (!context) {
        return
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.clearRect(0, 0, width, height)

      const startPeakIndex = Math.min(
        peaks.length - 1,
        Math.floor(safeStartRatio * peaks.length),
      )
      const endPeakIndex = Math.max(
        startPeakIndex + 1,
        Math.min(peaks.length, Math.ceil(safeEndRatio * peaks.length)),
      )
      const sliceLength = Math.max(1, endPeakIndex - startPeakIndex)

      const centerY = height / 2
      const maxHalfHeight = Math.max(2, height * 0.44)
      const barStep = Math.max(2, Math.floor(width / Math.min(sliceLength, width)))
      const barWidth = Math.max(1, barStep - 1)
      const barCount = Math.max(1, Math.floor(width / barStep))

      context.fillStyle = color
      context.globalAlpha = 0.82

      for (let i = 0; i < barCount; i++) {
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
        let maxVal = 0
        for (let j = peakIdx; j < endIdx && j < peaks.length; j++) {
          const val = peaks[j]
          if (val > maxVal) {
            maxVal = val
          }
        }
        const half = Math.max(1, maxVal * maxHalfHeight)
        context.fillRect(i * barStep, centerY - half, barWidth, half * 2)
      }

      context.globalAlpha = 0.28
      context.fillRect(0, centerY - 0.5, width, 1)
    }

    draw()

    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(draw)
      observer.observe(container)
      return () => {
        observer.disconnect()
      }
    }
    return undefined
  }, [status, peaks, color, safeStartRatio, safeEndRatio])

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

  if (status === 'loading' || !peaks || peaks.length === 0) {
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
        padding: '2px 0',
      }}
    >
      <canvas
        ref={canvasRef}
        data-waveform-status="ready"
        data-asset-id={assetId ?? undefined}
        data-slice-start={safeStartRatio.toFixed(3)}
        data-slice-end={safeEndRatio.toFixed(3)}
        aria-hidden="true"
        style={{ display: 'block', width: '100%', height: '100%' }}
      />
    </div>
  )
}

export const WaveformCanvas = memo(WaveformCanvasInner)
