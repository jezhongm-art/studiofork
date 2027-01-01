import { clampTick, secondsToTicks } from '../domain/timebase.ts'
import type {
  InputChannelMode,
  MicRecorderPort,
  MicRecordingResult,
  PrepareMicOptions,
  StopRecordingOptions,
} from '../types/studio.ts'
import {
  acquireAudioInputStream,
  createMonoInputMixer,
  type MonoInputMixerHandle,
} from './monoInputMixer.ts'
import {
  abortNativeRecording,
  getNativeInputLevels,
  isNativeAudioAvailable,
  listNativeAudioInputs,
  startNativeRecording,
  stopNativeRecording,
} from './nativeAudioInput.ts'
import { DEFAULT_PEAK_BINS } from './peaks.ts'
import {
  computeLatencyCompensation,
  computeMaxRecordingSamples,
  computePeaksFromInt16Chunks,
  createWavHeader,
  float32ToInt16,
  trimInt16Chunks,
  trimSilenceFromInt16Chunks,
  WAV_HEADER_BYTES,
} from './wavCodec.ts'

const WORKLET_URL = '/worklets/recorder-processor.js'
const WORKLET_PROCESSOR_NAME = 'studiofork-recorder-processor'
const FLUSH_WAIT_MS = 40

export type MicRecorderErrorCode =
  | 'insecure-context'
  | 'not-supported'
  | 'permission-denied'
  | 'not-found'
  | 'not-readable'
  | 'worklet-failed'
  | 'aborted'
  | 'unknown'

export class MicRecorderError extends Error {
  readonly code: MicRecorderErrorCode

  constructor(code: MicRecorderErrorCode, message: string, cause?: unknown) {
    super(message, cause !== undefined ? { cause } : undefined)
    this.name = 'MicRecorderError'
    this.code = code
  }
}

export function formatMicErrorNotice(error: unknown): string {
  const code = error instanceof MicRecorderError ? error.code : classifyMicError(error)
  switch (code) {
    case 'insecure-context':
      return 'マイク録音には HTTPS または localhost 環境が必要です。'
    case 'not-supported':
      return 'このブラウザはマイク録音（AudioWorklet）に対応していません。'
    case 'permission-denied':
      return 'マイクの使用権限が拒否されました。ブラウザ設定でマイクを許可してから再度お試しください。'
    case 'not-found':
      return '接続されているマイクデバイスが見つかりません。マイクを接続してから再度お試しください。'
    case 'not-readable':
      return 'マイクデバイスを読み取れません。他のアプリが使用中でないか確認してください。'
    case 'worklet-failed':
      return '録音プロセッサ（AudioWorklet）の読み込みに失敗しました。ページを再読み込みしてください。'
    case 'aborted':
      return '録音をキャンセルしました。'
    default: {
      const rawDetail = extractRawErrorDetail(error)
      if (rawDetail) {
        return `マイク録音の開始に失敗しました（${rawDetail}）。デバイス設定を確認してください。`
      }
      return 'マイク録音の開始に失敗しました。デバイスとブラウザ設定を確認してください。'
    }
  }
}

function extractRawErrorDetail(error: unknown): string {
  const target = error instanceof MicRecorderError && error.cause !== undefined ? error.cause : error
  let text = ''
  if (typeof target === 'string') {
    text = target.trim()
  } else if (target instanceof Error) {
    text = target.message.trim()
  } else if (target && typeof target === 'object' && 'message' in target) {
    text = String((target as { message: unknown }).message).trim()
  }
  if (!text || text === 'Failed to prepare native audio input') {
    return ''
  }
  return text.length > 140 ? `${text.slice(0, 140)}…` : text
}

