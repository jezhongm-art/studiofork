import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from 'react'
import { formatMicErrorNotice, MicRecorderError } from '../../audio/micRecorder.ts'
import { acquireAudioInputStream, configureIosAudioSession } from '../../audio/monoInputMixer.ts'
import {
  configureNativePlaybackOutput,
  getNativeAudioBackend,
  isNativeAudioAvailable,
  startNativeMonitor,
  stopNativeMonitor,
  type NativeMonitorInfo,
} from '../../audio/nativeAudioInput.ts'
import type { NativeInputBridgeHandle } from '../../audio/nativeInputBridge.ts'
import type { createWebAudioEngine } from '../../audio/webAudioEngine.ts'
import { getTrackInaudibleReason } from '../../domain/audible.ts'
import {
  loadAudioCalibration,
  saveAudioCalibration,
  type NativeBufferSize,
  type NativeMonitorMode,
} from '../../storage/audioCalibrationStore.ts'
import type {
  AudioTransportPort,
  InputChannelMode,
  Project,
  StudioUiState,
} from '../../types/studio.ts'
import type { ProjectsContextValue } from '../projectsContext.ts'

export function stopStreamTracks(stream: MediaStream | null): void {
  if (!stream) {
    return
  }
  for (const track of stream.getTracks()) {
    try {
      track.stop()
    } catch {
      // ignore
    }
  }
}

function computeDirectMonitorGain(tracks: readonly Project['tracks'][number][]): number {
  const monitored = tracks.filter(
    (track) => track.kind === 'audio' && track.monitorEnabled === true,
  )
  if (monitored.length === 0) {
    return 1
  }
  let maxGain = 0
  for (const track of monitored) {
    const audible = getTrackInaudibleReason(track, tracks) === null
    const vol =
      audible && Number.isFinite(track.volume) ? Math.min(1, Math.max(0, track.volume)) : 0
    if (vol > maxGain) {
      maxGain = vol
    }
  }
  return Math.round(maxGain * 1000) / 1000
}

export interface UseAudioInputMonitorParams {
  readonly audioEngine: ReturnType<typeof createWebAudioEngine>['audioEngine']
  readonly transport: AudioTransportPort
  readonly projectId: string
  readonly projectRef: RefObject<Project>
  readonly isReadOnlyRef: RefObject<boolean>
  readonly recordKindRef: RefObject<'audio' | 'midi' | null>
  readonly toggleMonitor: ProjectsContextValue['toggleMonitor']
  readonly setUi: Dispatch<SetStateAction<StudioUiState>>
}

