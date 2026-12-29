import {
  Activity,
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  Circle,
  Cloud,
  CloudOff,
  Folder,
  Gauge,
  GitBranch,
  HelpCircle,
  LogIn,
  Pause,
  Pencil,
  Play,
  Redo2,
  RefreshCw,
  Repeat,
  Share2,
  SkipBack,
  Sparkles,
  Square,
  Timer,
  Undo2,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { MASTERING_PRESETS } from '../../domain/aiMastering.ts'
import { getTrackInaudibleReason } from '../../domain/audible.ts'
import { peakToMeterRatio } from '../../domain/automation.ts'
import { collectBandFolders, MAX_PROJECT_TITLE_LENGTH } from '../../domain/bandFolder.ts'
import {
  clampBpm,
  formatTimecode,
  getTicksPerBar,
  MAX_BPM,
  MIN_BPM,
  SUPPORTED_TIME_SIGNATURES,
  ticksToBarBeatTick,
} from '../../domain/timebase.ts'
import { useAuthSync, type SyncStatus } from '../../state/authSyncContext.ts'
import { useProjects } from '../../state/projectsContext.ts'
import { useBandFolders } from '../../state/useBandFolders.ts'
import {
  MAX_PX_PER_BEAT,
  MIN_PX_PER_BEAT,
} from '../../state/StudioSessionProvider.tsx'
import { useStudioSession } from '../../state/studioSessionContext.ts'
import { MAX_PROJECT_TICKS } from '../../types/studio.ts'
import styles from './TransportBar.module.css'

function transportSyncLabel(status: SyncStatus): string {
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

export function TransportBar() {
  const {
    projects,
    setBpm,
    setTimeSignature,
    setLoop,
    setProjectBand,
    renameProject,
    undoProject,
    redoProject,
    canUndo,
    canRedo,
    isReadOnly,
  } = useProjects()
  const { savedFolders } = useBandFolders()
  const { user, syncStatus, syncError, roleByProjectId, bands, openAuthModal, syncNow } =
    useAuthSync()
  const {
    project,
    transport,
    ui,
    recordingKind,
    midiStatus,
    togglePlay,
    stop,
    rewind,
    toggleRecord,
    toggleMetronome,
    toggleCountIn,
    metronomeVolume,
    setMetronomeVolume,
    getMasterMeterLevel,
    subscribeMicLevel,
    manualLatencyOffsetMs,
    resumeAudio,
    setPxPerBeat,
    setActiveDockTab,
    setActiveDrawerTab,
    setMobileOverlay,
    openModal,
    setNotice,
  } = useStudioSession()

  const snapshot = useSyncExternalStore(
    transport.subscribe,
    transport.getSnapshot,
    transport.getSnapshot,
  )

  const [bpmDraft, setBpmDraft] = useState<string | null>(null)
  const [titleDraft, setTitleDraft] = useState<string | null>(null)
  const [loopStartDraft, setLoopStartDraft] = useState<string | null>(null)
  const [loopEndDraft, setLoopEndDraft] = useState<string | null>(null)
  const [metronomeVolOpen, setMetronomeVolOpen] = useState(false)

  const cloudBandById = useMemo(
    () => new Map(bands.map((b) => [b.id, b])),
    [bands],
  )
  const cloudBandByName = useMemo(
    () => new Map(bands.map((b) => [b.name, b])),
    [bands],
  )
  const bandFolders = useMemo(
    () =>
      collectBandFolders(Object.values(projects), [
        ...savedFolders,
        ...bands.map((b) => b.name),
      ]),
    [projects, savedFolders, bands],
  )
  const resolvedProjectBandName = project.bandId
    ? cloudBandById.get(project.bandId)?.name ?? project.folderName ?? ''
    : project.folderName ?? ''
  const transportBranchName =
    !project.isSeedDemo && project.syncMode !== 'local'
      ? (project.gitBranchName ?? (user && project.bandId ? 'main' : null))
      : null
  const isSharedEditor = Boolean(user && roleByProjectId[project.id] === 'editor')
  const canEditProjectMeta = !isReadOnly && Boolean(projects[project.id])

  const commitTitle = (raw: string) => {
    const trimmed = raw.trim().slice(0, MAX_PROJECT_TITLE_LENGTH).trim()
    setTitleDraft(null)
    if (trimmed.length > 0 && trimmed !== project.title) {
      renameProject(project.id, trimmed)
    }
  }

  const barBeatRef = useRef<HTMLSpanElement>(null)
  const timecodeRef = useRef<HTMLSpanElement>(null)
  const micLevelFillRef = useRef<HTMLDivElement>(null)
  const masterMeterMaskRef = useRef<HTMLDivElement>(null)
  const masterMeterClipRef = useRef<HTMLButtonElement>(null)
  const metronomeClusterRef = useRef<HTMLDivElement>(null)

  const displayedBpm = bpmDraft ?? String(project.bpm)
  const isCommitting = snapshot.phase === 'committing'
  const isPreparingMic = snapshot.phase === 'preparingMic'
  const isCountIn = snapshot.phase === 'countIn'
  const isInputLocked = snapshot.isInputLocked
  const armedTrack =
    project.tracks.find((track) => (track.kind === 'audio' || track.kind === 'midi') && track.armed) ??
    null
  const isMidiRecMode =
    recordingKind === 'midi' || (recordingKind === null && armedTrack?.kind === 'midi')
  const monitoredAudioTracks = project.tracks.filter(
    (track) => track.kind === 'audio' && track.monitorEnabled === true,
  )
  const hasMonitoredAudio = monitoredAudioTracks.length > 0
  const isMasterMeterActive =
    snapshot.isPlaying || snapshot.phase === 'countIn' || hasMonitoredAudio
  const inaudibleMonitorReasons = monitoredAudioTracks
    .map((track) => getTrackInaudibleReason(track, project.tracks))
    .filter((reason): reason is 'muted' | 'other-solo' => reason !== null)
  const monitorInaudibleReason = inaudibleMonitorReasons.includes('other-solo')
    ? 'other-solo'
    : inaudibleMonitorReasons.includes('muted')
      ? 'muted'
      : null
  const showRecStrip = armedTrack !== null || isInputLocked || hasMonitoredAudio

  const audioStatusLabel =
    snapshot.audioStatus === 'running'
      ? '音声オン'
      : snapshot.audioStatus === 'suspended'
        ? '音声を再開'
        : snapshot.audioStatus === 'interrupted'
          ? '音声を再開'
          : snapshot.audioStatus === 'fallback'
            ? '音声出力なし'
            : snapshot.audioStatus === 'error'
              ? '音声エラー'
              : '音声待機中'

  const isResumeButton =
    snapshot.audioStatus === 'suspended' || snapshot.audioStatus === 'interrupted'

  const statusBadgeClass =
    snapshot.audioStatus === 'running'
      ? styles.audioStatusRunning
      : snapshot.audioStatus === 'error'
        ? styles.audioStatusError
        : snapshot.audioStatus === 'idle'
          ? styles.audioStatusIdle
          : styles.silentBadge

  // Direct DOM ref updates for high-frequency timecode (0 React re-renders during playback)
  useEffect(() => {
    let lastBarBeat = ''
    let lastTimecode = ''

    const renderTick = (tick: number) => {
      const nextBarBeat = ticksToBarBeatTick(tick, project.timeSignature)
      if (nextBarBeat !== lastBarBeat && barBeatRef.current) {
        barBeatRef.current.textContent = nextBarBeat
        lastBarBeat = nextBarBeat
      }
      const nextTimecode = formatTimecode(tick, project.bpm)
      if (nextTimecode !== lastTimecode && timecodeRef.current) {
        timecodeRef.current.textContent = nextTimecode
        lastTimecode = nextTimecode
      }
    }

    renderTick(transport.getCurrentTick())
    return transport.subscribeFrame(renderTick)
  }, [transport, project.bpm, project.timeSignature])

  // Direct DOM ref updates for mic input level bar (0 React re-renders)
  useEffect(() => {
    const updateLevel = (level: number) => {
      if (!micLevelFillRef.current) {
        return
      }
      const clamped = Math.min(1, Math.max(0, level))
      micLevelFillRef.current.style.transform = `scaleX(${clamped})`
      micLevelFillRef.current.setAttribute('data-level', clamped.toFixed(3))
    }
    updateLevel(0)
    return subscribeMicLevel(updateLevel)
  }, [subscribeMicLevel])

  // Direct DOM ref updates for realtime master output meter (0 React re-renders, 0 rAF when stopped)
  useEffect(() => {
    const resetMasterMeter = () => {
      if (masterMeterMaskRef.current) {
        masterMeterMaskRef.current.style.transform = 'scaleX(1)'
        masterMeterMaskRef.current.dataset.level = '0.000'
      }
    }

    if (!isMasterMeterActive) {
      resetMasterMeter()
      return undefined
    }

    let rafId = 0
    let smoothed = 0
    const tick = () => {
      const level = getMasterMeterLevel()
      const target = peakToMeterRatio(level.peak)
      smoothed = Math.max(target, smoothed * 0.86)
      if (smoothed < 0.002) smoothed = 0
      if (masterMeterMaskRef.current) {
        masterMeterMaskRef.current.style.transform = `scaleX(${1 - smoothed})`
        masterMeterMaskRef.current.dataset.level = smoothed.toFixed(3)
      }
      if (level.clipped && masterMeterClipRef.current) {
        masterMeterClipRef.current.dataset.clipped = 'true'
      }
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(rafId)
      resetMasterMeter()
    }
  }, [isMasterMeterActive, getMasterMeterLevel])

  // Close metronome volume popover on outside pointerdown or Escape
  useEffect(() => {
    if (!metronomeVolOpen) return undefined
    const onPointerDown = (event: PointerEvent) => {
      if (
        metronomeClusterRef.current &&
        !metronomeClusterRef.current.contains(event.target as Node)
      ) {
        setMetronomeVolOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMetronomeVolOpen(false)
      }
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [metronomeVolOpen])

  const commitBpm = (raw: string) => {
    setBpmDraft(null)
    const parsed = Number(raw)
    if (!Number.isFinite(parsed)) {
      return
    }
    const clamped = clampBpm(parsed)
    if (clamped !== project.bpm) {
      setBpm(project.id, clamped)
    }
  }

  const handleToggleLoop = () => {
    setLoop(project.id, {
      ...project.loop,
      enabled: !project.loop.enabled,
    })
  }

  const ticksPerBar = getTicksPerBar(project.timeSignature)
  const maxLoopEndBar = Math.max(2, Math.floor(MAX_PROJECT_TICKS / ticksPerBar) + 1)
  const loopStartBar = Math.max(
    1,
    Math.min(maxLoopEndBar - 1, Math.floor(project.loop.startTick / ticksPerBar) + 1),
  )
  const loopEndBar = Math.max(
    loopStartBar + 1,
    Math.min(maxLoopEndBar, Math.round(project.loop.endTick / ticksPerBar) + 1),
  )

  const commitLoopStartBar = (raw: string) => {
    setLoopStartDraft(null)
    if (raw.trim() === '') return
    const parsed = Number(raw)
    if (!Number.isFinite(parsed)) return
    const nextStart = Math.max(1, Math.min(maxLoopEndBar - 1, Math.trunc(parsed)))
    const nextEnd = Math.max(nextStart + 1, Math.min(maxLoopEndBar, loopEndBar))
    setLoop(project.id, {
      enabled: project.loop.enabled,
      startTick: (nextStart - 1) * ticksPerBar,
      endTick: (nextEnd - 1) * ticksPerBar,
    })
  }

  const commitLoopEndBar = (raw: string) => {
    setLoopEndDraft(null)
    if (raw.trim() === '') return
    const parsed = Number(raw)
    if (!Number.isFinite(parsed)) return
    const nextEnd = Math.max(2, Math.min(maxLoopEndBar, Math.trunc(parsed)))
    const nextStart = Math.max(1, Math.min(nextEnd - 1, loopStartBar))
    setLoop(project.id, {
      enabled: project.loop.enabled,
      startTick: (nextStart - 1) * ticksPerBar,
      endTick: (nextEnd - 1) * ticksPerBar,
    })
  }

  const handleLoopStartBarChange = (raw: string) => {
    setLoopStartDraft(raw)
    if (raw.trim() === '') return
    const parsed = Number(raw)
    if (!Number.isFinite(parsed) || parsed < 1) return
    const nextStart = Math.max(1, Math.min(maxLoopEndBar - 1, Math.trunc(parsed)))
    const nextEnd = Math.max(nextStart + 1, Math.min(maxLoopEndBar, loopEndBar))
    setLoop(project.id, {
      enabled: project.loop.enabled,
      startTick: (nextStart - 1) * ticksPerBar,
      endTick: (nextEnd - 1) * ticksPerBar,
    })
  }

  const handleLoopEndBarChange = (raw: string) => {
    setLoopEndDraft(raw)
    if (raw.trim() === '') return
    const parsed = Number(raw)
    if (!Number.isFinite(parsed) || parsed < 2) return
    const nextEnd = Math.max(2, Math.min(maxLoopEndBar, Math.trunc(parsed)))
    const nextStart = Math.max(1, Math.min(nextEnd - 1, loopStartBar))
    setLoop(project.id, {
      enabled: project.loop.enabled,
      startTick: (nextStart - 1) * ticksPerBar,
      endTick: (nextEnd - 1) * ticksPerBar,
    })
  }

  const handleUndo = () => {
    if (undoProject(project.id)) {
      setNotice('操作を元に戻しました')
    }
  }

  const handleRedo = () => {
    if (redoProject(project.id)) {
      setNotice('操作をやり直しました')
    }
  }

  const canUndoNow = canEditProjectMeta && !isInputLocked && canUndo(project.id)
  const canRedoNow = canEditProjectMeta && !isInputLocked && canRedo(project.id)

  const handleZoomOut = () => {
    setPxPerBeat(Math.max(MIN_PX_PER_BEAT, Math.round(ui.pxPerBeat / 1.25)))
  }

  const handleZoomIn = () => {
    setPxPerBeat(Math.min(MAX_PX_PER_BEAT, Math.round(ui.pxPerBeat * 1.25)))
  }

  return (
    <header className={styles.bar} aria-label="トランスポートバー">
      <div className={styles.topRow}>
        <div className={styles.projectGroup}>
          <Link
            to="/projects"
            className={styles.backLink}
            title="マイプロジェクトへ戻る"
            aria-label="マイプロジェクトへ戻る"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </Link>
          <div className={styles.identity}>
            <div className={styles.titleRow}>
              <h1 className={styles.titleHeading}>
                {titleDraft !== null ? (
                  <input
                    type="text"
                    value={titleDraft}
                    maxLength={MAX_PROJECT_TITLE_LENGTH}
                    autoFocus
                    className={styles.projectTitleInput}
                    aria-label="プロジェクト名を編集"
                    data-testid="transport-project-title-input"
                    onChange={(e) => setTitleDraft(e.target.value)}
                    onBlur={(e) => commitTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        commitTitle(e.currentTarget.value)
                      } else if (e.key === 'Escape') {
                        setTitleDraft(null)
                      }
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    className={styles.projectTitleBtn}
                    onClick={() => {
                      if (canEditProjectMeta) {
                        setTitleDraft(project.title)
                      }
                    }}
                    disabled={!canEditProjectMeta}
                    title={canEditProjectMeta ? `${project.title}（クリックして曲名を変更）` : project.title}
                    aria-label={`曲名: ${project.title}${canEditProjectMeta ? '（クリックして変更）' : ''}`}
                    data-testid="transport-project-title-btn"
                  >
                    <span className={styles.projectTitle}>{project.title}</span>
                    {canEditProjectMeta && (
                      <Pencil size={12} aria-hidden="true" className={styles.titleEditIcon} />
                    )}
                  </button>
                )}
              </h1>
              {transportBranchName && (
                <button
                  type="button"
                  className={styles.branchPill}
                  onClick={() => {
                    setActiveDrawerTab('git')
                    if (window.matchMedia('(max-width: 767px)').matches) {
                      setMobileOverlay('drawer')
                    }
                  }}
                  title={`現在のブランチ: ${transportBranchName} · クリックで Git タブを開く`}
                  aria-label={`ブランチ ${transportBranchName}（Git タブを開く）`}
                  data-testid="transport-branch-pill"
                >
                  <GitBranch size={11} aria-hidden="true" />
                  <span className={styles.branchPillText}>{transportBranchName}</span>
                </button>
              )}
              {project.mastering?.enabled && (
                <button
                  type="button"
                  className={styles.masterOnBadge}
                  onClick={() => {
                    setActiveDockTab('ai')
                    if (window.matchMedia('(max-width: 767px)').matches) {
                      setMobileOverlay('dock')
                    }
                  }}
                  title={`AI マスタリング適用中（${MASTERING_PRESETS[project.mastering.preset].label}）· クリックで AI ツールを開く`}
                  aria-label="AI マスタリング適用中（AI ツールを開く）"
                  data-testid="transport-master-on-badge"
                >
                  <Sparkles size={11} aria-hidden="true" />
                  <span>MASTER ON</span>
                </button>
              )}
            </div>
            <div className={styles.metaSubRow}>
              {canEditProjectMeta && (
                <label className={styles.folderField} title="所属バンド">
                  <Folder size={12} aria-hidden="true" className={styles.folderIcon} />
                  <select
                    className={styles.folderSelect}
                    value={resolvedProjectBandName}
                    disabled={isReadOnly || isInputLocked || isSharedEditor}
                    onChange={(e) => {
                      const selectedName = e.target.value
                      if (!selectedName) {
                        setProjectBand(project.id, undefined, undefined)
                        return
                      }
                      const matched = cloudBandByName.get(selectedName)
                      setProjectBand(
                        project.id,
                        matched?.id,
                        matched ? matched.name : selectedName,
                      )
                    }}
                    aria-label="所属バンドを変更"
                    data-testid="transport-folder-select"
                  >
                    <option value="">未分類</option>
                    {bandFolders.map((folder) => (
                      <option key={folder} value={folder}>
                        {folder}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {user ? (
                <button
                  type="button"
                  className={`${styles.syncBtn} ${
                    syncStatus === 'error'
                      ? styles.syncBtnError
                      : syncStatus === 'offline'
                        ? styles.syncBtnWarn
                        : styles.syncBtnOk
                  }`}
                  onClick={() => void syncNow()}
                  title={syncError ?? `@${user.username}（クリックで今すぐ同期）`}
                  aria-label={`${transportSyncLabel(syncStatus)}（今すぐ同期）`}
                >
                  {syncStatus === 'offline' || syncStatus === 'error' ? (
                    <CloudOff size={15} aria-hidden="true" />
                  ) : syncStatus === 'syncing' ? (
                    <RefreshCw size={15} aria-hidden="true" />
                  ) : (
                    <Cloud size={15} aria-hidden="true" />
                  )}
                  <span className={styles.syncText}>{transportSyncLabel(syncStatus)}</span>
                </button>
              ) : (
                <button
                  type="button"
                  className={styles.authBtn}
                  onClick={openAuthModal}
                  aria-label="ログインしてクラウド同期"
                  title="ログインしてクラウド同期"
                >
                  <LogIn size={15} aria-hidden="true" />
                  <span className={styles.syncText}>ローカル保存 · ログイン</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {isResumeButton ? (
          <button
            type="button"
            className={`${statusBadgeClass} ${styles.statusActionBtn}`}
            data-audio-status={snapshot.audioStatus}
            onClick={() => void resumeAudio()}
            aria-label={audioStatusLabel}
          >
            <AlertTriangle size={14} aria-hidden="true" className={styles.silentIcon} />
            <span>{audioStatusLabel}</span>
          </button>
        ) : (
          <div
            className={statusBadgeClass}
            role="status"
            data-audio-status={snapshot.audioStatus}
            aria-label={audioStatusLabel}
          >
            {snapshot.audioStatus === 'running' || snapshot.audioStatus === 'idle' ? (
              <Volume2 size={14} aria-hidden="true" className={styles.silentIcon} />
            ) : snapshot.audioStatus === 'error' ? (
              <AlertTriangle size={14} aria-hidden="true" className={styles.silentIcon} />
            ) : (
              <VolumeX size={14} aria-hidden="true" className={styles.silentIcon} />
            )}
            <span>{audioStatusLabel}</span>
          </div>
        )}

        <div className={styles.rightActions}>
          <div className={styles.zoomGroup}>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={handleZoomOut}
              disabled={ui.pxPerBeat <= MIN_PX_PER_BEAT}
              title="タイムラインを縮小"
            aria-label="タイムラインを縮小"
            >
              <ZoomOut size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={handleZoomIn}
              disabled={ui.pxPerBeat >= MAX_PX_PER_BEAT}
              title="タイムラインを拡大"
            aria-label="タイムラインを拡大"
            >
              <ZoomIn size={16} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            className={styles.exportBtn}
            onClick={() => openModal('exportShare')}
            aria-label="書き出しと共有を開く"
          >
            <Share2 size={15} aria-hidden="true" />
            <span className={styles.exportText}>書き出し・共有</span>
          </button>
        </div>
      </div>

      <div className={styles.controlsRow}>
        <div className={styles.transportControls} role="group" aria-label="再生コントロール">
          <button
            type="button"
            className={styles.transportBtn}
            onClick={rewind}
            disabled={isInputLocked}
            title="先頭へ戻す"
            aria-label="先頭へ戻す"
          >
            <SkipBack size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`${styles.transportBtn} ${styles.playBtn} ${
              snapshot.isPlaying ? styles.transportBtnActive : ''
            }`}
            onClick={togglePlay}
            disabled={isCommitting}
            title={snapshot.isPlaying ? '一時停止（Space）' : '再生（Space）'}
            aria-label={snapshot.isPlaying ? '一時停止' : '再生'}
            aria-pressed={snapshot.isPlaying}
          >
            {snapshot.isPlaying ? (
              <Pause size={16} aria-hidden="true" />
            ) : (
              <Play fill="currentColor" size={18} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className={styles.transportBtn}
            onClick={stop}
            disabled={isCommitting}
            title="停止して先頭へ戻す"
            aria-label={isCountIn || isPreparingMic ? '録音準備・カウントインをキャンセル' : '停止して先頭へ戻す'}
          >
            <Square fill="currentColor" size={14} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`${styles.transportBtn} ${styles.recBtn} ${
              snapshot.isRecording || isCountIn || isPreparingMic ? styles.recBtnActive : ''
            }`}
            onClick={toggleRecord}
            title={snapshot.isRecording ? '録音を停止' : '録音'}
            disabled={isCommitting || isReadOnly}
            aria-label={
              isCountIn || isPreparingMic
                ? 'カウントインをキャンセル'
                : snapshot.isRecording
                  ? '録音を停止'
                  : '録音を開始'
            }
            aria-pressed={snapshot.isRecording || isCountIn || isPreparingMic}
          >
            <Circle size={14} aria-hidden="true" fill="currentColor" />
          </button>

        </div>
        <div className={styles.options} role="group" aria-label="再生・録音設定">

          <button
            type="button"
            className={`${styles.transportBtn} ${styles.optionBtn} ${
              project.loop.enabled ? styles.loopBtnActive : ''
            }`}
            onClick={handleToggleLoop}
            disabled={isInputLocked}
            title="ループ再生を切替"
            aria-label="ループ再生を切替"
            aria-pressed={project.loop.enabled}
          >
            <Repeat size={15} aria-hidden="true" />
          </button>

          <div ref={metronomeClusterRef} className={styles.metronomeCluster}>
            <button
              type="button"
              className={`${styles.transportBtn} ${styles.optionBtn} ${
                snapshot.metronomeEnabled ? styles.loopBtnActive : ''
              }`}
              onClick={toggleMetronome}
              title="メトロノームを切替"
              aria-label="メトロノームを切替"
              aria-pressed={snapshot.metronomeEnabled}
            >
              <Activity size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`${styles.metronomeVolTrigger} ${
                metronomeVolOpen ? styles.loopBtnActive : ''
              }`}
              onClick={() => setMetronomeVolOpen((prev) => !prev)}
              title={`メトロノーム音量（現在 ${Math.round(metronomeVolume * 100)}%）`}
              aria-label="メトロノーム音量を調整"
              aria-expanded={metronomeVolOpen}
              data-testid="metronome-volume-toggle"
            >
              <ChevronDown size={13} aria-hidden="true" />
            </button>
            {metronomeVolOpen && (
              <div
                className={styles.metronomePopover}
                role="dialog"
                aria-label="メトロノーム音量調整"
                data-testid="metronome-volume-popover"
              >
                <div className={styles.metronomePopoverHeader}>
                  <span className={styles.metronomePopoverTitle}>クリック音量</span>
                  <span
                    className={`${styles.metronomePopoverValue} tabular-nums`}
                    data-testid="transport-metronome-volume-value"
                  >
                    {Math.round(metronomeVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={metronomeVolume}
                  onChange={(e) => setMetronomeVolume(Number(e.target.value))}
                  className={styles.metronomePopoverSlider}
                  aria-label="メトロノーム音量"
                  data-testid="transport-metronome-volume-slider"
                />
              </div>
            )}
          </div>

          <button
            type="button"
            className={`${styles.transportBtn} ${styles.optionBtn} ${
              snapshot.countInEnabled ? styles.loopBtnActive : ''
            }`}
            onClick={toggleCountIn}
            disabled={isInputLocked}
            title={`録音前1小節カウントイン（${project.timeSignature.numerator}拍）`}
            aria-label="録音前カウントインを切替"
            aria-pressed={snapshot.countInEnabled}
          >
            <Timer size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`${styles.transportBtn} ${styles.optionBtn} ${
              manualLatencyOffsetMs !== 0 ? styles.loopBtnActive : ''
            }`}
            onClick={() => openModal('latencyCalibration')}
            disabled={isInputLocked}
            title={`遅延補正（現在 ${manualLatencyOffsetMs >= 0 ? `+${manualLatencyOffsetMs}` : manualLatencyOffsetMs}ms）`}
            aria-label={`遅延補正（現在 ${manualLatencyOffsetMs}ms）を開く`}
            data-testid="latency-calibration-btn"
          >
            <Gauge size={15} aria-hidden="true" />
          </button>
        </div>

        <div className={styles.utilityGroup} role="group" aria-label="履歴・ループ範囲・ヘルプ">
          <div className={styles.historyBtns}>
            <button
              type="button"
              className={`${styles.transportBtn} ${styles.optionBtn} ${styles.historyBtn}`}
              onClick={handleUndo}
              disabled={!canUndoNow}
              title="元に戻す（Ctrl/Cmd+Z）"
              aria-label="操作を元に戻す"
              data-testid="transport-undo-btn"
            >
              <Undo2 size={15} aria-hidden="true" />
              <span className={styles.historyLabel}>戻す</span>
            </button>
            <button
              type="button"
              className={`${styles.transportBtn} ${styles.optionBtn} ${styles.historyBtn}`}
              onClick={handleRedo}
              disabled={!canRedoNow}
              title="やり直す（Ctrl/Cmd+Shift+Z / Ctrl+Y）"
              aria-label="操作をやり直す"
              data-testid="transport-redo-btn"
            >
              <Redo2 size={15} aria-hidden="true" />
              <span className={styles.historyLabel}>やり直す</span>
            </button>
            <button
              type="button"
              className={`${styles.transportBtn} ${styles.optionBtn} ${styles.shortcutsHelpBtn}`}
              onClick={() => openModal('shortcuts')}
              title="キーボードショートカット早見表（?）"
              aria-label="キーボードショートカット早見表を開く"
              data-testid="shortcuts-help-btn"
            >
              <HelpCircle size={15} aria-hidden="true" />
            </button>
          </div>

          {project.loop.enabled && (
            <div
              className={styles.loopRangeControl}
              role="group"
              aria-label="ループ範囲（小節）"
              data-testid="loop-range-controls"
            >
              <span className={styles.loopRangeLabel}>ループ</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={maxLoopEndBar - 1}
                value={loopStartDraft ?? String(loopStartBar)}
                disabled={isReadOnly || isInputLocked}
                onChange={(e) => handleLoopStartBarChange(e.target.value)}
                onBlur={(e) => commitLoopStartBar(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    commitLoopStartBar(e.currentTarget.value)
                    e.currentTarget.blur()
                  }
                }}
                className={`${styles.loopBarInput} tabular-nums`}
                aria-label="ループ開始小節"
                data-testid="loop-start-bar-input"
              />
              <span className={styles.loopRangeSep} aria-hidden="true">〜</span>
              <input
                type="number"
                inputMode="numeric"
                min={2}
                max={maxLoopEndBar}
                value={loopEndDraft ?? String(loopEndBar)}
                disabled={isReadOnly || isInputLocked}
                onChange={(e) => handleLoopEndBarChange(e.target.value)}
                onBlur={(e) => commitLoopEndBar(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    commitLoopEndBar(e.currentTarget.value)
                    e.currentTarget.blur()
                  }
                }}
                className={`${styles.loopBarInput} tabular-nums`}
                aria-label="ループ終了小節"
                data-testid="loop-end-bar-input"
              />
              <span className={styles.loopRangeUnit}>小節</span>
            </div>
          )}
        </div>

        <div className={styles.readoutGroup}>
          <div className={styles.timeReadout} aria-label="再生位置">
            <span
              ref={barBeatRef}
              className={`${styles.barBeatValue} tabular-nums`}
              data-testid="transport-bar-beat"
            >
              1.1.1
            </span>
            <span
              ref={timecodeRef}
              className={`${styles.timecodeValue} tabular-nums`}
              data-testid="transport-timecode"
            >
              00:00
            </span>
          </div>

          <div className={styles.tempoGroup}>
            <label className={styles.bpmField}>
              <input
                type="number"
                inputMode="numeric"
                min={MIN_BPM}
                max={MAX_BPM}
                value={displayedBpm}
                disabled={isInputLocked}
                onChange={(e) => {
                  const val = e.target.value
                  setBpmDraft(val)
                  const num = Number(val)
                  if (Number.isFinite(num) && num >= MIN_BPM && num <= MAX_BPM) {
                    setBpm(project.id, num)
                  }
                }}
                onBlur={(e) => commitBpm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    commitBpm(e.currentTarget.value)
                    e.currentTarget.blur()
                  }
                }}
                className={`${styles.bpmInput} tabular-nums`}
                aria-label="テンポ BPM"
              />
              <span className={styles.bpmUnit}>BPM</span>
            </label>
            <select
              className={`${styles.timeSigSelect} tabular-nums`}
              value={`${project.timeSignature.numerator}/${project.timeSignature.denominator}`}
              disabled={isReadOnly || isInputLocked}
              onChange={(e) => {
                const [numStr, denStr] = e.target.value.split('/')
                const numerator = Number(numStr)
                const denominator = Number(denStr)
                if (Number.isFinite(numerator) && Number.isFinite(denominator)) {
                  setTimeSignature(project.id, { numerator, denominator })
                }
              }}
              aria-label="拍子"
              title="拍子を変更"
              data-testid="time-signature-select"
            >
              {SUPPORTED_TIME_SIGNATURES.map((ts) => {
                const key = `${ts.numerator}/${ts.denominator}`
                return (
                  <option key={key} value={key}>
                    {key}
                  </option>
                )
              })}
            </select>
          </div>
        </div>

        <div className={styles.masterMeterGroup} aria-label="マスター出力レベル">
          <span className={styles.masterMeterLabel}>OUT</span>
          <div className={styles.masterMeterTrack} aria-hidden="true">
            <div
              ref={masterMeterMaskRef}
              className={styles.masterMeterMask}
              data-level="0.000"
              data-testid="master-meter-fill"
            />
          </div>
          <button
            ref={masterMeterClipRef}
            type="button"
            className={styles.masterClipBtn}
            data-clipped="false"
            onClick={(e) => {
              e.currentTarget.dataset.clipped = 'false'
            }}
            title="0 dBFS クリッピング警告（クリックでクリア）"
            aria-label="マスター 0 dBFS クリップ警告をクリア"
            data-testid="master-meter-clip"
          >
            CLIP
          </button>
        </div>
      </div>

      {showRecStrip && (
        <div className={styles.recStrip} aria-label="録音ステータス">
          <div className={styles.recStripLeft}>
            {!isMidiRecMode && isPreparingMic && (
              <span className={styles.recStateText} role="status">
                マイクを準備しています...（Esc / Stop でキャンセル）
              </span>
            )}
            {isCountIn && (
              <span
                className={styles.countInBadge}
                role="status"
                aria-live="polite"
                data-testid="count-in-indicator"
              >
                {isMidiRecMode ? 'MIDI ' : ''}カウントイン {snapshot.countInBeat ?? 1} / {project.timeSignature.numerator}（Esc / Stop でキャンセル）
              </span>
            )}
            {snapshot.phase === 'recording' && (
              <span className={styles.recStateText} role="status">
                {isMidiRecMode
                  ? 'MIDI 録音中...（鍵盤・外部 MIDI で入力 / Stop・Space で確定）'
                  : '録音中...（Stop / Space で確定）'}
              </span>
            )}
            {isCommitting && (
              <span className={styles.recStateText} role="status">
                {isMidiRecMode ? 'MIDI クリップを保存しています...' : '録音データを保存しています...'}
              </span>
            )}
            {isMidiRecMode ? (
              <span className={styles.headphoneHint} data-testid="midi-rec-status">
                MIDI 録音待機（{armedTrack?.name ?? 'MIDI'} · マイク権限不要 ·{' '}
                {midiStatus.state === 'connected'
                  ? `外部MIDI ${midiStatus.inputNames.length}台`
                  : midiStatus.state === 'unsupported'
                    ? '画面鍵盤対応'
                    : '外部MIDI未接続'}
                ）
              </span>
            ) : (
              <span className={styles.headphoneHint}>
                {hasMonitoredAudio
                  ? monitorInaudibleReason === 'other-solo'
                    ? 'モニター ON（他トラックがソロ（S）中のためモニター音が出ません）'
                    : monitorInaudibleReason === 'muted'
                      ? 'モニター ON（トラックがミュート（M）中のためモニター音が出ません）'
                      : 'ライブモニター ON · ヘッドホン推奨'
                  : '入力モニター OFF · ヘッドホン推奨'}
              </span>
            )}
          </div>

          {!isMidiRecMode && (
            <div className={styles.recLevelGroup} aria-label="マイク入力レベル">
              <span className={styles.recLevelLabel}>IN</span>
              <div className={styles.recLevelTrack} aria-hidden="true">
                <div
                  ref={micLevelFillRef}
                  className={styles.recLevelFill}
                  data-testid="mic-level-fill"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  )
}