export function classifyMicError(error: unknown): MicRecorderErrorCode {
  if (error && typeof error === 'object') {
    if ('code' in error) {
      const code = String((error as { code: unknown }).code).toUpperCase()
      if (code === 'PERMISSION_DENIED') return 'permission-denied'
      if (code === 'NOT_FOUND') return 'not-found'
      if (code === 'NOT_READABLE') return 'not-readable'
    }
    if ('name' in error) {
      const name = String((error as { name: unknown }).name)
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        return 'permission-denied'
      }
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        return 'not-found'
      }
      if (name === 'NotReadableError' || name === 'TrackStartError') {
        return 'not-readable'
      }
      if (name === 'AbortError') {
        return 'aborted'
      }
    }
  }
  const message =
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? error.message
        : error && typeof error === 'object' && 'message' in error
          ? String((error as { message: unknown }).message)
          : ''
  if (message) {
    const lower = message.toLowerCase()
    if (lower.includes('audclnt_e_device_in_use') || message.includes('使用中')) {
      return 'not-readable'
    }
    if (lower.includes('no audio input device') || message.includes('見つかりません')) {
      return 'not-found'
    }
    if (lower.includes('permission')) {
      return 'permission-denied'
    }
  }
  return 'unknown'
}

function extractPcmInt16FromWav(wavBytes: Uint8Array<ArrayBuffer>): Int16Array<ArrayBuffer> {
  if (wavBytes.byteLength < WAV_HEADER_BYTES) {
    return new Int16Array(new ArrayBuffer(0))
  }
  const view = new DataView(wavBytes.buffer, wavBytes.byteOffset, wavBytes.byteLength)
  let dataOffset: number = WAV_HEADER_BYTES
  let dataByteLength: number = wavBytes.byteLength - WAV_HEADER_BYTES

  // Locate RIFF 'data' chunk in case extra metadata chunks precede PCM payload
  const isRiffWave =
    wavBytes[0] === 0x52 &&
    wavBytes[1] === 0x49 &&
    wavBytes[2] === 0x46 &&
    wavBytes[3] === 0x46 &&
    wavBytes[8] === 0x57 &&
    wavBytes[9] === 0x41 &&
    wavBytes[10] === 0x56 &&
    wavBytes[11] === 0x45
  if (isRiffWave) {
    let cursor = 12
    while (cursor + 8 <= wavBytes.byteLength) {
      const isData =
        wavBytes[cursor] === 0x64 &&
        wavBytes[cursor + 1] === 0x61 &&
        wavBytes[cursor + 2] === 0x74 &&
        wavBytes[cursor + 3] === 0x61
      const chunkSize = view.getUint32(cursor + 4, true)
      if (isData) {
        dataOffset = cursor + 8
        dataByteLength = Math.min(chunkSize, wavBytes.byteLength - dataOffset)
        break
      }
      const paddedSize = chunkSize + (chunkSize & 1)
      cursor += 8 + paddedSize
    }
  }

  const sampleCount = Math.max(0, Math.floor(dataByteLength / 2))
  const pcm = new Int16Array(new ArrayBuffer(sampleCount * 2))
  for (let i = 0; i < sampleCount; i++) {
    pcm[i] = view.getInt16(dataOffset + i * 2, true)
  }
  return pcm
}

export interface CreateMicRecorderOptions {
  readonly getAudioContext: () => AudioContext | null
  readonly onLimitReached?: () => void
}

function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) {
    return
  }
  for (const track of stream.getTracks()) {
    try {
      track.stop()
    } catch {
      // ignore track stop failure
    }
  }
}

export interface MicRecorderInstance extends MicRecorderPort {
  setOnLimitReached(handler: (() => void) | null): void
  setOnError(handler: ((error: unknown) => void) | null): void
}

