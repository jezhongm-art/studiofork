import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildTrackFxChain } from '../src/audio/fxGraphBuilder.ts'
import {
  acquireAudioInputStream,
  computeMonoMixedPeak,
  createMonoInputMixer,
  getMultiChannelModeGains,
} from '../src/audio/monoInputMixer.ts'
import { createWebAudioEngine } from '../src/audio/webAudioEngine.ts'
import { getTrackInaudibleReason } from '../src/domain/audible.ts'
import { CABINET_SPECS } from '../src/domain/fxExtended.ts'
import { sanitizeInputChannelMode } from '../src/storage/audioCalibrationStore.ts'
import type {
  AssetStorePort,
  InputChannelMode,
  Project,
  Track,
  TrackFxSummary,
} from '../src/types/studio.ts'

interface MockAudioParam {
  value: number
  setValueAtTime: (v: number, t: number) => void
  setTargetAtTime: (v: number, t: number, tc: number) => void
}

interface MockNode {
  readonly kind: string
  channelCount: number
  channelCountMode: ChannelCountMode
  readonly gain?: MockAudioParam
  readonly connections: Array<{ target: MockNode; outputIndex: number }>
  disconnected: boolean
  connect: (dest: MockNode, outputIndex?: number) => MockNode
  disconnect: (dest?: MockNode) => void
}

function createMockNode(kind: string, withGain = false): MockNode {
  const node: MockNode = {
    kind,
    channelCount: 2,
    channelCountMode: 'max',
    connections: [],
    disconnected: false,
    connect(dest: MockNode, outputIndex = 0) {
      this.connections.push({ target: dest, outputIndex })
      return dest
    },
    disconnect(dest?: MockNode) {
      if (dest) {
        for (let i = this.connections.length - 1; i >= 0; i--) {
          if (this.connections[i].target === dest) {
            this.connections.splice(i, 1)
          }
        }
      } else {
        this.connections.length = 0
      }
      this.disconnected = true
    },
  }
  if (withGain) {
    const param: MockAudioParam = {
      value: 1,
      setValueAtTime(v: number) {
        this.value = v
      },
      setTargetAtTime(v: number) {
        this.value = v
      },
    }
    ;(node as { gain: MockAudioParam }).gain = param
  }
  return node
}

function createMockStream(opts: {
  readonly label?: string
  readonly channelCount?: number
  readonly sampleRate?: number
}): MediaStream {
  const track = {
    label: opts.label ?? 'Digital Audio IF',
    getSettings: () => ({
      channelCount: opts.channelCount,
      sampleRate: opts.sampleRate,
    }),
    stop: () => {},
  }
  return {
    getAudioTracks: () => [track],
    getTracks: () => [track],
  } as unknown as MediaStream
}

function withMockGetUserMedia(
  impl: (constraints: MediaStreamConstraints) => Promise<MediaStream>,
  fn: () => Promise<void>,
): Promise<void> {
  const originalNavigator = globalThis.navigator
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      mediaDevices: {
        getUserMedia: impl,
      },
    },
  })
  return fn().finally(() => {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: originalNavigator,
    })
  })
}

function makeNamedError(name: string, message = name): Error {
  const err = new Error(message)
  err.name = name
  return err
}

describe('Audio Input Channels: sanitizeInputChannelMode', () => {
  it('accepts all 6 valid modes and falls back to auto-mono for invalid values', () => {
    const validModes: readonly InputChannelMode[] = [
      'auto-mono',
      'ch1',
      'ch2',
      'ch3',
      'ch4',
      'ch3-4',
    ]
    for (const mode of validModes) {
      assert.equal(sanitizeInputChannelMode(mode), mode)
    }
    for (const invalid of ['ch5', 'stereo', '', null, undefined, 123, {}]) {
      assert.equal(sanitizeInputChannelMode(invalid), 'auto-mono')
    }
  })
})

