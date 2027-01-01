import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { classifyMicError, createMicRecorder, formatMicErrorNotice } from '../src/audio/micRecorder.ts'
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
  resetMonitorPullTransportForTest,
  resetPlaybackPushTransportForTest,
  startNativeMonitor,
  startNativeRecording,
  stopNativeMonitor,
  stopNativeRecording,
} from '../src/audio/nativeAudioInput.ts'
import {
  buildNativeInputBridgeWorkletSource,
  createNativeInputBridge,
  NATIVE_INPUT_BRIDGE_MAX_LAG_FRAMES,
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

  it('surfaces backend failure details and classifies AUDCLNT/Japanese errors in classifyMicError & formatMicErrorNotice', () => {
    const msg = formatMicErrorNotice('入力ストリームの構築にすべて失敗しました: stage(a) fixed(128) failed')
    assert.match(msg, /入力ストリームの構築にすべて失敗しました/)
    assert.match(msg, /stage\(a\) fixed\(128\) failed/)

    const notFound = formatMicErrorNotice('No audio input device found')
    assert.match(notFound, /接続されているマイクデバイスが見つかりません/)

    assert.equal(classifyMicError('AUDCLNT_E_DEVICE_IN_USE'), 'not-readable')
    assert.equal(
      classifyMicError(new Error('WASAPI open failed: AUDCLNT_E_DEVICE_IN_USE (0x8889000a)')),
      'not-readable',
    )
    assert.equal(classifyMicError('マイクデバイスが他のアプリで使用中です'), 'not-readable')
    assert.match(formatMicErrorNotice('AUDCLNT_E_DEVICE_IN_USE'), /他のアプリが使用中でないか/)

    assert.equal(classifyMicError('指定された入力デバイスが見つかりません'), 'not-found')
    assert.equal(classifyMicError(new Error('デバイスが見つかりません')), 'not-found')
    assert.match(formatMicErrorNotice('デバイスが見つかりません'), /見つかりません/)

    // Existing AbortError classification must remain intact even if message contains other keywords
    assert.equal(classifyMicError({ name: 'AbortError', message: '見つかりません' }), 'aborted')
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

  it('validates static worklet files match buildNative*BridgeWorkletSource() verbatim', () => {
    const normalize = (s: string) => s.replace(/\r\n/g, '\n').trim()
    const inputStatic = readFileSync(
      new URL('../public/worklets/native-input-bridge-processor.js', import.meta.url),
      'utf8',
    )
    const outputStatic = readFileSync(
      new URL('../public/worklets/native-output-bridge-processor.js', import.meta.url),
      'utf8',
    )
    assert.equal(normalize(inputStatic), normalize(buildNativeInputBridgeWorkletSource()))
    assert.equal(normalize(outputStatic), normalize(buildNativeOutputBridgeWorkletSource()))
  })

  it('validates nativeOutputBridge silence gate, deferred setOutputDeviceId, and concurrent ensureNativeOutputBridge guard', async () => {
    assert.equal(isPcmChunkAudible(new Float32Array([0, 1e-6, -5e-6])), false)
    assert.equal(isPcmChunkAudible(new Float32Array([0, 0.0001, 0])), true)
    assert.match(buildNativeOutputBridgeWorkletSource(), new RegExp(NATIVE_OUTPUT_BRIDGE_PROCESSOR_NAME))

    const configuredCalls: Record<string, unknown>[] = []
    let failFirstConfigure = false
    let gateConfigurePromise: Promise<void> | null = null
    const invoke = async (cmd: string, args?: unknown) => {
      if (cmd === 'native_audio_configure_playback_output') {
        const rec = (args ?? {}) as Record<string, unknown>
        configuredCalls.push(rec)
        if (rec.enabled === true && gateConfigurePromise) {
          await gateConfigurePromise
        }
        if (rec.enabled === true && failFirstConfigure) {
          failFirstConfigure = false
          throw new Error('temporary output device busy')
        }
        return {
          active: rec.enabled !== false,
          outputDeviceId: typeof rec.outputDeviceId === 'string' ? rec.outputDeviceId : 'wasapi:Speakers (Realtek)',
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

    const makeFakeParam = (initial = 0) => ({
      value: initial,
      setValueAtTime(v: number) {
        this.value = v
      },
      linearRampToValueAtTime(v: number) {
        this.value = v
      },
      exponentialRampToValueAtTime(v: number) {
        this.value = v
      },
      cancelScheduledValues() {},
    })
    const makeFakeNode = () => ({
      gain: makeFakeParam(1),
      threshold: makeFakeParam(-1),
      knee: makeFakeParam(6),
      ratio: makeFakeParam(20),
      attack: makeFakeParam(0.003),
      release: makeFakeParam(0.1),
      reduction: 0,
      curve: null as Float32Array | null,
      oversample: 'none',
      connect() {},
      disconnect() {},
    })

    let createdWorkletNodes = 0
    let disposedWorkletNodes = 0
    class FakeAudioWorkletNode {
      port = {
        onmessage: null as ((ev: MessageEvent<unknown>) => void) | null,
        postMessage(msg: unknown) {
          if (msg && typeof msg === 'object' && (msg as { type?: string }).type === 'stop') {
            disposedWorkletNodes += 1
          }
        },
      }
      constructor() {
        createdWorkletNodes += 1
      }
      connect() {}
      disconnect() {}
    }

    class FakeAudioContext {
      sampleRate = 48000
      currentTime = 0
      state: AudioContextState = 'running'
      destination = makeFakeNode()
      audioWorklet = {
        async addModule(_url: string) {},
      }
      createGain() {
        return makeFakeNode()
      }
      createDynamicsCompressor() {
        return makeFakeNode()
      }
      createWaveShaper() {
        return makeFakeNode()
      }
      addEventListener() {}
      removeEventListener() {}
      async resume() {
        this.state = 'running'
      }
      async close() {
        this.state = 'closed'
      }
    }

    const g = globalThis as { AudioContext?: unknown; AudioWorkletNode?: unknown }
    const prevAudioCtx = g.AudioContext
    const prevWorkletNode = g.AudioWorkletNode

    await withMockCapacitor(undefined, async () => {
      await withMockTauri({ core: { invoke } }, async () => {
        try {
          g.AudioContext = FakeAudioContext
          g.AudioWorkletNode = FakeAudioWorkletNode

          // 1. Deferred setOutputDeviceId before AudioContext/bridge exists
          const { audioEngine } = createWebAudioEngine({
            initialProject: minimalProject,
            assetStore: noopAssetStore,
          })
          try {
            assert.equal(audioEngine.supportsOutputDeviceSelection(), true)
            assert.equal(audioEngine.isNativeOutputBridgeActive?.(), false)
            const ok = await audioEngine.setOutputDeviceId('wasapi:Speakers (Realtek)')
            assert.equal(ok, true)
            // Must NOT immediately open native playback output while ctx === null && bridge === null
            assert.equal(configuredCalls.length, 0)

            // Initializing bridge applies the stored outputDeviceId
            const ready = await audioEngine.ensureNativeOutputBridge?.(128)
            assert.equal(ready, true)
            assert.equal(audioEngine.isNativeOutputBridgeActive?.(), true)
            assert.equal(configuredCalls.length, 1)
            assert.equal(configuredCalls[0].outputDeviceId, 'wasapi:Speakers (Realtek)')
            assert.equal(configuredCalls[0].enabled, true)

            // Once bridge is active, setOutputDeviceId forwards immediately
            const ok2 = await audioEngine.setOutputDeviceId('wasapi:Headphones')
            assert.equal(ok2, true)
            assert.equal(configuredCalls.length, 2)
            assert.equal(configuredCalls[1].outputDeviceId, 'wasapi:Headphones')
          } finally {
            audioEngine.dispose()
          }

          // 2. Concurrent ensureNativeOutputBridge retries share one in-flight creation (no duplicate leak)
          configuredCalls.length = 0
          createdWorkletNodes = 0
          disposedWorkletNodes = 0
          failFirstConfigure = true
          const { audioEngine: engine2 } = createWebAudioEngine({
            initialProject: minimalProject,
            assetStore: noopAssetStore,
          })
          try {
            // Trigger AudioContext creation whose initial native bridge attempt fails
            engine2.getAudioContext()
            await engine2.resumeAudio()
            // Wait for initial failed bridge promise to settle
            await new Promise((r) => setTimeout(r, 15))
            assert.equal(engine2.isNativeOutputBridgeActive?.(), false)
            assert.equal(configuredCalls.filter((c) => c.enabled === true).length, 1)

            // Gate the retry configure call so two concurrent callers overlap completely
            let releaseGate!: () => void
            gateConfigurePromise = new Promise<void>((resolve) => {
              releaseGate = resolve
            })
            const p1 = engine2.ensureNativeOutputBridge?.(128)
            const p2 = engine2.ensureNativeOutputBridge?.(128)
            await new Promise((r) => setTimeout(r, 10))
            releaseGate()
            gateConfigurePromise = null

            const [r1, r2] = await Promise.all([p1, p2])
            assert.equal(r1, true)
            assert.equal(r2, true)
            assert.equal(engine2.isNativeOutputBridgeActive?.(), true)
            // Exactly 1 initial (failed) + 1 shared retry = 2 enabled calls total, and 1 worklet node
            assert.equal(configuredCalls.filter((c) => c.enabled === true).length, 2)
            assert.equal(createdWorkletNodes, 1)
            assert.equal(disposedWorkletNodes, 0)
          } finally {
            engine2.dispose()
          }
        } finally {
          gateConfigurePromise = null
          if (prevAudioCtx === undefined) {
            delete g.AudioContext
          } else {
            g.AudioContext = prevAudioCtx
          }
          if (prevWorkletNode === undefined) {
            delete g.AudioWorkletNode
          } else {
            g.AudioWorkletNode = prevWorkletNode
          }
        }
      })
    })
  })

  it('skips stopNativeRecording when start failed and aborts native recording on pagehide with listener cleanup', async () => {
    const calls: string[] = []
    let failStart = true
    const invoke = async (cmd: string) => {
      calls.push(cmd)
      if (cmd === 'native_audio_list_inputs') {
        return {
          inputs: [
            {
              deviceId: 'wasapi:Mic',
              label: '[WASAPI] Mic',
              channels: 1,
              isDefault: true,
              available: true,
            },
          ],
        }
      }
      if (cmd === 'native_audio_start_recording') {
        if (failStart) {
          await new Promise((r) => setTimeout(r, 10))
          throw new Error('AUDCLNT_E_DEVICE_IN_USE')
        }
        return { sampleRate: 48000 }
      }
      if (cmd === 'native_audio_stop_recording') {
        return { wavBase64: '', sampleRate: 48000, sampleCount: 0, limitReached: false }
      }
      if (cmd === 'native_audio_abort_recording') {
        return { aborted: true }
      }
      return {}
    }

    const pagehideListeners = new Set<() => void>()
    const g = globalThis as {
      addEventListener?: (type: string, fn: () => void) => void
      removeEventListener?: (type: string, fn: () => void) => void
    }
    const prevAdd = g.addEventListener
    const prevRemove = g.removeEventListener
    g.addEventListener = (type: string, fn: () => void) => {
      if (type === 'pagehide') pagehideListeners.add(fn)
    }
    g.removeEventListener = (type: string, fn: () => void) => {
      if (type === 'pagehide') pagehideListeners.delete(fn)
    }

    try {
      await withMockCapacitor(undefined, async () => {
        await withMockTauri({ core: { invoke } }, async () => {
          // 1. start() fails asynchronously while stop() awaits pendingStart -> must NOT call stopNativeRecording
          const recorder = createMicRecorder({ getAudioContext: () => null })
          let capturedErr: unknown = null
          recorder.setOnError((err) => {
            capturedErr = err
          })
          await recorder.prepare({ inputDeviceId: 'wasapi:Mic' })
          recorder.start()
          const result = await recorder.stop()
          assert.equal(result, null)
          assert.ok(capturedErr !== null)
          assert.equal(calls.includes('native_audio_stop_recording'), false)
          assert.equal(pagehideListeners.size, 0)

          // 2. Active native recording aborts on pagehide and cleans up listener on abort/stop
          calls.length = 0
          failStart = false
          await recorder.prepare({ inputDeviceId: 'wasapi:Mic' })
          recorder.start()
          assert.equal(pagehideListeners.size, 1)
          for (const listener of Array.from(pagehideListeners)) {
            listener()
          }
          assert.equal(calls.includes('native_audio_abort_recording'), true)
          assert.equal(pagehideListeners.size, 0)

          // Subsequent abort cleans up cleanly without leaking listeners
          calls.length = 0
          await recorder.prepare({ inputDeviceId: 'wasapi:Mic' })
          recorder.start()
          assert.equal(pagehideListeners.size, 1)
          recorder.abort()
          assert.equal(pagehideListeners.size, 0)
        })
      })
    } finally {
      if (prevAdd === undefined) {
        delete g.addEventListener
      } else {
        g.addEventListener = prevAdd
      }
      if (prevRemove === undefined) {
        delete g.removeEventListener
      } else {
        g.removeEventListener = prevRemove
      }
    }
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

    // 2b. Resampling underrun decays both _prev and _curr smoothly to 0 without DC step
    for (const inSr of [44100, 96000]) {
      const procDecay = new Ctor({ processorOptions: { inputSampleRate: inSr } })
      const seed = new Float32Array([0.8, 0.8])
      procDecay.port.onmessage?.({ data: seed.buffer })
      const outDecay = new Float32Array(256)
      assert.equal(procDecay.process([], [[outDecay]]), true)
      assert.ok(Math.abs(outDecay[0] - 0.8) < 1e-5)
      let prev = outDecay[0]
      for (let i = 1; i < outDecay.length; i++) {
        assert.ok(outDecay[i] >= -1e-6 && outDecay[i] <= prev + 1e-6)
        prev = outDecay[i]
      }
      assert.equal(outDecay[255], 0, `expected smooth decay to 0 for inputSampleRate=${inSr}`)
    }

    // 3. createNativeInputBridge main-thread bridge deduplicates overlapping pulls and transfers ArrayBuffer
    const prevNodeCtor = (globalThis as { AudioWorkletNode?: unknown }).AudioWorkletNode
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

  it('switches pullNativeMonitorPcm to compact base64 JSON on Tauri postMessage fallback and shares playback fallback state', async () => {
    resetPlaybackPushTransportForTest()
    resetMonitorPullTransportForTest()

    const srcFloats = new Float32Array([0.5, -0.25, 0.125, -0.75])
    const srcBytes = new Uint8Array(srcFloats.buffer)
    const srcBase64 = Buffer.from(srcBytes).toString('base64')
    const calls: { readonly cmd: string; readonly arg: unknown }[] = []

    const invoke = async (cmd: string, arg?: unknown) => {
      calls.push({ cmd, arg })
      if (cmd === 'native_audio_pull_monitor_pcm') {
        const obj = arg as { readonly encoding?: string } | undefined
        if (obj?.encoding === 'base64') {
          return { pcmBase64: srcBase64 }
        }
        // Simulate Tauri 2.13.1 postMessage fallback serializing InvokeResponseBody::Raw as number[]
        return Array.from(srcBytes)
      }
      if (cmd === 'native_audio_push_playback_pcm') {
        if (arg instanceof ArrayBuffer || arg instanceof Uint8Array) {
          throw new Error('Expected raw binary interleaved f32 PCM payload')
        }
        return undefined
      }
      return {}
    }

    try {
      await withMockCapacitor(undefined, async () => {
        await withMockTauri({ core: { invoke } }, async () => {
          // 1. First pull receives number[] from postMessage fallback -> parses and upgrades transport to base64
          const first = await pullNativeMonitorPcm(1024)
          assert.deepEqual(Array.from(first), [0.5, -0.25, 0.125, -0.75])
          assert.deepEqual(calls[0].arg, { maxFrames: 1024 })

          // 2. Second pull automatically requests encoding: 'base64' and decodes { pcmBase64 }
          const second = await pullNativeMonitorPcm(2048)
          assert.deepEqual(Array.from(second), [0.5, -0.25, 0.125, -0.75])
          assert.deepEqual(calls[1].arg, { maxFrames: 2048, encoding: 'base64' })

          // 3. After reset, playback push hitting postMessage fallback immediately switches pull to base64 on call #1
          resetPlaybackPushTransportForTest()
          calls.length = 0
          await pushNativePlaybackPcm(new Float32Array([0.1, -0.1]).buffer)
          const afterPush = await pullNativeMonitorPcm(1024)
          assert.deepEqual(Array.from(afterPush), [0.5, -0.25, 0.125, -0.75])
          const pullCall = calls.find((c) => c.cmd === 'native_audio_pull_monitor_pcm')
          assert.deepEqual(pullCall?.arg, { maxFrames: 1024, encoding: 'base64' })
        })
      })
    } finally {
      resetPlaybackPushTransportForTest()
      resetMonitorPullTransportForTest()
    }
  })

  it('preserves 1024-frame ASIO bursts in NativeInputBridgeProcessor and logs first pull error once', async () => {
    assert.equal(NATIVE_INPUT_BRIDGE_MAX_LAG_FRAMES, 2048)

    // Verify worklet holds a 256-sample residual + 1024-frame ASIO burst (1280 <= 2048) without dropping
    const source = buildNativeInputBridgeWorkletSource()
    type WorkletInstance = {
      port: {
        onmessage: ((ev: { data: unknown }) => void) | null
        postMessage: (msg: unknown) => void
      }
      process: (inputs: Float32Array[][], outputs: Float32Array[][]) => boolean
    }
    type ProcessorCtor = new (opts?: { processorOptions?: Record<string, unknown> }) => WorkletInstance
    const registered = new Map<string, ProcessorCtor>()
    class MockAudioWorkletProcessor {
      port = {
        onmessage: null as ((ev: { data: unknown }) => void) | null,
        postMessage: () => {},
      }
    }
    new Function('AudioWorkletProcessor', 'registerProcessor', 'sampleRate', source)(
      MockAudioWorkletProcessor,
      (name: string, ctor: ProcessorCtor) => registered.set(name, ctor),
      48000,
    )
    const Ctor = registered.get(NATIVE_INPUT_BRIDGE_PROCESSOR_NAME)!
    const proc = new Ctor({ processorOptions: { inputSampleRate: 48000 } })

    const residual = new Float32Array(256)
    residual.fill(0.25)
    proc.port.onmessage?.({ data: residual.buffer })

    const asioBurst = new Float32Array(1024)
    asioBurst.fill(0.75)
    proc.port.onmessage?.({ data: asioBurst.buffer })

    // First 256 frames must still be 0.25 (not truncated by 1024-frame burst!)
    const out1 = new Float32Array(128)
    proc.process([], [[out1]])
    assert.ok(Math.abs(out1[0] - 0.25) < 1e-6)
    const out2 = new Float32Array(128)
    proc.process([], [[out2]])
    assert.ok(Math.abs(out2[127] - 0.25) < 1e-6)
    // Next frame transitions cleanly to the 1024-frame ASIO burst (0.75)
    const out3 = new Float32Array(128)
    proc.process([], [[out3]])
    assert.ok(Math.abs(out3[0] - 0.75) < 1e-6)

    // Verify createNativeInputBridge warns once on IPC pull errors instead of swallowing silently
    const prevNodeCtor = (globalThis as { AudioWorkletNode?: unknown }).AudioWorkletNode
    const prevWarn = console.warn
    const warnings: unknown[][] = []
    const portState: { onmessage: ((ev: MessageEvent<unknown>) => void) | null } = { onmessage: null }
    class FakeAudioWorkletNode {
      port = {
        get onmessage() {
          return portState.onmessage
        },
        set onmessage(fn: ((ev: MessageEvent<unknown>) => void) | null) {
          portState.onmessage = fn
        },
        postMessage() {},
      }
      disconnect() {}
    }
    try {
      ;(globalThis as { AudioWorkletNode?: unknown }).AudioWorkletNode = FakeAudioWorkletNode
      console.warn = (...args: unknown[]) => {
        warnings.push(args)
      }
      const fakeCtx = {
        sampleRate: 48000,
        audioWorklet: { async addModule() {} },
      } as unknown as AudioContext
      const bridge = await createNativeInputBridge(fakeCtx, {
        pullPcm: async () => {
          throw new Error('IPC pull boom')
        },
      })
      portState.onmessage?.({ data: { type: 'pull' } } as MessageEvent<unknown>)
      await new Promise((r) => setTimeout(r, 10))
      portState.onmessage?.({ data: { type: 'pull' } } as MessageEvent<unknown>)
      await new Promise((r) => setTimeout(r, 10))
      assert.equal(warnings.length, 1)
      assert.equal((warnings[0][1] as { event?: string })?.event, 'native-input-pull-failed')
      bridge.dispose()
    } finally {
      console.warn = prevWarn
      if (prevNodeCtor === undefined) {
        delete (globalThis as { AudioWorkletNode?: unknown }).AudioWorkletNode
      } else {
        ;(globalThis as { AudioWorkletNode?: unknown }).AudioWorkletNode = prevNodeCtor
      }
    }
  })

  it('resumes suspended AudioContext on setMonitorInputNode and preserves routing across syncProject', async () => {
    let resumeCalls = 0
    const connections = new Map<unknown, Set<unknown>>()
    const makeNode = (kind: string) => {
      const param = () => ({
        value: 1,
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
      })
      const node = {
        kind,
        gain: param(),
        pan: param(),
        frequency: param(),
        Q: param(),
        threshold: param(),
        knee: param(),
        ratio: param(),
        attack: param(),
        release: param(),
        reduction: 0,
        curve: null as Float32Array | null,
        oversample: 'none',
        type: 'peaking',
        channelCount: 2,
        channelCountMode: 'max',
        channelInterpretation: 'speakers',
        connect(dest: unknown) {
          let set = connections.get(node)
          if (!set) {
            set = new Set()
            connections.set(node, set)
          }
          set.add(dest)
          return dest
        },
        disconnect(dest?: unknown) {
          if (dest !== undefined) {
            connections.get(node)?.delete(dest)
          } else {
            connections.get(node)?.clear()
          }
        },
      }
      return node
    }

    class SuspendedFakeAudioContext {
      sampleRate = 48000
      currentTime = 0
      state: AudioContextState = 'suspended'
      destination = makeNode('destination')
      createGain() {
        return makeNode('gain')
      }
      createStereoPanner() {
        return makeNode('panner')
      }
      createBiquadFilter() {
        return makeNode('biquad')
      }
      createDynamicsCompressor() {
        return makeNode('comp')
      }
      createWaveShaper() {
        return makeNode('shaper')
      }
      addEventListener() {}
      removeEventListener() {}
      async resume() {
        resumeCalls += 1
        this.state = 'running'
      }
      async close() {
        this.state = 'closed'
      }
    }

    const baseProject: Project = {
      id: 'proj-fx-monitor',
      title: 'FX Monitor Test',
      bpm: 120,
      timeSignature: { numerator: 4, denominator: 4 },
      loop: { enabled: false, startTick: 0, endTick: 3840 },
      isSeedDemo: false,
      forkedFromId: null,
      forkedFromTitle: null,
      forkedAt: null,
      tracks: [
        {
          id: 'trk-guitar',
          name: 'Guitar',
          kind: 'audio',
          color: '#f97316',
          volume: 0.85,
          pan: 0,
          muted: false,
          solo: false,
          armed: true,
          monitorEnabled: true,
          fx: {
            fxEnabled: true,
            autoPitchEnabled: false,
            amp: {
              enabled: true,
              ampModel: 'british_plexi',
              drive: 60,
              tone: 60,
              toneHz: 3500,
              cabSimEnabled: false,
              cabinetModel: '4x12_v30',
              bassDb: 0,
              midDb: 0,
              trebleDb: 0,
              outputGainDb: 0,
              mix: 100,
            },
          },
          clips: [],
        },
      ],
      createdAt: 0,
      updatedAt: 0,
    }
    const noopAssetStore: AssetStorePort = {
      getPeaks: async () => ({ status: 'missing', peaks: null }),
      getAudioBuffer: async () => null,
      releaseInactiveBuffers: () => {},
    }

    const g = globalThis as { AudioContext?: unknown }
    const prevAudioCtx = g.AudioContext
    await withMockCapacitor(undefined, async () => {
      await withMockTauri(undefined, async () => {
        try {
          g.AudioContext = SuspendedFakeAudioContext
          const { audioEngine } = createWebAudioEngine({
            initialProject: baseProject,
            assetStore: noopAssetStore,
          })
          try {
            const bridgeNode = makeNode('worklet') as unknown as AudioNode
            const ok = audioEngine.setMonitorInputNode?.(['trk-guitar'], bridgeNode)
            assert.equal(ok, true)
            assert.equal(resumeCalls, 1)
            const monitorGains = Array.from(connections.get(bridgeNode) ?? [])
            assert.equal(monitorGains.length, 1)
            const fxInputsBefore = Array.from(connections.get(monitorGains[0]) ?? [])
            assert.equal(fxInputsBefore.length, 1)

            // Updating track volume & FX via syncProject must keep bridgeNode -> monitorExternalGain -> bus.fxInput intact
            audioEngine.syncProject({
              ...baseProject,
              tracks: [
                {
                  ...baseProject.tracks[0],
                  volume: 0.65,
                  fx: {
                    ...baseProject.tracks[0].fx,
                    eq: {
                      enabled: true,
                      lowDb: 2,
                      lowHz: 120,
                      midDb: 1,
                      midHz: 1000,
                      midQ: 1,
                      highDb: 2,
                      highHz: 6000,
                      hpfEnabled: false,
                      hpfHz: 80,
                      lpfEnabled: false,
                      lpfHz: 12000,
                    },
                  },
                },
              ],
            })
            assert.equal(connections.get(bridgeNode)?.has(monitorGains[0]), true)
            assert.equal(connections.get(monitorGains[0])?.has(fxInputsBefore[0]), true)
          } finally {
            audioEngine.dispose()
          }
        } finally {
          if (prevAudioCtx === undefined) {
            delete g.AudioContext
          } else {
            g.AudioContext = prevAudioCtx
          }
        }
      })
    })
  })
})