export function createMicRecorder({
  getAudioContext,
  onLimitReached,
}: CreateMicRecorderOptions): MicRecorderInstance {
  const levelListeners = new Set<(level: number) => void>()
  // Track loaded contexts weakly so StrictMode remounts creating a new AudioContext reload the worklet cleanly
  const workletLoadedContexts = new WeakSet<AudioContext>()

  let limitReachedHandler: (() => void) | null = onLimitReached ?? null
  let errorHandler: ((error: unknown) => void) | null = null

  let sessionGen = 0
  let stream: MediaStream | null = null
  let ownsStream = false
  let sourceNode: MediaStreamAudioSourceNode | null = null
  let monoMixer: MonoInputMixerHandle | null = null
  let workletNode: AudioWorkletNode | null = null
  let silentGainNode: GainNode | null = null
  let activeCtx: AudioContext | null = null

  let chunks: Int16Array<ArrayBuffer>[] = []
  let totalSamples = 0
  let maxSamples = 0
  let sampleRate = 48000
  let capturing = false
  let limitReached = false
  let limitNotified = false
  let flushResolve: (() => void) | null = null

  let nativeMode = false
  let nativeInputDeviceId = ''
  let nativeChannelMode: InputChannelMode = 'auto-mono'
  let nativeInputGainDb: number | undefined
  let nativePreferredBufferSize: number | undefined
  let nativeRecordingActive = false
  let nativeStartPromise: Promise<void> | null = null
  let nativeLevelTimer: ReturnType<typeof setInterval> | null = null
  let nativePageHideHandler: (() => void) | null = null

  function emitLevel(level: number): void {
    const safeLevel = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0
    for (const listener of levelListeners) {
      listener(safeLevel)
    }
  }

  function stopNativeLevelPolling(): void {
    if (nativeLevelTimer !== null) {
      globalThis.clearInterval(nativeLevelTimer)
      nativeLevelTimer = null
    }
  }

  function detachNativePageHideListener(): void {
    if (nativePageHideHandler && typeof globalThis.removeEventListener === 'function') {
      globalThis.removeEventListener('pagehide', nativePageHideHandler)
    }
    nativePageHideHandler = null
  }

  function attachNativePageHideListener(myGen: number): void {
    detachNativePageHideListener()
    if (typeof globalThis.addEventListener !== 'function') {
      return
    }
    nativePageHideHandler = () => {
      if (myGen !== sessionGen) {
        return
      }
      detachNativePageHideListener()
      if (nativeRecordingActive || nativeMode) {
        nativeRecordingActive = false
        void abortNativeRecording().catch(() => {})
      }
    }
    globalThis.addEventListener('pagehide', nativePageHideHandler)
  }

  function disconnectNodesSync(): void {
    if (workletNode) {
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
      workletNode = null
    }
    if (monoMixer) {
      monoMixer.disconnect()
      monoMixer = null
    }
    if (sourceNode) {
      try {
        sourceNode.disconnect()
      } catch {
        // ignore
      }
      sourceNode = null
    }
    if (silentGainNode) {
      try {
        silentGainNode.disconnect()
      } catch {
        // ignore
      }
      silentGainNode = null
    }
  }

  function releaseHardwareSync(): void {
    stopNativeLevelPolling()
    detachNativePageHideListener()
    nativeMode = false
    nativeRecordingActive = false
    nativeStartPromise = null
    disconnectNodesSync()
    if (ownsStream) {
      stopMediaStream(stream)
    }
    stream = null
    ownsStream = false
    activeCtx = null
    capturing = false
    emitLevel(0)
  }

  function finalizeRecordedPcm(
    rawChunks: readonly Int16Array<ArrayBuffer>[],
    rawTotalSamples: number,
    currentSampleRate: number,
    rawLatencySec: number,
    wasLimitReached: boolean,
    options?: StopRecordingOptions,
  ): MicRecordingResult | null {
    const assetId = options?.assetId
    if (rawTotalSamples <= 0 || rawChunks.length === 0) {
      console.info('[recorder]', { event: 'stopped-empty', assetId })
      return null
    }

    const bpm = options?.bpm ?? 120
    const rawStartTick = options?.rawStartTick ?? 0

    const comp = computeLatencyCompensation(
      rawStartTick,
      rawLatencySec,
      bpm,
      currentSampleRate,
      rawTotalSamples,
      options?.manualOffsetMs ?? 0,
    )

    if (comp.isTooShort) {
      console.info('[recorder]', {
        event: 'stopped-too-short',
        assetId,
        rawTotalSamples,
        trimSamples: comp.trimSamples,
      })
      return null
    }

    const trimmed = trimInt16Chunks(rawChunks, comp.trimSamples)
    if (trimmed.totalSamples <= 0) {
      return null
    }

    let finalChunks = trimmed.chunks
    let finalSamples = trimmed.totalSamples
    let adjustedStartTick = comp.adjustedStartTick
    let trimmedLeadingSec = 0

    if (options?.autoTrimSilence) {
      const silenceTrim = trimSilenceFromInt16Chunks(finalChunks, currentSampleRate)
      if (silenceTrim.totalSamples > 0 && silenceTrim.wasTrimmed) {
        finalChunks = silenceTrim.chunks
        finalSamples = silenceTrim.totalSamples
        trimmedLeadingSec = silenceTrim.trimmedLeadingSec
        // Advance startTick by the trimmed leading silence so beat alignment stays 0ms drift
        adjustedStartTick = clampTick(
          comp.adjustedStartTick + secondsToTicks(trimmedLeadingSec, bpm),
        )
      }
    }

    const peaks = computePeaksFromInt16Chunks(
      finalChunks,
      finalSamples,
      DEFAULT_PEAK_BINS,
    )
    const dataByteLength = finalSamples * 2
    const header = createWavHeader(dataByteLength, currentSampleRate, 1)
    const wavBlob = new Blob([header, ...finalChunks], { type: 'audio/wav' })
    const byteLength = wavBlob.size
    const durationSec = finalSamples / currentSampleRate
    const durationTicks =
      finalSamples === trimmed.totalSamples
        ? comp.durationTicks
        : secondsToTicks(durationSec, bpm)

    console.info('[recorder]', {
      event: 'stopped-ok',
      assetId,
      durationSec: Math.round(durationSec * 1000) / 1000,
      byteLength,
      trimmedSamples: comp.trimSamples,
      trimmedLeadingSec: Math.round(trimmedLeadingSec * 1000) / 1000,
      startTick: adjustedStartTick,
      limitReached: wasLimitReached,
    })

    return {
      wavBlob,
      peaks,
      durationSec,
      durationTicks,
      startTick: adjustedStartTick,
      sampleRate: currentSampleRate,
      byteLength,
      trimmedSamples: comp.trimSamples,
      trimmedLeadingSec,
      limitReached: wasLimitReached,
    }
  }

  function resetBuffers(): void {
    chunks = []
    totalSamples = 0
    limitReached = false
    limitNotified = false
  }

  function handleWorkletMessage(myGen: number, event: MessageEvent<unknown>): void {
    if (myGen !== sessionGen) {
      return
    }
    const data = event.data as { type?: unknown; samples?: unknown; peak?: unknown } | null
    if (!data || typeof data !== 'object' || data.type !== 'chunk') {
      return
    }
    const peak = typeof data.peak === 'number' ? data.peak : 0
    emitLevel(peak)

    if (capturing && data.samples instanceof Float32Array && data.samples.length > 0) {
      const remainingAllowance = maxSamples - totalSamples
      if (remainingAllowance <= 0) {
        capturing = false
        limitReached = true
      } else {
        const slice =
          data.samples.length > remainingAllowance
            ? data.samples.subarray(0, remainingAllowance)
            : data.samples
        const pcm = float32ToInt16(slice)
        chunks.push(pcm)
        totalSamples += pcm.length
        if (totalSamples >= maxSamples) {
          capturing = false
          limitReached = true
        }
      }

      if (limitReached && !limitNotified) {
        limitNotified = true
        console.info('[recorder]', { event: 'limit-reached', totalSamples, sampleRate })
        limitReachedHandler?.()
      }
    }

    if (flushResolve) {
      const resolve = flushResolve
      flushResolve = null
      resolve()
    }
  }

  return {
    async prepare(options?: PrepareMicOptions): Promise<void> {
      // Cancel any previous session synchronously before starting a new one
      const myGen = ++sessionGen
      releaseHardwareSync()
      resetBuffers()

      if (isNativeAudioAvailable()) {
        nativeInputDeviceId = options?.inputDeviceId ?? ''
        nativeChannelMode = options?.inputChannelMode ?? 'auto-mono'
        nativeInputGainDb = options?.inputGainDb
        nativePreferredBufferSize = options?.preferredBufferSize
        try {
          await listNativeAudioInputs()
        } catch (error) {
          if (myGen !== sessionGen) {
            throw new MicRecorderError('aborted', 'Recording prepare aborted')
          }
          const code = classifyMicError(error)
          console.warn('[recorder]', { event: 'native-prepare-failed', code, error: String(error) })
          throw new MicRecorderError(code, 'Failed to prepare native audio input', error)
        }
        if (myGen !== sessionGen) {
          throw new MicRecorderError('aborted', 'Recording prepare aborted')
        }
        nativeMode = true
        activeCtx = getAudioContext()
        sampleRate = activeCtx?.sampleRate || 48000
        maxSamples = computeMaxRecordingSamples(sampleRate)
        console.info('[recorder]', { event: 'prepared-native', sampleRate, maxSamples })
        return
      }

      const sharedStream = options?.sharedStream ?? null
      const hasLiveSharedStream =
        sharedStream !== null &&
        sharedStream.getAudioTracks().some((track) => track.readyState === 'live')

      if (!hasLiveSharedStream) {
        if (typeof globalThis.isSecureContext === 'boolean' && !globalThis.isSecureContext) {
          console.warn('[recorder]', { event: 'prepare-failed', code: 'insecure-context' })
          throw new MicRecorderError('insecure-context', 'Insecure context')
        }

        const mediaDevices = globalThis.navigator?.mediaDevices
        if (!mediaDevices || typeof mediaDevices.getUserMedia !== 'function') {
          console.warn('[recorder]', { event: 'prepare-failed', code: 'not-supported' })
          throw new MicRecorderError('not-supported', 'getUserMedia unavailable')
        }
      }

      const ctx = getAudioContext()
      if (!ctx || !ctx.audioWorklet || typeof globalThis.AudioWorkletNode !== 'function') {
        console.warn('[recorder]', { event: 'prepare-failed', code: 'not-supported' })
        throw new MicRecorderError('not-supported', 'AudioWorklet unavailable')
      }

      let acquiredStream: MediaStream
      let acquiredOwnership = false
      if (hasLiveSharedStream && sharedStream) {
        acquiredStream = sharedStream
        acquiredOwnership = false
      } else {
        try {
          // Staged fallback acquisition: no browser voice processing DSP, preserves multi-channel digital IF
          const acquired = await acquireAudioInputStream(options?.inputDeviceId)
          acquiredStream = acquired.stream
          acquiredOwnership = true
        } catch (error) {
          if (myGen !== sessionGen) {
            throw new MicRecorderError('aborted', 'Recording prepare aborted')
          }
          const code = classifyMicError(error)
          console.warn('[recorder]', { event: 'getUserMedia-failed', code, error: String(error) })
          throw new MicRecorderError(code, 'Failed to acquire microphone', error)
        }
      }

      // Guard against abort/unmount while awaiting getUserMedia
      if (myGen !== sessionGen) {
        if (acquiredOwnership) {
          stopMediaStream(acquiredStream)
        }
        throw new MicRecorderError('aborted', 'Recording prepare aborted')
      }

      try {
        if (!workletLoadedContexts.has(ctx)) {
          await ctx.audioWorklet.addModule(WORKLET_URL)
          workletLoadedContexts.add(ctx)
        }
      } catch (error) {
        if (acquiredOwnership) {
          stopMediaStream(acquiredStream)
        }
        if (myGen !== sessionGen) {
          throw new MicRecorderError('aborted', 'Recording prepare aborted')
        }
        console.warn('[recorder]', { event: 'worklet-load-failed', error: String(error) })
        throw new MicRecorderError('worklet-failed', 'Failed to load AudioWorklet module', error)
      }

      if (myGen !== sessionGen) {
        if (acquiredOwnership) {
          stopMediaStream(acquiredStream)
        }
        throw new MicRecorderError('aborted', 'Recording prepare aborted')
      }

      try {
        const nextSource = ctx.createMediaStreamSource(acquiredStream)
        const streamChannelCount = acquiredStream.getAudioTracks()[0]?.getSettings?.().channelCount
        const nextMonoMixer = createMonoInputMixer(
          ctx,
          nextSource,
          options?.inputChannelMode ?? 'auto-mono',
          streamChannelCount,
          options?.inputGainDb ?? 0,
        )
        const nextWorklet = new AudioWorkletNode(ctx, WORKLET_PROCESSOR_NAME, {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          channelCount: 1,
        })
        // Drive AudioWorklet process() through a zero-gain sink (live monitoring is routed separately per track)
        const nextSilentGain = ctx.createGain()
        nextSilentGain.gain.value = 0

        nextWorklet.port.onmessage = (event) => handleWorkletMessage(myGen, event)
        nextMonoMixer.monoBus.connect(nextWorklet)
        nextWorklet.connect(nextSilentGain)
        nextSilentGain.connect(ctx.destination)

        stream = acquiredStream
        ownsStream = acquiredOwnership
        activeCtx = ctx
        sourceNode = nextSource
        monoMixer = nextMonoMixer
        workletNode = nextWorklet
        silentGainNode = nextSilentGain
        sampleRate = ctx.sampleRate || 48000
        maxSamples = computeMaxRecordingSamples(sampleRate)

        console.info('[recorder]', { event: 'prepared', sampleRate, maxSamples, shared: !acquiredOwnership })
      } catch (error) {
        if (acquiredOwnership) {
          stopMediaStream(acquiredStream)
        }
        releaseHardwareSync()
        console.warn('[recorder]', { event: 'graph-setup-failed', error: String(error) })
        throw new MicRecorderError('worklet-failed', 'Failed to initialize recorder graph', error)
      }
    },

    start(): void {
      if (nativeMode) {
        const myGen = sessionGen
        resetBuffers()
        capturing = true
        nativeRecordingActive = true
        attachNativePageHideListener(myGen)

        nativeStartPromise = startNativeRecording({
          inputDeviceId: nativeInputDeviceId,
          channelMode: nativeChannelMode,
          ...(nativeInputGainDb !== undefined ? { inputGainDb: nativeInputGainDb } : {}),
          ...(nativePreferredBufferSize !== undefined
            ? { preferredBufferSize: nativePreferredBufferSize }
            : {}),
        })
          .then((info) => {
            if (myGen !== sessionGen) {
              void abortNativeRecording().catch(() => {})
              return
            }
            if (info.sampleRate && info.sampleRate > 0) {
              sampleRate = info.sampleRate
              maxSamples = computeMaxRecordingSamples(sampleRate)
            }
          })
          .catch((error) => {
            if (myGen !== sessionGen) {
              return
            }
            console.warn('[recorder]', { event: 'native-start-failed', error: String(error) })
            resetBuffers()
            releaseHardwareSync()
            if (errorHandler) {
              errorHandler(error)
            } else {
              limitReachedHandler?.()
            }
          })

        let pollInFlight = false
        nativeLevelTimer = globalThis.setInterval(() => {
          if (pollInFlight || myGen !== sessionGen || !nativeRecordingActive) {
            return
          }
          pollInFlight = true
          void getNativeInputLevels()
            .then((levels) => {
              if (myGen !== sessionGen || !nativeRecordingActive) {
                return
              }
              emitLevel(levels.monoPeak)
              if (levels.limitReached && !limitNotified) {
                limitReached = true
                limitNotified = true
                console.info('[recorder]', { event: 'native-limit-reached', sampleRate })
                limitReachedHandler?.()
              }
            })
            .catch(() => {})
            .finally(() => {
              pollInFlight = false
            })
        }, 50)
        console.info('[recorder]', { event: 'started-native', sampleRate })
        return
      }

      if (!workletNode || !stream) {
        return
      }
      resetBuffers()
      capturing = true
      console.info('[recorder]', { event: 'started', sampleRate })
    },

    async stop(options?: StopRecordingOptions): Promise<MicRecordingResult | null> {
      const myGen = sessionGen

      if (nativeMode) {
        const currentCtx = activeCtx
        const pendingStart = nativeStartPromise
        stopNativeLevelPolling()
        nativeRecordingActive = false

        if (pendingStart) {
          await pendingStart
        }
        if (myGen !== sessionGen || !nativeMode) {
          return null
        }

        let nativeResult: Awaited<ReturnType<typeof stopNativeRecording>>
        try {
          nativeResult = await stopNativeRecording()
        } catch (error) {
          console.warn('[recorder]', { event: 'native-stop-failed', error: String(error) })
          if (myGen === sessionGen) {
            releaseHardwareSync()
          }
          return null
        }

        if (myGen !== sessionGen) {
          return null
        }

        const wasLimitReached = limitReached || nativeResult.limitReached
        const nativeSampleRate = nativeResult.sampleRate || sampleRate
        resetBuffers()
        releaseHardwareSync()

        const pcmInt16 = extractPcmInt16FromWav(nativeResult.wavBytes)
        const rawLatencySec = currentCtx
          ? (currentCtx.baseLatency ?? 0) + (currentCtx.outputLatency ?? 0)
          : 0

        return finalizeRecordedPcm(
          [pcmInt16],
          pcmInt16.length,
          nativeSampleRate,
          rawLatencySec,
          wasLimitReached,
          options,
        )
      }

      const currentWorklet = workletNode
      const currentCtx = activeCtx
      const currentSampleRate = sampleRate
      const wasLimitReached = limitReached

      if (currentWorklet) {
        try {
          await new Promise<void>((resolve) => {
            let done = false
            const finish = () => {
              if (done) return
              done = true
              flushResolve = null
              resolve()
            }
            const timer = window.setTimeout(finish, FLUSH_WAIT_MS)
            flushResolve = () => {
              window.clearTimeout(timer)
              finish()
            }
            try {
              currentWorklet.port.postMessage({ type: 'stop' })
            } catch {
              window.clearTimeout(timer)
              finish()
            }
          })
        } catch {
          // ignore flush timeout/errors
        }
      }

      // Aborted or superseded while waiting for flush: do not touch the new session's hardware/buffers
      if (myGen !== sessionGen) {
        return null
      }

      // Synchronously release mic tracks & audio nodes immediately after flush window
      const rawChunks = chunks
      const rawTotalSamples = totalSamples
      chunks = []
      totalSamples = 0
      limitReached = false
      limitNotified = false
      capturing = false
      releaseHardwareSync()

      const rawLatencySec = currentCtx
        ? (currentCtx.baseLatency ?? 0) + (currentCtx.outputLatency ?? 0)
        : 0

      return finalizeRecordedPcm(
        rawChunks,
        rawTotalSamples,
        currentSampleRate,
        rawLatencySec,
        wasLimitReached,
        options,
      )
    },

    abort(): void {
      const wasNative = nativeMode || nativeRecordingActive
      sessionGen += 1
      if (flushResolve) {
        const resolve = flushResolve
        flushResolve = null
        resolve()
      }
      resetBuffers()
      releaseHardwareSync()
      if (wasNative) {
        void abortNativeRecording().catch(() => {})
      }
      console.info('[recorder]', { event: 'aborted' })
    },

    subscribeLevel(listener: (level: number) => void): () => void {
      levelListeners.add(listener)
      return () => {
        levelListeners.delete(listener)
      }
    },

    setOnLimitReached(handler: (() => void) | null): void {
      limitReachedHandler = handler
    },

    setOnError(handler: ((error: unknown) => void) | null): void {
      errorHandler = handler
    },
  }
}