describe('Audio Input Channels: getMultiChannelModeGains & createMonoInputMixer', () => {
  it('computes unity gains across 2ch, 4ch, and 8ch devices without dropping Ch 3-4', () => {
    assert.deepEqual(getMultiChannelModeGains('auto-mono', 2), [1, 1])
    assert.deepEqual(getMultiChannelModeGains('auto-mono', 4), [1, 1, 1, 1])
    assert.deepEqual(getMultiChannelModeGains('auto-mono', 8), [1, 1, 1, 1, 1, 1, 1, 1])

    assert.deepEqual(getMultiChannelModeGains('ch3', 4), [0, 0, 1, 0])
    assert.deepEqual(getMultiChannelModeGains('ch4', 4), [0, 0, 0, 1])
    assert.deepEqual(getMultiChannelModeGains('ch3-4', 4), [0, 0, 1, 1])
    assert.deepEqual(getMultiChannelModeGains('ch3-4', 8), [0, 0, 1, 1, 0, 0, 0, 0])

    // Out-of-range channel on 2ch device yields 0 so UI can warn
    assert.deepEqual(getMultiChannelModeGains('ch3', 2), [0, 0])
    assert.deepEqual(getMultiChannelModeGains('ch4', 2), [0, 0])
    assert.deepEqual(getMultiChannelModeGains('ch3-4', 2), [0, 0])
  })

  it('builds 4ch/8ch ChannelSplitter graph, sums Ch 3-4 cleanly, and disconnects all nodes', () => {
    for (const chCount of [2, 4, 8]) {
      const createdNodes: MockNode[] = []
      const mockCtx = {
        currentTime: 0,
        createChannelSplitter(count = 2) {
          const node = createMockNode(`splitter(${count})`)
          node.channelCount = count
          node.channelCountMode = 'explicit'
          createdNodes.push(node)
          return node as unknown as ChannelSplitterNode
        },
        createGain() {
          const node = createMockNode('gain', true)
          createdNodes.push(node)
          return node as unknown as GainNode
        },
      } as unknown as BaseAudioContext

      const sourceNode = createMockNode('mediaStreamSource')
      const mixer = createMonoInputMixer(
        mockCtx,
        sourceNode as unknown as AudioNode,
        'auto-mono',
        chCount,
      )

      assert.equal(mixer.channelCount, chCount)
      assert.equal(mixer.channelGains.length, chCount)
      assert.equal(mixer.splitter.channelCount, chCount)
      assert.equal(mixer.monoBus.channelCount, 1)
      assert.equal(mixer.monoBus.channelCountMode, 'explicit')
      assert.deepEqual(
        mixer.channelGains.map((g) => g.gain.value),
        new Array(chCount).fill(1),
      )

      mixer.setMode('ch3-4')
      const expectedCh34 = getMultiChannelModeGains('ch3-4', chCount)
      assert.deepEqual(
        mixer.channelGains.map((g) => g.gain.value),
        expectedCh34,
      )

      if (chCount >= 4) {
        // Digital signal arriving only on Ch 3 (0.6) and Ch 4 (0.2) must pass through
        const chSignals = new Array(chCount).fill(0)
        chSignals[2] = 0.6
        chSignals[3] = 0.2
        const sum = mixer.channelGains.reduce((acc, g, idx) => acc + chSignals[idx] * g.gain.value, 0)
        assert.ok(Math.abs(sum - 0.8) < 1e-6)
      }

      mixer.disconnect()
      for (const node of createdNodes) {
        assert.equal(node.disconnected, true)
      }
    }
  })

  it('uses source.channelCount when streamChannelCount is missing or under-reported', () => {
    for (const reported of [undefined, 1]) {
      const mockCtx = {
        currentTime: 0,
        createChannelSplitter(count = 2) {
          const node = createMockNode(`splitter(${count})`)
          node.channelCount = count
          node.channelCountMode = 'explicit'
          return node as unknown as ChannelSplitterNode
        },
        createGain() {
          return createMockNode('gain', true) as unknown as GainNode
        },
      } as unknown as BaseAudioContext

      const sourceNode = createMockNode('mediaStreamSource')
      sourceNode.channelCount = 4
      const mixer = createMonoInputMixer(
        mockCtx,
        sourceNode as unknown as AudioNode,
        'ch3-4',
        reported,
      )

      assert.equal(mixer.channelCount, 4)
      assert.equal(mixer.splitter.channelCount, 4)
      assert.equal(mixer.channelGains.length, 4)
      assert.deepEqual(
        mixer.channelGains.map((g) => g.gain.value),
        [0, 0, 1, 1],
      )
      mixer.disconnect()
    }
  })
})

