import type { InputChannelMode } from '../types/studio.ts'

export interface LowLatencyAudioTrackConstraints extends MediaTrackConstraints {
  latency?: ConstrainDouble
}

export interface ChannelModeGains {
  readonly ch1: number
  readonly ch2: number
}

export interface MonoInputMixerHandle {
  readonly splitter: ChannelSplitterNode
  readonly ch1Gain: GainNode
  readonly ch2Gain: GainNode
  readonly monoBus: GainNode
  setMode(mode: InputChannelMode): void
  disconnect(): void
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
 * Split stereo/mono input into L/R, select or sum at unity gain into an explicit 1-channel mono bus.
 * Guarantees single-input audio interfaces (L-only or R-only) feed both L/R ears equally without -6dB loss.
 */
export function createMonoInputMixer(
  ctx: BaseAudioContext,
  source: AudioNode,
  initialMode: InputChannelMode = 'auto-mono',
): MonoInputMixerHandle {
  const splitter = ctx.createChannelSplitter(2)
  const ch1Gain = ctx.createGain()
  const ch2Gain = ctx.createGain()
  const monoBus = ctx.createGain()
  monoBus.channelCount = 1
  monoBus.channelCountMode = 'explicit'

  const init = getChannelModeGains(initialMode)
  const now = ctx.currentTime
  ch1Gain.gain.setValueAtTime(init.ch1, now)
  ch2Gain.gain.setValueAtTime(init.ch2, now)
  monoBus.gain.setValueAtTime(1, now)

  source.connect(splitter)
  splitter.connect(ch1Gain, 0)
  splitter.connect(ch2Gain, 1)
  ch1Gain.connect(monoBus)
  ch2Gain.connect(monoBus)

  return {
    splitter,
    ch1Gain,
    ch2Gain,
    monoBus,
    setMode(mode: InputChannelMode): void {
      const next = getChannelModeGains(mode)
      const t = ctx.currentTime
      ch1Gain.gain.setTargetAtTime(next.ch1, t, 0.005)
      ch2Gain.gain.setTargetAtTime(next.ch2, t, 0.005)
    },
    disconnect(): void {
      try {
        source.disconnect(splitter)
      } catch {
        // ignore
      }
      for (const node of [splitter, ch1Gain, ch2Gain, monoBus]) {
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
  const knee = 0.85
  const headroom = 0.14
  for (let i = 0; i < safeSamples; i++) {
    const x = (i * 2) / (safeSamples - 1) - 1
    const abs = Math.abs(x)
    if (abs <= knee) {
      curve[i] = x
    } else {
      const excess = abs - knee
      const shaped = knee + headroom * Math.tanh(excess / headroom)
      curve[i] = x < 0 ? -shaped : shaped
    }
  }
  return curve
}
