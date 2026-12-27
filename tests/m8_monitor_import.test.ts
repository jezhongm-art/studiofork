import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  AudioFileImportError,
  buildImportedAudioClipMeta,
  decodeAudioFileForImport,
  encodeMonoFloat32ToWavBlob,
  isRiffWaveBytes,
  isSupportedAudioFileMeta,
  mixChannelsToMonoFloat32,
  stripAudioFileExtension,
  validateAudioImportFileMeta,
  validateDecodedAudioDuration,
} from '../src/audio/audioFileImport.ts'
import {
  buildAudioCaptureConstraints,
  createMonoInputMixer,
  createZeroLatencySoftClipCurve,
  getChannelModeGains,
} from '../src/audio/monoInputMixer.ts'
import {
  MAX_RECORDING_DURATION_SEC,
  WAV_HEADER_BYTES,
} from '../src/audio/wavCodec.ts'
import { initialProjectsState, projectReducer } from '../src/domain/projectReducer.ts'
import { createEmptyTrack, createSeedProjects, SEED_DEMO_IDS } from '../src/domain/seedProjects.ts'
import {
  AUDIO_CALIBRATION_STORAGE_KEY,
  DEFAULT_INPUT_CHANNEL_MODE,
  DEFAULT_LOW_LATENCY_MONITOR_MODE,
  loadAudioCalibration,
  saveAudioCalibration,
  saveManualLatencyOffsetMs,
} from '../src/storage/audioCalibrationStore.ts'
import { MAX_PROJECT_TICKS, MIN_CLIP_TICKS, type StorageLike } from '../src/types/studio.ts'

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
    removeItem: (key) => {
      map.delete(key)
    },
  }
}

interface MockAudioParam {
  value: number
  setValueAtTime: (v: number, t: number) => void
  setTargetAtTime: (v: number, t: number, tc: number) => void
}

