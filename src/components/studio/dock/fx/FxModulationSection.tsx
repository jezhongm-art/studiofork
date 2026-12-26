import { Waves } from 'lucide-react'
import type { TrackFxPatch } from '../../../../domain/fx.ts'
import {
  DEFAULT_AUTO_WAH_PARAMS,
  DEFAULT_CHORUS_PARAMS,
  DEFAULT_FLANGER_PARAMS,
  DEFAULT_PHASER_PARAMS,
  DEFAULT_TREMOLO_PARAMS,
  resolveTrackAutoWahParams,
  resolveTrackChorusParams,
  resolveTrackFlangerParams,
  resolveTrackPhaserParams,
  resolveTrackTremoloParams,
} from '../../../../domain/fxExtended.ts'
import type {
  FxSyncDivision,
  PhaserStages,
  TrackFxSummary,
  TremoloWaveform,
} from '../../../../types/studio.ts'
import styles from '../FxAutoPitchPanel.module.css'
import {
  PHASER_STAGE_OPTIONS,
  SYNC_DIVISION_OPTIONS,
  TREMOLO_WAVEFORM_OPTIONS,
} from '../fxPresets.ts'
import { FxModuleCard, ParamControl } from './FxControls.tsx'

export interface FxModulationSectionProps {
  readonly fx: TrackFxSummary
  readonly controlsDisabled: boolean
  readonly onUpdateFx: (patch: TrackFxPatch) => void
}

