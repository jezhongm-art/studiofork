import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  GitBranch,
  GitCommitHorizontal,
  GitMerge,
  GitPullRequest,
  Headphones,
  History,
  Loader2,
  LogIn,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Square,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import { useNavigate } from 'react-router-dom'
import { usePrAbPreview } from '../../../audio/usePrAbPreview.ts'
import {
  CloudApiError,
  closeSongPr,
  createSongBranch,
  createSongCommit,
  createSongPr,
  createSongPrReview,
  deleteSongBranch,
  fetchRepoOverview,
  fetchSongPrDetail,
  mergeSongPr,
  revertSongCommit,
} from '../../../cloud/cloudClient.ts'
import {
  DEFAULT_BRANCH_NAME,
  MAX_BRANCH_NAME_LENGTH,
  MAX_COMMIT_MESSAGE_LENGTH,
  MAX_PR_DESCRIPTION_LENGTH,
  MAX_PR_REVIEW_BODY_LENGTH,
  MAX_PR_TITLE_LENGTH,
  validateBranchName,
  validateCommitMessage,
  validatePrDescription,
  validatePrReviewBody,
  validatePrTitle,
  type SongMergeMode,
  type SongPrDetailResponse,
  type SongPrVerdict,
  type SongRepoOverview,
  type SongTrackChangeTag,
} from '../../../domain/songGit.ts'
import { useAuthSync } from '../../../state/authSyncContext.ts'
import { useProjects } from '../../../state/projectsContext.ts'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import styles from './GitWorkflowTab.module.css'

type GitSubTab = 'branches' | 'prs' | 'detail'

const CHANGE_TAG_LABEL: Record<SongTrackChangeTag, string> = {
  clips: 'クリップ',
  fx: 'FX',
  mix: 'ミキサー',
  automation: 'オートメーション',
  rename: '名称変更',
}

function formatShortTime(ms: number): string {
  return new Intl.DateTimeFormat('ja-JP', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms))
}

function verdictLabel(verdict: SongPrVerdict): string {
  switch (verdict) {
    case 'approve':
      return '承認'
    case 'request_changes':
      return '修正依頼'
    default:
      return 'コメント'
  }
}

function prStatusLabel(status: 'open' | 'merged' | 'closed'): string {
  switch (status) {
    case 'merged':
      return '採用済み'
    case 'closed':
      return '見送り'
    default:
      return '確認中'
  }
}

export interface GitWorkflowTabProps {
  readonly initialPrId?: string | null
  readonly onConsumeInitialPrId?: () => void
}

