import {
  configureNativePlaybackOutput,
  pushNativePlaybackPcm,
  type NativePlaybackOutputInfo,
} from './nativeAudioInput.ts'

export const NATIVE_OUTPUT_BRIDGE_PROCESSOR_NAME = 'native-output-bridge-processor'
export const NATIVE_OUTPUT_BRIDGE_WORKLET_URL = '/worklets/native-output-bridge-processor.js'
export const NATIVE_OUTPUT_BRIDGE_CHUNK_FRAMES = 256
export const NATIVE_OUTPUT_BRIDGE_SILENCE_EPSILON = 1e-5
export const NATIVE_OUTPUT_BRIDGE_SILENCE_HOLD_MS = 500
const MAX_INFLIGHT_IPC_CHUNKS = 8

const loadedBridgeContexts = new WeakSet<AudioContext>()

export interface NativeOutputBridgeOptions {
  readonly outputDeviceId?: string
  readonly preferredBufferSize?: number
}

export interface NativeOutputBridgeHandle {
  setOutputDeviceId(
    deviceId: string,
    preferredBufferSize?: number,
  ): Promise<NativePlaybackOutputInfo>
  getLastOutputInfo(): NativePlaybackOutputInfo | null
  dispose(): void
}

export function isPcmChunkAudible(
  interleaved: Float32Array,
  epsilon = NATIVE_OUTPUT_BRIDGE_SILENCE_EPSILON,
): boolean {
  for (let i = 0; i < interleaved.length; i++) {
    const v = interleaved[i]
    if (v >= epsilon || v <= -epsilon) {
      return true
    }
  }
  return false
}

export function buildNativeOutputBridgeWorkletSource(): string {
  return `
class NativeOutputBridgeProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._chunkFrames = ${NATIVE_OUTPUT_BRIDGE_CHUNK_FRAMES};
    this._chunkSamples = ${NATIVE_OUTPUT_BRIDGE_CHUNK_FRAMES * 2};
    this._epsilon = ${NATIVE_OUTPUT_BRIDGE_SILENCE_EPSILON};
    this._holdChunks = Math.max(1, Math.ceil((sampleRate * (${NATIVE_OUTPUT_BRIDGE_SILENCE_HOLD_MS} / 1000)) / this._chunkFrames));
    this._buf = new Float32Array(this._chunkSamples);
    this._writeFrames = 0;
    this._chunkHasAudio = false;
    this._silentChunks = this._holdChunks;
    this._gated = true;
    this._stopped = false;
    this.port.onmessage = (event) => {
      if (event && event.data && event.data.type === 'stop') {
        this._stopped = true;
      }
    };
  }

  process(inputs, outputs) {
    if (this._stopped) {
      return false;
    }
    const output = outputs[0];
    if (output) {
      for (let ch = 0; ch < output.length; ch++) {
        output[ch].fill(0);
      }
    }
    const input = inputs[0];
    const inL = input && input.length > 0 ? input[0] : null;
    const inR = input && input.length > 1 ? input[1] : inL;
    const frames = inL ? inL.length : 128;
    const eps = this._epsilon;

    let offset = 0;
    while (offset < frames) {
      const copyCount = Math.min(frames - offset, this._chunkFrames - this._writeFrames);
      const buf = this._buf;
      let writeIdx = this._writeFrames * 2;
      if (inL) {
        for (let i = 0; i < copyCount; i++) {
          const l = inL[offset + i];
          const r = inR ? inR[offset + i] : l;
          if (!this._chunkHasAudio && (l >= eps || l <= -eps || r >= eps || r <= -eps)) {
            this._chunkHasAudio = true;
          }
          buf[writeIdx++] = l;
          buf[writeIdx++] = r;
        }
      } else {
        buf.fill(0, writeIdx, writeIdx + copyCount * 2);
      }
      this._writeFrames += copyCount;
      offset += copyCount;

      if (this._writeFrames >= this._chunkFrames) {
        if (this._chunkHasAudio) {
          this._silentChunks = 0;
          this._gated = false;
          const transfer = buf.buffer;
          this._buf = new Float32Array(this._chunkSamples);
          this.port.postMessage(transfer, [transfer]);
        } else if (!this._gated) {
          this._silentChunks += 1;
          const transfer = buf.buffer;
          this._buf = new Float32Array(this._chunkSamples);
          this.port.postMessage(transfer, [transfer]);
          if (this._silentChunks >= this._holdChunks) {
            this._gated = true;
          }
        }
        this._writeFrames = 0;
        this._chunkHasAudio = false;
      }
    }
    return true;
  }
}

registerProcessor('${NATIVE_OUTPUT_BRIDGE_PROCESSOR_NAME}', NativeOutputBridgeProcessor);
`
}

