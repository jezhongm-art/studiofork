import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  acquireAudioInputStream,
  computeMonoMixedPeak,
  createMonoInputMixer,
  getMultiChannelModeGains,
} from '../src/audio/monoInputMixer.ts'
import { sanitizeInputChannelMode } from '../src/storage/audioCalibrationStore.ts'
import type { InputChannelMode } from '../src/types/studio.ts'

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
        assert.equal(first.latency, 0)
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
})
