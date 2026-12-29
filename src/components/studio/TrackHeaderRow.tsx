import {
  AudioWaveform,
  ChevronDown,
  ChevronUp,
  Copy,
  Drum,
  Headphones,
  Music2,
  Pencil,
  Trash2,
} from 'lucide-react'
import { memo, type PointerEvent } from 'react'
import type { TrackInaudibleReason } from '../../domain/audible.ts'
import { isTrackFxNeutral } from '../../domain/fx.ts'
import { TRACK_COLOR_PALETTE } from '../../domain/seedProjects.ts'
import type { FxCategory, Track, TrackKind } from '../../types/studio.ts'
import styles from './TimelineGrid.module.css'

function TrackKindIcon({ kind }: { readonly kind: TrackKind }) {
  if (kind === 'drum') {
    return <Drum size={14} aria-hidden="true" />
  }
  if (kind === 'midi') {
    return <Music2 size={14} aria-hidden="true" />
  }
  return <AudioWaveform size={14} aria-hidden="true" />
}

export interface TrackHeaderRowProps {
  readonly track: Track
  readonly rowIndex: number
  readonly totalTracks: number
  readonly gridRow: number
  readonly audible: boolean
  readonly inaudibleReason: TrackInaudibleReason | null
  readonly selected: boolean
  readonly isEditingAuto: boolean
  readonly hasActiveAuto: boolean
  readonly isReadOnly: boolean
  readonly isInputLocked: boolean
  readonly isEditingRename: boolean
  readonly editingTrackName: string
  readonly isColorPickerOpen: boolean
  readonly onSelectHeader: (track: Track) => void
  readonly onStartRename: (track: Track) => void
  readonly onEditingNameChange: (value: string) => void
  readonly onCommitRename: (trackId: string, rawName: string) => void
  readonly onCancelRename: () => void
  readonly onToggleMute: (trackId: string) => void
  readonly onToggleSolo: (trackId: string) => void
  readonly onToggleArm: (trackId: string) => void
  readonly onToggleMonitor: (trackId: string) => void
  readonly onSetVolume: (trackId: string, volume: number) => void
  readonly onToggleColorPicker: (trackId: string) => void
  readonly onSelectTrackColor: (trackId: string, color: string) => void
  readonly onReorderTrack: (trackId: string, direction: 'up' | 'down') => void
  readonly onDuplicateTrack: (track: Track) => void
  readonly onOpenTrackFx: (trackId: string, category?: FxCategory) => void
  readonly onToggleAutomation: (trackId: string) => void
  readonly onRequestDelete: (trackId: string) => void
  readonly onHeaderResizeDown: (event: PointerEvent<HTMLDivElement>) => void
  readonly onHeaderResizeMove: (event: PointerEvent<HTMLDivElement>) => void
  readonly onHeaderResizeFinish: (event: PointerEvent<HTMLDivElement>, commit: boolean) => void
  readonly onHeaderResizeReset: () => void
  readonly onRowResizeDown: (event: PointerEvent<HTMLDivElement>) => void
  readonly onRowResizeMove: (event: PointerEvent<HTMLDivElement>) => void
  readonly onRowResizeFinish: (event: PointerEvent<HTMLDivElement>, commit: boolean) => void
  readonly onRowResizeReset: () => void
}

