import {
  Activity,
  AlertTriangle,
  ChevronLeft,
  Circle,
  Pause,
  Play,
  Repeat,
  Share2,
  SkipBack,
  Square,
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
import { useProjects } from '../../state/projectsContext.ts'
import {
  MAX_PX_PER_BEAT,
  MIN_PX_PER_BEAT,
} from '../../state/StudioSessionProvider.tsx'
import { useStudioSession } from '../../state/studioSessionContext.ts'
import styles from './TransportBar.module.css'

export function TransportBar() {
  const { setBpm, setLoop } = useProjects()
  const {
    project,
    transport,
    ui,
    togglePlay,
    stop,
    rewind,
    toggleRecord,
    toggleMetronome,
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

  const displayedBpm = bpmDraft ?? String(project.bpm)
  const isInputLocked =
    snapshot.phase === 'preparingMic' ||
    snapshot.phase === 'countIn' ||
    snapshot.phase === 'recording' ||
    snapshot.phase === 'committing'

  const audioStatusLabel =
    snapshot.audioStatus === 'running'
      ? 'Web Audio 稼働中'
      : snapshot.audioStatus === 'suspended'
        ? '音声停止中（タップで再開）'
        : snapshot.audioStatus === 'interrupted'
          ? '音声割り込み（タップで再開）'
          : snapshot.audioStatus === 'fallback'
            ? '無音フォールバック'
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
            aria-label="マイプロジェクトへ戻る"
          >
            <ChevronLeft size={18} aria-hidden="true" />
            <span className={styles.backText}>プロジェクト</span>
          </Link>
          <h1 className={styles.projectTitle} title={project.title}>
            {project.title}
          </h1>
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
              aria-label="タイムラインを縮小"
            >
              <ZoomOut size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={handleZoomIn}
              disabled={ui.pxPerBeat >= MAX_PX_PER_BEAT}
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
            <span className={styles.exportText}>書き出し / 共有</span>
          </button>
        </div>
      </div>

      <div className={styles.controlsRow}>
        <div className={styles.transportControls} role="group" aria-label="再生コントロール">
          <button
            type="button"
            className={styles.transportBtn}
            onClick={rewind}
            aria-label="先頭へ戻す"
          >
            <SkipBack size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`${styles.transportBtn} ${
              snapshot.isPlaying ? styles.transportBtnActive : ''
            }`}
            onClick={togglePlay}
            aria-label={snapshot.isPlaying ? '一時停止' : '再生'}
            aria-pressed={snapshot.isPlaying}
          >
            {snapshot.isPlaying ? (
              <Pause size={16} aria-hidden="true" />
            ) : (
              <Play size={16} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className={styles.transportBtn}
            onClick={stop}
            aria-label="停止して先頭へ戻す"
          >
            <Square size={14} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`${styles.transportBtn} ${styles.recBtn} ${
              snapshot.isRecording ? styles.recBtnActive : ''
            }`}
            onClick={toggleRecord}
            aria-label={snapshot.isRecording ? '録音を停止' : '録音を開始'}
            aria-pressed={snapshot.isRecording}
          >
            <Circle size={14} aria-hidden="true" fill="currentColor" />
          </button>

          <span className={styles.controlDivider} aria-hidden="true" />

          <button
            type="button"
            className={`${styles.transportBtn} ${styles.secondaryToggle} ${
              project.loop.enabled ? styles.loopBtnActive : ''
            }`}
            onClick={handleToggleLoop}
            disabled={isInputLocked}
            aria-label="ループ再生を切替"
            aria-pressed={project.loop.enabled}
          >
            <Repeat size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`${styles.transportBtn} ${styles.secondaryToggle} ${
              snapshot.metronomeEnabled ? styles.loopBtnActive : ''
            }`}
            onClick={toggleMetronome}
            aria-label="メトロノームを切替"
            aria-pressed={snapshot.metronomeEnabled}
          >
            <Activity size={15} aria-hidden="true" />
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
    </header>
  )
}
