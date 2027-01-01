import type { InputChannelMode } from '../types/studio.ts'

export type NativeAudioBackend = 'ios' | 'windows'
export type NativeDriverType = 'asio' | 'wasapi' | 'coreaudio'

export interface NativeDriverMeta {
  readonly driverType?: NativeDriverType
  readonly driverName?: string
  readonly bufferSizeFrames?: number | null
  readonly estimatedRoundTripMs?: number | null
  readonly isAsio?: boolean
  readonly outputWarning?: string
}

export interface NativeAudioInputDevice {
  readonly deviceId: string
  readonly label: string
  readonly portType: string
  readonly channels: number
  readonly isUsb: boolean
  readonly driverType?: NativeDriverType
  readonly isAsio?: boolean
  readonly available?: boolean
  readonly unavailableReason?: string
}

export interface NativeAudioOutputDevice {
  readonly deviceId: string
  readonly label: string
  readonly driverType?: NativeDriverType
  readonly isAsio: boolean
  readonly isDefault: boolean
  readonly available: boolean
  readonly sampleRate: number | null
  readonly channels: number
  readonly unavailableReason?: string
}

export interface ConfigureNativePlaybackOutputOptions {
  readonly outputDeviceId?: string
  readonly playbackSampleRate?: number
  readonly preferredBufferSize?: number
  readonly enabled?: boolean
}

export interface NativePlaybackOutputInfo {
  readonly active: boolean
  readonly outputDeviceId: string
  readonly outputLabel: string
  readonly driverType?: NativeDriverType
  readonly isAsio: boolean
  readonly sampleRate: number | null
  readonly channels: number
  readonly playbackSampleRate: number | null
  readonly resamplingActive: boolean
  readonly fellBackToDefault: boolean
  readonly outputWarning?: string
}

export type NativeMonitorScope = 'track' | 'test'

export interface StartNativeMonitorOptions {
  readonly inputDeviceId?: string
  readonly channelMode?: InputChannelMode
  readonly outputEnabled: boolean
  readonly fxMonitorTap?: boolean
  readonly monitorOutputGain?: number
  readonly scope?: NativeMonitorScope
  readonly inputGainDb?: number
  readonly preferredBufferSize?: number
}

export interface NativeMonitorInfo extends NativeDriverMeta {
  readonly label: string
  readonly deviceId: string
  readonly channelCount: number
  readonly sampleRate: number | null
  readonly fellBackToDefault: boolean
  readonly outputEnabled: boolean
  readonly fxMonitorTap?: boolean
}

export interface NativeInputLevels extends NativeDriverMeta {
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
  readonly preferredBufferSize?: number
}

export interface NativeRecordingStartInfo extends NativeDriverMeta {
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
    readonly preferredBufferSize?: number
  }): Promise<Record<string, unknown>>
  stopMonitor(options?: { readonly scope?: NativeMonitorScope }): Promise<Record<string, unknown>>
  getInputLevels(): Promise<Record<string, unknown>>
  startRecording(options: {
    readonly inputDeviceId: string
    readonly channelMode: InputChannelMode
    readonly inputGainDb?: number
    readonly preferredBufferSize?: number
  }): Promise<Record<string, unknown>>
  stopRecording(): Promise<Record<string, unknown>>
  abortRecording(): Promise<Record<string, unknown>>
  diagnose?(): Promise<Record<string, unknown>>
}

type TauriInvokeFn = (
  cmd: string,
  args?: Record<string, unknown> | ArrayBuffer | Uint8Array,
) => Promise<unknown>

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

function getTauriInvoke(): TauriInvokeFn | null {
  try {
    const tauri = (globalThis as { readonly __TAURI__?: { readonly core?: { readonly invoke?: unknown } } }).__TAURI__
    return typeof tauri?.core?.invoke === 'function' ? (tauri.core.invoke as TauriInvokeFn) : null
  } catch {
    return null
  }
}

