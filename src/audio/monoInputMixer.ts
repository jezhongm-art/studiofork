import type { InputChannelMode } from '../types/studio.ts'

export interface LowLatencyAudioTrackConstraints extends MediaTrackConstraints {
  latency?: ConstrainDouble
  voiceIsolation?: ConstrainBoolean
}

export interface AudioInputProcessingFlags {
  readonly echoCancellation?: boolean
  readonly noiseSuppression?: boolean
  readonly autoGainControl?: boolean
  readonly voiceIsolation?: boolean
}

export interface AcquiredAudioInputStream {
  readonly stream: MediaStream
  readonly label: string
  readonly channelCount: number
  readonly sampleRate: number | null
  readonly fellBackToDefault: boolean
  readonly processingFlags?: AudioInputProcessingFlags
}

export interface ChannelModeGains {
  readonly ch1: number
  readonly ch2: number
}

export interface MonoInputMixerHandle {
  readonly splitter: ChannelSplitterNode
  readonly ch1Gain: GainNode
  readonly ch2Gain: GainNode
  readonly channelCount: number
  readonly channelGains: readonly GainNode[]
  readonly preGainBus: GainNode
  readonly safetyShaper: WaveShaperNode | null
  readonly monoBus: GainNode
  setMode(mode: InputChannelMode): void
  setInputGainDb(gainDb: number): void
  disconnect(): void
}

let cachedSoftClipCurve: Float32Array<ArrayBuffer> | null = null

export function inputGainDbToLinear(gainDb: number): number {
  const safe = Number.isFinite(gainDb) ? Math.min(36, Math.max(-24, gainDb)) : 0
  return 10 ** (safe / 20)
}

export function applyZeroLatencySoftClip(sample: number): number {
  const abs = Math.abs(sample)
  if (abs <= 0.85) return sample
  const shaped = 0.85 + 0.14 * Math.tanh((abs - 0.85) / 0.14)
  return sample < 0 ? -shaped : shaped
}

const MIN_MIXER_CHANNELS = 2
const MAX_MIXER_CHANNELS = 8

function clampMixerChannels(channelCount?: number): number {
  if (typeof channelCount !== 'number' || !Number.isFinite(channelCount) || channelCount <= 0) {
    return MIN_MIXER_CHANNELS
  }
  return Math.max(MIN_MIXER_CHANNELS, Math.min(MAX_MIXER_CHANNELS, Math.floor(channelCount)))
}

function getMediaErrorName(error: unknown): string {
  if (error && typeof error === 'object' && 'name' in error) {
    return String((error as { name: unknown }).name)
  }
  return ''
}

function isPermissionError(name: string): boolean {
  return name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError'
}

function isConstraintError(name: string): boolean {
  return name === 'OverconstrainedError' || name === 'TypeError'
}


export function extractAudioProcessingFlags(
  settings: MediaTrackSettings | undefined,
): AudioInputProcessingFlags | undefined {
  const ext = settings as (MediaTrackSettings & { readonly voiceIsolation?: unknown }) | undefined
  if (!ext) {
    return undefined
  }
  const flags: {
    echoCancellation?: boolean
    noiseSuppression?: boolean
    autoGainControl?: boolean
    voiceIsolation?: boolean
  } = {}
  let hasFlags = false
  if (typeof ext.echoCancellation === 'boolean') {
    flags.echoCancellation = ext.echoCancellation
    hasFlags = true
  }
  if (typeof ext.noiseSuppression === 'boolean') {
    flags.noiseSuppression = ext.noiseSuppression
    hasFlags = true
  }
  if (typeof ext.autoGainControl === 'boolean') {
    flags.autoGainControl = ext.autoGainControl
    hasFlags = true
  }
  if (typeof ext.voiceIsolation === 'boolean') {
    flags.voiceIsolation = ext.voiceIsolation
    hasFlags = true
  }
  return hasFlags ? flags : undefined
}

