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
} from '../../audio/nativeAudioInput.ts'
import type { createWebAudioEngine } from '../../audio/webAudioEngine.ts'
import { getTrackInaudibleReason } from '../../domain/audible.ts'
import {
  loadAudioCalibration,
  saveAudioCalibration,
  type NativeBufferSize,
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

  const manualLatencyOffsetMsRef = useRef(manualLatencyOffsetMs)
  const inputChannelModeRef = useRef(inputChannelMode)
  const inputDeviceIdRef = useRef(inputDeviceId)
  const outputDeviceIdRef = useRef(outputDeviceId)
  const metronomeVolumeRef = useRef(metronomeVolume)
  const lowLatencyMonitorModeRef = useRef(lowLatencyMonitorMode)
  const inputGainDbRef = useRef(inputGainDb)
  const preferredBufferSizeRef = useRef(preferredBufferSize)

  useLayoutEffect(() => {
    manualLatencyOffsetMsRef.current = manualLatencyOffsetMs
    inputChannelModeRef.current = inputChannelMode
    inputDeviceIdRef.current = inputDeviceId
    outputDeviceIdRef.current = outputDeviceId
    metronomeVolumeRef.current = metronomeVolume
    lowLatencyMonitorModeRef.current = lowLatencyMonitorMode
    inputGainDbRef.current = inputGainDb
    preferredBufferSizeRef.current = preferredBufferSize
  }, [
    manualLatencyOffsetMs,
    inputChannelMode,
    inputDeviceId,
    outputDeviceId,
    metronomeVolume,
    lowLatencyMonitorMode,
    inputGainDb,
    preferredBufferSize,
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
      if (isNativeAudioAvailable() && nativeMonitorActiveRef.current) {
        void startNativeMonitor({
          inputDeviceId: inputDeviceIdRef.current,
          channelMode: saved.inputChannelMode,
          outputEnabled: true,
          scope: 'track',
          inputGainDb: inputGainDbRef.current,
          preferredBufferSize: preferredBufferSizeRef.current,
        }).catch(() => {})
      }
    },
    [audioEngine],
  )

  const setInputGainDb = useCallback(
    (gainDb: number) => {
      const saved = saveAudioCalibration({ inputGainDb: gainDb })
      inputGainDbRef.current = saved.inputGainDb
      setInputGainDbState(saved.inputGainDb)
      audioEngine.setMonitorInputGainDb(saved.inputGainDb)
      if (isNativeAudioAvailable() && nativeMonitorActiveRef.current) {
        void startNativeMonitor({
          inputDeviceId: inputDeviceIdRef.current,
          channelMode: inputChannelModeRef.current,
          outputEnabled: true,
          scope: 'track',
          inputGainDb: saved.inputGainDb,
          preferredBufferSize: preferredBufferSizeRef.current,
        }).catch(() => {})
      }
    },
    [audioEngine],
  )

  const setPreferredBufferSize = useCallback(
    (size: NativeBufferSize) => {
      const saved = saveAudioCalibration({ preferredBufferSize: size })
      preferredBufferSizeRef.current = saved.preferredBufferSize
      setPreferredBufferSizeState(saved.preferredBufferSize)
      if (isNativeAudioAvailable() && nativeMonitorActiveRef.current) {
        void startNativeMonitor({
          inputDeviceId: inputDeviceIdRef.current,
          channelMode: inputChannelModeRef.current,
          outputEnabled: true,
          scope: 'track',
          inputGainDb: inputGainDbRef.current,
          preferredBufferSize: saved.preferredBufferSize,
        }).catch(() => {})
      } else if (getNativeAudioBackend() === 'windows' && audioEngine.getAudioContext()) {
        void configureNativePlaybackOutput({
          preferredBufferSize: saved.preferredBufferSize,
          enabled: true,
        }).catch(() => {})
      }
    },
    [audioEngine],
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
    if (nativeMonitorActiveRef.current) {
      nativeMonitorActiveRef.current = false
      void stopNativeMonitor('track').catch(() => {})
    }
    audioEngine.setMonitorInput([], null)
    const stream = sharedMonitorStreamRef.current
    sharedMonitorStreamRef.current = null
    stopStreamTracks(stream)
  }, [audioEngine, detachMonitorTrackListeners])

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
    [audioEngine, transport, projectRef, recordKindRef, stopSharedMonitorStream],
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
            const started = await startNativeMonitor({
              inputDeviceId: saved.inputDeviceId,
              channelMode: inputChannelModeRef.current,
              outputEnabled: true,
              scope: 'track',
              inputGainDb: saved.inputGainDb,
              preferredBufferSize: preferredBufferSizeRef.current,
            })
            if (myGen !== monitorRequestGenRef.current) {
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
                ? `${inaudibleMsg}（ハウリング防止のためイヤホン／ヘッドホン推奨）`
                : 'モニター ON：ハウリング防止のためイヤホン／ヘッドホンの使用を推奨します',
          }))
        } else if (inaudibleMsg !== null) {
          setUi((prev) => ({
            ...prev,
            notice: inaudibleMsg,
          }))
        }
      }

      if (isNativeAudioAvailable()) {
        if (nativeMonitorActiveRef.current) {
          showMonitorNotice()
          return
        }
        const myGen = ++monitorRequestGenRef.current
        void (async () => {
          try {
            const started = await startNativeMonitor({
              inputDeviceId: inputDeviceIdRef.current,
              channelMode: inputChannelModeRef.current,
              outputEnabled: true,
              scope: 'track',
              inputGainDb: inputGainDbRef.current,
              preferredBufferSize: preferredBufferSizeRef.current,
            })
            if (myGen !== monitorRequestGenRef.current) {
              void stopNativeMonitor('track').catch(() => {})
              return
            }
            nativeMonitorActiveRef.current = true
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
            } else {
              showMonitorNotice()
            }
          } catch (error) {
            if (myGen !== monitorRequestGenRef.current) {
              return
            }
            toggleMonitor(currentProject.id, trackId, false)
            nativeMonitorActiveRef.current = false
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
