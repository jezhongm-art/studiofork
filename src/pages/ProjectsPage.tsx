import {
  ChevronRight,
  Cloud,
  CloudOff,
  Folder,
  GitFork,
  HardDrive,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ModalFrame } from '../components/modals/ModalFrame.tsx'
import { collectBandFolders, sanitizeFolderName } from '../domain/bandFolder.ts'
import { useAuthSync, type SyncStatus } from '../state/authSyncContext.ts'
import { useProjects } from '../state/projectsContext.ts'
import { useBandFolders } from '../state/useBandFolders.ts'
import type { Project } from '../types/studio.ts'
import styles from './ProjectsPage.module.css'

function syncStatusText(status: SyncStatus): string {
  switch (status) {
    case 'synced':
      return 'クラウド同期済'
    case 'syncing':
      return '同期中…'
    case 'offline':
      return 'オフライン待機'
    case 'error':
      return '同期エラー'
    case 'local':
      return 'ローカル保存'
  }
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

export function ProjectsPage() {
  const navigate = useNavigate()
  const {
    projects,
    hydrated,
    isReadOnly,
    createProject,
    resetSeedDemos,
  } = useProjects()
  const {
    user,
    syncStatus,
    syncError,
    roleByProjectId,
    openAuthModal,
    syncNow,
    logout,
    deleteProjectEverywhere,
  } = useAuthSync()

  const { savedFolders } = useBandFolders()
  const [selectedFolderFilter, setSelectedFolderFilter] = useState<string>('__all__')
  const [resetDialogOpen, setResetDialogOpen] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{
    readonly kind: 'ok' | 'error'
    readonly text: string
  } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{
    readonly project: Project
    readonly isCollabEditor: boolean
  } | null>(null)
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null)

  const projectList = useMemo(
    () => Object.values(projects).sort((a, b) => b.updatedAt - a.updatedAt),
    [projects],
  )
  const bandFolders = useMemo(
    () => collectBandFolders(projectList, savedFolders),
    [projectList, savedFolders],
  )
  const activeFilter =
    selectedFolderFilter === '__all__' ||
    selectedFolderFilter === '__uncategorized__' ||
    bandFolders.includes(selectedFolderFilter)
      ? selectedFolderFilter
      : '__all__'

  const filteredProjects = useMemo(() => {
    if (activeFilter === '__all__') return projectList
    if (activeFilter === '__uncategorized__') {
      return projectList.filter((project) => !sanitizeFolderName(project.folderName))
    }
    return projectList.filter(
      (project) => sanitizeFolderName(project.folderName) === activeFilter,
    )
  }, [projectList, activeFilter])

  const folderCounts = useMemo(() => {
    const counts = new Map<string, number>()
    let uncategorized = 0
    for (const project of projectList) {
      const folder = sanitizeFolderName(project.folderName)
      if (folder) {
        counts.set(folder, (counts.get(folder) ?? 0) + 1)
      } else {
        uncategorized += 1
      }
    }
    return { counts, uncategorized }
  }, [projectList])

  const handleCreate = () => {
    const targetFolder =
      activeFilter !== '__all__' && activeFilter !== '__uncategorized__'
        ? activeFilter
        : undefined
    const created = createProject('audio', undefined, targetFolder)
    navigate(`/studio/${created.id}`)
  }

  const handleConfirmDemoReset = () => {
    resetSeedDemos()
    setResetDialogOpen(false)
    setStatusMessage({
      kind: 'ok',
      text: 'デモを復元しました。作成した曲や複製した曲はそのままです。',
    })
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deletingProjectId) {
      return
    }
    const { project, isCollabEditor } = deleteTarget
    setDeletingProjectId(project.id)
    const result = await deleteProjectEverywhere(project.id)
    setDeletingProjectId(null)
    setDeleteTarget(null)

    if (!result.ok) {
      setStatusMessage({
        kind: 'error',
        text: result.error ?? (isCollabEditor ? '退出に失敗しました。' : '削除に失敗しました。'),
      })
      return
    }

    setStatusMessage({
      kind: 'ok',
      text: isCollabEditor
        ? `「${project.title}」から退出しました。`
        : `「${project.title}」を削除しました。`,
    })
  }

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleBlock}>
          <h1 className={styles.heading}>マイプロジェクト</h1>
          <div className={styles.storageMeta}>
            {user ? (
              <>
                {syncStatus === 'offline' || syncStatus === 'error' ? (
                  <CloudOff size={14} aria-hidden="true" />
                ) : (
                  <Cloud size={14} aria-hidden="true" />
                )}
                <span>
                  @{user.username} · {syncStatusText(syncStatus)}
                </span>
                <button
                  type="button"
                  className={styles.inlineActionBtn}
                  onClick={() => void syncNow()}
                  disabled={syncStatus === 'syncing'}
                >
                  <RefreshCw size={13} aria-hidden="true" />
                  <span>今すぐ同期</span>
                </button>
                <button
                  type="button"
                  className={styles.inlineActionBtn}
                  onClick={() => void logout()}
                >
                  <LogOut size={13} aria-hidden="true" />
                  <span>ログアウト</span>
                </button>
              </>
            ) : (
              <>
                <HardDrive size={14} aria-hidden="true" />
                <span>このブラウザに保存</span>
                <button
                  type="button"
                  className={styles.inlineActionBtn}
                  onClick={openAuthModal}
                >
                  <LogIn size={13} aria-hidden="true" />
                  <span>ログイン</span>
                </button>
              </>
            )}
          </div>
          {syncError && user && (
            <p className={styles.syncErrorText} role="alert">
              {syncError}
            </p>
          )}
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => setResetDialogOpen(true)}
            disabled={isReadOnly}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>デモを復元</span>
          </button>

          <button
            type="button"
            className={styles.primaryBtn}
            onClick={handleCreate}
            disabled={isReadOnly}
          >
            <Plus size={16} aria-hidden="true" />
            <span>新規作成</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <p
          className={
            statusMessage.kind === 'error' ? styles.errorBanner : styles.statusBanner
          }
          role={statusMessage.kind === 'error' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {statusMessage.text}
        </p>
      )}

      {!hydrated ? (
        <p className={styles.loadingText}>プロジェクトを読み込んでいます...</p>
      ) : projectList.length === 0 ? (
        <section className={styles.emptyState} aria-label="プロジェクト空状態">
          <h2 className={styles.emptyTitle}>プロジェクトがまだありません</h2>
          <p className={styles.emptyText}>
            新しい空プロジェクトを作成するか、デモを復元して Studio を開けます。
          </p>
          <div className={styles.emptyActions}>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={handleCreate}
              disabled={isReadOnly}
            >
              <Plus size={15} aria-hidden="true" />
              <span>新規作成</span>
            </button>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={handleConfirmDemoReset}
              disabled={isReadOnly}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>初期デモを復元</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          {bandFolders.length > 0 && (
            <div
              className={styles.folderFilterBar}
              role="tablist"
              aria-label="バンドフォルダ絞り込み"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === '__all__'}
                className={`${styles.folderFilterPill} ${
                  activeFilter === '__all__' ? styles.folderFilterPillActive : ''
                }`}
                onClick={() => setSelectedFolderFilter('__all__')}
              >
                <span>すべて</span>
                <span className={`${styles.filterCount} tabular-nums`}>{projectList.length}</span>
              </button>
              {bandFolders.map((folder) => (
                <button
                  key={folder}
                  type="button"
                  role="tab"
                  aria-selected={activeFilter === folder}
                  className={`${styles.folderFilterPill} ${
                    activeFilter === folder ? styles.folderFilterPillActive : ''
                  }`}
                  onClick={() => setSelectedFolderFilter(folder)}
                >
                  <Folder size={13} aria-hidden="true" />
                  <span>{folder}</span>
                  <span className={`${styles.filterCount} tabular-nums`}>
                    {folderCounts.counts.get(folder) ?? 0}
                  </span>
                </button>
              ))}
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === '__uncategorized__'}
                className={`${styles.folderFilterPill} ${
                  activeFilter === '__uncategorized__' ? styles.folderFilterPillActive : ''
                }`}
                onClick={() => setSelectedFolderFilter('__uncategorized__')}
              >
                <span>未分類</span>
                <span className={`${styles.filterCount} tabular-nums`}>
                  {folderCounts.uncategorized}
                </span>
              </button>
            </div>
          )}

          {filteredProjects.length === 0 ? (
            <section className={styles.emptyState} aria-label="絞り込み結果が空">
              <h2 className={styles.emptyTitle}>このフォルダにはまだプロジェクトがありません</h2>
              <p className={styles.emptyText}>
                「新規作成」からこのフォルダに曲を追加するか、トップ画面から既存の曲を移動できます。
              </p>
            </section>
          ) : (
            <ul className={styles.list} aria-label="ローカルプロジェクト一覧">
              {filteredProjects.map((project) => {
                const isCollabEditor = Boolean(user && roleByProjectId[project.id] === 'editor')
                const actionLabel = isCollabEditor
                  ? `「${project.title}」から退出`
                  : `「${project.title}」を削除`

                return (
                  <li key={project.id} className={styles.listItem}>
                    <Link to={`/studio/${project.id}`} className={styles.rowLink}>
                      <span className={styles.cover} aria-hidden="true">
                        {project.tracks.slice(0, 5).map((track) => (
                          <span key={track.id} style={{ background: track.color }} />
                        ))}
                      </span>
                      <div className={styles.rowMain}>
                        <div className={styles.rowTitleLine}>
                          <span className={styles.projectTitle}>{project.title}</span>
                          {project.folderName && (
                            <span className={styles.folderBadge}>
                              <Folder size={11} aria-hidden="true" />
                              <span>{project.folderName}</span>
                            </span>
                          )}
                          {project.isSeedDemo && (
                            <span className={styles.originLabel}>デモ</span>
                          )}
                          {isCollabEditor && (
                            <span className={styles.originLabel}>コラボ参加中</span>
                          )}
                        </div>

                        <div className={`${styles.rowMeta} tabular-nums`}>
                          <span>{project.bpm} BPM</span>
                          <span>
                            {project.timeSignature.numerator}/{project.timeSignature.denominator}
                          </span>
                          <span>{project.tracks.length} トラック</span>
                          <span>更新 {formatUpdatedAt(project.updatedAt)}</span>
                          {project.forkedFromTitle && (
                            <span className={styles.forkOrigin}>
                              <GitFork size={12} aria-hidden="true" />
                              <span>Fork 元: {project.forkedFromTitle}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className={styles.rowRight}>
                        <span className={styles.storageLabel}>
                          {user && !project.isSeedDemo ? syncStatusText(syncStatus) : 'ローカル保存'}
                        </span>
                        <ChevronRight size={16} aria-hidden="true" className={styles.chevron} />
                      </div>
                    </Link>
                    <button
                      type="button"
                      className={styles.rowActionBtn}
                      aria-label={actionLabel}
                      title={isCollabEditor ? '退出' : '削除'}
                      disabled={isReadOnly || deletingProjectId === project.id}
                      onClick={() => setDeleteTarget({ project, isCollabEditor })}
                    >
                      {isCollabEditor ? (
                        <LogOut size={16} aria-hidden="true" />
                      ) : (
                        <Trash2 size={16} aria-hidden="true" />
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      <ModalFrame
        open={resetDialogOpen}
        title="初期デモプロジェクトを復元"
        onClose={() => setResetDialogOpen(false)}
      >
        <div className={styles.dialogBody}>
          <p className={styles.dialogText}>
            デモに加えた変更は失われます。元の状態に戻しますか？
          </p>
          <p className={styles.dialogSubText}>
            新しく作った曲と Fork した曲は残ります。
          </p>
          <div className={styles.dialogActions}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => setResetDialogOpen(false)}
            >
              キャンセル
            </button>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={handleConfirmDemoReset}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>初期デモを復元する</span>
            </button>
          </div>
        </div>
      </ModalFrame>

      <ModalFrame
        open={deleteTarget !== null}
        title={deleteTarget?.isCollabEditor ? 'プロジェクトから退出' : 'プロジェクトを削除'}
        onClose={() => {
          if (!deletingProjectId) {
            setDeleteTarget(null)
          }
        }}
      >
        {deleteTarget && (
          <div className={styles.dialogBody}>
            <p className={styles.dialogText}>
              {deleteTarget.isCollabEditor
                ? `「${deleteTarget.project.title}」から退出しますか？`
                : `「${deleteTarget.project.title}」を削除しますか？`}
            </p>
            <p className={styles.dialogSubText}>
              {deleteTarget.isCollabEditor
                ? '自分のアカウントから退出するだけで、オーナーや他のメンバーのプロジェクトは削除されません。'
                : deleteTarget.project.isSeedDemo
                  ? '初期デモは「デモを復元」からいつでも元の状態に戻せます。'
                  : user
                    ? 'このブラウザとクラウドの両方から削除されます。オフライン時は次回オンライン復帰時にクラウドへ反映されます。'
                    : 'このブラウザに保存されているプロジェクトデータが削除されます。'}
            </p>
            <div className={styles.dialogActions}>
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={deletingProjectId !== null}
                onClick={() => setDeleteTarget(null)}
              >
                キャンセル
              </button>
              <button
                type="button"
                className={styles.dangerBtn}
                disabled={deletingProjectId !== null}
                onClick={() => void handleConfirmDelete()}
              >
                {deleteTarget.isCollabEditor ? (
                  <LogOut size={15} aria-hidden="true" />
                ) : (
                  <Trash2 size={15} aria-hidden="true" />
                )}
                <span>{deleteTarget.isCollabEditor ? '退出する' : '削除する'}</span>
              </button>
            </div>
          </div>
        )}
      </ModalFrame>
    </main>
  )
}