function extractStreamMeta(stream: MediaStream, fellBackToDefault: boolean): AcquiredAudioInputStream {
  const track = stream.getAudioTracks()[0]
  const settings = typeof track?.getSettings === 'function' ? track.getSettings() : undefined
  const rawChannels = settings?.channelCount
  const channelCount =
    typeof rawChannels === 'number' && Number.isFinite(rawChannels) && rawChannels > 0
      ? Math.floor(rawChannels)
      : MIN_MIXER_CHANNELS
  const rawSampleRate = settings?.sampleRate
  const sampleRate =
    typeof rawSampleRate === 'number' && Number.isFinite(rawSampleRate) && rawSampleRate > 0
      ? Math.round(rawSampleRate)
      : null
  const label = track?.label?.trim() ?? ''
  const processingFlags = extractAudioProcessingFlags(settings)
  return {
    stream,
    label,
    channelCount,
    sampleRate,
    fellBackToDefault,
    ...(processingFlags ? { processingFlags } : {}),
  }
}

/**
 * Raw low-latency getUserMedia audio track constraints shared between live monitor and recorder.
 */
export function buildAudioCaptureConstraints(
  inputDeviceId?: string,
): LowLatencyAudioTrackConstraints {
  const constraints: LowLatencyAudioTrackConstraints = {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
    latency: 0,
  }
  const trimmed = inputDeviceId?.trim() ?? ''
  if (trimmed.length > 0) {
    constraints.deviceId = { ideal: trimmed }
  }
  return constraints
}

/**
 * Acquire an audio input MediaStream with staged constraint fallback so multi-channel and
 * Windows WASAPI digital interfaces are never silently ignored when latency: 0 or channelCount
 * is rejected. Permission/security errors are rethrown without fallback.
 */
/**
 * Hint iOS 17+ Safari / PWA AudioSession into play-and-record mode before getUserMedia
 * so external USB audio interfaces stay routed and AudioContext monitoring does not mute.
 */
export function configureIosAudioSession(type: 'play-and-record' | 'playback'): void {
  try {
    const nav = globalThis.navigator as { audioSession?: { type?: string } } | undefined
    if (nav?.audioSession && typeof nav.audioSession === 'object') {
      if (nav.audioSession.type !== type) {
        nav.audioSession.type = type
      }
    }
  } catch {
    // ignore unsupported AudioSession implementations
  }
}

export async function acquireAudioInputStream(
  inputDeviceId?: string,
  preferredSampleRate?: number,
): Promise<AcquiredAudioInputStream> {
  const mediaDevices = globalThis.navigator?.mediaDevices
  if (!mediaDevices || typeof mediaDevices.getUserMedia !== 'function') {
    throw new Error('getUserMedia unavailable')
  }

  configureIosAudioSession('play-and-record')

  const minimalBase: LowLatencyAudioTrackConstraints = {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
  }
  const rawBase: LowLatencyAudioTrackConstraints = {
    ...minimalBase,
    voiceIsolation: false,
  }
  const sampleRateConstraint: LowLatencyAudioTrackConstraints =
    typeof preferredSampleRate === 'number' &&
    Number.isFinite(preferredSampleRate) &&
    preferredSampleRate >= 8000 &&
    preferredSampleRate <= 192000
      ? { sampleRate: { ideal: Math.round(preferredSampleRate) } }
      : {}

  const acquireDefault = async (fellBackToDefault: boolean): Promise<AcquiredAudioInputStream> => {
    const attempts: readonly LowLatencyAudioTrackConstraints[] = [
      {
        ...rawBase,
        channelCount: { ideal: MAX_MIXER_CHANNELS },
        latency: { ideal: 0 },
        ...sampleRateConstraint,
      },
      { ...rawBase, channelCount: { ideal: MAX_MIXER_CHANNELS } },
      { ...minimalBase },
    ]
    let lastError: unknown
    for (let i = 0; i < attempts.length; i++) {
      try {
        const stream = await mediaDevices.getUserMedia({ audio: attempts[i] })
        return extractStreamMeta(stream, fellBackToDefault)
      } catch (error) {
        lastError = error
        const name = getMediaErrorName(error)
        if (isPermissionError(name) || !isConstraintError(name) || i === attempts.length - 1) {
          throw error
        }
      }
    }
    throw lastError
  }

  const trimmed = inputDeviceId?.trim() ?? ''
  if (trimmed.length === 0) {
    return acquireDefault(false)
  }

  const exactDevice: ConstrainDOMString = { exact: trimmed }
  const deviceAttempts: readonly LowLatencyAudioTrackConstraints[] = [
    {
      ...rawBase,
      deviceId: exactDevice,
      channelCount: { ideal: MAX_MIXER_CHANNELS },
      latency: { ideal: 0 },
      ...sampleRateConstraint,
    },
    { ...rawBase, deviceId: exactDevice, channelCount: { ideal: MAX_MIXER_CHANNELS } },
    { ...minimalBase, deviceId: exactDevice },
    { deviceId: exactDevice },
  ]

  let lastError: unknown
  for (let i = 0; i < deviceAttempts.length; i++) {
    try {
      const stream = await mediaDevices.getUserMedia({ audio: deviceAttempts[i] })
      return extractStreamMeta(stream, false)
    } catch (error) {
      lastError = error
      const name = getMediaErrorName(error)
      if (isPermissionError(name)) {
        throw error
      }
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        return acquireDefault(true)
      }
      if (isConstraintError(name)) {
        if (i < deviceAttempts.length - 1) {
          continue
        }
        return acquireDefault(true)
      }
      throw error
    }
  }
  throw lastError
}

