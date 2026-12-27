import {
  ChevronRight,
  GitBranch,
  GitCommitHorizontal,
  GitPullRequest,
  RefreshCw,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listBandRepos } from '../../cloud/cloudClient.ts'
import type { BandRepoSummary } from '../../domain/songGit.ts'
import styles from './BandReposSection.module.css'

export interface BandReposSectionProps {
  readonly bandId: string
}

export function BandReposSection({ bandId }: BandReposSectionProps) {
  const [repos, setRepos] = useState<readonly BandRepoSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadRepos = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await listBandRepos(bandId)
      setRepos(list)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '楽曲リポジトリの読み込みに失敗しました。',
      )
    } finally {
      setLoading(false)
    }
  }, [bandId])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadRepos()
    }, 0)
    return () => {
      window.clearTimeout(timer)
    }
  }, [loadRepos])

  return (
    <div className={styles.sectionBlock} data-testid="band-repos-section">
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <GitBranch size={15} aria-hidden="true" className={styles.titleIcon} />
          <h3 className={styles.title}>楽曲リポジトリ ＆ プルリクエスト</h3>
          <span className={`${styles.countPill} tabular-nums`}>{repos.length}</span>
        </div>
        <button
          type="button"
          className={styles.refreshBtn}
          onClick={() => void loadRepos()}
          disabled={loading}
          aria-label="楽曲リポジトリを再読み込み"
        >
          <RefreshCw
            size={13}
            aria-hidden="true"
            className={loading ? styles.spinIcon : undefined}
          />
          <span>更新</span>
        </button>
      </div>

      {error && (
        <p className={styles.errorText} role="alert">
          {error}
        </p>
      )}

      {loading && repos.length === 0 ? (
        <p className={styles.mutedText}>リポジトリを読み込んでいます…</p>
      ) : repos.length === 0 ? (
        <p className={styles.mutedText}>
          このバンドに同期された楽曲リポジトリはまだありません。曲にバンドを割り当てて同期するとここに表示されます。
        </p>
      ) : (
        <ul className={styles.repoList} aria-label="バンド内の楽曲リポジトリ一覧">
          {repos.map((repo) => (
            <li key={repo.repoProjectId}>
              <Link
                to={`/studio/${repo.repoProjectId}?drawer=git`}
                className={styles.repoRow}
                data-testid={`band-repo-item-${repo.repoProjectId}`}
              >
                <div className={styles.repoMain}>
                  <div className={styles.repoTop}>
                    <span className={styles.repoTitle}>{repo.title}</span>
                    <span className={`${styles.branchCountBadge} tabular-nums`}>
                      <GitBranch size={11} aria-hidden="true" />
                      <span>{repo.branchCount}</span>
                    </span>
                    {repo.openPrCount > 0 && (
                      <span
                        className={`${styles.openPrBadge} tabular-nums`}
                        data-testid={`band-repo-open-prs-${repo.repoProjectId}`}
                      >
                        <GitPullRequest size={11} aria-hidden="true" />
                        <span>Open PR {repo.openPrCount}</span>
                      </span>
                    )}
                  </div>
                  <div className={styles.repoSub}>
                    {repo.latestCommit ? (
                      <>
                        <GitCommitHorizontal size={12} aria-hidden="true" className={styles.commitIcon} />
                        <span className={styles.commitText}>
                          {repo.latestCommit.message}
                        </span>
                        <span className={styles.commitAuthor}>
                          · @{repo.latestCommit.authorUsername}
                        </span>
                      </>
                    ) : (
                      <span className={styles.commitText}>
                        {repo.bpm} BPM · 既定ブランチ {repo.defaultBranch}
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight size={15} aria-hidden="true" className={styles.chevron} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
