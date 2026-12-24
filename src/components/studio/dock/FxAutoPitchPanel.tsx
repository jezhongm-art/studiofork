import { AudioLines, Gauge, AudioWaveform, Speaker, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AUTOPITCH_NOTE_NAMES } from '../../../domain/autoPitchDsp.ts'
import {
  DEFAULT_AMP_PARAMS,
  DEFAULT_AUTOPITCH_PARAMS,
  DEFAULT_COMP_PARAMS,
  DEFAULT_EQ_PARAMS,
  isTrackFxNeutral,
  resolveTrackAmpParams,
  resolveTrackAutoPitchParams,
  resolveTrackCompressorParams,
  resolveTrackEqParams,
  type TrackFxPatch,
} from '../../../domain/fx.ts'
import { useProjects } from '../../../state/projectsContext.ts'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import type {
  AmpDistortionMode,
  AutoPitchScale,
  AutoPitchTrackStatus,
} from '../../../types/studio.ts'
import styles from './FxAutoPitchPanel.module.css'

const SCALE_OPTIONS: readonly { readonly value: AutoPitchScale; readonly label: string }[] = [
  { value: 'chromatic', label: 'Chromatic' },
  { value: 'major', label: 'Major' },
  { value: 'minor', label: 'Minor' },
  { value: 'minor_pentatonic', label: 'Minor Pentatonic' },
]

const AMP_MODE_OPTIONS: readonly { readonly value: AmpDistortionMode; readonly label: string }[] = [
  { value: 'tube', label: 'Tube' },
  { value: 'overdrive', label: 'Overdrive' },
  { value: 'fuzz', label: 'Fuzz' },
  { value: 'rectify', label: 'Rectify' },
]

interface FxPreset {
  readonly id: string
  readonly label: string
  readonly patch: TrackFxPatch
}

const FX_PRESETS: readonly FxPreset[] = [
  {
    id: 'flat',
    label: 'Flat',
    patch: {
      fxEnabled: false,
      eq: { ...DEFAULT_EQ_PARAMS },
      compressor: { ...DEFAULT_COMP_PARAMS },
      amp: { ...DEFAULT_AMP_PARAMS },
    },
  },
  {
    id: 'heavy-distortion',
    label: 'Heavy Distortion',
    patch: {
      fxEnabled: true,
      eq: {
        ...DEFAULT_EQ_PARAMS,
        enabled: true,
        hpfEnabled: true,
        hpfHz: 90,
        lowDb: 3,
        midDb: -2.5,
        midHz: 850,
        midQ: 1.2,
        highDb: 4,
        highHz: 5500,
      },
      compressor: { ...DEFAULT_COMP_PARAMS, enabled: false },
      amp: {
        ...DEFAULT_AMP_PARAMS,
        enabled: true,
        mode: 'fuzz',
        drive: 260,
        toneHz: 3800,
        cabSimEnabled: true,
        mix: 100,
        outputGainDb: -3,
      },
    },
  },
  {
    id: 'radio-lofi',
    label: 'Radio Lo-Fi',
    patch: {
      fxEnabled: true,
      eq: {
        ...DEFAULT_EQ_PARAMS,
        enabled: true,
        hpfEnabled: true,
        hpfHz: 450,
        lpfEnabled: true,
        lpfHz: 2800,
        lowDb: -6,
        midDb: 8,
        midHz: 1400,
        midQ: 1.8,
        highDb: -8,
      },
      compressor: {
        ...DEFAULT_COMP_PARAMS,
        enabled: true,
        thresholdDb: -24,
        ratio: 6,
        attackMs: 3,
        releaseMs: 100,
        kneeDb: 4,
        autoMakeup: true,
      },
      amp: {
        ...DEFAULT_AMP_PARAMS,
        enabled: true,
        mode: 'overdrive',
        drive: 70,
        cabSimEnabled: false,
        mix: 45,
        outputGainDb: -1,
      },
    },
  },
  {
    id: 'punchy-comp',
    label: 'Punchy Comp',
    patch: {
      fxEnabled: true,
      eq: {
        ...DEFAULT_EQ_PARAMS,
        enabled: true,
        hpfEnabled: true,
        hpfHz: 40,
        lowDb: 2.5,
        lowHz: 100,
        midDb: 0,
        highDb: 2,
        highHz: 8000,
      },
      compressor: {
        ...DEFAULT_COMP_PARAMS,
        enabled: true,
        thresholdDb: -22,
        ratio: 5,
        attackMs: 12,
        releaseMs: 90,
        kneeDb: 4,
        autoMakeup: false,
        makeupDb: 4,
      },
      amp: { ...DEFAULT_AMP_PARAMS, enabled: false },
    },
  },
]

