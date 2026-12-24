import {
  AlertCircle,
  GitFork,
  Globe,
  PanelBottom,
  PanelRight,
  Plus,
  Share2,
  Trash2,
  X,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  fetchProjectCollab,
  fetchPublicProject,
  type SongstarterResult,
} from '../cloud/cloudClient.ts'
import { ModalFrame } from '../components/modals/ModalFrame.tsx'
import { NewTrackModal, type SongstarterApplyMode } from '../components/modals/NewTrackModal.tsx'

const ExportShareModal = lazy(() =>
  import('../components/modals/ExportShareModal.tsx').then((m) => ({
    default: m.ExportShareModal,
  })),
)
import { BottomDock, TrackDetailSheet } from '../components/studio/BottomDock.tsx'
import { RightDrawer } from '../components/studio/RightDrawer.tsx'
import { TimelineGrid } from '../components/studio/TimelineGrid.tsx'
import { TransportBar } from '../components/studio/TransportBar.tsx'
import {
  buildTracksFromBlueprint,
  createProjectFromBlueprint,
} from '../domain/aiSongstarter.ts'
import { COLLAB_POLL_INTERVAL_MS, shouldPollCollabProject } from '../domain/collab.ts'
import { useAuthSync } from '../state/authSyncContext.ts'
import { useProjects } from '../state/projectsContext.ts'
import { StudioSessionProvider } from '../state/StudioSessionProvider.tsx'
import { useStudioSession } from '../state/studioSessionContext.ts'
import { sanitizeProject } from '../storage/projectStore.ts'
import type { Project, TrackKind } from '../types/studio.ts'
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
  const navigate = useNavigate()
  const {
    addTrack,
    applySongstarterTracks,
    createProjectFromSongstarter,
    isReadOnly,
  } = useProjects()
  const {
    project,
    transport,
    ui,
    togglePlay,
    cancelCountIn,
    selectTrack,
    selectClip,
    deleteSelectedNote,
    deleteSelectedAutomationPoint,
    deleteSelectedClip,
    setMobileOverlay,
    openModal,
    closeModal,
    setNotice,
    collapseDesktopPanelsForMobile,
  } = useStudioSession()
  const {
    user,
    roleByProjectId,
    collaboratorCountByProjectId,
    remoteVersionByProjectId,
    conflictByProjectId,
  } = useAuthSync()

  const collabPollActive =
    Boolean(user) &&
    !project.isSeedDemo &&
    shouldPollCollabProject({
      role: roleByProjectId[project.id],
      collaboratorCount: collaboratorCountByProjectId[project.id],
    })
  const knownVersionRef = useRef<number | null>(remoteVersionByProjectId[project.id] ?? null)
  const knownCommentCountRef = useRef<number | null>(null)

  useEffect(() => {
    const v = remoteVersionByProjectId[project.id]
    if (v !== undefined) {
      knownVersionRef.current = v
    }
  }, [project.id, remoteVersionByProjectId])

  useEffect(() => {
    if (conflictByProjectId[project.id]) {
      setNotice('他のメンバーと編集が競合しました。右ドロワーの「コラボ」タブから解決してください。')
    }
  }, [conflictByProjectId, project.id, setNotice])

  // Lightweight 15s poll for active collaborative projects (paused when tab is hidden)
  useEffect(() => {
    if (!collabPollActive) {
      return
    }
    let timerId: number | null = null
    let stopped = false

    const pollOnce = async () => {
      if (stopped || document.visibilityState !== 'visible') {
        return
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return
      }
      try {
        const snapshot = await fetchProjectCollab(project.id)
        if (stopped) return
        const prevVersion = knownVersionRef.current
        const prevComments = knownCommentCountRef.current
        if (prevVersion !== null && snapshot.version > prevVersion) {
          setNotice(
            `他のメンバーがプロジェクトを更新しました（v${snapshot.version}）。コラボタブから「同期」してください。`,
          )
        } else if (prevComments !== null && snapshot.comments.length > prevComments) {
          setNotice(
            `新しいタイムスタンプコメントが ${snapshot.comments.length - prevComments} 件届いています。`,
          )
        }
        knownVersionRef.current = snapshot.version
        knownCommentCountRef.current = snapshot.comments.length
      } catch {
        // Ignore transient poll errors
      }
    }

    const startTimer = () => {
      if (timerId !== null) return
      timerId = window.setInterval(() => {
        void pollOnce()
      }, COLLAB_POLL_INTERVAL_MS)
    }

    const stopTimer = () => {
      if (timerId !== null) {
        window.clearInterval(timerId)
        timerId = null
      }
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void pollOnce()
        startTimer()
      } else {
        stopTimer()
      }
    }

    if (document.visibilityState === 'visible') {
      startTimer()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      stopped = true
      stopTimer()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [collabPollActive, project.id, setNotice])

  const snapshot = useSyncExternalStore(
    transport.subscribe,
    transport.getSnapshot,
    transport.getSnapshot,
  )
  const isInputLocked = snapshot.isInputLocked

  let selectedClipEntry: { readonly track: (typeof project.tracks)[number]; readonly clip: (typeof project.tracks)[number]['clips'][number] } | null = null
  if (ui.selectedClipId) {
    for (const track of project.tracks) {
      const clip = track.clips.find((item) => item.id === ui.selectedClipId)
      if (clip) {
        selectedClipEntry = { track, clip }
        break
      }
    }
  }

  const canDeleteSelectedClip = selectedClipEntry !== null && !isReadOnly && !isInputLocked

  // Global keyboard shortcuts: Space toggles play/pause, Escape cancels count-in or closes mobile sheet, Delete/Backspace opens clip delete confirmation
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const hasOpenDialog = document.querySelector('dialog[open]') !== null

      if (event.key === 'Escape') {
        if (!hasOpenDialog) {
          const phase = transport.getSnapshot().phase
          if (phase === 'preparingMic' || phase === 'countIn') {
            event.preventDefault()
            cancelCountIn()
            return
          }
          if (ui.mobileOverlay !== 'none') {
            event.preventDefault()
            setMobileOverlay('none')
          }
        }
        return
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (
          event.repeat ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey ||
          hasOpenDialog ||
          isEditableElement(event.target) ||
          isReadOnly ||
          isInputLocked
        ) {
          return
        }
        // Priority guard: selectedNoteId -> selectedAutomationPointId -> selectedClipId (delete modal)
        const isMobile = window.matchMedia('(max-width: 767px)').matches
        const isPianoRollVisible = isMobile
          ? ui.mobileOverlay === 'dock' && ui.activeDockTab === 'sequencer'
          : ui.dockOpen && ui.activeDockTab === 'sequencer'
        const isAutomationEditorVisible = isMobile
          ? ui.mobileOverlay === 'dock' && ui.activeDockTab === 'mixer'
          : ui.automationTrackId !== null

        if (ui.selectedNoteId && isPianoRollVisible) {
          event.preventDefault()
          deleteSelectedNote()
          return
        }
        if (ui.selectedAutomationPointId && isAutomationEditorVisible) {
          event.preventDefault()
          deleteSelectedAutomationPoint()
          return
        }
        if (!canDeleteSelectedClip) {
          return
        }
        event.preventDefault()
        openModal('deleteClip')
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
  }, [
    transport,
    cancelCountIn,
    togglePlay,
    ui.mobileOverlay,
    ui.dockOpen,
    ui.activeDockTab,
    ui.automationTrackId,
    ui.selectedNoteId,
    ui.selectedAutomationPointId,
    setMobileOverlay,
    isReadOnly,
    isInputLocked,
    deleteSelectedNote,
    deleteSelectedAutomationPoint,
    canDeleteSelectedClip,
    openModal,
  ])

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

  const handleSongstarterResult = (
    result: SongstarterResult,
    mode: SongstarterApplyMode,
  ) => {
    if (mode === 'newProject') {
      const created = createProjectFromSongstarter(
        createProjectFromBlueprint(result.blueprint, Date.now()),
      )
      navigate(`/studio/${created.id}`)
      return
    }
    const tracks = buildTracksFromBlueprint(result.blueprint)
    applySongstarterTracks(project.id, tracks, result.blueprint.bpm)
    if (tracks[0]) {
      selectTrack(tracks[0].id)
    }
    const sourceLabel = result.source === 'workers-ai' ? 'Workers AI' : 'ローカル生成'
    setNotice(`Songstarter（${sourceLabel}）: ${result.blueprint.summary}`)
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

      {canDeleteSelectedClip && selectedClipEntry && (
        <div
          className={styles.clipActionBar}
          role="toolbar"
          aria-label="選択クリップ操作バー"
          data-testid="selected-clip-toolbar"
        >
          <div className={styles.clipActionMeta}>
            <span className={styles.clipActionTrack}>{selectedClipEntry.track.name}</span>
            <span className={styles.clipActionSep} aria-hidden="true">/</span>
            <span className={styles.clipActionName}>{selectedClipEntry.clip.name}</span>
          </div>
          <div className={styles.clipActionButtons}>
            <button
              type="button"
              className={styles.clipClearBtn}
              onClick={() => selectClip(selectedClipEntry.track.id, null)}
              aria-label="クリップ選択を解除"
            >
              解除
            </button>
            <button
              type="button"
              className={styles.clipDeleteBtn}
              onClick={() => openModal('deleteClip')}
              aria-label="選択クリップを削除"
            >
              <Trash2 size={15} aria-hidden="true" />
              <span>クリップ削除</span>
            </button>
          </div>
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
        allowAddTracks={true}
        onClose={closeModal}
        onCreateTrack={handleCreateTrack}
        onSongstarterResult={handleSongstarterResult}
      />

      {ui.activeModal === 'exportShare' && (
        <Suspense fallback={null}>
          <ExportShareModal open={true} project={project} onClose={closeModal} />
        </Suspense>
      )}

      <ModalFrame
        open={ui.activeModal === 'deleteClip' && selectedClipEntry !== null}
        title="クリップを削除"
        onClose={closeModal}
      >
        {selectedClipEntry && (
          <div className={styles.deleteDialogBody}>
            <p className={styles.deleteDialogText}>
              トラック「<strong>{selectedClipEntry.track.name}</strong>」のクリップ「
              <strong>{selectedClipEntry.clip.name}</strong>」を削除しますか？
            </p>
            {selectedClipEntry.clip.kind === 'audio' && (
              <p className={styles.deleteDialogHint}>
                参照中の音声アセットは他プロジェクト（Fork先含む）の保護のため即時破棄せず、次回起動時の安全条件付き GC で整理されます。
              </p>
            )}
            <div className={styles.deleteDialogActions}>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={closeModal}
              >
                キャンセル
              </button>
              <button
                type="button"
                className={styles.dangerBtn}
                onClick={deleteSelectedClip}
                data-testid="confirm-delete-clip-btn"
              >
                削除する
              </button>
            </div>
          </div>
        )}
      </ModalFrame>
    </div>
  )
}

export function StudioPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const { projects, hydrated, createProject, forkProjectObject } = useProjects()
  const { setPublicViewingActive } = useAuthSync()

  const localProject = projectId ? projects[projectId] : undefined

  const [publicLookup, setPublicLookup] = useState<{
    readonly requestedId: string
    readonly project: Project | null
    readonly ownerUsername: string | null
    readonly allowFork: boolean
  } | null>(null)

  useEffect(() => {
    if (!hydrated || !projectId || localProject) {
      setPublicViewingActive(false)
      return
    }
    let active = true

    void fetchPublicProject(projectId)
      .then((record) => {
        if (!active) return
        const sanitized = record ? sanitizeProject(record.payload) : null
        if (record && sanitized) {
          setPublicViewingActive(true)
          setPublicLookup({
            requestedId: projectId,
            project: { ...sanitized, id: record.id },
            ownerUsername: record.ownerUsername ?? null,
            allowFork: record.allowFork,
          })
        } else {
          setPublicViewingActive(false)
          setPublicLookup({
            requestedId: projectId,
            project: null,
            ownerUsername: null,
            allowFork: false,
          })
        }
      })
      .catch(() => {
        if (!active) return
        setPublicViewingActive(false)
        setPublicLookup({
          requestedId: projectId,
          project: null,
          ownerUsername: null,
          allowFork: false,
        })
      })

    return () => {
      active = false
      setPublicViewingActive(false)
    }
  }, [hydrated, projectId, localProject, setPublicViewingActive])

  if (!hydrated) {
    return (
      <div className={styles.fallbackContainer}>
        <p className={styles.fallbackText}>スタジオを読み込んでいます...</p>
      </div>
    )
  }

  if (localProject) {
    return (
      <StudioSessionProvider key={localProject.id} project={localProject}>
        <StudioWorkspace />
      </StudioSessionProvider>
    )
  }

  const isCheckingPublic =
    Boolean(projectId) && (!publicLookup || publicLookup.requestedId !== projectId)

  if (isCheckingPublic) {
    return (
      <div className={styles.fallbackContainer}>
        <p className={styles.fallbackText}>公開プロジェクトを確認しています...</p>
      </div>
    )
  }

  if (publicLookup && publicLookup.requestedId === projectId && publicLookup.project) {
    const publicProject = publicLookup.project
    return (
      <div className={styles.publicStudioWrap}>
        <div className={styles.publicBanner} role="status">
          <div className={styles.publicBannerMeta}>
            <Globe size={15} aria-hidden="true" />
            <span>
              公開プロジェクトを閲覧中
              {publicLookup.ownerUsername ? `（@${publicLookup.ownerUsername}）` : ''}
            </span>
          </div>
          {publicLookup.allowFork && (
            <button
              type="button"
              className={styles.publicForkBtn}
              onClick={() => {
                const forked = forkProjectObject(publicProject)
                navigate(`/studio/${forked.id}`)
              }}
            >
              <GitFork size={14} aria-hidden="true" />
              <span>複製して編集（Fork）</span>
            </button>
          )}
        </div>
        <StudioSessionProvider key={publicProject.id} project={publicProject}>
          <StudioWorkspace />
        </StudioSessionProvider>
      </div>
    )
  }

  return (
    <main className={styles.fallbackContainer}>
      <div className={styles.notFoundCard}>
        <h1 className={styles.notFoundTitle}>プロジェクトが見つかりません</h1>
        <p className={styles.fallbackText}>
          指定されたプロジェクト ID（{projectId ?? '未指定'}）はローカル保存・公開リンクのいずれにも存在しません。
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
