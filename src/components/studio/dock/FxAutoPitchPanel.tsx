import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { ModalFrame } from '../../modals/ModalFrame.tsx'
import {
  isAmpActive,
  isCompressorActive,
  isEqActive,
  isTrackFxNeutral,
  resolveTrackAmpParams,
  type TrackFxPatch,
} from '../../../domain/fx.ts'
import {
  isAutoWahActive,
  isChorusActive,
  isDelayActive,
  isFlangerActive,
  isNoiseGateActive,
  isPhaserActive,
  isReverbActive,
  isTremoloActive,
} from '../../../domain/fxExtended.ts'
import {
  deleteFxAsset,
  listFxAssets,
  type FxCustomAssetRecord,
} from '../../../storage/fxAssetStore.ts'
import { useProjects } from '../../../state/projectsContext.ts'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import type { FxCategory } from '../../../types/studio.ts'
import styles from './FxAutoPitchPanel.module.css'
import { FX_PRESETS } from './fxPresets.ts'
import { FxAmpCabSection, type PendingFxAssetDelete } from './fx/FxAmpCabSection.tsx'
import { FxAutoPitchSection } from './fx/FxAutoPitchSection.tsx'
import { FxDynamicsEqSection } from './fx/FxDynamicsEqSection.tsx'
import { FxModulationSection } from './fx/FxModulationSection.tsx'
import { FxSpaceSection } from './fx/FxSpaceSection.tsx'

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
  const [pendingAssetDelete, setPendingAssetDelete] = useState<PendingFxAssetDelete | null>(null)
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
  const amp = resolveTrackAmpParams(fx)
  const isNeutral = isTrackFxNeutral(fx)
  const isAudioTrack = selectedTrack.kind === 'audio'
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

  const handleAssetAdded = (record: FxCustomAssetRecord) => {
    if (record.kind === 'nam') {
      setNamAssets((prev) => [record, ...prev])
    } else {
      setIrAssets((prev) => [record, ...prev])
    }
  }

  const handleConfirmAssetDelete = async () => {
    if (!pendingAssetDelete || controlsDisabled) return
    const target = pendingAssetDelete
    setPendingAssetDelete(null)
    await deleteFxAsset(target.id)
    if (target.kind === 'nam') {
      setNamAssets((prev) => prev.filter((item) => item.id !== target.id))
      if (amp.namModelId === target.id) {
        updateFxWithResume({ amp: { namModelId: null, namModelName: null } })
      }
    } else {
      setIrAssets((prev) => prev.filter((item) => item.id !== target.id))
      if (amp.customIrId === target.id) {
        updateFxWithResume({ amp: { customIrId: null, customIrName: null } })
      }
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
    if (nextIndex === null) return
    event.preventDefault()
    const nextCat = categories[nextIndex]
    setActiveFxCategory(nextCat.id)
    tabRefs.current[nextCat.id]?.focus()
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
          <FxDynamicsEqSection
            fx={fx}
            controlsDisabled={controlsDisabled}
            grFillRef={grFillRef}
            grTextRef={grTextRef}
            onUpdateFx={updateFxWithResume}
          />
        )}

        {activeCategory === 'amp' && (
          <FxAmpCabSection
            fx={fx}
            controlsDisabled={controlsDisabled}
            namStatus={namStatusByTrack[selectedTrack.id]}
            namAssets={namAssets}
            irAssets={irAssets}
            onAssetAdded={handleAssetAdded}
            onRequestDeleteAsset={setPendingAssetDelete}
            onUpdateFx={updateFxWithResume}
          />
        )}

        {activeCategory === 'modulation' && (
          <FxModulationSection
            fx={fx}
            controlsDisabled={controlsDisabled}
            onUpdateFx={updateFxWithResume}
          />
        )}

        {activeCategory === 'space' && (
          <FxSpaceSection
            fx={fx}
            bpm={project.bpm}
            controlsDisabled={controlsDisabled}
            onUpdateFx={updateFxWithResume}
          />
        )}

        {activeCategory === 'autopitch' && (
          <FxAutoPitchSection
            fx={fx}
            isAudioTrack={isAudioTrack}
            apStatus={autoPitchStatusByTrack[selectedTrack.id]}
            controlsDisabled={controlsDisabled}
            onUpdateFx={updateFxWithResume}
          />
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
