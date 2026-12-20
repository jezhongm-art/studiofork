import { AudioLines, SlidersHorizontal } from 'lucide-react'
import { AUTOPITCH_NOTE_NAMES } from '../../../domain/autoPitchDsp.ts'
import {
  isTrackFxNeutral,
  resolveTrackAmpParams,
  resolveTrackAutoPitchParams,
  resolveTrackCompressorParams,
  resolveTrackEqParams,
} from '../../../domain/fx.ts'
import { useProjects } from '../../../state/projectsContext.ts'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import type { AutoPitchScale, AutoPitchTrackStatus } from '../../../types/studio.ts'
import styles from './FxAutoPitchPanel.module.css'

const SCALE_OPTIONS: readonly { readonly value: AutoPitchScale; readonly label: string }[] = [
  { value: 'chromatic', label: 'Chromatic' },
  { value: 'major', label: 'Major' },
  { value: 'minor', label: 'Minor' },
  { value: 'minor_pentatonic', label: 'Minor Pentatonic' },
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

export function FxAutoPitchPanel() {
  const { updateTrackFx, isReadOnly } = useProjects()
  const { project, ui, autoPitchStatusByTrack, resumeAudio } = useStudioSession()

  const selectedTrack =
    project.tracks.find((track) => track.id === ui.selectedTrackId) ?? project.tracks[0] ?? null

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

  const updateFxWithResume = (patch: Parameters<typeof updateTrackFx>[2]) => {
    void resumeAudio()
    updateTrackFx(project.id, selectedTrack.id, patch)
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <SlidersHorizontal size={15} aria-hidden="true" className={styles.icon} />
          <span className={styles.title}>FX・AutoPitch</span>
          <span className={styles.trackBadge}>
            <span
              className={styles.trackDot}
              style={{ backgroundColor: selectedTrack.color }}
              aria-hidden="true"
            />
            <span className={styles.trackName}>{selectedTrack.name}</span>
          </span>
        </div>
        <div className={styles.headerRight}>
          <span className={styles.neutralNote}>
            {isNeutral ? 'バイパス（DSP負荷 0）' : 'DSP 稼働中'}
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

      <div className={styles.grid}>
        {/* 3-Band EQ */}
        <section
          className={`${styles.moduleCard} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
          aria-label="3バンド EQ"
        >
          <div className={styles.moduleHeader}>
            <span className={styles.moduleTitle}>3-Band EQ</span>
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
          <label className={styles.sliderRow}>
            <span className={styles.sliderLabel}>Low 120Hz</span>
            <input
              type="range"
              min={-24}
              max={24}
              step={0.5}
              value={eq.lowDb}
              disabled={controlsDisabled}
              className={styles.range}
              aria-label="EQ Low ゲイン"
              onChange={(e) =>
                updateFxWithResume({
                  eq: { lowDb: Number(e.target.value) },
                })
              }
            />
            <span className={`${styles.sliderValue} tabular-nums`}>
              {eq.lowDb > 0 ? `+${eq.lowDb.toFixed(1)}` : eq.lowDb.toFixed(1)}dB
            </span>
          </label>
          <label className={styles.sliderRow}>
            <span className={styles.sliderLabel}>Mid 1kHz</span>
            <input
              type="range"
              min={-24}
              max={24}
              step={0.5}
              value={eq.midDb}
              disabled={controlsDisabled}
              className={styles.range}
              aria-label="EQ Mid ゲイン"
              onChange={(e) =>
                updateFxWithResume({
                  eq: { midDb: Number(e.target.value) },
                })
              }
            />
            <span className={`${styles.sliderValue} tabular-nums`}>
              {eq.midDb > 0 ? `+${eq.midDb.toFixed(1)}` : eq.midDb.toFixed(1)}dB
            </span>
          </label>
          <label className={styles.sliderRow}>
            <span className={styles.sliderLabel}>High 6kHz</span>
            <input
              type="range"
              min={-24}
              max={24}
              step={0.5}
              value={eq.highDb}
              disabled={controlsDisabled}
              className={styles.range}
              aria-label="EQ High ゲイン"
              onChange={(e) =>
                updateFxWithResume({
                  eq: { highDb: Number(e.target.value) },
                })
              }
            />
            <span className={`${styles.sliderValue} tabular-nums`}>
              {eq.highDb > 0 ? `+${eq.highDb.toFixed(1)}` : eq.highDb.toFixed(1)}dB
            </span>
          </label>
        </section>

        {/* Compressor */}
        <section
          className={`${styles.moduleCard} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
          aria-label="コンプレッサー"
        >
          <div className={styles.moduleHeader}>
            <span className={styles.moduleTitle}>Compressor</span>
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
          <label className={styles.sliderRow}>
            <span className={styles.sliderLabel}>Threshold</span>
            <input
              type="range"
              min={-60}
              max={0}
              step={1}
              value={comp.thresholdDb}
              disabled={controlsDisabled}
              className={styles.range}
              aria-label="コンプレッサー Threshold"
              onChange={(e) =>
                updateFxWithResume({
                  compressor: { thresholdDb: Number(e.target.value) },
                })
              }
            />
            <span className={`${styles.sliderValue} tabular-nums`}>{comp.thresholdDb}dB</span>
          </label>
          <label className={styles.sliderRow}>
            <span className={styles.sliderLabel}>Ratio</span>
            <input
              type="range"
              min={1}
              max={20}
              step={0.5}
              value={comp.ratio}
              disabled={controlsDisabled}
              className={styles.range}
              aria-label="コンプレッサー Ratio"
              onChange={(e) =>
                updateFxWithResume({
                  compressor: { ratio: Number(e.target.value) },
                })
              }
            />
            <span className={`${styles.sliderValue} tabular-nums`}>{comp.ratio.toFixed(1)}:1</span>
          </label>
          <p className={styles.moduleHint}>Knee 6dB / Attack 5ms / Release 150ms 固定</p>
        </section>

        {/* Guitar Amp */}
        <section
          className={`${styles.moduleCard} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
          aria-label="ギターアンプ"
        >
          <div className={styles.moduleHeader}>
            <span className={styles.moduleTitle}>Guitar Amp</span>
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
          <label className={styles.sliderRow}>
            <span className={styles.sliderLabel}>Drive</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={amp.drive}
              disabled={controlsDisabled}
              className={styles.range}
              aria-label="ギターアンプ Drive"
              onChange={(e) =>
                updateFxWithResume({
                  amp: { drive: Number(e.target.value) },
                })
              }
            />
            <span className={`${styles.sliderValue} tabular-nums`}>{amp.drive}%</span>
          </label>
          <label className={styles.sliderRow}>
            <span className={styles.sliderLabel}>Tone</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={amp.tone}
              disabled={controlsDisabled}
              className={styles.range}
              aria-label="ギターアンプ Tone"
              onChange={(e) =>
                updateFxWithResume({
                  amp: { tone: Number(e.target.value) },
                })
              }
            />
            <span className={`${styles.sliderValue} tabular-nums`}>{amp.tone}%</span>
          </label>
          <p className={styles.moduleHint}>Pre-Gain / 非対称 2x / Cab 500Hz–10kHz</p>
        </section>

        {/* AutoPitch */}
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
              Audio トラック専用機能です（ボーカル・単音楽器向け／90 秒以内のオーディオクリップに対応）。
            </p>
          ) : (
            <>
              <div className={styles.apSelectRow}>
                <label className={styles.apField}>
                  <span className={styles.sliderLabel}>Key</span>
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
                  <span className={styles.sliderLabel}>Scale</span>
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

              <label className={styles.sliderRow}>
                <span className={styles.sliderLabel}>Amount</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={autoPitch.amount}
                  disabled={controlsDisabled}
                  className={styles.range}
                  aria-label="AutoPitch 補正強度"
                  onChange={(e) =>
                    updateFxWithResume({
                      autoPitch: { amount: Number(e.target.value) },
                    })
                  }
                />
                <span className={`${styles.sliderValue} tabular-nums`}>
                  {autoPitch.amount >= 90 ? `${autoPitch.amount}% HT` : `${autoPitch.amount}%`}
                </span>
              </label>

              <p className={styles.moduleHint}>
                ボーカル・単音楽器向け / 90 秒以内のオーディオクリップに対応
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
