import { AlertCircle, ArrowRight, CheckCircle2, LogIn, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { acceptProjectInvite, fetchInvitePreview } from '../cloud/cloudClient.ts'
import type { ProjectInvitePreview } from '../domain/collab.ts'
import { useAuthSync } from '../state/authSyncContext.ts'
import styles from './InvitePage.module.css'

function formatExpiry(ms: number): string {
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms))
}

export function InvitePage() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const { user, openAuthModal, syncNow } = useAuthSync()

  const [lookup, setLookup] = useState<{
    readonly requestedToken: string
    readonly invite: ProjectInvitePreview | null
    readonly error: string | null
  } | null>(null)
  const [acceptError, setAcceptError] = useState<string | null>(null)
  const [accepting, setAccepting] = useState(false)

  useEffect(() => {
    if (!token) {
      return
    }
    let active = true
    void fetchInvitePreview(token)
      .then((preview) => {
        if (!active) return
        setLookup({ requestedToken: token, invite: preview, error: null })
      })
      .catch((err) => {
        if (!active) return
        setLookup({
          requestedToken: token,
          invite: null,
          error: err instanceof Error ? err.message : '招待情報の取得に失敗しました。',
        })
      })
    return () => {
      active = false
    }
  }, [token])

  const loading = Boolean(token) && (!lookup || lookup.requestedToken !== token)
  const invite = lookup && lookup.requestedToken === token ? lookup.invite : null
  const error = acceptError ?? (lookup && lookup.requestedToken === token ? lookup.error : null)

  const handleAccept = async () => {
    if (!token || !user || accepting) return
    setAccepting(true)
    setAcceptError(null)
    try {
      const res = await acceptProjectInvite(token)
      await syncNow()
      navigate(`/studio/${res.projectId}`)
    } catch (err) {
      setAcceptError(err instanceof Error ? err.message : '招待の受諾に失敗しました。')
      setAccepting(false)
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-label="共同制作の招待">
        <div className={styles.badge}>
          <Users size={15} aria-hidden="true" />
          <span>StudioFork 共同制作の招待</span>
        </div>

        {loading ? (
          <p className={styles.desc}>招待リンクを確認しています…</p>
        ) : !invite ? (
          <>
            <h1 className={styles.title}>招待リンクが見つかりません</h1>
            <p className={styles.desc}>
              URL が正しくないか、すでに無効になっています。招待者に新しいリンクの発行を依頼してください。
            </p>
            <div className={styles.actions}>
              <Link to="/" className={styles.secondaryBtn}>
                ホームへ戻る
              </Link>
            </div>
          </>
        ) : !invite.valid ? (
          <>
            <h1 className={styles.title}>この招待リンクは有効期限切れです</h1>
            <p className={styles.desc}>
              「{invite.projectTitle}」（@{invite.inviterUsername}）への招待は期限が切れているか、プロジェクトが削除されています。
            </p>
            <div className={styles.actions}>
              <Link to="/" className={styles.secondaryBtn}>
                ホームへ戻る
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 className={styles.title}>{invite.projectTitle}</h1>
            <p className={styles.desc}>
              <strong>@{invite.inviterUsername}</strong> さんから共同制作（編集者）へ招待されています。
            </p>

            <dl className={styles.metaList}>
              <div className={styles.metaRow}>
                <dt className={styles.dt}>権限</dt>
                <dd className={styles.dd}>編集者（Editor）</dd>
              </div>
              <div className={styles.metaRow}>
                <dt className={styles.dt}>有効期限</dt>
                <dd className={`${styles.dd} tabular-nums`}>{formatExpiry(invite.expiresAt)}</dd>
              </div>
            </dl>

            {error && (
              <p className={styles.errorBox} role="alert">
                <AlertCircle size={15} aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}

            <div className={styles.actions}>
              {user ? (
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={() => void handleAccept()}
                  disabled={accepting}
                >
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>{accepting ? '参加処理中…' : '参加して Studio を開く'}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              ) : (
                <button type="button" className={styles.primaryBtn} onClick={openAuthModal}>
                  <LogIn size={16} aria-hidden="true" />
                  <span>ログイン / 新規登録して参加</span>
                </button>
              )}
              <Link to="/" className={styles.secondaryBtn}>
                ホームへ戻る
              </Link>
            </div>
          </>
        )}
      </section>
    </main>
  )
}
