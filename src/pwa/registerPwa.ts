import { registerSW } from 'virtual:pwa-register'

export interface PwaSnapshot {
  readonly offlineReady: boolean
  readonly needRefresh: boolean
  readonly registerError: string | null
}

let snapshot: PwaSnapshot = {
  offlineReady: false,
  needRefresh: false,
  registerError: null,
}

let initialized = false
let updateSw: ((reloadPage?: boolean) => Promise<void>) | null = null
const listeners = new Set<() => void>()

function emit(next: PwaSnapshot): void {
  snapshot = next
  for (const listener of listeners) {
    listener()
  }
}

export function initPwa(): void {
  if (initialized || typeof window === 'undefined') {
    return
  }
  initialized = true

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