export function GitWorkflowTab({
  initialPrId = null,
  onConsumeInitialPrId,
}: GitWorkflowTabProps = {}) {
  const navigate = useNavigate()
  const { projects, isReadOnly, flushNow } = useProjects()
  const { project, transport, setNotice } = useStudioSession()
  const { user, openAuthModal, syncNow, enableProjectCloudSync } = useAuthSync()

  const repoId = project.gitRepoId ?? project.id
  const currentBranch = project.gitBranchName ?? DEFAULT_BRANCH_NAME
  const canUseGit =
    Boolean(user) && !project.isSeedDemo && project.syncMode !== 'local'

  const [subTab, setSubTab] = useState<GitSubTab>('branches')
  const [overview, setOverview] = useState<SongRepoOverview | null>(null)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [enablingCloud, setEnablingCloud] = useState(false)

  // Branch & commit state
  const [newBranchName, setNewBranchName] = useState('')
  const [branchBusy, setBranchBusy] = useState(false)
  const [confirmDeleteBranch, setConfirmDeleteBranch] = useState<string | null>(null)
  const [deletingBranch, setDeletingBranch] = useState<string | null>(null)
  const [checkoutBusy, setCheckoutBusy] = useState<string | null>(null)

  const [commitMessage, setCommitMessage] = useState('')
  const [commitBusy, setCommitBusy] = useState(false)
  const [confirmRevertId, setConfirmRevertId] = useState<string | null>(null)
  const [revertingId, setRevertingId] = useState<string | null>(null)

  // PR create state
  const [prTitle, setPrTitle] = useState('')
  const [prDescription, setPrDescription] = useState('')
  const [prCreateBusy, setPrCreateBusy] = useState(false)

  // PR detail state
  const [selectedPrId, setSelectedPrId] = useState<string | null>(null)
  const [prDetail, setPrDetail] = useState<SongPrDetailResponse | null>(null)
  const [prDetailLoading, setPrDetailLoading] = useState(false)

  // PR review state
  const [reviewVerdict, setReviewVerdict] = useState<SongPrVerdict>('approve')
  const [reviewBody, setReviewBody] = useState('')
  const [reviewBusy, setReviewBusy] = useState(false)

  // PR merge / close state
  const [mergeMode, setMergeMode] = useState<SongMergeMode>('cherry-pick')
  const [selectedTrackIds, setSelectedTrackIds] = useState<string[]>([])
  const [applyMeta, setApplyMeta] = useState(false)
  const [confirmMerge, setConfirmMerge] = useState(false)
  const [mergeBusy, setMergeBusy] = useState(false)
  const [confirmClosePr, setConfirmClosePr] = useState(false)
  const [closePrBusy, setClosePrBusy] = useState(false)

  const handleBeforeAbPlay = useCallback(() => {
    const snap = transport.getSnapshot()
    if (snap.isPlaying && !snap.isRecording) {
      transport.pause()
    }
  }, [transport])

  const abPreview = usePrAbPreview({
    prId: selectedPrId,
    baseSnapshot: prDetail?.baseProject ?? null,
    headSnapshot: prDetail?.headProject ?? null,
    onBeforePlay: handleBeforeAbPlay,
  })
  const { stop: stopAbPreview } = abPreview

  useEffect(() => {
    if (subTab !== 'detail') {
      stopAbPreview()
    }
  }, [subTab, stopAbPreview])

  const handleSeekTrackClick = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width <= 0) return
    const ratio = (event.clientX - rect.left) / rect.width
    abPreview.seekByRatio(ratio)
  }

  const handleSeekTrackKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const widthText = abPreview.progressBarRef.current?.style.width ?? '0%'
    const currentRatio = (Number.parseFloat(widthText) || 0) / 100
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      abPreview.seekByRatio(currentRatio + 0.05)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      abPreview.seekByRatio(currentRatio - 0.05)
    } else if (event.key === 'Home') {
      event.preventDefault()
      abPreview.seekByRatio(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      abPreview.seekByRatio(1)
    }
  }

  const loadOverview = useCallback(
    async (allowSyncRetry = false) => {
      if (!canUseGit) {
        setOverview(null)
        setErrorMsg(null)
        return
      }
      setLoading(true)
      setErrorMsg(null)
      try {
        const data = await fetchRepoOverview(repoId)
        setOverview(data)
      } catch (error) {
        if (allowSyncRetry && error instanceof CloudApiError && error.status === 404) {
          try {
            await flushNow()
            await syncNow()
            const retried = await fetchRepoOverview(repoId)
            setOverview(retried)
            return
          } catch (retryError) {
            setErrorMsg(
              retryError instanceof Error
                ? retryError.message
                : '履歴・提案データの読み込みに失敗しました。',
            )
            return
          }
        }
        setErrorMsg(
          error instanceof Error
            ? error.message
            : '履歴・提案データの読み込みに失敗しました。',
        )
      } finally {
        setLoading(false)
      }
    },
    [canUseGit, flushNow, repoId, syncNow],
  )

  const openPrDetail = useCallback(
    async (prId: string) => {
      if (!canUseGit) return
      setSelectedPrId(prId)
      setSubTab('detail')
      setPrDetailLoading(true)
      setErrorMsg(null)
      setConfirmMerge(false)
      setConfirmClosePr(false)
      try {
        const detail = await fetchSongPrDetail(repoId, prId)
        setPrDetail(detail)
        const changedIds = [
          ...detail.diff.added.map((t) => t.trackId),
          ...detail.diff.modified.map((t) => t.trackId),
        ]
        setSelectedTrackIds(changedIds)
        setApplyMeta(
          Boolean(
            detail.diff.bpmChanged ||
              detail.diff.timeSignatureChanged ||
              detail.diff.masteringChanged,
          ),
        )
      } catch (error) {
        setErrorMsg(
          error instanceof Error ? error.message : '提案詳細の読み込みに失敗しました。',
        )
      } finally {
        setPrDetailLoading(false)
      }
    },
    [canUseGit, repoId],
  )

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadOverview(true)
    }, 0)
    return () => {
      window.clearTimeout(timer)
    }
  }, [loadOverview])

  useEffect(() => {
    if (!initialPrId || !canUseGit) return
    const timer = window.setTimeout(() => {
      void openPrDetail(initialPrId)
      onConsumeInitialPrId?.()
    }, 0)
    return () => {
      window.clearTimeout(timer)
    }
  }, [initialPrId, canUseGit, openPrDetail, onConsumeInitialPrId])

  const openPrCount = useMemo(
    () => (overview?.pullRequests ?? []).filter((pr) => pr.status === 'open').length,
    [overview],
  )

  const handleEnableCloud = async () => {
    if (enablingCloud || isReadOnly) return
    setEnablingCloud(true)
    setErrorMsg(null)
    const res = await enableProjectCloudSync(project.id)
    setEnablingCloud(false)
    if (!res.ok) {
      setErrorMsg(res.error ?? 'クラウド同期の有効化に失敗しました。')
      return
    }
    setNotice('クラウド同期を ON にしました。アレンジ分岐・履歴・採用提案を利用できます。')
  }

  const handleCheckoutBranch = async (branchName: string, workingProjectId: string | null) => {
    if (!workingProjectId || checkoutBusy) return
    if (workingProjectId === project.id) return
    setCheckoutBusy(branchName)
    setErrorMsg(null)
    try {
      await flushNow()
      if (!projects[workingProjectId]) {
        await syncNow()
      }
      navigate(`/studio/${workingProjectId}?drawer=git`)
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'アレンジの切替に失敗しました。')
    } finally {
      setCheckoutBusy(null)
    }
  }

  const handleCreateBranch = async (event: FormEvent) => {
    event.preventDefault()
    if (!canUseGit || branchBusy || isReadOnly) return
    const valid = validateBranchName(newBranchName)
    if (!valid.ok) {
      setErrorMsg(valid.error)
      return
    }
    setBranchBusy(true)
    setErrorMsg(null)
    try {
      await flushNow()
      await syncNow()
      const created = await createSongBranch(repoId, {
        name: valid.value,
        fromBranch: currentBranch,
      })
      await syncNow()
      setNewBranchName('')
      setNotice(`アレンジ「${created.branch.name}」を作成し切り替えました。`)
      navigate(`/studio/${created.workingProjectId}?drawer=git`)
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'アレンジの作成に失敗しました。')
    } finally {
      setBranchBusy(false)
    }
  }

  const handleDeleteBranch = async (branchName: string) => {
    if (!canUseGit || deletingBranch) return
    setDeletingBranch(branchName)
    setErrorMsg(null)
    try {
      await deleteSongBranch(repoId, branchName)
      setConfirmDeleteBranch(null)
      await syncNow()
      setNotice(`アレンジ「${branchName}」を削除しました。`)
      if (branchName === currentBranch) {
        const defaultBranch = overview?.branches.find((b) => b.isDefault)
        const targetId = defaultBranch?.workingProjectId ?? repoId
        navigate(`/studio/${targetId}?drawer=git`)
        return
      }
      await loadOverview()
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'アレンジの削除に失敗しました。')
    } finally {
      setDeletingBranch(null)
    }
  }

  const handleCreateCommit = async (event: FormEvent) => {
    event.preventDefault()
    if (!canUseGit || commitBusy || isReadOnly) return
    const valid = validateCommitMessage(commitMessage)
    if (!valid.ok) {
      setErrorMsg(valid.error)
      return
    }
    setCommitBusy(true)
    setErrorMsg(null)
    try {
      await flushNow()
      await syncNow()
      await createSongCommit(repoId, {
        branchName: currentBranch,
        message: valid.value,
      })
      setCommitMessage('')
      setNotice(`履歴に記録を保存しました: ${valid.value}`)
      await loadOverview()
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : '履歴の保存に失敗しました。')
    } finally {
      setCommitBusy(false)
    }
  }

  const handleRevertCommit = async (commitId: string) => {
    if (!canUseGit || revertingId || isReadOnly) return
    setRevertingId(commitId)
    setErrorMsg(null)
    try {
      const res = await revertSongCommit(repoId, {
        commitId,
        branchName: currentBranch,
      })
      await syncNow()
      setConfirmRevertId(null)
      setNotice(`この時点の音源へ戻しました（${res.commit.message}）`)
      await loadOverview()
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : '過去の履歴への復元に失敗しました。')
    } finally {
      setRevertingId(null)
    }
  }

  const handleCreatePr = async (event: FormEvent) => {
    event.preventDefault()
    if (!canUseGit || prCreateBusy || isReadOnly || !overview) return
    const titleVal = validatePrTitle(prTitle)
    if (!titleVal.ok) {
      setErrorMsg(titleVal.error)
      return
    }
    const descVal = validatePrDescription(prDescription)
    if (!descVal.ok) {
      setErrorMsg(descVal.error)
      return
    }
    setPrCreateBusy(true)
    setErrorMsg(null)
    try {
      await flushNow()
      await syncNow()
      const created = await createSongPr(repoId, {
        sourceBranch: currentBranch,
        targetBranch: overview.defaultBranch,
        title: titleVal.value,
        description: descVal.value,
      })
      setPrTitle('')
      setPrDescription('')
      setNotice(`取り込み提案 #${created.pullRequest.prNumber} を作成しました。`)
      await loadOverview()
      await openPrDetail(created.pullRequest.id)
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : '取り込み提案の作成に失敗しました。')
    } finally {
      setPrCreateBusy(false)
    }
  }

  const handleSubmitReview = async (event: FormEvent) => {
    event.preventDefault()
    if (!canUseGit || !selectedPrId || reviewBusy) return
    const bodyVal = validatePrReviewBody(reviewBody)
    if (!bodyVal.ok) {
      setErrorMsg(bodyVal.error)
      return
    }
    setReviewBusy(true)
    setErrorMsg(null)
    try {
      await createSongPrReview(repoId, selectedPrId, {
        verdict: reviewVerdict,
        body: bodyVal.value,
      })
      setReviewBody('')
      setNotice('レビューを投稿しました。')
      await Promise.all([openPrDetail(selectedPrId), loadOverview()])
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'レビューの投稿に失敗しました。')
    } finally {
      setReviewBusy(false)
    }
  }

  const toggleTrackSelection = (trackId: string) => {
    setSelectedTrackIds((prev) =>
      prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [...prev, trackId],
    )
  }

  const handleExecuteMerge = async () => {
    if (!canUseGit || !selectedPrId || mergeBusy) return
    if (mergeMode === 'cherry-pick' && selectedTrackIds.length === 0 && !applyMeta) {
      setErrorMsg('取り込むトラックまたはメタ変更を 1 つ以上選択してください。')
      return
    }
    setMergeBusy(true)
    setErrorMsg(null)
    try {
      const res = await mergeSongPr(repoId, selectedPrId, {
        mode: mergeMode,
        ...(mergeMode === 'cherry-pick' ? { selectedTrackIds, applyMeta } : {}),
      })
      await syncNow()
      setConfirmMerge(false)
      setNotice(`提案 #${res.pullRequest.prNumber} を本編に採用しました。`)
      await Promise.all([openPrDetail(selectedPrId), loadOverview()])
    } catch (error) {
      setConfirmMerge(false)
      if (error instanceof CloudApiError && error.status === 409) {
        setErrorMsg(
          '他のメンバーによる更新と競合しました。最新状態を再読み込みしましたので内容を確認してください。',
        )
        await Promise.all([openPrDetail(selectedPrId), loadOverview()])
      } else {
        setErrorMsg(error instanceof Error ? error.message : '本編への採用に失敗しました。')
      }
    } finally {
      setMergeBusy(false)
    }
  }

  const handleClosePr = async () => {
    if (!canUseGit || !selectedPrId || closePrBusy) return
    setClosePrBusy(true)
    setErrorMsg(null)
    try {
      const closed = await closeSongPr(repoId, selectedPrId)
      setConfirmClosePr(false)
      setNotice(`提案 #${closed.prNumber} を見送りにしました。`)
      await Promise.all([openPrDetail(selectedPrId), loadOverview()])
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : '見送り処理に失敗しました。')
    } finally {
      setClosePrBusy(false)
    }
  }

  if (!user) {
    return (
      <div className={styles.panel} data-testid="git-tab-panel">
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <GitBranch size={15} aria-hidden="true" className={styles.icon} />
            <h3 className={styles.sectionTitle}>アレンジ分岐・履歴・採用提案</h3>
          </div>
          <p className={styles.bodyText}>
            ログインすると、別アレンジの作成・過去の保存履歴への復元・聴き比べしながらトラック単位で本編へ採用する機能が使えます。
          </p>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={openAuthModal}
            data-testid="git-login-btn"
          >
            <LogIn size={15} aria-hidden="true" />
            <span>ログインして履歴・提案を使う</span>
          </button>
        </section>
      </div>
    )
  }

  if (project.isSeedDemo) {
    return (
      <div className={styles.panel} data-testid="git-tab-panel">
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <GitBranch size={15} aria-hidden="true" className={styles.icon} />
            <h3 className={styles.sectionTitle}>スターターデモ曲</h3>
          </div>
          <p className={styles.bodyText}>
            スターターデモは履歴・提案機能の対象外です。「共同制作」タブの「このプロジェクトを Fork」で複製すると、アレンジ分岐や採用提案を利用できます。
          </p>
        </section>
      </div>
    )
  }

  if (project.syncMode === 'local') {
    return (
      <div className={styles.panel} data-testid="git-tab-panel">
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <GitBranch size={15} aria-hidden="true" className={styles.icon} />
            <h3 className={styles.sectionTitle}>ローカル専用の曲</h3>
          </div>
          <p className={styles.bodyText}>
            現在この曲はローカル専用モードです。クラウド同期を ON にすると、アレンジ分岐・保存履歴・本編への採用提案が有効になります。
          </p>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => void handleEnableCloud()}
            disabled={enablingCloud || isReadOnly}
            data-testid="git-enable-cloud-btn"
          >
            {enablingCloud ? (
              <Loader2 size={15} aria-hidden="true" className={styles.spinIcon} />
            ) : (
              <UploadCloud size={15} aria-hidden="true" />
            )}
            <span>クラウド同期を ON にする</span>
          </button>
          {errorMsg && (
            <p className={styles.errorText} role="alert">
              {errorMsg}
            </p>
          )}
        </section>
      </div>
    )
  }

  const defaultBranchName = overview?.defaultBranch ?? DEFAULT_BRANCH_NAME
  const isDefaultBranch = currentBranch === defaultBranchName

  return (
    <div className={styles.panel} data-testid="git-tab-panel">
      <div className={styles.topBar}>
        <div className={styles.branchCurrentPill} title={`現在のアレンジ: ${currentBranch}`}>
          <GitBranch size={13} aria-hidden="true" />
          <span className={styles.branchCurrentText}>{currentBranch}</span>
        </div>
        <button
          type="button"
          className={styles.iconActionBtn}
          onClick={() => {
            void loadOverview()
            if (selectedPrId && subTab === 'detail') {
              void openPrDetail(selectedPrId)
            }
          }}
          disabled={loading}
          aria-label="履歴・提案を再読み込み"
        >
          <RefreshCw
            size={13}
            aria-hidden="true"
            className={loading ? styles.spinIcon : undefined}
          />
          <span>更新</span>
        </button>
      </div>

      <div className={styles.subTabs} role="tablist" aria-label="履歴・提案機能切替">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'branches'}
          className={`${styles.subTabBtn} ${subTab === 'branches' ? styles.subTabActive : ''}`}
          onClick={() => setSubTab('branches')}
          data-testid="git-subtab-branches"
        >
          <History size={13} aria-hidden="true" />
          <span>アレンジ・履歴</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'prs'}
          className={`${styles.subTabBtn} ${subTab === 'prs' ? styles.subTabActive : ''}`}
          onClick={() => setSubTab('prs')}
          data-testid="git-subtab-prs"
        >
          <GitPullRequest size={13} aria-hidden="true" />
          <span>採用提案</span>
          {openPrCount > 0 && (
            <span className={`${styles.countBadge} tabular-nums`}>{openPrCount}</span>
          )}
        </button>
        {selectedPrId && (
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'detail'}
            className={`${styles.subTabBtn} ${subTab === 'detail' ? styles.subTabActive : ''}`}
            onClick={() => setSubTab('detail')}
            data-testid="git-subtab-detail"
          >
            <GitMerge size={13} aria-hidden="true" />
            <span>提案詳細</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <p className={styles.errorBanner} role="alert" data-testid="git-error-banner">
          <AlertTriangle size={14} aria-hidden="true" className={styles.errorIcon} />
          <span>{errorMsg}</span>
        </p>
      )}

      {subTab === 'branches' && (
        <>
          <section className={styles.section} aria-label="アレンジ一覧と新規作成">
            <div className={styles.sectionHeader}>
              <GitBranch size={14} aria-hidden="true" className={styles.icon} />
              <h3 className={styles.sectionTitle}>
                アレンジ（別案）（{overview?.branches.length ?? 0}）
              </h3>
            </div>

            {overview && overview.branches.length > 0 ? (
              <ul className={styles.branchList}>
                {overview.branches.map((b) => {
                  const isCurrent =
                    b.name === currentBranch || b.workingProjectId === project.id
                  const isConfirming = confirmDeleteBranch === b.name
                  return (
                    <li
                      key={b.id}
                      className={`${styles.branchItem} ${
                        isCurrent ? styles.branchItemActive : ''
                      }`}
                    >
                      <div className={styles.branchRow}>
                        <button
                          type="button"
                          className={styles.branchCheckoutBtn}
                          disabled={
                            isCurrent || !b.workingProjectId || checkoutBusy !== null
                          }
                          onClick={() =>
                            void handleCheckoutBranch(b.name, b.workingProjectId)
                          }
                          title={
                            isCurrent
                              ? '現在作業中のアレンジ'
                              : `${b.name} へ切り替え`
                          }
                          data-testid={`git-branch-item-${b.name}`}
                        >
                          <span className={styles.branchName}>{b.name}</span>
                          {b.isDefault && <span className={styles.defaultTag}>本編</span>}
                          {isCurrent && <span className={styles.currentTag}>現在</span>}
                        </button>

                        {!b.isDefault && !isReadOnly && (
                          <button
                            type="button"
                            className={styles.dangerIconBtn}
                            onClick={() =>
                              setConfirmDeleteBranch(isConfirming ? null : b.name)
                            }
                            aria-label={`アレンジ ${b.name} を削除`}
                            data-testid={`git-branch-delete-btn-${b.name}`}
                          >
                            <Trash2 size={13} aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      {isConfirming && (
                        <div
                          className={styles.inlineConfirm}
                          role="alertdialog"
                          aria-label={`アレンジ ${b.name} の削除確認`}
                        >
                          <span className={styles.confirmLabel}>
                            アレンジ「{b.name}」を削除しますか？
                          </span>
                          <div className={styles.confirmBtns}>
                            <button
                              type="button"
                              className={styles.miniSecondaryBtn}
                              onClick={() => setConfirmDeleteBranch(null)}
                              disabled={deletingBranch !== null}
                            >
                              キャンセル
                            </button>
                            <button
                              type="button"
                              className={styles.miniDangerBtn}
                              onClick={() => void handleDeleteBranch(b.name)}
                              disabled={deletingBranch !== null}
                              data-testid={`git-branch-delete-confirm-${b.name}`}
                            >
                              {deletingBranch === b.name ? '削除中…' : '削除'}
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className={styles.mutedText}>
                {loading ? '読み込み中…' : 'アレンジ情報を取得しています。'}
              </p>
            )}

            <form
              className={styles.inlineForm}
              onSubmit={(e) => void handleCreateBranch(e)}
            >
              <input
                type="text"
                value={newBranchName}
                maxLength={MAX_BRANCH_NAME_LENGTH}
                onChange={(e) => setNewBranchName(e.target.value)}
                placeholder="例: chorus-guitar-v2"
                className={styles.textInput}
                aria-label="新しいアレンジ名"
                disabled={branchBusy || isReadOnly}
                data-testid="git-new-branch-input"
              />
              <button
                type="submit"
                className={styles.primaryMiniBtn}
                disabled={branchBusy || isReadOnly || newBranchName.trim().length === 0}
                data-testid="git-create-branch-btn"
              >
                {branchBusy ? (
                  <Loader2 size={14} aria-hidden="true" className={styles.spinIcon} />
                ) : (
                  <Plus size={14} aria-hidden="true" />
                )}
                <span>作成</span>
              </button>
            </form>
          </section>

          <section className={styles.section} aria-label="履歴に記録">
            <div className={styles.sectionHeader}>
              <GitCommitHorizontal size={14} aria-hidden="true" className={styles.icon} />
              <h3 className={styles.sectionTitle}>今の状態を履歴に記録</h3>
            </div>
            <form
              className={styles.stackForm}
              onSubmit={(e) => void handleCreateCommit(e)}
            >
              <input
                type="text"
                value={commitMessage}
                maxLength={MAX_COMMIT_MESSAGE_LENGTH}
                onChange={(e) => setCommitMessage(e.target.value)}
                placeholder="例: リードギターのソロテイクを追加"
                className={styles.textInput}
                aria-label="記録メモ"
                disabled={commitBusy || isReadOnly}
                data-testid="git-commit-msg-input"
              />
              <button
                type="submit"
                className={styles.primaryBtn}
                disabled={commitBusy || isReadOnly || commitMessage.trim().length === 0}
                data-testid="git-commit-submit-btn"
              >
                {commitBusy ? (
                  <Loader2 size={14} aria-hidden="true" className={styles.spinIcon} />
                ) : (
                  <Check size={14} aria-hidden="true" />
                )}
                <span>{commitBusy ? '同期して保存中…' : `${currentBranch} に記録を保存`}</span>
              </button>
            </form>
          </section>

          <section className={styles.section} aria-label="保存履歴">
            <div className={styles.sectionHeader}>
              <History size={14} aria-hidden="true" className={styles.icon} />
              <h3 className={styles.sectionTitle}>
                保存履歴（{overview?.commits.length ?? 0}）
              </h3>
            </div>

            {overview && overview.commits.length > 0 ? (
              <ul className={styles.commitList}>
                {overview.commits.map((commit) => {
                  const isConfirming = confirmRevertId === commit.id
                  return (
                    <li key={commit.id} className={styles.commitItem}>
                      <div className={styles.commitTop}>
                        <span className={styles.commitBranchTag}>{commit.branchName}</span>
                        <span className={styles.commitAuthor}>@{commit.authorUsername}</span>
                        <span className={`${styles.commitTime} tabular-nums`}>
                          {formatShortTime(commit.createdAt)}
                        </span>
                      </div>
                      <p className={styles.commitMsg}>{commit.message}</p>
                      {!isReadOnly && (
                        <div className={styles.commitFooter}>
                          <button
                            type="button"
                            className={styles.miniSecondaryBtn}
                            onClick={() =>
                              setConfirmRevertId(isConfirming ? null : commit.id)
                            }
                            data-testid={`git-revert-btn-${commit.id}`}
                          >
                            <RotateCcw size={12} aria-hidden="true" />
                            <span>この時点の音源に戻す</span>
                          </button>
                        </div>
                      )}

                      {isConfirming && (
                        <div
                          className={styles.inlineConfirm}
                          role="alertdialog"
                          aria-label="履歴からの復元確認"
                        >
                          <span className={styles.confirmLabel}>
                            「{currentBranch}」をこの時点の音源に戻しますか？（履歴は残ります）
                          </span>
                          <div className={styles.confirmBtns}>
                            <button
                              type="button"
                              className={styles.miniSecondaryBtn}
                              onClick={() => setConfirmRevertId(null)}
                              disabled={revertingId !== null}
                            >
                              キャンセル
                            </button>
                            <button
                              type="button"
                              className={styles.miniPrimaryBtn}
                              onClick={() => void handleRevertCommit(commit.id)}
                              disabled={revertingId !== null}
                            >
                              {revertingId === commit.id ? '復元中…' : '戻す'}
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className={styles.mutedText}>まだ保存履歴がありません。</p>
            )}
          </section>
        </>
      )}

      {subTab === 'prs' && (
        <>
          {!isDefaultBranch && (
            <section className={styles.section} aria-label="本編へ取り込む提案を作成">
              <div className={styles.sectionHeader}>
                <GitPullRequest size={14} aria-hidden="true" className={styles.icon} />
                <h3 className={styles.sectionTitle}>
                  本編へ取り込む提案を作成（{currentBranch} → {defaultBranchName}）
                </h3>
              </div>
              <form
                className={styles.stackForm}
                onSubmit={(e) => void handleCreatePr(e)}
              >
                <input
                  type="text"
                  value={prTitle}
                  maxLength={MAX_PR_TITLE_LENGTH}
                  onChange={(e) => setPrTitle(e.target.value)}
                  placeholder="提案タイトル（例: ギターソロとサビのハモリを追加）"
                  className={styles.textInput}
                  aria-label="提案タイトル"
                  disabled={prCreateBusy || isReadOnly}
                  data-testid="git-pr-title-input"
                />
                <textarea
                  value={prDescription}
                  maxLength={MAX_PR_DESCRIPTION_LENGTH}
                  onChange={(e) => setPrDescription(e.target.value)}
                  placeholder="変更点のメモ（任意）"
                  rows={2}
                  className={styles.textArea}
                  aria-label="提案の説明"
                  disabled={prCreateBusy || isReadOnly}
                  data-testid="git-pr-desc-input"
                />
                <button
                  type="submit"
                  className={styles.primaryBtn}
                  disabled={prCreateBusy || isReadOnly || prTitle.trim().length === 0}
                  data-testid="git-pr-create-btn"
                >
                  {prCreateBusy ? (
                    <Loader2 size={14} aria-hidden="true" className={styles.spinIcon} />
                  ) : (
                    <GitPullRequest size={14} aria-hidden="true" />
                  )}
                  <span>{prCreateBusy ? '作成中…' : '取り込み提案を作成'}</span>
                </button>
              </form>
            </section>
          )}

          <section className={styles.section} aria-label="取り込み提案一覧">
            <div className={styles.sectionHeader}>
              <GitPullRequest size={14} aria-hidden="true" className={styles.icon} />
              <h3 className={styles.sectionTitle}>
                取り込み提案（{overview?.pullRequests.length ?? 0}）
              </h3>
            </div>

            {overview && overview.pullRequests.length > 0 ? (
              <ul className={styles.prList}>
                {overview.pullRequests.map((pr) => (
                  <li key={pr.id}>
                    <button
                      type="button"
                      className={styles.prRowBtn}
                      onClick={() => void openPrDetail(pr.id)}
                      data-testid={`git-pr-item-${pr.prNumber}`}
                    >
                      <div className={styles.prRowTop}>
                        <span className={`${styles.prNumber} tabular-nums`}>
                          #{pr.prNumber}
                        </span>
                        <span
                          className={`${styles.prStatusBadge} ${
                            pr.status === 'open'
                              ? styles.prStatusOpen
                              : pr.status === 'merged'
                                ? styles.prStatusMerged
                                : styles.prStatusClosed
                          }`}
                        >
                          {prStatusLabel(pr.status)}
                        </span>
                        {pr.approveCount > 0 && (
                          <span className={`${styles.approveBadge} tabular-nums`}>
                            <CheckCircle2 size={11} aria-hidden="true" />
                            <span>{pr.approveCount}</span>
                          </span>
                        )}
                      </div>
                      <span className={styles.prTitle}>{pr.title}</span>
                      <span className={styles.prMeta}>
                        {pr.sourceBranch} → {pr.targetBranch} · @{pr.authorUsername}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.mutedText}>
                まだ取り込み提案はありません。別アレンジを作成すると {defaultBranchName}（本編）へ取り込みを提案できます。
              </p>
            )}
          </section>
        </>
      )}

      {subTab === 'detail' && (
        <>
          <button
            type="button"
            className={styles.backToPrListBtn}
            onClick={() => {
              abPreview.stop()
              setSubTab('prs')
            }}
          >
            <ArrowLeft size={13} aria-hidden="true" />
            <span>提案一覧へ戻る</span>
          </button>

          {prDetailLoading || !prDetail ? (
            <div className={styles.section}>
              <p className={styles.mutedText}>提案の詳細を読み込んでいます…</p>
            </div>
          ) : (
            <>
              <section className={styles.section} aria-label="提案の概要">
                <div className={styles.prRowTop}>
                  <span className={`${styles.prNumber} tabular-nums`}>
                    #{prDetail.pullRequest.prNumber}
                  </span>
                  <span
                    className={`${styles.prStatusBadge} ${
                      prDetail.pullRequest.status === 'open'
                        ? styles.prStatusOpen
                        : prDetail.pullRequest.status === 'merged'
                          ? styles.prStatusMerged
                          : styles.prStatusClosed
                    }`}
                  >
                    {prStatusLabel(prDetail.pullRequest.status)}
                  </span>
                </div>
                <h3 className={styles.prDetailTitle}>{prDetail.pullRequest.title}</h3>
                <p className={styles.prMeta}>
                  {prDetail.pullRequest.sourceBranch} → {prDetail.pullRequest.targetBranch} · @
                  {prDetail.pullRequest.authorUsername}
                </p>
                {prDetail.pullRequest.description && (
                  <p className={styles.bodyText}>{prDetail.pullRequest.description}</p>
                )}
              </section>

              <section
                className={styles.section}
                aria-label="A/B 聴き比べ"
                data-testid="pr-ab-preview"
              >
                <div className={styles.sectionHeader}>
                  <Headphones size={14} aria-hidden="true" className={styles.icon} />
                  <h3 className={styles.sectionTitle}>A/B 聴き比べ</h3>
                </div>

                {abPreview.canPlayBase || abPreview.canPlayHead ? (
                  <>
                    <div className={styles.abBtnGrid}>
                      <button
                        type="button"
                        className={`${styles.abBtn} ${
                          abPreview.activeSide === 'base' ? styles.abBtnActive : ''
                        }`}
                        onClick={() => abPreview.playOrSwitch('base')}
                        disabled={!abPreview.canPlayBase || abPreview.loadingSide === 'base'}
                        aria-pressed={abPreview.activeSide === 'base'}
                        title={`A: 現在の本編 (${prDetail.pullRequest.targetBranch})`}
                        data-testid="pr-ab-play-base"
                      >
                        {abPreview.loadingSide === 'base' ? (
                          <Loader2 size={14} aria-hidden="true" className={styles.spinIcon} />
                        ) : abPreview.activeSide === 'base' ? (
                          <Pause size={14} aria-hidden="true" />
                        ) : (
                          <Play size={14} aria-hidden="true" />
                        )}
                        <span className={styles.abBtnLabel}>
                          A: 現在の本編 ({prDetail.pullRequest.targetBranch})
                        </span>
                      </button>

                      <button
                        type="button"
                        className={`${styles.abBtn} ${
                          abPreview.activeSide === 'head' ? styles.abBtnActive : ''
                        }`}
                        onClick={() => abPreview.playOrSwitch('head')}
                        disabled={!abPreview.canPlayHead || abPreview.loadingSide === 'head'}
                        aria-pressed={abPreview.activeSide === 'head'}
                        title={`B: 提案アレンジ (${prDetail.pullRequest.sourceBranch})`}
                        data-testid="pr-ab-play-head"
                      >
                        {abPreview.loadingSide === 'head' ? (
                          <Loader2 size={14} aria-hidden="true" className={styles.spinIcon} />
                        ) : abPreview.activeSide === 'head' ? (
                          <Pause size={14} aria-hidden="true" />
                        ) : (
                          <Play size={14} aria-hidden="true" />
                        )}
                        <span className={styles.abBtnLabel}>
                          B: 提案アレンジ ({prDetail.pullRequest.sourceBranch})
                        </span>
                      </button>
                    </div>

                    <div className={styles.abTransportRow}>
                      <div
                        role="slider"
                        tabIndex={0}
                        aria-label="聴き比べ再生位置"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={0}
                        aria-valuetext="クリックまたは左右キーで再生位置を移動"
                        className={styles.abSeekTrack}
                        onClick={handleSeekTrackClick}
                        onKeyDown={handleSeekTrackKeyDown}
                        data-testid="pr-ab-seek-bar"
                      >
                        <div className={styles.abSeekRail}>
                          <div
                            ref={abPreview.progressBarRef}
                            className={styles.abSeekFill}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        className={styles.abStopBtn}
                        onClick={abPreview.stop}
                        disabled={abPreview.activeSide === null && abPreview.loadingSide === null}
                        aria-label="聴き比べ再生を停止"
                        title="停止"
                        data-testid="pr-ab-stop"
                      >
                        <Square size={12} aria-hidden="true" />
                      </button>
                    </div>

                    <p className={styles.abHint}>
                      再生中に A / B を押すと、同じ位置から瞬時に聴き比べできます。
                    </p>
                    {abPreview.error && (
                      <p className={styles.errorText} role="alert">
                        {abPreview.error}
                      </p>
                    )}
                  </>
                ) : (
                  <p className={styles.mutedText}>
                    この提案の聴き比べ用データはまだ利用できません。
                  </p>
                )}
              </section>

              <section className={styles.section} aria-label="変更内容（差分）">
                <div className={styles.sectionHeader}>
                  <GitMerge size={14} aria-hidden="true" className={styles.icon} />
                  <h3 className={styles.sectionTitle}>変更内容（差分）</h3>
                </div>

                <div className={styles.diffMetaList}>
                  {prDetail.diff.bpmChanged && (
                    <span className={styles.diffMetaPill}>
                      BPM: {prDetail.diff.bpmChanged.from} → {prDetail.diff.bpmChanged.to}
                    </span>
                  )}
                  {prDetail.diff.timeSignatureChanged && (
                    <span className={styles.diffMetaPill}>
                      拍子: {prDetail.diff.timeSignatureChanged.from.numerator}/
                      {prDetail.diff.timeSignatureChanged.from.denominator} →{' '}
                      {prDetail.diff.timeSignatureChanged.to.numerator}/
                      {prDetail.diff.timeSignatureChanged.to.denominator}
                    </span>
                  )}
                  {prDetail.diff.masteringChanged && (
                    <span className={styles.diffMetaPill}>マスタリング変更あり</span>
                  )}
                  {prDetail.diff.titleChanged && (
                    <span className={styles.diffMetaPill}>
                      曲名: {prDetail.diff.titleChanged.from} → {prDetail.diff.titleChanged.to}
                    </span>
                  )}
                </div>

                <ul className={styles.diffList} data-testid="git-pr-diff-list">
                  {prDetail.diff.added.map((track) => (
                    <li key={`add:${track.trackId}`} className={styles.diffAdded}>
                      <span className={styles.diffSign}>+</span>
                      <span className={styles.diffTrackName}>{track.name}</span>
                      <span className={`${styles.diffTrackMeta} tabular-nums`}>
                        {track.kind} · {track.clipCount} clip
                      </span>
                    </li>
                  ))}
                  {prDetail.diff.modified.map((track) => (
                    <li key={`mod:${track.trackId}`} className={styles.diffModified}>
                      <div className={styles.diffModHead}>
                        <span className={styles.diffSign}>~</span>
                        <span className={styles.diffTrackName}>{track.name}</span>
                      </div>
                      <div className={styles.diffTagRow}>
                        {track.changes.map((tag) => (
                          <span key={tag} className={styles.diffChangeTag}>
                            {CHANGE_TAG_LABEL[tag]}
                          </span>
                        ))}
                      </div>
                    </li>
                  ))}
                  {prDetail.diff.removed.map((track) => (
                    <li key={`rem:${track.trackId}`} className={styles.diffRemoved}>
                      <span className={styles.diffSign}>-</span>
                      <span className={styles.diffTrackName}>{track.name}</span>
                      <span className={`${styles.diffTrackMeta} tabular-nums`}>
                        {track.kind} · {track.clipCount} clip
                      </span>
                    </li>
                  ))}
                </ul>

                {prDetail.diff.added.length === 0 &&
                  prDetail.diff.modified.length === 0 &&
                  prDetail.diff.removed.length === 0 &&
                  !prDetail.diff.bpmChanged &&
                  !prDetail.diff.timeSignatureChanged &&
                  !prDetail.diff.masteringChanged && (
                    <p className={styles.mutedText}>差分はありません。</p>
                  )}

                {prDetail.diff.unchangedCount > 0 && (
                  <p className={styles.mutedText}>
                    変更なしトラック: {prDetail.diff.unchangedCount} 件
                  </p>
                )}
              </section>

              <section className={styles.section} aria-label="レビュー">
                <div className={styles.sectionHeader}>
                  <MessageSquare size={14} aria-hidden="true" className={styles.icon} />
                  <h3 className={styles.sectionTitle}>
                    レビュー（{prDetail.reviews.length}）
                  </h3>
                </div>

                {prDetail.reviews.length > 0 ? (
                  <ul className={styles.reviewList}>
                    {prDetail.reviews.map((rev) => (
                      <li key={rev.id} className={styles.reviewItem}>
                        <div className={styles.commitTop}>
                          <span
                            className={`${styles.verdictBadge} ${
                              rev.verdict === 'approve'
                                ? styles.verdictApprove
                                : rev.verdict === 'request_changes'
                                  ? styles.verdictChanges
                                  : styles.verdictComment
                            }`}
                          >
                            {verdictLabel(rev.verdict)}
                          </span>
                          <span className={styles.commitAuthor}>
                            @{rev.reviewerUsername}
                          </span>
                          <span className={`${styles.commitTime} tabular-nums`}>
                            {formatShortTime(rev.createdAt)}
                          </span>
                        </div>
                        {rev.body && <p className={styles.commitMsg}>{rev.body}</p>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.mutedText}>まだレビューはありません。</p>
                )}

                <form
                  className={styles.stackForm}
                  onSubmit={(e) => void handleSubmitReview(e)}
                >
                  <div className={styles.verdictSwitch} role="group" aria-label="レビュー判定">
                    {(
                      [
                        ['approve', '承認'],
                        ['comment', 'コメント'],
                        ['request_changes', '修正依頼'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className={`${styles.verdictBtn} ${
                          reviewVerdict === val ? styles.verdictBtnActive : ''
                        }`}
                        onClick={() => setReviewVerdict(val)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={reviewBody}
                    maxLength={MAX_PR_REVIEW_BODY_LENGTH}
                    onChange={(e) => setReviewBody(e.target.value)}
                    placeholder="レビューコメント（任意）"
                    className={styles.textInput}
                    aria-label="レビューコメント"
                    disabled={reviewBusy}
                  />
                  <button
                    type="submit"
                    className={styles.secondaryBtn}
                    disabled={reviewBusy}
                    data-testid="git-review-submit-btn"
                  >
                    {reviewBusy ? '送信中…' : 'レビューを投稿'}
                  </button>
                </form>
              </section>

              {prDetail.pullRequest.status === 'open' && !isReadOnly && (
                <section className={styles.section} aria-label="本編への採用">
                  <div className={styles.sectionHeader}>
                    <GitMerge size={14} aria-hidden="true" className={styles.icon} />
                    <h3 className={styles.sectionTitle}>本編への採用</h3>
                  </div>

                  <div className={styles.mergeModeGroup} role="radiogroup" aria-label="採用方式">
                    <label className={styles.radioRow}>
                      <input
                        type="radio"
                        name="git-merge-mode"
                        checked={mergeMode === 'cherry-pick'}
                        onChange={() => setMergeMode('cherry-pick')}
                        data-testid="git-merge-mode-cherry-pick"
                      />
                      <span>欲しいトラックだけ選んで採用</span>
                    </label>
                    <label className={styles.radioRow}>
                      <input
                        type="radio"
                        name="git-merge-mode"
                        checked={mergeMode === 'full'}
                        onChange={() => setMergeMode('full')}
                        data-testid="git-merge-mode-full"
                      />
                      <span>このアレンジをまるごと採用</span>
                    </label>
                  </div>

                  {mergeMode === 'cherry-pick' && (
                    <div className={styles.cherryPickBox}>
                      <p className={styles.mutedText}>
                        {prDetail.pullRequest.sourceBranch} から取り込むトラックを選択:
                      </p>
                      <ul className={styles.trackCheckList}>
                        {prDetail.headTracks.map((track) => (
                          <li key={track.trackId}>
                            <label className={styles.checkRow}>
                              <input
                                type="checkbox"
                                checked={selectedTrackIds.includes(track.trackId)}
                                onChange={() => toggleTrackSelection(track.trackId)}
                              />
                              <span className={styles.checkTrackName}>{track.name}</span>
                              <span className={`${styles.diffTrackMeta} tabular-nums`}>
                                {track.kind} ({track.clipCount})
                              </span>
                            </label>
                          </li>
                        ))}
                      </ul>
                      <label className={styles.checkRow}>
                        <input
                          type="checkbox"
                          checked={applyMeta}
                          onChange={(e) => setApplyMeta(e.target.checked)}
                        />
                        <span>BPM・拍子・マスタリングも取り込む</span>
                      </label>
                    </div>
                  )}

                  {!confirmMerge ? (
                    <div className={styles.mergeActionRow}>
                      <button
                        type="button"
                        className={styles.primaryBtn}
                        onClick={() => setConfirmMerge(true)}
                        disabled={
                          mergeBusy ||
                          (mergeMode === 'cherry-pick' &&
                            selectedTrackIds.length === 0 &&
                            !applyMeta)
                        }
                        data-testid="git-pr-merge-btn"
                      >
                        <GitMerge size={14} aria-hidden="true" />
                        <span>本編に採用する</span>
                      </button>
                      <button
                        type="button"
                        className={styles.dangerOutlineBtn}
                        onClick={() => setConfirmClosePr((prev) => !prev)}
                        disabled={closePrBusy}
                        data-testid="git-pr-close-btn"
                      >
                        <XCircle size={14} aria-hidden="true" />
                        <span>見送る</span>
                      </button>
                    </div>
                  ) : (
                    <div
                      className={styles.inlineConfirm}
                      role="alertdialog"
                      aria-label="本編への採用確認"
                    >
                      <span className={styles.confirmLabel}>
                        {mergeMode === 'cherry-pick'
                          ? `選択した ${selectedTrackIds.length} トラックを ${prDetail.pullRequest.targetBranch}（本編）に採用しますか？`
                          : `${prDetail.pullRequest.sourceBranch} 全体を ${prDetail.pullRequest.targetBranch}（本編）に採用しますか？`}
                      </span>
                      <div className={styles.confirmBtns}>
                        <button
                          type="button"
                          className={styles.miniSecondaryBtn}
                          onClick={() => setConfirmMerge(false)}
                          disabled={mergeBusy}
                        >
                          キャンセル
                        </button>
                        <button
                          type="button"
                          className={styles.miniPrimaryBtn}
                          onClick={() => void handleExecuteMerge()}
                          disabled={mergeBusy}
                          data-testid="git-pr-merge-confirm-btn"
                        >
                          {mergeBusy ? '採用中…' : '本編に採用する'}
                        </button>
                      </div>
                    </div>
                  )}

                  {confirmClosePr && (
                    <div
                      className={styles.inlineConfirm}
                      role="alertdialog"
                      aria-label="提案の見送り確認"
                    >
                      <span className={styles.confirmLabel}>
                        採用せずに提案 #{prDetail.pullRequest.prNumber} を見送りますか？
                      </span>
                      <div className={styles.confirmBtns}>
                        <button
                          type="button"
                          className={styles.miniSecondaryBtn}
                          onClick={() => setConfirmClosePr(false)}
                          disabled={closePrBusy}
                        >
                          キャンセル
                        </button>
                        <button
                          type="button"
                          className={styles.miniDangerBtn}
                          onClick={() => void handleClosePr()}
                          disabled={closePrBusy}
                        >
                          {closePrBusy ? '処理中…' : '見送る'}
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