describe('Audio Input Channels: computeMonoMixedPeak', () => {
  it('returns Ch1 peak for in-phase Ch1-only input', () => {
    const ch1 = new Float32Array([0, 0.4, -0.8, 0.2])
    const ch2 = new Float32Array([0, 0, 0, 0])
    assert.ok(Math.abs(computeMonoMixedPeak([ch1, ch2], 'auto-mono') - 0.8) < 1e-6)
    assert.ok(Math.abs(computeMonoMixedPeak([ch1, ch2], 'ch1') - 0.8) < 1e-6)
  })

  it('detects out-of-phase Ch1+Ch2 cancellation under auto-mono and recovers on ch1', () => {
    const ch1 = new Float32Array([0.1, 0.7, -0.5, 0.3])
    const ch2 = new Float32Array([-0.1, -0.7, 0.5, -0.3])
    assert.ok(computeMonoMixedPeak([ch1, ch2], 'auto-mono') < 1e-6)
    assert.ok(Math.abs(computeMonoMixedPeak([ch1, ch2], 'ch1') - 0.7) < 1e-6)
  })

  it('returns 0 when ch2 is selected while only ch1 carries signal', () => {
    const ch1 = new Float32Array([0.2, 0.6, -0.4, 0.1])
    const ch2 = new Float32Array([0, 0, 0, 0])
    assert.equal(computeMonoMixedPeak([ch1, ch2], 'ch2'), 0)
  })
})

describe('Audio Input Channels: acquireAudioInputStream staged fallback', () => {
  it('retries without latency: 0 on OverconstrainedError while keeping exact deviceId', async () => {
    const calls: MediaStreamConstraints[] = []
    await withMockGetUserMedia(
      async (constraints) => {
        calls.push(constraints)
        const audio = constraints.audio as Record<string, unknown>
        if ('latency' in audio) {
          throw makeNamedError('OverconstrainedError', 'latency unsupported')
        }
        return createMockStream({
          label: 'Steinberg UR44C Digital',
          channelCount: 4,
          sampleRate: 48000,
        })
      },
      async () => {
        const res = await acquireAudioInputStream('ur44c-digital-id')
        assert.equal(calls.length, 2)
        const first = calls[0].audio as Record<string, unknown>
        const second = calls[1].audio as Record<string, unknown>
        assert.deepEqual(first.deviceId, { exact: 'ur44c-digital-id' })
        assert.deepEqual(first.latency, { ideal: 0 })
        assert.deepEqual(second.deviceId, { exact: 'ur44c-digital-id' })
        assert.equal('latency' in second, false)
        assert.deepEqual(second.channelCount, { ideal: 8 })
        assert.equal(res.fellBackToDefault, false)
        assert.equal(res.label, 'Steinberg UR44C Digital')
        assert.equal(res.channelCount, 4)
        assert.equal(res.sampleRate, 48000)
      },
    )
  })

  it('drops channelCount on second OverconstrainedError before falling back to default', async () => {
    const calls: MediaStreamConstraints[] = []
    await withMockGetUserMedia(
      async (constraints) => {
        calls.push(constraints)
        const audio = constraints.audio as Record<string, unknown>
        if ('latency' in audio || 'channelCount' in audio) {
          throw makeNamedError('OverconstrainedError')
        }
        return createMockStream({ label: 'SPDIF In', channelCount: 2, sampleRate: 44100 })
      },
      async () => {
        const res = await acquireAudioInputStream('spdif-id')
        assert.equal(calls.length, 3)
        const third = calls[2].audio as Record<string, unknown>
        assert.deepEqual(third.deviceId, { exact: 'spdif-id' })
        assert.equal('latency' in third, false)
        assert.equal('channelCount' in third, false)
        assert.equal(res.fellBackToDefault, false)
        assert.equal(res.sampleRate, 44100)
      },
    )
  })

  it('falls back to default device on NotFoundError and sets fellBackToDefault=true', async () => {
    const calls: MediaStreamConstraints[] = []
    await withMockGetUserMedia(
      async (constraints) => {
        calls.push(constraints)
        const audio = constraints.audio as Record<string, unknown>
        if ('deviceId' in audio) {
          throw makeNamedError('NotFoundError', 'device unplugged')
        }
        return createMockStream({ label: 'Default Mic', channelCount: 2, sampleRate: 48000 })
      },
      async () => {
        const res = await acquireAudioInputStream('unplugged-device-id')
        assert.equal(calls.length, 2)
        assert.equal('deviceId' in (calls[1].audio as Record<string, unknown>), false)
        assert.equal(res.fellBackToDefault, true)
        assert.equal(res.label, 'Default Mic')
      },
    )
  })

  it('rethrows NotAllowedError and SecurityError without falling back', async () => {
    for (const errName of ['NotAllowedError', 'SecurityError']) {
      let callCount = 0
      await withMockGetUserMedia(
        async () => {
          callCount += 1
          throw makeNamedError(errName)
        },
        async () => {
          await assert.rejects(
            () => acquireAudioInputStream('some-device'),
            (err: unknown) => err instanceof Error && err.name === errName,
          )
          assert.equal(callCount, 1)
        },
      )
    }
  })

  it('retries default device acquisition without latency on TypeError', async () => {
    const calls: MediaStreamConstraints[] = []
    await withMockGetUserMedia(
      async (constraints) => {
        calls.push(constraints)
        const audio = constraints.audio as Record<string, unknown>
        if ('latency' in audio) {
          throw makeNamedError('TypeError', 'unknown constraint latency')
        }
        return createMockStream({ label: 'Default 8ch', channelCount: 8, sampleRate: 48000 })
      },
      async () => {
        const res = await acquireAudioInputStream('')
        assert.equal(calls.length, 2)
        assert.equal(res.fellBackToDefault, false)
        assert.equal(res.channelCount, 8)
      },
    )
  })

  it('passes preferredSampleRate, voiceIsolation: false, and latency: { ideal: 0 } on first attempt', async () => {
    const calls: MediaStreamConstraints[] = []
    await withMockGetUserMedia(
      async (constraints) => {
        calls.push(constraints)
        return createMockStream({ label: 'USB IF 48k', channelCount: 2, sampleRate: 48000 })
      },
      async () => {
        const res = await acquireAudioInputStream('usb-48k-id', 48000)
        assert.equal(calls.length, 1)
        const first = calls[0].audio as Record<string, unknown>
        assert.deepEqual(first.deviceId, { exact: 'usb-48k-id' })
        assert.deepEqual(first.sampleRate, { ideal: 48000 })
        assert.equal(first.voiceIsolation, false)
        assert.deepEqual(first.latency, { ideal: 0 })
        assert.equal(res.sampleRate, 48000)
      },
    )
  })
})

