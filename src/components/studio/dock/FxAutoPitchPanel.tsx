import {
  AudioLines,
  AudioWaveform,
  ChevronDown,
  ChevronUp,
  Clock,
  Gauge,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Speaker,
  Trash2,
  Upload,
  Waves,
} from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { ModalFrame } from '../../modals/ModalFrame.tsx'
import { AUTOPITCH_NOTE_NAMES } from '../../../domain/autoPitchDsp.ts'
import {
  MAX_IR_DURATION_SEC,
  sanitizeCustomAssetName,
  validateCustomIrFile,
  validateNamModelJson,
} from '../../../domain/fxCustomAsset.ts'
import {
  DEFAULT_AMP_PARAMS,
  DEFAULT_AUTOPITCH_PARAMS,
  DEFAULT_COMP_PARAMS,
  DEFAULT_EQ_PARAMS,
  isAmpActive,
  isCompressorActive,
  isEqActive,
  isTrackFxNeutral,
  resolveTrackAmpParams,
  resolveTrackAutoPitchParams,
  resolveTrackCompressorParams,
  resolveTrackEqParams,
  type TrackFxPatch,
} from '../../../domain/fx.ts'
import {
  AMP_MODEL_PROFILES,
  DEFAULT_AUTO_WAH_PARAMS,
  DEFAULT_CHORUS_PARAMS,
  DEFAULT_DELAY_PARAMS,
  DEFAULT_FLANGER_PARAMS,
  DEFAULT_NOISE_GATE_PARAMS,
  DEFAULT_PHASER_PARAMS,
  DEFAULT_REVERB_PARAMS,
  DEFAULT_TREMOLO_PARAMS,
  isAutoWahActive,
  isChorusActive,
  isDelayActive,
  isFlangerActive,
  isNoiseGateActive,
  isPhaserActive,
  isReverbActive,
  isTremoloActive,
  resolveTrackAutoWahParams,
  resolveTrackChorusParams,
  resolveTrackDelayParams,
  resolveTrackFlangerParams,
  resolveTrackNoiseGateParams,
  resolveTrackPhaserParams,
  resolveTrackReverbParams,
  resolveTrackTremoloParams,
} from '../../../domain/fxExtended.ts'
import {
  createFxAssetId,
  deleteFxAsset,
  listFxAssets,
  putFxAsset,
  type FxCustomAssetRecord,
} from '../../../storage/fxAssetStore.ts'
import { useProjects } from '../../../state/projectsContext.ts'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import type {
  AmpDistortionMode,
  AmpModel,
  AutoPitchScale,
  AutoPitchTrackStatus,
  CabinetModel,
  FxCategory,
  FxSyncDivision,
  NamTrackStatus,
  PhaserStages,
  ReverbMode,
  TremoloWaveform,
} from '../../../types/studio.ts'
import styles from './FxAutoPitchPanel.module.css'
import {
  AMP_MODEL_OPTIONS,
  AMP_MODE_OPTIONS,
  CABINET_MODEL_OPTIONS,
  FX_PRESETS,
  PHASER_STAGE_OPTIONS,
  REVERB_MODE_OPTIONS,
  SCALE_OPTIONS,
  SYNC_DIVISION_OPTIONS,
  TREMOLO_WAVEFORM_OPTIONS,
} from './fxPresets.ts'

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

