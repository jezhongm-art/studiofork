import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createMicRecorder, formatMicErrorNotice } from '../src/audio/micRecorder.ts'
import {
  abortNativeRecording,
  configureNativePlaybackOutput,
  diagnoseNativeAudio,
  getNativeAudioBackend,
  getNativeInputLevels,
  isIosNativeAudioAvailable,
  isNativeAudioAvailable,
  listNativeAudioInputs,
  listNativeAudioOutputs,
  pullNativeMonitorPcm,
  pushNativePlaybackPcm,
  startNativeMonitor,
  startNativeRecording,
  stopNativeMonitor,
  stopNativeRecording,
} from '../src/audio/nativeAudioInput.ts'
import {
  buildNativeInputBridgeWorkletSource,
  createNativeInputBridge,
  NATIVE_INPUT_BRIDGE_PROCESSOR_NAME,
  NATIVE_INPUT_BRIDGE_PULL_INTERVAL_FRAMES,
} from '../src/audio/nativeInputBridge.ts'
import {
  buildNativeOutputBridgeWorkletSource,
  isPcmChunkAudible,
  NATIVE_OUTPUT_BRIDGE_PROCESSOR_NAME,
} from '../src/audio/nativeOutputBridge.ts'
import {
  AUDIO_CALIBRATION_STORAGE_KEY,
  loadAudioCalibration,
  saveAudioCalibration,
} from '../src/storage/audioCalibrationStore.ts'
import { createWebAudioEngine } from '../src/audio/webAudioEngine.ts'
import { createWavHeader } from '../src/audio/wavCodec.ts'
import type { AssetStorePort, Project } from '../src/types/studio.ts'

function withMockCapacitor(
  value: unknown,
  fn: () => Promise<void> | void,
): Promise<void> {
  const g = globalThis as { Capacitor?: unknown }
  const hadOwn = Object.prototype.hasOwnProperty.call(g, 'Capacitor')
  const original = g.Capacitor
  if (value === undefined) {
    delete g.Capacitor
  } else {
    Object.defineProperty(g, 'Capacitor', {
      configurable: true,
      writable: true,
      value,
    })
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      if (hadOwn) {
        Object.defineProperty(g, 'Capacitor', {
          configurable: true,
          writable: true,
          value: original,
        })
      } else {
        delete g.Capacitor
      }
    })
}

function withMockTauri(
  value: unknown,
  fn: () => Promise<void> | void,
): Promise<void> {
  const g = globalThis as { __TAURI__?: unknown }
  const hadOwn = Object.prototype.hasOwnProperty.call(g, '__TAURI__')
  const original = g.__TAURI__
  if (value === undefined) {
    delete g.__TAURI__
  } else {
    Object.defineProperty(g, '__TAURI__', {
      configurable: true,
      writable: true,
      value,
    })
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      if (hadOwn) {
        Object.defineProperty(g, '__TAURI__', {
          configurable: true,
          writable: true,
          value: original,
        })
      } else {
        delete g.__TAURI__
      }
    })
}

function buildTestWavBase64(samples: readonly number[], sampleRate: number): {
  readonly base64: string
  readonly expectedBytes: Uint8Array<ArrayBuffer>
} {
  const pcm = new Int16Array(new ArrayBuffer(samples.length * 2))
  for (let i = 0; i < samples.length; i++) {
    pcm[i] = samples[i]
  }
  const header = createWavHeader(pcm.byteLength, sampleRate, 1)
  const expectedBytes = new Uint8Array(new ArrayBuffer(header.byteLength + pcm.byteLength))
  expectedBytes.set(header, 0)
  expectedBytes.set(new Uint8Array(pcm.buffer), header.byteLength)
  let binary = ''
  for (let i = 0; i < expectedBytes.length; i++) {
    binary += String.fromCharCode(expectedBytes[i])
  }
  return {
    base64: globalThis.btoa(binary),
    expectedBytes,
  }
}

describe('NativeAudioInput: platform availability detection', () => {
  it('returns false on Web, Android, and iOS without plugin; true only on iOS native with plugin', async () => {
    await withMockCapacitor(undefined, () => {
      assert.equal(isIosNativeAudioAvailable(), false)
    })

    await withMockCapacitor(
      {
        isNativePlatform: () => false,
        getPlatform: () => 'web',
        Plugins: { NativeAudioInput: {} },
      },
      () => {
        assert.equal(isIosNativeAudioAvailable(), false)
      },
    )

    await withMockCapacitor(
      {
        isNativePlatform: () => true,
        getPlatform: () => 'android',
        Plugins: { NativeAudioInput: {} },
      },
      () => {
        assert.equal(isIosNativeAudioAvailable(), false)
      },
    )

    await withMockCapacitor(
      {
        isNativePlatform: () => true,
        getPlatform: () => 'ios',
        Plugins: {},
      },
      () => {
        assert.equal(isIosNativeAudioAvailable(), false)
      },
    )

    await withMockCapacitor(
      {
        isNativePlatform: () => true,
        getPlatform: () => 'ios',
        Plugins: { NativeAudioInput: {} },
      },
      () => {
        assert.equal(isIosNativeAudioAvailable(), true)
      },
    )
  })
})