function makeTestTrack(overrides: Partial<Track> & { readonly id: string }): Track {
  return {
    id: overrides.id,
    name: overrides.name ?? overrides.id,
    kind: overrides.kind ?? 'audio',
    color: overrides.color ?? '#3b82f6',
    volume: overrides.volume ?? 0.8,
    pan: overrides.pan ?? 0,
    muted: overrides.muted ?? false,
    solo: overrides.solo ?? false,
    armed: overrides.armed ?? false,
    monitorEnabled: overrides.monitorEnabled,
    fx: overrides.fx ?? { fxEnabled: false, autoPitchEnabled: false },
    clips: overrides.clips ?? [],
  }
}

describe('Audibility: getTrackInaudibleReason', () => {
  it('distinguishes audible (null), muted, and other-solo accurately', () => {
    const trackA = makeTestTrack({ id: 'a' })
    const trackB = makeTestTrack({ id: 'b', muted: true })
    assert.equal(getTrackInaudibleReason(trackA, [trackA, trackB]), null)
    assert.equal(getTrackInaudibleReason(trackB, [trackA, trackB]), 'muted')

    const soloTrack = makeTestTrack({ id: 'c', solo: true })
    const unmutedOther = makeTestTrack({ id: 'd', muted: false, solo: false })
    const mutedOther = makeTestTrack({ id: 'e', muted: true, solo: false })
    const all = [soloTrack, unmutedOther, mutedOther]
    assert.equal(getTrackInaudibleReason(soloTrack, all), null)
    assert.equal(getTrackInaudibleReason(unmutedOther, all), 'other-solo')
    assert.equal(getTrackInaudibleReason(mutedOther, all), 'other-solo')
  })
})

interface MockFxAudioParam extends MockAudioParam {
  linearRampToValueAtTime: (v: number, t: number) => void
  cancelScheduledValues: (t: number) => void
}

