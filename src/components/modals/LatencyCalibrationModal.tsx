import { Gauge, Mic, Play, RefreshCw, RotateCcw, Speaker, Square, Volume2, Zap } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  clampManualLatencyOffsetMs,
  MAX_MANUAL_LATENCY_OFFSET_MS,
  MIN_MANUAL_LATENCY_OFFSET_MS,
} from '../../audio/wavCodec.ts'
import { computeTapCalibrationOffsetMs } from '../../storage/audioCalibrationStore.ts'
import { useStudioSession } from '../../state/studioSessionContext.ts'
import type { InputChannelMode } from '../../types/studio.ts'
import { ModalFrame } from './ModalFrame.tsx'
import styles from './LatencyCalibrationModal.module.css'

interface LatencyCalibrationModalProps {
  readonly open: boolean
  readonly onClose: () => void
}

interface AudioDeviceOption {
  readonly deviceId: string
  readonly label: string
}

const CALIBRATION_BEATS = 4
const CALIBRATION_BEAT_MS = 500 // 120 BPM

const INPUT_CHANNEL_OPTIONS: readonly {
  readonly mode: InputChannelMode
  readonly label: string
}[] = [
  { mode: 'auto-mono', label: '両耳モノラル (L+R)' },
  { mode: 'ch1', label: 'Ch 1 (左のみ)' },
  { mode: 'ch2', label: 'Ch 2 (右のみ)' },
]

const LATENCY_PRESETS: readonly {
  readonly ms: number
  readonly label: string
}[] = [
  { ms: 0, label: '0ms' },
  { ms: 15, label: 'USB IF (+15ms)' },
  { ms: 35, label: 'PC 内蔵 (+35ms)' },
  { ms: 180, label: 'Bluetooth (+180ms)' },
]

