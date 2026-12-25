import { Headphones, Pencil } from 'lucide-react'
import { useRef, useState, useSyncExternalStore } from 'react'
import { isTrackAudible } from '../../../domain/audible.ts'
import { formatPan, isPanAutomationActive } from '../../../domain/automation.ts'
import { useProjects } from '../../../state/projectsContext.ts'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import { AutomationMobileEditor } from './AutomationMobileEditor.tsx'
import styles from './MixerPanel.module.css'

export function MixerPanel() {
  const {
    renameTrack,
    toggleMute,
    toggleSolo,
    toggleArm,
    setTrackVolume,
    setTrackPan,
    setAutomationEnabled,
    isReadOnly,
  } = useProjects()
  const { project, transport, ui, selectTrack, toggleTrackMonitor } = useStudioSession()

  const snapshot = useSyncExternalStore(
    transport.subscribe,
    transport.getSnapshot,
    transport.getSnapshot,
  )
  const isInputLocked = snapshot.isInputLocked

  const [editingTrackId, setEditingTrackId] = useState<string | null>(null)
  const [editingTrackName, setEditingTrackName] = useState('')
  const renameCancelledRef = useRef(false)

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
      <div className={styles.stripList} role="region" aria-label="ミキサーチャンネル一覧">
        {project.tracks.map((track) => {
          const audible = isTrackAudible(track, project.tracks)
          const selected = ui.selectedTrackId === track.id
          const volPercent = Math.round(track.volume * 100)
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
                  title={audible ? '出力オン' : 'ミュート中'}
                  aria-label={audible ? `${track.name} 出力オン` : `${track.name} ミュート中`}
                />
              </div>

              <div className={styles.controlGroup}>
                <div className={styles.sliderHeader}>
                  <span className={styles.controlLabel}>音量</span>
                  <span className={`${styles.controlValue} tabular-nums`}>{volPercent}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={track.volume}
                  onChange={(e) => setTrackVolume(project.id, track.id, Number(e.target.value))}
                  className={styles.rangeInput}
                  aria-label={`${track.name} のミキサー音量`}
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
                    <span className={`${styles.controlValue} tabular-nums`}>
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
                  className={styles.rangeInput}
                  aria-label={`${track.name} のパン`}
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
                          : 'トラックがミュート中のためモニター音が出ません'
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

      <AutomationMobileEditor />
    </div>
  )
}
