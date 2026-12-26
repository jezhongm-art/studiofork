import {
  AlertTriangle,
  Archive,
  Cloud,
  CloudDownload,
  CloudUpload,
  Database,
  Folder,
  HardDrive,
  Loader2,
  LogIn,
  RefreshCw,
  Sliders,
  Trash2,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import {
  fetchCloudStorageUsage,
  runCloudStorageGc,
  type CloudStorageUsage,
} from '../../cloud/cloudClient.ts'
import { sanitizeFolderName } from '../../domain/bandFolder.ts'
import { D1_SHARD_BACKENDS, type StorageBackend } from '../../domain/storageQuota.ts'
import { useAuthSync } from '../../state/authSyncContext.ts'
import { useProjects } from '../../state/projectsContext.ts'
import {
  getCloudStoragePrefsSnapshot,
  subscribeCloudStoragePrefs,
  updateCloudStoragePrefs,
  type UploadAudioQuality,
} from '../../storage/cloudStoragePrefsStore.ts'
import type { Project } from '../../types/studio.ts'
import { ModalFrame } from './ModalFrame.tsx'
import styles from './StorageManagerModal.module.css'

export interface StorageManagerModalProps {
  readonly open: boolean
  readonly onClose: () => void
}

const QUALITY_OPTIONS: readonly {
  readonly value: UploadAudioQuality
  readonly label: string
  readonly hint: string
}[] = [
  {
    value: 'mp3-128',
    label: '標準圧縮 MP3 128 kbps（推奨・約 1/6）',
    hint: '音質と容量のバランスが良く、通常のバンド練習・デモ共有に最適です。',
  },
  {
    value: 'mp3-96',
    label: '超節約 MP3 96 kbps（約 1/8）',
    hint: 'クラウド容量を最大限に節約したいときに適しています。',
  },
  {
    value: 'wav',
    label: '無圧縮 WAV（高音質）',
    hint: '圧縮せずそのまま送信します（クラウド容量を多く消費します）。',
  },
]

function formatBytes(bytes: number): string {
  const safe = Number.isFinite(bytes) && bytes > 0 ? bytes : 0
  if (safe === 0) return '0 B'
  if (safe < 1024) return `${Math.round(safe)} B`
  const kib = safe / 1024
  if (kib < 1024) return `${kib.toFixed(kib >= 100 ? 0 : 1)} KB`
  const mib = kib / 1024
  if (mib < 1024) return `${mib.toFixed(mib >= 100 ? 0 : 1)} MB`
  const gib = mib / 1024
  return `${gib.toFixed(2)} GB`
}

function formatLimitMb(bytes: number): string {
  const safe = Number.isFinite(bytes) && bytes > 0 ? bytes : 0
  const mib = safe / (1024 * 1024)
  if (mib >= 1024) {
    return `${(mib / 1024).toFixed(1)} GB`
  }
  return `${Math.round(mib)} MB`
}

function formatShardLabel(backend: StorageBackend): string {
  if (backend === 'd1') return 'メイン DB'
  if (backend === 'r2') return 'Cloudflare R2'
  if (backend === 'gdrive') return 'Google Drive'
  const match = /^d1:shard_(\d+)$/.exec(backend)
  return match ? `シャード ${match[1]}` : backend
}

function clampRatioPct(used: number, limit: number): number {
  if (!Number.isFinite(used) || !Number.isFinite(limit) || limit <= 0) {
    return 0
  }
  return Math.min(100, Math.max(0, (used / limit) * 100))
}

function formatUpdatedAt(ms: number): string {
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms))
}

interface ProjectRowEntry {
  readonly project: Project
  readonly bandName: string | undefined
  readonly cloudBytes: number
  readonly cloudAssetCount: number
  readonly isLocalOnly: boolean
  readonly isNonOwner: boolean
}