/**
 * Compute per-channel unity gains for mono summing without -6dB stereo downmix attenuation.
 */
export function getChannelModeGains(mode: InputChannelMode): ChannelModeGains {
  switch (mode) {
    case 'ch1':
      return { ch1: 1, ch2: 0 }
    case 'ch2':
      return { ch1: 0, ch2: 1 }
    default:
      return { ch1: 1, ch2: 1 }
  }
}

/**
 * Compute per-channel unity gains for 2..8 channel inputs.
 * Out-of-range channel selections yield 0 so UI can warn rather than silently routing wrong input.
 */
export function getMultiChannelModeGains(
  mode: InputChannelMode,
  channelCount = 2,
): readonly number[] {
  const count = clampMixerChannels(channelCount)
  const gains = new Array<number>(count).fill(0)
  switch (mode) {
    case 'ch1':
      gains[0] = 1
      break
    case 'ch2':
      if (count > 1) gains[1] = 1
      break
    case 'ch3':
      if (count > 2) gains[2] = 1
      break
    case 'ch4':
      if (count > 3) gains[3] = 1
      break
    case 'ch3-4':
      if (count > 2) gains[2] = 1
      if (count > 3) gains[3] = 1
      break
    default:
      gains.fill(1)
      break
  }
  return gains
}

/**
 * Compute post-mix peak amplitude for per-channel time-domain buffers under the selected mode.
 */
export function computeMonoMixedPeak(
  channelBuffers: readonly Float32Array[],
  mode: InputChannelMode,
): number {
  const chCount = channelBuffers.length
  if (chCount === 0) return 0
  const gains = getMultiChannelModeGains(mode, chCount)
  let frameCount = channelBuffers[0].length
  for (let ch = 1; ch < chCount; ch++) {
    if (channelBuffers[ch].length < frameCount) frameCount = channelBuffers[ch].length
  }
  if (frameCount === 0) return 0
  let peak = 0
  for (let i = 0; i < frameCount; i++) {
    let sum = 0
    for (let ch = 0; ch < chCount; ch++) {
      const g = gains[ch] ?? 0
      if (g !== 0) sum += channelBuffers[ch][i] * g
    }
    const abs = Math.abs(sum)
    if (abs > peak) peak = abs
  }
  return peak
}

