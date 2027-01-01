import {
  Copy,
  Gauge,
  Mic,
  Play,
  RefreshCw,
  RotateCcw,
  Speaker,
  Square,
  Volume2,
  Zap,
} from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { formatMicErrorNotice } from '../../audio/micRecorder.ts'
import {
  acquireAudioInputStream,
  applyZeroLatencySoftClip,
  computeMonoMixedPeak,
  extractAudioProcessingFlags,
  inputGainDbToLinear,
  type AudioInputProcessingFlags,
} from '../../audio/monoInputMixer.ts'
import {
  diagnoseNativeAudio,
  getNativeAudioBackend,
  getNativeInputLevels,
  isNativeAudioAvailable,
  listNativeAudioInputs,
  listNativeAudioOutputs,
  startNativeMonitor,
  stopNativeMonitor,
  type NativeDriverType,
} from '../../audio/nativeAudioInput.ts'
import {
  clampManualLatencyOffsetMs,
  MAX_MANUAL_LATENCY_OFFSET_MS,
  MIN_MANUAL_LATENCY_OFFSET_MS,
} from '../../audio/wavCodec.ts'
import { peakToMeterRatio } from '../../domain/automation.ts'
import {
  computeNoiseFloorFromSamples,
  computeOnsetThreshold,
  computeRecommendedInputGainDb,
  computeTapCalibrationOffsetMs,
  detectOnsetDeltasFromPeaks,
  MAX_INPUT_GAIN_DB,
  MIN_INPUT_GAIN_DB,
  ONSET_CALIBRATION_BEAT_MS,
  ONSET_CALIBRATION_BEATS,
  ONSET_CALIBRATION_COUNT_IN_BEATS,
  ONSET_NOISE_FLOOR_WINDOW_MS,
  ONSET_REFRACTORY_MS,
  ONSET_SEARCH_POST_MS,
  ONSET_SEARCH_PRE_MS,
  type InputPeakSample,
  type NativeBufferSize,
  type NativeMonitorMode,
  type OnsetCalibrationResult,
} from '../../storage/audioCalibrationStore.ts'
import { useStudioSession } from '../../state/studioSessionContext.ts'
import type { AudioLatencyBreakdown, InputChannelMode } from '../../types/studio.ts'
import { ModalFrame } from './ModalFrame.tsx'
import styles from './LatencyCalibrationModal.module.css'

interface LatencyCalibrationModalProps {
  readonly open: boolean
  readonly onClose: () => void
}

interface AudioDeviceOption {
  readonly deviceId: string
  readonly label: string
  readonly isAsio?: boolean
  readonly isDefault?: boolean
  readonly available?: boolean
  readonly sampleRate?: number | null
  readonly channels?: number
}

interface InputTestInfo {
  readonly label: string
  readonly channelCount: number
  readonly sampleRate: number | null
  readonly fellBackToDefault: boolean
  readonly processingFlags?: AudioInputProcessingFlags
  readonly outputWarning?: string
}

interface NativeDriverStatusInfo {
  readonly driverType: NativeDriverType | null
  readonly driverName: string
  readonly bufferSizeFrames: number | null
  readonly sampleRate: number | null
  readonly estimatedRoundTripMs: number | null
  readonly isAsio: boolean
}

const NATIVE_BUFFER_SIZE_OPTIONS: readonly NativeBufferSize[] = [64, 128, 256]
const NATIVE_MONITOR_MODE_OPTIONS: readonly {
  readonly mode: NativeMonitorMode
  readonly label: string
}[] = [
  { mode: 'fx', label: 'FX・ミキサー反映（推奨）' },
  { mode: 'direct', label: '超低遅延ダイレクト（生音）' },
]

const CALIBRATION_BEATS = 4
const CALIBRATION_BEAT_MS = 500 // 120 BPM
const MANUAL_LATENCY_NUDGE_STEPS: readonly {
  readonly deltaMs: number
  readonly label: string
}[] = [
  { deltaMs: -10, label: '◀ -10ms' },
  { deltaMs: -5, label: '◀ -5ms' },
  { deltaMs: 5, label: '+5ms ▶' },
  { deltaMs: 10, label: '+10ms ▶' },
]

type CalibrationTestMode = 'tap' | 'onset'
type OnsetTestPhase = 'idle' | 'measuringNoise' | 'countIn' | 'listening' | 'done'

const INPUT_CHANNEL_OPTIONS: readonly {
  readonly mode: InputChannelMode
  readonly label: string
}[] = [
  { mode: 'auto-mono', label: '自動モノラル（全ch）' },
  { mode: 'ch1', label: 'Ch 1 (L)' },
  { mode: 'ch2', label: 'Ch 2 (R)' },
  { mode: 'ch3', label: 'Ch 3' },
  { mode: 'ch4', label: 'Ch 4' },
  { mode: 'ch3-4', label: 'Ch 3+4' },
]

function getRequiredChannelsForMode(mode: InputChannelMode): number {
  if (mode === 'ch3') return 3
  if (mode === 'ch4' || mode === 'ch3-4') return 4
  return 1
}

function formatSignedGainDb(db: number): string {
  return db > 0 ? `+${db} dB` : `${db} dB`
}

function formatMeasuredDb(db: number | null): string {
  return db === null ? '-∞ dB' : `${Math.round(db)} dB`
}

function estimateNativeRawMixedPeak(
  channelPeaks: readonly number[],
  mode: InputChannelMode,
): number {
  switch (mode) {
    case 'ch1':
      return channelPeaks[0] ?? 0
    case 'ch2':
      return channelPeaks[1] ?? 0
    case 'ch3':
      return channelPeaks[2] ?? 0
    case 'ch4':
      return channelPeaks[3] ?? 0
    case 'ch3-4':
      return (channelPeaks[2] ?? 0) + (channelPeaks[3] ?? 0)
    default: {
      let sum = 0
      for (let i = 0; i < channelPeaks.length; i++) {
        sum += channelPeaks[i] ?? 0
      }
      return sum
    }
  }
}

function updateMeterBarDom(
  fillEl: HTMLDivElement | null,
  dbEl: HTMLSpanElement | null,
  peak: number,
): void {
  const ratio = peakToMeterRatio(peak)
  if (fillEl) {
    fillEl.style.transform = `scaleX(${ratio})`
    fillEl.dataset.level = peak >= 0.9 ? 'peak' : peak >= 0.5 ? 'warn' : 'ok'
  }
  if (dbEl) {
    dbEl.textContent =
      peak > 0.0001 ? `${Math.max(-60, Math.round(20 * Math.log10(peak)))} dB` : '-∞'
  }
}

const LATENCY_PRESETS: readonly {
  readonly ms: number
  readonly label: string
}[] = [
  { ms: 0, label: '0ms' },
  { ms: 15, label: 'USB IF (+15ms)' },
  { ms: 35, label: 'PC 内蔵 (+35ms)' },
  { ms: 180, label: 'Bluetooth (+180ms)' },
]

function listEnabledProcessingFlagLabels(
  flags: AudioInputProcessingFlags | undefined,
): readonly string[] {
  if (!flags) {
    return []
  }
  const active: string[] = []
  if (flags.noiseSuppression === true) active.push('ノイズ抑制 ON')
  if (flags.echoCancellation === true) active.push('エコーキャンセル ON')
  if (flags.autoGainControl === true) active.push('自動ゲイン制御 ON')
  if (flags.voiceIsolation === true) active.push('音声分離 ON')
  return active
}

async function listAudioDevices(
  kind: 'audioinput' | 'audiooutput',
  fallbackPrefix: string,
): Promise<readonly AudioDeviceOption[]> {
  if (kind === 'audioinput' && isNativeAudioAvailable()) {
    try {
      const nativeInputs = await listNativeAudioInputs()
      return nativeInputs.map((item) => ({
        deviceId: item.deviceId,
        label: item.label,
        isAsio: item.isAsio,
        available: item.available,
        channels: item.channels,
      }))
    } catch (error) {
      console.warn('[audio-calibration] listNativeAudioInputs failed:', error)
      return []
    }
  }
  if (kind === 'audiooutput' && getNativeAudioBackend() === 'windows') {
    try {
      const nativeOutputs = await listNativeAudioOutputs()
      return nativeOutputs.map((item) => ({
        deviceId: item.deviceId,
        label: item.isDefault ? `${item.label}（既定）` : item.label,
        isAsio: item.isAsio,
        isDefault: item.isDefault,
        available: item.available,
        sampleRate: item.sampleRate,
        channels: item.channels,
      }))
    } catch (error) {
      console.warn('[audio-calibration] listNativeAudioOutputs failed:', error)
      return []
    }
  }
  const mediaDevices = globalThis.navigator?.mediaDevices
  if (!mediaDevices || typeof mediaDevices.enumerateDevices !== 'function') {
    return []
  }
  try {
    const devices = await mediaDevices.enumerateDevices()
    const list: AudioDeviceOption[] = []
    const seen = new Set<string>()
    let unnamedIdx = 1
    for (const device of devices) {
      if (device.kind !== kind) {
        continue
      }
      const id = device.deviceId?.trim() ?? ''
      if (!id || id === 'default' || seen.has(id)) {
        continue
      }
      seen.add(id)
      const label = device.label?.trim() || `${fallbackPrefix} ${unnamedIdx++}`
      list.push({ deviceId: id, label })
    }
    return list
  } catch {
    return []
  }
}

