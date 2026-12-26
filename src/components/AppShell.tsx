import {
  AlertTriangle,
  Cloud,
  CloudOff,
  Download,
  FolderKanban,
  HardDrive,
  LogIn,
  LogOut,
  RefreshCw,
  Share,
  Sliders,
  Users,
  WifiOff,
  X,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  applyPwaUpdate,
  getPwaSnapshot,
  promptPwaInstall,
  subscribePwa,
} from '../pwa/registerPwa.ts'
import { useAuthSync, type SyncStatus } from '../state/authSyncContext.ts'
import { useProjects } from '../state/projectsContext.ts'
import { ModalFrame } from './modals/ModalFrame.tsx'
import styles from './AppShell.module.css'

const AuthModal = lazy(() =>
  import('./modals/AuthModal.tsx').then((m) => ({ default: m.AuthModal })),
)

function syncStatusLabel(status: SyncStatus): string {
  switch (status) {
    case 'synced':
      return 'クラウド同期済'
    case 'syncing':
      return '同期中'
    case 'offline':
      return 'オフライン待機'
    case 'error':
      return '同期エラー'
    case 'local':
      return 'ローカル保存'
  }
}

export function AppShell() {
  const location = useLocation()
  const navigate = useNavigate()
  const { projects, storageNotice, dismissStorageNotice, createProject } = useProjects()
  const { user, syncStatus, syncError, authModalOpen, openAuthModal, syncNow, logout } =
    useAuthSync()

  const pwa = useSyncExternalStore(subscribePwa, getPwaSnapshot, getPwaSnapshot)
  const [updateDismissed, setUpdateDismissed] = useState(false)
  const [installGuideOpen, setInstallGuideOpen] = useState(false)
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )

  useEffect(() => {
    const onOnline = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  const isStudioRoute = location.pathname.startsWith('/studio/')
  const projectList = Object.values(projects)
  const latestProject = projectList.reduce(
    (latest, item) => (!latest || item.updatedAt > latest.updatedAt ? item : latest),
    projectList[0],
  )

  const handleOpenStudio = () => {
    if (latestProject) {
      navigate(`/studio/${latestProject.id}`)
      return
    }
    const created = createProject()
    navigate(`/studio/${created.id}`)
  }

  const handleInstallClick = async () => {
    if (pwa.canInstall) {
      const outcome = await promptPwaInstall()
      if (outcome !== 'unavailable') {
        return
      }
    }
    setInstallGuideOpen(true)
  }

  return (
    <div className={isStudioRoute ? styles.shellStudio : styles.shell}>
      {storageNotice && (
        <div
          role={storageNotice.kind === 'error' ? 'alert' : 'status'}
          className={`${styles.banner} ${
            storageNotice.kind === 'readonly' || storageNotice.kind === 'error'
              ? styles.bannerWarn
              : styles.bannerInfo
          }`}
        >
          <div className={styles.bannerContent}>
            <AlertTriangle size={16} aria-hidden="true" className={styles.bannerIcon} />
            <span>{storageNotice.message}</span>
          </div>
          <div className={styles.bannerActions}>
            {storageNotice.kind === 'readonly' ? (
              <button
                type="button"
                className={styles.bannerActionBtn}
                onClick={() => window.location.reload()}
              >
                再読込
              </button>
            ) : (
              <button
                type="button"
                className={styles.bannerCloseBtn}
                onClick={dismissStorageNotice}
                aria-label="ストレージ通知を閉じる"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {!isStudioRoute && (
        <header className={styles.topBar}>
          <div className={styles.topBarLeft}>
            <Link to="/" className={styles.brand}>
              <span className={styles.brandMark} aria-hidden="true">
                <span className={styles.brandBar1} />
                <span className={styles.brandBar2} />
                <span className={styles.brandBar3} />
                <span className={styles.brandBar4} />
              </span>
              <span className={styles.brandWordmark}>StudioFork</span>
            </Link>
          </div>

          <nav className={styles.desktopNav} aria-label="メインナビゲーション">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
              }
            >
              <Users size={16} aria-hidden="true" />
              バンド管理
            </NavLink>
            <NavLink
              to="/projects"
              className={({ isActive }) =>
                `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
              }
            >
              <FolderKanban size={16} aria-hidden="true" />
              マイプロジェクト
            </NavLink>
          </nav>

          <div className={styles.topBarRight}>
            {user ? (
              <div className={styles.accountGroup}>
                <button
                  type="button"
                  className={`${styles.syncPill} ${
                    syncStatus === 'error'
                      ? styles.syncPillError
                      : syncStatus === 'offline'
                        ? styles.syncPillWarn
                        : styles.syncPillOk
                  }`}
                  onClick={() => void syncNow()}
                  title={syncError ?? `${user.username} でログイン中（クリックで今すぐ同期）`}
                  aria-label={`${syncStatusLabel(syncStatus)}（今すぐ同期）`}
                >
                  {syncStatus === 'offline' || syncStatus === 'error' ? (
                    <CloudOff size={14} aria-hidden="true" />
                  ) : syncStatus === 'syncing' ? (
                    <RefreshCw size={14} aria-hidden="true" />
                  ) : (
                    <Cloud size={14} aria-hidden="true" />
                  )}
                  <span className={styles.syncPillText}>{syncStatusLabel(syncStatus)}</span>
                </button>
                <span className={styles.userBadge} title={`@${user.username}`}>
                  @{user.username}
                </span>
                <button
                  type="button"
                  className={styles.logoutBtn}
                  onClick={() => void logout()}
                  aria-label="ログアウト"
                  title="ログアウト"
                >
                  <LogOut size={14} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <>
                <span className={styles.statusItem} title="このブラウザに保存します">
                  <HardDrive size={14} aria-hidden="true" />
                  <span className={styles.statusItemText}>ローカル保存</span>
                </span>
                <button
                  type="button"
                  className={styles.loginBtn}
                  onClick={openAuthModal}
                >
                  <LogIn size={14} aria-hidden="true" />
                  <span>ログイン</span>
                </button>
              </>
            )}
            {!isOnline && !user && (
              <span className={styles.offlineStatus} role="status">
                <WifiOff size={14} aria-hidden="true" />
                <span>オフライン</span>
              </span>
            )}
            {!pwa.isStandalone && (
              <button
                type="button"
                className={styles.installBtn}
                onClick={() => void handleInstallClick()}
                aria-label="アプリをインストール"
                title="ホーム画面・デスクトップへアプリをインストール"
                data-testid="pwa-install-btn"
              >
                <Download size={14} aria-hidden="true" />
                <span className={styles.installBtnText}>アプリをインストール</span>
              </button>
            )}
            <button
              type="button"
              className={styles.openStudioBtn}
              onClick={handleOpenStudio}
            >
              <Sliders size={15} aria-hidden="true" />
              <span>スタジオを開く</span>
            </button>
          </div>
        </header>
      )}

      <div className={isStudioRoute ? styles.mainStudio : styles.main}>
        <Outlet />
      </div>

      {!isStudioRoute && (
        <nav className={styles.mobileNav} aria-label="モバイルナビゲーション">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `${styles.mobileNavItem} ${isActive ? styles.mobileNavItemActive : ''}`
            }
          >
            <Users size={18} aria-hidden="true" />
            <span>バンド管理</span>
          </NavLink>
          <NavLink
            to="/projects"
            className={({ isActive }) =>
              `${styles.mobileNavItem} ${isActive ? styles.mobileNavItemActive : ''}`
            }
          >
            <FolderKanban size={18} aria-hidden="true" />
            <span>マイプロジェクト</span>
          </NavLink>
        </nav>
      )}

      {pwa.needRefresh && !updateDismissed && (
        <div className={styles.pwaToast} role="status" aria-live="polite">
          <div className={styles.pwaToastText}>
            <RefreshCw size={16} aria-hidden="true" />
            <span>新しいバージョンが利用可能です</span>
          </div>
          <div className={styles.pwaToastActions}>
            <button
              type="button"
              className={styles.pwaUpdateBtn}
              onClick={() => void applyPwaUpdate()}
            >
              更新する
            </button>
            <button
              type="button"
              className={styles.pwaDismissBtn}
              onClick={() => setUpdateDismissed(true)}
              aria-label="更新通知を閉じる"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      {authModalOpen && (
        <Suspense fallback={null}>
          <AuthModal />
        </Suspense>
      )}
      <ModalFrame
        open={installGuideOpen}
        title="StudioFork をアプリとしてインストール"
        onClose={() => setInstallGuideOpen(false)}
      >
        <div className={styles.installGuideBody} data-testid="pwa-install-guide">
          {pwa.isIosInstallHintAvailable ? (
            <ol className={styles.installSteps}>
              <li>
                Safari 下部の <Share size={14} aria-hidden="true" className={styles.inlineIcon} />{' '}
                <strong>共有ボタン</strong> をタップします。
              </li>
              <li>
                メニューから <strong>「ホーム画面に追加」</strong> を選択します。
              </li>
              <li>
                右上の <strong>「追加」</strong> をタップすると、アプリとして全画面起動できます。
              </li>
            </ol>
          ) : (
            <div className={styles.installGuideTextGroup}>
              <p className={styles.installGuideDesc}>
                ホーム画面やデスクトップへ追加すると、オフラインでも素早くスタジオを起動できます。
              </p>
              <ul className={styles.installSteps}>
                <li>
                  <strong>Chrome / Edge（PC・Android）:</strong> アドレスバー右端のインストールアイコン、またはブラウザメニューの「アプリをインストール」を選択します。
                </li>
                <li>
                  <strong>iPhone / iPad（Safari）:</strong> 画面下の <strong>共有ボタン</strong> → <strong>「ホーム画面に追加」</strong> を選択します。
                </li>
              </ul>
            </div>
          )}
          <div className={styles.installGuideActions}>
            <button
              type="button"
              className={styles.installGuideCloseBtn}
              onClick={() => setInstallGuideOpen(false)}
            >
              閉じる
            </button>
          </div>
        </div>
      </ModalFrame>
    </div>
  )
}