function createMockFxParam(initial = 0): MockFxAudioParam {
  return {
    value: initial,
    setValueAtTime(v: number) {
      this.value = v
    },
    setTargetAtTime(v: number) {
      this.value = v
    },
    linearRampToValueAtTime(v: number) {
      this.value = v
    },
    cancelScheduledValues() {},
  }
}

interface MockBiquadNode extends MockNode {
  type: BiquadFilterType
  readonly frequency: MockFxAudioParam
  readonly Q: MockFxAudioParam
  readonly gain: MockFxAudioParam
}

interface MockGainFxNode extends MockNode {
  readonly gain: MockFxAudioParam
}

function createMockFxContext() {
  const biquads: MockBiquadNode[] = []
  const gains: MockGainFxNode[] = []
  const compressors: MockNode[] = []
  const convolvers: MockNode[] = []

  const ctx = {
    currentTime: 0,
    sampleRate: 48000,
    createGain() {
      const node = createMockNode('gain') as MockGainFxNode
      ;(node as { gain: MockFxAudioParam }).gain = createMockFxParam(1)
      gains.push(node)
      return node as unknown as GainNode
    },
    createDynamicsCompressor() {
      const node = createMockNode('compressor') as MockNode & {
        threshold: MockFxAudioParam
        ratio: MockFxAudioParam
        knee: MockFxAudioParam
        attack: MockFxAudioParam
        release: MockFxAudioParam
      }
      node.threshold = createMockFxParam(-24)
      node.ratio = createMockFxParam(4)
      node.knee = createMockFxParam(6)
      node.attack = createMockFxParam(0.005)
      node.release = createMockFxParam(0.15)
      compressors.push(node)
      return node as unknown as DynamicsCompressorNode
    },
    createBiquadFilter() {
      const node = createMockNode('biquad') as MockBiquadNode
      node.type = 'lowpass'
      ;(node as { frequency: MockFxAudioParam }).frequency = createMockFxParam(350)
      ;(node as { Q: MockFxAudioParam }).Q = createMockFxParam(1)
      ;(node as { gain: MockFxAudioParam }).gain = createMockFxParam(0)
      biquads.push(node)
      return node as unknown as BiquadFilterNode
    },
    createWaveShaper() {
      const node = createMockNode('waveshaper') as MockNode & {
        curve: Float32Array | null
        oversample: OverSampleType
      }
      node.curve = null
      node.oversample = 'none'
      return node as unknown as WaveShaperNode
    },
    createConvolver() {
      const node = createMockNode('convolver') as MockNode & {
        normalize: boolean
        buffer: AudioBuffer | null
      }
      node.normalize = true
      node.buffer = null
      convolvers.push(node)
      return node as unknown as ConvolverNode
    },
    createBuffer(channels: number, length: number, sampleRate: number) {
      const data = Array.from({ length: channels }, () => new Float32Array(length))
      return {
        numberOfChannels: channels,
        length,
        sampleRate,
        copyToChannel(source: Float32Array, ch: number) {
          data[ch].set(source.subarray(0, length))
        },
        getChannelData(ch: number) {
          return data[ch]
        },
      } as unknown as AudioBuffer
    },
  } as unknown as BaseAudioContext

  return { ctx, biquads, gains, compressors, convolvers }
}

