import { Clock, Sparkles } from 'lucide-react'
import type { TrackFxPatch } from '../../../../domain/fx.ts'
import {
  DEFAULT_DELAY_PARAMS,
  DEFAULT_REVERB_PARAMS,
  resolveTrackDelayParams,
  resolveTrackReverbParams,
  syncDivisionToSeconds,
} from '../../../../domain/fxExtended.ts'
import type { FxSyncDivision, ReverbMode, TrackFxSummary } from '../../../../types/studio.ts'
import styles from '../FxAutoPitchPanel.module.css'
import { REVERB_MODE_OPTIONS, SYNC_DIVISION_OPTIONS } from '../fxPresets.ts'
import { FxModuleCard, ParamControl } from './FxControls.tsx'

export interface FxSpaceSectionProps {
  readonly fx: TrackFxSummary
  readonly bpm: number
  readonly controlsDisabled: boolean
  readonly onUpdateFx: (patch: TrackFxPatch) => void
}

export function FxSpaceSection({
  fx,
  bpm,
  controlsDisabled,
  onUpdateFx,
}: FxSpaceSectionProps) {
  const delay = resolveTrackDelayParams(fx)
  const reverb = resolveTrackReverbParams(fx)
  const isDelaySynced = delay.syncDivision !== 'free'
  const syncedDelayMs = Math.round(
    syncDivisionToSeconds(bpm, delay.syncDivision, delay.timeMs) * 1000,
  )

  return (
    <>
      <FxModuleCard
        accent="cyan"
        ariaLabel="ディレイ"
        title={
          <>
            <Clock size={16} aria-hidden="true" /> Delay
          </>
        }
        bypassed={!fx.fxEnabled}
        resetAriaLabel="ディレイを初期化"
        resetDisabled={controlsDisabled}
        onReset={() =>
          onUpdateFx({
            delay: { ...DEFAULT_DELAY_PARAMS, enabled: delay.enabled },
          })
        }
        enabled={delay.enabled}
        toggleAriaLabel="ディレイを切替"
        toggleDisabled={controlsDisabled}
        onToggle={() =>
          onUpdateFx({
            fxEnabled: fx.fxEnabled || !delay.enabled,
            delay: { enabled: !delay.enabled },
          })
        }
      >
        <div className={styles.ampModeRow}>
          <select
            className={styles.select}
            value={delay.syncDivision}
            disabled={controlsDisabled}
            aria-label="ディレイ BPM 同期"
            onChange={(e) =>
              onUpdateFx({ delay: { syncDivision: e.target.value as FxSyncDivision } })
            }
          >
            {SYNC_DIVISION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sync: {opt.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={`${styles.miniToggle} ${delay.pingPong ? styles.miniToggleOn : ''}`}
            aria-pressed={delay.pingPong}
            disabled={controlsDisabled}
            onClick={() => onUpdateFx({ delay: { pingPong: !delay.pingPong } })}
          >
            Ping-Pong {delay.pingPong ? 'ON' : 'OFF'}
          </button>
        </div>
        <ParamControl label="Time" value={isDelaySynced ? syncedDelayMs : delay.timeMs} sliderMin={20} sliderMax={1500} step={5} unit="ms" ariaLabel="Delay Time" disabled={controlsDisabled} muted={isDelaySynced} onChange={(timeMs) => onUpdateFx({ delay: { syncDivision: 'free', timeMs } })} />
        {isDelaySynced && (
          <p className={styles.syncReadout} data-testid="delay-bpm-sync-readout">
            BPM 同期中: <span className="tabular-nums">{syncedDelayMs} ms</span>（{bpm} BPM · {delay.syncDivision}）
          </p>
        )}
        <ParamControl label="Feedback" value={delay.feedback} sliderMin={0} sliderMax={90} step={1} unit="%" ariaLabel="Delay Feedback" disabled={controlsDisabled} onChange={(feedback) => onUpdateFx({ delay: { feedback } })} />
        <ParamControl label="Tone" value={delay.toneHz} sliderMin={400} sliderMax={16000} step={100} unit="Hz" ariaLabel="Delay Tone" disabled={controlsDisabled} onChange={(toneHz) => onUpdateFx({ delay: { toneHz } })} />
        <ParamControl label="Mix" value={delay.mix} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Delay Mix" disabled={controlsDisabled} onChange={(mix) => onUpdateFx({ delay: { mix } })} />
      </FxModuleCard>

      <FxModuleCard
        accent="purple"
        ariaLabel="リバーブ"
        title={
          <>
            <Sparkles size={16} aria-hidden="true" /> Reverb
          </>
        }
        bypassed={!fx.fxEnabled}
        resetAriaLabel="リバーブを初期化"
        resetDisabled={controlsDisabled}
        onReset={() =>
          onUpdateFx({
            reverb: { ...DEFAULT_REVERB_PARAMS, enabled: reverb.enabled },
          })
        }
        enabled={reverb.enabled}
        toggleAriaLabel="リバーブを切替"
        toggleDisabled={controlsDisabled}
        onToggle={() =>
          onUpdateFx({
            fxEnabled: fx.fxEnabled || !reverb.enabled,
            reverb: { enabled: !reverb.enabled },
          })
        }
      >
        <div className={styles.ampModeRow}>
          <select
            className={styles.select}
            value={reverb.mode}
            disabled={controlsDisabled}
            aria-label="リバーブモード"
            onChange={(e) =>
              onUpdateFx({ reverb: { mode: e.target.value as ReverbMode } })
            }
          >
            {REVERB_MODE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <ParamControl label="Pre-Delay" value={reverb.preDelayMs} sliderMin={0} sliderMax={150} step={1} unit="ms" ariaLabel="Reverb Pre-Delay" disabled={controlsDisabled} onChange={(preDelayMs) => onUpdateFx({ reverb: { preDelayMs } })} />
        <ParamControl label="Decay" value={reverb.decaySec} sliderMin={0.2} sliderMax={8} step={0.1} unit="s" ariaLabel="Reverb Decay" disabled={controlsDisabled} onChange={(decaySec) => onUpdateFx({ reverb: { decaySec } })} />
        <ParamControl label="Damping" value={reverb.dampingHz} sliderMin={800} sliderMax={16000} step={100} unit="Hz" ariaLabel="Reverb Damping" disabled={controlsDisabled} onChange={(dampingHz) => onUpdateFx({ reverb: { dampingHz } })} />
        <ParamControl label="Mix" value={reverb.mix} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Reverb Mix" disabled={controlsDisabled} onChange={(mix) => onUpdateFx({ reverb: { mix } })} />
      </FxModuleCard>
    </>
  )
}
