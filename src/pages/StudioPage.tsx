import {
  AlertCircle,
  PanelBottom,
  PanelRight,
  Plus,
  Share2,
  X,
} from 'lucide-react'
import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ExportShareModal } from '../components/modals/ExportShareModal.tsx'
import { NewTrackModal } from '../components/modals/NewTrackModal.tsx'
import { BottomDock, TrackDetailSheet } from '../components/studio/BottomDock.tsx'
import { RightDrawer } from '../components/studio/RightDrawer.tsx'
import { TimelineGrid } from '../components/studio/TimelineGrid.tsx'
import { TransportBar } from '../components/studio/TransportBar.tsx'
import { useProjects } from '../state/projectsContext.ts'
import { StudioSessionProvider } from '../state/StudioSessionProvider.tsx'
import { useStudioSession } from '../state/studioSessionContext.ts'
import type { TrackKind } from '../types/studio.ts'
import styles from './StudioPage.module.css'

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true
  }
  return target.isContentEditable || target.closest('[contenteditable="true"]') !== null
}

function StudioWorkspace() {
  const { addTrack } = useProjects()
  const {
    project,
    ui,
    togglePlay,
    selectTrack,
    setMobileOverlay,
    openModal,
    closeModal,
    setNotice,
    collapseDesktopPanelsForMobile,
  } = useStudioSession()

  // Global keyboard shortcuts: Space toggles play/pause (suppressed in inputs & open <dialog>), Escape closes mobile sheet
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const hasOpenDialog = document.querySelector('dialog[open]') !== null

      if (event.key === 'Escape') {
        if (!hasOpenDialog && ui.mobileOverlay !== 'none') {
          event.preventDefault()
          setMobileOverlay('none')
        }
        return
      }

      if (event.code === 'Space' || event.key === ' ') {
        if (
          event.repeat ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey ||
          hasOpenDialog ||
          isEditableElement(event.target)
        ) {
          return
        }
        event.preventDefault()
        togglePlay()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [togglePlay, ui.mobileOverlay, setMobileOverlay])

  // Collapse simultaneous desktop dock + drawer down to a single mobile overlay when shrinking below 768px
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        collapseDesktopPanelsForMobile()
      }
    }
    mq.addEventListener('change', onChange)
    return () => {
      mq.removeEventListener('change', onChange)
    }
  }, [collapseDesktopPanelsForMobile])

  const handleToggleMobileSheet = (sheet: 'dock' | 'drawer') => {
    setMobileOverlay(ui.mobileOverlay === sheet ? 'none' : sheet)
  }

  const handleCreateTrack = (kind: TrackKind, name: string) => {
    const created = addTrack(project.id, kind, name || undefined)
    if (created) {
      selectTrack(created.id)
    }
  }

  return (
    <div className={styles.studioShell}>
      <TransportBar />

      {ui.notice && (
        <div className={styles.noticeBar} role="status" aria-live="polite">
          <div className={styles.noticeContent}>
            <AlertCircle size={15} aria-hidden="true" className={styles.noticeIcon} />
            <span>{ui.notice}</span>
          </div>
          <button
            type="button"
            className={styles.noticeCloseBtn}
            onClick={() => setNotice(null)}
            aria-label="案内メッセージを閉じる"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      <main className={styles.workspace}>
        <div className={styles.mainArea}>
          <TimelineGrid />
          <RightDrawer />
        </div>
        <BottomDock />
      </main>

      <TrackDetailSheet />

      <div className={styles.mobileActionBar} role="toolbar" aria-label="スタジオ操作バー">
        <button
          type="button"
          className={`${styles.mobileActionBtn} ${
            ui.mobileOverlay === 'dock' ? styles.mobileActionBtnActive : ''
          }`}
          onClick={() => handleToggleMobileSheet('dock')}
          aria-pressed={ui.mobileOverlay === 'dock'}
          aria-label="下部ドックを開く"
        >
          <PanelBottom size={18} aria-hidden="true" />
          <span>Dock</span>
        </button>

        <button
          type="button"
          className={`${styles.mobileActionBtn} ${
            ui.mobileOverlay === 'drawer' ? styles.mobileActionBtnActive : ''
          }`}
          onClick={() => handleToggleMobileSheet('drawer')}
          aria-pressed={ui.mobileOverlay === 'drawer'}
          aria-label="右ドロワーを開く"
        >
          <PanelRight size={18} aria-hidden="true" />
          <span>Drawer</span>
        </button>

        <button
          type="button"
          className={styles.mobileActionBtn}
          onClick={() => openModal('newTrack')}
          aria-label="新規トラックを追加"
        >
          <Plus size={18} aria-hidden="true" />
          <span>+ Track</span>
        </button>

        <button
          type="button"
          className={styles.mobileActionBtn}
          onClick={() => openModal('exportShare')}
          aria-label="書き出しと共有を開く"
        >
          <Share2 size={18} aria-hidden="true" />
          <span>Export</span>
        </button>
      </div>

      <NewTrackModal
        open={ui.activeModal === 'newTrack'}
        initialTab="track"
        onClose={closeModal}
        onCreateTrack={handleCreateTrack}
      />

      <ExportShareModal
        open={ui.activeModal === 'exportShare'}
        projectTitle={project.title}
        bpm={project.bpm}
        trackCount={project.tracks.length}
        onClose={closeModal}
      />
    </div>
  )
}

export function StudioPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const { projects, hydrated, createProject } = useProjects()

  if (!hydrated) {
    return (
      <div className={styles.fallbackContainer}>
        <p className={styles.fallbackText}>スタジオを読み込んでいます...</p>
      </div>
    )
  }

  const project = projectId ? projects[projectId] : undefined

  if (!project) {
    return (
      <main className={styles.fallbackContainer}>
        <div className={styles.notFoundCard}>
          <h1 className={styles.notFoundTitle}>プロジェクトが見つかりません</h1>
          <p className={styles.fallbackText}>
            指定されたプロジェクト ID（{projectId ?? '未指定'}）はローカル保存内に存在しません。
          </p>
          <div className={styles.notFoundActions}>
            <Link to="/projects" className={styles.secondaryBtn}>
              マイプロジェクトへ戻る
            </Link>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => {
                const created = createProject()
                navigate(`/studio/${created.id}`)
              }}
            >
              新規プロジェクトを作成
            </button>
          </div>
        </div>
      </main>
    )
  }

  return (
    <StudioSessionProvider key={project.id} project={project}>
      <StudioWorkspace />
    </StudioSessionProvider>
  )
}