async function callNative(
  iosMethod: keyof NativeAudioInputPluginBridge,
  tauriCmd: string,
  payload?: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const iosPlugin = getNativeAudioInputPlugin()
  if (iosPlugin) {
    const fn = iosPlugin[iosMethod] as (arg?: Record<string, unknown>) => Promise<Record<string, unknown>>
    return payload !== undefined ? fn.call(iosPlugin, payload) : fn.call(iosPlugin)
  }
  const invoke = getTauriInvoke()
  if (invoke) {
    const res = payload !== undefined ? await invoke(tauriCmd, payload) : await invoke(tauriCmd)
    return (res && typeof res === 'object' ? res : {}) as Record<string, unknown>
  }
  throw new Error('NativeAudioInput backend unavailable')
}

function parseDriverType(value: unknown): NativeDriverType | undefined {
  return value === 'asio' || value === 'wasapi' || value === 'coreaudio' ? value : undefined
}

function parseDriverMeta(res: Record<string, unknown> | undefined): NativeDriverMeta {
  const driverType = parseDriverType(res?.driverType)
  const rawName = typeof res?.driverName === 'string' ? res.driverName.trim() : ''
  const rawBuf = res?.bufferSizeFrames
  const bufferSizeFrames =
    typeof rawBuf === 'number' && Number.isFinite(rawBuf) && rawBuf > 0
      ? Math.round(rawBuf)
      : undefined
  const rawRt = res?.estimatedRoundTripMs
  const estimatedRoundTripMs =
    typeof rawRt === 'number' && Number.isFinite(rawRt) && rawRt > 0
      ? Math.round(rawRt * 10) / 10
      : undefined
  const isAsio = typeof res?.isAsio === 'boolean' ? res.isAsio : undefined
  const outputWarning =
    typeof res?.outputWarning === 'string' && res.outputWarning.trim().length > 0
      ? res.outputWarning.trim()
      : undefined
  return {
    ...(driverType !== undefined ? { driverType } : {}),
    ...(rawName ? { driverName: rawName } : {}),
    ...(bufferSizeFrames !== undefined ? { bufferSizeFrames } : {}),
    ...(estimatedRoundTripMs !== undefined ? { estimatedRoundTripMs } : {}),
    ...(isAsio !== undefined ? { isAsio } : {}),
    ...(outputWarning !== undefined ? { outputWarning } : {}),
  }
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

export function getNativeAudioBackend(): NativeAudioBackend | null {
  if (getNativeAudioInputPlugin() !== null) {
    return 'ios'
  }
  if (getTauriInvoke() !== null) {
    return 'windows'
  }
  return null
}

export function isNativeAudioAvailable(): boolean {
  return getNativeAudioBackend() !== null
}

export function isIosNativeAudioAvailable(): boolean {
  return getNativeAudioInputPlugin() !== null
}

export async function listNativeAudioInputs(): Promise<readonly NativeAudioInputDevice[]> {
  const response = await callNative('listInputs', 'native_audio_list_inputs')
  const rawList = Array.isArray(response?.inputs) ? (response.inputs as readonly Record<string, unknown>[]) : []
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
    const driverType = parseDriverType(item.driverType)
    const isAsio = typeof item.isAsio === 'boolean' ? item.isAsio : undefined
    const available = typeof item.available === 'boolean' ? item.available : undefined
    const unavailableReason =
      typeof item.unavailableReason === 'string' && item.unavailableReason.trim().length > 0
        ? item.unavailableReason.trim()
        : undefined
    list.push({
      deviceId: rawId,
      label: rawLabel || `入力デバイス ${unnamedIdx++}`,
      portType,
      channels,
      isUsb,
      ...(driverType !== undefined ? { driverType } : {}),
      ...(isAsio !== undefined ? { isAsio } : {}),
      ...(available !== undefined ? { available } : {}),
      ...(unavailableReason !== undefined ? { unavailableReason } : {}),
    })
  }
  return list
}

