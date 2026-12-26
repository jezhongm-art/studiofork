import { AlertCircle, ArrowRight, CheckCircle2, LogIn, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { acceptBandInvite, fetchBandInvitePreview } from '../cloud/cloudClient.ts'
import type { BandInvitePreview } from '../domain/band.ts'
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

export function BandInvitePage() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const { user, bands, bandsLoading, openAuthModal, refreshBands, syncNow } = useAuthSync()

  const [lookup, setLookup] = useState<{
    readonly requestedToken: string
    readonly invite: BandInvitePreview | null
    readonly error: string | null
  } | null>(null)
  const [acceptError, setAcceptError] = useState<string | null>(null)
  const [accepting, setAccepting] = useState(false)

  useEffect(() => {
    if (!token) {
      return
    }
    let active = true
    void fetchBandInvitePreview(token)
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
  const existingBand =
    user && invite ? (bands.find((b) => b.id === invite.bandId) ?? null) : null
  const isAlreadyMember = Boolean(
    user &&
      invite &&
      (existingBand !== null ||
        user.username.toLowerCase() === invite.inviterUsername.toLowerCase()),
  )
  const targetBandName = existingBand?.name ?? invite?.bandName ?? ''

  const handleAccept = async () => {
    if (!token || !user || accepting) return
    setAccepting(true)
    setAcceptError(null)
    try {
      const res = await acceptBandInvite(token)
      await refreshBands()
      await syncNow()
      navigate(`/projects?band=${encodeURIComponent(res.bandName)}`)
    } catch (err) {
      setAcceptError(err instanceof Error ? err.message : 'バンドへの参加に失敗しました。')
      setAccepting(false)
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-label="バンド招待">
        <div className={styles.badge}>
          <Users size={15} aria-hidden="true" />
          <span>StudioFork バンド招待</span>
        </div>

        {loading ? (
          <p className={styles.desc}>招待リンクを確認しています…</p>
        ) : !invite ? (
          <>
            <h1 className={styles.title}>招待リンクが見つかりません</h1>
            <p className={styles.desc}>
              URL が正しくないか、バンドが削除されています。バンドオーナーに新しい招待リンクの発行を依頼してください。
            </p>
            <div className={styles.actions}>
              <Link to="/" className={styles.secondaryBtn}>
                バンド管理へ戻る
              </Link>
            </div>
          </>
        ) : !invite.valid ? (
          <>
            <h1 className={styles.title}>この招待リンクは有効期限切れです</h1>
            <p className={styles.desc}>
              「{invite.bandName}」（@{invite.inviterUsername}）への招待は期限が切れています。新しいリンクを依頼してください。
            </p>
            <div className={styles.actions}>
              <Link to="/" className={styles.secondaryBtn}>
                バンド管理へ戻る
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 className={styles.title}>{invite.bandName}</h1>
            <p className={styles.desc}>
              <strong>@{invite.inviterUsername}</strong> さんからバンドへの招待が届いています。参加すると、このバンドに紐付いた曲が自動的に共有されます。
            </p>
            {invite.bandDescription && (
              <p className={styles.desc}>{invite.bandDescription}</p>
            )}

            <dl className={styles.metaList}>
              <div className={styles.metaRow}>
                <dt className={styles.dt}>現在のメンバー</dt>
                <dd className={`${styles.dd} tabular-nums`}>{invite.memberCount} 人</dd>
              </div>
              <div className={styles.metaRow}>
                <dt className={styles.dt}>付与ロール</dt>
                <dd className={styles.dd}>メンバー（曲の閲覧・共同編集）</dd>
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

            {isAlreadyMember && (
              <p className={styles.alreadyMemberBox} role="status" data-testid="band-invite-already-member">
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>このバンドには既に参加しています</span>
              </p>
            )}

            <div className={styles.actions}>
              {user && isAlreadyMember ? (
                <Link
                  to={`/projects?band=${encodeURIComponent(targetBandName)}`}
                  className={styles.primaryBtn}
                  data-testid="band-invite-view-projects-link"
                >
                  <span>このバンドのプロジェクトを見る</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              ) : user ? (
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={() => void handleAccept()}
                  disabled={accepting || bandsLoading}
                >
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>
                    {accepting
                      ? '参加処理中…'
                      : bandsLoading
                        ? '確認中…'
                        : 'このバンドに参加する'}
                  </span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              ) : (
                <button type="button" className={styles.primaryBtn} onClick={openAuthModal}>
                  <LogIn size={16} aria-hidden="true" />
                  <span>ログイン / 新規登録して参加</span>
                </button>
              )}
              <Link to="/" className={styles.secondaryBtn}>
                バンド管理へ戻る
              </Link>
            </div>
          </>
        )}
      </section>
    </main>
  )
}