function formatAutoPitchStatus(status: AutoPitchTrackStatus | undefined, enabled: boolean): string {
  if (!enabled) {
    return 'OFF'
  }
  switch (status) {
    case 'processing':
      return '補正中...'
    case 'ready':
      return '適用済み'
    case 'unsupported-length':
      return '90秒超過のため原音再生'
    case 'error':
      return '補正エラー（原音再生）'
    default:
      return '待機中'
  }
}

interface ParamControlProps {
  readonly label: string
  readonly value: number
  readonly sliderMin: number
  readonly sliderMax: number
  readonly step: number
  readonly unit: string
  readonly ariaLabel: string
  readonly disabled: boolean
  readonly muted?: boolean
  readonly testId?: string
  readonly onChange: (next: number) => void
}

function ParamControl({
  label,
  value,
  sliderMin,
  sliderMax,
  step,
  unit,
  ariaLabel,
  disabled,
  muted = false,
  testId,
  onChange,
}: ParamControlProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const clampedSliderValue = Math.min(sliderMax, Math.max(sliderMin, value))

  return (
    <div className={`${styles.paramRow} ${muted ? styles.paramRowMuted : ''}`}>
      <span className={styles.paramLabel}>{label}</span>
      <input
        type="range"
        min={sliderMin}
        max={sliderMax}
        step={step}
        value={clampedSliderValue}
        disabled={disabled}
        className={styles.range}
        style={{ ['--fill' as string]: `${100 * (clampedSliderValue - sliderMin) / (sliderMax - sliderMin)}%` }}
        aria-label={`${ariaLabel} スライダー`}
        onChange={(e) => {
          setDraft(null)
          onChange(Number(e.target.value))
        }}
      />
      <div className={styles.numberWrap} title={`${ariaLabel} · ${value} ${unit}`}>
        <input
          type="number"
          step="any"
          inputMode="decimal"
          value={draft ?? String(value)}
          disabled={disabled}
          className={`${styles.numberInput} tabular-nums`}
          aria-label={`${ariaLabel} 数値`}
          data-testid={testId}
          onChange={(e) => {
            const raw = e.target.value
            setDraft(raw)
            if (raw !== '' && raw !== '-' && raw !== '.' && raw !== '-.') {
              const parsed = Number(raw)
              if (Number.isFinite(parsed)) {
                onChange(parsed)
              }
            }
          }}
          onBlur={() => setDraft(null)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.currentTarget.blur()
            }
          }}
        />
        <span className={styles.unit}>{unit}</span>
      </div>
    </div>
  )
}