async function listAudioDevices(
  kind: 'audioinput' | 'audiooutput',
  fallbackPrefix: string,
): Promise<readonly AudioDeviceOption[]> {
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
    manualLatencyOffsetMs,
    setManualLatencyOffsetMs,
    inputChannelMode,
    setInputChannelMode,
    inputDeviceId,
    setInputDeviceId,
    outputDeviceId,
    setOutputDeviceId,
    supportsOutputDeviceSelection,
    metronomeVolume,
    setMetronomeVolume,
    lowLatencyMonitorMode,
    setLowLatencyMonitorMode,
    getEstimatedRoundTripLatencyMs,
    playCalibrationClick,
    resumeAudio,
  } = useStudioSession()

  const [estimatedMs, setEstimatedMs] = useState<number>(() =>
    getEstimatedRoundTripLatencyMs(),
  )
  const [inputDevices, setInputDevices] = useState<readonly AudioDeviceOption[]>([])
  const [outputDevices, setOutputDevices] = useState<readonly AudioDeviceOption[]>([])
  const [outputDeviceError, setOutputDeviceError] = useState<string | null>(null)
  const [devicesLoading, setDevicesLoading] = useState(false)
  const [draftValue, setDraftValue] = useState<string | null>(null)
  const [testRunning, setTestRunning] = useState(false)
  const [currentBeat, setCurrentBeat] = useState<number>(0)
  const [tapDeltas, setTapDeltas] = useState<number[]>([])
  const [recommendedMs, setRecommendedMs] = useState<number | null>(null)

  const clickTimesRef = useRef<number[]>([])
  const timersRef = useRef<number[]>([])
  const testActiveRef = useRef(false)

  const clearTestTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id)
    }
    timersRef.current = []
    testActiveRef.current = false
  }, [])

  const refreshAudioDevices = useCallback(async () => {
    setDevicesLoading(true)
    try {
      const [inputs, outputs] = await Promise.all([
        listAudioDevices('audioinput', '入力デバイス'),
        supportsOutputDeviceSelection
          ? listAudioDevices('audiooutput', '出力デバイス')
          : Promise.resolve<readonly AudioDeviceOption[]>([]),
      ])
      setInputDevices(inputs)
      setOutputDevices(outputs)
    } finally {
      setDevicesLoading(false)
    }
  }, [supportsOutputDeviceSelection])

  useEffect(() => {
    if (!open) {
      clearTestTimers()
      return
    }
    let active = true
    void Promise.all([
      listAudioDevices('audioinput', '入力デバイス'),
      supportsOutputDeviceSelection
        ? listAudioDevices('audiooutput', '出力デバイス')
        : Promise.resolve<readonly AudioDeviceOption[]>([]),
    ]).then(([inputs, outputs]) => {
      if (active) {
        setInputDevices(inputs)
        setOutputDevices(outputs)
      }
    })
    void resumeAudio().then(() => {
      if (active) {
        setEstimatedMs(getEstimatedRoundTripLatencyMs())
      }
    })
    return () => {
      active = false
      clearTestTimers()
    }
  }, [open, supportsOutputDeviceSelection, resumeAudio, getEstimatedRoundTripLatencyMs, clearTestTimers])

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
  }, [clearTestTimers, resumeAudio, playCalibrationClick, finishTest])

  const stopTapTest = useCallback(() => {
    clearTestTimers()
    setTestRunning(false)
    setCurrentBeat(0)
  }, [clearTestTimers])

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
  const totalEstimatedMs = Math.round((estimatedMs + manualLatencyOffsetMs) * 10) / 10
  const avgTapDeltaMs =
    tapDeltas.length > 0
      ? Math.round(tapDeltas.reduce((sum, v) => sum + v, 0) / tapDeltas.length)
      : null

  const hasSavedDeviceInList =
    inputDeviceId === '' || inputDevices.some((item) => item.deviceId === inputDeviceId)
  const hasSavedOutputDeviceInList =
    outputDeviceId === '' || outputDevices.some((item) => item.deviceId === outputDeviceId)

  const commitDraft = (raw: string) => {
    setDraftValue(null)
    const parsed = Number(raw)
    if (!Number.isFinite(parsed)) {
      return
    }
    setManualLatencyOffsetMs(clampManualLatencyOffsetMs(parsed))
  }

  return (
    <ModalFrame open={open} title="入力・レイテンシ設定" onClose={onClose}>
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

        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <label htmlFor="audio-input-device-select" className={styles.sectionLabel}>
              <Mic size={14} aria-hidden="true" />
              <span>オーディオ入力デバイス ＆ チャンネル</span>
            </label>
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
          </div>

          <select
            id="audio-input-device-select"
            value={inputDeviceId}
            onChange={(e) => setInputDeviceId(e.target.value)}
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
        </div>

        {supportsOutputDeviceSelection && (
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <label htmlFor="audio-output-device-select" className={styles.sectionLabel}>
                <Speaker size={14} aria-hidden="true" />
                <span>オーディオ出力デバイス</span>
              </label>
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
                  }
                })
              }}
              className={styles.deviceSelect}
              aria-label="オーディオ出力デバイス"
              data-testid="audio-output-device-select"
            >
              <option value="">OS 既定の出力デバイス</option>
              {!hasSavedOutputDeviceInList && (
                <option value={outputDeviceId}>保存済み出力デバイス（未接続）</option>
              )}
              {outputDevices.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label}
                </option>
              ))}
            </select>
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
                モニター中はマスター 6ms ルックアヘッド＆オーバーサンプリングを回避して遅延を最小化します。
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
              onClick={() => setLowLatencyMonitorMode(!lowLatencyMonitorMode)}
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
          <p className={styles.hint}>
            正値（+）は録音クリップを前へ詰めます（Bluetooth 等の遅れ補正）。負値（-）は後方へずらします。
          </p>
        </div>

        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionLabel}>
              <Gauge size={14} aria-hidden="true" />
              ワンクリック遅延テスト（4拍タップ計測）
            </span>
          </div>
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
        </div>

        <p className={styles.monitorTip} data-testid="latency-wired-tip">
          有線ヘッドホン推奨（Bluetooth は構造上 100ms 以上遅延します）。オーディオ IF 本体の Direct Monitor を使う場合はトラックの 🎧 モニターを OFF にしてください。
        </p>
      </div>
    </ModalFrame>
  )
}