export const TrackHeaderRow = memo(function TrackHeaderRow({
  track,
  rowIndex,
  totalTracks,
  gridRow,
  audible,
  inaudibleReason,
  selected,
  isEditingAuto,
  hasActiveAuto,
  isReadOnly,
  isInputLocked,
  isEditingRename,
  editingTrackName,
  isColorPickerOpen,
  onSelectHeader,
  onStartRename,
  onEditingNameChange,
  onCommitRename,
  onCancelRename,
  onToggleMute,
  onToggleSolo,
  onToggleArm,
  onToggleMonitor,
  onSetVolume,
  onToggleColorPicker,
  onSelectTrackColor,
  onReorderTrack,
  onDuplicateTrack,
  onOpenTrackFx,
  onToggleAutomation,
  onRequestDelete,
  onHeaderResizeDown,
  onHeaderResizeMove,
  onHeaderResizeFinish,
  onHeaderResizeReset,
  onRowResizeDown,
  onRowResizeMove,
  onRowResizeFinish,
  onRowResizeReset,
}: TrackHeaderRowProps) {
  const isArmable = track.kind === 'audio' || track.kind === 'midi'

  return (
    <div
      className={`${styles.trackHeader} ${selected ? styles.trackHeaderSelected : ''} ${
        !audible ? styles.trackHeaderMuted : ''
      } ${track.armed ? styles.trackHeaderArmed : ''}`}
      data-armed={track.armed ? 'true' : undefined}
      style={{
        gridRow,
        ['--track-color' as string]: track.color,
      }}
    >
      <div className={styles.trackColorBar} aria-hidden="true" />

      <div className={styles.trackMetaRow}>
        {isEditingRename ? (
          <div className={styles.trackRenameWrap}>
            <span className={styles.trackKindIcon}>
              <TrackKindIcon kind={track.kind} />
            </span>
            <input
              type="text"
              maxLength={48}
              value={editingTrackName}
              autoFocus
              className={styles.trackRenameInput}
              aria-label="トラック名を編集"
              data-testid={`track-rename-input-${track.id}`}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => onEditingNameChange(e.target.value)}
              onBlur={() => onCommitRename(track.id, editingTrackName)}
              onKeyDown={(e) => {
                e.stopPropagation()
                if (e.key === 'Enter') {
                  e.preventDefault()
                  onCommitRename(track.id, editingTrackName)
                } else if (e.key === 'Escape') {
                  e.preventDefault()
                  onCancelRename()
                }
              }}
            />
          </div>
        ) : (
          <div className={styles.trackTitleCluster}>
            <button
              type="button"
              className={styles.trackSelectBtn}
              title={`${track.name}（クリックで選択 / ダブルクリック・鉛筆ボタン・F2キーで名前変更）`}
              onClick={() => onSelectHeader(track)}
              onDoubleClick={(e) => {
                e.stopPropagation()
                if (!window.matchMedia('(max-width: 767px)').matches) {
                  onStartRename(track)
                }
              }}
              aria-label={`${track.name} トラックを選択`}
            >
              <span className={styles.trackKindIcon}>
                <TrackKindIcon kind={track.kind} />
              </span>
              <span className={styles.trackName}>{track.name}</span>
              {track.armed && (
                <span
                  className={styles.mobileRecPill}
                  data-testid={`mobile-rec-pill-${track.id}`}
                >
                  REC
                </span>
              )}
            </button>
            <button
              type="button"
              className={styles.trackIconBtn}
              disabled={isReadOnly || isInputLocked}
              title={`${track.name} の名前を変更（F2）`}
              aria-label={`${track.name} の名前を変更`}
              data-testid={`track-rename-btn-${track.id}`}
              onClick={(e) => {
                e.stopPropagation()
                onStartRename(track)
              }}
            >
              <Pencil size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        <div className={styles.trackButtons}>
          <button
            type="button"
            className={`${styles.controlToggle} ${track.muted ? styles.muteActive : ''}`}
            title="ミュート"
            onClick={() => onToggleMute(track.id)}
            aria-label={`${track.name} をミュート`}
            aria-pressed={track.muted}
          >
            M
          </button>
          <button
            type="button"
            className={`${styles.controlToggle} ${track.solo ? styles.soloActive : ''}`}
            title="ソロ"
            onClick={() => onToggleSolo(track.id)}
            aria-label={`${track.name} をソロ`}
            aria-pressed={track.solo}
          >
            S
          </button>
          <button
            type="button"
            className={`${styles.controlToggle} ${styles.armBtn} ${
              track.armed ? styles.armActive : ''
            }`}
            disabled={!isArmable || isReadOnly || isInputLocked}
            title={
              !isArmable
                ? 'Drum 録音は非対応（シーケンサーで編集）'
                : isReadOnly
                  ? '読み取り専用モード中は録音待機できません'
                  : 'このトラックで録音する'
            }
            onClick={() => onToggleArm(track.id)}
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
              className={`${styles.controlToggle} ${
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
                    ? 'ライブモニター ON（クリックで OFF）'
                    : inaudibleReason === 'other-solo'
                      ? 'モニター ON（他トラックがソロ（S）中のためモニター音が出ません）'
                      : 'モニター ON（トラックがミュート（M）中のためモニター音が出ません）'
                  : 'ライブモニター（入力音をリアルタイムで聴く）'
              }
              onClick={() => onToggleMonitor(track.id)}
              aria-label={`${track.name} のライブモニターを切替`}
              aria-pressed={track.monitorEnabled === true}
              data-testid={`track-monitor-btn-${track.id}`}
            >
              <Headphones size={13} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className={styles.volumeRow}>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={track.volume}
          onChange={(e) => onSetVolume(track.id, Number(e.target.value))}
          className={styles.volumeSlider}
          style={{ ['--volume' as string]: `${track.volume * 100}%` }}
          aria-label={`${track.name} の音量`}
        />
        <span className={`${styles.volumeValue} tabular-nums`}>
          {Math.round(track.volume * 100)}%
        </span>
      </div>

      <div className={styles.desktopUtilityRow}>
        <div className={styles.trackOrderColorGroup} data-color-picker-container="true">
          <button
            type="button"
            className={`${styles.fxBadgeBtn} ${styles.colorSwatchTrigger}`}
            disabled={isReadOnly || isInputLocked}
            onClick={() => onToggleColorPicker(track.id)}
            title={`${track.name} のカラーを変更`}
            aria-label={`${track.name} のカラーを変更`}
            aria-expanded={isColorPickerOpen}
            data-testid={`track-color-btn-${track.id}`}
          >
            <span
              className={styles.colorSwatchDot}
              style={{ backgroundColor: track.color }}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            className={`${styles.fxBadgeBtn} ${styles.reorderTrackBtn}`}
            disabled={isReadOnly || isInputLocked || rowIndex === 0}
            onClick={() => onReorderTrack(track.id, 'up')}
            title={`${track.name} を上へ移動`}
            aria-label={`${track.name} を上へ移動`}
            data-testid={`track-move-up-${track.id}`}
          >
            <ChevronUp size={13} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${styles.fxBadgeBtn} ${styles.reorderTrackBtn}`}
            disabled={isReadOnly || isInputLocked || rowIndex === totalTracks - 1}
            onClick={() => onReorderTrack(track.id, 'down')}
            title={`${track.name} を下へ移動`}
            aria-label={`${track.name} を下へ移動`}
            data-testid={`track-move-down-${track.id}`}
          >
            <ChevronDown size={13} aria-hidden="true" />
          </button>

          {isColorPickerOpen && (
            <div
              className={`${styles.colorPopover} ${rowIndex === 0 ? styles.colorPopoverDown : ''}`}
              role="group"
              aria-label={`${track.name} のカラーパレット`}
              data-testid={`track-color-palette-${track.id}`}
            >
              {TRACK_COLOR_PALETTE.map((swatch) => {
                const active = track.color.toLowerCase() === swatch.value
                return (
                  <button
                    key={swatch.value}
                    type="button"
                    className={`${styles.colorPopoverSwatch} ${
                      active ? styles.colorPopoverSwatchActive : ''
                    }`}
                    style={{ ['--swatch-color' as string]: swatch.value }}
                    aria-label={`${track.name} のカラーを${swatch.label}に変更`}
                    aria-pressed={active}
                    data-testid={`track-color-swatch-${track.id}-${swatch.value}`}
                    onClick={() => onSelectTrackColor(track.id, swatch.value)}
                  />
                )
              })}
            </div>
          )}
        </div>

        <div className={styles.desktopFxBadges}>
          <button
            type="button"
            className={`${styles.fxBadgeBtn} ${
              !isTrackFxNeutral(track.fx) ? styles.fxBadgeActive : ''
            }`}
            onClick={() => onOpenTrackFx(track.id)}
            title={`${track.name} の FX を開く`}
            aria-label={`${track.name} の FX パネルを開く`}
          >
            FX
          </button>
          {track.kind === 'audio' && (
            <button
              type="button"
              className={`${styles.fxBadgeBtn} ${
                track.fx.autoPitchEnabled ? styles.apBadgeActive : ''
              }`}
              onClick={() => onOpenTrackFx(track.id, 'autopitch')}
              title={`${track.name} の AutoPitch を開く`}
              aria-label={`${track.name} の AutoPitch パネルを開く`}
            >
              AP
            </button>
          )}
          <button
            type="button"
            className={`${styles.fxBadgeBtn} ${
              isEditingAuto
                ? styles.auBadgeEditing
                : hasActiveAuto
                  ? styles.auBadgeActive
                  : ''
            }`}
            onClick={() => onToggleAutomation(track.id)}
            title={`${track.name} のオートメーション編集を切替`}
            aria-label={`${track.name} のオートメーション編集を切替`}
            aria-pressed={isEditingAuto}
            data-testid={`track-au-btn-${track.id}`}
          >
            Au
          </button>
          <button
            type="button"
            className={`${styles.fxBadgeBtn} ${styles.duplicateTrackIconBtn}`}
            disabled={isReadOnly || isInputLocked}
            onClick={() => onDuplicateTrack(track)}
            title={`${track.name} を複製（FX・AutoPitch・設定ごとコピー）`}
            aria-label={`${track.name} トラックを複製`}
            data-testid={`track-duplicate-btn-${track.id}`}
          >
            <Copy size={12} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${styles.fxBadgeBtn} ${styles.deleteTrackIconBtn}`}
            disabled={isReadOnly || isInputLocked}
            onClick={() => onRequestDelete(track.id)}
            title={`${track.name} を削除`}
            aria-label={`${track.name} トラックを削除`}
            data-testid={`track-delete-btn-${track.id}`}
          >
            <Trash2 size={12} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        aria-hidden="true"
        className={styles.headerResizer}
        onPointerDown={onHeaderResizeDown}
        onPointerMove={onHeaderResizeMove}
        onPointerUp={(e) => onHeaderResizeFinish(e, true)}
        onPointerCancel={(e) => onHeaderResizeFinish(e, false)}
        onLostPointerCapture={(e) => onHeaderResizeFinish(e, false)}
        onDoubleClick={onHeaderResizeReset}
      />
      <div
        aria-hidden="true"
        className={styles.rowHeightResizer}
        title="上下ドラッグでトラック行の高さを調整 / ダブルクリックで標準サイズに戻す"
        onPointerDown={onRowResizeDown}
        onPointerMove={onRowResizeMove}
        onPointerUp={(e) => onRowResizeFinish(e, true)}
        onPointerCancel={(e) => onRowResizeFinish(e, false)}
        onLostPointerCapture={(e) => onRowResizeFinish(e, false)}
        onDoubleClick={onRowResizeReset}
      />
    </div>
  )
})
