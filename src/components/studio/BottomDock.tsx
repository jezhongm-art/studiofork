import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Grid3x3,
  Headphones,
  Piano,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import { getTrackInaudibleReason } from '../../domain/audible.ts'
import {
  formatPan,
  isPanAutomationActive,
  isVolumeAutomationActive,
} from '../../domain/automation.ts'
import { isTrackFxNeutral } from '../../domain/fx.ts'
import { TRACK_COLOR_PALETTE } from '../../domain/seedProjects.ts'
import { useProjects } from '../../state/projectsContext.ts'
import { useStudioSession } from '../../state/studioSessionContext.ts'
import {
  DEFAULT_MOBILE_SHEET_HEIGHT_DVH,
  DOCK_HEIGHT_MAX,
  DOCK_HEIGHT_MIN,
  MOBILE_SHEET_HEIGHT_MAX_DVH,
  MOBILE_SHEET_HEIGHT_MIN_DVH,
} from '../../storage/studioLayoutStore.ts'
import type { DockTab } from '../../types/studio.ts'
import styles from './BottomDock.module.css'
import { InstrumentPanel } from './dock/InstrumentPanel.tsx'
import { MixerPanel } from './dock/MixerPanel.tsx'
import { SequencerPanel } from './dock/SequencerPanel.tsx'

const AiToolsPanel = lazy(() =>
  import('./dock/AiToolsPanel.tsx').then((m) => ({ default: m.AiToolsPanel })),
)
const FxAutoPitchPanel = lazy(() =>
  import('./dock/FxAutoPitchPanel.tsx').then((m) => ({ default: m.FxAutoPitchPanel })),
)
const PianoRollPanel = lazy(() =>
  import('./dock/PianoRollPanel.tsx').then((m) => ({ default: m.PianoRollPanel })),
)

function DockPanelFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'grid',
        placeItems: 'center',
        minHeight: '120px',
        color: 'var(--text-secondary)',
        fontSize: 'var(--text-sm)',
      }}
    >
      パネルを読み込み中…
    </div>
  )
}

interface DockTabDefinition {
  readonly id: DockTab
  readonly label: string
  readonly compactLabel: string
  readonly icon: ComponentType<{ readonly size?: number; readonly 'aria-hidden'?: boolean }>
}

const DOCK_TABS: readonly DockTabDefinition[] = [
  { id: 'instrument', label: '楽器', compactLabel: '楽器', icon: Piano },
  { id: 'sequencer', label: 'エディター', compactLabel: '編集', icon: Grid3x3 },
  { id: 'fx', label: 'FX・AutoPitch', compactLabel: 'FX', icon: SlidersHorizontal },
  { id: 'ai', label: 'AI ツール', compactLabel: 'AI', icon: Sparkles },
  { id: 'mixer', label: 'ミキサー', compactLabel: 'ミックス', icon: Sliders },
]

function ContextAdaptiveEditor() {
  const { project, ui, selectTrack } = useStudioSession()
  const selectedTrack =
    project.tracks.find((track) => track.id === ui.selectedTrackId) ?? project.tracks[0] ?? null

  if (!selectedTrack) {
    return <SequencerPanel />
  }
  if (selectedTrack.kind === 'drum') {
    return <SequencerPanel />
  }
  if (selectedTrack.kind === 'midi') {
    return <PianoRollPanel />
  }

  const firstMidi = project.tracks.find((t) => t.kind === 'midi') ?? null
  const firstDrum = project.tracks.find((t) => t.kind === 'drum') ?? null

  return (
    <div className={styles.audioEditorNotice}>
      <p className={styles.audioEditorTitle}>
        オーディオトラックはタイムライン上で編集します
      </p>
      <p className={styles.audioEditorDesc}>
        MIDI トラックを選択するとピアノロール、Drum トラックを選択するとステップシーケンサーが開きます。
      </p>
      {(firstMidi || firstDrum) && (
        <div className={styles.audioEditorActions}>
          {firstMidi && (
            <button
              type="button"
              className={styles.audioEditorBtn}
              onClick={() => selectTrack(firstMidi.id)}
            >
              {firstMidi.name}（ピアノロール）を開く
            </button>
          )}
          {firstDrum && (
            <button
              type="button"
              className={styles.audioEditorBtn}
              onClick={() => selectTrack(firstDrum.id)}
            >
              {firstDrum.name}（シーケンサー）を開く
            </button>
          )}
        </div>
      )}
    </div>
  )
}

