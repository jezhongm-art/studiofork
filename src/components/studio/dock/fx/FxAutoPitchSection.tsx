import { AudioLines } from 'lucide-react'
import { AUTOPITCH_NOTE_NAMES } from '../../../../domain/autoPitchDsp.ts'
import {
  DEFAULT_AUTOPITCH_PARAMS,
  resolveTrackAutoPitchParams,
  type TrackFxPatch,
} from '../../../../domain/fx.ts'
import type {
  AutoPitchScale,
  AutoPitchTrackStatus,
  TrackFxSummary,
} from '../../../../types/studio.ts'
import styles from '../FxAutoPitchPanel.module.css'
import { SCALE_OPTIONS } from '../fxPresets.ts'
import { FxModuleCard, ParamControl } from './FxControls.tsx'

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

export interface FxAutoPitchSectionProps {
  readonly fx: TrackFxSummary
  readonly isAudioTrack: boolean
  readonly apStatus: AutoPitchTrackStatus | undefined
  readonly controlsDisabled: boolean
  readonly onUpdateFx: (patch: TrackFxPatch) => void
}

export function FxAutoPitchSection({
  fx,
  isAudioTrack,
  apStatus,
  controlsDisabled,
  onUpdateFx,
}: FxAutoPitchSectionProps) {
  const autoPitch = resolveTrackAutoPitchParams(fx)
  const apStatusLabel = formatAutoPitchStatus(apStatus, fx.autoPitchEnabled)

  return (
    <FxModuleCard
      accent="purple"
      ariaLabel="AutoPitch 音程補正"
      title={
        <>
          <AudioLines size={13} aria-hidden="true" />
          <span>AutoPitch</span>
        </>
      }
      titleClassName={styles.moduleTitleWithIcon}
      actionsClassName={styles.apHeaderActions}
      disabledCard={!isAudioTrack}
      headerExtra={
        isAudioTrack ? (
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
        ) : null
      }
      resetTitle="AutoPitch を初期化"
      resetAriaLabel="AutoPitch を初期化"
      resetDisabled={controlsDisabled || !isAudioTrack}
      onReset={() =>
        onUpdateFx({
          autoPitch: { ...DEFAULT_AUTOPITCH_PARAMS },
        })
      }
      enabled={isAudioTrack && fx.autoPitchEnabled}
      toggleAriaLabel="AutoPitch を切替"
      toggleDisabled={controlsDisabled || !isAudioTrack}
      onToggle={() => onUpdateFx({ autoPitchEnabled: !fx.autoPitchEnabled })}
    >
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
                  onUpdateFx({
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
                  onUpdateFx({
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
            onChange={(amount) => onUpdateFx({ autoPitch: { amount } })}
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
              onUpdateFx({ autoPitch: { pitchShiftSemitones } })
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
            onChange={(mix) => onUpdateFx({ autoPitch: { mix } })}
          />

          <label className={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={autoPitch.bypassDurationLimit}
              disabled={controlsDisabled}
              data-testid="ap-bypass-limit-toggle"
              onChange={(e) =>
                onUpdateFx({
                  autoPitch: { bypassDurationLimit: e.target.checked },
                })
              }
            />
            <span>90 秒を超えるクリップにも適用</span>
          </label>
        </>
      )}
    </FxModuleCard>
  )
}
