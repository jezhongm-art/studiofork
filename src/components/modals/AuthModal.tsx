import { Loader2, LogIn, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { validatePassword, validateUsername } from '../../domain/cloudSync.ts'
import { useAuthSync } from '../../state/authSyncContext.ts'
import { ModalFrame } from './ModalFrame.tsx'
import styles from './AuthModal.module.css'

type AuthMode = 'login' | 'register'

function AuthModalContent({ onClose }: { readonly onClose: () => void }) {
  const { login, register } = useAuthSync()
  const [mode, setMode] = useState<AuthMode>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting) return

    const uCheck = validateUsername(username)
    if (!uCheck.ok) {
      setError(uCheck.error)
      return
    }
    const pCheck = validatePassword(password)
    if (!pCheck.ok) {
      setError(pCheck.error)
      return
    }

    setSubmitting(true)
    setError(null)
    const result =
      mode === 'login'
        ? await login(uCheck.value, pCheck.value)
        : await register(uCheck.value, pCheck.value)
    setSubmitting(false)

    if (!result.ok) {
      setError(result.error ?? '認証に失敗しました。')
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.tabs} role="tablist" aria-label="認証モード切替">
        <button
          type="button"
          role="tab"
          id="auth-tab-login"
          aria-controls="auth-fields"
          aria-selected={mode === 'login'}
          className={`${styles.tabBtn} ${mode === 'login' ? styles.tabBtnActive : ''}`}
          onClick={() => {
            setMode('login')
            setError(null)
          }}
        >
          ログイン
        </button>
        <button
          type="button"
          role="tab"
          id="auth-tab-register"
          aria-controls="auth-fields"
          aria-selected={mode === 'register'}
          className={`${styles.tabBtn} ${mode === 'register' ? styles.tabBtnActive : ''}`}
          onClick={() => {
            setMode('register')
            setError(null)
          }}
        >
          新規登録
        </button>
      </div>

      <div id="auth-fields" role="tabpanel" aria-labelledby={`auth-tab-${mode}`} className={styles.fields}>
        <p className={styles.hint}>
          {mode === 'login'
            ? '曲や録音をクラウドに保存して、ほかの端末でも編集できます。'
            : 'ユーザー名（3〜24 文字の英数字・_・-）とパスワード（8 文字以上）で無料アカウントを作成します。パスワードはブラウザやスマホに保存してください（忘れた場合は管理者へ連絡）。'}
        </p>

        <label className={styles.field}>
          <span className={styles.label}>ユーザー名</span>
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="studio_user"
            className={styles.input}
            disabled={submitting}
            required
          />
        </label>

        <label className={styles.field}>
          <span className={styles.label}>パスワード</span>
          <input
            type="password"
            name="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="8 文字以上"
            className={styles.input}
            disabled={submitting}
            required
          />
        </label>

        {mode === 'login' && (
          <p className={styles.hint}>
            パスワードを忘れた場合はバンド管理者へ再設定を依頼してください。
          </p>
        )}

        {error && (
          <p className={styles.errorBox} role="alert">
            {error}
          </p>
        )}

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={onClose}
            disabled={submitting}
          >
            キャンセル
          </button>
          <button type="submit" className={styles.primaryBtn} disabled={submitting}>
            {submitting ? (
              <Loader2 size={15} aria-hidden="true" />
            ) : mode === 'login' ? (
              <LogIn size={15} aria-hidden="true" />
            ) : (
              <UserPlus size={15} aria-hidden="true" />
            )}
            <span>{mode === 'login' ? 'ログイン' : 'アカウント作成'}</span>
          </button>
        </div>
      </div>
    </form>
  )
}

export function AuthModal() {
  const { authModalOpen, closeAuthModal } = useAuthSync()
  return (
    <ModalFrame
      open={authModalOpen}
      title="StudioFork アカウント"
      onClose={closeAuthModal}
    >
      {authModalOpen && <AuthModalContent onClose={closeAuthModal} />}
    </ModalFrame>
  )
}
