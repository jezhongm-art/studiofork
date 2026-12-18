import {
  ChevronRight,
  GitFork,
  HardDrive,
  Plus,
  RotateCcw,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ModalFrame } from '../components/modals/ModalFrame.tsx'
import { useProjects } from '../state/projectsContext.ts'
import styles from './ProjectsPage.module.css'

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

  const [resetDialogOpen, setResetDialogOpen] = useState(false)
  const [resetMessage, setResetMessage] = useState<string | null>(null)

  const projectList = Object.values(projects).sort((a, b) => b.updatedAt - a.updatedAt)

  const handleCreate = () => {
    const created = createProject()
    navigate(`/studio/${created.id}`)
  }

  const handleConfirmDemoReset = () => {
    resetSeedDemos()
    setResetDialogOpen(false)
    setResetMessage(
      '初期デモプロジェクトのみ初期状態へ復元しました。ユーザー作成・Fork 済みプロジェクトは保持されています。',
    )
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.titleBlock}>
          <h1 className={styles.heading}>マイプロジェクト</h1>
          <p className={styles.storageMeta}>
            <HardDrive size={14} aria-hidden="true" />
            <span>ローカル保存（ブラウザ内 localStorage）</span>
          </p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => setResetDialogOpen(true)}
            disabled={isReadOnly}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Demo Reset</span>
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
      </header>

      {resetMessage && (
        <p className={styles.statusBanner} role="status" aria-live="polite">
          {resetMessage}
        </p>
      )}

      {!hydrated ? (
        <p className={styles.loadingText}>プロジェクトを読み込んでいます...</p>
      ) : projectList.length === 0 ? (
        <section className={styles.emptyState} aria-label="プロジェクト空状態">
          <h2 className={styles.emptyTitle}>プロジェクトがまだありません</h2>
          <p className={styles.emptyText}>
            新しい空プロジェクトを作成するか、初期デモプロジェクトを復元して Studio を開けます。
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
        <ul className={styles.list} aria-label="ローカルプロジェクト一覧">
          {projectList.map((project) => (
            <li key={project.id} className={styles.listItem}>
              <Link to={`/studio/${project.id}`} className={styles.rowLink}>
                <div className={styles.rowMain}>
                  <div className={styles.rowTitleLine}>
                    <span className={styles.projectTitle}>{project.title}</span>
                    {project.isSeedDemo && (
                      <span className={styles.originLabel}>初期デモ</span>
                    )}
                  </div>

                  <div className={`${styles.rowMeta} tabular-nums`}>
                    <span>{project.bpm} BPM</span>
                    <span>{project.tracks.length} トラック</span>
                    <span>更新: {formatUpdatedAt(project.updatedAt)}</span>
                    {project.forkedFromTitle && (
                      <span className={styles.forkOrigin}>
                        <GitFork size={12} aria-hidden="true" />
                        <span>Fork 元: {project.forkedFromTitle}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className={styles.rowRight}>
                  <span className={styles.storageLabel}>ローカル保存</span>
                  <ChevronRight size={16} aria-hidden="true" className={styles.chevron} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <ModalFrame
        open={resetDialogOpen}
        title="初期デモプロジェクトを復元"
        onClose={() => setResetDialogOpen(false)}
      >
        <div className={styles.dialogBody}>
          <p className={styles.dialogText}>
            初期デモプロジェクト（ID 固定のスターターデモ）のみを初期状態へ復元します。
          </p>
          <p className={styles.dialogSubText}>
            あなたが新規作成したプロジェクトおよび Fork 済みプロジェクトは削除されずそのまま保持されます。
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
    </main>
  )
}