export function FxAutoPitchPanel() {
  const { updateTrackFx, isReadOnly } = useProjects()
  const { project, ui, autoPitchStatusByTrack, getCompressorReduction, resumeAudio } =
    useStudioSession()

  const rackRef = useRef<HTMLDivElement>(null)
  const grFillRef = useRef<HTMLDivElement>(null)
  const grTextRef = useRef<HTMLSpanElement>(null)

  const selectedTrack =
    project.tracks.find((track) => track.id === ui.selectedTrackId) ?? project.tracks[0] ?? null

  const compMeterActive = Boolean(
    selectedTrack && selectedTrack.fx.fxEnabled && selectedTrack.fx.compressor?.enabled,
  )
  const selectedTrackId = selectedTrack?.id ?? null

  // Direct DOM ref update for realtime Compressor GR meter (0 React re-renders)
  useEffect(() => {
    const resetMeter = () => {
      if (grFillRef.current) {
        grFillRef.current.style.transform = 'scaleX(0)'
      }
      if (grTextRef.current) {
        grTextRef.current.textContent = '0.0 dB'
      }
    }

    if (!compMeterActive || !selectedTrackId) {
      resetMeter()
      return undefined
    }

    let rafId = 0
    const tick = () => {
      const reductionDb = getCompressorReduction(selectedTrackId)
      const clampedDb = Math.min(0, Number.isFinite(reductionDb) ? reductionDb : 0)
      const fillRatio = Math.min(1, Math.max(0, -clampedDb / 24))
      if (grFillRef.current) {
        grFillRef.current.style.transform = `scaleX(${fillRatio})`
      }
      if (grTextRef.current) {
        grTextRef.current.textContent = `${clampedDb.toFixed(1)} dB`
      }
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(rafId)
      resetMeter()
    }
  }, [compMeterActive, selectedTrackId, getCompressorReduction])

  if (!selectedTrack) {
    return (
      <div className={styles.panel}>
        <p className={styles.emptyText}>対象トラックを選択してください。</p>
      </div>
    )
  }

  const fx = selectedTrack.fx
  const eq = resolveTrackEqParams(fx)
  const comp = resolveTrackCompressorParams(fx)
  const amp = resolveTrackAmpParams(fx)
  const autoPitch = resolveTrackAutoPitchParams(fx)
  const isNeutral = isTrackFxNeutral(fx)
  const isAudioTrack = selectedTrack.kind === 'audio'
  const apStatus = autoPitchStatusByTrack[selectedTrack.id]
  const apStatusLabel = formatAutoPitchStatus(apStatus, fx.autoPitchEnabled)
  const controlsDisabled = isReadOnly

  const updateFxWithResume = (patch: TrackFxPatch) => {
    void resumeAudio()
    updateTrackFx(project.id, selectedTrack.id, patch)
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <SlidersHorizontal size={15} aria-hidden="true" className={styles.icon} />
          <span className={styles.title}>エフェクト</span>
          <span className={styles.trackBadge}>
            <span
              className={styles.trackDot}
              style={{ backgroundColor: selectedTrack.color }}
              aria-hidden="true"
            />
            <span className={styles.trackName}>{selectedTrack.name}</span>
          </span>
        </div>

        <div className={styles.presetGroup} role="group" aria-label="FX プリセット">
          {FX_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={styles.presetBtn}
              disabled={controlsDisabled}
              onClick={() => updateFxWithResume(preset.patch)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className={styles.headerRight}>
          <span className={styles.neutralNote} title="EQ・コンプレッサー・アンプの状態（AutoPitch は独立）">
            <span className={styles.chainLabel}>EQ・Comp・Amp</span>
            {!fx.fxEnabled ? 'バイパス' : isNeutral ? '未適用' : '適用中'}
          </span>
          <button
            type="button"
            className={`${styles.switchBtn} ${fx.fxEnabled ? styles.switchOn : ''}`}
            aria-pressed={fx.fxEnabled}
            aria-label={`${selectedTrack.name} の FX マスターを切替`}
            disabled={controlsDisabled}
            onClick={() => updateFxWithResume({ fxEnabled: !fx.fxEnabled })}
          >
            FX {fx.fxEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      <div className={styles.jumpBar} role="group" aria-label="エフェクトへ移動">
        {['EQ', 'Comp', 'Amp', 'AutoPitch'].map((label, index) => (
          <button
            key={label}
            type="button"
            onClick={() => rackRef.current?.children[index]?.scrollIntoView({ block: 'start' })}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={styles.grid} ref={rackRef}>
        {/* Parametric 3-Band EQ + HPF/LPF */}
        <section
          className={`${styles.moduleCard} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
          aria-label="パラメトリック 3バンド EQ"
        >
          <div className={styles.moduleHeader}>
            <span className={styles.moduleTitle}><AudioWaveform size={16} aria-hidden="true" /> EQ</span>
            <div className={styles.moduleHeaderActions}>
              <button
                type="button"
                className={styles.resetBtn}
                disabled={controlsDisabled}
                title="EQ パラメータを初期化"
                aria-label="EQ パラメータを初期化"
                onClick={() =>
                  updateFxWithResume({
                    eq: { ...DEFAULT_EQ_PARAMS, enabled: eq.enabled },
                  })
                }
              >
                <RotateCcw size={11} aria-hidden="true" />
                <span>初期化</span>
              </button>
              <button
                type="button"
                className={`${styles.moduleToggle} ${eq.enabled ? styles.moduleToggleOn : ''}`}
                aria-pressed={eq.enabled}
                aria-label="EQ を切替"
                disabled={controlsDisabled}
                onClick={() =>
                  updateFxWithResume({
                    fxEnabled: fx.fxEnabled || !eq.enabled,
                    eq: { enabled: !eq.enabled },
                  })
                }
              >
                {eq.enabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          <div className={styles.inlineToggleRow}>
            <button
              type="button"
              className={`${styles.miniToggle} ${eq.hpfEnabled ? styles.miniToggleOn : ''}`}
              aria-pressed={eq.hpfEnabled}
              disabled={controlsDisabled}
              onClick={() =>
                updateFxWithResume({
                  fxEnabled: fx.fxEnabled || !eq.hpfEnabled,
                  eq: { enabled: eq.enabled || !eq.hpfEnabled, hpfEnabled: !eq.hpfEnabled },
                })
              }
            >
              HPF {eq.hpfEnabled ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              className={`${styles.miniToggle} ${eq.lpfEnabled ? styles.miniToggleOn : ''}`}
              aria-pressed={eq.lpfEnabled}
              disabled={controlsDisabled}
              onClick={() =>
                updateFxWithResume({
                  fxEnabled: fx.fxEnabled || !eq.lpfEnabled,
                  eq: { enabled: eq.enabled || !eq.lpfEnabled, lpfEnabled: !eq.lpfEnabled },
                })
              }
            >
              LPF {eq.lpfEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          {eq.hpfEnabled && (
            <ParamControl
              label="HPF"
              value={eq.hpfHz}
              sliderMin={20}
              sliderMax={2000}
              step={5}
              unit="Hz"
              ariaLabel="EQ HPF ローカット周波数"
              disabled={controlsDisabled}
              testId="eq-hpf-hz-input"
              onChange={(hpfHz) => updateFxWithResume({ eq: { hpfHz } })}
            />
          )}

          {eq.lpfEnabled && (
            <ParamControl
              label="LPF"
              value={eq.lpfHz}
              sliderMin={500}
              sliderMax={20000}
              step={50}
              unit="Hz"
              ariaLabel="EQ LPF ハイカット周波数"
              disabled={controlsDisabled}
              testId="eq-lpf-hz-input"
              onChange={(lpfHz) => updateFxWithResume({ eq: { lpfHz } })}
            />
          )}

          <ParamControl
            label="Low Gain"
            value={eq.lowDb}
            sliderMin={-24}
            sliderMax={24}
            step={0.5}
            unit="dB"
            ariaLabel="EQ Low ゲイン"
            disabled={controlsDisabled}
            testId="eq-low-db-input"
            onChange={(lowDb) => updateFxWithResume({ eq: { lowDb } })}
          />
          <ParamControl
            label="Low Freq"
            value={eq.lowHz}
            sliderMin={20}
            sliderMax={1000}
            step={5}
            unit="Hz"
            ariaLabel="EQ Low 周波数"
            disabled={controlsDisabled}
            testId="eq-low-hz-input"
            onChange={(lowHz) => updateFxWithResume({ eq: { lowHz } })}
          />

          <ParamControl
            label="Mid Gain"
            value={eq.midDb}
            sliderMin={-24}
            sliderMax={24}
            step={0.5}
            unit="dB"
            ariaLabel="EQ Mid ゲイン"
            disabled={controlsDisabled}
            testId="eq-mid-db-input"
            onChange={(midDb) => updateFxWithResume({ eq: { midDb } })}
          />
          <ParamControl
            label="Mid Freq"
            value={eq.midHz}
            sliderMin={100}
            sliderMax={10000}
            step={10}
            unit="Hz"
            ariaLabel="EQ Mid 周波数"
            disabled={controlsDisabled}
            testId="eq-mid-hz-input"
            onChange={(midHz) => updateFxWithResume({ eq: { midHz } })}
          />
          <ParamControl
            label="Mid Q"
            value={eq.midQ}
            sliderMin={0.2}
            sliderMax={12}
            step={0.1}
            unit="Q"
            ariaLabel="EQ Mid Q値"
            disabled={controlsDisabled}
            testId="eq-mid-q-input"
            onChange={(midQ) => updateFxWithResume({ eq: { midQ } })}
          />

          <ParamControl
            label="High Gain"
            value={eq.highDb}
            sliderMin={-24}
            sliderMax={24}
            step={0.5}
            unit="dB"
            ariaLabel="EQ High ゲイン"
            disabled={controlsDisabled}
            testId="eq-high-db-input"
            onChange={(highDb) => updateFxWithResume({ eq: { highDb } })}
          />
          <ParamControl
            label="High Freq"
            value={eq.highHz}
            sliderMin={1000}
            sliderMax={20000}
            step={50}
            unit="Hz"
            ariaLabel="EQ High 周波数"
            disabled={controlsDisabled}
            testId="eq-high-hz-input"
            onChange={(highHz) => updateFxWithResume({ eq: { highHz } })}
          />
        </section>

        {/* Pro Compressor */}
        <section
          className={`${styles.moduleCard} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
          aria-label="プロ コンプレッサー"
        >
          <div className={styles.moduleHeader}>
            <span className={styles.moduleTitle}><Gauge size={16} aria-hidden="true" /> Compressor</span>
            <div className={styles.moduleHeaderActions}>
              <button
                type="button"
                className={styles.resetBtn}
                disabled={controlsDisabled}
                title="コンプレッサーを初期化"
                aria-label="コンプレッサーを初期化"
                onClick={() =>
                  updateFxWithResume({
                    compressor: { ...DEFAULT_COMP_PARAMS, enabled: comp.enabled },
                  })
                }
              >
                <RotateCcw size={11} aria-hidden="true" />
                <span>初期化</span>
              </button>
              <button
                type="button"
                className={`${styles.moduleToggle} ${comp.enabled ? styles.moduleToggleOn : ''}`}
                aria-pressed={comp.enabled}
                aria-label="コンプレッサーを切替"
                disabled={controlsDisabled}
                onClick={() =>
                  updateFxWithResume({
                    fxEnabled: fx.fxEnabled || !comp.enabled,
                    compressor: { enabled: !comp.enabled },
                  })
                }
              >
                {comp.enabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          <div className={styles.grMeterRow} aria-label="ゲインリダクションメーター">
            <span className={styles.grLabel} title="ゲインリダクション">GR</span>
            <div className={styles.grTrack}>
              <div ref={grFillRef} className={styles.grFill} />
            </div>
            <span
              ref={grTextRef}
              className={`${styles.grValue} tabular-nums`}
              data-testid="comp-gr-value"
            >
              0.0 dB
            </span>
          </div>

          <ParamControl
            label="Threshold"
            value={comp.thresholdDb}
            sliderMin={-60}
            sliderMax={0}
            step={0.5}
            unit="dB"
            ariaLabel="コンプレッサー Threshold"
            disabled={controlsDisabled}
            testId="comp-threshold-input"
            onChange={(thresholdDb) => updateFxWithResume({ compressor: { thresholdDb } })}
          />
          <ParamControl
            label="Ratio"
            value={comp.ratio}
            sliderMin={1}
            sliderMax={20}
            step={0.5}
            unit=":1"
            ariaLabel="コンプレッサー Ratio"
            disabled={controlsDisabled}
            testId="comp-ratio-input"
            onChange={(ratio) => updateFxWithResume({ compressor: { ratio } })}
          />
          <ParamControl
            label="Attack"
            value={comp.attackMs}
            sliderMin={0}
            sliderMax={200}
            step={1}
            unit="ms"
            ariaLabel="コンプレッサー Attack"
            disabled={controlsDisabled}
            testId="comp-attack-input"
            onChange={(attackMs) => updateFxWithResume({ compressor: { attackMs } })}
          />
          <ParamControl
            label="Release"
            value={comp.releaseMs}
            sliderMin={10}
            sliderMax={1000}
            step={5}
            unit="ms"
            ariaLabel="コンプレッサー Release"
            disabled={controlsDisabled}
            testId="comp-release-input"
            onChange={(releaseMs) => updateFxWithResume({ compressor: { releaseMs } })}
          />
          <ParamControl
            label="Knee"
            value={comp.kneeDb}
            sliderMin={0}
            sliderMax={40}
            step={0.5}
            unit="dB"
            ariaLabel="コンプレッサー Knee"
            disabled={controlsDisabled}
            testId="comp-knee-input"
            onChange={(kneeDb) => updateFxWithResume({ compressor: { kneeDb } })}
          />

          <div className={styles.inlineToggleRow}>
            <span className={styles.subLabel}>自動ゲイン補正</span>
            <button
              type="button"
              className={`${styles.miniToggle} ${comp.autoMakeup ? styles.miniToggleOn : ''}`}
              aria-label="自動ゲイン補正を切替"
              aria-pressed={comp.autoMakeup}
              disabled={controlsDisabled}
              onClick={() =>
                updateFxWithResume({ compressor: { autoMakeup: !comp.autoMakeup } })
              }
            >
              {comp.autoMakeup ? 'ON' : 'OFF'}
            </button>
          </div>
          <ParamControl
            label="Makeup"
            value={comp.makeupDb}
            sliderMin={-24}
            sliderMax={24}
            step={0.5}
            unit="dB"
            ariaLabel="コンプレッサー 手動 Makeup Gain"
            disabled={controlsDisabled}
            muted={comp.autoMakeup}
            testId="comp-makeup-input"
            onChange={(makeupDb) =>
              updateFxWithResume({ compressor: { autoMakeup: false, makeupDb } })
            }
          />
        </section>

        {/* Pro Guitar Amp / Distortion */}
        <section
          className={`${styles.moduleCard} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
          aria-label="ギターアンプ・ディストーション"
        >
          <div className={styles.moduleHeader}>
            <span className={styles.moduleTitle}><Speaker size={16} aria-hidden="true" /> Amp / Dist</span>
            <div className={styles.moduleHeaderActions}>
              <button
                type="button"
                className={styles.resetBtn}
                disabled={controlsDisabled}
                title="ギターアンプを初期化"
                aria-label="ギターアンプを初期化"
                onClick={() =>
                  updateFxWithResume({
                    amp: { ...DEFAULT_AMP_PARAMS, enabled: amp.enabled },
                  })
                }
              >
                <RotateCcw size={11} aria-hidden="true" />
                <span>初期化</span>
              </button>
              <button
                type="button"
                className={`${styles.moduleToggle} ${amp.enabled ? styles.moduleToggleOn : ''}`}
                aria-pressed={amp.enabled}
                aria-label="ギターアンプを切替"
                disabled={controlsDisabled}
                onClick={() =>
                  updateFxWithResume({
                    fxEnabled: fx.fxEnabled || !amp.enabled,
                    amp: { enabled: !amp.enabled },
                  })
                }
              >
                {amp.enabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          <div className={styles.ampModeRow}>
            <select
              className={styles.select}
              value={amp.mode}
              disabled={controlsDisabled}
              aria-label="歪みモード選択"
              data-testid="amp-mode-select"
              onChange={(e) =>
                updateFxWithResume({
                  amp: { mode: e.target.value as AmpDistortionMode },
                })
              }
            >
              {AMP_MODE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={`${styles.miniToggle} ${amp.cabSimEnabled ? styles.miniToggleOn : ''}`}
              aria-pressed={amp.cabSimEnabled}
              disabled={controlsDisabled}
              data-testid="amp-cab-toggle"
              onClick={() =>
                updateFxWithResume({ amp: { cabSimEnabled: !amp.cabSimEnabled } })
              }
            >
              Cab {amp.cabSimEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <ParamControl
            label="Drive"
            value={amp.drive}
            sliderMin={0}
            sliderMax={300}
            step={1}
            unit="%"
            ariaLabel="ギターアンプ Drive"
            disabled={controlsDisabled}
            testId="amp-drive-input"
            onChange={(drive) => updateFxWithResume({ amp: { drive } })}
          />
          <ParamControl
            label="Tone"
            value={amp.toneHz}
            sliderMin={200}
            sliderMax={16000}
            step={50}
            unit="Hz"
            ariaLabel="ギターアンプ Tone 周波数"
            disabled={controlsDisabled}
            muted={!amp.cabSimEnabled}
            testId="amp-tone-hz-input"
            onChange={(toneHz) => updateFxWithResume({ amp: { toneHz } })}
          />
          <ParamControl
            label="Mix"
            value={amp.mix}
            sliderMin={0}
            sliderMax={100}
            step={1}
            unit="%"
            ariaLabel="ギターアンプ Dry/Wet Mix"
            disabled={controlsDisabled}
            testId="amp-mix-input"
            onChange={(mix) => updateFxWithResume({ amp: { mix } })}
          />
          <ParamControl
            label="Output"
            value={amp.outputGainDb}
            sliderMin={-24}
            sliderMax={24}
            step={0.5}
            unit="dB"
            ariaLabel="ギターアンプ Output Gain"
            disabled={controlsDisabled}
            testId="amp-output-db-input"
            onChange={(outputGainDb) => updateFxWithResume({ amp: { outputGainDb } })}
          />
          <p className={styles.moduleHint}>
            Drive は 300% を超える値も直接入力できます。Cab をオフにするとキャビネットを通さずに出力します。
          </p>
        </section>

        {/* Pro AutoPitch */}
        <section
          className={`${styles.moduleCard} ${!isAudioTrack ? styles.moduleDisabled : ''}`}
          aria-label="AutoPitch 音程補正"
        >
          <div className={styles.moduleHeader}>
            <span className={styles.moduleTitleWithIcon}>
              <AudioLines size={13} aria-hidden="true" />
              <span>AutoPitch</span>
            </span>
            <div className={styles.apHeaderActions}>
              {isAudioTrack && (
                <span
                  className={`${styles.apStatus} ${
                    apStatus === 'processing'
                      ? styles.apProcessing
                      : apStatus === 'unsupported-length' || apStatus === 'error'
                        ? styles.apWarn
                        : ''
                  }`}
                  role="status"
                  aria-live="polite"
                  data-testid="autopitch-status"
                >
                  {apStatusLabel}
                </span>
              )}
              <button
                type="button"
                className={styles.resetBtn}
                disabled={controlsDisabled || !isAudioTrack}
                title="AutoPitch を初期化"
                aria-label="AutoPitch を初期化"
                onClick={() =>
                  updateFxWithResume({
                    autoPitch: { ...DEFAULT_AUTOPITCH_PARAMS },
                  })
                }
              >
                <RotateCcw size={11} aria-hidden="true" />
                <span>初期化</span>
              </button>
              <button
                type="button"
                className={`${styles.moduleToggle} ${
                  isAudioTrack && fx.autoPitchEnabled ? styles.moduleToggleOn : ''
                }`}
                aria-pressed={isAudioTrack && fx.autoPitchEnabled}
                aria-label="AutoPitch を切替"
                disabled={controlsDisabled || !isAudioTrack}
                onClick={() => updateFxWithResume({ autoPitchEnabled: !fx.autoPitchEnabled })}
              >
                {fx.autoPitchEnabled && isAudioTrack ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {!isAudioTrack ? (
            <p className={styles.moduleHint}>
              ボーカルや単音楽器のオーディオトラックを選ぶと、音程を補正できます。
            </p>
          ) : (
            <>
              <div className={styles.apSelectRow}>
                <label className={styles.apField}>
                  <span className={styles.paramLabel}>Key</span>
                  <select
                    className={styles.select}
                    value={autoPitch.key}
                    disabled={controlsDisabled}
                    aria-label="AutoPitch ルート音"
                    onChange={(e) =>
                      updateFxWithResume({
                        autoPitch: { key: Number(e.target.value) },
                      })
                    }
                  >
                    {AUTOPITCH_NOTE_NAMES.map((name, idx) => (
                      <option key={name} value={idx}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={styles.apField}>
                  <span className={styles.paramLabel}>Scale</span>
                  <select
                    className={styles.select}
                    value={autoPitch.scale}
                    disabled={controlsDisabled}
                    aria-label="AutoPitch スケール"
                    onChange={(e) =>
                      updateFxWithResume({
                        autoPitch: { scale: e.target.value as AutoPitchScale },
                      })
                    }
                  >
                    {SCALE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <ParamControl
                label="Amount"
                value={autoPitch.amount}
                sliderMin={0}
                sliderMax={100}
                step={1}
                unit="%"
                ariaLabel="AutoPitch 補正強度"
                disabled={controlsDisabled}
                testId="ap-amount-input"
                onChange={(amount) => updateFxWithResume({ autoPitch: { amount } })}
              />
              <ParamControl
                label="Shift"
                value={autoPitch.pitchShiftSemitones}
                sliderMin={-24}
                sliderMax={24}
                step={1}
                unit="st"
                ariaLabel="AutoPitch ピッチシフト（半音）"
                disabled={controlsDisabled}
                testId="ap-shift-input"
                onChange={(pitchShiftSemitones) =>
                  updateFxWithResume({ autoPitch: { pitchShiftSemitones } })
                }
              />
              <ParamControl
                label="Mix"
                value={autoPitch.mix}
                sliderMin={0}
                sliderMax={100}
                step={1}
                unit="%"
                ariaLabel="AutoPitch Dry/Wet Mix"
                disabled={controlsDisabled}
                testId="ap-mix-input"
                onChange={(mix) => updateFxWithResume({ autoPitch: { mix } })}
              />

              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  checked={autoPitch.bypassDurationLimit}
                  disabled={controlsDisabled}
                  data-testid="ap-bypass-limit-toggle"
                  onChange={(e) =>
                    updateFxWithResume({
                      autoPitch: { bypassDurationLimit: e.target.checked },
                    })
                  }
                />
                <span>90 秒を超えるクリップにも適用</span>
              </label>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