describe('Low-latency FX chain: buildTrackFxChain', () => {
  const ampAndCompFx: TrackFxSummary = {
    fxEnabled: true,
    autoPitchEnabled: false,
    compressor: {
      enabled: true,
      thresholdDb: -18,
      ratio: 4,
    },
    amp: {
      enabled: true,
      drive: 65,
      tone: 70,
      ampModel: 'british_plexi',
      cabSimEnabled: true,
      cabinetModel: '4x12_v30',
    },
  }

  it('bypasses compressor and replaces built-in cabinet convolver with 5-stage IIR cascade when lowLatency is true', () => {
    const { ctx, biquads, gains, compressors, convolvers } = createMockFxContext()
    const target = createMockNode('output') as unknown as AudioNode

    const handle = buildTrackFxChain(ctx, ampAndCompFx, 120, target, { lowLatency: true })
    assert.equal(handle.hasComp, false)
    assert.equal(handle.comp, null)
    assert.equal(handle.compMakeup, null)
    assert.equal(compressors.length, 0)
    assert.equal(handle.ampCabConvolver, null)
    assert.equal(convolvers.length, 0)
    assert.equal(handle.ampShaper?.oversample, 'none')

    const spec = CABINET_SPECS['4x12_v30']
    assert.ok(
      biquads.some(
        (b) =>
          b.type === 'highpass' &&
          b.frequency.value === spec.hpfHz &&
          Math.abs(b.Q.value - 0.707) < 1e-6,
      ),
    )
    assert.ok(
      biquads.some(
        (b) =>
          b.type === 'peaking' &&
          b.frequency.value === spec.resHz &&
          b.Q.value === spec.resQ &&
          b.gain.value === spec.resDb,
      ),
    )
    assert.ok(
      biquads.some(
        (b) =>
          b.type === 'peaking' &&
          b.frequency.value === spec.midHz &&
          b.Q.value === spec.midQ &&
          b.gain.value === spec.midDb,
      ),
    )
    assert.ok(
      biquads.some(
        (b) =>
          b.type === 'peaking' &&
          b.frequency.value === spec.notchHz &&
          b.Q.value === 2.5 &&
          b.gain.value === spec.notchDb,
      ),
    )
    assert.ok(
      biquads.some(
        (b) =>
          b.type === 'lowpass' &&
          b.frequency.value === spec.lpfHz &&
          b.Q.value === spec.lpfQ,
      ),
    )
    const cabLevelGain = gains.find((g) => Math.abs(g.gain.value - 0.68) < 1e-6)
    assert.ok(cabLevelGain)
    assert.ok(handle.allNodes.includes(cabLevelGain as unknown as AudioNode))
  })

  it('keeps compressor, cabinet convolver, and 2x oversampling when lowLatency is false', () => {
    const { ctx, compressors, convolvers } = createMockFxContext()
    const target = createMockNode('output') as unknown as AudioNode

    const handle = buildTrackFxChain(ctx, ampAndCompFx, 120, target, { lowLatency: false })
    assert.equal(handle.hasComp, true)
    assert.ok(handle.comp !== null)
    assert.equal(compressors.length, 1)
    assert.ok(handle.ampCabConvolver !== null)
    assert.equal(convolvers.length, 1)
    assert.equal(handle.ampShaper?.oversample, '2x')
  })
})

