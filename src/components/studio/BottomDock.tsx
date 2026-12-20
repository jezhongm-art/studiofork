import {
  ChevronDown,
  ChevronUp,
  Grid3x3,
  Piano,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react'
import { useEffect, useRef, useSyncExternalStore, type ComponentType } from 'react'
import { isTrackAudible } from '../../domain/audible.ts'
import { isTrackFxNeutral } from '../../domain/fx.ts'
import { useProjects } from '../../state/projectsContext.ts'
import { useStudioSession } from '../../state/studioSessionContext.ts'
import type { DockTab } from '../../types/studio.ts'
import styles from './BottomDock.module.css'
import { FxAutoPitchPanel } from './dock/FxAutoPitchPanel.tsx'
import { InstrumentPanel } from './dock/InstrumentPanel.tsx'
import { MixerPanel } from './dock/MixerPanel.tsx'
import { SequencerPanel } from './dock/SequencerPanel.tsx'
import { Tier2PreviewPanel } from './dock/Tier2PreviewPanel.tsx'

interface DockTabDefinition {
  readonly id: DockTab
  readonly label: string
  readonly icon: ComponentType<{ readonly size?: number; readonly 'aria-hidden'?: boolean }>
}

const DOCK_TABS: readonly DockTabDefinition[] = [
  { id: 'instrument', label: 'Instrument', icon: Piano },
  { id: 'sequencer', label: 'Sequencer', icon: Grid3x3 },
  { id: 'fx', label: 'FX・AutoPitch', icon: SlidersHorizontal },
  { id: 'ai', label: 'AI Tools', icon: Sparkles },
  { id: 'mixer', label: 'Mixer', icon: Sliders },
]

function formatPan(pan: number): string {
  const rounded = Math.round(pan * 100)
  if (rounded === 0) {
    return 'C'
  }
  return rounded < 0 ? `L${Math.abs(rounded)}` : `R${rounded}`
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
                className={`${styles.tabBtn} ${
                  selected && (ui.dockOpen || isMobileOpen) ? styles.tabBtnActive : ''
                }`}
                onClick={() => handleTabClick(tab.id)}
              >
                <Icon size={15} aria-hidden={true} />
                <span className={styles.tabLabel}>{tab.label}</span>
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

      {shouldRenderContent && (
        <div
          id={`dock-panel-${ui.activeDockTab}`}
          role="tabpanel"
          aria-labelledby={`dock-tab-${ui.activeDockTab}`}
          className={styles.body}
        >
          {ui.activeDockTab === 'instrument' && <InstrumentPanel />}
          {ui.activeDockTab === 'sequencer' && <SequencerPanel />}
          {ui.activeDockTab === 'fx' && <FxAutoPitchPanel />}
          {ui.activeDockTab === 'ai' && <Tier2PreviewPanel />}
          {ui.activeDockTab === 'mixer' && <MixerPanel />}
        </div>
      )}
    </section>
  )
}

export function TrackDetailSheet() {
  const { toggleMute, toggleSolo, toggleArm, setTrackVolume, setTrackPan, isReadOnly } =
    useProjects()
  const { project, transport, ui, autoPitchStatusByTrack, openTrackFx, setMobileOverlay } =
    useStudioSession()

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
        <div className={styles.sheetToggleRow}>
          <button
            type="button"
            className={`${styles.sheetToggleBtn} ${track.muted ? styles.muteActive : ''}`}
            onClick={() => toggleMute(project.id, track.id)}
            aria-label={`${track.name} をミュート`}
            aria-pressed={track.muted}
          >
            M (Mute)
          </button>
          <button
            type="button"
            className={`${styles.sheetToggleBtn} ${track.solo ? styles.soloActive : ''}`}
            onClick={() => toggleSolo(project.id, track.id)}
            aria-label={`${track.name} をソロ`}
            aria-pressed={track.solo}
          >
            S (Solo)
          </button>
          <button
            type="button"
            className={`${styles.sheetToggleBtn} ${track.armed ? styles.armActive : ''}`}
            disabled={track.kind !== 'audio' || isReadOnly || isInputLocked}
            title={
              track.kind !== 'audio'
                ? 'MIDI / Drum 録音は M2 対応予定です'
                : isReadOnly
                  ? '読み取り専用モード中は録音待機できません'
                  : '録音待機（Audio トラック単一排他）'
            }
            onClick={() => toggleArm(project.id, track.id)}
            aria-label={
              track.kind !== 'audio'
                ? `${track.name} は録音非対応（MIDI録音はM2予定）`
                : `${track.name} の録音待機（Arm）を切替`
            }
            aria-pressed={track.armed}
          >
            R (Arm)
          </button>
        </div>

        <label className={styles.sheetSliderField}>
          <div className={styles.sheetSliderHeader}>
            <span>Volume</span>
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

        <label className={styles.sheetSliderField}>
          <div className={styles.sheetSliderHeader}>
            <span>Pan</span>
            <span className="tabular-nums">{formatPan(track.pan)}</span>
          </div>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={track.pan}
            onChange={(e) => setTrackPan(project.id, track.id, Number(e.target.value))}
            className={styles.sheetRange}
            aria-label={`${track.name} のパン`}
          />
        </label>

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
            FX / AP 編集
          </button>
        </div>
      </div>
    </section>
  )
}
