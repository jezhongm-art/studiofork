import type { InputChannelMode } from '../types/studio.ts'

export interface NativeAudioInputDevice {
  readonly deviceId: string
  readonly label: string
  readonly portType: string
  readonly channels: number
  readonly isUsb: boolean
}

export type NativeMonitorScope = 'track' | 'test'

export interface StartNativeMonitorOptions {
  readonly inputDeviceId?: string
  readonly channelMode?: InputChannelMode
  readonly outputEnabled: boolean
  readonly scope?: NativeMonitorScope
  readonly inputGainDb?: number
}

export interface NativeMonitorInfo {
  readonly label: string
  readonly deviceId: string
  readonly channelCount: number
  readonly sampleRate: number | null
  readonly fellBackToDefault: boolean
  readonly outputEnabled: boolean
}

export interface NativeInputLevels {
  readonly channelPeaks: readonly number[]
  readonly monoPeak: number
  readonly channelCount: number
  readonly sampleRate: number | null
  readonly label: string
  readonly isRecording: boolean
  readonly limitReached: boolean
}

export interface StartNativeRecordingOptions {
  readonly inputDeviceId?: string
  readonly channelMode?: InputChannelMode
  readonly inputGainDb?: number
}

export interface NativeRecordingStartInfo {
  readonly label: string
  readonly deviceId: string
  readonly channelCount: number
  readonly sampleRate: number | null
  readonly fellBackToDefault: boolean
}

export interface NativeRecordingStopResult {
  readonly wavBytes: Uint8Array<ArrayBuffer>
  readonly sampleRate: number
  readonly sampleCount: number
  readonly limitReached: boolean
}

interface NativeAudioInputPluginBridge {
  listInputs(): Promise<{ readonly inputs?: readonly Record<string, unknown>[] }>
  startMonitor(options: {
    readonly inputDeviceId: string
    readonly channelMode: InputChannelMode
    readonly outputEnabled: boolean
    readonly scope?: NativeMonitorScope
    readonly inputGainDb?: number
  }): Promise<Record<string, unknown>>
  stopMonitor(options?: { readonly scope?: NativeMonitorScope }): Promise<Record<string, unknown>>
  getInputLevels(): Promise<Record<string, unknown>>
  startRecording(options: {
    readonly inputDeviceId: string
    readonly channelMode: InputChannelMode
    readonly inputGainDb?: number
  }): Promise<Record<string, unknown>>
  stopRecording(): Promise<Record<string, unknown>>
  abortRecording(): Promise<Record<string, unknown>>
}

interface CapacitorGlobalLike {
  readonly isNativePlatform?: () => boolean
  readonly getPlatform?: () => string
  readonly Plugins?: {
    readonly NativeAudioInput?: NativeAudioInputPluginBridge
  }
}

function getCapacitorGlobal(): CapacitorGlobalLike | null {
  try {
    const cap = (globalThis as { readonly Capacitor?: unknown }).Capacitor
    if (!cap || typeof cap !== 'object') {
      return null
    }
    return cap as CapacitorGlobalLike
  } catch {
    return null
  }
}

function getNativeAudioInputPlugin(): NativeAudioInputPluginBridge | null {
  const cap = getCapacitorGlobal()
  if (!cap) {
    return null
  }
  try {
    if (
      typeof cap.isNativePlatform !== 'function' ||
      cap.isNativePlatform() !== true ||
      typeof cap.getPlatform !== 'function' ||
      cap.getPlatform() !== 'ios'
    ) {
      return null
    }
    const plugin = cap.Plugins?.NativeAudioInput
    return plugin && typeof plugin === 'object' ? plugin : null
  } catch {
    return null
  }
}

function requireNativePlugin(): NativeAudioInputPluginBridge {
  const plugin = getNativeAudioInputPlugin()
  if (!plugin) {
    throw new Error('iOS NativeAudioInput plugin unavailable')
  }
  return plugin
}

function clampUnit(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0
  }
  return value < 0 ? 0 : value > 1 ? 1 : value
}

function parsePositiveInt(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return fallback
  }
  return Math.floor(value)
}

function parseOptionalSampleRate(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null
  }
  return Math.round(value)
}

function decodeBase64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const cleaned = base64.replace(/\s+/g, '')
  if (cleaned.length === 0) {
    return new Uint8Array(new ArrayBuffer(0))
  }
  if (typeof globalThis.atob !== 'function') {
    throw new Error('Base64 decoder unavailable')
  }
  const binary = globalThis.atob(cleaned)
  const buf = new ArrayBuffer(binary.length)
  const bytes = new Uint8Array(buf)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export function isIosNativeAudioAvailable(): boolean {
  return getNativeAudioInputPlugin() !== null
}

