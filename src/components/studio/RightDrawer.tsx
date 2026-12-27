import { AudioLines, ChevronRight, GitBranch, GitFork, X } from 'lucide-react'
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  type ComponentType,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import { useStudioSession } from '../../state/studioSessionContext.ts'
import {
  DEFAULT_MOBILE_SHEET_HEIGHT_DVH,
  DRAWER_WIDTH_MAX,
  DRAWER_WIDTH_MIN,
  MOBILE_SHEET_HEIGHT_MAX_DVH,
  MOBILE_SHEET_HEIGHT_MIN_DVH,
} from '../../storage/studioLayoutStore.ts'
import type { DrawerTab } from '../../types/studio.ts'
import { CollabForkTab } from './drawer/CollabForkTab.tsx'
import { LoopsTab } from './drawer/LoopsTab.tsx'
import styles from './RightDrawer.module.css'

const GitWorkflowTab = lazy(() =>
  import('./drawer/GitWorkflowTab.tsx').then((m) => ({
    default: m.GitWorkflowTab,
  })),
)

interface DrawerTabDefinition {
  readonly id: DrawerTab
  readonly label: string
  readonly title?: string
  readonly icon: ComponentType<{ readonly size?: number; readonly 'aria-hidden'?: boolean }>
}

const DRAWER_TABS: readonly DrawerTabDefinition[] = [
  { id: 'loops', label: 'ループ', icon: AudioLines },
  { id: 'collab', label: '共同制作', icon: GitFork },
  { id: 'git', label: '履歴・提案', title: 'バージョン管理（Git）', icon: GitBranch },
]

const MOBILE_SHEET_CLOSE_THRESHOLD_DVH = 22

export interface RightDrawerProps {
  readonly drawerWidthPx?: number | null
  readonly mobileSheetHeightDvh?: number
  readonly onPreviewDrawerWidth?: (px: number) => number
  readonly onCommitDrawerWidth?: (px: number | null) => void
  readonly onPreviewMobileSheetHeight?: (dvh: number) => number
  readonly onCommitMobileSheetHeight?: (dvh: number) => void
  readonly initialPrId?: string | null
  readonly onConsumeInitialPrId?: () => void
}

