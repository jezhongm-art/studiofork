import { parseMidiMessage } from '../domain/midi.ts'
import type { WebMidiStatus } from '../types/studio.ts'

interface MinimalMIDIMessageEvent {
  readonly data: Uint8Array | null
}

interface MinimalMIDIInput {
  readonly id: string
  readonly name?: string | null
  readonly state?: string
  onmidimessage: ((event: MinimalMIDIMessageEvent) => void) | null
}

interface MinimalMIDIConnectionEvent {
  readonly port?: {
    readonly id?: string
    readonly type?: string
    readonly state?: string
    readonly name?: string | null
  } | null
}

interface MinimalMIDIAccess {
  readonly inputs: {
    values(): IterableIterator<MinimalMIDIInput>
  }
  onstatechange: ((event: MinimalMIDIConnectionEvent) => void) | null
}

interface NavigatorWithMidi {
  requestMIDIAccess?: (options?: { sysex?: boolean }) => Promise<MinimalMIDIAccess>
}

export interface WebMidiAdapterCallbacks {
  readonly onNoteOn: (inputId: string, channel: number, pitch: number, velocity: number) => void
  readonly onNoteOff: (inputId: string, channel: number, pitch: number) => void
  readonly onInputDisconnected: (inputId: string) => void
  readonly onStatusChange: (status: WebMidiStatus) => void
}

export interface WebMidiAdapter {
  connect(): Promise<void>
  disconnect(): void
  dispose(): void
  getStatus(): WebMidiStatus
}

export function isWebMidiSupported(): boolean {
  if (typeof navigator === 'undefined') {
    return false
  }
  const nav = navigator as unknown as NavigatorWithMidi
  return typeof nav.requestMIDIAccess === 'function'
}

export function createInitialWebMidiStatus(): WebMidiStatus {
  if (!isWebMidiSupported()) {
    return {
      state: 'unsupported',
      inputNames: [],
      message: 'このブラウザは Web MIDI 非対応です（画面鍵盤をご利用ください）',
    }
  }
  return {
    state: 'disconnected',
    inputNames: [],
  }
}

/**
 * Explicit-connect Web MIDI adapter (sysex: false).
 * Guards async resolution with a generation token and detaches all listeners on disconnect/dispose
 * to stay safe under React 19 StrictMode remounts and USB hot-unplug events.
 */
export function createWebMidiAdapter(callbacks: WebMidiAdapterCallbacks): WebMidiAdapter {
  let gen = 0
  let disposed = false
  let access: MinimalMIDIAccess | null = null
  const boundInputs = new Map<string, MinimalMIDIInput>()
  let status: WebMidiStatus = createInitialWebMidiStatus()

  function emitStatus(next: WebMidiStatus): void {
    status = next
    if (!disposed) {
      callbacks.onStatusChange(next)
    }
  }

  function unbindAllInputs(notifyDisconnect: boolean): void {
    for (const [inputId, input] of boundInputs.entries()) {
      try {
        input.onmidimessage = null
      } catch {
        // ignore already closed port
      }
      if (notifyDisconnect && !disposed) {
        callbacks.onInputDisconnected(inputId)
      }
    }
    boundInputs.clear()
  }

  function detachAccess(notifyDisconnect: boolean): void {
    unbindAllInputs(notifyDisconnect)
    if (access) {
      try {
        access.onstatechange = null
      } catch {
        // ignore
      }
      access = null
    }
  }

  function syncInputs(midiAccess: MinimalMIDIAccess, expectedGen: number): void {
    if (disposed || expectedGen !== gen) {
      return
    }
    const currentConnected = new Map<string, MinimalMIDIInput>()
    for (const input of midiAccess.inputs.values()) {
      if (input.state === undefined || input.state === 'connected') {
        currentConnected.set(input.id, input)
      }
    }

    // Detach disconnected inputs first and release any held notes from them
    for (const [inputId, prevInput] of Array.from(boundInputs.entries())) {
      if (!currentConnected.has(inputId)) {
        try {
          prevInput.onmidimessage = null
        } catch {
          // ignore
        }
        boundInputs.delete(inputId)
        console.info('[midi]', { event: 'input-disconnected', inputId })
        callbacks.onInputDisconnected(inputId)
      }
    }

    // Subscribe to newly connected inputs
    for (const [inputId, input] of currentConnected.entries()) {
      if (boundInputs.has(inputId)) {
        continue
      }
      input.onmidimessage = (event: MinimalMIDIMessageEvent) => {
        if (disposed || expectedGen !== gen) {
          return
        }
        const parsed = parseMidiMessage(event.data)
        if (!parsed) {
          return
        }
        if (parsed.type === 'noteon') {
          callbacks.onNoteOn(inputId, parsed.channel, parsed.pitch, parsed.velocity)
        } else {
          callbacks.onNoteOff(inputId, parsed.channel, parsed.pitch)
        }
      }
      boundInputs.set(inputId, input)
      console.info('[midi]', {
        event: 'input-connected',
        inputId,
        name: input.name ?? 'MIDI Input',
      })
    }

    const inputNames = Array.from(currentConnected.values()).map(
      (item, idx) => item.name?.trim() || `MIDI Input ${idx + 1}`,
    )

    emitStatus({
      state: 'connected',
      inputNames,
      message:
        inputNames.length === 0
          ? 'MIDI 接続済み（入力デバイス未検出）'
          : undefined,
    })
  }

  return {
    async connect(): Promise<void> {
      if (disposed) {
        return
      }
      if (!isWebMidiSupported()) {
        emitStatus({
          state: 'unsupported',
          inputNames: [],
          message: 'このブラウザは Web MIDI 非対応です（画面鍵盤をご利用ください）',
        })
        return
      }

      const myGen = ++gen
      detachAccess(true)
      emitStatus({ state: 'connecting', inputNames: [] })

      try {
        const nav = navigator as unknown as NavigatorWithMidi
        const midiAccess = await nav.requestMIDIAccess!({ sysex: false })
        if (disposed || myGen !== gen) {
          try {
            midiAccess.onstatechange = null
          } catch {
            // ignore
          }
          return
        }

        access = midiAccess
        midiAccess.onstatechange = () => {
          if (disposed || myGen !== gen || !access) {
            return
          }
          syncInputs(access, myGen)
        }
        syncInputs(midiAccess, myGen)
      } catch (error) {
        if (disposed || myGen !== gen) {
          return
        }
        const errName =
          error && typeof error === 'object' && 'name' in error
            ? String((error as { name: unknown }).name)
            : 'Error'
        const isDenied = errName === 'SecurityError' || errName === 'NotAllowedError'
        console.warn('[midi]', {
          event: 'connect-failed',
          error: errName,
        })
        emitStatus({
          state: isDenied ? 'denied' : 'error',
          inputNames: [],
          message: isDenied
            ? 'MIDI デバイスへのアクセス権限が拒否されました'
            : 'MIDI 接続に失敗しました',
        })
      }
    },

    disconnect(): void {
      if (disposed) {
        return
      }
      gen += 1
      detachAccess(true)
      emitStatus(createInitialWebMidiStatus())
      console.info('[midi]', { event: 'disconnected' })
    },

    dispose(): void {
      disposed = true
      gen += 1
      detachAccess(false)
    },

    getStatus(): WebMidiStatus {
      return status
    },
  }
}