const MOBILE_SHEET_CLOSE_THRESHOLD_DVH = 22

export interface BottomDockProps {
  readonly dockHeightPx?: number | null
  readonly mobileSheetHeightDvh?: number
  readonly onPreviewDockHeight?: (px: number) => number
  readonly onCommitDockHeight?: (px: number | null) => void
  readonly onPreviewMobileSheetHeight?: (dvh: number) => number
  readonly onCommitMobileSheetHeight?: (dvh: number) => void
}

export function BottomDock({
  dockHeightPx = null,
  mobileSheetHeightDvh = DEFAULT_MOBILE_SHEET_HEIGHT_DVH,
  onPreviewDockHeight,
  onCommitDockHeight,
  onPreviewMobileSheetHeight,
  onCommitMobileSheetHeight,
}: BottomDockProps = {}) {
  const { ui, toggleDock, setActiveDockTab, setMobileOverlay } = useStudioSession()
  const dockRef = useRef<HTMLElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const wasMobileOpenRef = useRef(false)
  const desktopDragRef = useRef<{
    pointerId: number
    startY: number
    startHeight: number
    lastHeight: number
    hasMoved: boolean
  } | null>(null)
  const mobileDragRef = useRef<{
    pointerId: number
    startY: number
    startDvh: number
    lastDvh: number
    lastRawDvh: number
    hasMoved: boolean
  } | null>(null)

  const isMobileOpen = ui.mobileOverlay === 'dock'
  const shouldRenderContent = ui.dockOpen || isMobileOpen

  // Non-modal mobile sheet focus handoff: move focus on open, restore on close (no focus trap)
  useEffect(() => {
    if (isMobileOpen && !wasMobileOpenRef.current) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      closeBtnRef.current?.focus()
    } else if (!isMobileOpen && wasMobileOpenRef.current) {
      const target = previousFocusRef.current
      previousFocusRef.current = null
      if (target && target.isConnected && document.querySelector('dialog[open]') === null) {
        target.focus()
      }
    }
    wasMobileOpenRef.current = isMobileOpen
  }, [isMobileOpen])

  const handleTabClick = (tab: DockTab) => {
    setActiveDockTab(tab)
  }

  const handleDesktopResizeDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !ui.dockOpen || !onPreviewDockHeight) {
      return
    }
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const startHeight = dockRef.current?.getBoundingClientRect().height ?? dockHeightPx ?? 360
    desktopDragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startHeight,
      lastHeight: Math.round(startHeight),
      hasMoved: false,
    }
    event.currentTarget.dataset.resizing = 'true'
  }

  const handleDesktopResizeMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = desktopDragRef.current
    if (!drag || drag.pointerId !== event.pointerId || !onPreviewDockHeight) {
      return
    }
    const nextHeight = onPreviewDockHeight(drag.startHeight + (drag.startY - event.clientY))
    drag.lastHeight = nextHeight
    drag.hasMoved = true
    event.currentTarget.setAttribute('aria-valuenow', String(nextHeight))
  }

  const finishDesktopResize = (event: PointerEvent<HTMLDivElement>, commit: boolean) => {
    const drag = desktopDragRef.current
    if (!drag || drag.pointerId !== event.pointerId) {
      return
    }
    desktopDragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    delete event.currentTarget.dataset.resizing
    if (commit && drag.hasMoved) {
      onCommitDockHeight?.(drag.lastHeight)
    } else if (!commit && drag.hasMoved) {
      onCommitDockHeight?.(dockHeightPx)
    }
  }

  const handleDesktopResizeKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!ui.dockOpen || !onCommitDockHeight) {
      return
    }
    const base = Math.round(dockRef.current?.getBoundingClientRect().height ?? dockHeightPx ?? 360)
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      onCommitDockHeight(base + 10)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      onCommitDockHeight(base - 10)
    }
  }

  const handleMobileResizeDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !onPreviewMobileSheetHeight) {
      return
    }
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    mobileDragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startDvh: mobileSheetHeightDvh,
      lastDvh: mobileSheetHeightDvh,
      lastRawDvh: mobileSheetHeightDvh,
      hasMoved: false,
    }
    event.currentTarget.dataset.resizing = 'true'
  }

  const handleMobileResizeMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = mobileDragRef.current
    if (!drag || drag.pointerId !== event.pointerId || !onPreviewMobileSheetHeight) {
      return
    }
    const deltaDvh = ((drag.startY - event.clientY) / Math.max(1, window.innerHeight)) * 100
    const rawDvh = drag.startDvh + deltaDvh
    drag.lastRawDvh = rawDvh
    const nextDvh = onPreviewMobileSheetHeight(rawDvh)
    drag.lastDvh = nextDvh
    drag.hasMoved = true
    if (dockRef.current) {
      if (rawDvh < MOBILE_SHEET_HEIGHT_MIN_DVH) {
        const visualDvh = `${Math.max(12, Math.round(rawDvh))}dvh`
        dockRef.current.style.height = visualDvh
        dockRef.current.style.maxHeight = visualDvh
      } else {
        dockRef.current.style.removeProperty('height')
        dockRef.current.style.removeProperty('max-height')
      }
    }
    event.currentTarget.setAttribute('aria-valuenow', String(nextDvh))
  }

  const finishMobileResize = (event: PointerEvent<HTMLDivElement>, commit: boolean) => {
    const drag = mobileDragRef.current
    if (!drag || drag.pointerId !== event.pointerId) {
      return
    }
    mobileDragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    delete event.currentTarget.dataset.resizing
    if (dockRef.current) {
      dockRef.current.style.removeProperty('height')
      dockRef.current.style.removeProperty('max-height')
    }
    if (commit && drag.hasMoved && drag.lastRawDvh < MOBILE_SHEET_CLOSE_THRESHOLD_DVH) {
      onPreviewMobileSheetHeight?.(mobileSheetHeightDvh)
      setMobileOverlay('none')
      return
    }
    if (commit && drag.hasMoved) {
      onCommitMobileSheetHeight?.(drag.lastDvh)
    } else if (!commit && drag.hasMoved) {
      onCommitMobileSheetHeight?.(mobileSheetHeightDvh)
    }
  }

  const handleMobileResizeKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!onCommitMobileSheetHeight) {
      return
    }
    const stepDvh = Math.max(1, Math.round((10 / Math.max(1, window.innerHeight)) * 100))
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      onCommitMobileSheetHeight(mobileSheetHeightDvh + stepDvh)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      onCommitMobileSheetHeight(mobileSheetHeightDvh - stepDvh)
    }
  }

  return (
    <section
      ref={dockRef}
      className={`${styles.dock} ${ui.dockOpen ? styles.desktopOpen : styles.desktopClosed} ${
        isMobileOpen ? styles.mobileOpen : styles.mobileClosed
      }`}
      aria-label="スタジオ下部ドック"
    >
      {ui.dockOpen && (
        <div
          role="separator"
          aria-orientation="horizontal"
          aria-label="下部ドックの高さを調整（ダブルクリックで標準サイズに戻す）"
          aria-valuemin={DOCK_HEIGHT_MIN}
          aria-valuemax={DOCK_HEIGHT_MAX}
          aria-valuenow={dockHeightPx ?? 360}
          tabIndex={0}
          className={styles.desktopResizer}
          data-testid="dock-resizer"
          title="上下ドラッグで高さを変更 / ダブルクリックで標準サイズに戻す"
          onPointerDown={handleDesktopResizeDown}
          onPointerMove={handleDesktopResizeMove}
          onPointerUp={(e) => finishDesktopResize(e, true)}
          onPointerCancel={(e) => finishDesktopResize(e, false)}
          onDoubleClick={() => onCommitDockHeight?.(null)}
          onKeyDown={handleDesktopResizeKeyDown}
        />
      )}

      {isMobileOpen && (
        <div
          role="separator"
          aria-orientation="horizontal"
          aria-label="下部ドックシートの高さを調整（下端までドラッグで閉じる・ダブルクリックで標準サイズに戻す）"
          aria-valuemin={MOBILE_SHEET_HEIGHT_MIN_DVH}
          aria-valuemax={MOBILE_SHEET_HEIGHT_MAX_DVH}
          aria-valuenow={mobileSheetHeightDvh}
          tabIndex={0}
          className={styles.mobileGrabHandle}
          data-testid="mobile-dock-sheet-resizer"
          onPointerDown={handleMobileResizeDown}
          onPointerMove={handleMobileResizeMove}
          onPointerUp={(e) => finishMobileResize(e, true)}
          onPointerCancel={(e) => finishMobileResize(e, false)}
          onDoubleClick={() => onCommitMobileSheetHeight?.(DEFAULT_MOBILE_SHEET_HEIGHT_DVH)}
          onKeyDown={handleMobileResizeKeyDown}
        >
          <span className={styles.mobileGrabPill} aria-hidden="true" />
        </div>
      )}
      <div className={styles.header}>
        <div className={styles.tabList} role="tablist" aria-label="ドックパネル切替">
          {DOCK_TABS.map((tab) => {
            const Icon = tab.icon
            const selected = ui.activeDockTab === tab.id
            return (
              <button
                key={tab.id}
                id={`dock-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`dock-panel-${tab.id}`}
                aria-label={tab.label}
                className={`${styles.tabBtn} ${
                  selected && (ui.dockOpen || isMobileOpen) ? styles.tabBtnActive : ''
                }`}
                onClick={() => handleTabClick(tab.id)}
              >
                <Icon size={15} aria-hidden={true} />
                <span className={styles.tabLabel}>{tab.label}</span>
                <span className={styles.compactLabel}>{tab.compactLabel}</span>
              </button>
            )
          })}
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.desktopToggleBtn}
            onClick={() => toggleDock()}
            aria-label={ui.dockOpen ? '下部ドックを閉じる' : '下部ドックを開く'}
            aria-expanded={ui.dockOpen}
          >
            {ui.dockOpen ? (
              <ChevronDown size={16} aria-hidden="true" />
            ) : (
              <ChevronUp size={16} aria-hidden="true" />
            )}
          </button>

          <button
            ref={closeBtnRef}
            type="button"
            className={styles.mobileCloseBtn}
            onClick={() => setMobileOverlay('none')}
            aria-label="下部ドックシートを閉じる"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      {DOCK_TABS.map(({ id }) =>
        shouldRenderContent && ui.activeDockTab === id ? null : (
          <div key={id} id={`dock-panel-${id}`} role="tabpanel" aria-labelledby={`dock-tab-${id}`} hidden />
        ),
      )}
      {shouldRenderContent && (
        <div
          id={`dock-panel-${ui.activeDockTab}`}
          role="tabpanel"
          aria-labelledby={`dock-tab-${ui.activeDockTab}`}
          className={styles.body}
        >
          <Suspense fallback={<DockPanelFallback />}>
            {ui.activeDockTab === 'instrument' && <InstrumentPanel />}
            {ui.activeDockTab === 'sequencer' && <ContextAdaptiveEditor />}
            {ui.activeDockTab === 'fx' && <FxAutoPitchPanel />}
            {ui.activeDockTab === 'ai' && <AiToolsPanel />}
            {ui.activeDockTab === 'mixer' && <MixerPanel />}
          </Suspense>
        </div>
      )}
    </section>
  )
}

export function TrackDetailSheet() {
  const {
    renameTrack,
    setTrackColor,
    reorderTrack,
    duplicateTrack,
    toggleMute,
    toggleSolo,
    toggleArm,
    setTrackVolume,
    setTrackPan,
    setAutomationEnabled,
    isReadOnly,
  } = useProjects()
  const {
    project,
    transport,
    ui,
    autoPitchStatusByTrack,
    selectTrack,
    requestDeleteTrack,
    openTrackFx,
    openTrackAutomation,
    toggleTrackMonitor,
    setMobileOverlay,
    setNotice,
  } = useStudioSession()

  const snapshot = useSyncExternalStore(
    transport.subscribe,
    transport.getSnapshot,
    transport.getSnapshot,
  )
  const isInputLocked = snapshot.isInputLocked

  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const wasOpenRef = useRef(false)

  const isOpen = ui.mobileOverlay === 'trackDetail'
  const track =
    project.tracks.find((item) => item.id === ui.selectedTrackId) ?? project.tracks[0] ?? null
  const trackIndex = track ? project.tracks.findIndex((item) => item.id === track.id) : -1

  const [nameDraft, setNameDraft] = useState<{
    readonly trackId: string
    readonly value: string
  } | null>(null)

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      closeBtnRef.current?.focus()
    } else if (!isOpen && wasOpenRef.current) {
      const target = previousFocusRef.current
      previousFocusRef.current = null
      if (target && target.isConnected && document.querySelector('dialog[open]') === null) {
        target.focus()
      }
    }
    wasOpenRef.current = isOpen
  }, [isOpen])

  if (!isOpen || !track) {
    return null
  }

  const inaudibleReason = getTrackInaudibleReason(track, project.tracks)
  const audible = inaudibleReason === null
  const isArmable = track.kind === 'audio' || track.kind === 'midi'
  const panAutoActive = isPanAutomationActive(track)
  const volAutoActive = isVolumeAutomationActive(track)
  const currentNameDraft =
    nameDraft && nameDraft.trackId === track.id ? nameDraft.value : track.name

  return (
    <section
      className={styles.trackSheet}
      aria-label={`${track.name} トラック詳細`}
      style={{ ['--sheet-track-color' as string]: track.color }}
    >
      <div className={styles.trackSheetHeader}>
        <div className={styles.trackSheetTitleGroup}>
          <span className={styles.trackSheetColor} aria-hidden="true" />
          <div className={styles.trackSheetTitles}>
            <h2 className={styles.trackSheetTitle}>{track.name}</h2>
            <span className={styles.trackSheetSub}>
              {track.kind} ·{' '}
              {audible
                ? '出力オン'
                : inaudibleReason === 'other-solo'
                  ? '他トラックソロ中'
                  : 'ミュート中'}
            </span>
          </div>
        </div>
        <button
          ref={closeBtnRef}
          type="button"
          className={styles.mobileCloseBtn}
          onClick={() => setMobileOverlay('none')}
          aria-label="トラック詳細シートを閉じる"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className={styles.trackSheetBody}>
        <form
          className={styles.sheetRenameField}
          onSubmit={(e) => {
            e.preventDefault()
            if (isReadOnly || isInputLocked) return
            const next = currentNameDraft.trim().slice(0, 48)
            if (next.length > 0) {
              renameTrack(project.id, track.id, next)
            }
            setNameDraft(null)
          }}
        >
          <label htmlFor={`mobile-track-rename-${track.id}`} className={styles.sheetRenameLabel}>
            トラック名
          </label>
          <div className={styles.sheetRenameRow}>
            <input
              id={`mobile-track-rename-${track.id}`}
              type="text"
              maxLength={48}
              value={currentNameDraft}
              disabled={isReadOnly || isInputLocked}
              onChange={(e) => setNameDraft({ trackId: track.id, value: e.target.value })}
              className={styles.sheetRenameInput}
              aria-label="トラック名"
              placeholder="トラック名"
              data-testid="mobile-track-rename-input"
            />
            <button
              type="submit"
              className={styles.sheetRenameSaveBtn}
              disabled={
                isReadOnly ||
                isInputLocked ||
                currentNameDraft.trim().length === 0 ||
                currentNameDraft.trim() === track.name
              }
              aria-label="トラック名を保存"
              data-testid="mobile-track-rename-save"
            >
              <Check size={15} aria-hidden="true" />
              <span>保存</span>
            </button>
          </div>
        </form>

        <div className={styles.sheetColorSection}>
          <span className={styles.sheetRenameLabel}>トラックカラー</span>
          <div className={styles.sheetColorGrid} role="group" aria-label="トラックカラーを選択">
            {TRACK_COLOR_PALETTE.map((swatch) => {
              const active = track.color.toLowerCase() === swatch.value
              return (
                <button
                  key={swatch.value}
                  type="button"
                  disabled={isReadOnly || isInputLocked}
                  className={`${styles.sheetColorBtn} ${
                    active ? styles.sheetColorBtnActive : ''
                  }`}
                  aria-label={`トラックカラーを${swatch.label}に変更`}
                  aria-pressed={active}
                  data-testid={`mobile-track-color-${swatch.value}`}
                  onClick={() => setTrackColor(project.id, track.id, swatch.value)}
                >
                  <span
                    className={styles.sheetColorSwatch}
                    style={{ backgroundColor: swatch.value }}
                    aria-hidden="true"
                  />
                </button>
              )
            })}
          </div>
        </div>

        <div className={styles.sheetReorderRow} role="group" aria-label="トラックの並び替え">
          <button
            type="button"
            className={styles.sheetReorderBtn}
            disabled={isReadOnly || isInputLocked || trackIndex <= 0}
            onClick={() => reorderTrack(project.id, track.id, 'up')}
            aria-label={`${track.name} を上へ移動`}
            data-testid="mobile-track-move-up"
          >
            <ChevronUp size={16} aria-hidden="true" />
            <span>上へ移動</span>
          </button>
          <button
            type="button"
            className={styles.sheetReorderBtn}
            disabled={
              isReadOnly || isInputLocked || trackIndex < 0 || trackIndex >= project.tracks.length - 1
            }
            onClick={() => reorderTrack(project.id, track.id, 'down')}
            aria-label={`${track.name} を下へ移動`}
            data-testid="mobile-track-move-down"
          >
            <ChevronDown size={16} aria-hidden="true" />
            <span>下へ移動</span>
          </button>
        </div>

        <div
          className={`${styles.sheetToggleRow} ${
            track.kind === 'audio' ? styles.sheetToggleRowAudio : ''
          }`}
        >
          <button
            type="button"
            className={`${styles.sheetToggleBtn} ${track.muted ? styles.muteActive : ''}`}
            onClick={() => toggleMute(project.id, track.id)}
            aria-label={`${track.name} をミュート`}
            aria-pressed={track.muted}
          >
            M ミュート
          </button>
          <button
            type="button"
            className={`${styles.sheetToggleBtn} ${track.solo ? styles.soloActive : ''}`}
            onClick={() => toggleSolo(project.id, track.id)}
            aria-label={`${track.name} をソロ`}
            aria-pressed={track.solo}
          >
            S ソロ
          </button>
          <button
            type="button"
            className={`${styles.sheetToggleBtn} ${track.armed ? styles.armActive : ''}`}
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
            R 録音待機
          </button>
          {track.kind === 'audio' && (
            <button
              type="button"
              className={`${styles.sheetToggleBtn} ${
                track.monitorEnabled
                  ? audible
                    ? styles.monitorActive
                    : styles.monitorMutedWarn
                  : ''
              }`}
              disabled={isReadOnly}
              onClick={() => toggleTrackMonitor(track.id)}
              aria-label={`${track.name} のライブモニターを切替`}
              aria-pressed={track.monitorEnabled === true}
            >
              <Headphones size={14} aria-hidden="true" />
              <span>モニター</span>
            </button>
          )}
        </div>
        {track.kind === 'audio' && track.monitorEnabled === true && inaudibleReason !== null && (
          <p className={styles.sheetMonitorWarn} role="status">
            {inaudibleReason === 'other-solo'
              ? '他トラックがソロ（S）中のためモニター音が出ません'
              : 'トラックがミュート（M）中のためモニター音が出ません'}
          </p>
        )}

        <label className={styles.sheetSliderField}>
          <div className={styles.sheetSliderHeader}>
            <span>音量</span>
            <span className="tabular-nums">{Math.round(track.volume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={track.volume}
            onChange={(e) => setTrackVolume(project.id, track.id, Number(e.target.value))}
            className={styles.sheetRange}
            aria-label={`${track.name} の音量`}
          />
        </label>

        <div className={styles.sheetSliderField}>
          <div className={styles.sheetSliderHeader}>
            <span>パン</span>
            {panAutoActive ? (
              <span className={styles.sheetPanAutoGroup}>
                <span className={styles.sheetPanAutoBadge}>Auto</span>
                <button
                  type="button"
                  className={styles.sheetPanReleaseBtn}
                  disabled={isReadOnly || isInputLocked}
                  onClick={() => setAutomationEnabled(project.id, track.id, 'pan', false)}
                  aria-label={`${track.name} の Pan オートメーションを解除`}
                >
                  自動化を解除
                </button>
              </span>
            ) : (
              <span className="tabular-nums">{formatPan(track.pan)}</span>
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
            className={styles.sheetRange}
            aria-label={`${track.name} のパン`}
          />
        </div>

        <div className={styles.sheetFxRow}>
          <div className={styles.sheetFxMeta}>
            <span className={styles.sheetFxLabel}>FX / AutoPitch</span>
            <span className={styles.sheetFxStatus}>
              FX: {!isTrackFxNeutral(track.fx) ? 'ON' : 'OFF'} · AP:{' '}
              {track.kind !== 'audio'
                ? '非対応'
                : track.fx.autoPitchEnabled
                  ? autoPitchStatusByTrack[track.id] === 'processing'
                    ? '補正中'
                    : autoPitchStatusByTrack[track.id] === 'unsupported-length'
                      ? '90秒超'
                      : 'ON'
                  : 'OFF'}
            </span>
          </div>
          <button
            type="button"
            className={styles.sheetFxJumpBtn}
            onClick={() => openTrackFx(track.id)}
            aria-label={`${track.name} の FX・AutoPitch を開く`}
          >
            FX を編集
          </button>
        </div>

        <div className={styles.sheetFxRow}>
          <div className={styles.sheetFxMeta}>
            <span className={styles.sheetFxLabel}>オートメーション</span>
            <span className={styles.sheetFxStatus}>
              Vol: {volAutoActive ? 'ON' : 'OFF'} · Pan: {panAutoActive ? 'ON' : 'OFF'}
            </span>
          </div>
          <button
            type="button"
            className={styles.sheetFxJumpBtn}
            onClick={() => {
              openTrackAutomation(track.id)
              requestAnimationFrame(() => {
                document.getElementById('automation-editor')?.scrollIntoView({ block: 'start' })
              })
            }}
            aria-label={`${track.name} のオートメーション編集を下部ドックで開く`}
          >
            編集する
          </button>
        </div>

        <button
          type="button"
          className={styles.sheetDuplicateTrackBtn}
          disabled={isReadOnly || isInputLocked}
          onClick={() => {
            const newId = duplicateTrack(project.id, track.id)
            if (newId) {
              selectTrack(newId)
              setNotice(`トラック「${track.name}」を複製しました`)
            }
          }}
          aria-label={`${track.name} トラックを複製`}
          data-testid="mobile-track-duplicate-btn"
        >
          <Copy size={16} aria-hidden="true" />
          <span>このトラックを複製</span>
        </button>

        <button
          type="button"
          className={styles.sheetDeleteTrackBtn}
          disabled={isReadOnly || isInputLocked}
          onClick={() => requestDeleteTrack(track.id)}
          aria-label={`${track.name} トラックを削除`}
          data-testid="mobile-track-delete-btn"
        >
          <Trash2 size={16} aria-hidden="true" />
          <span>このトラックを削除</span>
        </button>
      </div>
    </section>
  )
}