export async function startNativeMonitor(
  options: StartNativeMonitorOptions,
): Promise<NativeMonitorInfo> {
  const payload = {
    inputDeviceId: options.inputDeviceId?.trim() ?? '',
    channelMode: options.channelMode ?? 'auto-mono',
    outputEnabled: options.outputEnabled,
    ...(options.fxMonitorTap !== undefined ? { fxMonitorTap: options.fxMonitorTap } : {}),
    ...(options.monitorOutputGain !== undefined && Number.isFinite(options.monitorOutputGain)
      ? { monitorOutputGain: options.monitorOutputGain }
      : {}),
    ...(options.scope !== undefined ? { scope: options.scope } : {}),
    ...(options.inputGainDb !== undefined ? { inputGainDb: options.inputGainDb } : {}),
    ...(options.preferredBufferSize !== undefined
      ? { preferredBufferSize: options.preferredBufferSize }
      : {}),
  }
  const res = await callNative('startMonitor', 'native_audio_start_monitor', payload)
  return {
    label: typeof res?.label === 'string' ? res.label : '',
    deviceId: typeof res?.deviceId === 'string' ? res.deviceId : '',
    channelCount: Math.max(1, Math.min(8, parsePositiveInt(res?.channelCount, 1))),
    sampleRate: parseOptionalSampleRate(res?.sampleRate),
    fellBackToDefault: res?.fellBackToDefault === true,
    outputEnabled: typeof res?.outputEnabled === 'boolean' ? res.outputEnabled : options.outputEnabled,
    ...(typeof res?.fxMonitorTap === 'boolean' ? { fxMonitorTap: res.fxMonitorTap } : {}),
    ...parseDriverMeta(res),
  }
}

export async function stopNativeMonitor(scope?: NativeMonitorScope): Promise<void> {
  await callNative(
    'stopMonitor',
    'native_audio_stop_monitor',
    scope !== undefined ? { scope } : undefined,
  )
}

export async function getNativeInputLevels(): Promise<NativeInputLevels> {
  const res = await callNative('getInputLevels', 'native_audio_get_input_levels')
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
    ...parseDriverMeta(res),
  }
}

export async function startNativeRecording(
  options: StartNativeRecordingOptions,
): Promise<NativeRecordingStartInfo> {
  const res = await callNative('startRecording', 'native_audio_start_recording', {
    inputDeviceId: options.inputDeviceId?.trim() ?? '',
    channelMode: options.channelMode ?? 'auto-mono',
    ...(options.inputGainDb !== undefined ? { inputGainDb: options.inputGainDb } : {}),
    ...(options.preferredBufferSize !== undefined
      ? { preferredBufferSize: options.preferredBufferSize }
      : {}),
  })
  return {
    label: typeof res?.label === 'string' ? res.label : '',
    deviceId: typeof res?.deviceId === 'string' ? res.deviceId : '',
    channelCount: Math.max(1, Math.min(8, parsePositiveInt(res?.channelCount, 1))),
    sampleRate: parseOptionalSampleRate(res?.sampleRate),
    fellBackToDefault: res?.fellBackToDefault === true,
    ...parseDriverMeta(res),
  }
}

export async function stopNativeRecording(): Promise<NativeRecordingStopResult> {
  const res = await callNative('stopRecording', 'native_audio_stop_recording')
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
  await callNative('abortRecording', 'native_audio_abort_recording')
}

export async function diagnoseNativeAudio(): Promise<Record<string, unknown>> {
  const iosPlugin = getNativeAudioInputPlugin()
  if (iosPlugin) {
    if (typeof iosPlugin.diagnose === 'function') {
      return iosPlugin.diagnose()
    }
    const [inputs, levels] = await Promise.all([
      listNativeAudioInputs().catch(() => []),
      getNativeInputLevels().catch(() => null),
    ])
    return {
      backend: 'ios',
      generatedAtMs: Date.now(),
      inputs,
      activeLevels: levels,
    }
  }
  const invoke = getTauriInvoke()
  if (invoke) {
    const res = await invoke('native_audio_diagnose')
    return (res && typeof res === 'object' ? res : {}) as Record<string, unknown>
  }
  throw new Error('NativeAudioInput backend unavailable')
}