async function ensureWorkletLoaded(ctx: AudioContext): Promise<void> {
  if (loadedBridgeContexts.has(ctx)) {
    return
  }
  if (!ctx.audioWorklet || typeof globalThis.AudioWorkletNode !== 'function') {
    throw new Error('AudioWorklet unavailable for native output bridge')
  }
  await ctx.audioWorklet.addModule(NATIVE_OUTPUT_BRIDGE_WORKLET_URL)
  loadedBridgeContexts.add(ctx)
}

export async function createNativeOutputBridge(
  ctx: AudioContext,
  sourceNode: AudioNode,
  options?: NativeOutputBridgeOptions,
): Promise<NativeOutputBridgeHandle> {
  const playbackSampleRate = Math.round(ctx.sampleRate || 48000)
  let lastInfo = await configureNativePlaybackOutput({
    ...(options?.outputDeviceId !== undefined ? { outputDeviceId: options.outputDeviceId } : {}),
    playbackSampleRate,
    ...(options?.preferredBufferSize !== undefined
      ? { preferredBufferSize: options.preferredBufferSize }
      : {}),
    enabled: true,
  })
  if (!lastInfo.active) {
    throw new Error(lastInfo.outputWarning || 'Native playback output inactive')
  }

  await ensureWorkletLoaded(ctx)

  const workletNode = new AudioWorkletNode(ctx, NATIVE_OUTPUT_BRIDGE_PROCESSOR_NAME, {
    numberOfInputs: 1,
    numberOfOutputs: 1,
    channelCount: 2,
    channelCountMode: 'explicit',
    outputChannelCount: [2],
  })
  // Zero-gain sink keeps Chromium's AudioWorklet processing active without sending sound to WebView2's output
  const sinkGain = ctx.createGain()
  sinkGain.gain.setValueAtTime(0, ctx.currentTime)

  let disposed = false
  let inFlight = 0
  let loggedPushError = false

  workletNode.port.onmessage = (event: MessageEvent<unknown>) => {
    if (disposed) {
      return
    }
    const payload = event.data
    if (!(payload instanceof ArrayBuffer) || payload.byteLength === 0) {
      return
    }
    if (inFlight >= MAX_INFLIGHT_IPC_CHUNKS) {
      return
    }
    inFlight += 1
    void pushNativePlaybackPcm(payload)
      .catch((err) => {
        if (!loggedPushError && !disposed) {
          loggedPushError = true
          console.warn('[audio]', { event: 'native-output-push-failed', error: String(err) })
        }
      })
      .finally(() => {
        inFlight = Math.max(0, inFlight - 1)
      })
  }

  sourceNode.connect(workletNode)
  workletNode.connect(sinkGain)
  sinkGain.connect(ctx.destination)

  const handlePageUnload = () => {
    if (disposed) {
      return
    }
    void configureNativePlaybackOutput({ enabled: false }).catch(() => {})
  }
  if (typeof globalThis.addEventListener === 'function') {
    globalThis.addEventListener('pagehide', handlePageUnload)
    globalThis.addEventListener('beforeunload', handlePageUnload)
  }

  return {
    async setOutputDeviceId(
      deviceId: string,
      preferredBufferSize?: number,
    ): Promise<NativePlaybackOutputInfo> {
      const info = await configureNativePlaybackOutput({
        outputDeviceId: deviceId,
        playbackSampleRate: Math.round(ctx.sampleRate || 48000),
        ...(preferredBufferSize !== undefined ? { preferredBufferSize } : {}),
        enabled: true,
      })
      lastInfo = info
      return info
    },

    getLastOutputInfo(): NativePlaybackOutputInfo | null {
      return lastInfo
    },

    dispose(): void {
      if (disposed) {
        return
      }
      disposed = true
      if (typeof globalThis.removeEventListener === 'function') {
        globalThis.removeEventListener('pagehide', handlePageUnload)
        globalThis.removeEventListener('beforeunload', handlePageUnload)
      }
      try {
        workletNode.port.postMessage({ type: 'stop' })
      } catch {
        // ignore
      }
      try {
        workletNode.port.onmessage = null
      } catch {
        // ignore
      }
      try {
        sourceNode.disconnect(workletNode)
      } catch {
        // ignore
      }
      try {
        workletNode.disconnect()
      } catch {
        // ignore
      }
      try {
        sinkGain.disconnect()
      } catch {
        // ignore
      }
      void configureNativePlaybackOutput({ enabled: false }).catch(() => {})
    },
  }
}
