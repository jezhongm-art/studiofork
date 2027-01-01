import { pullNativeMonitorPcm } from './nativeAudioInput.ts'

export const NATIVE_INPUT_BRIDGE_PROCESSOR_NAME = 'native-input-bridge-processor'
export const NATIVE_INPUT_BRIDGE_WORKLET_URL = '/worklets/native-input-bridge-processor.js'
export const NATIVE_INPUT_BRIDGE_PULL_INTERVAL_FRAMES = 256
export const NATIVE_INPUT_BRIDGE_RING_CAPACITY = 8192
export const NATIVE_INPUT_BRIDGE_MAX_LAG_FRAMES = 2048
export const NATIVE_INPUT_BRIDGE_DEFAULT_MAX_FRAMES = 2048

const loadedInputBridgeContexts = new WeakSet<AudioContext>()

export interface NativeInputBridgeOptions {
  readonly inputSampleRate?: number
  readonly maxFramesPerPull?: number
  readonly pullPcm?: (maxFrames: number) => Promise<Float32Array>
}

export interface NativeInputBridgeHandle {
  readonly node: AudioWorkletNode
  setInputSampleRate(sampleRate: number): void
  reset(): void
  dispose(): void
}

export function buildNativeInputBridgeWorkletSource(): string {
  return `
class NativeInputBridgeProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this._capacity = ${NATIVE_INPUT_BRIDGE_RING_CAPACITY};
    this._mask = ${NATIVE_INPUT_BRIDGE_RING_CAPACITY - 1};
    this._maxLag = ${NATIVE_INPUT_BRIDGE_MAX_LAG_FRAMES};
    this._ring = new Float32Array(this._capacity);
    this._readIdx = 0;
    this._writeIdx = 0;
    const initInSr = options && options.processorOptions && Number(options.processorOptions.inputSampleRate);
    this._inputSampleRate = Number.isFinite(initInSr) && initInSr > 0 ? initInSr : sampleRate;
    this._ratio = this._inputSampleRate / sampleRate;
    this._phase = 0;
    this._prev = 0;
    this._curr = 0;
    this._primed = false;
    this._lastSample = 0;
    this._framesSincePull = 0;
    this._pullIntervalFrames = ${NATIVE_INPUT_BRIDGE_PULL_INTERVAL_FRAMES};
    this._stopped = false;

    this.port.onmessage = (event) => {
      const data = event && event.data;
      if (!data) {
        return;
      }
      if (data instanceof ArrayBuffer) {
        const samples = new Float32Array(data);
        const len = samples.length;
        if (len === 0) {
          return;
        }
        const ring = this._ring;
        const mask = this._mask;
        for (let i = 0; i < len; i++) {
          const s = samples[i];
          ring[this._writeIdx & mask] = Number.isFinite(s) ? s : 0;
          this._writeIdx += 1;
          if (this._writeIdx - this._readIdx > this._capacity) {
            this._readIdx = this._writeIdx - this._capacity;
          }
        }
        if (this._writeIdx - this._readIdx > this._maxLag) {
          this._readIdx = this._writeIdx - this._maxLag;
        }
        return;
      }
      if (data.type === 'sampleRate') {
        const nextSr = Number(data.sampleRate);
        if (Number.isFinite(nextSr) && nextSr > 0) {
          this._inputSampleRate = nextSr;
          this._ratio = nextSr / sampleRate;
        }
      } else if (data.type === 'reset') {
        this._readIdx = 0;
        this._writeIdx = 0;
        this._phase = 0;
        this._prev = 0;
        this._curr = 0;
        this._primed = false;
        this._lastSample = 0;
      } else if (data.type === 'stop') {
        this._stopped = true;
      }
    };
  }

  _popSample() {
    if (this._readIdx === this._writeIdx) {
      return null;
    }
    const val = this._ring[this._readIdx & this._mask];
    this._readIdx += 1;
    return val;
  }

  _nextUnderrunSample() {
    this._lastSample *= 0.85;
    if (this._lastSample < 1e-5 && this._lastSample > -1e-5) {
      this._lastSample = 0;
    }
    return this._lastSample;
  }

  process(_inputs, outputs) {
    if (this._stopped) {
      return false;
    }
    const output = outputs[0];
    const out0 = output && output.length > 0 ? output[0] : null;
    const frames = out0 ? out0.length : 128;

    if (out0) {
      const passthrough = Math.abs(this._ratio - 1.0) < 1e-6;
      if (passthrough) {
        this._primed = false;
        this._phase = 0;
        for (let i = 0; i < frames; i++) {
          const s = this._popSample();
          if (s !== null) {
            out0[i] = s;
            this._lastSample = s;
          } else {
            out0[i] = this._nextUnderrunSample();
          }
        }
      } else {
        for (let i = 0; i < frames; i++) {
          if (!this._primed) {
            const first = this._popSample();
            if (first !== null) {
              this._prev = first;
              const second = this._popSample();
              this._curr = second !== null ? second : first;
              this._phase = 0;
              this._primed = true;
            } else {
              out0[i] = this._nextUnderrunSample();
              continue;
            }
          }

          while (this._phase >= 1.0) {
            this._phase -= 1.0;
            this._prev = this._curr;
            const next = this._popSample();
            if (next !== null) {
              this._curr = next;
            } else {
              this._prev *= 0.85;
              this._curr *= 0.85;
              this._phase = 0;
              if (
                this._curr < 1e-5 &&
                this._curr > -1e-5 &&
                this._prev < 1e-5 &&
                this._prev > -1e-5
              ) {
                this._curr = 0;
                this._prev = 0;
                this._primed = false;
              }
              break;
            }
          }

          if (!this._primed) {
            out0[i] = this._nextUnderrunSample();
          } else {
            const val = this._prev + (this._curr - this._prev) * this._phase;
            out0[i] = val;
            this._lastSample = val;
            this._phase += this._ratio;
          }
        }
      }

      for (let ch = 1; ch < output.length; ch++) {
        output[ch].set(out0);
      }
    }

    this._framesSincePull += frames;
    if (this._framesSincePull >= this._pullIntervalFrames) {
      this._framesSincePull -= this._pullIntervalFrames;
      this.port.postMessage({ type: 'pull' });
    }
    return true;
  }
}

registerProcessor('${NATIVE_INPUT_BRIDGE_PROCESSOR_NAME}', NativeInputBridgeProcessor);
`
}

