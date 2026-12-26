import { registerSW } from 'virtual:pwa-register'

interface BeforeInstallPromptEvent extends Event {
  readonly platforms?: readonly string[]
  readonly userChoice: Promise<{
    readonly outcome: 'accepted' | 'dismissed'
    readonly platform?: string
  }>
  prompt(): Promise<void>
}

export interface PwaSnapshot {
  readonly offlineReady: boolean
  readonly needRefresh: boolean
  readonly registerError: string | null
  readonly canInstall: boolean
  readonly isIosInstallHintAvailable: boolean
  readonly isStandalone: boolean
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') {
    return false
  }
  const mqStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches
  const navStandalone =
    typeof navigator !== 'undefined' &&
    (navigator as Navigator & { readonly standalone?: boolean }).standalone === true
  return mqStandalone || navStandalone
}

function detectIosSafari(): boolean {
  if (typeof navigator === 'undefined') {
    return false
  }
  const ua = navigator.userAgent || ''
  const isIosDevice =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints ?? 0) > 1)
  if (!isIosDevice) {
    return false
  }
  // Exclude non-Safari iOS wrappers (Chrome/Firefox/Edge/Opera)
  return /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua)
}

function createInitialSnapshot(): PwaSnapshot {
  const isStandalone = detectStandalone()
  return {
    offlineReady: false,
    needRefresh: false,
    registerError: null,
    canInstall: false,
    isIosInstallHintAvailable: !isStandalone && detectIosSafari(),
    isStandalone,
  }
}

let snapshot: PwaSnapshot = createInitialSnapshot()

let initialized = false
let updateSw: ((reloadPage?: boolean) => Promise<void>) | null = null
let deferredInstallPrompt: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()

function emit(next: PwaSnapshot): void {
  snapshot = next
  for (const listener of listeners) {
    listener()
  }
}

function syncInstallState(): void {
  const isStandalone = detectStandalone()
  const canInstall = !isStandalone && deferredInstallPrompt !== null
  const isIosInstallHintAvailable = !isStandalone && detectIosSafari()
  if (
    snapshot.isStandalone === isStandalone &&
    snapshot.canInstall === canInstall &&
    snapshot.isIosInstallHintAvailable === isIosInstallHintAvailable
  ) {
    return
  }
  emit({
    ...snapshot,
    isStandalone,
    canInstall,
    isIosInstallHintAvailable,
  })
}

export function initPwa(): void {
  if (initialized || typeof window === 'undefined') {
    return
  }
  initialized = true

  syncInstallState()

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredInstallPrompt = event as BeforeInstallPromptEvent
    syncInstallState()
  })

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null
    emit({
      ...snapshot,
      canInstall: false,
      isIosInstallHintAvailable: false,
      isStandalone: true,
    })
  })

  if (typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(display-mode: standalone)')
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', syncInstallState)
    }
  }

  updateSw = registerSW({
    immediate: true,
    onOfflineReady() {
      console.info('[pwa]', { event: 'offline-ready' })
      emit({ ...snapshot, offlineReady: true, registerError: null })
    },
    onNeedRefresh() {
      console.info('[pwa]', { event: 'need-refresh' })
      emit({ ...snapshot, needRefresh: true, registerError: null })
    },
    onRegisterError(error) {
      const message = error instanceof Error ? error.message : String(error)
      console.warn('[pwa]', { event: 'register-error', message })
      emit({ ...snapshot, registerError: message })
    },
  })
}

export function getPwaSnapshot(): PwaSnapshot {
  return snapshot
}

export function subscribePwa(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export async function applyPwaUpdate(): Promise<void> {
  if (!updateSw) {
    return
  }
  await updateSw(true)
}

export async function promptPwaInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const promptEvent = deferredInstallPrompt
  if (!promptEvent) {
    return 'unavailable'
  }
  deferredInstallPrompt = null
  emit({ ...snapshot, canInstall: false })
  try {
    await promptEvent.prompt()
    const choice = await promptEvent.userChoice
    if (choice.outcome === 'accepted') {
      emit({
        ...snapshot,
        canInstall: false,
        isIosInstallHintAvailable: false,
        isStandalone: true,
      })
    }
    return choice.outcome
  } catch {
    return 'dismissed'
  }
}