export function LatencyCalibrationModal({ open, onClose }: LatencyCalibrationModalProps) {
  const {
    project,
    manualLatencyOffsetMs,
    setManualLatencyOffsetMs,
    inputChannelMode,
    setInputChannelMode,
    inputDeviceId,
    setInputDeviceId,
    inputGainDb,
    setInputGainDb,
    preferredBufferSize,
    setPreferredBufferSize,
    nativeMonitorMode,
    setNativeMonitorMode,
    outputDeviceId,
    outputDeviceWarning,
    setOutputDeviceId,
    supportsOutputDeviceSelection,
    metronomeVolume,
    setMetronomeVolume,
    lowLatencyMonitorMode,
    setLowLatencyMonitorMode,
    getAudioLatencyBreakdown,
    getLiveSharedMonitorStream,
    playCalibrationClick,
    playOutputTestTone,
    resumeAudio,
  } = useStudioSession()

  const [latencyBreakdown, setLatencyBreakdown] = useState<AudioLatencyBreakdown>(() =>
    getAudioLatencyBreakdown(),
  )
  const [inputDevices, setInputDevices] = useState<readonly AudioDeviceOption[]>([])
  const [outputDevices, setOutputDevices] = useState<readonly AudioDeviceOption[]>([])
  const [outputDeviceError, setOutputDeviceError] = useState<string | null>(null)
  const [testTonePlaying, setTestTonePlaying] = useState(false)
  const testToneTimerRef = useRef<number | null>(null)
  const [devicesLoading, setDevicesLoading] = useState(false)
  const [draftValue, setDraftValue] = useState<string | null>(null)
  const [testRunning, setTestRunning] = useState(false)
  const [currentBeat, setCurrentBeat] = useState<number>(0)
  const [tapDeltas, setTapDeltas] = useState<number[]>([])
  const [recommendedMs, setRecommendedMs] = useState<number | null>(null)
  const [calibrationMode, setCalibrationMode] = useState<CalibrationTestMode>('tap')
  const [onsetPhase, setOnsetPhase] = useState<OnsetTestPhase>('idle')
  const [onsetCountInBeat, setOnsetCountInBeat] = useState<number>(0)
  const [onsetCurrentBeat, setOnsetCurrentBeat] = useState<number>(0)
  const [onsetBeatDeltas, setOnsetBeatDeltas] = useState<readonly (number | null)[]>(() =>
    Array.from({ length: ONSET_CALIBRATION_BEATS }, () => null),
  )
  const [onsetResult, setOnsetResult] = useState<OnsetCalibrationResult | null>(null)
  const [onsetError, setOnsetError] = useState<string | null>(null)
  const [inputTestActive, setInputTestActive] = useState(false)
  const [autoGainRemainingSec, setAutoGainRemainingSec] = useState<number | null>(null)
  const [autoGainFeedback, setAutoGainFeedback] = useState<{
    readonly kind: 'ok' | 'warn'
    readonly message: string
  } | null>(null)
  const [prevOpen, setPrevOpen] = useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setLatencyBreakdown(getAudioLatencyBreakdown())
    } else {
      if (inputTestActive) {
        setInputTestActive(false)
      }
      if (autoGainRemainingSec !== null) {
        setAutoGainRemainingSec(null)
      }
      if (testRunning) {
        setTestRunning(false)
      }
      if (onsetPhase !== 'idle' && onsetPhase !== 'done') {
        setOnsetPhase('idle')
      }
    }
  }
  const [inputTestInfo, setInputTestInfo] = useState<InputTestInfo | null>(null)
  const [inputTestError, setInputTestError] = useState<string | null>(null)
  const [nativeDriverInfo, setNativeDriverInfo] = useState<NativeDriverStatusInfo | null>(null)
  const [diagCopying, setDiagCopying] = useState(false)
  const [diagFeedback, setDiagFeedback] = useState<{
    readonly kind: 'ok' | 'err'
    readonly message: string
  } | null>(null)
  const diagTimerRef = useRef<number | null>(null)

  const nativeBackend = getNativeAudioBackend()
  const isNative = nativeBackend !== null
  const effectiveSupportsOutputSelection =
    supportsOutputDeviceSelection || nativeBackend === 'windows'

  const handlePlayOutputTestTone = useCallback(() => {
    setOutputDeviceError(null)
    playOutputTestTone()
    setTestTonePlaying(true)
    if (testToneTimerRef.current !== null) {
      window.clearTimeout(testToneTimerRef.current)
    }
    testToneTimerRef.current = window.setTimeout(() => {
      testToneTimerRef.current = null
      setTestTonePlaying(false)
    }, 550)
  }, [playOutputTestTone])

  const inputChannelModeRef = useRef(inputChannelMode)
  const inputGainDbRef = useRef(inputGainDb)
  const preferredBufferSizeRef = useRef(preferredBufferSize)
  useLayoutEffect(() => {
    inputChannelModeRef.current = inputChannelMode
    inputGainDbRef.current = inputGainDb
    preferredBufferSizeRef.current = preferredBufferSize
  }, [inputChannelMode, inputGainDb, preferredBufferSize])

  const clickTimesRef = useRef<number[]>([])
  const timersRef = useRef<number[]>([])
  const testActiveRef = useRef(false)
  const inputTestGenRef = useRef(0)
  const inputTestStreamRef = useRef<MediaStream | null>(null)
  const inputTestOwnsStreamRef = useRef(false)
  const inputTestCtxRef = useRef<AudioContext | null>(null)
  const inputTestRafRef = useRef<number | null>(null)
  const inputTestIntervalRef = useRef<number | null>(null)
  const inputTestNativeActiveRef = useRef(false)
  const onsetGenRef = useRef(0)
  const onsetTimersRef = useRef<number[]>([])
  const onsetRafRef = useRef<number | null>(null)
  const onsetIntervalRef = useRef<number | null>(null)
  const onsetStreamRef = useRef<MediaStream | null>(null)
  const onsetOwnsStreamRef = useRef(false)
  const onsetCtxRef = useRef<AudioContext | null>(null)
  const onsetNativeActiveRef = useRef(false)
  const meterFillRefs = useRef<(HTMLDivElement | null)[]>([])
  const meterDbRefs = useRef<(HTMLSpanElement | null)[]>([])
  const adjustedMeterFillRef = useRef<HTMLDivElement | null>(null)
  const adjustedMeterDbRef = useRef<HTMLSpanElement | null>(null)
  const mixWarnRef = useRef<HTMLParagraphElement | null>(null)
  const autoGainActiveRef = useRef(false)
  const autoGainMaxRawPeakRef = useRef(0)
  const autoGainTimersRef = useRef<number[]>([])
  const autoGainGenRef = useRef(0)

  const handleCopyDiagnostics = useCallback(async () => {
    if (!isNative || diagCopying) {
      return
    }
    setDiagCopying(true)
    setDiagFeedback(null)
    if (diagTimerRef.current !== null) {
      window.clearTimeout(diagTimerRef.current)
      diagTimerRef.current = null
    }
    try {
      const diag = await diagnoseNativeAudio()
      const monitoredTrackIds = project.tracks
        .filter((track) => track.kind === 'audio' && track.monitorEnabled === true)
        .map((track) => track.id)
      const enriched = {
        ...diag,
        webAudio: {
          nativeMonitorMode,
          lowLatencyMonitorMode,
          inputChannelMode,
          inputDeviceId,
          outputDeviceId,
          preferredBufferSize,
          monitoredTrackIds,
          latencyBreakdown: getAudioLatencyBreakdown(),
        },
      }
      const jsonText = JSON.stringify(enriched, null, 2)
      let copied = false
      if (globalThis.navigator?.clipboard?.writeText) {
        try {
          await globalThis.navigator.clipboard.writeText(jsonText)
          copied = true
        } catch {
          copied = false
        }
      }
      if (!copied && typeof document !== 'undefined') {
        const ta = document.createElement('textarea')
        ta.value = jsonText
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        copied = document.execCommand('copy')
        document.body.removeChild(ta)
      }
      setDiagFeedback(
        copied
          ? { kind: 'ok', message: '診断ログをクリップボードにコピーしました' }
          : { kind: 'err', message: 'クリップボードへのコピーに失敗しました' },
      )
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      setDiagFeedback({
        kind: 'err',
        message: `診断ログの取得に失敗しました（${detail}）`,
      })
    } finally {
      setDiagCopying(false)
      diagTimerRef.current = window.setTimeout(() => {
        diagTimerRef.current = null
        setDiagFeedback(null)
      }, 4000)
    }
  }, [
    isNative,
    diagCopying,
    project.tracks,
    nativeMonitorMode,
    lowLatencyMonitorMode,
    inputChannelMode,
    inputDeviceId,
    outputDeviceId,
    preferredBufferSize,
    getAudioLatencyBreakdown,
  ])

  const clearAutoGainTimers = useCallback(() => {
    autoGainGenRef.current += 1
    autoGainActiveRef.current = false
    for (const id of autoGainTimersRef.current) {
      window.clearTimeout(id)
    }
    autoGainTimersRef.current = []
  }, [])

  const cancelAutoGain = useCallback(() => {
    clearAutoGainTimers()
    setAutoGainRemainingSec(null)
  }, [clearAutoGainTimers])

  const hasActiveTrackMonitor = project.tracks.some(
    (track) => track.kind === 'audio' && track.monitorEnabled === true,
  )

  const applyInputGainDb = useCallback(
    (nextDb: number) => {
      setInputGainDb(nextDb)
      if (inputTestNativeActiveRef.current && !hasActiveTrackMonitor) {
        void startNativeMonitor({
          inputDeviceId,
          channelMode: inputChannelModeRef.current,
          outputEnabled: false,
          scope: 'test',
          inputGainDb: nextDb,
          preferredBufferSize: preferredBufferSizeRef.current,
        }).catch(() => {})
      }
    },
    [hasActiveTrackMonitor, inputDeviceId, setInputGainDb],
  )

  const applyPreferredBufferSize = useCallback(
    (nextSize: NativeBufferSize) => {
      setPreferredBufferSize(nextSize)
      if (inputTestNativeActiveRef.current) {
        void startNativeMonitor({
          inputDeviceId,
          channelMode: inputChannelModeRef.current,
          outputEnabled: false,
          scope: 'test',
          inputGainDb: inputGainDbRef.current,
          preferredBufferSize: nextSize,
        })
          .then((started) => {
            setNativeDriverInfo({
              driverType: started.driverType ?? null,
              driverName: started.driverName || started.label,
              bufferSizeFrames: started.bufferSizeFrames ?? null,
              sampleRate: started.sampleRate,
              estimatedRoundTripMs: started.estimatedRoundTripMs ?? null,
              isAsio: started.isAsio === true || started.driverType === 'asio',
            })
          })
          .catch(() => {})
      }
    },
    [inputDeviceId, setPreferredBufferSize],
  )

  const clearTestTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id)
    }
    timersRef.current = []
    testActiveRef.current = false
  }, [])

  const releaseInputTestResources = useCallback(() => {
    inputTestGenRef.current += 1
    if (inputTestRafRef.current !== null) {
      window.cancelAnimationFrame(inputTestRafRef.current)
      inputTestRafRef.current = null
    }
    if (inputTestIntervalRef.current !== null) {
      window.clearInterval(inputTestIntervalRef.current)
      inputTestIntervalRef.current = null
    }
    if (inputTestNativeActiveRef.current) {
      inputTestNativeActiveRef.current = false
      void stopNativeMonitor('test').catch(() => {})
    }
    const stream = inputTestStreamRef.current
    const ownsStream = inputTestOwnsStreamRef.current
    inputTestStreamRef.current = null
    inputTestOwnsStreamRef.current = false
    if (stream && ownsStream) {
      for (const track of stream.getTracks()) {
        try {
          track.stop()
        } catch {
          // ignore
        }
      }
    }
    if (mixWarnRef.current) {
      mixWarnRef.current.textContent = ''
      mixWarnRef.current.hidden = true
    }
    const ctx = inputTestCtxRef.current
    inputTestCtxRef.current = null
    if (ctx) {
      void ctx.close().catch(() => {})
    }
  }, [])

  const stopInputTest = useCallback(() => {
    cancelAutoGain()
    releaseInputTestResources()
    setInputTestActive(false)
  }, [cancelAutoGain, releaseInputTestResources])

  const releaseOnsetTestResources = useCallback(() => {
    onsetGenRef.current += 1
    for (const id of onsetTimersRef.current) {
      window.clearTimeout(id)
    }
    onsetTimersRef.current = []
    if (onsetRafRef.current !== null) {
      window.cancelAnimationFrame(onsetRafRef.current)
      onsetRafRef.current = null
    }
    if (onsetIntervalRef.current !== null) {
      window.clearInterval(onsetIntervalRef.current)
      onsetIntervalRef.current = null
    }
    if (onsetNativeActiveRef.current) {
      onsetNativeActiveRef.current = false
      void stopNativeMonitor('test').catch(() => {})
    }
    const stream = onsetStreamRef.current
    const ownsStream = onsetOwnsStreamRef.current
    onsetStreamRef.current = null
    onsetOwnsStreamRef.current = false
    if (stream && ownsStream) {
      for (const track of stream.getTracks()) {
        try {
          track.stop()
        } catch {
          // ignore
        }
      }
    }
    const ctx = onsetCtxRef.current
    onsetCtxRef.current = null
    if (ctx) {
      void ctx.close().catch(() => {})
    }
  }, [])

  const stopOnsetTest = useCallback(() => {
    releaseOnsetTestResources()
    setOnsetPhase('idle')
    setOnsetCountInBeat(0)
    setOnsetCurrentBeat(0)
  }, [releaseOnsetTestResources])

  const handleClose = useCallback(() => {
    clearTestTimers()
    stopInputTest()
    stopOnsetTest()
    onClose()
  }, [clearTestTimers, stopInputTest, stopOnsetTest, onClose])

  const startInputTest = useCallback(async (): Promise<boolean> => {
    stopOnsetTest()
    releaseInputTestResources()
    const myGen = inputTestGenRef.current
    setInputTestError(null)
    setInputTestInfo(null)
    setInputTestActive(true)

    const updateMeterDom = (ch: number, peak: number) => {
      updateMeterBarDom(meterFillRefs.current[ch] ?? null, meterDbRefs.current[ch] ?? null, peak)
    }

    try {
      if (isNativeAudioAvailable()) {
        const started = await startNativeMonitor({
          inputDeviceId,
          channelMode: inputChannelMode,
          outputEnabled: false,
          scope: 'test',
          inputGainDb: inputGainDbRef.current,
          preferredBufferSize: preferredBufferSizeRef.current,
        })
        if (myGen !== inputTestGenRef.current) {
          void stopNativeMonitor('test').catch(() => {})
          return false
        }
        inputTestNativeActiveRef.current = true
        const detectedChannels = Math.max(1, Math.min(8, started.channelCount))
        meterFillRefs.current.length = detectedChannels
        meterDbRefs.current.length = detectedChannels
        setNativeDriverInfo({
          driverType: started.driverType ?? (nativeBackend === 'ios' ? 'coreaudio' : null),
          driverName: started.driverName || started.label,
          bufferSizeFrames: started.bufferSizeFrames ?? null,
          sampleRate: started.sampleRate,
          estimatedRoundTripMs: started.estimatedRoundTripMs ?? null,
          isAsio: started.isAsio === true || started.driverType === 'asio',
        })
        setInputTestInfo({
          label: started.label || '既定の入力デバイス',
          channelCount: detectedChannels,
          sampleRate: started.sampleRate,
          fellBackToDefault: started.fellBackToDefault,
          ...(started.outputWarning ? { outputWarning: started.outputWarning } : {}),
        })

        let pollInFlight = false
        const pollNativeLevels = () => {
          if (pollInFlight || myGen !== inputTestGenRef.current) {
            return
          }
          pollInFlight = true
          void getNativeInputLevels()
            .then((levels) => {
              if (myGen !== inputTestGenRef.current) {
                return
              }
              for (let ch = 0; ch < detectedChannels; ch++) {
                updateMeterDom(ch, levels.channelPeaks[ch] ?? 0)
              }
              updateMeterBarDom(
                adjustedMeterFillRef.current,
                adjustedMeterDbRef.current,
                levels.monoPeak,
              )
              if (autoGainActiveRef.current) {
                const rawPeak = estimateNativeRawMixedPeak(
                  levels.channelPeaks,
                  inputChannelModeRef.current,
                )
                if (rawPeak > autoGainMaxRawPeakRef.current) {
                  autoGainMaxRawPeakRef.current = rawPeak
                }
              }
            })
            .catch(() => {})
            .finally(() => {
              pollInFlight = false
            })
        }
        pollNativeLevels()
        inputTestIntervalRef.current = window.setInterval(pollNativeLevels, 50)
        return true
      }

      const shared = getLiveSharedMonitorStream()
      const sharedTrack = shared?.getAudioTracks().find((t) => t.readyState === 'live')
      const sharedSettings =
        typeof sharedTrack?.getSettings === 'function' ? sharedTrack.getSettings() : undefined
      const sharedDeviceId = sharedSettings?.deviceId ?? ''
      const canReuseShared =
        shared !== null &&
        sharedTrack !== undefined &&
        (inputDeviceId === '' || sharedDeviceId === inputDeviceId)

      let stream: MediaStream
      let label: string
      let rawChannels: number
      let sampleRate: number | null
      let fellBackToDefault = false
      let processingFlags: AudioInputProcessingFlags | undefined

      if (canReuseShared) {
        stream = shared
        inputTestOwnsStreamRef.current = false
        label = sharedTrack.label?.trim() ?? ''
        const ch = sharedSettings?.channelCount
        rawChannels = typeof ch === 'number' && Number.isFinite(ch) && ch > 0 ? Math.floor(ch) : 2
        const sr = sharedSettings?.sampleRate
        sampleRate = typeof sr === 'number' && Number.isFinite(sr) && sr > 0 ? Math.round(sr) : null
        processingFlags = extractAudioProcessingFlags(sharedSettings)
      } else {
        const acquired = await acquireAudioInputStream(
          inputDeviceId,
          getAudioLatencyBreakdown().outputSampleRate ?? undefined,
        )
        if (myGen !== inputTestGenRef.current) {
          for (const track of acquired.stream.getTracks()) {
            try {
              track.stop()
            } catch {
              // ignore
            }
          }
          return false
        }
        stream = acquired.stream
        inputTestOwnsStreamRef.current = true
        label = acquired.label
        rawChannels = acquired.channelCount
        sampleRate = acquired.sampleRate
        fellBackToDefault = acquired.fellBackToDefault
        processingFlags = acquired.processingFlags
      }

      const AudioCtxCtor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtxCtor) {
        throw new Error('AudioContext unavailable')
      }
      const ctx = new AudioCtxCtor()
      inputTestStreamRef.current = stream
      inputTestCtxRef.current = ctx
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }
      if (myGen !== inputTestGenRef.current) {
        releaseInputTestResources()
        setInputTestActive(false)
        return false
      }

      const source = ctx.createMediaStreamSource(stream)
      const detectedChannels = Math.max(2, Math.min(8, Math.max(rawChannels, source.channelCount || 0)))
      const splitter = ctx.createChannelSplitter(detectedChannels)
      source.connect(splitter)

      const analysers: AnalyserNode[] = []
      const buffers: Float32Array<ArrayBuffer>[] = []
      for (let i = 0; i < detectedChannels; i++) {
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 256
        analyser.smoothingTimeConstant = 0.5
        splitter.connect(analyser, i)
        analysers.push(analyser)
        buffers.push(new Float32Array(new ArrayBuffer(analyser.fftSize * 4)))
      }

      meterFillRefs.current.length = detectedChannels
      meterDbRefs.current.length = detectedChannels
      setInputTestInfo({
        label: label || '既定の入力デバイス',
        channelCount: detectedChannels,
        sampleRate: sampleRate ?? (ctx.sampleRate || null),
        fellBackToDefault,
        ...(processingFlags ? { processingFlags } : {}),
      })

      let lowMixSinceMs: number | null = null
      let highMixSinceMs: number | null = null
      let lastWarnText = ''
      const tick = () => {
        if (myGen !== inputTestGenRef.current) {
          return
        }
        let maxChPeak = 0
        let hotChannelCount = 0
        for (let ch = 0; ch < analysers.length; ch++) {
          const buf = buffers[ch]
          analysers[ch].getFloatTimeDomainData(buf)
          let peak = 0
          for (let j = 0; j < buf.length; j++) {
            const abs = Math.abs(buf[j])
            if (abs > peak) peak = abs
          }
          if (peak > maxChPeak) maxChPeak = peak
          if (peak >= 0.1) hotChannelCount += 1
          updateMeterDom(ch, peak)
        }
        const mode = inputChannelModeRef.current
        const mixedPeak = computeMonoMixedPeak(buffers, mode)
        if (autoGainActiveRef.current && mixedPeak > autoGainMaxRawPeakRef.current) {
          autoGainMaxRawPeakRef.current = mixedPeak
        }
        const adjustedPeak = Math.abs(
          applyZeroLatencySoftClip(mixedPeak * inputGainDbToLinear(inputGainDbRef.current)),
        )
        updateMeterBarDom(adjustedMeterFillRef.current, adjustedMeterDbRef.current, adjustedPeak)

        const nowMs = performance.now()
        let nextWarnText = ''
        if (maxChPeak >= 0.015 && mixedPeak < maxChPeak * 0.15) {
          if (lowMixSinceMs === null) {
            lowMixSinceMs = nowMs
          } else if (nowMs - lowMixSinceMs >= 300) {
            nextWarnText =
              mode === 'auto-mono'
                ? 'Ch 同士が逆相で打ち消し合っています。『Ch 1 (L)』または『Ch 2 (R)』を選んでください'
                : '別のチャンネルに音が入っています。上の入力チャンネル切替を確認してください'
          }
        } else {
          lowMixSinceMs = null
        }

        if (mode === 'auto-mono' && hotChannelCount >= 2 && mixedPeak >= 0.95) {
          if (highMixSinceMs === null) {
            highMixSinceMs = nowMs
          } else if (nextWarnText.length === 0 && nowMs - highMixSinceMs >= 300) {
            nextWarnText =
              'ステレオ合算で入力が過大（クリップ）です。『Ch 1 (L)』を選ぶか入力ゲインを下げてください'
          }
        } else {
          highMixSinceMs = null
        }

        const warnEl = mixWarnRef.current
        if (warnEl && nextWarnText !== lastWarnText) {
          lastWarnText = nextWarnText
          warnEl.textContent = nextWarnText
          warnEl.hidden = nextWarnText.length === 0
        }
        inputTestRafRef.current = window.requestAnimationFrame(tick)
      }
      inputTestRafRef.current = window.requestAnimationFrame(tick)
      return true
    } catch (error) {
      if (myGen !== inputTestGenRef.current) {
        return false
      }
      stopInputTest()
      setInputTestError(formatMicErrorNotice(error))
      return false
    }
  }, [
    inputDeviceId,
    inputChannelMode,
    nativeBackend,
    getLiveSharedMonitorStream,
    getAudioLatencyBreakdown,
    releaseInputTestResources,
    stopInputTest,
    stopOnsetTest,
  ])

  const handleAutoInputGain = useCallback(async () => {
    if (autoGainActiveRef.current) {
      cancelAutoGain()
      return
    }
    clearAutoGainTimers()
    const myGen = autoGainGenRef.current
    setAutoGainFeedback(null)

    const isAlreadyRunning =
      inputTestActive &&
      (inputTestCtxRef.current !== null || inputTestNativeActiveRef.current)
    if (!isAlreadyRunning) {
      autoGainActiveRef.current = true
      const started = await startInputTest()
      if (!started || myGen !== autoGainGenRef.current) {
        if (myGen === autoGainGenRef.current) {
          autoGainActiveRef.current = false
        }
        return
      }
    }

    autoGainMaxRawPeakRef.current = 0
    autoGainActiveRef.current = true
    setAutoGainRemainingSec(3)

    const t1 = window.setTimeout(() => {
      if (myGen !== autoGainGenRef.current || !autoGainActiveRef.current) return
      setAutoGainRemainingSec(2)
    }, 1000)
    const t2 = window.setTimeout(() => {
      if (myGen !== autoGainGenRef.current || !autoGainActiveRef.current) return
      setAutoGainRemainingSec(1)
    }, 2000)
    const t3 = window.setTimeout(() => {
      if (myGen !== autoGainGenRef.current || !autoGainActiveRef.current) return
      autoGainActiveRef.current = false
      autoGainTimersRef.current = []
      setAutoGainRemainingSec(null)

      const result = computeRecommendedInputGainDb(
        autoGainMaxRawPeakRef.current,
        inputGainDbRef.current,
      )
      if (result.status === 'ok') {
        applyInputGainDb(result.recommendedGainDb)
        setAutoGainFeedback({
          kind: 'ok',
          message: `適正レベル（目標 -12 dB）に合わせて ${formatSignedGainDb(result.recommendedGainDb)} に調整しました`,
        })
      } else if (result.status === 'clipping') {
        applyInputGainDb(result.recommendedGainDb)
        setAutoGainFeedback({
          kind: 'warn',
          message: `IF 側の入力が大きすぎます（実測 ${formatMeasuredDb(result.rawPeakDb)}）。IF 本体の GAIN ツマミを少し下げてください`,
        })
      } else {
        setAutoGainFeedback({
          kind: 'warn',
          message: `入力が極端に小さすぎます（実測 ${formatMeasuredDb(result.rawPeakDb)}）。IF 本体の GAIN ツマミ・ギターは INPUT 2 の HI-Z ON・+48V・Windows サウンド設定の録音レベルを確認してください`,
        })
      }
    }, 3000)
    autoGainTimersRef.current = [t1, t2, t3]
  }, [applyInputGainDb, cancelAutoGain, clearAutoGainTimers, inputTestActive, startInputTest])

  const refreshAudioDevices = useCallback(async () => {
    setDevicesLoading(true)
    try {
      const [inputs, outputs] = await Promise.all([
        listAudioDevices('audioinput', '入力デバイス'),
        effectiveSupportsOutputSelection
          ? listAudioDevices('audiooutput', '出力デバイス')
          : Promise.resolve<readonly AudioDeviceOption[]>([]),
      ])
      setInputDevices(inputs)
      setOutputDevices(outputs)
    } finally {
      setDevicesLoading(false)
    }
  }, [effectiveSupportsOutputSelection])

  useEffect(() => {
    if (!open) {
      clearTestTimers()
      clearAutoGainTimers()
      releaseInputTestResources()
      releaseOnsetTestResources()
      return
    }
    let active = true
    void Promise.all([
      listAudioDevices('audioinput', '入力デバイス'),
      effectiveSupportsOutputSelection
        ? listAudioDevices('audiooutput', '出力デバイス')
        : Promise.resolve<readonly AudioDeviceOption[]>([]),
      isNativeAudioAvailable() ? getNativeInputLevels().catch(() => null) : Promise.resolve(null),
    ]).then(([inputs, outputs, levels]) => {
      if (active) {
        setInputDevices(inputs)
        setOutputDevices(outputs)
        if (levels && (levels.label || levels.driverName || levels.driverType)) {
          setNativeDriverInfo({
            driverType: levels.driverType ?? (getNativeAudioBackend() === 'ios' ? 'coreaudio' : null),
            driverName: levels.driverName || levels.label,
            bufferSizeFrames: levels.bufferSizeFrames ?? null,
            sampleRate: levels.sampleRate,
            estimatedRoundTripMs: levels.estimatedRoundTripMs ?? null,
            isAsio: levels.isAsio === true || levels.driverType === 'asio',
          })
        }
      }
    })
    return () => {
      active = false
      if (diagTimerRef.current !== null) {
        window.clearTimeout(diagTimerRef.current)
        diagTimerRef.current = null
      }
      if (testToneTimerRef.current !== null) {
        window.clearTimeout(testToneTimerRef.current)
        testToneTimerRef.current = null
      }
      clearTestTimers()
      clearAutoGainTimers()
      releaseInputTestResources()
      releaseOnsetTestResources()
    }
  }, [
    open,
    effectiveSupportsOutputSelection,
    clearTestTimers,
    clearAutoGainTimers,
    releaseInputTestResources,
    releaseOnsetTestResources,
  ])

  const finishTest = useCallback(
    (deltas: number[]) => {
      clearTestTimers()
      setTestRunning(false)
      setCurrentBeat(0)
      setRecommendedMs(computeTapCalibrationOffsetMs(deltas))
    },
    [clearTestTimers],
  )

  const startTapTest = useCallback(() => {
    stopOnsetTest()
    clearTestTimers()
    void resumeAudio()
    setTapDeltas([])
    setRecommendedMs(null)
    setTestRunning(true)
    setCurrentBeat(1)
    testActiveRef.current = true

    const startMs = performance.now() + 200
    const scheduled: number[] = []
    for (let i = 0; i < CALIBRATION_BEATS; i++) {
      scheduled.push(startMs + i * CALIBRATION_BEAT_MS)
    }
    clickTimesRef.current = scheduled

    for (let i = 0; i < CALIBRATION_BEATS; i++) {
      const beatNum = i + 1
      const delay = Math.max(0, scheduled[i] - performance.now())
      const id = window.setTimeout(() => {
        if (!testActiveRef.current) return
        setCurrentBeat(beatNum)
        playCalibrationClick(beatNum === 1)
      }, delay)
      timersRef.current.push(id)
    }

    const endDelay = Math.max(
      0,
      scheduled[CALIBRATION_BEATS - 1] + CALIBRATION_BEAT_MS - performance.now(),
    )
    const endId = window.setTimeout(() => {
      if (!testActiveRef.current) return
      setTapDeltas((prev) => {
        finishTest(prev)
        return prev
      })
    }, endDelay)
    timersRef.current.push(endId)
  }, [stopOnsetTest, clearTestTimers, resumeAudio, playCalibrationClick, finishTest])

  const stopTapTest = useCallback(() => {
    clearTestTimers()
    setTestRunning(false)
    setCurrentBeat(0)
  }, [clearTestTimers])

  const startOnsetTest = useCallback(async () => {
    stopTapTest()
    stopInputTest()
    releaseOnsetTestResources()
    const myGen = onsetGenRef.current
    void resumeAudio()

    setOnsetError(null)
    setOnsetResult(null)
    setOnsetBeatDeltas(Array.from({ length: ONSET_CALIBRATION_BEATS }, () => null))
    setOnsetCountInBeat(0)
    setOnsetCurrentBeat(0)
    setOnsetPhase('measuringNoise')

    const noiseSamples: InputPeakSample[] = []
    const measureSamples: InputPeakSample[] = []
    const scheduledClickTimes: number[] = []
    const actualClickTimes: number[] = []
    const liveBeatDeltas: (number | null)[] = Array.from(
      { length: ONSET_CALIBRATION_BEATS },
      () => null,
    )
    let noiseWindowEndMs = Number.POSITIVE_INFINITY
    let noiseFloorPeak = 0
    let activeThreshold = computeOnsetThreshold(0)
    let prevAbove = false
    let lastLiveOnsetMs = -Infinity

    const handlePeakSample = (nowMs: number, peak: number) => {
      if (myGen !== onsetGenRef.current) {
        return
      }
      if (nowMs <= noiseWindowEndMs) {
        noiseSamples.push({ timeMs: nowMs, peak })
        return
      }
      measureSamples.push({ timeMs: nowMs, peak })

      const isAbove = peak >= activeThreshold
      if (isAbove && !prevAbove && nowMs - lastLiveOnsetMs >= ONSET_REFRACTORY_MS) {
        for (let i = 0; i < actualClickTimes.length; i++) {
          if (liveBeatDeltas[i] !== null) {
            continue
          }
          const clickMs = actualClickTimes[i]
          if (nowMs >= clickMs + ONSET_SEARCH_PRE_MS && nowMs <= clickMs + ONSET_SEARCH_POST_MS) {
            const deltaMs = Math.round(nowMs - clickMs)
            liveBeatDeltas[i] = deltaMs
            lastLiveOnsetMs = nowMs
            setOnsetBeatDeltas([...liveBeatDeltas])
            break
          }
        }
      }
      prevAbove = isAbove
    }

    try {
      if (isNativeAudioAvailable()) {
        await startNativeMonitor({
          inputDeviceId,
          channelMode: inputChannelModeRef.current,
          outputEnabled: false,
          scope: 'test',
          preferredBufferSize: preferredBufferSizeRef.current,
        })
        if (myGen !== onsetGenRef.current) {
          void stopNativeMonitor('test').catch(() => {})
          return
        }
        onsetNativeActiveRef.current = true
        let pollInFlight = false
        const pollNative = () => {
          if (pollInFlight || myGen !== onsetGenRef.current) {
            return
          }
          pollInFlight = true
          void getNativeInputLevels()
            .then((levels) => {
              if (myGen !== onsetGenRef.current) {
                return
              }
              handlePeakSample(performance.now(), levels.monoPeak)
            })
            .catch(() => {})
            .finally(() => {
              pollInFlight = false
            })
        }
        pollNative()
        onsetIntervalRef.current = window.setInterval(pollNative, 20)
      } else {
        const shared = getLiveSharedMonitorStream()
        const sharedTrack = shared?.getAudioTracks().find((t) => t.readyState === 'live')
        const sharedSettings =
          typeof sharedTrack?.getSettings === 'function' ? sharedTrack.getSettings() : undefined
        const sharedDeviceId = sharedSettings?.deviceId ?? ''
        const canReuseShared =
          shared !== null &&
          sharedTrack !== undefined &&
          (inputDeviceId === '' || sharedDeviceId === inputDeviceId)

        let stream: MediaStream
        let rawChannels: number
        if (canReuseShared) {
          stream = shared
          onsetOwnsStreamRef.current = false
          const ch = sharedSettings?.channelCount
          rawChannels =
            typeof ch === 'number' && Number.isFinite(ch) && ch > 0 ? Math.floor(ch) : 2
        } else {
          const acquired = await acquireAudioInputStream(
            inputDeviceId,
            getAudioLatencyBreakdown().outputSampleRate ?? undefined,
          )
          if (myGen !== onsetGenRef.current) {
            for (const track of acquired.stream.getTracks()) {
              try {
                track.stop()
              } catch {
                // ignore
              }
            }
            return
          }
          stream = acquired.stream
          onsetOwnsStreamRef.current = true
          rawChannels = acquired.channelCount
        }

        const AudioCtxCtor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!AudioCtxCtor) {
          throw new Error('AudioContext unavailable')
        }
        const ctx = new AudioCtxCtor()
        onsetStreamRef.current = stream
        onsetCtxRef.current = ctx
        if (ctx.state === 'suspended') {
          await ctx.resume()
        }
        if (myGen !== onsetGenRef.current) {
          stopOnsetTest()
          return
        }

        const source = ctx.createMediaStreamSource(stream)
        const detectedChannels = Math.max(
          2,
          Math.min(8, Math.max(rawChannels, source.channelCount || 0)),
        )
        const splitter = ctx.createChannelSplitter(detectedChannels)
        source.connect(splitter)

        const analysers: AnalyserNode[] = []
        const buffers: Float32Array<ArrayBuffer>[] = []
        for (let i = 0; i < detectedChannels; i++) {
          const analyser = ctx.createAnalyser()
          analyser.fftSize = 256
          analyser.smoothingTimeConstant = 0
          splitter.connect(analyser, i)
          analysers.push(analyser)
          buffers.push(new Float32Array(new ArrayBuffer(analyser.fftSize * 4)))
        }

        const sampleLoop = () => {
          if (myGen !== onsetGenRef.current) {
            return
          }
          for (let ch = 0; ch < analysers.length; ch++) {
            analysers[ch].getFloatTimeDomainData(buffers[ch])
          }
          const peak = computeMonoMixedPeak(buffers, inputChannelModeRef.current)
          handlePeakSample(performance.now(), peak)
          onsetRafRef.current = window.requestAnimationFrame(sampleLoop)
        }
        onsetRafRef.current = window.requestAnimationFrame(sampleLoop)
      }

      if (myGen !== onsetGenRef.current) {
        return
      }

      const startNowMs = performance.now()
      noiseWindowEndMs = startNowMs + ONSET_NOISE_FLOOR_WINDOW_MS
      const countInStartMs = noiseWindowEndMs + 80
      const measureStartMs =
        countInStartMs + ONSET_CALIBRATION_COUNT_IN_BEATS * ONSET_CALIBRATION_BEAT_MS

      for (let i = 0; i < ONSET_CALIBRATION_BEATS; i++) {
        const scheduledMs = measureStartMs + i * ONSET_CALIBRATION_BEAT_MS
        scheduledClickTimes.push(scheduledMs)
        actualClickTimes.push(scheduledMs)
      }

      // Finalize noise floor right before count-in starts
      const noiseDoneId = window.setTimeout(() => {
        if (myGen !== onsetGenRef.current) return
        noiseFloorPeak = computeNoiseFloorFromSamples(noiseSamples)
        activeThreshold = computeOnsetThreshold(noiseFloorPeak)
        setOnsetPhase('countIn')
      }, Math.max(0, noiseWindowEndMs - performance.now()))
      onsetTimersRef.current.push(noiseDoneId)

      // Schedule count-in clicks
      for (let i = 0; i < ONSET_CALIBRATION_COUNT_IN_BEATS; i++) {
        const beatNum = i + 1
        const targetMs = countInStartMs + i * ONSET_CALIBRATION_BEAT_MS
        const id = window.setTimeout(() => {
          if (myGen !== onsetGenRef.current) return
          setOnsetPhase('countIn')
          setOnsetCountInBeat(beatNum)
          playCalibrationClick(beatNum === 1)
        }, Math.max(0, targetMs - performance.now()))
        onsetTimersRef.current.push(id)
      }

      // Schedule 4 measurement clicks
      for (let i = 0; i < ONSET_CALIBRATION_BEATS; i++) {
        const beatNum = i + 1
        const targetMs = scheduledClickTimes[i]
        const id = window.setTimeout(() => {
          if (myGen !== onsetGenRef.current) return
          actualClickTimes[i] = performance.now()
          setOnsetPhase('listening')
          setOnsetCountInBeat(0)
          setOnsetCurrentBeat(beatNum)
          playCalibrationClick(beatNum === 1)
        }, Math.max(0, targetMs - performance.now()))
        onsetTimersRef.current.push(id)
      }

      // Finalize after the post-click detection window of the last beat
      const endTargetMs =
        scheduledClickTimes[ONSET_CALIBRATION_BEATS - 1] + ONSET_SEARCH_POST_MS + 50
      const endId = window.setTimeout(() => {
        if (myGen !== onsetGenRef.current) return
        const breakdown = getAudioLatencyBreakdown()
        const autoLatencyMs = Math.round(breakdown.baseLatencyMs + breakdown.outputLatencyMs)
        const result = detectOnsetDeltasFromPeaks(
          actualClickTimes,
          measureSamples,
          noiseFloorPeak,
          autoLatencyMs,
        )
        releaseOnsetTestResources()
        setOnsetResult(result)
        setOnsetBeatDeltas(result.beats.map((b) => b.deltaMs))
        setOnsetCurrentBeat(0)
        setOnsetCountInBeat(0)
        setOnsetPhase('done')
      }, Math.max(0, endTargetMs - performance.now()))
      onsetTimersRef.current.push(endId)
    } catch (error) {
      if (myGen !== onsetGenRef.current) {
        return
      }
      stopOnsetTest()
      setOnsetError(formatMicErrorNotice(error))
    }
  }, [
    stopTapTest,
    stopInputTest,
    releaseOnsetTestResources,
    stopOnsetTest,
    resumeAudio,
    inputDeviceId,
    getLiveSharedMonitorStream,
    getAudioLatencyBreakdown,
    playCalibrationClick,
  ])

  const recordTap = useCallback(() => {
    if (!testActiveRef.current) {
      return
    }
    const now = performance.now()
    const clicks = clickTimesRef.current
    if (clicks.length === 0) {
      return
    }
    let nearest = clicks[0]
    let bestAbs = Math.abs(now - nearest)
    for (let i = 1; i < clicks.length; i++) {
      const dist = Math.abs(now - clicks[i])
      if (dist < bestAbs) {
        bestAbs = dist
        nearest = clicks[i]
      }
    }
    const deltaMs = Math.round(now - nearest)
    setTapDeltas((prev) => {
      if (prev.length >= CALIBRATION_BEATS) {
        return prev
      }
      const next = [...prev, deltaMs]
      if (next.length >= CALIBRATION_BEATS) {
        finishTest(next)
      }
      return next
    })
  }, [finishTest])

  useEffect(() => {
    if (!open || !testRunning) {
      return
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' && !event.repeat) {
        event.preventDefault()
        event.stopPropagation()
        recordTap()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [open, testRunning, recordTap])

  const displayedInput = draftValue ?? String(manualLatencyOffsetMs)
  const estimatedMs =
    Math.round((latencyBreakdown.baseLatencyMs + latencyBreakdown.outputLatencyMs) * 10) / 10
  const totalEstimatedMs = Math.round((estimatedMs + manualLatencyOffsetMs) * 10) / 10
  const avgTapDeltaMs =
    tapDeltas.length > 0
      ? Math.round(tapDeltas.reduce((sum, v) => sum + v, 0) / tapDeltas.length)
      : null

  const hasSavedDeviceInList =
    inputDeviceId === '' || inputDevices.some((item) => item.deviceId === inputDeviceId)
  const hasSavedOutputDeviceInList =
    outputDeviceId === '' || outputDevices.some((item) => item.deviceId === outputDeviceId)

  const activeProcessingLabels = !isNative
    ? listEnabledProcessingFlagLabels(inputTestInfo?.processingFlags)
    : []
  const isAsioActive =
    isNative &&
    (nativeDriverInfo?.isAsio === true ||
      nativeDriverInfo?.driverType === 'asio' ||
      inputDeviceId.startsWith('asio:'))
  const driverStatusText = (() => {
    if (!isNative) {
      return 'ブラウザ音声（WASAPI 共有 / CoreAudio）※Web ブラウザは ASIO 非対応'
    }
    const buf = nativeDriverInfo ? nativeDriverInfo.bufferSizeFrames : preferredBufferSize
    const sr = nativeDriverInfo?.sampleRate ?? latencyBreakdown.outputSampleRate
    const rtMs =
      nativeDriverInfo?.estimatedRoundTripMs ??
      (buf && buf > 0 && sr && sr > 0 ? Math.round(((buf * 2) / sr) * 10000) / 10 : null)
    const bufPart = buf && buf > 0 ? `${buf} samples` : '既定バッファ'
    if (isAsioActive) {
      const name =
        nativeDriverInfo?.driverName ||
        (inputDeviceId.startsWith('asio:') ? inputDeviceId.slice(5) : 'ASIO')
      const srPart = sr ? `${sr} Hz` : '-- Hz'
      const rtPart = rtMs !== null && rtMs > 0 ? ` / 推定往復 ${rtMs.toFixed(1)} ms` : ''
      return `ASIO 稼働中 · ${name} · ${bufPart} / ${srPart}${rtPart}`
    }
    const driverLabel =
      nativeDriverInfo?.driverType === 'wasapi'
        ? 'WASAPI'
        : nativeDriverInfo?.driverType === 'coreaudio' || nativeBackend === 'ios'
          ? 'CoreAudio'
          : 'WASAPI / CoreAudio'
    return `ネイティブ音声（${driverLabel}）· ${bufPart}${sr ? ` / ${sr} Hz` : ''}`
  })()

  const commitDraft = (raw: string) => {
    setDraftValue(null)
    const parsed = Number(raw)
    if (!Number.isFinite(parsed)) {
      return
    }
    setManualLatencyOffsetMs(clampManualLatencyOffsetMs(parsed))
  }

  return (
    <ModalFrame open={open} title="入力・レイテンシ設定" onClose={handleClose}>
      <div className={styles.container}>
        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>自動推定レイテンシ</span>
            <span className={`${styles.statValue} tabular-nums`} data-testid="estimated-latency-ms">
              {estimatedMs.toFixed(1)} ms
            </span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>合計補正値</span>
            <span className={`${styles.statValue} tabular-nums`}>
              {totalEstimatedMs >= 0 ? `+${totalEstimatedMs.toFixed(1)}` : totalEstimatedMs.toFixed(1)} ms
            </span>
          </div>
        </div>

        <p className={`${styles.breakdownLine} tabular-nums`} data-testid="latency-breakdown-line">
          出力: base {latencyBreakdown.baseLatencyMs.toFixed(1)}ms + OS{' '}
          {latencyBreakdown.outputLatencyMs.toFixed(1)}ms
          {latencyBreakdown.inputLatencyMs !== null
            ? ` · 入力: ${latencyBreakdown.inputLatencyMs.toFixed(1)}ms`
            : ''}
          {latencyBreakdown.outputSampleRate !== null
            ? ` · ${latencyBreakdown.outputSampleRate} Hz`
            : ''}
        </p>

        {latencyBreakdown.inputSampleRate !== null &&
          latencyBreakdown.outputSampleRate !== null &&
          latencyBreakdown.inputSampleRate !== latencyBreakdown.outputSampleRate && (
            <p className={styles.warnHint} role="alert" data-testid="sample-rate-mismatch-warn">
              入力（{latencyBreakdown.inputSampleRate} Hz）と出力（{latencyBreakdown.outputSampleRate}{' '}
              Hz）が不一致のためリサンプリング遅延が発生しています。OS サウンド設定で同じ Hz に揃えてください
            </p>
          )}

        {latencyBreakdown.outputLatencyMs >= 25 && (
          <p className={styles.hint} data-testid="os-output-latency-hint">
            OS 出力バッファが大きめ（{latencyBreakdown.outputLatencyMs.toFixed(1)} ms）です。さらなる低遅延には OS の『オーディオの拡張機能』を OFF にするか、オーディオ IF 本体のダイレクトモニター（0ms）を併用してください
          </p>
        )}

        <div className={styles.section}>
          <div
            className={`${styles.driverStatusBadge} ${
              isAsioActive
                ? styles.driverStatusAsio
                : isNative
                  ? styles.driverStatusNative
                  : styles.driverStatusWeb
            } tabular-nums`}
            data-testid="audio-driver-status"
          >
            <span className={styles.driverStatusDot} aria-hidden="true" />
            <span>{driverStatusText}</span>
          </div>

          <div className={styles.sectionHeader}>
            <label htmlFor="audio-input-device-select" className={styles.sectionLabel}>
              <Mic size={14} aria-hidden="true" />
              <span>オーディオ入力デバイス ＆ チャンネル</span>
            </label>
            <div className={styles.headerActions}>
              <button
                type="button"
                className={`${styles.resetBtn} ${inputTestActive ? styles.testBtnActive : ''}`}
                onClick={() => {
                  if (inputTestActive) {
                    stopInputTest()
                  } else {
                    void startInputTest()
                  }
                }}
                aria-pressed={inputTestActive}
                data-testid="audio-input-test-btn"
              >
                {inputTestActive ? (
                  <>
                    <Square size={12} aria-hidden="true" />
                    <span>テスト停止</span>
                  </>
                ) : (
                  <>
                    <Play size={12} aria-hidden="true" />
                    <span>入力テスト</span>
                  </>
                )}
              </button>
              <button
                type="button"
                className={styles.resetBtn}
                onClick={() => void refreshAudioDevices()}
                disabled={devicesLoading}
                aria-label="オーディオデバイス一覧を更新"
                data-testid="refresh-audio-devices-btn"
              >
                <RefreshCw size={13} aria-hidden="true" />
                <span>{devicesLoading ? '更新中…' : '更新'}</span>
              </button>
              {isNative && (
                <button
                  type="button"
                  className={styles.resetBtn}
                  onClick={() => void handleCopyDiagnostics()}
                  disabled={diagCopying}
                  aria-label="オーディオ診断ログをクリップボードにコピー"
                  data-testid="copy-audio-diagnostics-btn"
                >
                  <Copy size={13} aria-hidden="true" />
                  <span>{diagCopying ? '取得中…' : '診断ログをコピー'}</span>
                </button>
              )}
            </div>
          </div>

          {isNative && diagFeedback && (
            <p
              className={diagFeedback.kind === 'err' ? styles.errorHint : styles.gainOkHint}
              role="status"
              data-testid="audio-diagnostics-feedback"
            >
              {diagFeedback.message}
            </p>
          )}

          <select
            id="audio-input-device-select"
            value={inputDeviceId}
            onChange={(e) => {
              stopInputTest()
              setInputTestInfo(null)
              setInputTestError(null)
              setNativeDriverInfo(null)
              setAutoGainFeedback(null)
              setInputDeviceId(e.target.value)
            }}
            className={styles.deviceSelect}
            aria-label="オーディオ入力デバイス"
            data-testid="audio-input-device-select"
          >
            <option value="">OS 既定の入力デバイス</option>
            {!hasSavedDeviceInList && (
              <option value={inputDeviceId}>保存済みデバイス（未接続）</option>
            )}
            {inputDevices.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label}
              </option>
            ))}
          </select>

          {nativeBackend === 'windows' && (
            <>
              <div className={styles.bufferSizeBlock}>
                <span className={styles.gainLabel}>ASIO / ネイティブ バッファサイズ</span>
                <div
                  className={styles.bufferSizeGroup}
                  role="radiogroup"
                  aria-label="ASIO バッファサイズ"
                >
                  {NATIVE_BUFFER_SIZE_OPTIONS.map((size) => {
                    const selected = preferredBufferSize === size
                    return (
                      <button
                        key={size}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`${styles.channelBtn} ${selected ? styles.channelBtnActive : ''}`}
                        onClick={() => applyPreferredBufferSize(size)}
                        data-testid={`native-buffer-size-${size}`}
                      >
                        {size} samples
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className={styles.bufferSizeBlock}>
                <span className={styles.gainLabel}>モニター方式</span>
                <div
                  className={styles.monitorModeGroup}
                  role="radiogroup"
                  aria-label="ネイティブモニター方式"
                >
                  {NATIVE_MONITOR_MODE_OPTIONS.map((opt) => {
                    const selected = nativeMonitorMode === opt.mode
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`${styles.channelBtn} ${selected ? styles.channelBtnActive : ''}`}
                        onClick={() => setNativeMonitorMode(opt.mode)}
                        data-testid={`native-monitor-mode-${opt.mode}`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
                <p className={styles.hint}>
                  {nativeMonitorMode === 'fx'
                    ? 'トラックの FX（アンプ・コンプ・EQ・リバーブ）とミキサー音量／パンをリアルタイムにモニター音へ反映します。'
                    : 'WebAudio を経由せず Rust 側で最短遅延のダイレクト生音モニターを出力します（トラック音量のみ連動）。'}
                </p>
              </div>
            </>
          )}

          {inputTestError && (
            <p className={styles.errorHint} role="alert">
              {inputTestError}
            </p>
          )}

          {inputTestActive && inputTestInfo && (
            <div className={styles.inputTestPanel} data-testid="audio-input-test-panel">
              <div className={styles.inputTestMeta}>
                <span className={styles.inputTestDevice} title={inputTestInfo.label}>
                  {inputTestInfo.label}
                </span>
                <span className={`${styles.inputTestSpec} tabular-nums`}>
                  {inputTestInfo.sampleRate ? `${inputTestInfo.sampleRate} Hz / ` : ''}
                  {inputTestInfo.channelCount} ch
                </span>
              </div>
              {inputTestInfo.fellBackToDefault && (
                <p className={styles.warnHint}>
                  選択したデバイスが見つからなかったため既定の入力を使用しています。
                </p>
              )}
              {inputTestInfo.outputWarning && (
                <p className={styles.warnHint} role="status">
                  {inputTestInfo.outputWarning}
                </p>
              )}
              {activeProcessingLabels.length > 0 && (
                <p
                  className={styles.processingWarnBanner}
                  role="alert"
                  data-testid="browser-processing-warn"
                >
                  ブラウザのノイズ抑制／音声処理が ON のため小さい音が途切れることがあります（実測:{' '}
                  {activeProcessingLabels.join(' / ')}）
                </p>
              )}
              {getRequiredChannelsForMode(inputChannelMode) > inputTestInfo.channelCount && (
                <p className={styles.warnHint} role="alert">
                  選択中のチャンネルは現在の入力（{inputTestInfo.channelCount} ch）の範囲外のため無音になります。
                </p>
              )}
              <div className={styles.meterList}>
                {Array.from({ length: inputTestInfo.channelCount }, (_, chIdx) => (
                  <div key={chIdx} className={styles.meterRow}>
                    <span className={`${styles.meterLabel} tabular-nums`}>Ch {chIdx + 1}</span>
                    <div className={styles.meterTrack}>
                      <div
                        ref={(el) => {
                          meterFillRefs.current[chIdx] = el
                        }}
                        className={styles.meterFill}
                        data-level="ok"
                      />
                    </div>
                    <span
                      ref={(el) => {
                        meterDbRefs.current[chIdx] = el
                      }}
                      className={`${styles.meterDb} tabular-nums`}
                    >
                      -∞
                    </span>
                  </div>
                ))}
                <div
                  className={`${styles.meterRow} ${styles.meterRowAdjusted}`}
                  data-testid="input-test-adjusted-meter"
                >
                  <span className={`${styles.meterLabel} ${styles.meterLabelAdjusted}`}>
                    調整後
                  </span>
                  <div className={styles.meterTrack}>
                    <div
                      ref={adjustedMeterFillRef}
                      className={styles.meterFill}
                      data-level="ok"
                    />
                  </div>
                  <span
                    ref={adjustedMeterDbRef}
                    className={`${styles.meterDb} tabular-nums`}
                  >
                    -∞
                  </span>
                </div>
              </div>
              <p
                ref={mixWarnRef}
                className={styles.warnHint}
                role="alert"
                data-testid="input-test-mix-warn"
                hidden
              />
              <p className={styles.hint}>
                メーターが動かない場合は Windows サウンド設定のサンプルレート一致・排他モード OFF・入力チャンネル選択を確認してください。
              </p>
            </div>
          )}

          <div
            className={styles.channelGroup}
            role="radiogroup"
            aria-label="入力チャンネルモード"
          >
            {INPUT_CHANNEL_OPTIONS.map((opt) => {
              const selected = inputChannelMode === opt.mode
              return (
                <button
                  key={opt.mode}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`${styles.channelBtn} ${selected ? styles.channelBtnActive : ''}`}
                  onClick={() => setInputChannelMode(opt.mode)}
                  data-testid={`input-channel-mode-${opt.mode}`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
          <p className={styles.hint}>
            ギター／マイクを 1 本だけ接続したオーディオ IF でも、両耳（L/R 均等）からモニター・録音されます。
          </p>

          <div className={styles.gainControlBlock}>
            <div className={styles.sectionHeader}>
              <label htmlFor="input-gain-slider" className={styles.gainLabel}>
                入力ゲイン（デバイス別保存）
              </label>
              <div className={styles.headerActions}>
                <span
                  className={`${styles.gainValue} tabular-nums`}
                  data-testid="input-gain-value"
                >
                  {formatSignedGainDb(inputGainDb)}
                </span>
                <button
                  type="button"
                  className={styles.resetBtn}
                  onClick={() => {
                    setAutoGainFeedback(null)
                    applyInputGainDb(0)
                  }}
                  disabled={inputGainDb === 0}
                  aria-label="入力ゲインを 0 dB にリセット"
                  data-testid="input-gain-reset-btn"
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  <span>0 dB</span>
                </button>
                <button
                  type="button"
                  className={`${styles.resetBtn} ${
                    autoGainRemainingSec !== null ? styles.testBtnActive : ''
                  }`}
                  onClick={() => void handleAutoInputGain()}
                  aria-pressed={autoGainRemainingSec !== null}
                  data-testid="auto-input-gain-btn"
                >
                  <Zap size={12} aria-hidden="true" />
                  <span>
                    {autoGainRemainingSec !== null
                      ? `演奏して計測中… ${autoGainRemainingSec}s`
                      : '自動調整（3秒）'}
                  </span>
                </button>
              </div>
            </div>
            <div className={styles.controlRow}>
              <input
                id="input-gain-slider"
                type="range"
                min={MIN_INPUT_GAIN_DB}
                max={MAX_INPUT_GAIN_DB}
                step={1}
                value={inputGainDb}
                onChange={(e) => {
                  setAutoGainFeedback(null)
                  applyInputGainDb(Number(e.target.value))
                }}
                className={styles.rangeInput}
                aria-label="入力ゲイン（dB）"
                data-testid="input-gain-slider"
              />
            </div>
            {autoGainFeedback && (
              <p
                className={
                  autoGainFeedback.kind === 'warn' ? styles.warnHint : styles.gainOkHint
                }
                role="status"
                data-testid="auto-input-gain-feedback"
              >
                {autoGainFeedback.message}
              </p>
            )}
          </div>
        </div>

        {effectiveSupportsOutputSelection && (
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <label htmlFor="audio-output-device-select" className={styles.sectionLabel}>
                <Speaker size={14} aria-hidden="true" />
                <span>オーディオ出力デバイス</span>
              </label>
              <div className={styles.headerActions}>
                <button
                  type="button"
                  className={`${styles.resetBtn} ${testTonePlaying ? styles.testBtnActive : ''}`}
                  onClick={handlePlayOutputTestTone}
                  aria-label="出力テスト音（440Hz）を再生"
                  data-testid="audio-output-test-tone-btn"
                >
                  <Volume2 size={13} aria-hidden="true" />
                  <span>{testTonePlaying ? '再生中…' : '出力テスト音（440Hz）'}</span>
                </button>
                <button
                  type="button"
                  className={styles.resetBtn}
                  onClick={() => void refreshAudioDevices()}
                  disabled={devicesLoading}
                  aria-label="出力デバイス一覧を更新"
                >
                  <RefreshCw size={13} aria-hidden="true" />
                  <span>{devicesLoading ? '更新中…' : '更新'}</span>
                </button>
              </div>
            </div>
            <select
              id="audio-output-device-select"
              value={outputDeviceId}
              onChange={(e) => {
                const nextId = e.target.value
                setOutputDeviceError(null)
                void setOutputDeviceId(nextId).then((ok) => {
                  if (!ok) {
                    setOutputDeviceError(
                      '出力デバイスの切替に失敗しました。デバイスが接続されているか確認してください。',
                    )
                  } else {
                    setLatencyBreakdown(getAudioLatencyBreakdown())
                  }
                })
              }}
              className={styles.deviceSelect}
              aria-label="オーディオ出力デバイス"
              data-testid="audio-output-device-select"
            >
              <option value="">
                {nativeBackend === 'windows'
                  ? '自動（稼働中 ASIO / OS 既定出力）'
                  : 'OS 既定の出力デバイス'}
              </option>
              {!hasSavedOutputDeviceInList && (
                <option value={outputDeviceId}>保存済み出力デバイス（未接続）</option>
              )}
              {outputDevices.map((device) => (
                <option
                  key={device.deviceId}
                  value={device.deviceId}
                  disabled={device.available === false}
                >
                  {device.label}
                </option>
              ))}
            </select>
            {nativeBackend === 'windows' &&
              inputDeviceId.startsWith('asio:') &&
              outputDeviceId.startsWith('asio:') &&
              outputDeviceId !== inputDeviceId && (
                <p className={styles.warnHint} role="alert" data-testid="asio-dual-driver-warn">
                  異なる ASIO ドライバ同士の同時利用はできないため、出力は WASAPI 既定出力へ自動フォールバックされます。同じ ASIO デバイスまたは [WASAPI] 出力を選択してください。
                </p>
              )}
            {nativeBackend === 'windows' &&
              inputDeviceId.startsWith('asio:') &&
              outputDeviceId.startsWith('wasapi:') && (
                <p className={styles.gainOkHint} role="status" data-testid="asio-wasapi-split-hint">
                  ASIO 入力＋WASAPI 出力の独立ルーティングが有効です（DAW 再生と低遅延マイクモニターを同時出力します）。
                </p>
              )}
            {nativeBackend === 'windows' &&
              inputDeviceId.startsWith('asio:') &&
              outputDeviceId === '' && (
                <p className={styles.hint}>
                  自動選択: ASIO モニター／録音中は同じ ASIO デバイスへ出力し、再生専用時は WASAPI 既定出力を使用します。
                </p>
              )}
            {outputDeviceWarning && (
              <p className={styles.warnHint} role="status" data-testid="audio-output-device-warning">
                {outputDeviceWarning}
              </p>
            )}
            {outputDeviceError && (
              <p className={styles.errorHint} role="alert">
                {outputDeviceError}
              </p>
            )}
          </div>
        )}

        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <label htmlFor="metronome-volume-slider" className={styles.sectionLabel}>
              <Volume2 size={14} aria-hidden="true" />
              <span>メトロノーム・カウントイン音量</span>
            </label>
            <span
              className={`${styles.volumePct} tabular-nums`}
              data-testid="metronome-volume-value"
            >
              {Math.round(metronomeVolume * 100)}%
            </span>
          </div>
          <div className={styles.controlRow}>
            <input
              id="metronome-volume-slider"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={metronomeVolume}
              onChange={(e) => setMetronomeVolume(Number(e.target.value))}
              className={styles.rangeInput}
              aria-label="メトロノーム音量"
              data-testid="metronome-volume-slider"
            />
            <button
              type="button"
              className={styles.resetBtn}
              onClick={() => playCalibrationClick(true)}
              aria-label="メトロノーム音量を試聴"
            >
              試聴
            </button>
          </div>
        </div>

        <div className={styles.section}>
          <div className={styles.switchRow}>
            <div className={styles.switchText}>
              <span className={styles.sectionLabel}>
                <Zap size={14} aria-hidden="true" />
                <span>超低遅延モニターモード</span>
              </span>
              <span className={styles.hint}>
                トラック Comp (6ms)・内蔵キャビネット畳み込み・マスター Limiter (6ms) を 0ms 経路へ自動切替して遅延を最小化します。
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={lowLatencyMonitorMode}
              aria-label="超低遅延モニターモード（6ms ルックアヘッド回避）"
              className={`${styles.switchBtn} ${
                lowLatencyMonitorMode ? styles.switchBtnOn : ''
              }`}
              onClick={() => {
                setLowLatencyMonitorMode(!lowLatencyMonitorMode)
                setLatencyBreakdown(getAudioLatencyBreakdown())
              }}
              data-testid="low-latency-monitor-toggle"
            >
              <span className={styles.switchThumb} aria-hidden="true" />
              <span className={styles.switchStateText}>
                {lowLatencyMonitorMode ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </div>

        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <label htmlFor="manual-latency-number" className={styles.sectionLabel}>
              手動補正（端末・イヤホン別保存）
            </label>
            <button
              type="button"
              className={styles.resetBtn}
              onClick={() => {
                setDraftValue(null)
                setManualLatencyOffsetMs(0)
              }}
              disabled={manualLatencyOffsetMs === 0}
              aria-label="手動補正を 0ms にリセット"
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>0ms</span>
            </button>
          </div>

          <div className={styles.presetRow} role="group" aria-label="録音ズレ補正プリセット">
            {LATENCY_PRESETS.map((preset) => {
              const active = manualLatencyOffsetMs === preset.ms
              return (
                <button
                  key={preset.ms}
                  type="button"
                  className={`${styles.presetBtn} ${active ? styles.presetBtnActive : ''}`}
                  onClick={() => {
                    setDraftValue(null)
                    setManualLatencyOffsetMs(preset.ms)
                  }}
                  aria-pressed={active}
                  data-testid={`latency-preset-${preset.ms}`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>

          <div className={styles.controlRow}>
            <input
              type="range"
              min={MIN_MANUAL_LATENCY_OFFSET_MS}
              max={MAX_MANUAL_LATENCY_OFFSET_MS}
              step={1}
              value={manualLatencyOffsetMs}
              onChange={(e) => {
                setDraftValue(null)
                setManualLatencyOffsetMs(Number(e.target.value))
              }}
              className={styles.rangeInput}
              aria-label="手動レイテンシ補正スライダー"
            />
            <div className={styles.numberWrap}>
              <input
                id="manual-latency-number"
                type="number"
                inputMode="numeric"
                min={MIN_MANUAL_LATENCY_OFFSET_MS}
                max={MAX_MANUAL_LATENCY_OFFSET_MS}
                value={displayedInput}
                onChange={(e) => {
                  setDraftValue(e.target.value)
                  const num = Number(e.target.value)
                  if (
                    e.target.value.trim() !== '' &&
                    Number.isFinite(num) &&
                    num >= MIN_MANUAL_LATENCY_OFFSET_MS &&
                    num <= MAX_MANUAL_LATENCY_OFFSET_MS
                  ) {
                    setManualLatencyOffsetMs(num)
                  }
                }}
                onBlur={(e) => commitDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    commitDraft(e.currentTarget.value)
                    e.currentTarget.blur()
                  }
                }}
                className={`${styles.numberInput} tabular-nums`}
                aria-label="手動レイテンシ補正（ms）"
              />
              <span className={styles.unit}>ms</span>
            </div>
          </div>

          <div
            className={styles.nudgeRow}
            role="group"
            aria-label="手動レイテンシ補正微調整ボタン"
          >
            {MANUAL_LATENCY_NUDGE_STEPS.map((step) => {
              const disabled =
                (step.deltaMs < 0 && manualLatencyOffsetMs <= MIN_MANUAL_LATENCY_OFFSET_MS) ||
                (step.deltaMs > 0 && manualLatencyOffsetMs >= MAX_MANUAL_LATENCY_OFFSET_MS)
              return (
                <button
                  key={step.deltaMs}
                  type="button"
                  className={styles.nudgeBtn}
                  disabled={disabled}
                  onClick={() => {
                    setDraftValue(null)
                    setManualLatencyOffsetMs(
                      clampManualLatencyOffsetMs(manualLatencyOffsetMs + step.deltaMs),
                    )
                  }}
                  data-testid={`latency-nudge-${step.deltaMs}`}
                >
                  {step.label}
                </button>
              )
            })}
          </div>
          <p className={styles.hint}>
            正値（+）は録音クリップを前へ詰めます（Bluetooth 等の遅れ補正）。負値（-）は後方へずらします。
          </p>
        </div>

        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionLabel}>
              <Gauge size={14} aria-hidden="true" />
              ワンクリック遅延テスト（4拍計測）
            </span>
          </div>

          <div
            className={styles.modeSwitchRow}
            role="tablist"
            aria-label="遅延計測モード切替"
          >
            <button
              type="button"
              role="tab"
              aria-selected={calibrationMode === 'tap'}
              className={`${styles.modeTabBtn} ${
                calibrationMode === 'tap' ? styles.modeTabBtnActive : ''
              }`}
              onClick={() => {
                if (calibrationMode !== 'tap') {
                  stopOnsetTest()
                  setCalibrationMode('tap')
                }
              }}
              data-testid="calibration-mode-tap"
            >
              タップ計測
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={calibrationMode === 'onset'}
              className={`${styles.modeTabBtn} ${
                calibrationMode === 'onset' ? styles.modeTabBtnActive : ''
              }`}
              onClick={() => {
                if (calibrationMode !== 'onset') {
                  stopTapTest()
                  setCalibrationMode('onset')
                }
              }}
              data-testid="calibration-mode-onset"
            >
              実音自動計測（ギター・手拍子）
            </button>
          </div>

          {calibrationMode === 'tap' ? (
            <>
              <p className={styles.hint}>
                4拍のクリック音に合わせて「タップ」ボタンまたは Space キーを4回押すと推奨補正値を計算します。
              </p>

              <div className={styles.tapActions}>
                {testRunning ? (
                  <>
                    <button
                      type="button"
                      className={styles.tapBtn}
                      onClick={recordTap}
                      data-testid="latency-tap-btn"
                    >
                      ここをタップ / Space（{tapDeltas.length}/{CALIBRATION_BEATS} · 拍 {currentBeat}）
                    </button>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={stopTapTest}
                      aria-label="遅延テストを中止"
                    >
                      <Square size={14} aria-hidden="true" />
                      <span>中止</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={startTapTest}
                    data-testid="latency-test-start-btn"
                  >
                    <Play size={14} aria-hidden="true" />
                    <span>4拍クリックで計測開始</span>
                  </button>
                )}
              </div>

              {!testRunning && recommendedMs !== null && avgTapDeltaMs !== null && (
                <div className={styles.resultBox} role="status">
                  <div className={styles.resultText}>
                    <span>平均ズレ: {avgTapDeltaMs >= 0 ? `+${avgTapDeltaMs}` : avgTapDeltaMs} ms</span>
                    <span>
                      推奨補正: <strong>{recommendedMs >= 0 ? `+${recommendedMs}` : recommendedMs} ms</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    className={styles.applyBtn}
                    onClick={() => {
                      setDraftValue(null)
                      setManualLatencyOffsetMs(recommendedMs)
                    }}
                    data-testid="latency-apply-recommended-btn"
                  >
                    推奨値を適用
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <p className={styles.hint}>
                環境ノイズ測定（0.4秒）→ カウントイン2拍の後、4拍のクリックに合わせてギターを1音鳴らすか手拍子してください（BPM 100）。中央値から往復ズレを自動算出します。
              </p>

              {onsetError && (
                <p className={styles.errorHint} role="alert">
                  {onsetError}
                </p>
              )}

              <div className={styles.tapActions}>
                {onsetPhase === 'measuringNoise' ||
                onsetPhase === 'countIn' ||
                onsetPhase === 'listening' ? (
                  <>
                    <div className={styles.onsetStatusBadge} role="status" data-testid="onset-status-badge">
                      {onsetPhase === 'measuringNoise'
                        ? '環境ノイズ測定中…（静かにしてください）'
                        : onsetPhase === 'countIn'
                          ? `カウントイン ${onsetCountInBeat}/${ONSET_CALIBRATION_COUNT_IN_BEATS}…`
                          : `計測中: 拍 ${onsetCurrentBeat}/${ONSET_CALIBRATION_BEATS} に合わせて発音`}
                    </div>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={stopOnsetTest}
                      aria-label="実音自動計測を中止"
                      data-testid="onset-test-stop-btn"
                    >
                      <Square size={14} aria-hidden="true" />
                      <span>中止</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={() => void startOnsetTest()}
                    data-testid="onset-test-start-btn"
                  >
                    <Play size={14} aria-hidden="true" />
                    <span>実音自動計測を開始</span>
                  </button>
                )}
              </div>

              {(onsetPhase !== 'idle' || onsetResult !== null) && (
                <div className={styles.onsetBeatGrid} data-testid="onset-beat-grid">
                  {onsetBeatDeltas.map((delta, idx) => {
                    const isActive = onsetPhase === 'listening' && onsetCurrentBeat === idx + 1
                    return (
                      <div
                        key={idx}
                        className={`${styles.onsetBeatCell} ${
                          isActive ? styles.onsetBeatCellActive : ''
                        } ${delta !== null ? styles.onsetBeatCellDetected : ''}`}
                      >
                        <span className={styles.onsetBeatLabel}>拍 {idx + 1}</span>
                        <span className={`${styles.onsetBeatVal} tabular-nums`}>
                          {delta !== null ? `${delta >= 0 ? `+${delta}` : delta} ms` : '—'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}

              {onsetPhase === 'done' && onsetResult && (
                onsetResult.recommendedOffsetMs !== null && onsetResult.medianDeltaMs !== null ? (
                  <div className={styles.resultBox} role="status" data-testid="onset-result-box">
                    <div className={styles.resultText}>
                      <span>
                        検出 {onsetResult.validDeltasMs.length}/{ONSET_CALIBRATION_BEATS} 拍 · 中央値:{' '}
                        {onsetResult.medianDeltaMs >= 0
                          ? `+${onsetResult.medianDeltaMs}`
                          : onsetResult.medianDeltaMs}{' '}
                        ms
                        {onsetResult.autoLatencyMs > 0
                          ? `（自動補正 -${onsetResult.autoLatencyMs}ms 差引済）`
                          : ''}
                      </span>
                      <span>
                        推奨補正:{' '}
                        <strong>
                          {onsetResult.recommendedOffsetMs >= 0
                            ? `+${onsetResult.recommendedOffsetMs}`
                            : onsetResult.recommendedOffsetMs}{' '}
                          ms
                        </strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      className={styles.applyBtn}
                      onClick={() => {
                        setDraftValue(null)
                        setManualLatencyOffsetMs(onsetResult.recommendedOffsetMs!)
                      }}
                      data-testid="onset-apply-recommended-btn"
                    >
                      この値を適用
                    </button>
                  </div>
                ) : (
                  <p className={styles.warnHint} role="status" data-testid="onset-insufficient-warn">
                    有効な発音が {onsetResult.validDeltasMs.length}/{ONSET_CALIBRATION_BEATS} 拍しか検出できませんでした（3拍以上必要）。入力ゲインやマイク距離を近づけて再計測してください。
                  </p>
                )
              )}
            </>
          )}
        </div>

        <p className={styles.monitorTip} data-testid="latency-wired-tip">
          有線ヘッドホン推奨（Bluetooth は構造上 100ms 以上遅延します）。オーディオ IF 本体の Direct Monitor を使う場合はトラックの 🎧 モニターを OFF にしてください。
        </p>
      </div>
    </ModalFrame>
  )
}