describe('WebAudioEngine: recoverMonitorAudio', () => {
  function createMinimalProject(): Project {
    return {
      id: 'proj-monitor-test',
      title: 'Monitor Test',
      bpm: 120,
      timeSignature: { numerator: 4, denominator: 4 },
      loop: { enabled: false, startTick: 0, endTick: 1920 },
      tracks: [makeTestTrack({ id: 'track-audio-1', kind: 'audio', monitorEnabled: true })],
      isSeedDemo: false,
      forkedFromId: null,
      forkedFromTitle: null,
      forkedAt: null,
      createdAt: 1,
      updatedAt: 1,
    }
  }

  function createNoopAssetStore(): AssetStorePort {
    return {
      async getPeaks() {
        return { status: 'missing', peaks: null }
      },
      async getAudioBuffer() {
        return null
      },
      releaseInactiveBuffers() {},
    }
  }

  interface FakeAudioContextInstance {
    readonly options?: AudioContextOptions
    state: AudioContextState
    closed: boolean
    readonly mediaStreams: MediaStream[]
  }

  function withFakeAudioContext(
    config: { readonly advanceClock: boolean },
    fn: (instances: FakeAudioContextInstance[]) => Promise<void>,
  ): Promise<void> {
    const instances: FakeAudioContextInstance[] = []
    const originalAudioContext = globalThis.AudioContext

    class FakeAudioContext {
      readonly options?: AudioContextOptions
      state: AudioContextState = 'running'
      sampleRate = 48000
      baseLatency = 0.005
      outputLatency = 0.01
      closed = false
      readonly mediaStreams: MediaStream[] = []
      readonly destination = createMockNode('destination')
      private readonly createdAtMs = Date.now()

      constructor(options?: AudioContextOptions) {
        this.options = options
        instances.push(this)
      }

      get currentTime(): number {
        if (!config.advanceClock) {
          return 0
        }
        return (Date.now() - this.createdAtMs) / 1000
      }

      addEventListener() {}
      removeEventListener() {}

      async resume(): Promise<void> {
        if (!this.closed) {
          this.state = 'running'
        }
      }

      async close(): Promise<void> {
        this.closed = true
        this.state = 'closed'
      }

      createGain() {
        const node = createMockNode('gain') as MockGainFxNode
        ;(node as { gain: MockFxAudioParam }).gain = createMockFxParam(1)
        return node as unknown as GainNode
      }

      createDynamicsCompressor() {
        const node = createMockNode('compressor') as MockNode & {
          threshold: MockFxAudioParam
          ratio: MockFxAudioParam
          knee: MockFxAudioParam
          attack: MockFxAudioParam
          release: MockFxAudioParam
        }
        node.threshold = createMockFxParam(-1)
        node.ratio = createMockFxParam(20)
        node.knee = createMockFxParam(6)
        node.attack = createMockFxParam(0.003)
        node.release = createMockFxParam(0.1)
        return node as unknown as DynamicsCompressorNode
      }

      createWaveShaper() {
        const node = createMockNode('waveshaper') as MockNode & {
          curve: Float32Array | null
          oversample: OverSampleType
        }
        node.curve = null
        node.oversample = 'none'
        return node as unknown as WaveShaperNode
      }

      createStereoPanner() {
        const node = createMockNode('panner') as MockNode & { pan: MockFxAudioParam }
        node.pan = createMockFxParam(0)
        return node as unknown as StereoPannerNode
      }

      createChannelSplitter(count = 2) {
        const node = createMockNode(`splitter(${count})`)
        node.channelCount = count
        node.channelCountMode = 'explicit'
        return node as unknown as ChannelSplitterNode
      }

      createMediaStreamSource(stream: MediaStream) {
        this.mediaStreams.push(stream)
        return createMockNode('mediaStreamSource') as unknown as MediaStreamAudioSourceNode
      }
    }

    Object.defineProperty(globalThis, 'AudioContext', {
      configurable: true,
      writable: true,
      value: FakeAudioContext,
    })

    return fn(instances).finally(() => {
      Object.defineProperty(globalThis, 'AudioContext', {
        configurable: true,
        writable: true,
        value: originalAudioContext,
      })
    })
  }

  it('closes stalled AudioContext, recreates with interactive latencyHint, and keeps monitor stream', async () => {
    await withFakeAudioContext({ advanceClock: false }, async (instances) => {
      const { audioEngine } = createWebAudioEngine({
        initialProject: createMinimalProject(),
        assetStore: createNoopAssetStore(),
      })
      const stream = createMockStream({ label: 'Test IF', channelCount: 2, sampleRate: 48000 })
      try {
        const ok = audioEngine.setMonitorInput(['track-audio-1'], stream, 'auto-mono')
        assert.equal(ok, true)
        assert.equal(instances.length, 1)
        assert.equal(instances[0].options?.latencyHint, 0.002)

        const status = await audioEngine.recoverMonitorAudio()
        assert.equal(status, 'running')
        assert.equal(instances.length, 2)
        assert.equal(instances[0].closed, true)
        assert.equal(instances[1].options?.latencyHint, 'interactive')
        assert.equal(audioEngine.getAudioContext(), instances[1] as unknown as AudioContext)
        assert.equal(instances[1].mediaStreams.includes(stream), true)
      } finally {
        audioEngine.dispose()
      }
    })
  })

  it('keeps existing AudioContext open when currentTime advances normally', async () => {
    await withFakeAudioContext({ advanceClock: true }, async (instances) => {
      const { audioEngine } = createWebAudioEngine({
        initialProject: createMinimalProject(),
        assetStore: createNoopAssetStore(),
      })
      const stream = createMockStream({ label: 'Test IF', channelCount: 2, sampleRate: 48000 })
      try {
        const ok = audioEngine.setMonitorInput(['track-audio-1'], stream, 'auto-mono')
        assert.equal(ok, true)
        assert.equal(instances.length, 1)

        const status = await audioEngine.recoverMonitorAudio()
        assert.equal(status, 'running')
        assert.equal(instances.length, 1)
        assert.equal(instances[0].closed, false)
        assert.equal(audioEngine.getAudioContext(), instances[0] as unknown as AudioContext)
      } finally {
        audioEngine.dispose()
      }
    })
  })
})
