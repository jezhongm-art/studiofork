import { GitFork, Users } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useProjects } from '../../../state/projectsContext.ts'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import styles from './CollabForkTab.module.css'

function formatTimestamp(ms: number): string {
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms))
}

export function CollabForkTab() {
  const navigate = useNavigate()
  const { forkExistingProject, isReadOnly } = useProjects()
  const { project } = useStudioSession()

  const handleFork = () => {
    const forked = forkExistingProject(project.id)
    if (forked) {
      navigate(`/studio/${forked.id}`)
    }
  }

  return (
    <div className={styles.panel}>
      <section className={styles.section} aria-label="Fork 系譜">
        <div className={styles.sectionHeader}>
          <GitFork size={15} aria-hidden="true" className={styles.icon} />
          <h3 className={styles.sectionTitle}>Fork 系譜</h3>
        </div>

        {project.forkedFromTitle ? (
          <dl className={styles.lineageList}>
            <div className={styles.lineageRow}>
              <dt className={styles.dt}>複製元</dt>
              <dd className={styles.dd}>{project.forkedFromTitle}</dd>
            </div>
            {project.forkedAt !== null && (
              <div className={styles.lineageRow}>
                <dt className={styles.dt}>Fork 日時</dt>
                <dd className={`${styles.dd} tabular-nums`}>
                  {formatTimestamp(project.forkedAt)}
                </dd>
              </div>
            )}
          </dl>
        ) : (
          <p className={styles.bodyText}>
            {project.isSeedDemo
              ? '初期デモプロジェクトです。Fork すると元データを保持したまま複製を編集できます。'
              : 'オリジナルプロジェクトです。複製して別アレンジを試すことができます。'}
          </p>
        )}

        <button
          type="button"
          className={styles.forkBtn}
          onClick={handleFork}
          disabled={isReadOnly}
        >
          <GitFork size={15} aria-hidden="true" />
          <span>このプロジェクトを Fork</span>
        </button>

        {isReadOnly && (
          <p className={styles.readonlyNote}>
            読み取り専用モードのため新規 Fork を保存できません。
          </p>
        )}
      </section>

      <section className={styles.section} aria-label="オンライン共同編集の予定">
        <div className={styles.sectionHeader}>
          <Users size={15} aria-hidden="true" className={styles.mutedIcon} />
          <h3 className={styles.sectionTitle}>リアルタイム共同編集</h3>
        </div>
        <p className={styles.bodyText}>
          M5 で WebSocket ベースのマルチユーザー共同編集・コメント機能を接続予定です。M0 ではすべての編集がローカル保存されます。
        </p>
      </section>
    </div>
  )
}