function formatNamStatus(
  status: NamTrackStatus | undefined,
  namModelId: string | null,
  ampActive: boolean,
): { readonly label: string; readonly tone: 'ok' | 'warn' | 'muted' } {
  if (!namModelId) {
    return { label: '未選択（内蔵 Plexi 代替）', tone: 'muted' }
  }
  if (!ampActive) {
    return { label: '待機中（Amp OFF）', tone: 'muted' }
  }
  switch (status) {
    case 'active':
      return { label: 'NAM 稼働中', tone: 'ok' }
    case 'loading':
      return { label: '読込中...', tone: 'muted' }
    case 'error':
      return { label: '読込エラー（内蔵 Plexi 代替）', tone: 'warn' }
    case 'fallback':
      return { label: '未選択（内蔵 Plexi 代替）', tone: 'muted' }
    default:
      return { label: '読込中...', tone: 'muted' }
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

export function FxAutoPitchPanel() {
  const { updateTrackFx, isReadOnly } = useProjects()
  const {
    project,
    transport,
    ui,
    autoPitchStatusByTrack,
    namStatusByTrack,
    getCompressorReduction,
    resumeAudio,
    setActiveFxCategory,
  } = useStudioSession()

  const transportSnapshot = useSyncExternalStore(
    transport.subscribe,
    transport.getSnapshot,
    transport.getSnapshot,
  )

  const activeCategory = ui.activeFxCategory
  const [presetsExpanded, setPresetsExpanded] = useState(false)
  const [namAssets, setNamAssets] = useState<readonly FxCustomAssetRecord[]>([])
  const [irAssets, setIrAssets] = useState<readonly FxCustomAssetRecord[]>([])
  const [namError, setNamError] = useState<string | null>(null)
  const [irError, setIrError] = useState<string | null>(null)
  const [namImporting, setNamImporting] = useState(false)
  const [irImporting, setIrImporting] = useState(false)
  const [pendingAssetDelete, setPendingAssetDelete] = useState<{
    readonly kind: 'nam' | 'ir'
    readonly id: string
    readonly name: string
  } | null>(null)
  const namInputRef = useRef<HTMLInputElement>(null)
  const irInputRef = useRef<HTMLInputElement>(null)
  const tabRefs = useRef<Partial<Record<FxCategory, HTMLButtonElement | null>>>({})
  const grFillRef = useRef<HTMLDivElement>(null)
  const grTextRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let active = true
    void listFxAssets().then((records) => {
      if (!active) return
      setNamAssets(records.filter((r) => r.kind === 'nam'))
      setIrAssets(records.filter((r) => r.kind === 'ir'))
    })
    return () => {
      active = false
    }
  }, [])

  const selectedTrack =
    project.tracks.find((track) => track.id === ui.selectedTrackId) ?? project.tracks[0] ?? null

  const compMeterActive = Boolean(
    activeCategory === 'dynamics' &&
      selectedTrack &&
      selectedTrack.fx.fxEnabled &&
      selectedTrack.fx.compressor?.enabled &&
      (transportSnapshot.isPlaying || selectedTrack.monitorEnabled === true),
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
  const noiseGate = resolveTrackNoiseGateParams(fx)
  const autoWah = resolveTrackAutoWahParams(fx)
  const chorus = resolveTrackChorusParams(fx)
  const flanger = resolveTrackFlangerParams(fx)
  const phaser = resolveTrackPhaserParams(fx)
  const tremolo = resolveTrackTremoloParams(fx)
  const delay = resolveTrackDelayParams(fx)
  const reverb = resolveTrackReverbParams(fx)

  const isNeutral = isTrackFxNeutral(fx)
  const isAudioTrack = selectedTrack.kind === 'audio'
  const apStatus = autoPitchStatusByTrack[selectedTrack.id]
  const apStatusLabel = formatAutoPitchStatus(apStatus, fx.autoPitchEnabled)
  const controlsDisabled = isReadOnly

  const dynamicsCount =
    (isNoiseGateActive(fx) ? 1 : 0) + (isCompressorActive(fx) ? 1 : 0) + (isEqActive(fx) ? 1 : 0)
  const ampCount = isAmpActive(fx) ? 1 : 0
  const modCount =
    (isAutoWahActive(fx) ? 1 : 0) +
    (isChorusActive(fx) ? 1 : 0) +
    (isFlangerActive(fx) ? 1 : 0) +
    (isPhaserActive(fx) ? 1 : 0) +
    (isTremoloActive(fx) ? 1 : 0)
  const spaceCount = (isDelayActive(fx) ? 1 : 0) + (isReverbActive(fx) ? 1 : 0)
  const apCount = isAudioTrack && fx.autoPitchEnabled ? 1 : 0

  const categories: readonly {
    readonly id: FxCategory
    readonly label: string
    readonly count: number
  }[] = [
    { id: 'dynamics', label: 'Dynamics & EQ', count: dynamicsCount },
    { id: 'amp', label: 'Amp & Cab', count: ampCount },
    { id: 'modulation', label: 'Modulation', count: modCount },
    { id: 'space', label: 'Space', count: spaceCount },
    { id: 'autopitch', label: 'AutoPitch', count: apCount },
  ]

  const updateFxWithResume = (patch: TrackFxPatch) => {
    void resumeAudio()
    updateTrackFx(project.id, selectedTrack.id, patch)
  }

  const handleNamFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || controlsDisabled) return
    setNamError(null)
    setNamImporting(true)
    try {
      const buf = await file.arrayBuffer()
      const validation = validateNamModelJson(new Uint8Array(buf))
      if (!validation.ok) {
        setNamError(validation.error)
        return
      }
      const id = createFxAssetId('nam')
      const name = sanitizeCustomAssetName(file.name)
      const record: FxCustomAssetRecord = {
        id,
        kind: 'nam',
        name,
        data: buf,
        byteLength: buf.byteLength,
        createdAt: Date.now(),
      }
      await putFxAsset(record)
      setNamAssets((prev) => [record, ...prev])
      updateFxWithResume({
        fxEnabled: true,
        amp: {
          enabled: true,
          ampModel: 'nam_custom',
          namModelId: id,
          namModelName: name,
        },
      })
    } catch {
      setNamError('.nam ファイルの保存に失敗しました。')
    } finally {
      setNamImporting(false)
    }
  }

  const handleDeleteSelectedNam = async (targetId: string) => {
    if (!targetId || controlsDisabled) return
    setNamError(null)
    await deleteFxAsset(targetId)
    setNamAssets((prev) => prev.filter((item) => item.id !== targetId))
    if (amp.namModelId === targetId) {
      updateFxWithResume({
        amp: {
          namModelId: null,
          namModelName: null,
        },
      })
    }
  }

  const handleIrFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || controlsDisabled) return
    setIrError(null)
    setIrImporting(true)
    try {
      const buf = await file.arrayBuffer()
      const validation = validateCustomIrFile(new Uint8Array(buf), file.name)
      if (!validation.ok) {
        setIrError(validation.error)
        return
      }
      if (typeof OfflineAudioContext === 'function') {
        try {
          const probeCtx = new OfflineAudioContext(1, 1, 44100)
          const decoded = await probeCtx.decodeAudioData(buf.slice(0))
          if (decoded.duration > MAX_IR_DURATION_SEC) {
            setIrError(`IR の長さ上限（${MAX_IR_DURATION_SEC.toFixed(1)} 秒）を超えています。`)
            return
          }
        } catch {
          setIrError('WAV IR のデコードに失敗しました。非破損の PCM WAV を選択してください。')
          return
        }
      }
      const id = createFxAssetId('ir')
      const name = sanitizeCustomAssetName(file.name)
      const record: FxCustomAssetRecord = {
        id,
        kind: 'ir',
        name,
        data: buf,
        byteLength: buf.byteLength,
        createdAt: Date.now(),
      }
      await putFxAsset(record)
      setIrAssets((prev) => [record, ...prev])
      updateFxWithResume({
        fxEnabled: true,
        amp: {
          enabled: true,
          cabinetModel: 'custom_ir',
          cabSimEnabled: true,
          customIrId: id,
          customIrName: name,
        },
      })
    } catch {
      setIrError('IR ファイルの保存に失敗しました。')
    } finally {
      setIrImporting(false)
    }
  }

  const handleDeleteSelectedIr = async (targetId: string) => {
    if (!targetId || controlsDisabled) return
    setIrError(null)
    await deleteFxAsset(targetId)
    setIrAssets((prev) => prev.filter((item) => item.id !== targetId))
    if (amp.customIrId === targetId) {
      updateFxWithResume({
        amp: {
          customIrId: null,
          customIrName: null,
        },
      })
    }
  }

  const handleConfirmAssetDelete = async () => {
    if (!pendingAssetDelete) return
    const target = pendingAssetDelete
    setPendingAssetDelete(null)
    if (target.kind === 'nam') {
      await handleDeleteSelectedNam(target.id)
    } else {
      await handleDeleteSelectedIr(target.id)
    }
  }

  const handleCategoryTabKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % categories.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + categories.length) % categories.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = categories.length - 1
    }
    if (nextIndex === null) {
      return
    }
    event.preventDefault()
    const nextCat = categories[nextIndex]
    setActiveFxCategory(nextCat.id)
    tabRefs.current[nextCat.id]?.focus()
  }

  const namStatusInfo = formatNamStatus(
    namStatusByTrack[selectedTrack.id],
    amp.namModelId,
    isAmpActive(fx),
  )
  const selectedIrExists = Boolean(
    amp.customIrId && irAssets.some((item) => item.id === amp.customIrId),
  )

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

        <div
          id="fx-preset-group"
          className={`${styles.presetGroup} ${presetsExpanded ? styles.presetGroupExpanded : ''}`}
          role="group"
          aria-label="FX プリセット"
          data-testid="fx-preset-group"
        >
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
          <button
            type="button"
            className={styles.presetToggleBtn}
            aria-expanded={presetsExpanded}
            aria-controls="fx-preset-group"
            data-testid="fx-preset-toggle-btn"
            onClick={() => setPresetsExpanded((prev) => !prev)}
          >
            <span>プリセット</span>
            {presetsExpanded ? (
              <ChevronUp size={14} aria-hidden="true" />
            ) : (
              <ChevronDown size={14} aria-hidden="true" />
            )}
          </button>
          <span className={styles.neutralNote} title="全エフェクトの状態（AutoPitch は独立）">
            <span className={styles.chainLabel}>FX Chain</span>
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

      <div className={styles.jumpBar} role="tablist" aria-label="エフェクトカテゴリ">
        {categories.map((cat, idx) => {
          const isSelected = activeCategory === cat.id
          return (
            <button
              key={cat.id}
              ref={(el) => {
                tabRefs.current[cat.id] = el
              }}
              id={`fx-tab-${cat.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`fx-panel-${cat.id}`}
              tabIndex={isSelected ? 0 : -1}
              className={`${styles.catBtn} ${isSelected ? styles.catBtnActive : ''}`}
              data-cat={cat.id}
              onClick={() => setActiveFxCategory(cat.id)}
              onKeyDown={(event) => handleCategoryTabKeyDown(event, idx)}
            >
              <span className={styles.catLabel}>{cat.label}</span>
              {cat.count > 0 && (
                <span className={`${styles.catBadge} tabular-nums`}>{cat.count}</span>
              )}
            </button>
          )
        })}
      </div>

      {categories.map((cat) =>
        cat.id === activeCategory ? null : (
          <div
            key={cat.id}
            id={`fx-panel-${cat.id}`}
            role="tabpanel"
            aria-labelledby={`fx-tab-${cat.id}`}
            hidden
          />
        ),
      )}

      <div
        id={`fx-panel-${activeCategory}`}
        role="tabpanel"
        aria-labelledby={`fx-tab-${activeCategory}`}
        className={styles.grid}
      >
        {activeCategory === 'dynamics' && (
          <>
            {/* Noise Gate */}
            <section
              className={`${styles.moduleCard} ${styles.accentCyan} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
              aria-label="ノイズゲート"
            >
              <div className={styles.moduleHeader}>
                <h2 className={styles.moduleTitle}>
                  <Shield size={16} aria-hidden="true" /> Noise Gate
                </h2>
                <div className={styles.moduleHeaderActions}>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    disabled={controlsDisabled}
                    aria-label="ノイズゲートを初期化"
                    onClick={() =>
                      updateFxWithResume({
                        noiseGate: { ...DEFAULT_NOISE_GATE_PARAMS, enabled: noiseGate.enabled },
                      })
                    }
                  >
                    <RotateCcw size={11} aria-hidden="true" />
                    <span>初期化</span>
                  </button>
                  <button
                    type="button"
                    className={`${styles.moduleToggle} ${noiseGate.enabled ? styles.moduleToggleOn : ''}`}
                    aria-pressed={noiseGate.enabled}
                    aria-label="ノイズゲートを切替"
                    disabled={controlsDisabled}
                    onClick={() =>
                      updateFxWithResume({
                        fxEnabled: fx.fxEnabled || !noiseGate.enabled,
                        noiseGate: { enabled: !noiseGate.enabled },
                      })
                    }
                  >
                    {noiseGate.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
              <ParamControl
                label="Threshold"
                value={noiseGate.thresholdDb}
                sliderMin={-80}
                sliderMax={0}
                step={0.5}
                unit="dB"
                ariaLabel="Noise Gate Threshold"
                disabled={controlsDisabled}
                onChange={(thresholdDb) => updateFxWithResume({ noiseGate: { thresholdDb } })}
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
                onChange={(attackMs) => updateFxWithResume({ noiseGate: { attackMs } })}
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
                onChange={(holdMs) => updateFxWithResume({ noiseGate: { holdMs } })}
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
                onChange={(releaseMs) => updateFxWithResume({ noiseGate: { releaseMs } })}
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
                onChange={(rangeDb) => updateFxWithResume({ noiseGate: { rangeDb } })}
              />
            </section>

            {/* Pro Compressor */}
            <section
              className={`${styles.moduleCard} ${styles.accentMint} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
              aria-label="プロ コンプレッサー"
            >
              <div className={styles.moduleHeader}>
                <h2 className={styles.moduleTitle}>
                  <Gauge size={16} aria-hidden="true" /> Compressor
                </h2>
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

            {/* Parametric 3-Band EQ + HPF/LPF */}
            <section
              className={`${styles.moduleCard} ${styles.accentCyan} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
              aria-label="パラメトリック 3バンド EQ"
            >
              <div className={styles.moduleHeader}>
                <h2 className={styles.moduleTitle}>
                  <AudioWaveform size={16} aria-hidden="true" /> 3-Band EQ
                </h2>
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
          </>
        )}

        {activeCategory === 'amp' && (
          <section
            className={`${styles.moduleCard} ${styles.accentAmber} ${styles.wideCard} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
            aria-label="アンプ・キャビネット IR"
          >
            <div className={styles.moduleHeader}>
              <h2 className={styles.moduleTitle}>
                <Speaker size={16} aria-hidden="true" /> Amp &amp; Cab IR
              </h2>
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

            <div className={styles.ampSelectGrid}>
              <label className={styles.apField}>
                <span className={styles.paramLabel}>Amp Model</span>
                <select
                  className={styles.select}
                  value={amp.ampModel ?? ''}
                  disabled={controlsDisabled}
                  aria-label="アンプモデル選択"
                  data-testid="amp-model-select"
                  onChange={(e) => {
                    const nextModel = e.target.value as AmpModel | ''
                    if (!nextModel) {
                      updateFxWithResume({ amp: { ampModel: undefined } })
                    } else {
                      const profile = AMP_MODEL_PROFILES[nextModel]
                      updateFxWithResume({
                        fxEnabled: fx.fxEnabled || true,
                        amp: {
                          enabled: true,
                          ampModel: nextModel,
                          cabinetModel: profile.defaultCabinet,
                          cabSimEnabled: profile.defaultCabinet !== 'off',
                        },
                      })
                    }
                  }}
                >
                  <option value="">Legacy ({amp.mode})</option>
                  {AMP_MODEL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className={styles.apField}>
                <span className={styles.paramLabel}>Cabinet IR</span>
                <select
                  className={styles.select}
                  value={amp.cabSimEnabled ? amp.cabinetModel : 'off'}
                  disabled={controlsDisabled}
                  aria-label="キャビネット IR 選択"
                  data-testid="amp-cab-select"
                  onChange={(e) => {
                    const cab = e.target.value as CabinetModel
                    updateFxWithResume({
                      amp: { cabinetModel: cab, cabSimEnabled: cab !== 'off' },
                    })
                  }}
                >
                  {CABINET_MODEL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              {!amp.ampModel && (
                <label className={styles.apField}>
                  <span className={styles.paramLabel}>Legacy Mode</span>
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
                </label>
              )}
            </div>

            {amp.ampModel === 'nam_custom' && (
              <div className={styles.customAssetBox} data-testid="nam-manager">
                <div className={styles.customAssetHeader}>
                  <span className={styles.paramLabel}>NAM モデル (.nam)</span>
                  <span
                    className={`${styles.assetStatus} ${
                      namStatusInfo.tone === 'ok'
                        ? styles.apProcessing
                        : namStatusInfo.tone === 'warn'
                          ? styles.apWarn
                          : ''
                    }`}
                    data-testid="nam-status"
                  >
                    {namStatusInfo.label}
                  </span>
                </div>
                <div className={styles.customAssetControls}>
                  <input
                    ref={namInputRef}
                    type="file"
                    accept=".nam,.json"
                    className={styles.hiddenFileInput}
                    disabled={controlsDisabled || namImporting}
                    onChange={(e) => void handleNamFileChange(e)}
                  />
                  <button
                    type="button"
                    className={styles.assetActionBtn}
                    disabled={controlsDisabled || namImporting}
                    onClick={() => namInputRef.current?.click()}
                  >
                    <Upload size={13} aria-hidden="true" />
                    <span>{namImporting ? '読込中...' : '.nam 読込'}</span>
                  </button>
                  <select
                    className={styles.select}
                    value={amp.namModelId ?? ''}
                    disabled={controlsDisabled}
                    aria-label="保存済み NAM モデル選択"
                    data-testid="nam-model-select"
                    onChange={(e) => {
                      const nextId = e.target.value || null
                      const found = namAssets.find((item) => item.id === nextId)
                      setNamError(null)
                      updateFxWithResume({
                        amp: {
                          namModelId: nextId,
                          namModelName: found?.name ?? null,
                        },
                      })
                    }}
                  >
                    <option value="">未選択（内蔵 Plexi 代替）</option>
                    {amp.namModelId && !namAssets.some((item) => item.id === amp.namModelId) && (
                      <option value={amp.namModelId}>
                        {amp.namModelName ?? 'ローカル未保存モデル'}（欠損）
                      </option>
                    )}
                    {namAssets.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={styles.assetDeleteBtn}
                    disabled={controlsDisabled || !amp.namModelId}
                    aria-label="選択中の NAM モデルを削除"
                    title="選択中の NAM モデルを削除"
                    onClick={() => {
                      if (!amp.namModelId) return
                      const found = namAssets.find((item) => item.id === amp.namModelId)
                      setPendingAssetDelete({
                        kind: 'nam',
                        id: amp.namModelId,
                        name: found?.name ?? amp.namModelName ?? 'NAM モデル',
                      })
                    }}
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
                {namError && (
                  <p className={styles.assetError} role="alert">
                    {namError}
                  </p>
                )}
                <p className={styles.assetHint}>
                  手元の .nam 実機キャプチャを読み込めます（ローカル保存）
                </p>
              </div>
            )}

            {amp.cabSimEnabled && amp.cabinetModel === 'custom_ir' && (
              <div className={styles.customAssetBox} data-testid="custom-ir-manager">
                <div className={styles.customAssetHeader}>
                  <span className={styles.paramLabel}>カスタム IR (.wav)</span>
                  <span
                    className={`${styles.assetStatus} ${
                      selectedIrExists
                        ? styles.apProcessing
                        : amp.customIrId
                          ? styles.apWarn
                          : ''
                    }`}
                    data-testid="custom-ir-status"
                  >
                    {selectedIrExists
                      ? `適用中: ${amp.customIrName ?? 'Custom IR'}`
                      : amp.customIrId
                        ? 'ローカル未検出（内蔵 4x12 V30 代替）'
                        : '未選択（内蔵 4x12 V30 代替）'}
                  </span>
                </div>
                <div className={styles.customAssetControls}>
                  <input
                    ref={irInputRef}
                    type="file"
                    accept=".wav,audio/wav"
                    className={styles.hiddenFileInput}
                    disabled={controlsDisabled || irImporting}
                    onChange={(e) => void handleIrFileChange(e)}
                  />
                  <button
                    type="button"
                    className={styles.assetActionBtn}
                    disabled={controlsDisabled || irImporting}
                    onClick={() => irInputRef.current?.click()}
                  >
                    <Upload size={13} aria-hidden="true" />
                    <span>{irImporting ? '読込中...' : '.wav IR 読込'}</span>
                  </button>
                  <select
                    className={styles.select}
                    value={amp.customIrId ?? ''}
                    disabled={controlsDisabled}
                    aria-label="保存済みカスタム IR 選択"
                    data-testid="custom-ir-select"
                    onChange={(e) => {
                      const nextId = e.target.value || null
                      const found = irAssets.find((item) => item.id === nextId)
                      setIrError(null)
                      updateFxWithResume({
                        amp: {
                          customIrId: nextId,
                          customIrName: found?.name ?? null,
                        },
                      })
                    }}
                  >
                    <option value="">未選択（内蔵 4x12 V30 代替）</option>
                    {amp.customIrId && !selectedIrExists && (
                      <option value={amp.customIrId}>
                        {amp.customIrName ?? 'ローカル未保存 IR'}（欠損）
                      </option>
                    )}
                    {irAssets.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={styles.assetDeleteBtn}
                    disabled={controlsDisabled || !amp.customIrId}
                    aria-label="選択中のカスタム IR を削除"
                    title="選択中のカスタム IR を削除"
                    onClick={() => {
                      if (!amp.customIrId) return
                      const found = irAssets.find((item) => item.id === amp.customIrId)
                      setPendingAssetDelete({
                        kind: 'ir',
                        id: amp.customIrId,
                        name: found?.name ?? amp.customIrName ?? 'カスタム IR',
                      })
                    }}
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
                {irError && (
                  <p className={styles.assetError} role="alert">
                    {irError}
                  </p>
                )}
              </div>
            )}

            <div className={styles.twoColParams}>
              <div>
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
                  label="Bass"
                  value={amp.bassDb}
                  sliderMin={-15}
                  sliderMax={15}
                  step={0.5}
                  unit="dB"
                  ariaLabel="アンプ Bass"
                  disabled={controlsDisabled}
                  onChange={(bassDb) => updateFxWithResume({ amp: { bassDb } })}
                />
                <ParamControl
                  label="Mid"
                  value={amp.midDb}
                  sliderMin={-15}
                  sliderMax={15}
                  step={0.5}
                  unit="dB"
                  ariaLabel="アンプ Mid"
                  disabled={controlsDisabled}
                  onChange={(midDb) => updateFxWithResume({ amp: { midDb } })}
                />
                <ParamControl
                  label="Treble"
                  value={amp.trebleDb}
                  sliderMin={-15}
                  sliderMax={15}
                  step={0.5}
                  unit="dB"
                  ariaLabel="アンプ Treble"
                  disabled={controlsDisabled}
                  onChange={(trebleDb) => updateFxWithResume({ amp: { trebleDb } })}
                />
              </div>
              <div>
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
              </div>
            </div>
            <p className={styles.moduleHint}>
              8 機種アンプモデル＋3 バンドトーンスタック＋実機スピーカー IR。Drive は 300% 超も直接数値入力可能です。
            </p>
          </section>
        )}

        {activeCategory === 'modulation' && (
          <>
            {/* Auto-Wah */}
            <section
              className={`${styles.moduleCard} ${styles.accentMint} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
              aria-label="オートワウ"
            >
              <div className={styles.moduleHeader}>
                <h2 className={styles.moduleTitle}>
                  <Waves size={16} aria-hidden="true" /> Auto-Wah
                </h2>
                <div className={styles.moduleHeaderActions}>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    disabled={controlsDisabled}
                    aria-label="オートワウを初期化"
                    onClick={() =>
                      updateFxWithResume({
                        autoWah: { ...DEFAULT_AUTO_WAH_PARAMS, enabled: autoWah.enabled },
                      })
                    }
                  >
                    <RotateCcw size={11} aria-hidden="true" />
                    <span>初期化</span>
                  </button>
                  <button
                    type="button"
                    className={`${styles.moduleToggle} ${autoWah.enabled ? styles.moduleToggleOn : ''}`}
                    aria-pressed={autoWah.enabled}
                    aria-label="オートワウを切替"
                    disabled={controlsDisabled}
                    onClick={() =>
                      updateFxWithResume({
                        fxEnabled: fx.fxEnabled || !autoWah.enabled,
                        autoWah: { enabled: !autoWah.enabled },
                      })
                    }
                  >
                    {autoWah.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
              <ParamControl label="Sens" value={autoWah.sensitivity} sliderMin={0} sliderMax={200} step={1} unit="%" ariaLabel="Auto-Wah Sensitivity" disabled={controlsDisabled} onChange={(sensitivity) => updateFxWithResume({ autoWah: { sensitivity } })} />
              <ParamControl label="Base" value={autoWah.baseHz} sliderMin={80} sliderMax={2000} step={10} unit="Hz" ariaLabel="Auto-Wah Base Hz" disabled={controlsDisabled} onChange={(baseHz) => updateFxWithResume({ autoWah: { baseHz } })} />
              <ParamControl label="Max" value={autoWah.maxHz} sliderMin={400} sliderMax={8000} step={50} unit="Hz" ariaLabel="Auto-Wah Max Hz" disabled={controlsDisabled} onChange={(maxHz) => updateFxWithResume({ autoWah: { maxHz } })} />
              <ParamControl label="Q" value={autoWah.q} sliderMin={0.5} sliderMax={15} step={0.1} unit="Q" ariaLabel="Auto-Wah Q" disabled={controlsDisabled} onChange={(q) => updateFxWithResume({ autoWah: { q } })} />
              <ParamControl label="Attack" value={autoWah.attackMs} sliderMin={1} sliderMax={100} step={1} unit="ms" ariaLabel="Auto-Wah Attack" disabled={controlsDisabled} onChange={(attackMs) => updateFxWithResume({ autoWah: { attackMs } })} />
              <ParamControl label="Release" value={autoWah.releaseMs} sliderMin={10} sliderMax={600} step={5} unit="ms" ariaLabel="Auto-Wah Release" disabled={controlsDisabled} onChange={(releaseMs) => updateFxWithResume({ autoWah: { releaseMs } })} />
              <ParamControl label="Mix" value={autoWah.mix} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Auto-Wah Mix" disabled={controlsDisabled} onChange={(mix) => updateFxWithResume({ autoWah: { mix } })} />
            </section>

            {/* Chorus */}
            <section
              className={`${styles.moduleCard} ${styles.accentCyan} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
              aria-label="コーラス"
            >
              <div className={styles.moduleHeader}>
                <h2 className={styles.moduleTitle}>
                  <Waves size={16} aria-hidden="true" /> Chorus
                </h2>
                <div className={styles.moduleHeaderActions}>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    disabled={controlsDisabled}
                    aria-label="コーラスを初期化"
                    onClick={() =>
                      updateFxWithResume({
                        chorus: { ...DEFAULT_CHORUS_PARAMS, enabled: chorus.enabled },
                      })
                    }
                  >
                    <RotateCcw size={11} aria-hidden="true" />
                    <span>初期化</span>
                  </button>
                  <button
                    type="button"
                    className={`${styles.moduleToggle} ${chorus.enabled ? styles.moduleToggleOn : ''}`}
                    aria-pressed={chorus.enabled}
                    aria-label="コーラスを切替"
                    disabled={controlsDisabled}
                    onClick={() =>
                      updateFxWithResume({
                        fxEnabled: fx.fxEnabled || !chorus.enabled,
                        chorus: { enabled: !chorus.enabled },
                      })
                    }
                  >
                    {chorus.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
              <ParamControl label="Rate" value={chorus.rateHz} sliderMin={0.05} sliderMax={8} step={0.05} unit="Hz" ariaLabel="Chorus Rate" disabled={controlsDisabled} onChange={(rateHz) => updateFxWithResume({ chorus: { rateHz } })} />
              <ParamControl label="Depth" value={chorus.depthMs} sliderMin={0} sliderMax={15} step={0.1} unit="ms" ariaLabel="Chorus Depth" disabled={controlsDisabled} onChange={(depthMs) => updateFxWithResume({ chorus: { depthMs } })} />
              <ParamControl label="Delay" value={chorus.delayMs} sliderMin={4} sliderMax={35} step={0.5} unit="ms" ariaLabel="Chorus Delay" disabled={controlsDisabled} onChange={(delayMs) => updateFxWithResume({ chorus: { delayMs } })} />
              <ParamControl label="Mix" value={chorus.mix} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Chorus Mix" disabled={controlsDisabled} onChange={(mix) => updateFxWithResume({ chorus: { mix } })} />
            </section>

            {/* Flanger */}
            <section
              className={`${styles.moduleCard} ${styles.accentCyan} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
              aria-label="フランジャー"
            >
              <div className={styles.moduleHeader}>
                <h2 className={styles.moduleTitle}>
                  <Waves size={16} aria-hidden="true" /> Flanger
                </h2>
                <div className={styles.moduleHeaderActions}>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    disabled={controlsDisabled}
                    aria-label="フランジャーを初期化"
                    onClick={() =>
                      updateFxWithResume({
                        flanger: { ...DEFAULT_FLANGER_PARAMS, enabled: flanger.enabled },
                      })
                    }
                  >
                    <RotateCcw size={11} aria-hidden="true" />
                    <span>初期化</span>
                  </button>
                  <button
                    type="button"
                    className={`${styles.moduleToggle} ${flanger.enabled ? styles.moduleToggleOn : ''}`}
                    aria-pressed={flanger.enabled}
                    aria-label="フランジャーを切替"
                    disabled={controlsDisabled}
                    onClick={() =>
                      updateFxWithResume({
                        fxEnabled: fx.fxEnabled || !flanger.enabled,
                        flanger: { enabled: !flanger.enabled },
                      })
                    }
                  >
                    {flanger.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
              <ParamControl label="Rate" value={flanger.rateHz} sliderMin={0.05} sliderMax={8} step={0.05} unit="Hz" ariaLabel="Flanger Rate" disabled={controlsDisabled} onChange={(rateHz) => updateFxWithResume({ flanger: { rateHz } })} />
              <ParamControl label="Depth" value={flanger.depthMs} sliderMin={0} sliderMax={8} step={0.1} unit="ms" ariaLabel="Flanger Depth" disabled={controlsDisabled} onChange={(depthMs) => updateFxWithResume({ flanger: { depthMs } })} />
              <ParamControl label="Delay" value={flanger.delayMs} sliderMin={0.5} sliderMax={12} step={0.1} unit="ms" ariaLabel="Flanger Delay" disabled={controlsDisabled} onChange={(delayMs) => updateFxWithResume({ flanger: { delayMs } })} />
              <ParamControl label="Feedback" value={flanger.feedback} sliderMin={-90} sliderMax={90} step={1} unit="%" ariaLabel="Flanger Feedback" disabled={controlsDisabled} onChange={(feedback) => updateFxWithResume({ flanger: { feedback } })} />
              <ParamControl label="Mix" value={flanger.mix} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Flanger Mix" disabled={controlsDisabled} onChange={(mix) => updateFxWithResume({ flanger: { mix } })} />
            </section>

            {/* Phaser */}
            <section
              className={`${styles.moduleCard} ${styles.accentPurple} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
              aria-label="フェイザー"
            >
              <div className={styles.moduleHeader}>
                <h2 className={styles.moduleTitle}>
                  <Waves size={16} aria-hidden="true" /> Phaser
                </h2>
                <div className={styles.moduleHeaderActions}>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    disabled={controlsDisabled}
                    aria-label="フェイザーを初期化"
                    onClick={() =>
                      updateFxWithResume({
                        phaser: { ...DEFAULT_PHASER_PARAMS, enabled: phaser.enabled },
                      })
                    }
                  >
                    <RotateCcw size={11} aria-hidden="true" />
                    <span>初期化</span>
                  </button>
                  <button
                    type="button"
                    className={`${styles.moduleToggle} ${phaser.enabled ? styles.moduleToggleOn : ''}`}
                    aria-pressed={phaser.enabled}
                    aria-label="フェイザーを切替"
                    disabled={controlsDisabled}
                    onClick={() =>
                      updateFxWithResume({
                        fxEnabled: fx.fxEnabled || !phaser.enabled,
                        phaser: { enabled: !phaser.enabled },
                      })
                    }
                  >
                    {phaser.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
              <div className={styles.inlineToggleRow}>
                <span className={styles.subLabel}>Stages</span>
                {PHASER_STAGE_OPTIONS.map((stages) => (
                  <button
                    key={stages}
                    type="button"
                    className={`${styles.miniToggle} ${phaser.stages === stages ? styles.miniToggleOn : ''}`}
                    aria-pressed={phaser.stages === stages}
                    disabled={controlsDisabled}
                    onClick={() => updateFxWithResume({ phaser: { stages: stages as PhaserStages } })}
                  >
                    {stages}
                  </button>
                ))}
              </div>
              <ParamControl label="Rate" value={phaser.rateHz} sliderMin={0.05} sliderMax={8} step={0.05} unit="Hz" ariaLabel="Phaser Rate" disabled={controlsDisabled} onChange={(rateHz) => updateFxWithResume({ phaser: { rateHz } })} />
              <ParamControl label="Depth" value={phaser.depth} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Phaser Depth" disabled={controlsDisabled} onChange={(depth) => updateFxWithResume({ phaser: { depth } })} />
              <ParamControl label="Base" value={phaser.baseHz} sliderMin={100} sliderMax={3000} step={10} unit="Hz" ariaLabel="Phaser Base Hz" disabled={controlsDisabled} onChange={(baseHz) => updateFxWithResume({ phaser: { baseHz } })} />
              <ParamControl label="Feedback" value={phaser.feedback} sliderMin={-90} sliderMax={90} step={1} unit="%" ariaLabel="Phaser Feedback" disabled={controlsDisabled} onChange={(feedback) => updateFxWithResume({ phaser: { feedback } })} />
              <ParamControl label="Mix" value={phaser.mix} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Phaser Mix" disabled={controlsDisabled} onChange={(mix) => updateFxWithResume({ phaser: { mix } })} />
            </section>

            {/* Tremolo */}
            <section
              className={`${styles.moduleCard} ${styles.accentMint} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
              aria-label="トレモロ"
            >
              <div className={styles.moduleHeader}>
                <h2 className={styles.moduleTitle}>
                  <Waves size={16} aria-hidden="true" /> Tremolo
                </h2>
                <div className={styles.moduleHeaderActions}>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    disabled={controlsDisabled}
                    aria-label="トレモロを初期化"
                    onClick={() =>
                      updateFxWithResume({
                        tremolo: { ...DEFAULT_TREMOLO_PARAMS, enabled: tremolo.enabled },
                      })
                    }
                  >
                    <RotateCcw size={11} aria-hidden="true" />
                    <span>初期化</span>
                  </button>
                  <button
                    type="button"
                    className={`${styles.moduleToggle} ${tremolo.enabled ? styles.moduleToggleOn : ''}`}
                    aria-pressed={tremolo.enabled}
                    aria-label="トレモロを切替"
                    disabled={controlsDisabled}
                    onClick={() =>
                      updateFxWithResume({
                        fxEnabled: fx.fxEnabled || !tremolo.enabled,
                        tremolo: { enabled: !tremolo.enabled },
                      })
                    }
                  >
                    {tremolo.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
              <div className={styles.ampModeRow}>
                <select
                  className={styles.select}
                  value={tremolo.waveform}
                  disabled={controlsDisabled}
                  aria-label="トレモロ波形"
                  onChange={(e) =>
                    updateFxWithResume({ tremolo: { waveform: e.target.value as TremoloWaveform } })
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
                    updateFxWithResume({ tremolo: { syncDivision: e.target.value as FxSyncDivision } })
                  }
                >
                  {SYNC_DIVISION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      Sync: {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <ParamControl label="Rate" value={tremolo.rateHz} sliderMin={0.2} sliderMax={20} step={0.1} unit="Hz" ariaLabel="Tremolo Rate" disabled={controlsDisabled} muted={tremolo.syncDivision !== 'free'} onChange={(rateHz) => updateFxWithResume({ tremolo: { syncDivision: 'free', rateHz } })} />
              <ParamControl label="Depth" value={tremolo.depth} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Tremolo Depth" disabled={controlsDisabled} onChange={(depth) => updateFxWithResume({ tremolo: { depth } })} />
              <ParamControl label="Stereo" value={tremolo.stereoPhaseDeg} sliderMin={0} sliderMax={180} step={5} unit="deg" ariaLabel="Tremolo Stereo Phase" disabled={controlsDisabled} onChange={(stereoPhaseDeg) => updateFxWithResume({ tremolo: { stereoPhaseDeg } })} />
            </section>
          </>
        )}

        {activeCategory === 'space' && (
          <>
            {/* Delay */}
            <section
              className={`${styles.moduleCard} ${styles.accentCyan} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
              aria-label="ディレイ"
            >
              <div className={styles.moduleHeader}>
                <h2 className={styles.moduleTitle}>
                  <Clock size={16} aria-hidden="true" /> Delay
                </h2>
                <div className={styles.moduleHeaderActions}>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    disabled={controlsDisabled}
                    aria-label="ディレイを初期化"
                    onClick={() =>
                      updateFxWithResume({
                        delay: { ...DEFAULT_DELAY_PARAMS, enabled: delay.enabled },
                      })
                    }
                  >
                    <RotateCcw size={11} aria-hidden="true" />
                    <span>初期化</span>
                  </button>
                  <button
                    type="button"
                    className={`${styles.moduleToggle} ${delay.enabled ? styles.moduleToggleOn : ''}`}
                    aria-pressed={delay.enabled}
                    aria-label="ディレイを切替"
                    disabled={controlsDisabled}
                    onClick={() =>
                      updateFxWithResume({
                        fxEnabled: fx.fxEnabled || !delay.enabled,
                        delay: { enabled: !delay.enabled },
                      })
                    }
                  >
                    {delay.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
              <div className={styles.ampModeRow}>
                <select
                  className={styles.select}
                  value={delay.syncDivision}
                  disabled={controlsDisabled}
                  aria-label="ディレイ BPM 同期"
                  onChange={(e) =>
                    updateFxWithResume({ delay: { syncDivision: e.target.value as FxSyncDivision } })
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
                  onClick={() => updateFxWithResume({ delay: { pingPong: !delay.pingPong } })}
                >
                  Ping-Pong {delay.pingPong ? 'ON' : 'OFF'}
                </button>
              </div>
              <ParamControl label="Time" value={delay.timeMs} sliderMin={20} sliderMax={1500} step={5} unit="ms" ariaLabel="Delay Time" disabled={controlsDisabled} muted={delay.syncDivision !== 'free'} onChange={(timeMs) => updateFxWithResume({ delay: { syncDivision: 'free', timeMs } })} />
              <ParamControl label="Feedback" value={delay.feedback} sliderMin={0} sliderMax={90} step={1} unit="%" ariaLabel="Delay Feedback" disabled={controlsDisabled} onChange={(feedback) => updateFxWithResume({ delay: { feedback } })} />
              <ParamControl label="Tone" value={delay.toneHz} sliderMin={400} sliderMax={16000} step={100} unit="Hz" ariaLabel="Delay Tone" disabled={controlsDisabled} onChange={(toneHz) => updateFxWithResume({ delay: { toneHz } })} />
              <ParamControl label="Mix" value={delay.mix} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Delay Mix" disabled={controlsDisabled} onChange={(mix) => updateFxWithResume({ delay: { mix } })} />
            </section>

            {/* Reverb */}
            <section
              className={`${styles.moduleCard} ${styles.accentPurple} ${!fx.fxEnabled ? styles.moduleBypassed : ''}`}
              aria-label="リバーブ"
            >
              <div className={styles.moduleHeader}>
                <h2 className={styles.moduleTitle}>
                  <Sparkles size={16} aria-hidden="true" /> Reverb
                </h2>
                <div className={styles.moduleHeaderActions}>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    disabled={controlsDisabled}
                    aria-label="リバーブを初期化"
                    onClick={() =>
                      updateFxWithResume({
                        reverb: { ...DEFAULT_REVERB_PARAMS, enabled: reverb.enabled },
                      })
                    }
                  >
                    <RotateCcw size={11} aria-hidden="true" />
                    <span>初期化</span>
                  </button>
                  <button
                    type="button"
                    className={`${styles.moduleToggle} ${reverb.enabled ? styles.moduleToggleOn : ''}`}
                    aria-pressed={reverb.enabled}
                    aria-label="リバーブを切替"
                    disabled={controlsDisabled}
                    onClick={() =>
                      updateFxWithResume({
                        fxEnabled: fx.fxEnabled || !reverb.enabled,
                        reverb: { enabled: !reverb.enabled },
                      })
                    }
                  >
                    {reverb.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
              <div className={styles.ampModeRow}>
                <select
                  className={styles.select}
                  value={reverb.mode}
                  disabled={controlsDisabled}
                  aria-label="リバーブモード"
                  onChange={(e) =>
                    updateFxWithResume({ reverb: { mode: e.target.value as ReverbMode } })
                  }
                >
                  {REVERB_MODE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <ParamControl label="Pre-Delay" value={reverb.preDelayMs} sliderMin={0} sliderMax={150} step={1} unit="ms" ariaLabel="Reverb Pre-Delay" disabled={controlsDisabled} onChange={(preDelayMs) => updateFxWithResume({ reverb: { preDelayMs } })} />
              <ParamControl label="Decay" value={reverb.decaySec} sliderMin={0.2} sliderMax={8} step={0.1} unit="s" ariaLabel="Reverb Decay" disabled={controlsDisabled} onChange={(decaySec) => updateFxWithResume({ reverb: { decaySec } })} />
              <ParamControl label="Damping" value={reverb.dampingHz} sliderMin={800} sliderMax={16000} step={100} unit="Hz" ariaLabel="Reverb Damping" disabled={controlsDisabled} onChange={(dampingHz) => updateFxWithResume({ reverb: { dampingHz } })} />
              <ParamControl label="Mix" value={reverb.mix} sliderMin={0} sliderMax={100} step={1} unit="%" ariaLabel="Reverb Mix" disabled={controlsDisabled} onChange={(mix) => updateFxWithResume({ reverb: { mix } })} />
            </section>
          </>
        )}

        {activeCategory === 'autopitch' && (
          <section
            className={`${styles.moduleCard} ${styles.accentPurple} ${!isAudioTrack ? styles.moduleDisabled : ''}`}
            aria-label="AutoPitch 音程補正"
          >
            <div className={styles.moduleHeader}>
              <h2 className={styles.moduleTitleWithIcon}>
                <AudioLines size={13} aria-hidden="true" />
                <span>AutoPitch</span>
              </h2>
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
        )}
      </div>

      <ModalFrame
        open={pendingAssetDelete !== null}
        title={
          pendingAssetDelete?.kind === 'nam' ? 'NAM モデルを削除' : 'カスタム IR を削除'
        }
        onClose={() => setPendingAssetDelete(null)}
      >
        {pendingAssetDelete && (
          <div className={styles.deleteDialogBody}>
            <p className={styles.deleteDialogText}>
              保存済みの「<strong>{pendingAssetDelete.name}</strong>」を削除しますか？削除後はローカルストレージから完全に消去されます。
            </p>
            <div className={styles.deleteDialogActions}>
              <button
                type="button"
                className={styles.dialogCancelBtn}
                onClick={() => setPendingAssetDelete(null)}
              >
                キャンセル
              </button>
              <button
                type="button"
                className={styles.dialogDangerBtn}
                onClick={() => void handleConfirmAssetDelete()}
                data-testid="confirm-delete-fx-asset-btn"
              >
                削除する
              </button>
            </div>
          </div>
        )}
      </ModalFrame>
    </div>
  )
}