export function useAudioInputMonitor({
  audioEngine,
  transport,
  projectId,
  projectRef,
  isReadOnlyRef,
  recordKindRef,
  toggleMonitor,
  setUi,
}: UseAudioInputMonitorParams) {
  const sharedMonitorStreamRef = useRef<MediaStream | null>(null)
  const monitorTrackCleanupRef = useRef<(() => void) | null>(null)
  const nativeMonitorActiveRef = useRef(false)
  const nativeInputBridgeRef = useRef<NativeInputBridgeHandle | null>(null)
  const nativeInputBridgeCtxRef = useRef<AudioContext | null>(null)
  const lastDirectMonitorGainRef = useRef<number | null>(null)
  const monitorRequestGenRef = useRef(0)
  const monitorTipShownRef = useRef(false)
  const lastMonitorProjectIdRef = useRef(projectId)

  const [initialCalibration] = useState(() => loadAudioCalibration())
  const [manualLatencyOffsetMs, setManualLatencyOffsetMsState] = useState<number>(
    initialCalibration.manualLatencyOffsetMs,
  )
  const [inputChannelMode, setInputChannelModeState] = useState<InputChannelMode>(
    initialCalibration.inputChannelMode,
  )
  const [inputDeviceId, setInputDeviceIdState] = useState<string>(
    initialCalibration.inputDeviceId,
  )
  const [outputDeviceId, setOutputDeviceIdState] = useState<string>(
    initialCalibration.outputDeviceId,
  )
  const [outputDeviceWarning, setOutputDeviceWarning] = useState<string | null>(null)
  const [metronomeVolume, setMetronomeVolumeState] = useState<number>(
    initialCalibration.metronomeVolume,
  )
  const [lowLatencyMonitorMode, setLowLatencyMonitorModeState] = useState<boolean>(
    initialCalibration.lowLatencyMonitorMode,
  )
  const [inputGainDb, setInputGainDbState] = useState<number>(initialCalibration.inputGainDb)
  const [preferredBufferSize, setPreferredBufferSizeState] = useState<NativeBufferSize>(
    initialCalibration.preferredBufferSize,
  )
  const [nativeMonitorMode, setNativeMonitorModeState] = useState<NativeMonitorMode>(
    initialCalibration.nativeMonitorMode,
  )

  const manualLatencyOffsetMsRef = useRef(manualLatencyOffsetMs)
  const inputChannelModeRef = useRef(inputChannelMode)
  const inputDeviceIdRef = useRef(inputDeviceId)
  const outputDeviceIdRef = useRef(outputDeviceId)
  const metronomeVolumeRef = useRef(metronomeVolume)
  const lowLatencyMonitorModeRef = useRef(lowLatencyMonitorMode)
  const inputGainDbRef = useRef(inputGainDb)
  const preferredBufferSizeRef = useRef(preferredBufferSize)
  const nativeMonitorModeRef = useRef(nativeMonitorMode)

  useLayoutEffect(() => {
    manualLatencyOffsetMsRef.current = manualLatencyOffsetMs
    inputChannelModeRef.current = inputChannelMode
    inputDeviceIdRef.current = inputDeviceId
    outputDeviceIdRef.current = outputDeviceId
    metronomeVolumeRef.current = metronomeVolume
    lowLatencyMonitorModeRef.current = lowLatencyMonitorMode
    inputGainDbRef.current = inputGainDb
    preferredBufferSizeRef.current = preferredBufferSize
    nativeMonitorModeRef.current = nativeMonitorMode
  }, [
    manualLatencyOffsetMs,
    inputChannelMode,
    inputDeviceId,
    outputDeviceId,
    metronomeVolume,
    lowLatencyMonitorMode,
    inputGainDb,
    preferredBufferSize,
    nativeMonitorMode,
  ])

  const supportsOutputDeviceSelection = useMemo(
    () => audioEngine.supportsOutputDeviceSelection(),
    [audioEngine],
  )

  useEffect(() => {
    audioEngine.setMonitorChannelMode(inputChannelModeRef.current)
    audioEngine.setMonitorInputGainDb(inputGainDbRef.current)
    audioEngine.setLowLatencyMonitorMode(lowLatencyMonitorModeRef.current)
    audioEngine.setMetronomeVolume(metronomeVolumeRef.current)
    if (outputDeviceIdRef.current && audioEngine.supportsOutputDeviceSelection()) {
      void audioEngine.setOutputDeviceId(outputDeviceIdRef.current)
    }
  }, [audioEngine])

  const disposeNativeInputBridge = useCallback(() => {
    const bridge = nativeInputBridgeRef.current
    nativeInputBridgeRef.current = null
    nativeInputBridgeCtxRef.current = null
    if (bridge) {
      bridge.dispose()
    }
    audioEngine.setMonitorInputNode?.([], null)
  }, [audioEngine])

  const buildNativeTrackStartOptions = useCallback(
    (overrides?: {
      readonly inputDeviceId?: string
      readonly channelMode?: InputChannelMode
      readonly inputGainDb?: number
      readonly preferredBufferSize?: NativeBufferSize
      readonly tracks?: readonly Project['tracks'][number][]
      readonly monitorMode?: NativeMonitorMode
    }) => {
      const backend = getNativeAudioBackend()
      const mode = overrides?.monitorMode ?? nativeMonitorModeRef.current
      const inputDeviceIdVal = overrides?.inputDeviceId ?? inputDeviceIdRef.current
      const channelModeVal = overrides?.channelMode ?? inputChannelModeRef.current
      const inputGainDbVal = overrides?.inputGainDb ?? inputGainDbRef.current
      const bufferSizeVal = overrides?.preferredBufferSize ?? preferredBufferSizeRef.current

      if (backend === 'windows') {
        if (mode === 'fx') {
          return {
            inputDeviceId: inputDeviceIdVal,
            channelMode: channelModeVal,
            outputEnabled: false,
            fxMonitorTap: true,
            scope: 'track' as const,
            inputGainDb: inputGainDbVal,
            preferredBufferSize: bufferSizeVal,
          }
        }
        const directGain = computeDirectMonitorGain(overrides?.tracks ?? projectRef.current.tracks)
        lastDirectMonitorGainRef.current = directGain
        return {
          inputDeviceId: inputDeviceIdVal,
          channelMode: channelModeVal,
          outputEnabled: true,
          fxMonitorTap: false,
          monitorOutputGain: directGain,
          scope: 'track' as const,
          inputGainDb: inputGainDbVal,
          preferredBufferSize: bufferSizeVal,
        }
      }

      return {
        inputDeviceId: inputDeviceIdVal,
        channelMode: channelModeVal,
        outputEnabled: true,
        scope: 'track' as const,
        inputGainDb: inputGainDbVal,
        preferredBufferSize: bufferSizeVal,
      }
    },
    [projectRef],
  )

  const isAudioRecordingActive = useCallback(() => {
    const snap = transport.getSnapshot()
    return (
      recordKindRef.current === 'audio' ||
      snap.phase === 'preparingMic' ||
      snap.phase === 'countIn' ||
      snap.phase === 'recording'
    )
  }, [recordKindRef, transport])

  const setManualLatencyOffsetMs = useCallback((offsetMs: number) => {
    const saved = saveAudioCalibration({ manualLatencyOffsetMs: offsetMs })
    manualLatencyOffsetMsRef.current = saved.manualLatencyOffsetMs
    setManualLatencyOffsetMsState(saved.manualLatencyOffsetMs)
  }, [])

  const setInputChannelMode = useCallback(
    (mode: InputChannelMode) => {
      const saved = saveAudioCalibration({ inputChannelMode: mode })
      inputChannelModeRef.current = saved.inputChannelMode
      setInputChannelModeState(saved.inputChannelMode)
      audioEngine.setMonitorChannelMode(saved.inputChannelMode)
      if (isNativeAudioAvailable() && nativeMonitorActiveRef.current && !isAudioRecordingActive()) {
        void startNativeMonitor(
          buildNativeTrackStartOptions({ channelMode: saved.inputChannelMode }),
        )
          .then(() => {
            if (!nativeMonitorActiveRef.current) {
              void stopNativeMonitor('track').catch(() => {})
            }
          })
          .catch(() => {})
      }
    },
    [audioEngine, buildNativeTrackStartOptions, isAudioRecordingActive],
  )

  const setInputGainDb = useCallback(
    (gainDb: number) => {
      const saved = saveAudioCalibration({ inputGainDb: gainDb })
      inputGainDbRef.current = saved.inputGainDb
      setInputGainDbState(saved.inputGainDb)
      audioEngine.setMonitorInputGainDb(saved.inputGainDb)
      if (isNativeAudioAvailable() && nativeMonitorActiveRef.current && !isAudioRecordingActive()) {
        void startNativeMonitor(
          buildNativeTrackStartOptions({ inputGainDb: saved.inputGainDb }),
        )
          .then(() => {
            if (!nativeMonitorActiveRef.current) {
              void stopNativeMonitor('track').catch(() => {})
            }
          })
          .catch(() => {})
      }
    },
    [audioEngine, buildNativeTrackStartOptions, isAudioRecordingActive],
  )

  const setPreferredBufferSize = useCallback(
    (size: NativeBufferSize) => {
      const saved = saveAudioCalibration({ preferredBufferSize: size })
      preferredBufferSizeRef.current = saved.preferredBufferSize
      setPreferredBufferSizeState(saved.preferredBufferSize)
      if (isAudioRecordingActive()) {
        return
      }
      if (isNativeAudioAvailable() && nativeMonitorActiveRef.current) {
        const myGen = monitorRequestGenRef.current
        void startNativeMonitor(
          buildNativeTrackStartOptions({ preferredBufferSize: saved.preferredBufferSize }),
        )
          .then((started) => {
            if (!nativeMonitorActiveRef.current) {
              void stopNativeMonitor('track').catch(() => {})
              return
            }
            if (myGen !== monitorRequestGenRef.current) {
              return
            }
            if (nativeMonitorModeRef.current === 'fx' && started.sampleRate) {
              nativeInputBridgeRef.current?.setInputSampleRate(started.sampleRate)
            }
          })
          .catch(() => {})
      } else if (
        getNativeAudioBackend() === 'windows' &&
        audioEngine.isNativeOutputBridgeActive?.()
      ) {
        void configureNativePlaybackOutput({
          preferredBufferSize: saved.preferredBufferSize,
          enabled: true,
        }).catch(() => {})
      }
    },
    [audioEngine, buildNativeTrackStartOptions, isAudioRecordingActive],
  )

  const setLowLatencyMonitorMode = useCallback(
    (enabled: boolean) => {
      const saved = saveAudioCalibration({ lowLatencyMonitorMode: enabled })
      lowLatencyMonitorModeRef.current = saved.lowLatencyMonitorMode
      setLowLatencyMonitorModeState(saved.lowLatencyMonitorMode)
      audioEngine.setLowLatencyMonitorMode(saved.lowLatencyMonitorMode)
    },
    [audioEngine],
  )

  const setMetronomeVolume = useCallback(
    (volume: number) => {
      const saved = saveAudioCalibration({ metronomeVolume: volume })
      metronomeVolumeRef.current = saved.metronomeVolume
      setMetronomeVolumeState(saved.metronomeVolume)
      audioEngine.setMetronomeVolume(saved.metronomeVolume)
    },
    [audioEngine],
  )

  const setOutputDeviceId = useCallback(
    async (deviceId: string): Promise<boolean> => {
      const ok = await audioEngine.setOutputDeviceId(deviceId)
      if (!ok) {
        return false
      }
      const saved = saveAudioCalibration({ outputDeviceId: deviceId })
      outputDeviceIdRef.current = saved.outputDeviceId
      setOutputDeviceIdState(saved.outputDeviceId)
      setOutputDeviceWarning(audioEngine.getLastOutputWarning?.() ?? null)
      return true
    },
    [audioEngine],
  )

  const playOutputTestTone = useCallback(() => {
    void audioEngine.resumeAudio()
    audioEngine.playOutputTestTone?.()
  }, [audioEngine])

  const getEstimatedRoundTripLatencyMs = useCallback(
    () => audioEngine.getEstimatedRoundTripLatencyMs(),
    [audioEngine],
  )

  const getAudioLatencyBreakdown = useCallback(
    () => audioEngine.getAudioLatencyBreakdown(),
    [audioEngine],
  )

  const playCalibrationClick = useCallback(
    (isAccent: boolean) => {
      void audioEngine.resumeAudio()
      audioEngine.playCountInClick(isAccent)
    },
    [audioEngine],
  )

  const detachMonitorTrackListeners = useCallback(() => {
    monitorTrackCleanupRef.current?.()
    monitorTrackCleanupRef.current = null
  }, [])

  const stopSharedMonitorStream = useCallback(() => {
    detachMonitorTrackListeners()
    disposeNativeInputBridge()
    lastDirectMonitorGainRef.current = null
    if (nativeMonitorActiveRef.current) {
      nativeMonitorActiveRef.current = false
      void stopNativeMonitor('track').catch(() => {})
    }
    audioEngine.setMonitorInput([], null)
    const stream = sharedMonitorStreamRef.current
    sharedMonitorStreamRef.current = null
    stopStreamTracks(stream)
  }, [audioEngine, detachMonitorTrackListeners, disposeNativeInputBridge])

  useEffect(() => {
    if (typeof globalThis.addEventListener !== 'function') {
      return
    }
    const handlePageHide = () => {
      if (nativeMonitorActiveRef.current) {
        nativeMonitorActiveRef.current = false
        void stopNativeMonitor('track').catch(() => {})
      }
    }
    globalThis.addEventListener('pagehide', handlePageHide)
    return () => {
      globalThis.removeEventListener('pagehide', handlePageHide)
    }
  }, [])

  const startWindowsFxMonitorPipeline = useCallback(
    async (
      myGen: number,
      overrides?: {
        readonly inputDeviceId?: string
        readonly inputGainDb?: number
        readonly preferredBufferSize?: NativeBufferSize
        readonly fallbackTrackIds?: readonly string[]
      },
    ): Promise<NativeMonitorInfo | null> => {
      await audioEngine.resumeAudio()
      const bridgeReady =
        (await audioEngine.ensureNativeOutputBridge?.(
          overrides?.preferredBufferSize ?? preferredBufferSizeRef.current,
        )) ?? false
      if (myGen !== monitorRequestGenRef.current) {
        return null
      }
      const started = await startNativeMonitor(
        buildNativeTrackStartOptions({
          ...overrides,
          monitorMode: 'fx',
        }),
      )
      if (myGen !== monitorRequestGenRef.current) {
        void stopNativeMonitor('track').catch(() => {})
        return null
      }
      const ctx = audioEngine.getAudioContext()
      if (!ctx) {
        void stopNativeMonitor('track').catch(() => {})
        throw new Error('AudioContext unavailable for native FX monitor')
      }
      let bridge = nativeInputBridgeRef.current
      if (bridge && nativeInputBridgeCtxRef.current === ctx) {
        bridge.reset()
        if (started.sampleRate) {
          bridge.setInputSampleRate(started.sampleRate)
        }
      } else {
        disposeNativeInputBridge()
        const { createNativeInputBridge } = await import('../../audio/nativeInputBridge.ts')
        if (myGen !== monitorRequestGenRef.current) {
          void stopNativeMonitor('track').catch(() => {})
          return null
        }
        bridge = await createNativeInputBridge(ctx, {
          ...(started.sampleRate ? { inputSampleRate: started.sampleRate } : {}),
        })
        if (myGen !== monitorRequestGenRef.current) {
          bridge.dispose()
          void stopNativeMonitor('track').catch(() => {})
          return null
        }
        nativeInputBridgeRef.current = bridge
        nativeInputBridgeCtxRef.current = ctx
      }
      nativeMonitorActiveRef.current = true
      const latestIds = projectRef.current.tracks
        .filter((track) => track.kind === 'audio' && track.monitorEnabled === true)
        .map((track) => track.id)
      const activeIds =
        latestIds.length > 0
          ? latestIds
          : (overrides?.fallbackTrackIds ?? []).filter((id) =>
              projectRef.current.tracks.some((track) => track.id === id && track.kind === 'audio'),
            )
      if (activeIds.length === 0) {
        stopSharedMonitorStream()
        return null
      }
      const ok = audioEngine.setMonitorInputNode?.(activeIds, bridge.node) ?? false
      if (!ok) {
        stopSharedMonitorStream()
        throw new Error('Failed to route native FX monitor node')
      }
      if (!bridgeReady) {
        const fallbackNotice =
          'ネイティブ出力ブリッジを初期化できなかったため、WebView2 既定出力へフォールバックしてモニター出力しています'
        return {
          ...started,
          outputWarning: started.outputWarning
            ? `${fallbackNotice}（${started.outputWarning}）`
            : fallbackNotice,
        }
      }
      return started
    },
    [
      audioEngine,
      buildNativeTrackStartOptions,
      disposeNativeInputBridge,
      projectRef,
      stopSharedMonitorStream,
    ],
  )

  const setNativeMonitorMode = useCallback(
    (mode: NativeMonitorMode) => {
      const saved = saveAudioCalibration({ nativeMonitorMode: mode })
      const changed = nativeMonitorModeRef.current !== saved.nativeMonitorMode
      nativeMonitorModeRef.current = saved.nativeMonitorMode
      setNativeMonitorModeState(saved.nativeMonitorMode)

      if (!changed || getNativeAudioBackend() !== 'windows') {
        return
      }
      const myGen = ++monitorRequestGenRef.current
      const activeIds = projectRef.current.tracks
        .filter((track) => track.kind === 'audio' && track.monitorEnabled === true)
        .map((track) => track.id)
      if (activeIds.length === 0) {
        return
      }
      if (saved.nativeMonitorMode === 'fx') {
        void startWindowsFxMonitorPipeline(myGen)
          .then((started) => {
            if (!started || myGen !== monitorRequestGenRef.current) {
              return
            }
            if (started.outputWarning) {
              setUi((prev) => ({
                ...prev,
                notice: started.outputWarning!,
              }))
            }
          })
          .catch((error) => {
            if (myGen !== monitorRequestGenRef.current) {
              return
            }
            const latestProject = projectRef.current
            for (const track of latestProject.tracks) {
              if (track.kind === 'audio' && track.monitorEnabled === true) {
                toggleMonitor(latestProject.id, track.id, false)
              }
            }
            stopSharedMonitorStream()
            setUi((prev) => ({
              ...prev,
              notice: formatMicErrorNotice(error),
            }))
          })
        return
      }

      disposeNativeInputBridge()
      void startNativeMonitor(buildNativeTrackStartOptions({ monitorMode: 'direct' }))
        .then((started) => {
          if (myGen !== monitorRequestGenRef.current) {
            void stopNativeMonitor('track').catch(() => {})
            return
          }
          const latestIds = projectRef.current.tracks
            .filter((track) => track.kind === 'audio' && track.monitorEnabled === true)
            .map((track) => track.id)
          if (latestIds.length === 0) {
            stopSharedMonitorStream()
            return
          }
          nativeMonitorActiveRef.current = true
          if (started.outputWarning) {
            setUi((prev) => ({
              ...prev,
              notice: started.outputWarning!,
            }))
          }
        })
        .catch((error) => {
          if (myGen !== monitorRequestGenRef.current) {
            return
          }
          const latestProject = projectRef.current
          for (const track of latestProject.tracks) {
            if (track.kind === 'audio' && track.monitorEnabled === true) {
              toggleMonitor(latestProject.id, track.id, false)
            }
          }
          stopSharedMonitorStream()
          setUi((prev) => ({
            ...prev,
            notice: formatMicErrorNotice(error),
          }))
        })
    },
    [
      buildNativeTrackStartOptions,
      disposeNativeInputBridge,
      projectRef,
      setUi,
      startWindowsFxMonitorPipeline,
      stopSharedMonitorStream,
      toggleMonitor,
    ],
  )

  const handleMonitorConnectFailure = useCallback(
    (options: { readonly trackId?: string; readonly stopStream: boolean }) => {
      const latestProject = projectRef.current
      if (options.trackId !== undefined) {
        toggleMonitor(latestProject.id, options.trackId, false)
      } else {
        for (const track of latestProject.tracks) {
          if (track.kind === 'audio' && track.monitorEnabled === true) {
            toggleMonitor(latestProject.id, track.id, false)
          }
        }
      }
      if (options.stopStream) {
        stopSharedMonitorStream()
      }
      setUi((prev) => ({
        ...prev,
        notice: 'モニター音声の接続に失敗しました。入力デバイスを確認してください',
      }))
    },
    [projectRef, toggleMonitor, stopSharedMonitorStream, setUi],
  )

  const attachMonitorStream = useCallback(
    (stream: MediaStream, gen: number) => {
      detachMonitorTrackListeners()
      sharedMonitorStreamRef.current = stream
      const tracks = stream.getAudioTracks()
      const handleEnded = () => {
        if (gen !== monitorRequestGenRef.current || sharedMonitorStreamRef.current !== stream) {
          return
        }
        if (stream.getAudioTracks().some((t) => t.readyState === 'live')) {
          return
        }
        monitorRequestGenRef.current += 1
        stopSharedMonitorStream()
        const latestProject = projectRef.current
        for (const track of latestProject.tracks) {
          if (track.kind === 'audio' && track.monitorEnabled === true) {
            toggleMonitor(latestProject.id, track.id, false)
          }
        }
        setUi((prev) => ({
          ...prev,
          notice: '入力デバイスが切断されたためモニターを停止しました',
        }))
      }
      for (const track of tracks) {
        track.addEventListener?.('ended', handleEnded)
      }
      monitorTrackCleanupRef.current = () => {
        for (const track of tracks) {
          track.removeEventListener?.('ended', handleEnded)
        }
      }
    },
    [detachMonitorTrackListeners, stopSharedMonitorStream, projectRef, toggleMonitor, setUi],
  )

  // Normalize persisted zombie monitorEnabled=true tracks to OFF when no live stream exists
  useEffect(() => {
    if (lastMonitorProjectIdRef.current !== projectId) {
      lastMonitorProjectIdRef.current = projectId
      monitorRequestGenRef.current += 1
      stopSharedMonitorStream()
    }
    if (
      sharedMonitorStreamRef.current ||
      nativeMonitorActiveRef.current ||
      recordKindRef.current === 'audio'
    ) {
      return
    }
    const current = projectRef.current
    if (current.id !== projectId) {
      return
    }
    for (const track of current.tracks) {
      if (track.kind === 'audio' && track.monitorEnabled === true) {
        toggleMonitor(projectId, track.id, false)
      }
    }
  }, [projectId, projectRef, recordKindRef, stopSharedMonitorStream, toggleMonitor])

  const syncOrReleaseMonitorStream = useCallback(
    (overrideTracks?: readonly Project['tracks'][number][]) => {
      const tracks = overrideTracks ?? projectRef.current.tracks
      const activeIds = tracks
        .filter((track) => track.kind === 'audio' && track.monitorEnabled === true)
        .map((track) => track.id)
      const stream = sharedMonitorStreamRef.current
      const isLive =
        stream !== null && stream.getAudioTracks().some((t) => t.readyState === 'live')

      if (activeIds.length === 0) {
        disposeNativeInputBridge()
        audioEngine.setMonitorInput([], null)
        const snap = transport.getSnapshot()
        const isAudioRecording =
          recordKindRef.current === 'audio' ||
          snap.phase === 'preparingMic' ||
          snap.phase === 'countIn' ||
          snap.phase === 'recording'
        if (!isAudioRecording) {
          stopSharedMonitorStream()
        }
        return
      }

      if (isNativeAudioAvailable()) {
        if (getNativeAudioBackend() === 'windows' && nativeMonitorActiveRef.current) {
          if (nativeMonitorModeRef.current === 'fx') {
            if (nativeInputBridgeRef.current) {
              audioEngine.setMonitorInputNode?.(activeIds, nativeInputBridgeRef.current.node)
            }
          } else {
            const nextGain = computeDirectMonitorGain(tracks)
            if (nextGain !== lastDirectMonitorGainRef.current) {
              lastDirectMonitorGainRef.current = nextGain
              void startNativeMonitor(
                buildNativeTrackStartOptions({ tracks, monitorMode: 'direct' }),
              ).catch(() => {})
            }
          }
        }
        return
      }

      if (isLive && stream) {
        audioEngine.setMonitorInput(
          activeIds,
          stream,
          inputChannelModeRef.current,
          inputGainDbRef.current,
        )
      }
    },
    [
      audioEngine,
      buildNativeTrackStartOptions,
      disposeNativeInputBridge,
      transport,
      projectRef,
      recordKindRef,
      stopSharedMonitorStream,
    ],
  )

  const resetMonitorOnProjectChange = useCallback(
    (nextProjectId: string) => {
      if (lastMonitorProjectIdRef.current !== nextProjectId) {
        lastMonitorProjectIdRef.current = nextProjectId
        monitorRequestGenRef.current += 1
        stopSharedMonitorStream()
      }
    },
    [stopSharedMonitorStream],
  )

  const disposeMonitor = useCallback(() => {
    monitorRequestGenRef.current += 1
    stopSharedMonitorStream()
  }, [stopSharedMonitorStream])

  const getLiveSharedMonitorStream = useCallback((): MediaStream | null => {
    const existingStream = sharedMonitorStreamRef.current
    return existingStream && existingStream.getAudioTracks().some((t) => t.readyState === 'live')
      ? existingStream
      : null
  }, [])

  const setInputDeviceId = useCallback(
    (deviceId: string) => {
      const saved = saveAudioCalibration({ inputDeviceId: deviceId })
      const changed = inputDeviceIdRef.current !== saved.inputDeviceId
      inputDeviceIdRef.current = saved.inputDeviceId
      setInputDeviceIdState(saved.inputDeviceId)
      if (inputGainDbRef.current !== saved.inputGainDb) {
        inputGainDbRef.current = saved.inputGainDb
        setInputGainDbState(saved.inputGainDb)
        audioEngine.setMonitorInputGainDb(saved.inputGainDb)
      }

      if (!changed) {
        return
      }
      const activeIds = projectRef.current.tracks
        .filter((track) => track.kind === 'audio' && track.monitorEnabled === true)
        .map((track) => track.id)
      const snap = transport.getSnapshot()
      const isAudioRecording =
        recordKindRef.current === 'audio' ||
        snap.phase === 'preparingMic' ||
        snap.phase === 'countIn' ||
        snap.phase === 'recording'
      if (activeIds.length === 0 || isAudioRecording) {
        return
      }

      if (isNativeAudioAvailable()) {
        if (!nativeMonitorActiveRef.current) {
          return
        }
        const myGen = ++monitorRequestGenRef.current
        void (async () => {
          try {
            const started =
              getNativeAudioBackend() === 'windows' && nativeMonitorModeRef.current === 'fx'
                ? await startWindowsFxMonitorPipeline(myGen, {
                    inputDeviceId: saved.inputDeviceId,
                    inputGainDb: saved.inputGainDb,
                  })
                : await startNativeMonitor(
                    buildNativeTrackStartOptions({
                      inputDeviceId: saved.inputDeviceId,
                      inputGainDb: saved.inputGainDb,
                    }),
                  )
            if (!started || myGen !== monitorRequestGenRef.current) {
              return
            }
            const latestIds = projectRef.current.tracks
              .filter((track) => track.kind === 'audio' && track.monitorEnabled === true)
              .map((track) => track.id)
            if (latestIds.length === 0) {
              stopSharedMonitorStream()
              return
            }
            if (started.outputWarning) {
              setUi((prev) => ({
                ...prev,
                notice: started.outputWarning!,
              }))
            } else if (started.fellBackToDefault) {
              setUi((prev) => ({
                ...prev,
                notice: '選択した入力デバイスが見つからないため既定の入力を使用しました',
              }))
            }
          } catch (error) {
            if (myGen !== monitorRequestGenRef.current) {
              return
            }
            const latestProject = projectRef.current
            for (const track of latestProject.tracks) {
              if (track.kind === 'audio' && track.monitorEnabled === true) {
                toggleMonitor(latestProject.id, track.id, false)
              }
            }
            stopSharedMonitorStream()
            setUi((prev) => ({
              ...prev,
              notice: formatMicErrorNotice(error),
            }))
          }
        })()
        return
      }

      const myGen = ++monitorRequestGenRef.current
      stopSharedMonitorStream()
      void (async () => {
        try {
          const mediaDevices = globalThis.navigator?.mediaDevices
          if (!mediaDevices || typeof mediaDevices.getUserMedia !== 'function') {
            return
          }
          const acquired = await acquireAudioInputStream(
            saved.inputDeviceId,
            audioEngine.getAudioContext()?.sampleRate,
          )
          if (myGen !== monitorRequestGenRef.current) {
            stopStreamTracks(acquired.stream)
            return
          }
          attachMonitorStream(acquired.stream, myGen)
          const latestIds = projectRef.current.tracks
            .filter((track) => track.kind === 'audio' && track.monitorEnabled === true)
            .map((track) => track.id)
          if (latestIds.length > 0) {
            const ok = audioEngine.setMonitorInput(
              latestIds,
              acquired.stream,
              inputChannelModeRef.current,
              inputGainDbRef.current,
            )
            if (!ok) {
              handleMonitorConnectFailure({ stopStream: true })
              return
            }
            void audioEngine.recoverMonitorAudio()
            if (acquired.fellBackToDefault) {
              setUi((prev) => ({
                ...prev,
                notice: '選択した入力デバイスが見つからないため既定の入力を使用しました',
              }))
            }
          } else {
            stopSharedMonitorStream()
          }
        } catch (error) {
          if (myGen !== monitorRequestGenRef.current) {
            return
          }
          const latestProject = projectRef.current
          for (const track of latestProject.tracks) {
            if (track.kind === 'audio' && track.monitorEnabled === true) {
              toggleMonitor(latestProject.id, track.id, false)
            }
          }
          audioEngine.setMonitorInput([], null)
          setUi((prev) => ({
            ...prev,
            notice: formatMicErrorNotice(error),
          }))
        }
      })()
    },
    [
      audioEngine,
      buildNativeTrackStartOptions,
      startWindowsFxMonitorPipeline,
      transport,
      projectRef,
      recordKindRef,
      stopSharedMonitorStream,
      handleMonitorConnectFailure,
      attachMonitorStream,
      toggleMonitor,
      setUi,
    ],
  )

  const toggleTrackMonitor = useCallback(
    (trackId: string) => {
      if (isReadOnlyRef.current) {
        return
      }
      const currentProject = projectRef.current
      const target = currentProject.tracks.find((track) => track.id === trackId)
      if (!target || target.kind !== 'audio') {
        return
      }
      const currentlyEnabled = target.monitorEnabled === true
      const hasLiveNonNativeStream =
        sharedMonitorStreamRef.current !== null &&
        sharedMonitorStreamRef.current.getAudioTracks().some((t) => t.readyState === 'live')
      const isNonNativeZombieOn =
        currentlyEnabled && !isNativeAudioAvailable() && !hasLiveNonNativeStream

      if (currentlyEnabled && !isNonNativeZombieOn) {
        monitorRequestGenRef.current += 1
        toggleMonitor(currentProject.id, trackId, false)
        const nextTracks = currentProject.tracks.map((track) =>
          track.id === trackId ? { ...track, monitorEnabled: false } : track,
        )
        syncOrReleaseMonitorStream(nextTracks)
        if (!nextTracks.some((track) => track.kind === 'audio' && track.monitorEnabled === true)) {
          setUi((prev) =>
            prev.notice?.startsWith('モニター ON：') ? { ...prev, notice: null } : prev,
          )
        }
        return
      }
      if (isNonNativeZombieOn && sharedMonitorStreamRef.current) {
        stopSharedMonitorStream()
      }

      // Configure iOS AudioSession before creating/resuming AudioContext in the user gesture stack
      configureIosAudioSession('play-and-record')
      void audioEngine.resumeAudio()
      toggleMonitor(currentProject.id, trackId, true)

      const nextTracks = currentProject.tracks.map((track) =>
        track.id === trackId ? { ...track, monitorEnabled: true } : track,
      )
      const nextMonitorIds = nextTracks
        .filter((track) => track.kind === 'audio' && track.monitorEnabled === true)
        .map((track) => track.id)
      const inaudibleReason = getTrackInaudibleReason(target, nextTracks)

      const showMonitorNotice = () => {
        const directModeHint =
          getNativeAudioBackend() === 'windows' && nativeMonitorModeRef.current === 'direct'
            ? '（現在ダイレクト生音モード：FX を聴くには設定で「FX 経由」へ切替）'
            : ''
        const inaudibleMsg =
          inaudibleReason === 'other-solo'
            ? 'モニター ON：他のトラックがソロ（S）中のためモニター音が出ません'
            : inaudibleReason === 'muted'
              ? 'モニター ON：トラックがミュート（M）中のためモニター音が出ません'
              : null
        if (!monitorTipShownRef.current) {
          monitorTipShownRef.current = true
          setUi((prev) => ({
            ...prev,
            notice:
              inaudibleMsg !== null
                ? `${inaudibleMsg}（ハウリング防止のためイヤホン／ヘッドホン推奨）${directModeHint}`
                : `モニター ON：ハウリング防止のためイヤホン／ヘッドホンの使用を推奨します${directModeHint}`,
          }))
        } else if (inaudibleMsg !== null) {
          setUi((prev) => ({
            ...prev,
            notice: `${inaudibleMsg}${directModeHint}`,
          }))
        } else if (directModeHint) {
          setUi((prev) => ({
            ...prev,
            notice: `モニター ON${directModeHint}`,
          }))
        }
      }

      if (isNativeAudioAvailable()) {
        const isWinFx =
          getNativeAudioBackend() === 'windows' && nativeMonitorModeRef.current === 'fx'
        if (nativeMonitorActiveRef.current && (!isWinFx || nativeInputBridgeRef.current !== null)) {
          if (isWinFx && nativeInputBridgeRef.current) {
            audioEngine.setMonitorInputNode?.(nextMonitorIds, nativeInputBridgeRef.current.node)
          } else if (getNativeAudioBackend() === 'windows' && !isWinFx) {
            const nextGain = computeDirectMonitorGain(nextTracks)
            if (nextGain !== lastDirectMonitorGainRef.current) {
              lastDirectMonitorGainRef.current = nextGain
              void startNativeMonitor(
                buildNativeTrackStartOptions({ tracks: nextTracks, monitorMode: 'direct' }),
              ).catch(() => {})
            }
          }
          showMonitorNotice()
          return
        }
        const myGen = ++monitorRequestGenRef.current
        void (async () => {
          try {
            const started = isWinFx
              ? await startWindowsFxMonitorPipeline(myGen, { fallbackTrackIds: nextMonitorIds })
              : await startNativeMonitor(
                  buildNativeTrackStartOptions({ tracks: nextTracks }),
                )
            if (!started) {
              return
            }
            if (myGen !== monitorRequestGenRef.current) {
              void stopNativeMonitor('track').catch(() => {})
              return
            }
            nativeMonitorActiveRef.current = true
            const latestIds = projectRef.current.tracks
              .filter((track) => track.kind === 'audio' && track.monitorEnabled === true)
              .map((track) => track.id)
            const trackStillExists = projectRef.current.tracks.some(
              (track) => track.id === trackId && track.kind === 'audio',
            )
            if (latestIds.length === 0 && !trackStillExists) {
              stopSharedMonitorStream()
              return
            }
            if (started.outputWarning) {
              setUi((prev) => ({
                ...prev,
                notice: started.outputWarning!,
              }))
            } else if (started.fellBackToDefault) {
              setUi((prev) => ({
                ...prev,
                notice: '選択した入力デバイスが見つからないため既定の入力を使用しました',
              }))
            } else {
              showMonitorNotice()
            }
          } catch (error) {
            if (myGen !== monitorRequestGenRef.current) {
              return
            }
            toggleMonitor(currentProject.id, trackId, false)
            stopSharedMonitorStream()
            setUi((prev) => ({
              ...prev,
              notice: formatMicErrorNotice(error),
            }))
          }
        })()
        return
      }

      const existingStream = sharedMonitorStreamRef.current
      if (
        existingStream &&
        existingStream.getAudioTracks().some((t) => t.readyState === 'live')
      ) {
        const ok = audioEngine.setMonitorInput(
          nextMonitorIds,
          existingStream,
          inputChannelModeRef.current,
          inputGainDbRef.current,
        )
        if (!ok) {
          handleMonitorConnectFailure({ trackId, stopStream: false })
          return
        }
        void audioEngine.recoverMonitorAudio()
        showMonitorNotice()
        return
      }

      const myGen = ++monitorRequestGenRef.current
      void (async () => {
        try {
          if (typeof globalThis.isSecureContext === 'boolean' && !globalThis.isSecureContext) {
            throw new MicRecorderError('insecure-context', 'Insecure context')
          }
          const mediaDevices = globalThis.navigator?.mediaDevices
          if (!mediaDevices || typeof mediaDevices.getUserMedia !== 'function') {
            throw new MicRecorderError('not-supported', 'getUserMedia unavailable')
          }
          const acquired = await acquireAudioInputStream(
            inputDeviceIdRef.current,
            audioEngine.getAudioContext()?.sampleRate,
          )
          if (myGen !== monitorRequestGenRef.current) {
            stopStreamTracks(acquired.stream)
            return
          }
          attachMonitorStream(acquired.stream, myGen)
          const latestIds = projectRef.current.tracks
            .filter((track) => track.kind === 'audio' && track.monitorEnabled === true)
            .map((track) => track.id)
          const activeIds = latestIds.length > 0 ? latestIds : nextMonitorIds
          const ok = audioEngine.setMonitorInput(
            activeIds,
            acquired.stream,
            inputChannelModeRef.current,
            inputGainDbRef.current,
          )
          if (!ok) {
            handleMonitorConnectFailure({
              trackId,
              stopStream: !latestIds.some((id) => id !== trackId),
            })
            return
          }
          void audioEngine.recoverMonitorAudio()
          if (acquired.fellBackToDefault) {
            setUi((prev) => ({
              ...prev,
              notice: '選択した入力デバイスが見つからないため既定の入力を使用しました',
            }))
          } else {
            showMonitorNotice()
          }
        } catch (error) {
          if (myGen !== monitorRequestGenRef.current) {
            return
          }
          toggleMonitor(currentProject.id, trackId, false)
          audioEngine.setMonitorInput([], null)
          setUi((prev) => ({
            ...prev,
            notice: formatMicErrorNotice(error),
          }))
        }
      })()
    },
    [
      audioEngine,
      buildNativeTrackStartOptions,
      startWindowsFxMonitorPipeline,
      projectRef,
      isReadOnlyRef,
      toggleMonitor,
      syncOrReleaseMonitorStream,
      stopSharedMonitorStream,
      handleMonitorConnectFailure,
      attachMonitorStream,
      setUi,
    ],
  )

  return {
    manualLatencyOffsetMs,
    manualLatencyOffsetMsRef,
    setManualLatencyOffsetMs,
    inputChannelMode,
    inputChannelModeRef,
    setInputChannelMode,
    inputDeviceId,
    inputDeviceIdRef,
    setInputDeviceId,
    inputGainDb,
    inputGainDbRef,
    setInputGainDb,
    preferredBufferSize,
    preferredBufferSizeRef,
    setPreferredBufferSize,
    nativeMonitorMode,
    nativeMonitorModeRef,
    setNativeMonitorMode,
    outputDeviceId,
    outputDeviceWarning,
    setOutputDeviceId,
    supportsOutputDeviceSelection,
    metronomeVolume,
    setMetronomeVolume,
    lowLatencyMonitorMode,
    setLowLatencyMonitorMode,
    getEstimatedRoundTripLatencyMs,
    getAudioLatencyBreakdown,
    playCalibrationClick,
    playOutputTestTone,
    toggleTrackMonitor,
    syncOrReleaseMonitorStream,
    resetMonitorOnProjectChange,
    disposeMonitor,
    getLiveSharedMonitorStream,
  }
}