export async function listNativeAudioOutputs(): Promise<readonly NativeAudioOutputDevice[]> {
  const invoke = getTauriInvoke()
  if (!invoke) {
    throw new Error('NativeAudioInput output backend unavailable')
  }
  const response = (await invoke('native_audio_list_outputs')) as Record<string, unknown> | null
  const rawList = Array.isArray(response?.outputs)
    ? (response.outputs as readonly Record<string, unknown>[])
    : []
  const list: NativeAudioOutputDevice[] = []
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
    const driverType = parseDriverType(item.driverType)
    const available = item.available !== false
    const channels = available ? parsePositiveInt(item.channels, 2) : 0
    const unavailableReason =
      typeof item.unavailableReason === 'string' && item.unavailableReason.trim().length > 0
        ? item.unavailableReason.trim()
        : undefined
    list.push({
      deviceId: rawId,
      label: rawLabel || `出力デバイス ${unnamedIdx++}`,
      ...(driverType !== undefined ? { driverType } : {}),
      isAsio: item.isAsio === true || driverType === 'asio',
      isDefault: item.isDefault === true,
      available,
      sampleRate: parseOptionalSampleRate(item.sampleRate),
      channels,
      ...(unavailableReason !== undefined ? { unavailableReason } : {}),
    })
  }
  return list
}

export async function configureNativePlaybackOutput(
  options: ConfigureNativePlaybackOutputOptions,
): Promise<NativePlaybackOutputInfo> {
  const invoke = getTauriInvoke()
  if (!invoke) {
    throw new Error('NativeAudioInput output backend unavailable')
  }
  const payload: Record<string, unknown> = {}
  if (options.outputDeviceId !== undefined) {
    payload.outputDeviceId = options.outputDeviceId.trim()
  }
  if (options.playbackSampleRate !== undefined && Number.isFinite(options.playbackSampleRate)) {
    payload.playbackSampleRate = Math.round(options.playbackSampleRate)
  }
  if (options.preferredBufferSize !== undefined && Number.isFinite(options.preferredBufferSize)) {
    payload.preferredBufferSize = Math.round(options.preferredBufferSize)
  }
  if (options.enabled !== undefined) {
    payload.enabled = options.enabled
  }
  const res = (await invoke('native_audio_configure_playback_output', payload)) as
    | Record<string, unknown>
    | null
  const driverType = parseDriverType(res?.driverType)
  const outputWarning =
    typeof res?.outputWarning === 'string' && res.outputWarning.trim().length > 0
      ? res.outputWarning.trim()
      : undefined
  return {
    active: res?.active === true,
    outputDeviceId: typeof res?.outputDeviceId === 'string' ? res.outputDeviceId : '',
    outputLabel: typeof res?.outputLabel === 'string' ? res.outputLabel : '',
    ...(driverType !== undefined ? { driverType } : {}),
    isAsio: res?.isAsio === true || driverType === 'asio',
    sampleRate: parseOptionalSampleRate(res?.sampleRate),
    channels: parsePositiveInt(res?.channels, 2),
    playbackSampleRate: parseOptionalSampleRate(res?.playbackSampleRate),
    resamplingActive: res?.resamplingActive === true,
    fellBackToDefault: res?.fellBackToDefault === true,
    ...(outputWarning !== undefined ? { outputWarning } : {}),
  }
}

let playbackPushUsesBase64 = false
let pullMonitorUsesBase64 = false

function encodeBytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000
  let binary = ''
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length))
    binary += String.fromCharCode(...slice)
  }
  return btoa(binary)
}

export function resetPlaybackPushTransportForTest(): void {
  playbackPushUsesBase64 = false
  pullMonitorUsesBase64 = false
}

