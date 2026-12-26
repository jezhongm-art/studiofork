import { Speaker, Trash2, Upload } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import {
  DEFAULT_AMP_PARAMS,
  isAmpActive,
  resolveTrackAmpParams,
  type TrackFxPatch,
} from '../../../../domain/fx.ts'
import {
  MAX_IR_DURATION_SEC,
  sanitizeCustomAssetName,
  validateCustomIrFile,
  validateNamModelJson,
} from '../../../../domain/fxCustomAsset.ts'
import { AMP_MODEL_PROFILES } from '../../../../domain/fxExtended.ts'
import {
  createFxAssetId,
  putFxAsset,
  type FxCustomAssetRecord,
} from '../../../../storage/fxAssetStore.ts'
import type {
  AmpDistortionMode,
  AmpModel,
  CabinetModel,
  NamTrackStatus,
  TrackFxSummary,
} from '../../../../types/studio.ts'
import styles from '../FxAutoPitchPanel.module.css'
import {
  AMP_MODEL_OPTIONS,
  AMP_MODE_OPTIONS,
  CABINET_MODEL_OPTIONS,
} from '../fxPresets.ts'
import { FxModuleCard, ParamControl } from './FxControls.tsx'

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

export interface PendingFxAssetDelete {
  readonly kind: 'nam' | 'ir'
  readonly id: string
  readonly name: string
}

export interface FxAmpCabSectionProps {
  readonly fx: TrackFxSummary
  readonly controlsDisabled: boolean
  readonly namStatus: NamTrackStatus | undefined
  readonly namAssets: readonly FxCustomAssetRecord[]
  readonly irAssets: readonly FxCustomAssetRecord[]
  readonly onAssetAdded: (record: FxCustomAssetRecord) => void
  readonly onRequestDeleteAsset: (target: PendingFxAssetDelete) => void
  readonly onUpdateFx: (patch: TrackFxPatch) => void
}

export function FxAmpCabSection({
  fx,
  controlsDisabled,
  namStatus,
  namAssets,
  irAssets,
  onAssetAdded,
  onRequestDeleteAsset,
  onUpdateFx,
}: FxAmpCabSectionProps) {
  const [namError, setNamError] = useState<string | null>(null)
  const [irError, setIrError] = useState<string | null>(null)
  const [namImporting, setNamImporting] = useState(false)
  const [irImporting, setIrImporting] = useState(false)
  const namInputRef = useRef<HTMLInputElement>(null)
  const irInputRef = useRef<HTMLInputElement>(null)

  const amp = resolveTrackAmpParams(fx)
  const namStatusInfo = formatNamStatus(namStatus, amp.namModelId, isAmpActive(fx))
  const selectedIrExists = Boolean(
    amp.customIrId && irAssets.some((item) => item.id === amp.customIrId),
  )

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
      onAssetAdded(record)
      onUpdateFx({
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
      onAssetAdded(record)
      onUpdateFx({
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

  return (
    <FxModuleCard
      accent="amber"
      wide
      ariaLabel="アンプ・キャビネット IR"
      title={
        <>
          <Speaker size={16} aria-hidden="true" /> Amp &amp; Cab IR
        </>
      }
      bypassed={!fx.fxEnabled}
      resetTitle="ギターアンプを初期化"
      resetAriaLabel="ギターアンプを初期化"
      resetDisabled={controlsDisabled}
      onReset={() =>
        onUpdateFx({
          amp: { ...DEFAULT_AMP_PARAMS, enabled: amp.enabled },
        })
      }
      enabled={amp.enabled}
      toggleAriaLabel="ギターアンプを切替"
      toggleDisabled={controlsDisabled}
      onToggle={() =>
        onUpdateFx({
          fxEnabled: fx.fxEnabled || !amp.enabled,
          amp: { enabled: !amp.enabled },
        })
      }
    >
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
                onUpdateFx({ amp: { ampModel: undefined } })
              } else {
                const profile = AMP_MODEL_PROFILES[nextModel]
                onUpdateFx({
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
              onUpdateFx({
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
                onUpdateFx({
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
                onUpdateFx({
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
                setNamError(null)
                const found = namAssets.find((item) => item.id === amp.namModelId)
                onRequestDeleteAsset({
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
                onUpdateFx({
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
                setIrError(null)
                const found = irAssets.find((item) => item.id === amp.customIrId)
                onRequestDeleteAsset({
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
            onChange={(drive) => onUpdateFx({ amp: { drive } })}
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
            onChange={(bassDb) => onUpdateFx({ amp: { bassDb } })}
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
            onChange={(midDb) => onUpdateFx({ amp: { midDb } })}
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
            onChange={(trebleDb) => onUpdateFx({ amp: { trebleDb } })}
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
            onChange={(toneHz) => onUpdateFx({ amp: { toneHz } })}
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
            onChange={(mix) => onUpdateFx({ amp: { mix } })}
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
            onChange={(outputGainDb) => onUpdateFx({ amp: { outputGainDb } })}
          />
        </div>
      </div>
      <p className={styles.moduleHint}>
        9 機種アンプモデル＋Legacy＋NAM Custom (.nam) 対応・3 バンドトーンスタック＋実機スピーカー IR。Drive は 300% 超も直接数値入力可能です。
      </p>
    </FxModuleCard>
  )
}
