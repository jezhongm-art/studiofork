import { RotateCcw } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import styles from '../FxAutoPitchPanel.module.css'

export interface ParamControlProps {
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

export function ParamControl({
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
        style={{
          ['--fill' as string]: `${(100 * (clampedSliderValue - sliderMin)) / Math.max(1e-6, sliderMax - sliderMin)}%`,
        }}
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

export type FxCardAccent = 'cyan' | 'mint' | 'amber' | 'purple'

const ACCENT_CLASS: Record<FxCardAccent, string> = {
  cyan: styles.accentCyan,
  mint: styles.accentMint,
  amber: styles.accentAmber,
  purple: styles.accentPurple,
}

export interface FxModuleCardProps {
  readonly accent: FxCardAccent
  readonly ariaLabel: string
  readonly title: ReactNode
  readonly titleClassName?: string
  readonly actionsClassName?: string
  readonly bypassed?: boolean
  readonly disabledCard?: boolean
  readonly wide?: boolean
  readonly headerExtra?: ReactNode
  readonly resetTitle?: string
  readonly resetAriaLabel: string
  readonly resetDisabled: boolean
  readonly onReset: () => void
  readonly enabled: boolean
  readonly toggleAriaLabel: string
  readonly toggleDisabled: boolean
  readonly onToggle: () => void
  readonly children: ReactNode
}

export function FxModuleCard({
  accent,
  ariaLabel,
  title,
  titleClassName = styles.moduleTitle,
  actionsClassName = styles.moduleHeaderActions,
  bypassed = false,
  disabledCard = false,
  wide = false,
  headerExtra,
  resetTitle,
  resetAriaLabel,
  resetDisabled,
  onReset,
  enabled,
  toggleAriaLabel,
  toggleDisabled,
  onToggle,
  children,
}: FxModuleCardProps) {
  const cardClasses = [
    styles.moduleCard,
    ACCENT_CLASS[accent],
    wide ? styles.wideCard : '',
    bypassed ? styles.moduleBypassed : '',
    disabledCard ? styles.moduleDisabled : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <section className={cardClasses} aria-label={ariaLabel}>
      <div className={styles.moduleHeader}>
        <h2 className={titleClassName}>{title}</h2>
        <div className={actionsClassName}>
          {headerExtra}
          <button
            type="button"
            className={styles.resetBtn}
            disabled={resetDisabled}
            title={resetTitle}
            aria-label={resetAriaLabel}
            onClick={onReset}
          >
            <RotateCcw size={11} aria-hidden="true" />
            <span>初期化</span>
          </button>
          <button
            type="button"
            className={`${styles.moduleToggle} ${enabled ? styles.moduleToggleOn : ''}`}
            aria-pressed={enabled}
            aria-label={toggleAriaLabel}
            disabled={toggleDisabled}
            onClick={onToggle}
          >
            {enabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
      {children}
    </section>
  )
}