export function RightDrawer({
  drawerWidthPx = null,
  mobileSheetHeightDvh = DEFAULT_MOBILE_SHEET_HEIGHT_DVH,
  onPreviewDrawerWidth,
  onCommitDrawerWidth,
  onPreviewMobileSheetHeight,
  onCommitMobileSheetHeight,
  initialPrId = null,
  onConsumeInitialPrId,
}: RightDrawerProps = {}) {
  const { ui, toggleDrawer, setActiveDrawerTab, setMobileOverlay } = useStudioSession()
  const drawerRef = useRef<HTMLElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const wasMobileOpenRef = useRef(false)
  const desktopDragRef = useRef<{
    pointerId: number
    startX: number
    startWidth: number
    lastWidth: number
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

  const isMobileOpen = ui.mobileOverlay === 'drawer'
  const shouldRenderContent = ui.drawerOpen || isMobileOpen

  // Non-modal mobile sheet focus handoff (no focus trap)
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

  const handleDesktopResizeDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !ui.drawerOpen || !onPreviewDrawerWidth) {
      return
    }
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const startWidth = drawerRef.current?.getBoundingClientRect().width ?? drawerWidthPx ?? 344
    desktopDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth,
      lastWidth: Math.round(startWidth),
      hasMoved: false,
    }
    event.currentTarget.dataset.resizing = 'true'
  }

  const handleDesktopResizeMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = desktopDragRef.current
    if (!drag || drag.pointerId !== event.pointerId || !onPreviewDrawerWidth) {
      return
    }
    const nextWidth = onPreviewDrawerWidth(drag.startWidth + (drag.startX - event.clientX))
    drag.lastWidth = nextWidth
    drag.hasMoved = true
    event.currentTarget.setAttribute('aria-valuenow', String(nextWidth))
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
      onCommitDrawerWidth?.(drag.lastWidth)
    } else if (!commit && drag.hasMoved) {
      onCommitDrawerWidth?.(drawerWidthPx)
    }
  }

  const handleDesktopResizeKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!ui.drawerOpen || !onCommitDrawerWidth) {
      return
    }
    const base = Math.round(drawerRef.current?.getBoundingClientRect().width ?? drawerWidthPx ?? 344)
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      onCommitDrawerWidth(base + 10)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      onCommitDrawerWidth(base - 10)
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
    if (drawerRef.current) {
      if (rawDvh < MOBILE_SHEET_HEIGHT_MIN_DVH) {
        const visualDvh = `${Math.max(12, Math.round(rawDvh))}dvh`
        drawerRef.current.style.height = visualDvh
        drawerRef.current.style.maxHeight = visualDvh
      } else {
        drawerRef.current.style.removeProperty('height')
        drawerRef.current.style.removeProperty('max-height')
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
    if (drawerRef.current) {
      drawerRef.current.style.removeProperty('height')
      drawerRef.current.style.removeProperty('max-height')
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
    <aside
      ref={drawerRef}
      className={`${styles.drawer} ${
        ui.drawerOpen ? styles.desktopOpen : styles.desktopClosed
      } ${isMobileOpen ? styles.mobileOpen : styles.mobileClosed}`}
      aria-label="スタジオ右ドロワー"
    >
      {ui.drawerOpen && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="右ドロワーの幅を調整（ダブルクリックで標準サイズに戻す）"
          aria-valuemin={DRAWER_WIDTH_MIN}
          aria-valuemax={DRAWER_WIDTH_MAX}
          aria-valuenow={drawerWidthPx ?? 344}
          tabIndex={0}
          className={styles.desktopResizer}
          data-testid="drawer-resizer"
          title="左右ドラッグで幅を変更 / ダブルクリックで標準サイズに戻す"
          onPointerDown={handleDesktopResizeDown}
          onPointerMove={handleDesktopResizeMove}
          onPointerUp={(e) => finishDesktopResize(e, true)}
          onPointerCancel={(e) => finishDesktopResize(e, false)}
          onDoubleClick={() => onCommitDrawerWidth?.(null)}
          onKeyDown={handleDesktopResizeKeyDown}
        />
      )}

      {isMobileOpen && (
        <div
          role="separator"
          aria-orientation="horizontal"
          aria-label="右ドロワーシートの高さを調整（下端までドラッグで閉じる・ダブルクリックで標準サイズに戻す）"
          aria-valuemin={MOBILE_SHEET_HEIGHT_MIN_DVH}
          aria-valuemax={MOBILE_SHEET_HEIGHT_MAX_DVH}
          aria-valuenow={mobileSheetHeightDvh}
          tabIndex={0}
          className={styles.mobileGrabHandle}
          data-testid="mobile-drawer-sheet-resizer"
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
      {/* Collapsed desktop vertical rail */}
      <div className={styles.collapsedRail}>
        {DRAWER_TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              type="button"
              className={styles.railBtn}
              onClick={() => setActiveDrawerTab(tab.id)}
              aria-label={`${tab.label} ドロワーを開く`}
              title={tab.title ?? tab.label}
            >
              <Icon size={18} aria-hidden={true} />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Expanded header + content (desktop open or mobile sheet) */}
      <div className={styles.expandedContent}>
        <div className={styles.header}>
          <div className={styles.tabList} role="tablist" aria-label="右ドロワータブ切替">
            {DRAWER_TABS.map((tab) => {
              const Icon = tab.icon
              const selected = ui.activeDrawerTab === tab.id
              return (
                <button
                  key={tab.id}
                  id={`drawer-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`drawer-panel-${tab.id}`}
                  className={`${styles.tabBtn} ${selected ? styles.tabBtnActive : ''}`}
                  title={tab.title}
                  onClick={() => setActiveDrawerTab(tab.id)}
                >
                  <Icon size={14} aria-hidden={true} />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            className={styles.desktopCollapseBtn}
            onClick={() => toggleDrawer()}
            aria-label="右ドロワーを閉じる"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>

          <button
            ref={closeBtnRef}
            type="button"
            className={styles.mobileCloseBtn}
            onClick={() => setMobileOverlay('none')}
            aria-label="右ドロワーシートを閉じる"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {DRAWER_TABS.map(({ id }) =>
          shouldRenderContent && ui.activeDrawerTab === id ? null : (
            <div key={id} id={`drawer-panel-${id}`} role="tabpanel" aria-labelledby={`drawer-tab-${id}`} hidden />
          ),
        )}
        {shouldRenderContent && (
          <div
            id={`drawer-panel-${ui.activeDrawerTab}`}
            role="tabpanel"
            aria-labelledby={`drawer-tab-${ui.activeDrawerTab}`}
            className={styles.body}
          >
            {ui.activeDrawerTab === 'loops' && <LoopsTab />}
            {ui.activeDrawerTab === 'collab' && <CollabForkTab />}
            {ui.activeDrawerTab === 'git' && (
              <Suspense
                fallback={
                  <div className={styles.loadingFallback}>履歴・提案パネルを読み込んでいます…</div>
                }
              >
                <GitWorkflowTab
                  initialPrId={initialPrId}
                  onConsumeInitialPrId={onConsumeInitialPrId}
                />
              </Suspense>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