export function FxModulationSection({
  fx,
  controlsDisabled,
  onUpdateFx,
}: FxModulationSectionProps) {
  const autoWah = resolveTrackAutoWahParams(fx)
  const chorus = resolveTrackChorusParams(fx)
  const flanger = resolveTrackFlangerParams(fx)
  const phaser = resolveTrackPhaserParams(fx)
  const tremolo = resolveTrackTremoloParams(fx)

  return (
    <>
      <FxModuleCard
        accent="mint"
        ariaLabel="オートワウ"
        title={
          <>
            <Waves size={16} aria-hidden="true" /> Auto-Wah
          </>
        }
        bypassed={!fx.fxEnabled}
        resetAriaLabel="オートワウを初期化"
        resetDisabled={controlsDisabled}
        onReset={() =>
          onUpdateFx({
            autoWah: { ...DEFAULT_AUTO_WAH_PARAMS, enabled: autoWah.enabled },
          })
        }
        enabled={autoWah.enabled}
        toggleAriaLabel="オートワウを切替"
        toggleDisabled={controlsDisabled}
        onToggle={() =>
          onUpdateFx({
            fxEnabled: fx.fxEnabled || !autoWah.enabled,
            autoWah: { enabled: !autoWah.enabled },
          })
        }
      >
        <ParamControl label="Sens" value={autoWah.sensitivity} sliderMin={0} sliderMax={200} step={1} unit="%" ariaLabel="Auto-Wah Sensitivity" disabled={controlsDisabled} onChange={(sensitivity) => onUpdateFx({ autoWah: { sensitivity } })} />
        <ParamControl label="Base" value={autoWah.baseHz} sliderMin={80} sliderMax={2000} step={10} unit="Hz" ariaLabel="Auto-Wah Base Hz" disabled={controlsDisabled} onChange={(baseHz) => onUpdateFx({ autoWah: { baseHz } })} />
        <ParamControl label="Max" value={autoWah.maxHz} sliderMin={400} sliderMax={8000} step={50} unit="Hz" ariaLabel="Auto-Wah Max Hz" disabled={controlsDisabled} onChange={(maxHz) => onUpdateFx({ autoWah: { maxHz } })} />
        <ParamControl label="Q" value={autoWah.q} sliderMin={0.5} sliderMax={15} step={0.1} unit="Q" ariaLabel="Auto-Wah Q" disabled={controlsDisabled} onChange={(q) => onUpdateFx({ autoWah: { q } })} />
        <ParamControl label="Attack" value={autoWah.attackMs} sliderMin={1} sliderMax={100} step={1} unit="ms" ariaLabel="Auto-Wah Attack" disabled={controlsDisabled} onChange={(attackMs) => onUpdateFx({ autoWah: { attackMs } })} />
        <ParamControl label="Release" value={autoWah.releaseMs} sliderMin={10} sliderMax={600} step={5} unit="ms" ariaLabel="Auto-Wah Release" disabled={controlsDisabled} onChange={(releaseMs) => onUpdateFx({ autoWah: { releaseMs } })} />
        <ParamControl label="Mix" value={autoWah.mix} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Auto-Wah Mix" disabled={controlsDisabled} onChange={(mix) => onUpdateFx({ autoWah: { mix } })} />
      </FxModuleCard>

      <FxModuleCard
        accent="cyan"
        ariaLabel="コーラス"
        title={
          <>
            <Waves size={16} aria-hidden="true" /> Chorus
          </>
        }
        bypassed={!fx.fxEnabled}
        resetAriaLabel="コーラスを初期化"
        resetDisabled={controlsDisabled}
        onReset={() =>
          onUpdateFx({
            chorus: { ...DEFAULT_CHORUS_PARAMS, enabled: chorus.enabled },
          })
        }
        enabled={chorus.enabled}
        toggleAriaLabel="コーラスを切替"
        toggleDisabled={controlsDisabled}
        onToggle={() =>
          onUpdateFx({
            fxEnabled: fx.fxEnabled || !chorus.enabled,
            chorus: { enabled: !chorus.enabled },
          })
        }
      >
        <ParamControl label="Rate" value={chorus.rateHz} sliderMin={0.05} sliderMax={8} step={0.05} unit="Hz" ariaLabel="Chorus Rate" disabled={controlsDisabled} onChange={(rateHz) => onUpdateFx({ chorus: { rateHz } })} />
        <ParamControl label="Depth" value={chorus.depthMs} sliderMin={0} sliderMax={15} step={0.1} unit="ms" ariaLabel="Chorus Depth" disabled={controlsDisabled} onChange={(depthMs) => onUpdateFx({ chorus: { depthMs } })} />
        <ParamControl label="Delay" value={chorus.delayMs} sliderMin={4} sliderMax={35} step={0.5} unit="ms" ariaLabel="Chorus Delay" disabled={controlsDisabled} onChange={(delayMs) => onUpdateFx({ chorus: { delayMs } })} />
        <ParamControl label="Mix" value={chorus.mix} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Chorus Mix" disabled={controlsDisabled} onChange={(mix) => onUpdateFx({ chorus: { mix } })} />
      </FxModuleCard>

      <FxModuleCard
        accent="cyan"
        ariaLabel="フランジャー"
        title={
          <>
            <Waves size={16} aria-hidden="true" /> Flanger
          </>
        }
        bypassed={!fx.fxEnabled}
        resetAriaLabel="フランジャーを初期化"
        resetDisabled={controlsDisabled}
        onReset={() =>
          onUpdateFx({
            flanger: { ...DEFAULT_FLANGER_PARAMS, enabled: flanger.enabled },
          })
        }
        enabled={flanger.enabled}
        toggleAriaLabel="フランジャーを切替"
        toggleDisabled={controlsDisabled}
        onToggle={() =>
          onUpdateFx({
            fxEnabled: fx.fxEnabled || !flanger.enabled,
            flanger: { enabled: !flanger.enabled },
          })
        }
      >
        <ParamControl label="Rate" value={flanger.rateHz} sliderMin={0.05} sliderMax={8} step={0.05} unit="Hz" ariaLabel="Flanger Rate" disabled={controlsDisabled} onChange={(rateHz) => onUpdateFx({ flanger: { rateHz } })} />
        <ParamControl label="Depth" value={flanger.depthMs} sliderMin={0} sliderMax={8} step={0.1} unit="ms" ariaLabel="Flanger Depth" disabled={controlsDisabled} onChange={(depthMs) => onUpdateFx({ flanger: { depthMs } })} />
        <ParamControl label="Delay" value={flanger.delayMs} sliderMin={0.5} sliderMax={12} step={0.1} unit="ms" ariaLabel="Flanger Delay" disabled={controlsDisabled} onChange={(delayMs) => onUpdateFx({ flanger: { delayMs } })} />
        <ParamControl label="Feedback" value={flanger.feedback} sliderMin={-90} sliderMax={90} step={1} unit="%" ariaLabel="Flanger Feedback" disabled={controlsDisabled} onChange={(feedback) => onUpdateFx({ flanger: { feedback } })} />
        <ParamControl label="Mix" value={flanger.mix} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Flanger Mix" disabled={controlsDisabled} onChange={(mix) => onUpdateFx({ flanger: { mix } })} />
      </FxModuleCard>

      <FxModuleCard
        accent="purple"
        ariaLabel="フェイザー"
        title={
          <>
            <Waves size={16} aria-hidden="true" /> Phaser
          </>
        }
        bypassed={!fx.fxEnabled}
        resetAriaLabel="フェイザーを初期化"
        resetDisabled={controlsDisabled}
        onReset={() =>
          onUpdateFx({
            phaser: { ...DEFAULT_PHASER_PARAMS, enabled: phaser.enabled },
          })
        }
        enabled={phaser.enabled}
        toggleAriaLabel="フェイザーを切替"
        toggleDisabled={controlsDisabled}
        onToggle={() =>
          onUpdateFx({
            fxEnabled: fx.fxEnabled || !phaser.enabled,
            phaser: { enabled: !phaser.enabled },
          })
        }
      >
        <div className={styles.inlineToggleRow}>
          <span className={styles.subLabel}>Stages</span>
          {PHASER_STAGE_OPTIONS.map((stages) => (
            <button
              key={stages}
              type="button"
              className={`${styles.miniToggle} ${phaser.stages === stages ? styles.miniToggleOn : ''}`}
              aria-pressed={phaser.stages === stages}
              disabled={controlsDisabled}
              onClick={() => onUpdateFx({ phaser: { stages: stages as PhaserStages } })}
            >
              {stages}
            </button>
          ))}
        </div>
        <ParamControl label="Rate" value={phaser.rateHz} sliderMin={0.05} sliderMax={8} step={0.05} unit="Hz" ariaLabel="Phaser Rate" disabled={controlsDisabled} onChange={(rateHz) => onUpdateFx({ phaser: { rateHz } })} />
        <ParamControl label="Depth" value={phaser.depth} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Phaser Depth" disabled={controlsDisabled} onChange={(depth) => onUpdateFx({ phaser: { depth } })} />
        <ParamControl label="Base" value={phaser.baseHz} sliderMin={100} sliderMax={3000} step={10} unit="Hz" ariaLabel="Phaser Base Hz" disabled={controlsDisabled} onChange={(baseHz) => onUpdateFx({ phaser: { baseHz } })} />
        <ParamControl label="Feedback" value={phaser.feedback} sliderMin={-90} sliderMax={90} step={1} unit="%" ariaLabel="Phaser Feedback" disabled={controlsDisabled} onChange={(feedback) => onUpdateFx({ phaser: { feedback } })} />
        <ParamControl label="Mix" value={phaser.mix} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Phaser Mix" disabled={controlsDisabled} onChange={(mix) => onUpdateFx({ phaser: { mix } })} />
      </FxModuleCard>

      <FxModuleCard
        accent="mint"
        ariaLabel="トレモロ"
        title={
          <>
            <Waves size={16} aria-hidden="true" /> Tremolo
          </>
        }
        bypassed={!fx.fxEnabled}
        resetAriaLabel="トレモロを初期化"
        resetDisabled={controlsDisabled}
        onReset={() =>
          onUpdateFx({
            tremolo: { ...DEFAULT_TREMOLO_PARAMS, enabled: tremolo.enabled },
          })
        }
        enabled={tremolo.enabled}
        toggleAriaLabel="トレモロを切替"
        toggleDisabled={controlsDisabled}
        onToggle={() =>
          onUpdateFx({
            fxEnabled: fx.fxEnabled || !tremolo.enabled,
            tremolo: { enabled: !tremolo.enabled },
          })
        }
      >
        <div className={styles.ampModeRow}>
          <select
            className={styles.select}
            value={tremolo.waveform}
            disabled={controlsDisabled}
            aria-label="トレモロ波形"
            onChange={(e) =>
              onUpdateFx({ tremolo: { waveform: e.target.value as TremoloWaveform } })
            }
          >
            {TREMOLO_WAVEFORM_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <select
            className={styles.select}
            value={tremolo.syncDivision}
            disabled={controlsDisabled}
            aria-label="トレモロ BPM 同期"
            onChange={(e) =>
              onUpdateFx({ tremolo: { syncDivision: e.target.value as FxSyncDivision } })
            }
          >
            {SYNC_DIVISION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sync: {opt.label}
              </option>
            ))}
          </select>
        </div>
        <ParamControl label="Rate" value={tremolo.rateHz} sliderMin={0.2} sliderMax={20} step={0.1} unit="Hz" ariaLabel="Tremolo Rate" disabled={controlsDisabled} muted={tremolo.syncDivision !== 'free'} onChange={(rateHz) => onUpdateFx({ tremolo: { syncDivision: 'free', rateHz } })} />
        <ParamControl label="Depth" value={tremolo.depth} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Tremolo Depth" disabled={controlsDisabled} onChange={(depth) => onUpdateFx({ tremolo: { depth } })} />
        <ParamControl label="Stereo" value={tremolo.stereoPhaseDeg} sliderMin={0} sliderMax={180} step={5} unit="deg" ariaLabel="Tremolo Stereo Phase" disabled={controlsDisabled} onChange={(stereoPhaseDeg) => onUpdateFx({ tremolo: { stereoPhaseDeg } })} />
      </FxModuleCard>
    </>
  )
}