/**
 * Split 2..8ch input, select or sum at unity gain into an explicit 1-channel mono bus.
 * Guarantees single-input or multi-channel digital interfaces feed both L/R ears equally without -6dB loss.
 */
export function createMonoInputMixer(
  ctx: BaseAudioContext,
  source: AudioNode,
  initialMode: InputChannelMode = 'auto-mono',
  streamChannelCount?: number,
  initialInputGainDb = 0,
): MonoInputMixerHandle {
  const streamCh =
    typeof streamChannelCount === 'number' && Number.isFinite(streamChannelCount)
      ? streamChannelCount
      : 0
  const sourceCh =
    typeof source.channelCount === 'number' && Number.isFinite(source.channelCount)
      ? source.channelCount
      : 0
  const detectedChannels = clampMixerChannels(Math.max(streamCh, sourceCh))
  const splitter = ctx.createChannelSplitter(detectedChannels)
  const channelGains: GainNode[] = []
  const preGainBus = ctx.createGain()
  preGainBus.channelCount = 1
  preGainBus.channelCountMode = 'explicit'
  const monoBus = ctx.createGain()
  monoBus.channelCount = 1
  monoBus.channelCountMode = 'explicit'

  const init = getMultiChannelModeGains(initialMode, detectedChannels)
  const now = ctx.currentTime
  preGainBus.gain.setValueAtTime(inputGainDbToLinear(initialInputGainDb), now)
  monoBus.gain.setValueAtTime(1, now)

  let safetyShaper: WaveShaperNode | null = null
  if (typeof ctx.createWaveShaper === 'function') {
    safetyShaper = ctx.createWaveShaper()
    cachedSoftClipCurve ??= createZeroLatencySoftClipCurve()
    safetyShaper.curve = cachedSoftClipCurve
    safetyShaper.oversample = 'none'
    preGainBus.connect(safetyShaper)
    safetyShaper.connect(monoBus)
  } else {
    preGainBus.connect(monoBus)
  }

  source.connect(splitter)
  for (let i = 0; i < detectedChannels; i++) {
    const gainNode = ctx.createGain()
    gainNode.gain.setValueAtTime(init[i], now)
    splitter.connect(gainNode, i)
    gainNode.connect(preGainBus)
    channelGains.push(gainNode)
  }

  return {
    splitter,
    ch1Gain: channelGains[0],
    ch2Gain: channelGains[1],
    channelCount: detectedChannels,
    channelGains,
    preGainBus,
    safetyShaper,
    monoBus,
    setMode(mode: InputChannelMode): void {
      const next = getMultiChannelModeGains(mode, detectedChannels)
      const t = ctx.currentTime
      for (let i = 0; i < channelGains.length; i++) {
        channelGains[i].gain.setTargetAtTime(next[i], t, 0.005)
      }
    },
    setInputGainDb(gainDb: number): void {
      preGainBus.gain.setTargetAtTime(inputGainDbToLinear(gainDb), ctx.currentTime, 0.01)
    },
    disconnect(): void {
      try {
        source.disconnect(splitter)
      } catch {
        // ignore
      }
      const nodes: AudioNode[] = [splitter, ...channelGains, preGainBus, monoBus]
      if (safetyShaper) nodes.push(safetyShaper)
      for (const node of nodes) {
        try {
          node.disconnect()
        } catch {
          // ignore
        }
      }
    },
  }
}

/**
 * Zero-sample-latency soft-clip limiter curve: transparent 1:1 linear below 0.85,
 * C1-smooth tanh saturation approaching +/-0.99 above 0.85.
 */
export function createZeroLatencySoftClipCurve(samples = 4096): Float32Array<ArrayBuffer> {
  const safeSamples = Math.max(256, Math.floor(samples))
  const curve = new Float32Array(new ArrayBuffer(safeSamples * 4))
  for (let i = 0; i < safeSamples; i++) {
    const x = (i * 2) / (safeSamples - 1) - 1
    curve[i] = applyZeroLatencySoftClip(x)
  }
  return curve
}