describe('NativeAudioInput: bridge methods (happy & error paths)', () => {
  it('lists, deduplicates, and normalizes native audio inputs', async () => {
    const plugin = {
      async listInputs() {
        return {
          inputs: [
            { deviceId: 'usb-irig-1', label: 'iRig HD 2', portType: 'USBAudio', channels: 2, isUsb: true },
            { deviceId: 'usb-irig-1', label: 'Duplicate', portType: 'USBAudio', channels: 2, isUsb: true },
            { deviceId: 'builtin-mic', label: '  ', portType: 'MicrophoneBuiltIn', channels: 1, isUsb: false },
            { deviceId: '', label: 'Empty ID ignored', portType: 'USBAudio', channels: 2, isUsb: true },
          ],
        }
      },
    }

    await withMockCapacitor(
      {
        isNativePlatform: () => true,
        getPlatform: () => 'ios',
        Plugins: { NativeAudioInput: plugin },
      },
      async () => {
        const inputs = await listNativeAudioInputs()
        assert.equal(inputs.length, 2)
        assert.deepEqual(inputs[0], {
          deviceId: 'usb-irig-1',
          label: 'iRig HD 2',
          portType: 'USBAudio',
          channels: 2,
          isUsb: true,
        })
        assert.equal(inputs[1].deviceId, 'builtin-mic')
        assert.equal(inputs[1].label, '入力デバイス 1')
        assert.equal(inputs[1].isUsb, false)
      },
    )
  })

  it('starts/stops monitor with optional scope and polls clamped input levels', async () => {
    const startCalls: unknown[] = []
    const stopCalls: unknown[] = []
    const plugin = {
      async startMonitor(opts: unknown) {
        startCalls.push(opts)
        return {
          label: 'iRig HD 2',
          deviceId: 'usb-irig-1',
          channelCount: 2,
          sampleRate: 48000,
          fellBackToDefault: false,
          outputEnabled: false,
        }
      },
      async stopMonitor(opts?: unknown) {
        stopCalls.push(opts)
        return { stopped: true }
      },
      async getInputLevels() {
        return {
          channelPeaks: [0.75, 1.4, -0.2, Number.NaN],
          monoPeak: 0.75,
          channelCount: 4,
          sampleRate: 48000,
          label: 'iRig HD 2',
          isRecording: false,
          limitReached: false,
        }
      },
    }

    await withMockCapacitor(
      {
        isNativePlatform: () => true,
        getPlatform: () => 'ios',
        Plugins: { NativeAudioInput: plugin },
      },
      async () => {
        const started = await startNativeMonitor({
          inputDeviceId: 'usb-irig-1',
          channelMode: 'ch1',
          outputEnabled: false,
          scope: 'test',
        })
        assert.deepEqual(startCalls[0], {
          inputDeviceId: 'usb-irig-1',
          channelMode: 'ch1',
          outputEnabled: false,
          scope: 'test',
        })
        assert.equal(started.label, 'iRig HD 2')
        assert.equal(started.channelCount, 2)
        assert.equal(started.sampleRate, 48000)
        assert.equal(started.outputEnabled, false)

        const levels = await getNativeInputLevels()
        assert.deepEqual(levels.channelPeaks, [0.75, 1, 0, 0])
        assert.equal(levels.monoPeak, 0.75)
        assert.equal(levels.channelCount, 4)

        await stopNativeMonitor('test')
        await stopNativeMonitor('track')
        assert.deepEqual(stopCalls, [{ scope: 'test' }, { scope: 'track' }])
      },
    )
  })

  it('decodes Base64 WAV from stopNativeRecording into exact Uint8Array bytes', async () => {
    const samples = [0, 12000, -12000, 32767, -32768]
    const { base64, expectedBytes } = buildTestWavBase64(samples, 48000)
    let aborted = false
    const plugin = {
      async startRecording() {
        return {
          label: 'iRig HD 2',
          deviceId: 'usb-irig-1',
          channelCount: 2,
          sampleRate: 48000,
          fellBackToDefault: false,
        }
      },
      async stopRecording() {
        return {
          wavBase64: base64,
          sampleRate: 48000,
          sampleCount: samples.length,
          limitReached: false,
        }
      },
      async abortRecording() {
        aborted = true
        return { aborted: true }
      },
    }

    await withMockCapacitor(
      {
        isNativePlatform: () => true,
        getPlatform: () => 'ios',
        Plugins: { NativeAudioInput: plugin },
      },
      async () => {
        const startInfo = await startNativeRecording({
          inputDeviceId: 'usb-irig-1',
          channelMode: 'ch1',
        })
        assert.equal(startInfo.sampleRate, 48000)

        const stopRes = await stopNativeRecording()
        assert.equal(stopRes.sampleRate, 48000)
        assert.equal(stopRes.sampleCount, samples.length)
        assert.equal(stopRes.limitReached, false)
        assert.deepEqual(Array.from(stopRes.wavBytes), Array.from(expectedBytes))

        await abortNativeRecording()
        assert.equal(aborted, true)
      },
    )
  })

  it('throws on unavailable plugin, rejected calls, or malformed wavBase64', async () => {
    await withMockCapacitor(undefined, async () => {
      await assert.rejects(() => listNativeAudioInputs(), /unavailable/i)
      await assert.rejects(
        () => startNativeMonitor({ outputEnabled: true }),
        /unavailable/i,
      )
      await assert.rejects(() => getNativeInputLevels(), /unavailable/i)
      await assert.rejects(() => stopNativeRecording(), /unavailable/i)
    })

    const failingPlugin = {
      async listInputs() {
        throw Object.assign(new Error('Permission denied'), { code: 'PERMISSION_DENIED' })
      },
      async stopRecording() {
        return { wavBase64: null, sampleRate: 48000, sampleCount: 0 }
      },
    }

    await withMockCapacitor(
      {
        isNativePlatform: () => true,
        getPlatform: () => 'ios',
        Plugins: { NativeAudioInput: failingPlugin },
      },
      async () => {
        await assert.rejects(() => listNativeAudioInputs(), /Permission denied/)
        await assert.rejects(() => stopNativeRecording(), /invalid wavBase64/i)
      },
    )
  })

  it('routes createMicRecorder through native plugin on iOS and returns MicRecordingResult', async () => {
    const sampleRate = 48000
    const samples = Array.from({ length: 24000 }, (_, i) =>
      Math.round(Math.sin((i / sampleRate) * 440 * Math.PI * 2) * 16000),
    )
    const { base64 } = buildTestWavBase64(samples, sampleRate)
    let startOpts: unknown = null
    let abortCalls = 0

    const plugin = {
      async listInputs() {
        return {
          inputs: [{ deviceId: 'usb-irig-1', label: 'iRig HD 2', portType: 'USBAudio', channels: 2, isUsb: true }],
        }
      },
      async startRecording(opts: unknown) {
        startOpts = opts
        return {
          label: 'iRig HD 2',
          deviceId: 'usb-irig-1',
          channelCount: 2,
          sampleRate,
          fellBackToDefault: false,
        }
      },
      async getInputLevels() {
        return {
          channelPeaks: [0.5, 0.0],
          monoPeak: 0.5,
          channelCount: 2,
          sampleRate,
          label: 'iRig HD 2',
          isRecording: true,
          limitReached: false,
        }
      },
      async stopRecording() {
        return {
          wavBase64: base64,
          sampleRate,
          sampleCount: samples.length,
          limitReached: false,
        }
      },
      async abortRecording() {
        abortCalls += 1
        return { aborted: true }
      },
    }

    await withMockCapacitor(
      {
        isNativePlatform: () => true,
        getPlatform: () => 'ios',
        Plugins: { NativeAudioInput: plugin },
      },
      async () => {
        const recorder = createMicRecorder({ getAudioContext: () => null })
        const seenLevels: number[] = []
        const unsub = recorder.subscribeLevel((lvl) => seenLevels.push(lvl))

        await recorder.prepare({
          inputDeviceId: 'usb-irig-1',
          inputChannelMode: 'ch1',
        })
        recorder.start()
        await new Promise((r) => setTimeout(r, 70))

        const result = await recorder.stop({
          rawStartTick: 0,
          bpm: 120,
          manualOffsetMs: 0,
        })
        unsub()

        assert.deepEqual(startOpts, {
          inputDeviceId: 'usb-irig-1',
          channelMode: 'ch1',
        })
        assert.ok(seenLevels.some((v) => v >= 0.49))
        assert.ok(result !== null)
        assert.equal(result.sampleRate, sampleRate)
        assert.equal(result.byteLength, 44 + samples.length * 2)
        assert.ok(result.peaks.length > 0)
        assert.equal(result.limitReached, false)

        await recorder.prepare({ inputDeviceId: 'usb-irig-1', inputChannelMode: 'ch1' })
        recorder.abort()
        assert.equal(abortCalls, 1)
      },
    )
  })

  it('invokes setOnError and resets recorder when native startRecording rejects', async () => {
    const plugin = {
      async listInputs() {
        return { inputs: [] }
      },
      async startRecording() {
        throw Object.assign(new Error('USB unplugged'), { code: 'NOT_READABLE' })
      },
      async getInputLevels() {
        return { channelPeaks: [], monoPeak: 0, channelCount: 1, sampleRate: 48000 }
      },
    }

    await withMockCapacitor(
      {
        isNativePlatform: () => true,
        getPlatform: () => 'ios',
        Plugins: { NativeAudioInput: plugin },
      },
      async () => {
        const recorder = createMicRecorder({ getAudioContext: () => null })
        let receivedError: unknown = null
        recorder.setOnError((err) => {
          receivedError = err
        })

        await recorder.prepare({ inputDeviceId: 'usb-irig-1', inputChannelMode: 'ch1' })
        recorder.start()
        await new Promise((r) => setTimeout(r, 20))

        assert.ok(receivedError instanceof Error)
        assert.match(receivedError.message, /USB unplugged/)
        const stopRes = await recorder.stop({ rawStartTick: 0, bpm: 120 })
        assert.equal(stopRes, null)
      },
    )
  })
})