async function ensureInputWorkletLoaded(ctx: AudioContext): Promise<void> {
  if (loadedInputBridgeContexts.has(ctx)) {
    return
  }
  if (!ctx.audioWorklet || typeof globalThis.AudioWorkletNode !== 'function') {
    throw new Error('AudioWorklet unavailable for native input bridge')
  }
  try {
    await ctx.audioWorklet.addModule(NATIVE_INPUT_BRIDGE_WORKLET_URL)
    loadedInputBridgeContexts.add(ctx)
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    throw new Error(`AudioWorklet load failed (${NATIVE_INPUT_BRIDGE_WORKLET_URL}): ${detail}`)
  }
}

export async function createNativeInputBridge(
  ctx: AudioContext,
  options?: NativeInputBridgeOptions,
): Promise<NativeInputBridgeHandle> {
  await ensureInputWorkletLoaded(ctx)

  const inputSampleRate =
    typeof options?.inputSampleRate === 'number' &&
    Number.isFinite(options.inputSampleRate) &&
    options.inputSampleRate > 0
      ? Math.round(options.inputSampleRate)
      : Math.round(ctx.sampleRate || 48000)

  const maxFramesPerPull =
    typeof options?.maxFramesPerPull === 'number' &&
    Number.isFinite(options.maxFramesPerPull) &&
    options.maxFramesPerPull > 0
      ? Math.floor(options.maxFramesPerPull)
      : NATIVE_INPUT_BRIDGE_DEFAULT_MAX_FRAMES

  const pullPcm = options?.pullPcm ?? pullNativeMonitorPcm

  const workletNode = new AudioWorkletNode(ctx, NATIVE_INPUT_BRIDGE_PROCESSOR_NAME, {
    numberOfInputs: 0,
    numberOfOutputs: 1,
    outputChannelCount: [1],
    processorOptions: {
      inputSampleRate,
    },
  })

  let disposed = false
  let pullInFlight = false
  let loggedPullError = false

  workletNode.port.onmessage = (event: MessageEvent<unknown>) => {
    if (disposed || pullInFlight) {
      return
    }
    const msg = event.data as { readonly type?: unknown } | null
    if (!msg || msg.type !== 'pull') {
      return
    }
    pullInFlight = true
    void pullPcm(maxFramesPerPull)
      .then((pcm) => {
        if (disposed || !pcm || pcm.length === 0) {
          return
        }
        const transferBuf =
          pcm.byteOffset === 0 &&
          pcm.byteLength === pcm.buffer.byteLength &&
          pcm.buffer instanceof ArrayBuffer
            ? pcm.buffer
            : pcm.slice().buffer
        workletNode.port.postMessage(transferBuf, [transferBuf])
      })
      .catch((err) => {
        if (!loggedPullError && !disposed) {
          loggedPullError = true
          console.warn('[audio]', { event: 'native-input-pull-failed', error: String(err) })
        }
      })
      .finally(() => {
        pullInFlight = false
      })
  }

  return {
    node: workletNode,

    setInputSampleRate(sampleRate: number): void {
      if (disposed || !Number.isFinite(sampleRate) || sampleRate <= 0) {
        return
      }
      try {
        workletNode.port.postMessage({
          type: 'sampleRate',
          sampleRate: Math.round(sampleRate),
        })
      } catch {
        // ignore
      }
    },

    reset(): void {
      if (disposed) {
        return
      }
      try {
        workletNode.port.postMessage({ type: 'reset' })
      } catch {
        // ignore
      }
    },

    dispose(): void {
      if (disposed) {
        return
      }
      disposed = true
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
        workletNode.disconnect()
      } catch {
        // ignore
      }
    },
  }
}