export async function listNativeAudioInputs(): Promise<readonly NativeAudioInputDevice[]> {
  const plugin = requireNativePlugin()
  const response = await plugin.listInputs()
  const rawList = Array.isArray(response?.inputs) ? response.inputs : []
  const list: NativeAudioInputDevice[] = []
  const seen = new Set<string>()
  let unnamedIdx = 1

  for (const item of rawList) {
    if (!item || typeof item !== 'object') {
      continue
    }
    const rawId = typeof item.deviceId === 'string' ? item.deviceId.trim() : ''
    if (!rawId || seen.has(rawId)) {
      continue
    }
    seen.add(rawId)
    const rawLabel = typeof item.label === 'string' ? item.label.trim() : ''
    const portType = typeof item.portType === 'string' ? item.portType : ''
    const channels = parsePositiveInt(item.channels, 1)
    const isUsb = item.isUsb === true
    list.push({
      deviceId: rawId,
      label: rawLabel || `入力デバイス ${unnamedIdx++}`,
      portType,
      channels,
      isUsb,
    })
  }
  return list
}

export async function startNativeMonitor(
  options: StartNativeMonitorOptions,
): Promise<NativeMonitorInfo> {
  const plugin = requireNativePlugin()
  const payload = {
    inputDeviceId: options.inputDeviceId?.trim() ?? '',
    channelMode: options.channelMode ?? 'auto-mono',
    outputEnabled: options.outputEnabled,
    ...(options.scope !== undefined ? { scope: options.scope } : {}),
    ...(options.inputGainDb !== undefined ? { inputGainDb: options.inputGainDb } : {}),
  }
  const res = await plugin.startMonitor(payload)
  return {
    label: typeof res?.label === 'string' ? res.label : '',
    deviceId: typeof res?.deviceId === 'string' ? res.deviceId : '',
    channelCount: Math.max(1, Math.min(8, parsePositiveInt(res?.channelCount, 1))),
    sampleRate: parseOptionalSampleRate(res?.sampleRate),
    fellBackToDefault: res?.fellBackToDefault === true,
    outputEnabled: typeof res?.outputEnabled === 'boolean' ? res.outputEnabled : options.outputEnabled,
  }
}

export async function stopNativeMonitor(scope?: NativeMonitorScope): Promise<void> {
  const plugin = requireNativePlugin()
  await (scope !== undefined ? plugin.stopMonitor({ scope }) : plugin.stopMonitor())
}

export async function getNativeInputLevels(): Promise<NativeInputLevels> {
  const plugin = requireNativePlugin()
  const res = await plugin.getInputLevels()
  const rawPeaks = Array.isArray(res?.channelPeaks) ? res.channelPeaks : []
  const channelPeaks = rawPeaks.slice(0, 8).map(clampUnit)
  return {
    channelPeaks,
    monoPeak: clampUnit(res?.monoPeak),
    channelCount: Math.max(1, Math.min(8, parsePositiveInt(res?.channelCount, channelPeaks.length || 1))),
    sampleRate: parseOptionalSampleRate(res?.sampleRate),
    label: typeof res?.label === 'string' ? res.label : '',
    isRecording: res?.isRecording === true,
    limitReached: res?.limitReached === true,
  }
}

export async function startNativeRecording(
  options: StartNativeRecordingOptions,
): Promise<NativeRecordingStartInfo> {
  const plugin = requireNativePlugin()
  const res = await plugin.startRecording({
    inputDeviceId: options.inputDeviceId?.trim() ?? '',
    channelMode: options.channelMode ?? 'auto-mono',
    ...(options.inputGainDb !== undefined ? { inputGainDb: options.inputGainDb } : {}),
  })
  return {
    label: typeof res?.label === 'string' ? res.label : '',
    deviceId: typeof res?.deviceId === 'string' ? res.deviceId : '',
    channelCount: Math.max(1, Math.min(8, parsePositiveInt(res?.channelCount, 1))),
    sampleRate: parseOptionalSampleRate(res?.sampleRate),
    fellBackToDefault: res?.fellBackToDefault === true,
  }
}

export async function stopNativeRecording(): Promise<NativeRecordingStopResult> {
  const plugin = requireNativePlugin()
  const res = await plugin.stopRecording()
  if (typeof res?.wavBase64 !== 'string') {
    throw new Error('NativeAudioInput stopRecording returned invalid wavBase64')
  }
  const wavBytes = decodeBase64ToBytes(res.wavBase64)
  const sampleRate = parsePositiveInt(res?.sampleRate, 48000)
  const sampleCount =
    typeof res?.sampleCount === 'number' && Number.isFinite(res.sampleCount) && res.sampleCount >= 0
      ? Math.floor(res.sampleCount)
      : Math.max(0, Math.floor((wavBytes.byteLength - 44) / 2))
  return {
    wavBytes,
    sampleRate,
    sampleCount,
    limitReached: res?.limitReached === true,
  }
}

export async function abortNativeRecording(): Promise<void> {
  const plugin = requireNativePlugin()
  await plugin.abortRecording()
}
