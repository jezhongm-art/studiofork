import { AudioWaveform, Gauge, Shield } from 'lucide-react'
import type { RefObject } from 'react'
import {
  DEFAULT_COMP_PARAMS,
  DEFAULT_EQ_PARAMS,
  resolveTrackCompressorParams,
  resolveTrackEqParams,
  type TrackFxPatch,
} from '../../../../domain/fx.ts'
import {
  DEFAULT_NOISE_GATE_PARAMS,
  resolveTrackNoiseGateParams,
} from '../../../../domain/fxExtended.ts'
import type { TrackFxSummary } from '../../../../types/studio.ts'
import styles from '../FxAutoPitchPanel.module.css'
import { FxModuleCard, ParamControl } from './FxControls.tsx'

export interface FxDynamicsEqSectionProps {
  readonly fx: TrackFxSummary
  readonly controlsDisabled: boolean
  readonly grFillRef: RefObject<HTMLDivElement | null>
  readonly grTextRef: RefObject<HTMLSpanElement | null>
  readonly onUpdateFx: (patch: TrackFxPatch) => void
}

export function FxDynamicsEqSection({
  fx,
  controlsDisabled,
  grFillRef,
  grTextRef,
  onUpdateFx,
}: FxDynamicsEqSectionProps) {
  const noiseGate = resolveTrackNoiseGateParams(fx)
  const comp = resolveTrackCompressorParams(fx)
  const eq = resolveTrackEqParams(fx)

  return (
    <>
      <FxModuleCard
        accent="cyan"
        ariaLabel="ノイズゲート"
        title={
          <>
            <Shield size={16} aria-hidden="true" /> Noise Gate
          </>
        }
        bypassed={!fx.fxEnabled}
        resetAriaLabel="ノイズゲートを初期化"
        resetDisabled={controlsDisabled}
        onReset={() =>
          onUpdateFx({
            noiseGate: { ...DEFAULT_NOISE_GATE_PARAMS, enabled: noiseGate.enabled },
          })
        }
        enabled={noiseGate.enabled}
        toggleAriaLabel="ノイズゲートを切替"
        toggleDisabled={controlsDisabled}
        onToggle={() =>
          onUpdateFx({
            fxEnabled: fx.fxEnabled || !noiseGate.enabled,
            noiseGate: { enabled: !noiseGate.enabled },
          })
        }
      >
        <ParamControl
          label="Threshold"
          value={noiseGate.thresholdDb}
          sliderMin={-80}
          sliderMax={0}
          step={0.5}
          unit="dB"
          ariaLabel="Noise Gate Threshold"
          disabled={controlsDisabled}
          onChange={(thresholdDb) => onUpdateFx({ noiseGate: { thresholdDb } })}
        />
        <ParamControl
          label="Attack"
          value={noiseGate.attackMs}
          sliderMin={0.5}
          sliderMax={100}
          step={0.5}
          unit="ms"
          ariaLabel="Noise Gate Attack"
          disabled={controlsDisabled}
          onChange={(attackMs) => onUpdateFx({ noiseGate: { attackMs } })}
        />
        <ParamControl
          label="Hold"
          value={noiseGate.holdMs}
          sliderMin={0}
          sliderMax={500}
          step={5}
          unit="ms"
          ariaLabel="Noise Gate Hold"
          disabled={controlsDisabled}
          onChange={(holdMs) => onUpdateFx({ noiseGate: { holdMs } })}
        />
        <ParamControl
          label="Release"
          value={noiseGate.releaseMs}
          sliderMin={10}
          sliderMax={1000}
          step={5}
          unit="ms"
          ariaLabel="Noise Gate Release"
          disabled={controlsDisabled}
          onChange={(releaseMs) => onUpdateFx({ noiseGate: { releaseMs } })}
        />
        <ParamControl
          label="Range"
          value={noiseGate.rangeDb}
          sliderMin={-96}
          sliderMax={0}
          step={1}
          unit="dB"
          ariaLabel="Noise Gate Range"
          disabled={controlsDisabled}
          onChange={(rangeDb) => onUpdateFx({ noiseGate: { rangeDb } })}
        />
      </FxModuleCard>

      <FxModuleCard
        accent="mint"
        ariaLabel="プロ コンプレッサー"
        title={
          <>
            <Gauge size={16} aria-hidden="true" /> Compressor
          </>
        }
        bypassed={!fx.fxEnabled}
        resetTitle="コンプレッサーを初期化"
        resetAriaLabel="コンプレッサーを初期化"
        resetDisabled={controlsDisabled}
        onReset={() =>
          onUpdateFx({
            compressor: { ...DEFAULT_COMP_PARAMS, enabled: comp.enabled },
          })
        }
        enabled={comp.enabled}
        toggleAriaLabel="コンプレッサーを切替"
        toggleDisabled={controlsDisabled}
        onToggle={() =>
          onUpdateFx({
            fxEnabled: fx.fxEnabled || !comp.enabled,
            compressor: { enabled: !comp.enabled },
          })
        }
      >
        <div className={styles.grMeterRow} aria-label="ゲインリダクションメーター">
          <span className={styles.grLabel} title="ゲインリダクション">
            GR
          </span>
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
          onChange={(thresholdDb) => onUpdateFx({ compressor: { thresholdDb } })}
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
          onChange={(ratio) => onUpdateFx({ compressor: { ratio } })}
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
          onChange={(attackMs) => onUpdateFx({ compressor: { attackMs } })}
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
          onChange={(releaseMs) => onUpdateFx({ compressor: { releaseMs } })}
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
          onChange={(kneeDb) => onUpdateFx({ compressor: { kneeDb } })}
        />

        <div className={styles.inlineToggleRow}>
          <span className={styles.subLabel}>自動ゲイン補正</span>
          <button
            type="button"
            className={`${styles.miniToggle} ${comp.autoMakeup ? styles.miniToggleOn : ''}`}
            aria-label="自動ゲイン補正を切替"
            aria-pressed={comp.autoMakeup}
            disabled={controlsDisabled}
            onClick={() => onUpdateFx({ compressor: { autoMakeup: !comp.autoMakeup } })}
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
            onUpdateFx({ compressor: { autoMakeup: false, makeupDb } })
          }
        />
      </FxModuleCard>

      <FxModuleCard
        accent="cyan"
        ariaLabel="パラメトリック 3バンド EQ"
        title={
          <>
            <AudioWaveform size={16} aria-hidden="true" /> 3-Band EQ
          </>
        }
        bypassed={!fx.fxEnabled}
        resetTitle="EQ パラメータを初期化"
        resetAriaLabel="EQ パラメータを初期化"
        resetDisabled={controlsDisabled}
        onReset={() =>
          onUpdateFx({
            eq: { ...DEFAULT_EQ_PARAMS, enabled: eq.enabled },
          })
        }
        enabled={eq.enabled}
        toggleAriaLabel="EQ を切替"
        toggleDisabled={controlsDisabled}
        onToggle={() =>
          onUpdateFx({
            fxEnabled: fx.fxEnabled || !eq.enabled,
            eq: { enabled: !eq.enabled },
          })
        }
      >
        <div className={styles.inlineToggleRow}>
          <button
            type="button"
            className={`${styles.miniToggle} ${eq.hpfEnabled ? styles.miniToggleOn : ''}`}
            aria-pressed={eq.hpfEnabled}
            disabled={controlsDisabled}
            onClick={() =>
              onUpdateFx({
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
              onUpdateFx({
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
            onChange={(hpfHz) => onUpdateFx({ eq: { hpfHz } })}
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
            onChange={(lpfHz) => onUpdateFx({ eq: { lpfHz } })}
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
          onChange={(lowDb) => onUpdateFx({ eq: { lowDb } })}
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
          onChange={(lowHz) => onUpdateFx({ eq: { lowHz } })}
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
          onChange={(midDb) => onUpdateFx({ eq: { midDb } })}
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
          onChange={(midHz) => onUpdateFx({ eq: { midHz } })}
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
          onChange={(midQ) => onUpdateFx({ eq: { midQ } })}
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
          onChange={(highDb) => onUpdateFx({ eq: { highDb } })}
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
          onChange={(highHz) => onUpdateFx({ eq: { highHz } })}
        />
      </FxModuleCard>
    </>
  )
}
