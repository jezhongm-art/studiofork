import {
  Check,
  ChevronDown,
  ChevronUp,
  Grid3x3,
  Headphones,
  Piano,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore, type ComponentType } from 'react'
import { isTrackAudible } from '../../domain/audible.ts'
import {
  formatPan,
  isPanAutomationActive,
  isVolumeAutomationActive,
} from '../../domain/automation.ts'
import { isTrackFxNeutral } from '../../domain/fx.ts'
import { useProjects } from '../../state/projectsContext.ts'
import { useStudioSession } from '../../state/studioSessionContext.ts'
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

export function BottomDock() {
  const { ui, toggleDock, setActiveDockTab, setMobileOverlay } = useStudioSession()
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const wasMobileOpenRef = useRef(false)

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

  return (
    <section
      className={`${styles.dock} ${ui.dockOpen ? styles.desktopOpen : styles.desktopClosed} ${
        isMobileOpen ? styles.mobileOpen : styles.mobileClosed
      }`}
      aria-label="スタジオ下部ドック"
    >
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
    requestDeleteTrack,
    openTrackFx,
    openTrackAutomation,
    toggleTrackMonitor,
    setMobileOverlay,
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

  const audible = isTrackAudible(track, project.tracks)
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
              {track.kind} · {audible ? '出力オン' : 'ミュート中'}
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
        {track.kind === 'audio' && track.monitorEnabled === true && !audible && (
          <p className={styles.sheetMonitorWarn} role="status">
            トラックがミュート中のためモニター音が出ません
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
