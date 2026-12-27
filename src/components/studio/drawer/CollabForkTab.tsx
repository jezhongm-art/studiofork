import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  GitFork,
  Link2,
  LogIn,
  MessageSquare,
  RefreshCw,
  Send,
  Trash2,
  UserMinus,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  createProjectComment,
  createProjectInvite,
  deleteProjectComment,
  fetchProjectCollab,
  removeProjectCollaborator,
} from '../../../cloud/cloudClient.ts'
import {
  buildInviteUrl,
  MAX_COMMENT_BODY_CHARS,
  validateCommentBody,
  type ProjectCollabSnapshot,
} from '../../../domain/collab.ts'
import { ticksToBarBeatTick } from '../../../domain/timebase.ts'
import { useAuthSync } from '../../../state/authSyncContext.ts'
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

function formatShortTime(ms: number): string {
  return new Intl.DateTimeFormat('ja-JP', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms))
}

export function CollabForkTab() {
  const navigate = useNavigate()
  const { forkExistingProject, isReadOnly } = useProjects()
  const { project, transport, seek, setNotice } = useStudioSession()
  const {
    user,
    bands,
    roleByProjectId,
    conflictByProjectId,
    openAuthModal,
    syncNow,
    resolveProjectConflict,
    updateProjectCollabMeta,
  } = useAuthSync()

  const [collab, setCollab] = useState<ProjectCollabSnapshot | null>(null)
  const [loading, setLoading] = useState(false)
  const [collabError, setCollabError] = useState<string | null>(null)
  const [inviteUrl, setInviteUrl] = useState<string | null>(null)
  const [inviteCopied, setInviteCopied] = useState(false)
  const [inviteBusy, setInviteBusy] = useState(false)
  const [commentBody, setCommentBody] = useState('')
  const [commentBusy, setCommentBusy] = useState(false)
  const [conflictBusy, setConflictBusy] = useState(false)
  const [currentTick, setCurrentTick] = useState(() => transport.getCurrentTick())

  const conflict = conflictByProjectId[project.id]
  const myRole = collab?.myRole ?? roleByProjectId[project.id] ?? 'owner'
  const isOwner = myRole === 'owner'
  const canUseCollab = Boolean(user) && !project.isSeedDemo
  const sharedBand = project.bandId
    ? (bands.find((band) => band.id === project.bandId) ?? null)
    : null
  const bandMembers = sharedBand?.members ?? []
  const hasBandMembers = Boolean(
    sharedBand && (bandMembers.length > 0 || sharedBand.memberCount > 0),
  )

  useEffect(() => {
    return transport.subscribeFrame((tick) => {
      setCurrentTick(tick)
    })
  }, [transport])

  const loadCollab = useCallback(async () => {
    if (!canUseCollab) {
      setCollab(null)
      setCollabError(null)
      return
    }
    setLoading(true)
    setCollabError(null)
    try {
      const snapshot = await fetchProjectCollab(project.id)
      setCollab(snapshot)
      updateProjectCollabMeta(project.id, {
        version: snapshot.version,
        role: snapshot.myRole,
        collaboratorCount: snapshot.collaborators.length,
      })
    } catch (error) {
      setCollabError(
        error instanceof Error
          ? error.message
          : '共同制作情報の読み込みに失敗しました。先に同期を実行してください。',
      )
    } finally {
      setLoading(false)
    }
  }, [canUseCollab, project.id, updateProjectCollabMeta])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCollab()
    }, 0)
    return () => {
      window.clearTimeout(timer)
    }
  }, [loadCollab])

  const handleSyncAndRefresh = async () => {
    setLoading(true)
    await syncNow()
    await loadCollab()
  }

  const handleCreateInvite = async () => {
    if (!canUseCollab || !isOwner || inviteBusy) return
    setInviteBusy(true)
    setCollabError(null)
    try {
      const res = await createProjectInvite(project.id)
      const origin = typeof window !== 'undefined' ? window.location.origin : ''
      const url = buildInviteUrl(origin, res.token)
      setInviteUrl(url)
      try {
        await navigator.clipboard.writeText(url)
        setInviteCopied(true)
        window.setTimeout(() => setInviteCopied(false), 2500)
      } catch {
        setInviteCopied(false)
      }
    } catch (error) {
      setCollabError(error instanceof Error ? error.message : '招待リンクの作成に失敗しました。')
    } finally {
      setInviteBusy(false)
    }
  }

  const handleCopyInvite = async () => {
    if (!inviteUrl) return
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setInviteCopied(true)
      window.setTimeout(() => setInviteCopied(false), 2000)
    } catch {
      setCollabError('クリップボードへのコピーに失敗しました。')
    }
  }

  const handleRemoveCollaborator = async (targetUserId: string, isSelf: boolean) => {
    setCollabError(null)
    try {
      await removeProjectCollaborator(project.id, targetUserId)
      if (isSelf) {
        setNotice('共同制作から退出しました。')
        await syncNow()
        navigate('/projects')
        return
      }
      await loadCollab()
    } catch (error) {
      setCollabError(error instanceof Error ? error.message : 'メンバー解除に失敗しました。')
    }
  }

  const handleSubmitComment = async (event: FormEvent) => {
    event.preventDefault()
    if (!canUseCollab || commentBusy) return
    const validated = validateCommentBody(commentBody)
    if (!validated.ok) {
      setCollabError(validated.error)
      return
    }
    setCommentBusy(true)
    setCollabError(null)
    try {
      const tick = transport.getCurrentTick()
      const created = await createProjectComment(project.id, validated.value, tick)
      setCollab((prev) =>
        prev ? { ...prev, comments: [...prev.comments, created] } : prev,
      )
      setCommentBody('')
    } catch (error) {
      setCollabError(error instanceof Error ? error.message : 'コメントの投稿に失敗しました。')
    } finally {
      setCommentBusy(false)
    }
  }

  const handleDeleteComment = async (commentId: string) => {
    setCollabError(null)
    try {
      await deleteProjectComment(project.id, commentId)
      setCollab((prev) =>
        prev ? { ...prev, comments: prev.comments.filter((c) => c.id !== commentId) } : prev,
      )
    } catch (error) {
      setCollabError(error instanceof Error ? error.message : 'コメントの削除に失敗しました。')
    }
  }

  const handleResolveConflict = async (strategy: 'take-remote' | 'force-local') => {
    if (conflictBusy) return
    setConflictBusy(true)
    setCollabError(null)
    const res = await resolveProjectConflict(project.id, strategy)
    setConflictBusy(false)
    if (!res.ok) {
      setCollabError(res.error ?? '競合の解決に失敗しました。')
      return
    }
    setNotice(
      strategy === 'take-remote'
        ? 'クラウド上の最新版を取り込みました。'
        : '自分の変更でクラウドを上書きしました。',
    )
    await loadCollab()
  }

  const handleFork = () => {
    const forked = forkExistingProject(project.id)
    if (forked) {
      navigate(`/studio/${forked.id}`)
    }
  }

  return (
    <div className={styles.panel}>
      {conflict && (
        <section className={styles.conflictBanner} role="alert" aria-label="編集競合の解決">
          <div className={styles.sectionHeader}>
            <AlertTriangle size={15} aria-hidden="true" className={styles.warnIcon} />
            <h3 className={styles.sectionTitle}>他のメンバーと更新が競合しました</h3>
          </div>
          <p className={styles.bodyText}>
            クラウドに v{conflict.remoteVersion}（{formatShortTime(conflict.remoteUpdatedAt)} 更新）があります。残す版を選んでください。
          </p>
          <div className={styles.conflictActions}>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => void handleResolveConflict('take-remote')}
              disabled={conflictBusy}
            >
              クラウドの最新版を使う
            </button>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => void handleResolveConflict('force-local')}
              disabled={conflictBusy}
            >
              自分の変更でクラウドを上書き
            </button>
          </div>
        </section>
      )}

      <section className={styles.section} aria-label="共同制作メンバーと招待リンク">
        <div className={styles.sectionHeaderRow}>
          <div className={styles.sectionHeader}>
            <Users size={15} aria-hidden="true" className={styles.icon} />
            <h3 className={styles.sectionTitle}>メンバーと招待</h3>
          </div>
          {canUseCollab && (
            <button
              type="button"
              className={styles.iconActionBtn}
              onClick={() => void handleSyncAndRefresh()}
              disabled={loading}
              aria-label="最新状態を同期"
              title="最新状態を同期"
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>同期</span>
            </button>
          )}
        </div>

        {!user ? (
          <>
            <p className={styles.bodyText}>
              ログインすると、メンバーを招待して一緒に編集したり、曲の途中にコメントを残したりできます。
            </p>
            <button type="button" className={styles.primaryBtn} onClick={openAuthModal}>
              <LogIn size={15} aria-hidden="true" />
              <span>ログインして共同制作を始める</span>
            </button>
          </>
        ) : project.isSeedDemo ? (
          <p className={styles.bodyText}>
            スターターデモは共同制作の対象外です。下の「このプロジェクトを Fork」で自分用に複製すると招待リンクを発行できます。
          </p>
        ) : (
          <>
            <p className={styles.bodyText}>
              複数人で同時に編集するときは『Git』タブで自分のブランチを作って作業し、PRでマージすると上書き競合を防げます。
            </p>
            {isOwner && (
              <div className={styles.inviteControls}>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={() => void handleCreateInvite()}
                  disabled={inviteBusy}
                >
                  <Link2 size={15} aria-hidden="true" />
                  <span>{inviteBusy ? '作成中…' : '招待リンクを作成してコピー'}</span>
                </button>

                {inviteUrl && (
                  <div className={styles.inviteLinkRow}>
                    <input
                      type="text"
                      readOnly
                      value={inviteUrl}
                      className={styles.inviteInput}
                      aria-label="招待リンク URL"
                      onFocus={(e) => e.currentTarget.select()}
                    />
                    <button
                      type="button"
                      className={styles.copyBtn}
                      onClick={() => void handleCopyInvite()}
                      aria-label="招待リンクをコピー"
                    >
                      {inviteCopied ? (
                        <Check size={14} aria-hidden="true" />
                      ) : (
                        <Copy size={14} aria-hidden="true" />
                      )}
                      <span>{inviteCopied ? '済' : 'コピー'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {collabError && (
              <p className={styles.errorText} role="alert">
                {collabError}
              </p>
            )}

            {sharedBand && (
              <div className={styles.bandMembersBox} data-testid="collab-band-members">
                <div className={styles.bandMembersHeader}>
                  <span className={styles.bandMembersTitle}>
                    バンド共有メンバー（{bandMembers.length || sharedBand.memberCount} 人）
                  </span>
                  <span className={styles.bandNamePill}>{sharedBand.name}</span>
                </div>
                {bandMembers.length > 0 && (
                  <ul className={styles.memberList} aria-label="バンド共有メンバー一覧">
                    {bandMembers.map((member) => (
                      <li key={member.userId} className={styles.memberRow}>
                        <span className={styles.memberName}>@{member.username}</span>
                        <span
                          className={
                            member.role === 'owner' ? styles.roleBadge : styles.roleBadgeMuted
                          }
                        >
                          {member.role === 'owner' ? 'オーナー' : 'バンドメンバー'}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {collab && (!sharedBand || collab.collaborators.length > 0) && (
              <ul className={styles.memberList} aria-label="参加メンバー一覧">
                {!sharedBand && (
                  <li className={styles.memberRow}>
                    <span className={styles.memberName}>@{collab.owner.username}</span>
                    <span className={styles.roleBadge}>オーナー</span>
                  </li>
                )}
                {collab.collaborators.map((member) => {
                  const isSelf = member.userId === user.id
                  const canRemove = isOwner || isSelf
                  return (
                    <li key={member.userId} className={styles.memberRow}>
                      <span className={styles.memberName}>@{member.username}</span>
                      <div className={styles.memberRight}>
                        <span className={styles.roleBadgeMuted}>編集者</span>
                        {canRemove && (
                          <button
                            type="button"
                            className={styles.removeMemberBtn}
                            onClick={() => void handleRemoveCollaborator(member.userId, isSelf)}
                            aria-label={
                              isSelf
                                ? 'この共同制作から退出'
                                : `@${member.username} の参加を解除`
                            }
                          >
                            <UserMinus size={13} aria-hidden="true" />
                            <span>{isSelf ? '退出' : '解除'}</span>
                          </button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}

            {collab && collab.collaborators.length === 0 && !hasBandMembers && (
              <p className={styles.mutedText}>
                まだ参加メンバーはいません。招待リンク（有効期限 7 日）を共有してください。
              </p>
            )}
          </>
        )}
      </section>

      {canUseCollab && (
        <section className={styles.section} aria-label="タイムスタンプ付きコメント">
          <div className={styles.sectionHeader}>
            <MessageSquare size={15} aria-hidden="true" className={styles.icon} />
            <h3 className={styles.sectionTitle}>再生位置へのコメント</h3>
          </div>

          <form className={styles.commentForm} onSubmit={(e) => void handleSubmitComment(e)}>
            <div className={styles.commentMetaRow}>
              <span className={`${styles.tickPill} tabular-nums`}>
                <Clock size={12} aria-hidden="true" />
                <span>{ticksToBarBeatTick(currentTick)}</span>
              </span>
              <span className={`${styles.charCount} tabular-nums`}>
                {commentBody.trim().length}/{MAX_COMMENT_BODY_CHARS}
              </span>
            </div>
            <div className={styles.commentInputRow}>
              <input
                type="text"
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                maxLength={MAX_COMMENT_BODY_CHARS}
                placeholder="この位置へのメモ・フィードバックを入力"
                className={styles.commentInput}
                aria-label="タイムスタンプコメント"
                disabled={commentBusy}
              />
              <button
                type="submit"
                className={styles.sendBtn}
                disabled={commentBusy || commentBody.trim().length === 0}
                aria-label="コメントを投稿"
              >
                <Send size={14} aria-hidden="true" />
              </button>
            </div>
          </form>

          {collab && collab.comments.length > 0 ? (
            <ul className={styles.commentList}>
              {collab.comments.map((comment) => {
                const canDelete = isOwner || comment.authorId === user?.id
                return (
                  <li key={comment.id} className={styles.commentItem}>
                    <div className={styles.commentTop}>
                      <button
                        type="button"
                        className={`${styles.seekBadge} tabular-nums`}
                        onClick={() => seek(comment.tick)}
                        title="この位置へシーク"
                        aria-label={`${ticksToBarBeatTick(comment.tick)} へ移動`}
                      >
                        {ticksToBarBeatTick(comment.tick)}
                      </button>
                      <span className={styles.commentAuthor}>@{comment.authorUsername}</span>
                      <span className={`${styles.commentTime} tabular-nums`}>
                        {formatShortTime(comment.createdAt)}
                      </span>
                      {canDelete && (
                        <button
                          type="button"
                          className={styles.deleteCommentBtn}
                          onClick={() => void handleDeleteComment(comment.id)}
                          aria-label="コメントを削除"
                        >
                          <Trash2 size={12} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <p className={styles.commentBody}>{comment.body}</p>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className={styles.mutedText}>
              まだコメントはありません。小節位置に紐づけてメモを残せます。
            </p>
          )}
        </section>
      )}

      <section className={styles.section} aria-label="Fork 系譜">
        <div className={styles.sectionHeader}>
          <GitFork size={15} aria-hidden="true" className={styles.icon} />
          <h3 className={styles.sectionTitle}>複製元と Fork</h3>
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
    </div>
  )
}