export function StorageManagerModal({ open, onClose }: StorageManagerModalProps) {
  const { projects, isReadOnly } = useProjects()
  const {
    user,
    bands,
    roleByProjectId,
    openAuthModal,
    offloadProjectToLocal,
    enableProjectCloudSync,
  } = useAuthSync()

  const prefs = useSyncExternalStore(
    subscribeCloudStoragePrefs,
    getCloudStoragePrefsSnapshot,
    getCloudStoragePrefsSnapshot,
  )

  const [usage, setUsage] = useState<CloudStorageUsage | null>(null)
  const [usageLoading, setUsageLoading] = useState(false)
  const [usageError, setUsageError] = useState<string | null>(null)
  const [gcBusy, setGcBusy] = useState(false)
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null)
  const [archivingProjectId, setArchivingProjectId] = useState<string | null>(null)
  const [confirmOffloadProjectId, setConfirmOffloadProjectId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{
    readonly kind: 'ok' | 'error'
    readonly text: string
  } | null>(null)

  const loadUsage = useCallback(async () => {
    if (!user) {
      setUsage(null)
      setUsageError(null)
      return
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setUsageError('オフライン中のためクラウド使用量を取得できません。')
      return
    }
    setUsageLoading(true)
    setUsageError(null)
    try {
      const fetched = await fetchCloudStorageUsage()
      setUsage(fetched)
    } catch (error) {
      setUsageError(
        error instanceof Error ? error.message : 'クラウド使用量の取得に失敗しました。',
      )
    } finally {
      setUsageLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => {
      void loadUsage()
    }, 0)
    return () => {
      window.clearTimeout(timer)
    }
  }, [open, loadUsage])

  const handleRunGc = async () => {
    if (!user || gcBusy) return
    setGcBusy(true)
    setFeedback(null)
    try {
      const result = await runCloudStorageGc({ forceImmediate: true })
      setFeedback({
        kind: 'ok',
        text:
          result.deletedAssets > 0
            ? `不要な音声 ${result.deletedAssets} 件（${formatBytes(result.freedBytes)}）を解放しました。`
            : '回収可能な不要音声はありませんでした。',
      })
      await loadUsage()
    } catch (error) {
      setFeedback({
        kind: 'error',
        text: error instanceof Error ? error.message : 'クラウド GC の実行に失敗しました。',
      })
    } finally {
      setGcBusy(false)
    }
  }

  const handleOffload = async (project: Project) => {
    if (busyProjectId || isReadOnly) return
    setConfirmOffloadProjectId(null)
    setBusyProjectId(project.id)
    setFeedback(null)
    const res = await offloadProjectToLocal(project.id)
    setBusyProjectId(null)
    if (!res.ok) {
      setFeedback({
        kind: 'error',
        text: res.error ?? 'ローカル退避に失敗しました。',
      })
      return
    }
    const dlText =
      res.downloadedAssets && res.downloadedAssets > 0
        ? `（録音 ${res.downloadedAssets} 件を端末へ保全済）`
        : ''
    setFeedback({
      kind: 'ok',
      text: `「${project.title}」をローカル専用へ退避し、クラウド容量を解放しました${dlText}。`,
    })
    if (user) {
      await loadUsage()
    }
  }

  const handleEnableCloud = async (project: Project) => {
    if (busyProjectId || isReadOnly) return
    setBusyProjectId(project.id)
    setFeedback(null)
    const res = await enableProjectCloudSync(project.id)
    setBusyProjectId(null)
    if (!res.ok) {
      setFeedback({
        kind: 'error',
        text: res.error ?? 'クラウド同期の有効化に失敗しました。',
      })
      return
    }
    setFeedback({
      kind: 'ok',
      text: user
        ? `「${project.title}」のクラウド同期を再開しました。`
        : `「${project.title}」をクラウド同期対象に戻しました（次回ログイン時に同期されます）。`,
    })
    if (user) {
      await loadUsage()
    }
  }

  const handleExportArchive = async (project: Project) => {
    if (archivingProjectId) return
    setArchivingProjectId(project.id)
    setFeedback(null)
    try {
      const { exportProjectArchiveFile } = await import('../../storage/projectArchiveIO.ts')
      const exported = await exportProjectArchiveFile(project)
      setFeedback({
        kind: 'ok',
        text: `「${exported.filename}」（${formatBytes(exported.byteLength)} / 録音 ${exported.assetCount} 件）を保存しました。`,
      })
    } catch (error) {
      setFeedback({
        kind: 'error',
        text: error instanceof Error ? error.message : '.studiofork の書き出しに失敗しました。',
      })
    } finally {
      setArchivingProjectId(null)
    }
  }

  const cloudBandById = useMemo(
    () => new Map(bands.map((b) => [b.id, b])),
    [bands],
  )

  const projectRows = useMemo<readonly ProjectRowEntry[]>(() => {
    const usageById = new Map(
      (usage?.projectUsage ?? []).map((item) => [item.projectId, item]),
    )
    const rows: ProjectRowEntry[] = Object.values(projects)
      .filter((project) => !project.isSeedDemo)
      .map((project) => {
        const entry = usageById.get(project.id)
        const isLocalOnly = project.syncMode === 'local'
        const isNonOwner = Boolean(user && roleByProjectId[project.id] === 'editor')
        const bandName = project.bandId
          ? cloudBandById.get(project.bandId)?.name ?? sanitizeFolderName(project.folderName)
          : sanitizeFolderName(project.folderName)
        return {
          project,
          bandName,
          cloudBytes: isLocalOnly ? 0 : (entry?.bytes ?? 0),
          cloudAssetCount: isLocalOnly ? 0 : (entry?.assetCount ?? 0),
          isLocalOnly,
          isNonOwner,
        }
      })

    rows.sort((a, b) => {
      if (b.cloudBytes !== a.cloudBytes) {
        return b.cloudBytes - a.cloudBytes
      }
      return b.project.updatedAt - a.project.updatedAt
    })
    return rows
  }, [cloudBandById, projects, roleByProjectId, usage, user])

  const activeD1ShardCount = useMemo(() => {
    if (!usage) return 1
    const count = usage.activeShards.filter((s) => s.backend.startsWith('d1')).length
    return Math.max(1, count)
  }, [usage])

  const hasR2Active = useMemo(
    () => Boolean(usage?.activeShards.some((s) => s.backend === 'r2')),
    [usage],
  )

  const totalPct = usage ? clampRatioPct(usage.totalUsedBytes, usage.totalLimitBytes) : 0
  const userPct = usage ? clampRatioPct(usage.userUsedBytes, usage.userLimitBytes) : 0

  return (
    <ModalFrame open={open} title="クラウド容量・退避管理" onClose={onClose}>
      <div className={styles.container} data-testid="storage-manager-modal">
        {feedback && (
          <p
            className={feedback.kind === 'error' ? styles.errorBanner : styles.statusBanner}
            role={feedback.kind === 'error' ? 'alert' : 'status'}
            aria-live="polite"
          >
            {feedback.text}
          </p>
        )}

        {/* 1. Cloud Usage Summary */}
        <section className={styles.section} aria-label="クラウド使用量サマリー">
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitleGroup}>
              <Cloud size={16} aria-hidden="true" className={styles.sectionIcon} />
              <h3 className={styles.sectionTitle}>クラウド使用量サマリー</h3>
            </div>
            {user && (
              <button
                type="button"
                className={styles.miniBtn}
                onClick={() => void loadUsage()}
                disabled={usageLoading}
              >
                <RefreshCw
                  size={13}
                  aria-hidden="true"
                  className={usageLoading ? styles.spinIcon : undefined}
                />
                <span>再計測</span>
              </button>
            )}
          </div>

          {!user ? (
            <div className={styles.guestCard}>
              <p className={styles.mutedText}>
                未ログイン状態です。現在はすべての曲がこのブラウザ（ローカル）に保存されています。ログインするとクラウド使用量の確認と不要音声の自動解放が使えます。
              </p>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => {
                  onClose()
                  openAuthModal()
                }}
              >
                <LogIn size={14} aria-hidden="true" />
                <span>ログイン / 新規登録</span>
              </button>
            </div>
          ) : usageLoading && !usage ? (
            <div className={styles.loadingRow}>
              <Loader2 size={16} aria-hidden="true" className={styles.spinIcon} />
              <span>クラウド使用量を計測しています…</span>
            </div>
          ) : usageError && !usage ? (
            <p className={styles.errorBanner} role="alert">
              {usageError}
            </p>
          ) : usage ? (
            <div className={styles.summaryStack}>
              <div className={styles.meterCard}>
                <div className={styles.meterHeader}>
                  <span className={styles.meterLabel}>
                    クラウド全体（稼働シャード {activeD1ShardCount} / {D1_SHARD_BACKENDS.length}{' '}
                    DB）
                  </span>
                  <span className={`${styles.meterValue} tabular-nums`}>
                    {formatBytes(usage.totalUsedBytes)} / {formatLimitMb(usage.totalLimitBytes)}
                  </span>
                </div>
                <div
                  className={styles.meterTrack}
                  role="progressbar"
                  aria-label="クラウド全体使用量"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(totalPct)}
                >
                  <div
                    className={`${styles.meterFill} ${
                      totalPct >= 85 ? styles.meterFillWarn : ''
                    }`}
                    style={{ width: `${totalPct}%` }}
                  />
                </div>
                {usage.activeShards.length > 0 && (
                  <ul className={styles.shardList} aria-label="シャード別内訳">
                    {usage.activeShards.map((shard) => (
                      <li key={shard.backend} className={`${styles.shardChip} tabular-nums`}>
                        <span className={styles.shardName}>
                          {formatShardLabel(shard.backend)}
                        </span>
                        <span className={styles.shardSize}>
                          {formatBytes(shard.usedBytes)} / {formatLimitMb(shard.limitBytes)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className={styles.meterCard}>
                <div className={styles.meterHeader}>
                  <span className={styles.meterLabel}>自分の使用量（@{user.username}）</span>
                  <span className={`${styles.meterValue} tabular-nums`}>
                    {formatBytes(usage.userUsedBytes)} / {formatLimitMb(usage.userLimitBytes)}
                  </span>
                </div>
                <div
                  className={styles.meterTrack}
                  role="progressbar"
                  aria-label="自分のクラウド使用量"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(userPct)}
                >
                  <div
                    className={`${styles.meterFill} ${
                      userPct >= 85 ? styles.meterFillWarn : ''
                    }`}
                    style={{ width: `${userPct}%` }}
                  />
                </div>
              </div>

              <div className={styles.gcCard}>
                <div className={styles.gcInfo}>
                  <span className={styles.gcTitle}>未参照（孤児）音声の回収</span>
                  <span className={`${styles.gcMeta} tabular-nums`}>
                    対象: {usage.orphanCount} 件 · 回収可能 {formatBytes(usage.orphanBytes)}
                  </span>
                </div>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => void handleRunGc()}
                  disabled={gcBusy}
                  data-testid="storage-gc-btn"
                >
                  {gcBusy ? (
                    <Loader2 size={14} aria-hidden="true" className={styles.spinIcon} />
                  ) : (
                    <Trash2 size={14} aria-hidden="true" />
                  )}
                  <span>不要な音声を掃除（クラウド GC）</span>
                </button>
              </div>
            </div>
          ) : null}
          <p className={styles.reassuranceNote} data-testid="storage-gc-reassurance">
            ※不要音声の掃除は他メンバーの曲で使われている音声を消しません
          </p>
        </section>

        {/* 2. Storage Saving Preferences (works even when logged out) */}
        <section className={styles.section} aria-label="容量節約設定">
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitleGroup}>
              <Sliders size={16} aria-hidden="true" className={styles.sectionIcon} />
              <h3 className={styles.sectionTitle}>容量節約設定</h3>
            </div>
          </div>

          <fieldset className={styles.fieldset}>
            <legend className={styles.fieldLegend}>クラウド送信音質</legend>
            <div className={styles.radioList}>
              {QUALITY_OPTIONS.map((option) => {
                const checked = prefs.uploadAudioQuality === option.value
                return (
                  <label
                    key={option.value}
                    className={`${styles.radioCard} ${
                      checked ? styles.radioCardActive : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="upload-audio-quality"
                      value={option.value}
                      checked={checked}
                      onChange={() =>
                        updateCloudStoragePrefs({ uploadAudioQuality: option.value })
                      }
                      data-testid={`storage-quality-${option.value}`}
                    />
                    <span className={styles.radioCopy}>
                      <span className={styles.radioLabel}>{option.label}</span>
                      <span className={styles.radioHint}>{option.hint}</span>
                    </span>
                  </label>
                )
              })}
            </div>
            <p className={styles.reassuranceNote} data-testid="storage-mp3-reassurance">
              ※MP3 圧縮はクラウド転送時のみで、この端末の原本 WAV は無劣化で保持されます
            </p>
          </fieldset>

          <div className={styles.toggleRow}>
            <div className={styles.toggleCopy}>
              <span className={styles.toggleLabel}>
                録音前後の無音自動カット（拍ズレなし）
              </span>
              <span className={styles.toggleHint}>
                録音開始位置のズレを防ぎつつ、前後の無音区間だけ自動トリムして容量を節約します。
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.autoTrimRecordingSilence}
              aria-label="録音前後の無音自動カット（拍ズレなし）"
              className={`${styles.switchBtn} ${
                prefs.autoTrimRecordingSilence ? styles.switchOn : ''
              }`}
              onClick={() =>
                updateCloudStoragePrefs({
                  autoTrimRecordingSilence: !prefs.autoTrimRecordingSilence,
                })
              }
              data-testid="storage-autotrim-toggle"
            >
              <span className={styles.switchThumb} aria-hidden="true" />
              <span className={styles.switchText}>
                {prefs.autoTrimRecordingSilence ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </section>

        {/* 3. Per-Project Cloud Usage & Offload / Archive */}
        <section className={styles.section} aria-label="プロジェクト別容量内訳と退避操作">
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitleGroup}>
              <HardDrive size={16} aria-hidden="true" className={styles.sectionIcon} />
              <h3 className={styles.sectionTitle}>プロジェクト別 容量内訳・退避</h3>
            </div>
            <span className={`${styles.countPill} tabular-nums`}>{projectRows.length} 曲</span>
          </div>

          {projectRows.length === 0 ? (
            <p className={styles.mutedText}>
              作成したプロジェクトはまだありません（初期デモはクラウド容量を消費しません）。
            </p>
          ) : (
            <ul className={styles.projectList}>
              {projectRows.map((row) => {
                const isBusy = busyProjectId === row.project.id
                const isArchiving = archivingProjectId === row.project.id
                const isConfirmingOffload = confirmOffloadProjectId === row.project.id
                return (
                  <li key={row.project.id} className={styles.projectRow}>
                    <div className={styles.projectTop}>
                      <div className={styles.projectTitleWrap}>
                        <span className={styles.projectTitle}>{row.project.title}</span>
                        <span
                          className={
                            row.bandName ? styles.badgeBand : styles.badgeLocal
                          }
                          data-testid={`storage-band-badge-${row.project.id}`}
                        >
                          {row.project.bandId ? (
                            <Users size={11} aria-hidden="true" />
                          ) : (
                            <Folder size={11} aria-hidden="true" />
                          )}
                          <span>{row.bandName ?? '未分類'}</span>
                        </span>
                        <span
                          className={
                            row.isLocalOnly ? styles.badgeLocal : styles.badgeCloud
                          }
                        >
                          {row.isLocalOnly ? 'ローカル専用' : 'クラウド同期'}
                        </span>
                      </div>
                      <span className={`${styles.projectSize} tabular-nums`}>
                        {row.isLocalOnly
                          ? '0 B（クラウド解放済）'
                          : user
                            ? `${formatBytes(row.cloudBytes)}${
                                row.cloudAssetCount > 0
                                  ? ` · 録音 ${row.cloudAssetCount} 件`
                                  : ''
                              }`
                            : 'ローカル保存'}
                      </span>
                    </div>

                    <div
                      className={`${styles.projectMetaRow} tabular-nums`}
                      data-testid={`storage-updated-at-${row.project.id}`}
                    >
                      <span>更新: {formatUpdatedAt(row.project.updatedAt)}</span>
                    </div>

                    <div className={styles.projectActions}>
                      {row.isLocalOnly ? (
                        <button
                          type="button"
                          className={styles.actionBtn}
                          disabled={isReadOnly || isBusy || isArchiving}
                          onClick={() => void handleEnableCloud(row.project)}
                          data-testid={`storage-enable-cloud-${row.project.id}`}
                        >
                          {isBusy ? (
                            <Loader2 size={14} aria-hidden="true" className={styles.spinIcon} />
                          ) : (
                            <CloudUpload size={14} aria-hidden="true" />
                          )}
                          <span>クラウド同期へ戻す</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={styles.actionBtn}
                          disabled={isReadOnly || isBusy || isArchiving || row.isNonOwner}
                          title={
                            row.isNonOwner
                              ? '共同制作メンバーの曲はオーナーのみローカル退避できます'
                              : '全録音を端末へ保全してからクラウド容量を解放します'
                          }
                          onClick={() =>
                            setConfirmOffloadProjectId(isConfirmingOffload ? null : row.project.id)
                          }
                          data-testid={`storage-offload-${row.project.id}`}
                        >
                          {isBusy ? (
                            <Loader2 size={14} aria-hidden="true" className={styles.spinIcon} />
                          ) : (
                            <CloudDownload size={14} aria-hidden="true" />
                          )}
                          <span>
                            {row.isNonOwner
                              ? 'オーナーのみ退避可'
                              : 'ローカルへ退避（クラウド解放）'}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        className={styles.actionBtn}
                        disabled={isBusy || isArchiving}
                        onClick={() => void handleExportArchive(row.project)}
                        data-testid={`storage-archive-${row.project.id}`}
                      >
                        {isArchiving ? (
                          <Loader2 size={14} aria-hidden="true" className={styles.spinIcon} />
                        ) : (
                          <Archive size={14} aria-hidden="true" />
                        )}
                        <span>.studiofork 保存</span>
                      </button>
                    </div>

                    {isConfirmingOffload && (
                      <div
                        className={styles.confirmBox}
                        role="alertdialog"
                        aria-label={`「${row.project.title}」のローカル退避確認`}
                        data-testid={`storage-offload-confirm-${row.project.id}`}
                      >
                        <p className={styles.confirmText}>
                          <AlertTriangle size={14} aria-hidden="true" className={styles.confirmIcon} />
                          <span>
                            端末（IndexedDB）へ保全した上でクラウドから削除します。バンド共有中の場合、他メンバーへの共有が停止します。
                          </span>
                        </p>
                        <div className={styles.confirmActions}>
                          <button
                            type="button"
                            className={styles.actionBtn}
                            disabled={isBusy}
                            onClick={() => setConfirmOffloadProjectId(null)}
                          >
                            キャンセル
                          </button>
                          <button
                            type="button"
                            className={styles.confirmDangerBtn}
                            disabled={isBusy}
                            onClick={() => void handleOffload(row.project)}
                            data-testid={`storage-offload-confirm-btn-${row.project.id}`}
                          >
                            退避してクラウド解放する
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* 4. External Storage Extension Status (honest 1-line rows) */}
        <section className={styles.section} aria-label="外部ストレージ拡張ステータス">
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitleGroup}>
              <Database size={16} aria-hidden="true" className={styles.sectionIcon} />
              <h3 className={styles.sectionTitle}>外部ストレージ拡張ステータス</h3>
            </div>
          </div>
          <ul className={styles.extList}>
            <li className={styles.extRow}>
              <span className={styles.extLabel}>
                D1 マルチシャード（最大 10 DB / 5 GB まで増設可）
              </span>
              <span className={styles.extBadgeActive}>
                {user ? `稼働中 ${activeD1ShardCount} / 10 DB` : '標準対応'}
              </span>
            </li>
            <li className={styles.extRow}>
              <span className={styles.extLabel}>
                Cloudflare R2（10 GB / 設定で即切替）
              </span>
              <span className={hasR2Active ? styles.extBadgeActive : styles.extBadgeMuted}>
                {hasR2Active ? '稼働中' : '未設定（即切替可）'}
              </span>
            </li>
            <li className={styles.extRow}>
              <span className={styles.extLabel}>
                Google Drive 個人連携（15 GB / 将来拡張枠）
              </span>
              <span className={styles.extBadgeMuted}>将来拡張枠</span>
            </li>
          </ul>
        </section>
      </div>
    </ModalFrame>
  )
}

export default StorageManagerModal
