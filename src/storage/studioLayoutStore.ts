import type { StorageLike } from '../types/studio.ts'

export const STUDIO_LAYOUT_STORAGE_KEY = 'studiofork:v1:studio_layout'

export const DOCK_HEIGHT_MIN = 180
export const DOCK_HEIGHT_MAX = 560
export const DOCK_HEIGHT_VIEWPORT_RATIO = 0.68

export const DRAWER_WIDTH_MIN = 260
export const DRAWER_WIDTH_MAX = 540
export const TIMELINE_MIN_WIDTH_PX = 320

export const TRACK_HEADER_WIDTH_MIN = 180
export const TRACK_HEADER_WIDTH_MAX = 360

export const TRACK_ROW_HEIGHT_MIN = 64
export const TRACK_ROW_HEIGHT_MAX = 140

export const MOBILE_SHEET_HEIGHT_MIN_DVH = 36
export const MOBILE_SHEET_HEIGHT_MAX_DVH = 74
export const DEFAULT_MOBILE_SHEET_HEIGHT_DVH = 58

export interface StudioLayoutState {
  readonly dockHeightPx: number | null
  readonly drawerWidthPx: number | null
  readonly trackHeaderWidthPx: number | null
  readonly trackRowHeightPx: number | null
  readonly mobileSheetHeightDvh: number
}

export const DEFAULT_STUDIO_LAYOUT: StudioLayoutState = {
  dockHeightPx: null,
  drawerWidthPx: null,
  trackHeaderWidthPx: null,
  trackRowHeightPx: null,
  mobileSheetHeightDvh: DEFAULT_MOBILE_SHEET_HEIGHT_DVH,
}

function resolveDefaultStorage(): StorageLike | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function clampDockHeightPx(value: number, viewportHeight?: number): number {
  const safe = Number.isFinite(value) ? Math.round(value) : DOCK_HEIGHT_MIN
  const dynamicMax =
    typeof viewportHeight === 'number' && Number.isFinite(viewportHeight) && viewportHeight > 0
      ? Math.max(
          DOCK_HEIGHT_MIN,
          Math.min(DOCK_HEIGHT_MAX, Math.floor(viewportHeight * DOCK_HEIGHT_VIEWPORT_RATIO)),
        )
      : DOCK_HEIGHT_MAX
  return Math.min(dynamicMax, Math.max(DOCK_HEIGHT_MIN, safe))
}

export function clampDrawerWidthPx(value: number, viewportWidth?: number): number {
  const safe = Number.isFinite(value) ? Math.round(value) : DRAWER_WIDTH_MIN
  const dynamicMax =
    typeof viewportWidth === 'number' && Number.isFinite(viewportWidth) && viewportWidth > 0
      ? Math.max(
          DRAWER_WIDTH_MIN,
          Math.min(DRAWER_WIDTH_MAX, Math.floor(viewportWidth - TIMELINE_MIN_WIDTH_PX)),
        )
      : DRAWER_WIDTH_MAX
  return Math.min(dynamicMax, Math.max(DRAWER_WIDTH_MIN, safe))
}

export function clampTrackHeaderWidthPx(value: number): number {
  const safe = Number.isFinite(value) ? Math.round(value) : TRACK_HEADER_WIDTH_MIN
  return Math.min(TRACK_HEADER_WIDTH_MAX, Math.max(TRACK_HEADER_WIDTH_MIN, safe))
}

export function clampTrackRowHeightPx(value: number): number {
  const safe = Number.isFinite(value) ? Math.round(value) : TRACK_ROW_HEIGHT_MIN
  return Math.min(TRACK_ROW_HEIGHT_MAX, Math.max(TRACK_ROW_HEIGHT_MIN, safe))
}

export function clampMobileSheetHeightDvh(value: number): number {
  const safe = Number.isFinite(value) ? Math.round(value) : DEFAULT_MOBILE_SHEET_HEIGHT_DVH
  return Math.min(MOBILE_SHEET_HEIGHT_MAX_DVH, Math.max(MOBILE_SHEET_HEIGHT_MIN_DVH, safe))
}

export function sanitizeStudioLayout(
  raw: unknown,
  viewport?: { readonly width?: number; readonly height?: number },
): StudioLayoutState {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_STUDIO_LAYOUT }
  }
  const candidate = raw as Record<string, unknown>

  const dockHeightPx =
    typeof candidate.dockHeightPx === 'number' && Number.isFinite(candidate.dockHeightPx)
      ? clampDockHeightPx(candidate.dockHeightPx, viewport?.height)
      : null

  const drawerWidthPx =
    typeof candidate.drawerWidthPx === 'number' && Number.isFinite(candidate.drawerWidthPx)
      ? clampDrawerWidthPx(candidate.drawerWidthPx, viewport?.width)
      : null

  const trackHeaderWidthPx =
    typeof candidate.trackHeaderWidthPx === 'number' && Number.isFinite(candidate.trackHeaderWidthPx)
      ? clampTrackHeaderWidthPx(candidate.trackHeaderWidthPx)
      : null

  const trackRowHeightPx =
    typeof candidate.trackRowHeightPx === 'number' && Number.isFinite(candidate.trackRowHeightPx)
      ? clampTrackRowHeightPx(candidate.trackRowHeightPx)
      : null

  const mobileSheetHeightDvh =
    typeof candidate.mobileSheetHeightDvh === 'number' &&
    Number.isFinite(candidate.mobileSheetHeightDvh)
      ? clampMobileSheetHeightDvh(candidate.mobileSheetHeightDvh)
      : DEFAULT_MOBILE_SHEET_HEIGHT_DVH

  return {
    dockHeightPx,
    drawerWidthPx,
    trackHeaderWidthPx,
    trackRowHeightPx,
    mobileSheetHeightDvh,
  }
}

export function loadStudioLayout(
  injectedStorage?: StorageLike,
  viewport?: { readonly width?: number; readonly height?: number },
): StudioLayoutState {
  const storage = injectedStorage ?? resolveDefaultStorage()
  if (!storage) {
    return { ...DEFAULT_STUDIO_LAYOUT }
  }
  try {
    const raw = storage.getItem(STUDIO_LAYOUT_STORAGE_KEY)
    if (!raw) {
      return { ...DEFAULT_STUDIO_LAYOUT }
    }
    return sanitizeStudioLayout(JSON.parse(raw), viewport)
  } catch {
    return { ...DEFAULT_STUDIO_LAYOUT }
  }
}

export function saveStudioLayout(
  layout: StudioLayoutState,
  injectedStorage?: StorageLike,
  viewport?: { readonly width?: number; readonly height?: number },
): StudioLayoutState {
  const sanitized = sanitizeStudioLayout(layout, viewport)
  const storage = injectedStorage ?? resolveDefaultStorage()
  if (!storage) {
    return sanitized
  }
  try {
    storage.setItem(STUDIO_LAYOUT_STORAGE_KEY, JSON.stringify(sanitized))
  } catch {
    // Non-fatal when localStorage quota or security policy blocks writes
  }
  return sanitized
}
