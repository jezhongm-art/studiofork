import { AudioLines, ChevronRight, GitFork, X } from 'lucide-react'
import { useEffect, useRef, type ComponentType } from 'react'
import { useStudioSession } from '../../state/studioSessionContext.ts'
import type { DrawerTab } from '../../types/studio.ts'
import { CollabForkTab } from './drawer/CollabForkTab.tsx'
import { LoopsTab } from './drawer/LoopsTab.tsx'
import styles from './RightDrawer.module.css'

interface DrawerTabDefinition {
  readonly id: DrawerTab
  readonly label: string
  readonly icon: ComponentType<{ readonly size?: number; readonly 'aria-hidden'?: boolean }>
}

const DRAWER_TABS: readonly DrawerTabDefinition[] = [
  { id: 'loops', label: 'ループ', icon: AudioLines },
  { id: 'collab', label: '共同制作', icon: GitFork },
]

export function RightDrawer() {
  const { ui, toggleDrawer, setActiveDrawerTab, setMobileOverlay } = useStudioSession()
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const wasMobileOpenRef = useRef(false)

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

  return (
    <aside
      className={`${styles.drawer} ${
        ui.drawerOpen ? styles.desktopOpen : styles.desktopClosed
      } ${isMobileOpen ? styles.mobileOpen : styles.mobileClosed}`}
      aria-label="スタジオ右ドロワー"
    >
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
              title={tab.label}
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
          </div>
        )}
      </div>
    </aside>
  )
}