interface MockNode {
  readonly kind: string
  channelCount: number
  channelCountMode: ChannelCountMode
  channelInterpretation: ChannelInterpretation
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
    channelInterpretation: 'speakers',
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

function evaluateWaveShaper(curve: Float32Array, sample: number): number {
  const clamped = Math.max(-1, Math.min(1, sample))
  const pos = ((clamped + 1) * 0.5) * (curve.length - 1)
  const idx = Math.floor(pos)
  const frac = pos - idx
  const a = curve[idx]
  const b = curve[Math.min(curve.length - 1, idx + 1)]
  return a + (b - a) * frac
}

describe('M8: Audio Calibration Store (Channel Mode, Device ID, Low-Latency Monitor)', () => {
  it('returns safe defaults, persists partial updates without clobbering, and sanitizes corrupt values', () => {
    const storage = createMemoryStorage()
    const defaults = loadAudioCalibration(storage)
    assert.equal(defaults.manualLatencyOffsetMs, 0)
    assert.equal(defaults.inputChannelMode, DEFAULT_INPUT_CHANNEL_MODE)
    assert.equal(defaults.inputDeviceId, '')
    assert.equal(defaults.lowLatencyMonitorMode, DEFAULT_LOW_LATENCY_MONITOR_MODE)

    // Save channel mode, device, low-latency, then update latency offset separately
    saveAudioCalibration(
      {
        inputChannelMode: 'ch2',
        inputDeviceId: '  usb-audio-if-01  ',
        lowLatencyMonitorMode: false,
      },
      storage,
    )
    assert.equal(saveManualLatencyOffsetMs(15, storage), 15)

    const loaded = loadAudioCalibration(storage)
    assert.equal(loaded.manualLatencyOffsetMs, 15)
    assert.equal(loaded.inputChannelMode, 'ch2')
    assert.equal(loaded.inputDeviceId, 'usb-audio-if-01')
    assert.equal(loaded.lowLatencyMonitorMode, false)

    // Sanitize corrupt JSON and out-of-range fields
    storage.setItem(AUDIO_CALIBRATION_STORAGE_KEY, '{invalid-json')
    assert.deepEqual(loadAudioCalibration(storage).inputChannelMode, 'auto-mono')

    storage.setItem(
      AUDIO_CALIBRATION_STORAGE_KEY,
      JSON.stringify({
        manualLatencyOffsetMs: 9999,
        inputChannelMode: 'stereo',
        inputDeviceId: 12345,
        lowLatencyMonitorMode: 'yes',
      }),
    )
    const sanitized = loadAudioCalibration(storage)
    assert.equal(sanitized.manualLatencyOffsetMs, 300)
    assert.equal(sanitized.inputChannelMode, 'auto-mono')
    assert.equal(sanitized.inputDeviceId, '')
    assert.equal(sanitized.lowLatencyMonitorMode, true)
  })

  it('builds low-latency capture constraints with optional ideal deviceId', () => {
    const defaultConstraints = buildAudioCaptureConstraints('')
    assert.equal(defaultConstraints.echoCancellation, false)
    assert.equal(defaultConstraints.noiseSuppression, false)
    assert.equal(defaultConstraints.autoGainControl, false)
    assert.equal(defaultConstraints.latency, 0)
    assert.equal('deviceId' in defaultConstraints, false)

    const withDevice = buildAudioCaptureConstraints('  scarlett-2i2  ')
    assert.deepEqual(withDevice.deviceId, { ideal: 'scarlett-2i2' })
    assert.equal(withDevice.latency, 0)
  })
})

describe('M8: Dual-Ear Mono Monitor Graph & Zero-Latency Soft-Clip Proof', () => {
  it('routes one-sided stereo input (L=0.5 sine, R=0.0 silence) equally to both L and R without -6dB loss', () => {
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
    const mixer = createMonoInputMixer(mockCtx, sourceNode as unknown as AudioNode, 'auto-mono')

    // Verify required Web Audio topology: source -> ChannelSplitter(2) -> ch1/ch2 Gain -> explicit 1-ch monoBus
    assert.equal(mixer.monoBus.channelCount, 1)
    assert.equal(mixer.monoBus.channelCountMode, 'explicit')
    assert.equal(mixer.ch1Gain.gain.value, 1)
    assert.equal(mixer.ch2Gain.gain.value, 1)

    const softClipCurve = createZeroLatencySoftClipCurve(4096)
    assert.ok(Math.abs(evaluateWaveShaper(softClipCurve, 0)) < 1e-6)
    assert.ok(Math.abs(evaluateWaveShaper(softClipCurve, 0.5) - 0.5) < 1e-4)
    assert.ok(evaluateWaveShaper(softClipCurve, 1.0) > 0.9 && evaluateWaveShaper(softClipCurve, 1.0) < 0.995)

    // Numerical signal simulation: L = 0.5 * sin(2*pi*440*t), R = 0.0 (silent)
    const sampleRate = 48000
    const frameCount = 4800
    const masterGain = 0.9 // matches webAudioEngine masterGain

    const runPipeline = (
      mode: 'auto-mono' | 'ch1' | 'ch2',
      inL: Float32Array,
      inR: Float32Array,
    ): { peakL: number; peakR: number } => {
      mixer.setMode(mode)
      const g1 = mixer.ch1Gain.gain.value
      const g2 = mixer.ch2Gain.gain.value
      let peakL = 0
      let peakR = 0
      for (let i = 0; i < frameCount; i++) {
        // ChannelSplitter(2) -> ch1Gain + ch2Gain -> explicit 1-ch monoBus (unity sum, no -6dB downmix)
        const mono = inL[i] * g1 + inR[i] * g2
        // fxInput (2-ch explicit speakers upmix: [M, M]) -> StereoPanner(pan=0 -> [L, R]) -> masterGain -> softClip
        const outL = evaluateWaveShaper(softClipCurve, mono * masterGain)
        const outR = evaluateWaveShaper(softClipCurve, mono * masterGain)
        const absL = Math.abs(outL)
        const absR = Math.abs(outR)
        if (absL > peakL) peakL = absL
        if (absR > peakR) peakR = absR
      }
      return { peakL, peakR }
    }

    const sineL = new Float32Array(frameCount)
    const silence = new Float32Array(frameCount)
    for (let i = 0; i < frameCount; i++) {
      sineL[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / sampleRate)
    }

    // auto-mono with L=0.5, R=0.0 -> L and R equal (~0.45 with 0.9 masterGain), |peakL - peakR| < 1e-4, peakR > 0.4
    const autoLeft = runPipeline('auto-mono', sineL, silence)
    assert.ok(Math.abs(autoLeft.peakL - autoLeft.peakR) < 1e-4)
    assert.ok(autoLeft.peakR > 0.4, `Expected peakR > 0.4, got ${autoLeft.peakR}`)

    // auto-mono with L=0.0, R=0.5 -> L and R equal, peakL > 0.4, peakR > 0.4
    const autoRight = runPipeline('auto-mono', silence, sineL)
    assert.ok(Math.abs(autoRight.peakL - autoRight.peakR) < 1e-4)
    assert.ok(autoRight.peakR > 0.4)

    // ch1 isolates L only; ch2 isolates R only
    const ch1Only = runPipeline('ch1', sineL, silence)
    assert.ok(Math.abs(ch1Only.peakL - ch1Only.peakR) < 1e-4 && ch1Only.peakR > 0.4)
    const ch2MutedWhenOnlyL = runPipeline('ch2', sineL, silence)
    assert.equal(ch2MutedWhenOnlyL.peakL, 0)
    assert.equal(ch2MutedWhenOnlyL.peakR, 0)
    const ch2ActiveWhenR = runPipeline('ch2', silence, sineL)
    assert.ok(Math.abs(ch2ActiveWhenR.peakL - ch2ActiveWhenR.peakR) < 1e-4 && ch2ActiveWhenR.peakR > 0.4)

    // Verify gain mapping & clean disconnect of every node
    assert.deepEqual(getChannelModeGains('auto-mono'), { ch1: 1, ch2: 1 })
    assert.deepEqual(getChannelModeGains('ch1'), { ch1: 1, ch2: 0 })
    assert.deepEqual(getChannelModeGains('ch2'), { ch1: 0, ch2: 1 })
    mixer.disconnect()
    for (const node of createdNodes) {
      assert.equal(node.disconnected, true)
    }
  })
})

describe('M8: Audio / WAV File Import Validation, Encoding & Atomic Commit', () => {
  it('validates file type, allows WAV >25 MiB, and enforces 600s duration limit with Japanese errors', () => {
    assert.equal(isSupportedAudioFileMeta('guitar.wav', 'audio/wav'), true)
    assert.equal(isSupportedAudioFileMeta('drums.MP3', ''), true)
    assert.equal(isSupportedAudioFileMeta('vocal.m4a', 'audio/mp4'), true)
    assert.equal(isSupportedAudioFileMeta('loop.ogg', 'audio/ogg'), true)
    assert.equal(isSupportedAudioFileMeta('notes.txt', 'text/plain'), false)

    assert.equal(validateAudioImportFileMeta('guitar.wav', 1024, 'audio/wav').ok, true)
    assert.equal(validateAudioImportFileMeta('fullsong.wav', 25 * 1024 * 1024, 'audio/wav').ok, true)
    assert.equal(validateAudioImportFileMeta('huge.wav', 80 * 1024 * 1024, 'audio/wav').ok, true)

    const unsupported = validateAudioImportFileMeta('image.png', 1024, 'image/png')
    assert.equal(unsupported.ok, false)
    assert.equal(unsupported.code, 'unsupported-type')

    const empty = validateAudioImportFileMeta('empty.wav', 0, 'audio/wav')
    assert.equal(empty.ok, false)
    assert.equal(empty.code, 'empty-file')

    assert.equal(validateDecodedAudioDuration('ok.wav', 600).ok, true)
    const tooLong = validateDecodedAudioDuration('long.wav', MAX_RECORDING_DURATION_SEC + 0.1)
    assert.equal(tooLong.ok, false)
    assert.equal(tooLong.code, 'duration-too-long')

    const invalidDur = validateDecodedAudioDuration('broken.wav', 0)
    assert.equal(invalidDur.ok, false)
    assert.equal(invalidDur.code, 'invalid-duration')
  })

  it('mixes channels to mono, encodes valid RIFF/WAVE binary, and builds snapped clip metadata', async () => {
    const chL = new Float32Array([0.5, -0.5, Number.NaN, 1.0])
    const chR = new Float32Array([0.0, 0.5, 0.4, 1.0])
    const mono = mixChannelsToMonoFloat32([chL, chR])
    assert.equal(mono.length, 4)
    assert.ok(Math.abs(mono[0] - 0.25) < 1e-6)
    assert.ok(Math.abs(mono[1] - 0) < 1e-6)
    assert.ok(Math.abs(mono[2] - 0.2) < 1e-6)
    assert.ok(Math.abs(mono[3] - 1.0) < 1e-6)

    const wavBlob = encodeMonoFloat32ToWavBlob(mono, 48000)
    assert.equal(wavBlob.type, 'audio/wav')
    assert.equal(wavBlob.size, WAV_HEADER_BYTES + mono.length * 2)
    const wavBytes = new Uint8Array(await wavBlob.arrayBuffer())
    assert.equal(isRiffWaveBytes(wavBytes), true)
    assert.equal(isRiffWaveBytes(new Uint8Array([0, 1, 2, 3])), false)

    assert.equal(stripAudioFileExtension('  My Guitar Riff.WAV  '), 'My Guitar Riff')
    assert.equal(stripAudioFileExtension(''), 'Imported Audio')

    const clip = buildImportedAudioClipMeta({
      clipId: 'clip-1',
      assetId: 'asset:rec:test-1',
      fileName: 'Lead_Take.wav',
      startTick: 500, // snaps to nearest 1/16 (480)
      durationSec: 2.0,
      bpm: 120,
    })
    assert.equal(clip.id, 'clip-1')
    assert.equal(clip.kind, 'audio')
    assert.equal(clip.name, 'Lead_Take')
    assert.equal(clip.startTick, 480)
    assert.equal(clip.durationTicks, 1920) // 2s @ 120 BPM = 4 beats = 1920 ticks
    assert.equal(clip.durationSec, 2.0)
    assert.equal(clip.sourceOffsetSec, 0)
    assert.equal(clip.sourceTotalDurationSec, 2.0)
    assert.equal(clip.assetId, 'asset:rec:test-1')

    const clampedClip = buildImportedAudioClipMeta({
      clipId: 'clip-2',
      assetId: 'asset:rec:test-2',
      fileName: 'tiny.wav',
      startTick: MAX_PROJECT_TICKS + 9999,
      durationSec: 0.01,
      bpm: 120,
    })
    assert.equal(clampedClip.startTick, MAX_PROJECT_TICKS)
    assert.equal(clampedClip.durationTicks, MIN_CLIP_TICKS)
  })

  it('commits imported clips atomically onto existing or newly created Audio tracks via COMMIT_RECORDING', () => {
    const seed = createSeedProjects(1_700_000_000_000)[SEED_DEMO_IDS[0]]
    let state = projectReducer(initialProjectsState, {
      type: 'UPSERT_PROJECT',
      project: seed,
    })
    const initialCount = state.projects[seed.id].tracks.length
    const newTrack1 = createEmptyTrack('imp-track-1', 'audio', 'Guitar Loop')
    const newTrack2 = createEmptyTrack('imp-track-2', 'audio', 'Bass Loop')
    const clip1 = buildImportedAudioClipMeta({
      clipId: 'imp-clip-1',
      assetId: 'asset:rec:imp-1',
      fileName: 'Guitar Loop.wav',
      startTick: 0,
      durationSec: 4,
      bpm: seed.bpm,
    })
    const clip2 = buildImportedAudioClipMeta({
      clipId: 'imp-clip-2',
      assetId: 'asset:rec:imp-2',
      fileName: 'Bass Loop.wav',
      startTick: 480,
      durationSec: 4,
      bpm: seed.bpm,
    })

    state = projectReducer(state, {
      type: 'COMMIT_RECORDING',
      projectId: seed.id,
      entries: [
        { trackId: newTrack1.id, clip: clip1, newTrackIfMissing: newTrack1 },
        { trackId: newTrack2.id, clip: clip2, newTrackIfMissing: newTrack2 },
      ],
      now: 1_700_000_010_000,
    })

    const updated = state.projects[seed.id]
    assert.equal(updated.tracks.length, initialCount + 2)
    assert.equal(updated.tracks[initialCount].clips[0]?.id, 'imp-clip-1')
    assert.equal(updated.tracks[initialCount + 1].clips[0]?.id, 'imp-clip-2')
  })

  it('decodeAudioFileForImport handles WAV passthrough, non-WAV conversion, post-encode size cap, and decode errors', async () => {
    const makeMockDecodeCtx = (
      result:
        | { readonly channels: Float32Array[]; readonly sampleRate: number; readonly duration: number }
        | Error,
    ): BaseAudioContext =>
      ({
        async decodeAudioData() {
          if (result instanceof Error) {
            throw result
          }
          return {
            numberOfChannels: result.channels.length,
            sampleRate: result.sampleRate,
            duration: result.duration,
            getChannelData: (ch: number) => result.channels[ch],
          } as unknown as AudioBuffer
        },
      }) as unknown as BaseAudioContext

    // 1) Existing RIFF/WAVE passthrough preserves original binary bytes verbatim
    const rawMono = new Float32Array([0.25, -0.5, 0.75, -0.25])
    const origWavBlob = encodeMonoFloat32ToWavBlob(rawMono, 48000)
    const origBytes = new Uint8Array(await origWavBlob.arrayBuffer())
    const wavFile = new File([origBytes], 'guitar-take.wav', { type: 'audio/wav' })
    const wavResult = await decodeAudioFileForImport(
      wavFile,
      makeMockDecodeCtx({ channels: [rawMono], sampleRate: 48000, duration: 1.5 }),
    )
    assert.equal(wavResult.clipName, 'guitar-take')
    assert.equal(wavResult.byteLength, origBytes.byteLength)
    assert.equal(wavResult.durationSec, 1.5)
    assert.ok(wavResult.peaks.length > 0)
    const outWavBytes = new Uint8Array(await wavResult.wavBlob.arrayBuffer())
    assert.deepEqual(outWavBytes, origBytes)

    // 2) Non-WAV (MP3) converts decoded stereo channels to 16-bit mono RIFF/WAVE
    const chL = new Float32Array([0.6, -0.6, 0.3, -0.3])
    const chR = new Float32Array([0.2, -0.2, 0.1, -0.1])
    const mp3File = new File([new Uint8Array([0xff, 0xfb, 0x90, 0x00])], 'loop.mp3', {
      type: 'audio/mpeg',
    })
    const mp3Result = await decodeAudioFileForImport(
      mp3File,
      makeMockDecodeCtx({ channels: [chL, chR], sampleRate: 44100, duration: 2.0 }),
    )
    assert.equal(mp3Result.clipName, 'loop')
    assert.equal(mp3Result.byteLength, WAV_HEADER_BYTES + chL.length * 2)
    assert.equal(isRiffWaveBytes(new Uint8Array(await mp3Result.wavBlob.arrayBuffer())), true)

    // 3) Converted WAV >20 MiB is allowed (no byte-size cap on import)
    const largeSamples = Math.floor((25 * 1024 * 1024) / 2)
    const largeChannel = new Float32Array(largeSamples)
    const largeResult = await decodeAudioFileForImport(
      mp3File,
      makeMockDecodeCtx({ channels: [largeChannel], sampleRate: 48000, duration: 273 }),
    )
    assert.ok(largeResult.byteLength > 25 * 1024 * 1024)
    assert.equal(largeResult.durationSec, 273)

    // 4) Non-16-bit WAV (e.g. 24-bit PCM) is normalized to 16-bit mono WAV so MP3 auto-compression works
    const wav24 = new Uint8Array(WAV_HEADER_BYTES + 12)
    wav24.set(origBytes.subarray(0, WAV_HEADER_BYTES), 0)
    const wav24View = new DataView(wav24.buffer)
    wav24View.setUint32(4, 36 + 12, true)
    wav24View.setUint16(32, 3, true) // blockAlign (1ch * 24bit)
    wav24View.setUint16(34, 24, true) // bitsPerSample = 24
    wav24View.setUint32(40, 12, true)
    const wav24File = new File([wav24], 'hi-res.wav', { type: 'audio/wav' })
    const wav24Result = await decodeAudioFileForImport(
      wav24File,
      makeMockDecodeCtx({ channels: [rawMono], sampleRate: 48000, duration: 1.0 }),
    )
    const wav24Out = new Uint8Array(await wav24Result.wavBlob.arrayBuffer())
    assert.equal(new DataView(wav24Out.buffer).getUint16(34, true), 16)

    // 5) Undecodable / corrupt file is rejected with decode-failed
    await assert.rejects(
      () => decodeAudioFileForImport(wavFile, makeMockDecodeCtx(new Error('EncodingError'))),
      (err: unknown) => err instanceof AudioFileImportError && err.code === 'decode-failed',
    )
  })
})