describe('NativeAudioInput: Windows Tauri 2 ASIO bridge', () => {
  it('detects windows backend via __TAURI__.core.invoke while keeping isIosNativeAudioAvailable false', async () => {
    await withMockCapacitor(undefined, async () => {
      await withMockTauri(undefined, () => {
        assert.equal(getNativeAudioBackend(), null)
        assert.equal(isNativeAudioAvailable(), false)
        assert.equal(isIosNativeAudioAvailable(), false)
      })

      await withMockTauri({ core: { invoke: async () => ({}) } }, () => {
        assert.equal(getNativeAudioBackend(), 'windows')
        assert.equal(isNativeAudioAvailable(), true)
        assert.equal(isIosNativeAudioAvailable(), false)
      })
    })
  })

  it('lists ASIO inputs, propagates preferredBufferSize, and parses ASIO driver metadata', async () => {
    const calls: { readonly cmd: string; readonly args?: Record<string, unknown> }[] = []
    const invoke = async (cmd: string, args?: Record<string, unknown>) => {
      calls.push({ cmd, args })
      if (cmd === 'native_audio_list_inputs') {
        return {
          inputs: [
            {
              deviceId: 'asio:Yamaha Steinberg USB ASIO',
              label: '[ASIO] Yamaha Steinberg USB ASIO',
              portType: 'asio',
              driverType: 'asio',
              isAsio: true,
              isUsb: true,
              channels: 2,
            },
            {
              deviceId: 'wasapi:Line (Steinberg UR22mkII)',
              label: '[WASAPI] Line (Steinberg UR22mkII)',
              portType: 'wasapi',
              driverType: 'wasapi',
              isAsio: false,
              isUsb: true,
              channels: 2,
            },
          ],
        }
      }
      if (cmd === 'native_audio_start_monitor') {
        return {
          label: '[ASIO] Yamaha Steinberg USB ASIO',
          deviceId: 'asio:Yamaha Steinberg USB ASIO',
          channelCount: 2,
          sampleRate: 48000,
          fellBackToDefault: false,
          outputEnabled: true,
          driverType: 'asio',
          driverName: 'Yamaha Steinberg USB ASIO',
          bufferSizeFrames: 128,
          estimatedRoundTripMs: 5.3,
          isAsio: true,
        }
      }
      if (cmd === 'native_audio_get_input_levels') {
        return {
          channelPeaks: [0.42, 0.15],
          monoPeak: 0.42,
          channelCount: 2,
          sampleRate: 48000,
          label: '[ASIO] Yamaha Steinberg USB ASIO',
          isRecording: false,
          limitReached: false,
          driverType: 'asio',
          driverName: 'Yamaha Steinberg USB ASIO',
          bufferSizeFrames: 128,
          estimatedRoundTripMs: 5.3,
          isAsio: true,
        }
      }
      return { stopped: true }
    }

    await withMockCapacitor(undefined, async () => {
      await withMockTauri({ core: { invoke } }, async () => {
        const inputs = await listNativeAudioInputs()
        assert.equal(inputs.length, 2)
        assert.equal(inputs[0].deviceId, 'asio:Yamaha Steinberg USB ASIO')
        assert.equal(inputs[0].driverType, 'asio')
        assert.equal(inputs[0].isAsio, true)
        assert.equal(inputs[1].driverType, 'wasapi')
        assert.equal(inputs[1].isAsio, false)

        const started = await startNativeMonitor({
          inputDeviceId: 'asio:Yamaha Steinberg USB ASIO',
          channelMode: 'ch2',
          outputEnabled: true,
          scope: 'track',
          inputGainDb: 6,
          preferredBufferSize: 128,
        })
        assert.equal(calls[1].cmd, 'native_audio_start_monitor')
        assert.deepEqual(calls[1].args, {
          inputDeviceId: 'asio:Yamaha Steinberg USB ASIO',
          channelMode: 'ch2',
          outputEnabled: true,
          scope: 'track',
          inputGainDb: 6,
          preferredBufferSize: 128,
        })
        assert.equal(started.driverType, 'asio')
        assert.equal(started.driverName, 'Yamaha Steinberg USB ASIO')
        assert.equal(started.bufferSizeFrames, 128)
        assert.equal(started.estimatedRoundTripMs, 5.3)
        assert.equal(started.isAsio, true)

        const levels = await getNativeInputLevels()
        assert.equal(levels.isAsio, true)
        assert.equal(levels.bufferSizeFrames, 128)
        assert.equal(levels.estimatedRoundTripMs, 5.3)

        await stopNativeMonitor('test')
        assert.equal(calls[3].cmd, 'native_audio_stop_monitor')
        assert.deepEqual(calls[3].args, { scope: 'test' })
      })
    })
  })

  it('routes createMicRecorder through Windows Tauri ASIO commands and reconstructs WAV', async () => {
    const sampleRate = 48000
    const samples = Array.from({ length: 24000 }, (_, i) =>
      Math.round(Math.sin((i / sampleRate) * 220 * Math.PI * 2) * 14000),
    )
    const { base64 } = buildTestWavBase64(samples, sampleRate)
    let startRecordingArgs: Record<string, unknown> | undefined
    let abortCount = 0

    const invoke = async (cmd: string, args?: Record<string, unknown>) => {
      switch (cmd) {
        case 'native_audio_list_inputs':
          return {
            inputs: [
              {
                deviceId: 'asio:Yamaha Steinberg USB ASIO',
                label: '[ASIO] Yamaha Steinberg USB ASIO',
                portType: 'asio',
                driverType: 'asio',
                isAsio: true,
                isUsb: true,
                channels: 2,
              },
            ],
          }
        case 'native_audio_start_recording':
          startRecordingArgs = args
          return {
            label: '[ASIO] Yamaha Steinberg USB ASIO',
            deviceId: 'asio:Yamaha Steinberg USB ASIO',
            channelCount: 2,
            sampleRate,
            fellBackToDefault: false,
            driverType: 'asio',
            driverName: 'Yamaha Steinberg USB ASIO',
            bufferSizeFrames: 128,
            estimatedRoundTripMs: 5.3,
            isAsio: true,
          }
        case 'native_audio_get_input_levels':
          return {
            channelPeaks: [0.0, 0.65],
            monoPeak: 0.65,
            channelCount: 2,
            sampleRate,
            label: '[ASIO] Yamaha Steinberg USB ASIO',
            isRecording: true,
            limitReached: false,
            driverType: 'asio',
            driverName: 'Yamaha Steinberg USB ASIO',
            bufferSizeFrames: 128,
            estimatedRoundTripMs: 5.3,
            isAsio: true,
          }
        case 'native_audio_stop_recording':
          return {
            wavBase64: base64,
            sampleRate,
            sampleCount: samples.length,
            limitReached: false,
          }
        case 'native_audio_abort_recording':
          abortCount += 1
          return { aborted: true }
        default:
          return {}
      }
    }

    await withMockCapacitor(undefined, async () => {
      await withMockTauri({ core: { invoke } }, async () => {
        const recorder = createMicRecorder({ getAudioContext: () => null })
        const seenLevels: number[] = []
        const unsub = recorder.subscribeLevel((lvl) => seenLevels.push(lvl))

        await recorder.prepare({
          inputDeviceId: 'asio:Yamaha Steinberg USB ASIO',
          inputChannelMode: 'ch2',
          inputGainDb: 3,
          preferredBufferSize: 128,
        })
        recorder.start()
        await new Promise((r) => setTimeout(r, 70))

        const result = await recorder.stop({
          rawStartTick: 0,
          bpm: 120,
          manualOffsetMs: 0,
        })
        unsub()

        assert.deepEqual(startRecordingArgs, {
          inputDeviceId: 'asio:Yamaha Steinberg USB ASIO',
          channelMode: 'ch2',
          inputGainDb: 3,
          preferredBufferSize: 128,
        })
        assert.ok(seenLevels.some((v) => v >= 0.64))
        assert.ok(result !== null)
        assert.equal(result.sampleRate, sampleRate)
        assert.equal(result.byteLength, 44 + samples.length * 2)
        assert.ok(result.peaks.length > 0)
        assert.equal(result.limitReached, false)

        await recorder.prepare({
          inputDeviceId: 'asio:Yamaha Steinberg USB ASIO',
          inputChannelMode: 'ch2',
        })
        recorder.abort()
        assert.equal(abortCount, 1)
      })
    })
  })

  it('calls native_audio_diagnose on Windows, preserves unavailable device flags, and keeps iOS fallback', async () => {
    const diagPayload = {
      generatedAtMs: 1735689600000,
      asioCompiled: true,
      activeStream: { active: false },
      devices: [
        {
          host: 'asio',
          direction: 'input',
          deviceId: 'asio:Focusrite USB ASIO',
          name: 'Focusrite USB ASIO',
          available: false,
          error: 'DeviceNotAvailable',
        },
        {
          host: 'wasapi',
          direction: 'input',
          deviceId: 'wasapi:Microphone',
          name: 'Microphone',
          available: true,
          supportedSampleFormats: ['f32', 'i16'],
        },
      ],
      recentErrors: [{ timestampMs: 1735689590000, source: 'asio_fallback', message: 'ASIO open failed' }],
    }

    const invoke = async (cmd: string) => {
      if (cmd === 'native_audio_diagnose') {
        return diagPayload
      }
      if (cmd === 'native_audio_list_inputs') {
        return {
          inputs: [
            {
              deviceId: 'asio:Focusrite USB ASIO',
              label: '[ASIO] Focusrite USB ASIO (未接続)',
              portType: 'asio',
              driverType: 'asio',
              isAsio: true,
              isUsb: true,
              channels: 0,
              available: false,
              unavailableReason: 'DeviceNotAvailable',
            },
          ],
        }
      }
      return {}
    }

    await withMockCapacitor(undefined, async () => {
      await withMockTauri({ core: { invoke } }, async () => {
        const inputs = await listNativeAudioInputs()
        assert.equal(inputs.length, 1)
        assert.equal(inputs[0].available, false)
        assert.equal(inputs[0].unavailableReason, 'DeviceNotAvailable')

        const diag = await diagnoseNativeAudio()
        assert.deepEqual(diag, diagPayload)
      })

      await withMockTauri(undefined, async () => {
        await assert.rejects(() => diagnoseNativeAudio(), /unavailable/i)
      })
    })

    // iOS Capacitor without native diagnose method falls back cleanly without breaking compatibility
    await withMockCapacitor(
      {
        isNativePlatform: () => true,
        getPlatform: () => 'ios',
        Plugins: {
          NativeAudioInput: {
            async listInputs() {
              return {
                inputs: [{ deviceId: 'usb-1', label: 'iRig', portType: 'USBAudio', channels: 2, isUsb: true }],
              }
            },
            async getInputLevels() {
              return { channelPeaks: [0.1, 0.2], monoPeak: 0.2, channelCount: 2, sampleRate: 48000 }
            },
          },
        },
      },
      async () => {
        const diag = await diagnoseNativeAudio()
        assert.equal(diag.backend, 'ios')
        assert.ok(Array.isArray(diag.inputs))
        assert.equal((diag.inputs as unknown[]).length, 1)
      },
    )
  })

  it('surfaces backend failure details in formatMicErrorNotice', () => {
    const msg = formatMicErrorNotice('入力ストリームの構築にすべて失敗しました: stage(a) fixed(128) failed')
    assert.match(msg, /入力ストリームの構築にすべて失敗しました/)
    assert.match(msg, /stage\(a\) fixed\(128\) failed/)

    const notFound = formatMicErrorNotice('No audio input device found')
    assert.match(notFound, /接続されているマイクデバイスが見つかりません/)
  })

  it('lists native outputs, configures playback output, and pushes raw binary PCM via Tauri invoke', async () => {
    const calls: { readonly cmd: string; readonly arg: unknown }[] = []
    const invoke = async (cmd: string, arg?: unknown) => {
      calls.push({ cmd, arg })
      if (cmd === 'native_audio_list_outputs') {
        return {
          outputs: [
            {
              deviceId: 'asio:Yamaha Steinberg USB ASIO',
              label: '[ASIO] Yamaha Steinberg USB ASIO',
              driverType: 'asio',
              isAsio: true,
              isDefault: false,
              available: true,
              sampleRate: 44100,
              channels: 2,
            },
            {
              deviceId: 'asio:Yamaha Steinberg USB ASIO',
              label: 'Duplicate ignored',
              driverType: 'asio',
              isAsio: true,
              isDefault: false,
              available: true,
              sampleRate: 44100,
              channels: 2,
            },
            {
              deviceId: 'wasapi:Speakers (Realtek)',
              label: '[WASAPI] Speakers (Realtek)',
              driverType: 'wasapi',
              isAsio: false,
              isDefault: true,
              available: true,
              sampleRate: 48000,
              channels: 2,
            },
          ],
        }
      }
      if (cmd === 'native_audio_configure_playback_output') {
        return {
          active: true,
          outputDeviceId: 'wasapi:Speakers (Realtek)',
          outputLabel: '[WASAPI] Speakers (Realtek)',
          driverType: 'wasapi',
          isAsio: false,
          sampleRate: 48000,
          channels: 2,
          playbackSampleRate: 48000,
          resamplingActive: false,
          fellBackToDefault: true,
          outputWarning: 'ASIO 出力を開けなかったため WASAPI 既定出力にフォールバックしました',
        }
      }
      if (cmd === 'native_audio_push_playback_pcm') {
        return {}
      }
      return {}
    }

    await withMockCapacitor(undefined, async () => {
      await withMockTauri({ core: { invoke } }, async () => {
        const outputs = await listNativeAudioOutputs()
        assert.equal(outputs.length, 2)
        assert.equal(outputs[0].deviceId, 'asio:Yamaha Steinberg USB ASIO')
        assert.equal(outputs[0].isAsio, true)
        assert.equal(outputs[0].sampleRate, 44100)
        assert.equal(outputs[1].deviceId, 'wasapi:Speakers (Realtek)')
        assert.equal(outputs[1].isDefault, true)

        const configured = await configureNativePlaybackOutput({
          outputDeviceId: 'wasapi:Speakers (Realtek)',
          playbackSampleRate: 48000,
          preferredBufferSize: 128,
          enabled: true,
        })
        assert.equal(configured.active, true)
        assert.equal(configured.fellBackToDefault, true)
        assert.match(configured.outputWarning ?? '', /フォールバック/)
        assert.deepEqual(calls[1], {
          cmd: 'native_audio_configure_playback_output',
          arg: {
            outputDeviceId: 'wasapi:Speakers (Realtek)',
            playbackSampleRate: 48000,
            preferredBufferSize: 128,
            enabled: true,
          },
        })

        // Push ArrayBuffer directly as raw binary payload
        const rawBuf = new Float32Array([0.25, -0.25, 0.5, -0.5]).buffer
        await pushNativePlaybackPcm(rawBuf)
        assert.equal(calls[2].cmd, 'native_audio_push_playback_pcm')
        assert.equal(calls[2].arg, rawBuf)

        // Sub-view Uint8Array is sliced to exact byteLength before sending
        const parent = new Uint8Array([0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9])
        const sub = parent.subarray(2, 10)
        await pushNativePlaybackPcm(sub)
        assert.equal(calls[3].cmd, 'native_audio_push_playback_pcm')
        assert.ok(calls[3].arg instanceof Uint8Array)
        assert.equal((calls[3].arg as Uint8Array).byteLength, 8)
        assert.equal((calls[3].arg as Uint8Array).byteOffset, 0)
      })

      await withMockTauri(undefined, async () => {
        await assert.rejects(() => listNativeAudioOutputs(), /unavailable/i)
        await assert.rejects(() => configureNativePlaybackOutput({ enabled: true }), /unavailable/i)
        await assert.rejects(() => pushNativePlaybackPcm(new ArrayBuffer(8)), /unavailable/i)
      })
    })
  })

  it('validates nativeOutputBridge silence gate and Windows WebAudioEngine output routing', async () => {
    assert.equal(isPcmChunkAudible(new Float32Array([0, 1e-6, -5e-6])), false)
    assert.equal(isPcmChunkAudible(new Float32Array([0, 0.0001, 0])), true)
    assert.match(buildNativeOutputBridgeWorkletSource(), new RegExp(NATIVE_OUTPUT_BRIDGE_PROCESSOR_NAME))

    const configuredCalls: unknown[] = []
    const invoke = async (cmd: string, args?: unknown) => {
      if (cmd === 'native_audio_configure_playback_output') {
        configuredCalls.push(args)
        return {
          active: true,
          outputDeviceId: 'wasapi:Speakers (Realtek)',
          outputLabel: '[WASAPI] Speakers (Realtek)',
          driverType: 'wasapi',
          isAsio: false,
          sampleRate: 48000,
          channels: 2,
          playbackSampleRate: 48000,
          resamplingActive: false,
          fellBackToDefault: false,
        }
      }
      return {}
    }

    const minimalProject: Project = {
      id: 'proj-test-out',
      title: 'Test',
      bpm: 120,
      timeSignature: { numerator: 4, denominator: 4 },
      loop: { enabled: false, startTick: 0, endTick: 1920 },
      tracks: [],
      isSeedDemo: false,
      forkedFromId: null,
      forkedFromTitle: null,
      forkedAt: null,
      createdAt: 0,
      updatedAt: 0,
    }
    const noopAssetStore: AssetStorePort = {
      getPeaks: async () => ({ status: 'missing', peaks: null }),
      getAudioBuffer: async () => null,
      releaseInactiveBuffers: () => {},
    }

    await withMockCapacitor(undefined, async () => {
      await withMockTauri({ core: { invoke } }, async () => {
        const { audioEngine } = createWebAudioEngine({
          initialProject: minimalProject,
          assetStore: noopAssetStore,
        })
        try {
          assert.equal(audioEngine.supportsOutputDeviceSelection(), true)
          const ok = await audioEngine.setOutputDeviceId('wasapi:Speakers (Realtek)')
          assert.equal(ok, true)
          assert.equal(configuredCalls.length, 1)
          assert.deepEqual(configuredCalls[0], {
            outputDeviceId: 'wasapi:Speakers (Realtek)',
            playbackSampleRate: 48000,
            enabled: true,
          })
        } finally {
          audioEngine.dispose()
        }
      })
    })
  })

  it('pulls raw binary monitor PCM zero-copy via pullNativeMonitorPcm and forwards FX monitor options', async () => {
    const calls: { readonly cmd: string; readonly arg: unknown }[] = []
    const srcFloats = new Float32Array([0.25, -0.5, 0.75, -0.125])
    const alignedCopy = new Uint8Array(srcFloats.buffer.slice(0))
    const unalignedBacking = new Uint8Array(alignedCopy.byteLength + 5)
    unalignedBacking.set(alignedCopy, 1) // odd offset 1 + 4 trailing bytes (2 partial extra)
    const unalignedView = unalignedBacking.subarray(1, 1 + alignedCopy.byteLength + 2)

    let pullMode: 'arraybuffer' | 'uint8-aligned' | 'uint8-unaligned' = 'arraybuffer'
    const invoke = async (cmd: string, arg?: unknown) => {
      calls.push({ cmd, arg })
      if (cmd === 'native_audio_pull_monitor_pcm') {
        if (pullMode === 'arraybuffer') return srcFloats.buffer
        if (pullMode === 'uint8-aligned') return alignedCopy
        return unalignedView
      }
      if (cmd === 'native_audio_start_monitor') {
        return {
          label: '[ASIO] Yamaha Steinberg USB ASIO',
          deviceId: 'asio:Yamaha Steinberg USB ASIO',
          channelCount: 2,
          sampleRate: 44100,
          fellBackToDefault: false,
          outputEnabled: false,
          fxMonitorTap: true,
          driverType: 'asio',
          isAsio: true,
        }
      }
      return {}
    }

    await withMockCapacitor(undefined, async () => {
      await withMockTauri({ core: { invoke } }, async () => {
        // 1. ArrayBuffer zero-copy conversion
        pullMode = 'arraybuffer'
        const pulledAb = await pullNativeMonitorPcm(1024)
        assert.equal(calls[0].cmd, 'native_audio_pull_monitor_pcm')
        assert.deepEqual(calls[0].arg, { maxFrames: 1024 })
        assert.equal(pulledAb.buffer, srcFloats.buffer)
        assert.deepEqual(Array.from(pulledAb), [0.25, -0.5, 0.75, -0.125])

        // 2. Aligned Uint8Array zero-copy conversion
        pullMode = 'uint8-aligned'
        const pulledAligned = await pullNativeMonitorPcm()
        assert.equal(pulledAligned.buffer, alignedCopy.buffer)
        assert.deepEqual(Array.from(pulledAligned), [0.25, -0.5, 0.75, -0.125])

        // 3. Unaligned Uint8Array with trailing partial bytes falls back to safe aligned copy
        pullMode = 'uint8-unaligned'
        const pulledUnaligned = await pullNativeMonitorPcm(512)
        assert.deepEqual(Array.from(pulledUnaligned), [0.25, -0.5, 0.75, -0.125])

        // 4. startNativeMonitor forwards fxMonitorTap & monitorOutputGain
        const started = await startNativeMonitor({
          inputDeviceId: 'asio:Yamaha Steinberg USB ASIO',
          channelMode: 'ch1',
          outputEnabled: false,
          fxMonitorTap: true,
          monitorOutputGain: 0.75,
          scope: 'track',
          preferredBufferSize: 128,
        })
        assert.equal(started.outputEnabled, false)
        assert.equal(started.fxMonitorTap, true)
        assert.deepEqual(calls[3].arg, {
          inputDeviceId: 'asio:Yamaha Steinberg USB ASIO',
          channelMode: 'ch1',
          outputEnabled: false,
          fxMonitorTap: true,
          monitorOutputGain: 0.75,
          scope: 'track',
          preferredBufferSize: 128,
        })
      })

      await withMockTauri(undefined, async () => {
        await assert.rejects(() => pullNativeMonitorPcm(), /unavailable/i)
      })
    })
  })

  it('validates nativeInputBridge worklet resampling, underrun fadeout, pull cadence, and non-overlapping IPC', async () => {
    const source = buildNativeInputBridgeWorkletSource()
    assert.match(source, new RegExp(NATIVE_INPUT_BRIDGE_PROCESSOR_NAME))

    // Evaluate real worklet source in an isolated mock AudioWorkletGlobalScope
    type WorkletInstance = {
      port: {
        onmessage: ((ev: { data: unknown }) => void) | null
        postMessage: (msg: unknown) => void
      }
      process: (inputs: Float32Array[][], outputs: Float32Array[][]) => boolean
    }
    type ProcessorCtor = new (opts?: { processorOptions?: Record<string, unknown> }) => WorkletInstance
    const registered = new Map<string, ProcessorCtor>()
    const postedByWorklet: unknown[] = []
    class MockAudioWorkletProcessor {
      port = {
        onmessage: null as ((ev: { data: unknown }) => void) | null,
        postMessage: (msg: unknown) => {
          postedByWorklet.push(msg)
        },
      }
    }
    const loader = new Function(
      'AudioWorkletProcessor',
      'registerProcessor',
      'sampleRate',
      source,
    )
    loader(
      MockAudioWorkletProcessor,
      (name: string, ctor: ProcessorCtor) => {
        registered.set(name, ctor)
      },
      48000,
    )

    const Ctor = registered.get(NATIVE_INPUT_BRIDGE_PROCESSOR_NAME)
    assert.ok(Ctor, 'processor must register itself')

    // 1. Passthrough (48kHz -> 48kHz) + underrun smooth fadeout + 256-frame pull trigger
    const procPass = new Ctor({ processorOptions: { inputSampleRate: 48000 } })
    const inChunk = new Float32Array(128)
    inChunk.fill(0.5)
    procPass.port.onmessage?.({ data: inChunk.buffer })

    const outBlock1 = new Float32Array(128)
    assert.equal(procPass.process([], [[outBlock1]]), true)
    assert.ok(Math.abs(outBlock1[0] - 0.5) < 1e-6)
    assert.ok(Math.abs(outBlock1[127] - 0.5) < 1e-6)
    assert.equal(postedByWorklet.length, 0) // 128 < 256

    // Second 128 frames: ring is empty -> smooth decay (no hard step to 0) + pull trigger at 256 frames
    const outBlock2 = new Float32Array(128)
    assert.equal(procPass.process([], [[outBlock2]]), true)
    assert.ok(outBlock2[0] > 0.4 && outBlock2[0] < 0.45, `expected smooth fade, got ${outBlock2[0]}`)
    assert.ok(outBlock2[1] < outBlock2[0])
    assert.equal(outBlock2[127], 0)
    assert.equal(NATIVE_INPUT_BRIDGE_PULL_INTERVAL_FRAMES, 256)
    assert.deepEqual(postedByWorklet, [{ type: 'pull' }])

    // Stop message terminates processor cleanly
    procPass.port.onmessage?.({ data: { type: 'stop' } })
    assert.equal(procPass.process([], [[new Float32Array(128)]]), false)

    // 2. Resampling (44.1kHz ASIO -> 48kHz WebAudio): linear interpolation preserves sine energy
    const procResamp = new Ctor({ processorOptions: { inputSampleRate: 44100 } })
    const sine441 = new Float32Array(441)
    for (let i = 0; i < sine441.length; i++) {
      sine441[i] = Math.sin((2 * Math.PI * 440 * i) / 44100) * 0.8
    }
    procResamp.port.onmessage?.({ data: sine441.buffer })
    let resampPeak = 0
    for (let b = 0; b < 3; b++) {
      const out = new Float32Array(128)
      assert.equal(procResamp.process([], [[out]]), true)
      for (let i = 0; i < out.length; i++) {
        assert.ok(Number.isFinite(out[i]))
        resampPeak = Math.max(resampPeak, Math.abs(out[i]))
      }
    }
    assert.ok(resampPeak > 0.75 && resampPeak <= 0.81, `resampPeak=${resampPeak}`)

    // 3. createNativeInputBridge main-thread bridge deduplicates overlapping pulls and transfers ArrayBuffer
    const prevNodeCtor = (globalThis as { AudioWorkletNode?: unknown }).AudioWorkletNode
    const prevCreateObjUrl = URL.createObjectURL
    const prevRevokeObjUrl = URL.revokeObjectURL
    const postedToWorklet: { readonly msg: unknown; readonly transfer?: unknown[] }[] = []
    const portState: { onmessage: ((ev: MessageEvent<unknown>) => void) | null } = {
      onmessage: null,
    }
    let disconnected = false

    class FakeAudioWorkletNode {
      port = {
        get onmessage() {
          return portState.onmessage
        },
        set onmessage(fn: ((ev: MessageEvent<unknown>) => void) | null) {
          portState.onmessage = fn
        },
        postMessage(msg: unknown, transfer?: unknown[]) {
          postedToWorklet.push({ msg, transfer })
        },
      }
      disconnect() {
        disconnected = true
      }
    }

    try {
      ;(globalThis as { AudioWorkletNode?: unknown }).AudioWorkletNode = FakeAudioWorkletNode
      URL.createObjectURL = () => 'blob:mock-native-input-bridge'
      URL.revokeObjectURL = () => {}

      const addModuleCalls: string[] = []
      const fakeCtx = {
        sampleRate: 48000,
        audioWorklet: {
          async addModule(url: string) {
            addModuleCalls.push(url)
          },
        },
      } as unknown as AudioContext

      let pullCalls = 0
      let resolvePull!: (v: Float32Array) => void
      const bridge = await createNativeInputBridge(fakeCtx, {
        inputSampleRate: 44100,
        maxFramesPerPull: 1024,
        pullPcm: () => {
          pullCalls += 1
          return new Promise<Float32Array>((resolve) => {
            resolvePull = resolve
          })
        },
      })
      assert.equal(addModuleCalls.length, 1)

      // Trigger two pull requests back-to-back: second must be ignored while first is in-flight
      portState.onmessage?.({ data: { type: 'pull' } } as MessageEvent<unknown>)
      portState.onmessage?.({ data: { type: 'pull' } } as MessageEvent<unknown>)
      assert.equal(pullCalls, 1)

      const pulledPcm = new Float32Array([0.1, 0.2, 0.3])
      resolvePull(pulledPcm)
      await new Promise((r) => setTimeout(r, 10))
      assert.equal(postedToWorklet.length, 1)
      assert.equal(postedToWorklet[0].msg, pulledPcm.buffer)
      assert.deepEqual(postedToWorklet[0].transfer, [pulledPcm.buffer])

      bridge.setInputSampleRate(48000)
      bridge.reset()
      bridge.dispose()
      assert.equal(disconnected, true)
      assert.deepEqual(postedToWorklet[1].msg, { type: 'sampleRate', sampleRate: 48000 })
      assert.deepEqual(postedToWorklet[2].msg, { type: 'reset' })
      assert.deepEqual(postedToWorklet[3].msg, { type: 'stop' })
    } finally {
      if (prevNodeCtor === undefined) {
        delete (globalThis as { AudioWorkletNode?: unknown }).AudioWorkletNode
      } else {
        ;(globalThis as { AudioWorkletNode?: unknown }).AudioWorkletNode = prevNodeCtor
      }
      URL.createObjectURL = prevCreateObjUrl
      URL.revokeObjectURL = prevRevokeObjUrl
    }
  })

  it('persists nativeMonitorMode (fx default / direct) in audioCalibrationStore', () => {
    const map = new Map<string, string>()
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v)
      },
      removeItem: (k: string) => {
        map.delete(k)
      },
    }

    assert.equal(loadAudioCalibration(storage).nativeMonitorMode, 'fx')
    saveAudioCalibration({ nativeMonitorMode: 'direct' }, storage)
    assert.equal(loadAudioCalibration(storage).nativeMonitorMode, 'direct')
    saveAudioCalibration({ nativeMonitorMode: 'fx' }, storage)
    assert.equal(loadAudioCalibration(storage).nativeMonitorMode, 'fx')

    storage.setItem(
      AUDIO_CALIBRATION_STORAGE_KEY,
      JSON.stringify({ nativeMonitorMode: 'invalid-mode' }),
    )
    assert.equal(loadAudioCalibration(storage).nativeMonitorMode, 'fx')
  })
})
