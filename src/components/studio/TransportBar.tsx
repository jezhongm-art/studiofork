import {
  Activity,
  AlertTriangle,
  ChevronLeft,
  Circle,
  Cloud,
  CloudOff,
  LogIn,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Share2,
  SkipBack,
  Square,
  Timer,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import {
  clampBpm,
  formatTimecode,
  MAX_BPM,
  MIN_BPM,
  ticksToBarBeatTick,
} from '../../domain/timebase.ts'
import { useAuthSync, type SyncStatus } from '../../state/authSyncContext.ts'
import { useProjects } from '../../state/projectsContext.ts'
import {
  MAX_PX_PER_BEAT,
  MIN_PX_PER_BEAT,
} from '../../state/StudioSessionProvider.tsx'
import { useStudioSession } from '../../state/studioSessionContext.ts'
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
  const { setBpm, setLoop, isReadOnly } = useProjects()
  const { user, syncStatus, syncError, openAuthModal, syncNow } = useAuthSync()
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
    subscribeMicLevel,
    resumeAudio,
    setPxPerBeat,
    openModal,
  } = useStudioSession()

  const snapshot = useSyncExternalStore(
    transport.subscribe,
    transport.getSnapshot,
    transport.getSnapshot,
  )

  const [bpmDraft, setBpmDraft] = useState<string | null>(null)

  const barBeatRef = useRef<HTMLSpanElement>(null)
  const timecodeRef = useRef<HTMLSpanElement>(null)
  const micLevelFillRef = useRef<HTMLDivElement>(null)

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
  const showRecStrip = armedTrack !== null || isInputLocked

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
      const nextBarBeat = ticksToBarBeatTick(tick)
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
  }, [transport, project.bpm])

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
            <h1 className={styles.projectTitle} title={project.title}>
              {project.title}
            </h1>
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
            className={`${styles.transportBtn} ${styles.optionBtn} ${
              snapshot.countInEnabled ? styles.loopBtnActive : ''
            }`}
            onClick={toggleCountIn}
            disabled={isInputLocked}
            title="録音前1小節カウントイン（4拍）"
            aria-label="録音前カウントインを切替"
            aria-pressed={snapshot.countInEnabled}
          >
            <Timer size={15} aria-hidden="true" />
          </button>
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
            <span className={`${styles.timeSig} tabular-nums`} aria-label="拍子 4分の4">
              4/4
            </span>
          </div>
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
                {isMidiRecMode ? 'MIDI ' : ''}カウントイン {snapshot.countInBeat ?? 1} / 4（Esc / Stop でキャンセル）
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
                入力モニター OFF · ヘッドホン推奨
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