export function resetMonitorPullTransportForTest(): void {
  pullMonitorUsesBase64 = false
}

export async function pushNativePlaybackPcm(bytes: Uint8Array | ArrayBuffer): Promise<void> {
  const invoke = getTauriInvoke()
  if (!invoke) {
    throw new Error('NativeAudioInput output backend unavailable')
  }
  const u8 = bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : bytes
  if (playbackPushUsesBase64) {
    await invoke('native_audio_push_playback_pcm', { pcmBase64: encodeBytesToBase64(u8) })
    return
  }
  const payload =
    bytes instanceof ArrayBuffer
      ? bytes
      : bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
        ? bytes
        : bytes.slice()
  try {
    await invoke('native_audio_push_playback_pcm', payload)
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.includes('Expected raw binary')) {
      playbackPushUsesBase64 = true
      pullMonitorUsesBase64 = true
      await invoke('native_audio_push_playback_pcm', { pcmBase64: encodeBytesToBase64(u8) })
      return
    }
    throw err
  }
}

export async function pullNativeMonitorPcm(maxFrames = 2048): Promise<Float32Array<ArrayBuffer>> {
  const invoke = getTauriInvoke()
  if (!invoke) {
    throw new Error('NativeAudioInput monitor PCM backend unavailable')
  }
  const safeMaxFrames =
    typeof maxFrames === 'number' && Number.isFinite(maxFrames) && maxFrames >= 0
      ? Math.floor(maxFrames)
      : 2048
  const useBase64 = pullMonitorUsesBase64 || playbackPushUsesBase64
  const raw = await invoke(
    'native_audio_pull_monitor_pcm',
    useBase64 ? { maxFrames: safeMaxFrames, encoding: 'base64' } : { maxFrames: safeMaxFrames },
  )
  if (raw && typeof raw === 'object' && typeof (raw as { readonly pcmBase64?: unknown }).pcmBase64 === 'string') {
    const bytes = decodeBase64ToBytes((raw as { readonly pcmBase64: string }).pcmBase64)
    const usableBytes = bytes.byteLength - (bytes.byteLength % 4)
    return usableBytes > 0
      ? new Float32Array(bytes.buffer, bytes.byteOffset, usableBytes / 4)
      : new Float32Array(0)
  }
  if (raw instanceof ArrayBuffer) {
    const sampleCount = Math.floor(raw.byteLength / 4)
    return sampleCount > 0 ? new Float32Array(raw, 0, sampleCount) : new Float32Array(0)
  }
  if (raw instanceof Float32Array && raw.buffer instanceof ArrayBuffer) {
    return raw as Float32Array<ArrayBuffer>
  }
  if (raw instanceof Uint8Array) {
    const usableBytes = raw.byteLength - (raw.byteLength % 4)
    if (usableBytes <= 0) {
      return new Float32Array(0)
    }
    if (raw.byteOffset % 4 === 0 && raw.buffer instanceof ArrayBuffer) {
      return new Float32Array(raw.buffer, raw.byteOffset, usableBytes / 4)
    }
    const aligned = raw.slice(0, usableBytes)
    return new Float32Array(aligned.buffer, 0, usableBytes / 4)
  }
  if (Array.isArray(raw)) {
    // Tauri 2 postMessage fallback serializes InvokeResponseBody::Raw as a JSON number array;
    // switch subsequent pulls to compact base64 JSON to avoid 15KB JSON.parse eval overhead.
    pullMonitorUsesBase64 = true
    const usableBytes = raw.length - (raw.length % 4)
    if (usableBytes <= 0) {
      return new Float32Array(0)
    }
    const bytes = new Uint8Array(new ArrayBuffer(usableBytes))
    for (let i = 0; i < usableBytes; i++) {
      bytes[i] = Number(raw[i]) & 0xff
    }
    return new Float32Array(bytes.buffer, 0, usableBytes / 4)
  }
  return new Float32Array(0)
}
