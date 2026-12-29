import { Headphones, Pencil } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { getTrackInaudibleReason } from '../../../domain/audible.ts'
import {
  formatPan,
  formatVolumeDb,
  isPanAutomationActive,
  peakToMeterRatio,
} from '../../../domain/automation.ts'
import { useProjects } from '../../../state/projectsContext.ts'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import { AutomationMobileEditor } from './AutomationMobileEditor.tsx'
import styles from './MixerPanel.module.css'

const METER_DECAY = 0.86

export function MixerPanel() {
  const {
    renameTrack,
    toggleMute,
    toggleSolo,
    toggleArm,
    clearAllSolo,
    clearAllMute,
    setTrackVolume,
    setTrackPan,
    setAutomationEnabled,
    isReadOnly,
  } = useProjects()
  const {
    project,
    transport,
    ui,
    selectTrack,
    toggleTrackMonitor,
    getTrackMeterLevel,
  } = useStudioSession()

  const snapshot = useSyncExternalStore(
    transport.subscribe,
    transport.getSnapshot,
    transport.getSnapshot,
  )
  const isInputLocked = snapshot.isInputLocked
  const hasMonitoredAudio = project.tracks.some(
    (track) => track.kind === 'audio' && track.monitorEnabled === true,
  )
  const isMeterActive =
    snapshot.isPlaying || snapshot.phase === 'countIn' || hasMonitoredAudio
  const soloCount = project.tracks.filter((track) => track.solo).length
  const muteCount = project.tracks.filter((track) => track.muted).length

  const [editingTrackId, setEditingTrackId] = useState<string | null>(null)
  const [editingTrackName, setEditingTrackName] = useState('')
  const renameCancelledRef = useRef(false)
  const trackMaskRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const trackClipRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const trackIdsRef = useRef<readonly string[]>([])

  useEffect(() => {
    trackIdsRef.current = project.tracks.map((track) => track.id)
  }, [project.tracks])

  // Direct DOM ref meter updates while playing/countIn/monitoring (0 React re-renders, 0 rAF when stopped)
  useEffect(() => {
    const resetAllBars = () => {
      for (const mask of trackMaskRefs.current.values()) {
        mask.style.transform = 'scaleX(1)'
        mask.dataset.level = '0.000'
      }
    }

    if (!isMeterActive) {
      resetAllBars()
      return undefined
    }

    let rafId = 0
    const smoothedTracks = new Map<string, number>()

    const tick = () => {
      for (const trackId of trackIdsRef.current) {
        const level = getTrackMeterLevel(trackId)
        const target = peakToMeterRatio(level.peak)
        const prev = smoothedTracks.get(trackId) ?? 0
        const next = Math.max(target, prev * METER_DECAY)
        const clean = next < 0.002 ? 0 : next
        smoothedTracks.set(trackId, clean)
        const maskEl = trackMaskRefs.current.get(trackId)
        if (maskEl) {
          maskEl.style.transform = `scaleX(${1 - clean})`
          maskEl.dataset.level = clean.toFixed(3)
        }
        if (level.clipped) {
          const clipEl = trackClipRefs.current.get(trackId)
          if (clipEl) {
            clipEl.dataset.clipped = 'true'
          }
        }
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(rafId)
      resetAllBars()
    }
  }, [isMeterActive, getTrackMeterLevel])

  const startRename = (trackId: string, currentName: string) => {
    if (isReadOnly || isInputLocked) return
    renameCancelledRef.current = false
    setEditingTrackId(trackId)
    setEditingTrackName(currentName)
  }

  const commitRename = (trackId: string, raw: string) => {
    setEditingTrackId(null)
    if (renameCancelledRef.current) {
      renameCancelledRef.current = false
      return
    }
    const trimmed = raw.trim().slice(0, 48)
    if (trimmed.length > 0) {
      renameTrack(project.id, trackId, trimmed)
    }
  }

  if (project.tracks.length === 0) {
    return (
      <div className={styles.emptyState}>
        <p className={styles.emptyText}>ミキサーに表示するトラックがありません。</p>
      </div>
    )
  }

  return (
    <div className={styles.mixerLayout}>
      <div className={styles.mixerMain}>
        <div className={styles.mixerHeader} role="toolbar" aria-label="ミキサー一括操作">
          <div className={styles.bulkActions}>
            <button
              type="button"
              className={`${styles.bulkBtn} ${soloCount > 0 ? styles.bulkBtnSoloActive : ''}`}
              disabled={isReadOnly || soloCount === 0}
              onClick={() => clearAllSolo(project.id)}
              title="すべてのトラックのソロを解除"
              aria-label="全ソロ解除"
              data-testid="mixer-clear-all-solo"
            >
              全ソロ解除{soloCount > 0 ? ` (${soloCount})` : ''}
            </button>
            <button
              type="button"
              className={`${styles.bulkBtn} ${muteCount > 0 ? styles.bulkBtnMuteActive : ''}`}
              disabled={isReadOnly || muteCount === 0}
              onClick={() => clearAllMute(project.id)}
              title="すべてのトラックのミュートを解除"
              aria-label="全ミュート解除"
              data-testid="mixer-clear-all-mute"
            >
              全ミュート解除{muteCount > 0 ? ` (${muteCount})` : ''}
            </button>
          </div>
        </div>

        <div className={styles.stripList} role="region" aria-label="ミキサーチャンネル一覧">
          {project.tracks.map((track) => {
            const inaudibleReason = getTrackInaudibleReason(track, project.tracks)
            const audible = inaudibleReason === null
            const selected = ui.selectedTrackId === track.id
            const volDbLabel = formatVolumeDb(track.volume)
            const panAutoActive = isPanAutomationActive(track)
            const isArmable = track.kind === 'audio' || track.kind === 'midi'

            return (
              <div
                key={track.id}
                className={`${styles.channelStrip} ${selected ? styles.channelSelected : ''} ${
                  !audible ? styles.channelMuted : ''
                }`}
                style={{ ['--strip-color' as string]: track.color }}
              >
                <div className={styles.stripHeader}>
                  {editingTrackId === track.id ? (
                    <div className={styles.renameWrap}>
                      <span className={styles.colorBar} aria-hidden="true" />
                      <input
                        type="text"
                        maxLength={48}
                        value={editingTrackName}
                        autoFocus
                        className={styles.renameInput}
                        aria-label={`${track.name} のトラック名を編集`}
                        data-testid={`mixer-track-rename-input-${track.id}`}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) => setEditingTrackName(e.target.value)}
                        onBlur={() => commitRename(track.id, editingTrackName)}
                        onKeyDown={(e) => {
                          e.stopPropagation()
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            commitRename(track.id, editingTrackName)
                          } else if (e.key === 'Escape') {
                            e.preventDefault()
                            renameCancelledRef.current = true
                            setEditingTrackId(null)
                          }
                        }}
                      />
                    </div>
                  ) : (
                    <div className={styles.titleCluster}>
                      <button
                        type="button"
                        className={styles.trackTitleBtn}
                        aria-pressed={selected}
                        onClick={() => selectTrack(track.id)}
                        onDoubleClick={() => startRename(track.id, track.name)}
                        title={`${track.name}（クリックで選択 / ダブルクリック・鉛筆ボタンで名前変更）`}
                      >
                        <span className={styles.colorBar} aria-hidden="true" />
                        <span className={styles.trackName}>{track.name}</span>
                      </button>
                      <button
                        type="button"
                        className={styles.renameBtn}
                        disabled={isReadOnly || isInputLocked}
                        onClick={() => startRename(track.id, track.name)}
                        title={`${track.name} の名前を変更`}
                        aria-label={`${track.name} の名前を変更`}
                        data-testid={`mixer-track-rename-btn-${track.id}`}
                      >
                        <Pencil size={13} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  <span
                    className={`${styles.audibleDot} ${
                      audible ? styles.audibleOn : styles.audibleOff
                    }`}
                    title={
                      audible
                        ? '出力オン'
                        : inaudibleReason === 'other-solo'
                          ? '他トラックソロ中'
                          : 'ミュート中'
                    }
                    aria-label={
                      audible
                        ? `${track.name} 出力オン`
                        : inaudibleReason === 'other-solo'
                          ? `${track.name} 他トラックソロ中`
                          : `${track.name} ミュート中`
                    }
                  />
                </div>

                <div className={styles.trackMeterRow} aria-label={`${track.name} の出力レベル`}>
                  <div className={styles.meterTrack} aria-hidden="true">
                    <div
                      ref={(el) => {
                        if (el) {
                          trackMaskRefs.current.set(track.id, el)
                        } else {
                          trackMaskRefs.current.delete(track.id)
                        }
                      }}
                      className={styles.meterMask}
                      data-level="0.000"
                      data-testid={`mixer-track-meter-${track.id}`}
                    />
                  </div>
                  <button
                    ref={(el) => {
                      if (el) {
                        trackClipRefs.current.set(track.id, el)
                      } else {
                        trackClipRefs.current.delete(track.id)
                      }
                    }}
                    type="button"
                    className={styles.clipBtn}
                    data-clipped="false"
                    onClick={(e) => {
                      e.currentTarget.dataset.clipped = 'false'
                    }}
                    title="0 dBFS クリッピング警告（クリックでクリア）"
                    aria-label={`${track.name} の 0 dBFS クリップ警告をクリア`}
                    data-testid={`mixer-track-clip-${track.id}`}
                  >
                    CLIP
                  </button>
                </div>

                <div className={styles.controlGroup}>
                  <div className={styles.sliderHeader}>
                    <span className={styles.controlLabel}>音量</span>
                    <span
                      className={`${styles.controlValue} tabular-nums`}
                      data-testid={`mixer-volume-db-${track.id}`}
                      title="ダブルクリックで 0.0 dB にリセット"
                      onMouseDown={(e) => {
                        if (e.detail > 1) e.preventDefault()
                      }}
                      onDoubleClick={(e) => {
                        e.preventDefault()
                        if (!isReadOnly) setTrackVolume(project.id, track.id, 1)
                      }}
                    >
                      {volDbLabel}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={track.volume}
                    onChange={(e) => setTrackVolume(project.id, track.id, Number(e.target.value))}
                    onMouseDown={(e) => {
                      if (e.detail > 1) e.preventDefault()
                    }}
                    onDoubleClick={(e) => {
                      e.preventDefault()
                      if (!isReadOnly) setTrackVolume(project.id, track.id, 1)
                    }}
                    title="ダブルクリックで 0.0 dB にリセット"
                    className={styles.rangeInput}
                    aria-label={`${track.name} のミキサー音量`}
                    data-testid={`mixer-volume-slider-${track.id}`}
                  />
                </div>

                <div className={styles.controlGroup}>
                  <div className={styles.sliderHeader}>
                    <span className={styles.controlLabel}>Pan</span>
                    {panAutoActive ? (
                      <span className={styles.panAutoGroup}>
                        <span className={styles.panAutoBadge} data-testid={`pan-auto-badge-${track.id}`}>
                          Auto
                        </span>
                        <button
                          type="button"
                          className={styles.panAutoReleaseBtn}
                          disabled={isReadOnly || isInputLocked}
                          onClick={() =>
                            setAutomationEnabled(project.id, track.id, 'pan', false)
                          }
                          aria-label={`${track.name} の Pan オートメーションを解除`}
                        >
                          解除
                        </button>
                      </span>
                    ) : (
                      <span
                        className={`${styles.controlValue} tabular-nums`}
                        data-testid={`mixer-pan-value-${track.id}`}
                        title="ダブルクリックで C にリセット"
                        onMouseDown={(e) => {
                          if (e.detail > 1) e.preventDefault()
                        }}
                        onDoubleClick={(e) => {
                          e.preventDefault()
                          if (!isReadOnly) setTrackPan(project.id, track.id, 0)
                        }}
                      >
                        {formatPan(track.pan)}
                      </span>
                    )}
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={track.pan}
                    disabled={panAutoActive}
                    onChange={(e) => setTrackPan(project.id, track.id, Number(e.target.value))}
                    onMouseDown={(e) => {
                      if (e.detail > 1) e.preventDefault()
                    }}
                    onDoubleClick={(e) => {
                      e.preventDefault()
                      if (!isReadOnly && !panAutoActive) setTrackPan(project.id, track.id, 0)
                    }}
                    title="ダブルクリックで C にリセット"
                    className={styles.rangeInput}
                    aria-label={`${track.name} のパン`}
                    data-testid={`mixer-pan-slider-${track.id}`}
                  />
                </div>

                <div
                  className={`${styles.buttonRow} ${
                    track.kind === 'audio' ? styles.buttonRowAudio : ''
                  }`}
                >
                  <button
                    type="button"
                    className={`${styles.toggleBtn} ${track.muted ? styles.muteActive : ''}`}
                    onClick={() => toggleMute(project.id, track.id)}
                    aria-label={`${track.name} をミュート`}
                    aria-pressed={track.muted}
                  >
                    M
                  </button>
                  <button
                    type="button"
                    className={`${styles.toggleBtn} ${track.solo ? styles.soloActive : ''}`}
                    onClick={() => toggleSolo(project.id, track.id)}
                    aria-label={`${track.name} をソロ`}
                    aria-pressed={track.solo}
                  >
                    S
                  </button>
                  <button
                    type="button"
                    className={`${styles.toggleBtn} ${track.armed ? styles.armActive : ''}`}
                    disabled={!isArmable || isReadOnly || isInputLocked}
                    title={
                      !isArmable
                        ? 'Drum 録音は非対応（シーケンサーで編集）'
                        : isReadOnly
                          ? '読み取り専用モード中は録音待機できません'
                          : 'このトラックで録音する'
                    }
                    onClick={() => toggleArm(project.id, track.id)}
                    aria-label={
                      !isArmable
                        ? `${track.name} は Drum 録音非対応（シーケンサーで編集）`
                        : `${track.name} の録音待機（Arm）を切替`
                    }
                    aria-pressed={track.armed}
                  >
                    R
                  </button>
                  {track.kind === 'audio' && (
                    <button
                      type="button"
                      className={`${styles.toggleBtn} ${
                        track.monitorEnabled
                          ? audible
                            ? styles.monitorActive
                            : styles.monitorMutedWarn
                          : ''
                      }`}
                      disabled={isReadOnly}
                      title={
                        track.monitorEnabled
                          ? audible
                            ? 'ライブモニター ON'
                            : inaudibleReason === 'other-solo'
                              ? '他トラックがソロ（S）中のためモニター音が出ません'
                              : 'トラックがミュート（M）中のためモニター音が出ません'
                          : 'ライブモニター'
                      }
                      onClick={() => toggleTrackMonitor(track.id)}
                      aria-label={`${track.name} のライブモニターを切替`}
                      aria-pressed={track.monitorEnabled === true}
                    >
                      <Headphones size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <AutomationMobileEditor />
    </div>
  )
}
