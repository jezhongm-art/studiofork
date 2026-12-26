import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  AudioFileImportError,
  buildImportedAudioClipMeta,
  decodeAudioFileForImport,
} from '../audio/audioFileImport.ts'
import { createMicRecorder, formatMicErrorNotice, MicRecorderError } from '../audio/micRecorder.ts'
import { buildAudioCaptureConstraints } from '../audio/monoInputMixer.ts'
import { createWebAudioEngine } from '../audio/webAudioEngine.ts'
import {
  createInitialWebMidiStatus,
  createWebMidiAdapter,
  type WebMidiAdapter,
} from '../audio/webMidiAdapter.ts'
import { isTrackAudible } from '../domain/audible.ts'
import { cloneClipForPaste, moveClipToTick } from '../domain/clipEdit.ts'
import {
  countProjectMidiNotes,
  createMidiRecordingSession,
  formatMidiPitch,
  type MidiRecordingSession,
} from '../domain/midi.ts'
import {
  getEffectiveClipDurationTicks,
  getTicksPerBeat,
  ticksToBarBeatTick,
  ticksToSeconds,
} from '../domain/timebase.ts'
import { createEmptyTrack } from '../domain/seedProjects.ts'
import { createId } from '../domain/uuid.ts'
import { getAssetStore } from '../storage/assetStore.ts'
import {
  loadAudioCalibration,
  saveAudioCalibration,
} from '../storage/audioCalibrationStore.ts'
import { loadCloudStoragePrefs } from '../storage/cloudStoragePrefsStore.ts'
import {
  MIN_CLIP_TICKS,
  type ActiveModal,
  type AssetPeaksResult,
  type AutomationLaneKind,
  type AutoPitchTrackStatus,
  type Clip,
  type DockTab,
  type DrawerTab,
  type FxCategory,
  type InputChannelMode,
  type MobileOverlay,
  type NamTrackStatus,
  type Project,
  type RecordingAssetRecord,
  type StudioUiState,
  type Tick,
  type Track,
  type WebMidiStatus,
} from '../types/studio.ts'
import { useProjects } from './projectsContext.ts'
import {
  StudioSessionContext,
  type CopiedClipState,
  type LiveMidiTarget,
  type StudioSessionContextValue,
} from './studioSessionContext.ts'

export const MIN_PX_PER_BEAT = 24
export const MAX_PX_PER_BEAT = 240
export const DEFAULT_PX_PER_BEAT = 64

interface StudioSessionProviderProps {
  readonly project: Project
  readonly children: ReactNode
}

function formatFlushErrorNotice(
  errorCode?: 'quota' | 'security' | 'readonly' | 'unknown',
): string {
  switch (errorCode) {
    case 'quota':
      return '保存容量上限に達したため、録音クリップのメタデータ保存を中止しました（音声データも自動削除済み）。'
    case 'security':
      return 'ブラウザ設定によりローカル保存が制限されているため、録音を確定できませんでした。'
    case 'readonly':
      return '読み取り専用モードのため、録音を保存できませんでした。'
    default:
      return '録音データの確定保存に失敗したため、一時音声データを破棄しました。'
  }
}

function stopStreamTracks(stream: MediaStream | null): void {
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

export function StudioSessionProvider({ project, children }: StudioSessionProviderProps) {
  const {
    commitRecordingAndFlush,
    deleteTrack,
    deleteClip,
    splitClip,
    moveClip,
    pasteClip,
    deleteMidiNote,
    deleteAutomationPoint,
    toggleMonitor,
    isReadOnly,
  } = useProjects()

  const [assetStore] = useState(() => getAssetStore())
  const [engine] = useState(() =>
    createWebAudioEngine({
      initialProject: project,
      assetStore,
    }),
  )
  const { transport, audioEngine } = engine

  const [micRecorder] = useState(() =>
    createMicRecorder({
      getAudioContext: () => audioEngine.getAudioContext(),
    }),
  )

  const projectRef = useRef<Project>(project)
  const isReadOnlyRef = useRef(isReadOnly)
  useLayoutEffect(() => {
    projectRef.current = project
    isReadOnlyRef.current = isReadOnly
  }, [project, isReadOnly])

  const sessionGenRef = useRef(0)
  const countInTimerRef = useRef<number | null>(null)
  const recordStartTickRef = useRef<Tick | null>(null)
  const recordTrackIdRef = useRef<string | null>(null)
  const recordBpmRef = useRef<number | null>(null)
  const recordKindRef = useRef<'audio' | 'midi' | null>(null)
  const midiSessionRef = useRef<MidiRecordingSession | null>(null)
  const midiAdapterRef = useRef<WebMidiAdapter | null>(null)
  const activeMidiSourceKeysRef = useRef<Set<string>>(new Set())
  const lastMidiNoteRef = useRef<string | null>(null)
  const lastMidiNoteListenersRef = useRef<Set<(label: string | null) => void>>(new Set())
  const committingRef = useRef(false)
  const wasPlayingRef = useRef(false)
  const sharedMonitorStreamRef = useRef<MediaStream | null>(null)
  const monitorRequestGenRef = useRef(0)
  const monitorTipShownRef = useRef(false)
  const lastMonitorProjectIdRef = useRef(project.id)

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
  const [metronomeVolume, setMetronomeVolumeState] = useState<number>(
    initialCalibration.metronomeVolume,
  )
  const [lowLatencyMonitorMode, setLowLatencyMonitorModeState] = useState<boolean>(
    initialCalibration.lowLatencyMonitorMode,
  )

  const manualLatencyOffsetMsRef = useRef(manualLatencyOffsetMs)
  const inputChannelModeRef = useRef(inputChannelMode)
  const inputDeviceIdRef = useRef(inputDeviceId)
  const outputDeviceIdRef = useRef(outputDeviceId)
  const metronomeVolumeRef = useRef(metronomeVolume)
  const lowLatencyMonitorModeRef = useRef(lowLatencyMonitorMode)

  useLayoutEffect(() => {
    manualLatencyOffsetMsRef.current = manualLatencyOffsetMs
    inputChannelModeRef.current = inputChannelMode
    inputDeviceIdRef.current = inputDeviceId
    outputDeviceIdRef.current = outputDeviceId
    metronomeVolumeRef.current = metronomeVolume
    lowLatencyMonitorModeRef.current = lowLatencyMonitorMode
  }, [
    manualLatencyOffsetMs,
    inputChannelMode,
    inputDeviceId,
    outputDeviceId,
    metronomeVolume,
    lowLatencyMonitorMode,
  ])

  const supportsOutputDeviceSelection = useMemo(
    () => audioEngine.supportsOutputDeviceSelection(),
    [audioEngine],
  )

  useEffect(() => {
    audioEngine.setMonitorChannelMode(inputChannelModeRef.current)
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
      return true
    },
    [audioEngine],
  )

  const getEstimatedRoundTripLatencyMs = useCallback(
    () => audioEngine.getEstimatedRoundTripLatencyMs(),
    [audioEngine],
  )

  const playCalibrationClick = useCallback(
    (isAccent: boolean) => {
      void audioEngine.resumeAudio()
      audioEngine.playCountInClick(isAccent)
    },
    [audioEngine],
  )

  const stopSharedMonitorStream = useCallback(() => {
    audioEngine.setMonitorInput([], null)
    const stream = sharedMonitorStreamRef.current
    sharedMonitorStreamRef.current = null
    stopStreamTracks(stream)
  }, [audioEngine])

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

      if (isLive && stream) {
        audioEngine.setMonitorInput(activeIds, stream, inputChannelModeRef.current)
      }
    },
    [audioEngine, transport, stopSharedMonitorStream],
  )

  const [recordingKind, setRecordingKind] = useState<'audio' | 'midi' | null>(null)
  const [pendingDeleteTrackId, setPendingDeleteTrackId] = useState<string | null>(null)
  const [copiedClip, setCopiedClip] = useState<CopiedClipState | null>(null)
  const [midiStatus, setMidiStatus] = useState<WebMidiStatus>(() => createInitialWebMidiStatus())
  const [peaksMap, setPeaksMap] = useState<Readonly<Record<string, AssetPeaksResult>>>({})
  const [autoPitchStatusByTrack, setAutoPitchStatusByTrack] = useState<
    Readonly<Record<string, AutoPitchTrackStatus>>
  >({})
  const [namStatusByTrack, setNamStatusByTrack] = useState<
    Readonly<Record<string, NamTrackStatus>>
  >({})

  const [ui, setUi] = useState<StudioUiState>(() => ({
    selectedTrackId: project.tracks[0]?.id ?? null,
    selectedClipId: null,
    selectedNoteId: null,
    selectedAutomationPointId: null,
    automationTrackId: null,
    activeAutomationLane: 'volume',
    pxPerBeat: DEFAULT_PX_PER_BEAT,
    dockOpen: false,
    activeDockTab: 'sequencer',
    activeFxCategory: 'dynamics',
    drawerOpen: false,
    activeDrawerTab: 'loops',
    mobileOverlay: 'none',
    activeModal: 'none',
    notice: null,
  }))

  const resolvedUi = useMemo<StudioUiState>(() => {
    const validSelectedTrack =
      ui.selectedTrackId &&
      project.tracks.some((track) => track.id === ui.selectedTrackId)
        ? ui.selectedTrackId
        : (project.tracks[0]?.id ?? null)

    const validSelectedClip =
      ui.selectedClipId &&
      project.tracks.some((track) =>
        track.clips.some((clip) => clip.id === ui.selectedClipId),
      )
        ? ui.selectedClipId
        : null

    const validAutomationTrack =
      ui.automationTrackId &&
      project.tracks.some((track) => track.id === ui.automationTrackId)
        ? ui.automationTrackId
        : null

    const selectedTrackObj =
      project.tracks.find((track) => track.id === validSelectedTrack) ?? null

    const validSelectedNote =
      ui.selectedNoteId &&
      selectedTrackObj &&
      selectedTrackObj.clips.some(
        (clip) =>
          clip.kind === 'midi' &&
          clip.notes?.some((note) => note.id === ui.selectedNoteId),
      )
        ? ui.selectedNoteId
        : null

    const autoCheckTrack =
      project.tracks.find(
        (track) => track.id === (validAutomationTrack ?? validSelectedTrack),
      ) ?? null
    const autoLane = autoCheckTrack?.automation?.[ui.activeAutomationLane]
    const validSelectedAutoPoint =
      ui.selectedAutomationPointId &&
      autoLane?.points.some((pt) => pt.id === ui.selectedAutomationPointId)
        ? ui.selectedAutomationPointId
        : null

    if (
      validSelectedTrack === ui.selectedTrackId &&
      validSelectedClip === ui.selectedClipId &&
      validAutomationTrack === ui.automationTrackId &&
      validSelectedNote === ui.selectedNoteId &&
      validSelectedAutoPoint === ui.selectedAutomationPointId
    ) {
      return ui
    }
    return {
      ...ui,
      selectedTrackId: validSelectedTrack,
      selectedClipId: validSelectedClip,
      automationTrackId: validAutomationTrack,
      selectedNoteId: validSelectedNote,
      selectedAutomationPointId: validSelectedAutoPoint,
    }
  }, [ui, project.tracks])

  const liveMidiTarget = useMemo<LiveMidiTarget>(() => {
    const armedMidi = project.tracks.find(
      (track) => track.kind === 'midi' && track.armed,
    )
    const selectedTrack =
      project.tracks.find((track) => track.id === resolvedUi.selectedTrackId) ?? null
    const candidate =
      armedMidi ?? (selectedTrack?.kind === 'midi' ? selectedTrack : null)
    if (!candidate) {
      return { track: null, isMutedFallback: false }
    }
    const audible = isTrackAudible(candidate, project.tracks)
    return { track: candidate, isMutedFallback: !audible }
  }, [project.tracks, resolvedUi.selectedTrackId])

  const liveMidiRouteTrackIdRef = useRef<string | null>(null)
  useLayoutEffect(() => {
    liveMidiRouteTrackIdRef.current =
      liveMidiTarget.track && !liveMidiTarget.isMutedFallback
        ? liveMidiTarget.track.id
        : null
  }, [liveMidiTarget])

  const clearCountInTimer = useCallback(() => {
    if (countInTimerRef.current !== null) {
      window.clearTimeout(countInTimerRef.current)
      countInTimerRef.current = null
    }
  }, [])

  const clearRecordingRefs = useCallback(() => {
    recordStartTickRef.current = null
    recordTrackIdRef.current = null
    recordBpmRef.current = null
    recordKindRef.current = null
    midiSessionRef.current = null
    setRecordingKind(null)
  }, [])

  const cancelCountIn = useCallback(() => {
    const phase = transport.getSnapshot().phase
    if (phase !== 'preparingMic' && phase !== 'countIn') {
      return
    }
    sessionGenRef.current += 1
    clearCountInTimer()
    const wasAudio = recordKindRef.current === 'audio'
    clearRecordingRefs()
    if (wasAudio) {
      micRecorder.abort()
    }
    transport.setRecording(false)
    transport.setPhase('idle', null)
    syncOrReleaseMonitorStream()
  }, [transport, micRecorder, clearCountInTimer, clearRecordingRefs, syncOrReleaseMonitorStream])

  const beginRecording = useCallback(
    (myGen: number) => {
      if (myGen !== sessionGenRef.current) {
        return
      }
      clearCountInTimer()
      const startTick = transport.getCurrentTick()
      recordStartTickRef.current = startTick
      recordBpmRef.current = projectRef.current.bpm
      if (recordKindRef.current === 'midi') {
        midiSessionRef.current?.beginRecording(startTick, performance.now())
      } else {
        micRecorder.start()
      }
      transport.setRecording(true)
      // Do not call setPhase('recording') before play(): play() checks isPlayingState() and transitions itself
      transport.play()
    },
    [transport, micRecorder, clearCountInTimer],
  )

  const startCountIn = useCallback(
    (myGen: number) => {
      clearCountInTimer()
      const currentProject = projectRef.current
      const bpm = recordBpmRef.current ?? currentProject.bpm
      const ts = currentProject.timeSignature
      const countInBeats = Math.max(1, ts.numerator)
      const beatMs = ticksToSeconds(getTicksPerBeat(ts), bpm) * 1000
      const startMs = performance.now()
      let nextBeat = 1

      const tickBeat = () => {
        if (myGen !== sessionGenRef.current) {
          return
        }
        if (nextBeat <= countInBeats) {
          transport.setPhase('countIn', nextBeat)
          try {
            audioEngine.playCountInClick(nextBeat === 1)
          } catch {
            // non-fatal click failure
          }
          const targetTime = startMs + nextBeat * beatMs
          nextBeat += 1
          const delay = Math.max(10, targetTime - performance.now())
          countInTimerRef.current = window.setTimeout(tickBeat, delay)
          return
        }
        beginRecording(myGen)
      }

      tickBeat()
    },
    [transport, audioEngine, clearCountInTimer, beginRecording],
  )

  const finalizeRecording = useCallback(
    async (autoLimitReached: boolean, forceFromStopped = false) => {
      const snap = transport.getSnapshot()
      if (committingRef.current) {
        return
      }
      if (!forceFromStopped && snap.phase !== 'recording') {
        return
      }

      committingRef.current = true
      const myGen = sessionGenRef.current
      const recKind = recordKindRef.current ?? 'audio'
      const rawStartTick = recordStartTickRef.current ?? transport.getCurrentTick()
      const trackId = recordTrackIdRef.current
      const bpm = recordBpmRef.current ?? projectRef.current.bpm
      const endTick = transport.getCurrentTick()

      if (snap.isPlaying) {
        transport.pause()
      }
      transport.setPhase('committing', null)

      if (recKind === 'midi') {
        try {
          const midiSession = midiSessionRef.current
          if (!midiSession || !trackId) {
            return
          }
          const midiResult = midiSession.finalize(endTick)
          if (myGen !== sessionGenRef.current) {
            return
          }
          if (midiResult.notes.length === 0) {
            setUi((prev) => ({
              ...prev,
              notice: 'MIDI ノートが入力されなかったためクリップを作成しませんでした。',
            }))
            return
          }

          const currentProject = projectRef.current
          const targetTrack = currentProject.tracks.find((track) => track.id === trackId)
          if (!targetTrack) {
            setUi((prev) => ({
              ...prev,
              notice: '録音先トラックが見つからないため保存できませんでした。',
            }))
            return
          }

          const clip: Clip = {
            id: createId(),
            kind: 'midi',
            name: `MIDI Take ${targetTrack.clips.length + 1}`,
            startTick: midiResult.startTick,
            durationTicks: Math.max(MIN_CLIP_TICKS, midiResult.durationTicks),
            assetId: null,
            notes: midiResult.notes,
          }

          const flushResult = await commitRecordingAndFlush(currentProject.id, [
            { trackId, clip },
          ])

          if (!flushResult.ok) {
            setUi((prev) => ({
              ...prev,
              notice: formatFlushErrorNotice(flushResult.errorCode),
            }))
            return
          }

          setUi((prev) => ({
            ...prev,
            selectedTrackId: trackId,
            selectedClipId: clip.id,
            selectedNoteId: null,
            notice: midiResult.limitReached
              ? 'MIDI ノート数上限（1クリップ 1,024 / プロジェクト 4,096）に達したため一部ノートを省略しました。'
              : null,
          }))
        } catch (error) {
          console.warn('[midi]', {
            event: 'finalize-failed',
            error: String(error),
          })
          if (myGen === sessionGenRef.current) {
            setUi((prev) => ({
              ...prev,
              notice: 'MIDI 録音の確定処理中にエラーが発生しました。',
            }))
          }
        } finally {
          committingRef.current = false
          clearRecordingRefs()
          if (myGen === sessionGenRef.current) {
            transport.setRecording(false)
            transport.setPhase('idle', null)
          }
        }
        return
      }

      const assetId = `asset:rec:${createId()}`

      let markedPending = false
      try {
        const storagePrefs = loadCloudStoragePrefs()
        const result = await micRecorder.stop({
          rawStartTick,
          bpm,
          assetId,
          manualOffsetMs: manualLatencyOffsetMsRef.current,
          autoTrimSilence: storagePrefs.autoTrimRecordingSilence,
        })
        if (myGen !== sessionGenRef.current) {
          return
        }
        if (!result || !trackId) {
          setUi((prev) => ({
            ...prev,
            notice: '録音が短すぎるため保存しませんでした。',
          }))
          return
        }

        const currentProject = projectRef.current
        const targetTrack = currentProject.tracks.find((track) => track.id === trackId)
        if (!targetTrack) {
          setUi((prev) => ({
            ...prev,
            notice: '録音先トラックが見つからないため保存できませんでした。',
          }))
          return
        }

        // Write-ahead persistence: IDB WAV+peaks (with createdAt) -> COMMIT_RECORDING -> sync localStorage flush
        assetStore.markPendingAsset?.(assetId)
        markedPending = true

        const record: RecordingAssetRecord = {
          assetId,
          wavBlob: result.wavBlob,
          peaks: result.peaks,
          durationSec: result.durationSec,
          sampleRate: result.sampleRate,
          byteLength: result.byteLength,
          createdAt: Date.now(),
        }

        try {
          await assetStore.putRecording?.(record)
        } catch (error) {
          console.warn('[recorder]', {
            event: 'idb-write-ahead-failed',
            assetId,
            error: String(error),
          })
          const code =
            error && typeof error === 'object' && 'code' in error
              ? String((error as { code: unknown }).code)
              : 'unknown'
          setUi((prev) => ({
            ...prev,
            notice:
              code === 'quota'
                ? 'ブラウザの保存容量上限に達したため録音を保存できませんでした。'
                : '録音音声データの保存（IndexedDB）に失敗しました。',
          }))
          return
        }

        // Session invalidated while awaiting IDB write -> compensate and exit
        if (myGen !== sessionGenRef.current) {
          await assetStore.deleteRecording?.(assetId)
          return
        }

        const clip: Clip = {
          id: createId(),
          kind: 'audio',
          name: `Rec Take ${targetTrack.clips.length + 1}`,
          startTick: result.startTick,
          durationTicks: Math.max(MIN_CLIP_TICKS, result.durationTicks),
          assetId,
          durationSec: result.durationSec,
          recordedBpm: bpm,
        }

        const flushResult = await commitRecordingAndFlush(currentProject.id, [
          { trackId, clip },
        ])

        if (!flushResult.ok) {
          // Compensating delete keeps IndexedDB consistent with localStorage
          await assetStore.deleteRecording?.(assetId)
          setUi((prev) => ({
            ...prev,
            notice: formatFlushErrorNotice(flushResult.errorCode),
          }))
          return
        }

        setPeaksMap((prev) => ({
          ...prev,
          [assetId]: { status: 'ready', peaks: result.peaks },
        }))

        if (autoLimitReached || result.limitReached) {
          setUi((prev) => ({
            ...prev,
            notice: '最大録音上限（180秒 / 20MB）に到達したため録音を自動保存しました。',
          }))
        }
      } catch (error) {
        console.warn('[recorder]', {
          event: 'finalize-failed',
          assetId,
          error: String(error),
        })
        if (markedPending) {
          try {
            await assetStore.deleteRecording?.(assetId)
          } catch {
            // ignore compensation error
          }
        }
        if (myGen === sessionGenRef.current) {
          setUi((prev) => ({
            ...prev,
            notice: '録音の確定処理中にエラーが発生しました。',
          }))
        }
      } finally {
        if (markedPending) {
          assetStore.unmarkPendingAsset?.(assetId)
        }
        committingRef.current = false
        clearRecordingRefs()
        if (myGen === sessionGenRef.current) {
          transport.setRecording(false)
          transport.setPhase('idle', null)
        }
        syncOrReleaseMonitorStream()
      }
    },
    [
      transport,
      micRecorder,
      assetStore,
      commitRecordingAndFlush,
      clearRecordingRefs,
      syncOrReleaseMonitorStream,
    ],
  )

  useEffect(() => {
    micRecorder.setOnLimitReached(() => {
      void finalizeRecording(true)
    })
    return () => {
      micRecorder.setOnLimitReached(null)
    }
  }, [micRecorder, finalizeRecording])

  // Sync project BPM, loop range, and track mixer graph to Web Audio engine
  useEffect(() => {
    if (lastMonitorProjectIdRef.current !== project.id) {
      lastMonitorProjectIdRef.current = project.id
      monitorRequestGenRef.current += 1
      stopSharedMonitorStream()
    }
    audioEngine.syncProject(project)
    syncOrReleaseMonitorStream(project.tracks)
  }, [audioEngine, project, stopSharedMonitorStream, syncOrReleaseMonitorStream])

  useEffect(() => {
    transport.setBpm(project.bpm)
  }, [transport, project.bpm])

  useEffect(() => {
    transport.setLoop(project.loop)
  }, [transport, project.loop])

  // Lazy-fetch waveform peaks for audio clips in this project (StrictMode-safe)
  useEffect(() => {
    let active = true
    const assetIds = new Set<string>()
    for (const track of project.tracks) {
      for (const clip of track.clips) {
        if (clip.kind === 'audio' && clip.assetId) {
          assetIds.add(clip.assetId)
        }
      }
    }
    if (assetIds.size === 0) {
      return undefined
    }
    for (const assetId of assetIds) {
      void assetStore
        .getPeaks(assetId)
        .then((result) => {
          if (!active) return
          setPeaksMap((prev) => {
            const current = prev[assetId]
            if (current && current.status === result.status && current.peaks === result.peaks) {
              return prev
            }
            return { ...prev, [assetId]: result }
          })
        })
        .catch(() => {
          if (!active) return
          setPeaksMap((prev) => {
            const current = prev[assetId]
            if (current && current.status === 'missing') {
              return prev
            }
            return { ...prev, [assetId]: { status: 'missing', peaks: null } }
          })
        })
    }
    return () => {
      active = false
    }
  }, [assetStore, project.tracks])

  // Auto-commit recording only when transitioning from playing -> stopped (e.g. MAX_PROJECT_TICKS reached)
  useEffect(() => {
    return transport.subscribe(() => {
      const snap = transport.getSnapshot()
      const stoppedFromPlaying = wasPlayingRef.current && !snap.isPlaying
      wasPlayingRef.current = snap.isPlaying
      if (
        stoppedFromPlaying &&
        snap.isRecording &&
        !committingRef.current &&
        recordStartTickRef.current !== null
      ) {
        void finalizeRecording(false, true)
      }
    })
  }, [transport, finalizeRecording])

  // Web MIDI adapter lifecycle (explicit connect only, StrictMode-safe dispose/remount)
  useEffect(() => {
    const activeMidiKeys = activeMidiSourceKeysRef.current
    const adapter = createWebMidiAdapter({
      onNoteOn(inputId, channel, pitch, velocity) {
        const sourceKey = `midi:${inputId}:${channel}:${pitch}`
        activeMidiKeys.add(sourceKey)
        try {
          audioEngine.triggerKeyNoteOn(
            sourceKey,
            pitch,
            velocity,
            liveMidiRouteTrackIdRef.current,
          )
        } catch {
          // ignore live synth error
        }
        const label = formatMidiPitch(pitch)
        lastMidiNoteRef.current = label
        for (const listener of lastMidiNoteListenersRef.current) {
          listener(label)
        }

        if (recordKindRef.current === 'midi' && midiSessionRef.current) {
          const snap = transport.getSnapshot()
          if (snap.phase === 'countIn') {
            midiSessionRef.current.recordPrerollNoteOn(
              sourceKey,
              pitch,
              velocity,
              performance.now(),
            )
          } else if (snap.phase === 'recording') {
            midiSessionRef.current.noteOn(
              sourceKey,
              pitch,
              velocity,
              transport.getCurrentTick(),
            )
          }
        }
      },
      onNoteOff(inputId, channel, pitch) {
        const sourceKey = `midi:${inputId}:${channel}:${pitch}`
        activeMidiKeys.delete(sourceKey)
        try {
          audioEngine.triggerKeyNoteOff(sourceKey)
        } catch {
          // ignore
        }
        if (recordKindRef.current === 'midi' && midiSessionRef.current) {
          const snap = transport.getSnapshot()
          if (snap.phase === 'countIn') {
            midiSessionRef.current.recordPrerollNoteOff(sourceKey)
          } else if (snap.phase === 'recording') {
            midiSessionRef.current.noteOff(sourceKey, transport.getCurrentTick())
          }
        }
      },
      onInputDisconnected(inputId) {
        const prefix = `midi:${inputId}:`
        for (const key of Array.from(activeMidiKeys)) {
          if (key.startsWith(prefix)) {
            activeMidiKeys.delete(key)
            try {
              audioEngine.triggerKeyNoteOff(key)
            } catch {
              // ignore
            }
          }
        }
        if (recordKindRef.current === 'midi' && midiSessionRef.current) {
          midiSessionRef.current.releaseBySourcePrefix(
            prefix,
            transport.getCurrentTick(),
          )
        }
      },
      onStatusChange(nextStatus) {
        setMidiStatus(nextStatus)
      },
    })
    midiAdapterRef.current = adapter
    setMidiStatus(adapter.getStatus())

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (recordKindRef.current === 'midi' && midiSessionRef.current) {
          const tick = transport.getCurrentTick()
          midiSessionRef.current.releaseBySourcePrefix('midi:', tick)
          midiSessionRef.current.releaseBySourcePrefix('ui:', tick)
        }
        activeMidiKeys.clear()
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      adapter.dispose()
      if (midiAdapterRef.current === adapter) {
        midiAdapterRef.current = null
      }
      activeMidiKeys.clear()
    }
  }, [audioEngine, transport])

  const connectMidi = useCallback(async () => {
    await midiAdapterRef.current?.connect()
  }, [])

  const disconnectMidi = useCallback(() => {
    midiAdapterRef.current?.disconnect()
  }, [])

  const getCompressorReduction = useCallback(
    (trackId: string) => audioEngine.getCompressorReduction(trackId),
    [audioEngine],
  )

  // Unmount cleanup: invalidate session generation & synchronously release mic tracks ONLY (never commit async on unmount)
  useEffect(() => {
    const unsubAutoPitch = audioEngine.subscribeAutoPitchStatus((statusMap) => {
      setAutoPitchStatusByTrack((prev) => {
        const next: Record<string, AutoPitchTrackStatus> = {}
        let changed = false
        for (const [trackId, status] of statusMap.entries()) {
          next[trackId] = status
          if (prev[trackId] !== status) {
            changed = true
          }
        }
        if (!changed && Object.keys(prev).length === Object.keys(next).length) {
          return prev
        }
        return next
      })
    })
    const unsubNam = audioEngine.subscribeNamStatus((statusMap) => {
      setNamStatusByTrack((prev) => {
        const next: Record<string, NamTrackStatus> = {}
        let changed = false
        for (const [trackId, status] of statusMap.entries()) {
          next[trackId] = status
          if (prev[trackId] !== status) {
            changed = true
          }
        }
        if (!changed && Object.keys(prev).length === Object.keys(next).length) {
          return prev
        }
        return next
      })
    })
    return () => {
      unsubAutoPitch()
      unsubNam()
      sessionGenRef.current += 1
      monitorRequestGenRef.current += 1
      clearCountInTimer()
      clearRecordingRefs()
      micRecorder.abort()
      stopSharedMonitorStream()
      assetStore.releaseInactiveBuffers(new Set())
      audioEngine.dispose()
    }
  }, [
    assetStore,
    audioEngine,
    micRecorder,
    clearCountInTimer,
    clearRecordingRefs,
    stopSharedMonitorStream,
  ])

  const togglePlay = useCallback(() => {
    const snap = transport.getSnapshot()
    if (snap.phase === 'committing') {
      return
    }
    if (snap.phase === 'preparingMic' || snap.phase === 'countIn') {
      cancelCountIn()
      return
    }
    if (snap.phase === 'recording') {
      void finalizeRecording(false)
      return
    }
    if (snap.isPlaying) {
      transport.pause()
      return
    }
    transport.play()
  }, [transport, cancelCountIn, finalizeRecording])

  const stop = useCallback(() => {
    const snap = transport.getSnapshot()
    if (snap.phase === 'committing') {
      return
    }
    if (snap.phase === 'preparingMic' || snap.phase === 'countIn') {
      cancelCountIn()
      return
    }
    if (snap.phase === 'recording') {
      void finalizeRecording(false)
      return
    }
    transport.stop()
  }, [transport, cancelCountIn, finalizeRecording])

  const rewind = useCallback(() => {
    if (transport.getSnapshot().isInputLocked) {
      return
    }
    transport.seek(0)
  }, [transport])

  const toggleRecord = useCallback(() => {
    const snap = transport.getSnapshot()
    if (snap.phase === 'committing') {
      return
    }
    if (snap.phase === 'preparingMic' || snap.phase === 'countIn') {
      cancelCountIn()
      return
    }
    if (snap.phase === 'recording') {
      void finalizeRecording(false)
      return
    }
    if (isReadOnlyRef.current) {
      setUi((prev) => ({
        ...prev,
        notice: '読み取り専用モードのため録音を開始できません。',
      }))
      return
    }

    const armedTrack = projectRef.current.tracks.find(
      (track) => (track.kind === 'audio' || track.kind === 'midi') && track.armed,
    )
    if (!armedTrack) {
      setUi((prev) => ({
        ...prev,
        notice: '録音する Audio または MIDI トラックの R（Arm）をオンにしてください',
      }))
      return
    }

    // Priority 1 inside synchronous user gesture stack: resume AudioContext before async getUserMedia
    void audioEngine.resumeAudio()

    if (snap.isPlaying) {
      transport.pause()
    }

    const myGen = ++sessionGenRef.current
    clearCountInTimer()
    recordStartTickRef.current = transport.getCurrentTick()
    recordTrackIdRef.current = armedTrack.id
    recordBpmRef.current = projectRef.current.bpm

    setUi((prev) => (prev.notice ? { ...prev, notice: null } : prev))

    if (armedTrack.kind === 'midi') {
      // MIDI recording never requests microphone permission
      recordKindRef.current = 'midi'
      setRecordingKind('midi')
      midiSessionRef.current = createMidiRecordingSession({
        existingProjectNoteCount: countProjectMidiNotes(projectRef.current),
      })
      if (transport.getSnapshot().countInEnabled) {
        startCountIn(myGen)
      } else {
        beginRecording(myGen)
      }
      return
    }

    recordKindRef.current = 'audio'
    setRecordingKind('audio')
    transport.setPhase('preparingMic', null)

    void (async () => {
      try {
        const existingStream = sharedMonitorStreamRef.current
        const liveSharedStream =
          existingStream &&
          existingStream.getAudioTracks().some((t) => t.readyState === 'live')
            ? existingStream
            : null
        await micRecorder.prepare({
          sharedStream: liveSharedStream,
          inputChannelMode: inputChannelModeRef.current,
          inputDeviceId: inputDeviceIdRef.current,
        })
        if (myGen !== sessionGenRef.current) {
          return
        }
        if (transport.getSnapshot().countInEnabled) {
          startCountIn(myGen)
        } else {
          beginRecording(myGen)
        }
      } catch (error) {
        if (myGen !== sessionGenRef.current) {
          return
        }
        micRecorder.abort()
        clearRecordingRefs()
        transport.setRecording(false)
        transport.setPhase('idle', null)
        syncOrReleaseMonitorStream()
        setUi((prev) => ({
          ...prev,
          notice: formatMicErrorNotice(error),
        }))
      }
    })()
  }, [
    transport,
    audioEngine,
    micRecorder,
    cancelCountIn,
    finalizeRecording,
    clearCountInTimer,
    clearRecordingRefs,
    startCountIn,
    beginRecording,
    syncOrReleaseMonitorStream,
  ])

  const setInputDeviceId = useCallback(
    (deviceId: string) => {
      const saved = saveAudioCalibration({ inputDeviceId: deviceId })
      const changed = inputDeviceIdRef.current !== saved.inputDeviceId
      inputDeviceIdRef.current = saved.inputDeviceId
      setInputDeviceIdState(saved.inputDeviceId)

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
      if (activeIds.length === 0 || isAudioRecording || !sharedMonitorStreamRef.current) {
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
          const nextStream = await mediaDevices.getUserMedia({
            audio: buildAudioCaptureConstraints(saved.inputDeviceId),
          })
          if (myGen !== monitorRequestGenRef.current) {
            stopStreamTracks(nextStream)
            return
          }
          sharedMonitorStreamRef.current = nextStream
          const latestIds = projectRef.current.tracks
            .filter((track) => track.kind === 'audio' && track.monitorEnabled === true)
            .map((track) => track.id)
          if (latestIds.length > 0) {
            audioEngine.setMonitorInput(latestIds, nextStream, inputChannelModeRef.current)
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
    [audioEngine, transport, stopSharedMonitorStream, toggleMonitor],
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

      if (currentlyEnabled) {
        monitorRequestGenRef.current += 1
        toggleMonitor(currentProject.id, trackId, false)
        const nextTracks = currentProject.tracks.map((track) =>
          track.id === trackId ? { ...track, monitorEnabled: false } : track,
        )
        syncOrReleaseMonitorStream(nextTracks)
        return
      }

      // Synchronous user gesture stack: resume AudioContext before async getUserMedia
      void audioEngine.resumeAudio()
      toggleMonitor(currentProject.id, trackId, true)

      const nextTracks = currentProject.tracks.map((track) =>
        track.id === trackId ? { ...track, monitorEnabled: true } : track,
      )
      const nextMonitorIds = nextTracks
        .filter((track) => track.kind === 'audio' && track.monitorEnabled === true)
        .map((track) => track.id)
      const audible = isTrackAudible(target, nextTracks)

      const showMonitorNotice = () => {
        if (!monitorTipShownRef.current) {
          monitorTipShownRef.current = true
          setUi((prev) => ({
            ...prev,
            notice: audible
              ? 'モニター ON：ハウリング防止のためイヤホン／ヘッドホンの使用を推奨します'
              : 'モニター ON：トラックがミュート中のためモニター音が出ません（ハウリング防止のためイヤホン／ヘッドホン推奨）',
          }))
        } else if (!audible) {
          setUi((prev) => ({
            ...prev,
            notice: 'トラックがミュート中のためモニター音が出ません',
          }))
        }
      }

      const existingStream = sharedMonitorStreamRef.current
      if (
        existingStream &&
        existingStream.getAudioTracks().some((t) => t.readyState === 'live')
      ) {
        audioEngine.setMonitorInput(nextMonitorIds, existingStream, inputChannelModeRef.current)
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
          const stream = await mediaDevices.getUserMedia({
            audio: buildAudioCaptureConstraints(inputDeviceIdRef.current),
          })
          if (myGen !== monitorRequestGenRef.current) {
            stopStreamTracks(stream)
            return
          }
          sharedMonitorStreamRef.current = stream
          const latestIds = projectRef.current.tracks
            .filter((track) => track.kind === 'audio' && track.monitorEnabled === true)
            .map((track) => track.id)
          const activeIds = latestIds.length > 0 ? latestIds : nextMonitorIds
          audioEngine.setMonitorInput(activeIds, stream, inputChannelModeRef.current)
          showMonitorNotice()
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
    [audioEngine, toggleMonitor, syncOrReleaseMonitorStream],
  )

  const toggleMetronome = useCallback(() => {
    const next = !transport.getSnapshot().metronomeEnabled
    transport.setMetronomeEnabled(next)
  }, [transport])

  const toggleCountIn = useCallback(() => {
    const snap = transport.getSnapshot()
    if (snap.isInputLocked) {
      return
    }
    transport.setCountInEnabled(!snap.countInEnabled)
  }, [transport])

  const subscribeMicLevel = useCallback(
    (listener: (level: number) => void) => micRecorder.subscribeLevel(listener),
    [micRecorder],
  )

  const resumeAudio = useCallback(async () => {
    try {
      const status = await audioEngine.resumeAudio()
      if (status === 'error') {
        setUi((prev) => ({
          ...prev,
          notice: '音声エンジンを再開できませんでした。ブラウザの音声設定を確認してください。',
        }))
      }
    } catch {
      setUi((prev) => ({
        ...prev,
        notice: '音声エンジンを再開できませんでした。',
      }))
    }
  }, [audioEngine])

  const triggerKeyNoteOn = useCallback(
    (noteId: string, pitch: number, velocity = 0.8) => {
      try {
        audioEngine.triggerKeyNoteOn(
          noteId,
          pitch,
          velocity,
          liveMidiRouteTrackIdRef.current,
        )
      } catch {
        setUi((prev) => ({
          ...prev,
          notice: '試聴音の発音に失敗しました。',
        }))
      }
      if (recordKindRef.current === 'midi' && midiSessionRef.current) {
        const snap = transport.getSnapshot()
        const sourceKey = `ui:${noteId}`
        if (snap.phase === 'countIn') {
          midiSessionRef.current.recordPrerollNoteOn(
            sourceKey,
            pitch,
            velocity,
            performance.now(),
          )
        } else if (snap.phase === 'recording') {
          midiSessionRef.current.noteOn(
            sourceKey,
            pitch,
            velocity,
            transport.getCurrentTick(),
          )
        }
      }
    },
    [audioEngine, transport],
  )

  const triggerKeyNoteOff = useCallback(
    (noteId: string) => {
      try {
        audioEngine.triggerKeyNoteOff(noteId)
      } catch {
        // ignore release error
      }
      if (recordKindRef.current === 'midi' && midiSessionRef.current) {
        const snap = transport.getSnapshot()
        const sourceKey = `ui:${noteId}`
        if (snap.phase === 'countIn') {
          midiSessionRef.current.recordPrerollNoteOff(sourceKey)
        } else if (snap.phase === 'recording') {
          midiSessionRef.current.noteOff(sourceKey, transport.getCurrentTick())
        }
      }
    },
    [audioEngine, transport],
  )

  const triggerPad = useCallback(
    (padIndex: number, velocity = 0.9) => {
      try {
        audioEngine.triggerPad(padIndex, velocity)
      } catch {
        setUi((prev) => ({
          ...prev,
          notice: 'ドラムパッドの発音に失敗しました。',
        }))
      }
    },
    [audioEngine],
  )

  const getAssetPeaks = useCallback(
    (assetId: string | null): AssetPeaksResult => {
      if (!assetId) {
        return { status: 'missing', peaks: null }
      }
      return peaksMap[assetId] ?? { status: 'loading', peaks: null }
    },
    [peaksMap],
  )

  const seek = useCallback(
    (tick: Tick) => {
      if (transport.getSnapshot().isInputLocked) {
        return
      }
      transport.seek(tick)
    },
    [transport],
  )

  const selectTrack = useCallback((trackId: string | null) => {
    setUi((prev) =>
      prev.selectedTrackId === trackId &&
      prev.selectedClipId === null &&
      prev.selectedNoteId === null &&
      prev.selectedAutomationPointId === null
        ? prev
        : {
            ...prev,
            selectedTrackId: trackId,
            selectedClipId: null,
            selectedNoteId: null,
            selectedAutomationPointId: null,
          },
    )
  }, [])

  const selectClip = useCallback((trackId: string, clipId: string | null) => {
    setUi((prev) =>
      prev.selectedTrackId === trackId &&
      prev.selectedClipId === clipId &&
      prev.selectedNoteId === null
        ? prev
        : {
            ...prev,
            selectedTrackId: trackId,
            selectedClipId: clipId,
            selectedNoteId: null,
          },
    )
  }, [])

  const selectNote = useCallback((noteId: string | null) => {
    setUi((prev) =>
      prev.selectedNoteId === noteId
        ? prev
        : { ...prev, selectedNoteId: noteId, selectedAutomationPointId: null },
    )
  }, [])

  const selectAutomationPoint = useCallback((pointId: string | null) => {
    setUi((prev) =>
      prev.selectedAutomationPointId === pointId
        ? prev
        : { ...prev, selectedAutomationPointId: pointId, selectedNoteId: null },
    )
  }, [])

  const deleteSelectedNote = useCallback((): boolean => {
    const noteId = resolvedUi.selectedNoteId
    if (!noteId || isReadOnlyRef.current || transport.getSnapshot().isInputLocked) {
      return false
    }
    const currentProject = projectRef.current
    const track =
      currentProject.tracks.find((item) => item.id === resolvedUi.selectedTrackId) ?? null
    if (!track) {
      return false
    }
    const targetClip = track.clips.find(
      (clip) => clip.kind === 'midi' && clip.notes?.some((note) => note.id === noteId),
    )
    if (!targetClip) {
      setUi((prev) => ({ ...prev, selectedNoteId: null }))
      return false
    }
    deleteMidiNote(currentProject.id, track.id, targetClip.id, noteId)
    setUi((prev) => ({ ...prev, selectedNoteId: null }))
    return true
  }, [resolvedUi.selectedNoteId, resolvedUi.selectedTrackId, transport, deleteMidiNote])

  const deleteSelectedAutomationPoint = useCallback((): boolean => {
    const pointId = resolvedUi.selectedAutomationPointId
    if (!pointId || isReadOnlyRef.current || transport.getSnapshot().isInputLocked) {
      return false
    }
    const currentProject = projectRef.current
    const targetTrackId = resolvedUi.automationTrackId ?? resolvedUi.selectedTrackId
    const track =
      currentProject.tracks.find((item) => item.id === targetTrackId) ?? null
    if (!track) {
      return false
    }
    const lane = resolvedUi.activeAutomationLane
    const hasPoint = track.automation?.[lane]?.points.some((pt) => pt.id === pointId)
    if (!hasPoint) {
      setUi((prev) => ({ ...prev, selectedAutomationPointId: null }))
      return false
    }
    deleteAutomationPoint(currentProject.id, track.id, lane, pointId)
    setUi((prev) => ({ ...prev, selectedAutomationPointId: null }))
    return true
  }, [
    resolvedUi.selectedAutomationPointId,
    resolvedUi.automationTrackId,
    resolvedUi.selectedTrackId,
    resolvedUi.activeAutomationLane,
    transport,
    deleteAutomationPoint,
  ])

  const deleteSelectedClip = useCallback(() => {
    const targetClipId = resolvedUi.selectedClipId
    if (!targetClipId || isReadOnlyRef.current || transport.getSnapshot().isInputLocked) {
      return
    }
    const currentProject = projectRef.current
    const ownerTrack = currentProject.tracks.find((track) =>
      track.clips.some((clip) => clip.id === targetClipId),
    )
    if (!ownerTrack) {
      setUi((prev) => ({ ...prev, selectedClipId: null, activeModal: 'none' }))
      return
    }
    deleteClip(currentProject.id, ownerTrack.id, targetClipId)
    setUi((prev) => ({
      ...prev,
      selectedClipId: null,
      activeModal: prev.activeModal === 'deleteClip' ? 'none' : prev.activeModal,
    }))
  }, [resolvedUi.selectedClipId, transport, deleteClip])

  const requestDeleteTrack = useCallback(
    (trackId: string) => {
      if (isReadOnlyRef.current || transport.getSnapshot().isInputLocked) {
        return
      }
      if (!projectRef.current.tracks.some((t) => t.id === trackId)) {
        return
      }
      setPendingDeleteTrackId(trackId)
      setUi((prev) => ({ ...prev, mobileOverlay: 'none', activeModal: 'deleteTrack' }))
    },
    [transport],
  )

  const confirmDeleteTrack = useCallback(() => {
    const targetId = pendingDeleteTrackId
    if (!targetId || isReadOnlyRef.current || transport.getSnapshot().isInputLocked) {
      setPendingDeleteTrackId(null)
      setUi((prev) => (prev.activeModal === 'deleteTrack' ? { ...prev, activeModal: 'none' } : prev))
      return
    }
    const currentProject = projectRef.current
    const targetTrack = currentProject.tracks.find((track) => track.id === targetId)
    if (targetTrack) {
      deleteTrack(currentProject.id, targetId)
    }
    setPendingDeleteTrackId(null)
    setUi((prev) => ({
      ...prev,
      selectedTrackId: prev.selectedTrackId === targetId ? null : prev.selectedTrackId,
      selectedClipId: targetTrack?.clips.some((c) => c.id === prev.selectedClipId)
        ? null
        : prev.selectedClipId,
      automationTrackId: prev.automationTrackId === targetId ? null : prev.automationTrackId,
      activeModal: prev.activeModal === 'deleteTrack' ? 'none' : prev.activeModal,
      notice: targetTrack ? `トラック「${targetTrack.name}」を削除しました。` : prev.notice,
    }))
  }, [pendingDeleteTrackId, transport, deleteTrack])

  const copySelectedClip = useCallback((): boolean => {
    const targetClipId = resolvedUi.selectedClipId
    if (!targetClipId) {
      return false
    }
    const currentProject = projectRef.current
    for (const track of currentProject.tracks) {
      const clip = track.clips.find((c) => c.id === targetClipId)
      if (clip) {
        setCopiedClip({ clip, sourceTrackKind: track.kind })
        setUi((prev) => ({
          ...prev,
          notice: `クリップ「${clip.name}」をコピーしました。再生位置に合わせて貼付できます。`,
        }))
        return true
      }
    }
    return false
  }, [resolvedUi.selectedClipId])

  const pasteCopiedClip = useCallback((): boolean => {
    if (!copiedClip || isReadOnlyRef.current || transport.getSnapshot().isInputLocked) {
      return false
    }
    const currentProject = projectRef.current
    const selectedTrack =
      currentProject.tracks.find((t) => t.id === resolvedUi.selectedTrackId) ?? null
    const targetTrack =
      selectedTrack && selectedTrack.kind === copiedClip.sourceTrackKind
        ? selectedTrack
        : (currentProject.tracks.find((t) => t.kind === copiedClip.sourceTrackKind) ?? null)

    if (!targetTrack) {
      setUi((prev) => ({
        ...prev,
        notice: `貼り付け先の ${copiedClip.sourceTrackKind} トラックが見つかりません。同種トラックを追加してください。`,
      }))
      return false
    }

    const playheadTick = transport.getCurrentTick()
    const cloned = cloneClipForPaste(
      copiedClip.clip,
      playheadTick,
      createId,
      currentProject.bpm,
    )
    pasteClip(currentProject.id, targetTrack.id, cloned)
    setUi((prev) => ({
      ...prev,
      selectedTrackId: targetTrack.id,
      selectedClipId: cloned.id,
      selectedNoteId: null,
      notice: `「${cloned.name}」を ${targetTrack.name} の ${ticksToBarBeatTick(cloned.startTick, currentProject.timeSignature)} に貼り付けました。`,
    }))
    return true
  }, [copiedClip, resolvedUi.selectedTrackId, transport, pasteClip])

  const splitSelectedClipAtPlayhead = useCallback((): boolean => {
    const targetClipId = resolvedUi.selectedClipId
    if (!targetClipId || isReadOnlyRef.current || transport.getSnapshot().isInputLocked) {
      return false
    }
    const currentProject = projectRef.current
    let ownerTrack: (typeof currentProject.tracks)[number] | null = null
    let targetClip: Clip | null = null
    for (const track of currentProject.tracks) {
      const found = track.clips.find((c) => c.id === targetClipId)
      if (found) {
        ownerTrack = track
        targetClip = found
        break
      }
    }
    if (!ownerTrack || !targetClip) {
      return false
    }

    const playheadTick = transport.getCurrentTick()
    const effectiveDur = getEffectiveClipDurationTicks(targetClip, currentProject.bpm)
    const clipEnd = targetClip.startTick + effectiveDur
    if (
      playheadTick < targetClip.startTick + MIN_CLIP_TICKS ||
      playheadTick > clipEnd - MIN_CLIP_TICKS
    ) {
      setUi((prev) => ({
        ...prev,
        notice: `再生位置（${ticksToBarBeatTick(playheadTick, currentProject.timeSignature)}）がクリップの範囲外です。クリップの途中に再生位置を合わせてからカットしてください。`,
      }))
      return false
    }

    splitClip(currentProject.id, ownerTrack.id, targetClip.id, playheadTick)
    setUi((prev) => ({
      ...prev,
      notice: `「${targetClip.name}」を ${ticksToBarBeatTick(playheadTick, currentProject.timeSignature)} で2分割しました。`,
    }))
    return true
  }, [resolvedUi.selectedClipId, transport, splitClip])

  const nudgeSelectedClip = useCallback(
    (deltaTicks: number): boolean => {
      const targetClipId = resolvedUi.selectedClipId
      if (!targetClipId || isReadOnlyRef.current || transport.getSnapshot().isInputLocked) {
        return false
      }
      const currentProject = projectRef.current
      for (const track of currentProject.tracks) {
        const clip = track.clips.find((c) => c.id === targetClipId)
        if (clip) {
          const moved = moveClipToTick(clip, clip.startTick + deltaTicks, currentProject.bpm)
          if (moved.startTick !== clip.startTick) {
            moveClip(currentProject.id, track.id, clip.id, moved.startTick)
            return true
          }
          return false
        }
      }
      return false
    },
    [resolvedUi.selectedClipId, transport, moveClip],
  )

  const moveSelectedClipToPlayhead = useCallback((): boolean => {
    const targetClipId = resolvedUi.selectedClipId
    if (!targetClipId || isReadOnlyRef.current || transport.getSnapshot().isInputLocked) {
      return false
    }
    const currentProject = projectRef.current
    const playheadTick = transport.getCurrentTick()
    for (const track of currentProject.tracks) {
      const clip = track.clips.find((c) => c.id === targetClipId)
      if (clip) {
        const moved = moveClipToTick(clip, playheadTick, currentProject.bpm)
        if (moved.startTick !== clip.startTick) {
          moveClip(currentProject.id, track.id, clip.id, moved.startTick)
          setUi((prev) => ({
            ...prev,
            notice: `「${clip.name}」を再生位置（${ticksToBarBeatTick(moved.startTick, currentProject.timeSignature)}）へ移動しました。`,
          }))
          return true
        }
        return false
      }
    }
    return false
  }, [resolvedUi.selectedClipId, transport, moveClip])

  const setPxPerBeat = useCallback((nextPx: number) => {
    const clamped = Math.min(MAX_PX_PER_BEAT, Math.max(MIN_PX_PER_BEAT, Math.round(nextPx)))
    setUi((prev) => (prev.pxPerBeat === clamped ? prev : { ...prev, pxPerBeat: clamped }))
  }, [])

  const subscribeLastMidiNote = useCallback(
    (listener: (label: string | null) => void) => {
      const listeners = lastMidiNoteListenersRef.current
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    [],
  )

  const toggleDock = useCallback((tab?: DockTab) => {
    const isMobile =
      typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
    setUi((prev) => {
      const nextDockOpen = tab ? !(prev.dockOpen && prev.activeDockTab === tab) : !prev.dockOpen
      const nextTab = tab ?? prev.activeDockTab
      const clearNote = !nextDockOpen || nextTab !== 'sequencer'
      const clearAutoPoint =
        isMobile && nextTab !== 'mixer' && prev.automationTrackId === null
      return {
        ...prev,
        dockOpen: nextDockOpen,
        activeDockTab: nextTab,
        ...(clearNote ? { selectedNoteId: null } : {}),
        ...(clearAutoPoint ? { selectedAutomationPointId: null } : {}),
      }
    })
  }, [])

  const setActiveDockTab = useCallback((tab: DockTab) => {
    const isMobile =
      typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
    setUi((prev) => {
      const clearNote = tab !== 'sequencer'
      const clearAutoPoint =
        isMobile && tab !== 'mixer' && prev.automationTrackId === null
      return {
        ...prev,
        activeDockTab: tab,
        dockOpen: true,
        ...(clearNote ? { selectedNoteId: null } : {}),
        ...(clearAutoPoint ? { selectedAutomationPointId: null } : {}),
      }
    })
  }, [])

  const openTrackFx = useCallback((trackId: string, category?: FxCategory) => {
    const isMobile =
      typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
    setUi((prev) => ({
      ...prev,
      selectedTrackId: trackId,
      activeDockTab: 'fx',
      activeFxCategory:
        category ?? (prev.activeFxCategory === 'autopitch' ? 'dynamics' : prev.activeFxCategory),
      dockOpen: true,
      selectedNoteId: null,
      ...(isMobile && prev.automationTrackId === null
        ? { selectedAutomationPointId: null }
        : {}),
      ...(isMobile ? { mobileOverlay: 'dock' as const } : {}),
    }))
  }, [])

  const setActiveFxCategory = useCallback((category: FxCategory) => {
    setUi((prev) =>
      prev.activeFxCategory === category ? prev : { ...prev, activeFxCategory: category },
    )
  }, [])

  const openTrackAutomation = useCallback(
    (trackId: string, lane?: AutomationLaneKind) => {
      const isMobile =
        typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
      setUi((prev) => ({
        ...prev,
        selectedTrackId: trackId,
        activeDockTab: 'mixer',
        dockOpen: true,
        ...(lane ? { activeAutomationLane: lane } : {}),
        ...(isMobile
          ? { mobileOverlay: 'dock' as const }
          : { automationTrackId: trackId }),
      }))
    },
    [],
  )

  const toggleAutomationOverlay = useCallback((trackId: string) => {
    setUi((prev) => ({
      ...prev,
      selectedTrackId: trackId,
      automationTrackId: prev.automationTrackId === trackId ? null : trackId,
      selectedAutomationPointId: null,
    }))
  }, [])

  const setActiveAutomationLane = useCallback((lane: AutomationLaneKind) => {
    setUi((prev) =>
      prev.activeAutomationLane === lane
        ? prev
        : { ...prev, activeAutomationLane: lane, selectedAutomationPointId: null },
    )
  }, [])

  const toggleDrawer = useCallback((tab?: DrawerTab) => {
    setUi((prev) => {
      if (tab) {
        const shouldClose = prev.drawerOpen && prev.activeDrawerTab === tab
        return {
          ...prev,
          drawerOpen: !shouldClose,
          activeDrawerTab: tab,
        }
      }
      return { ...prev, drawerOpen: !prev.drawerOpen }
    })
  }, [])

  const setActiveDrawerTab = useCallback((tab: DrawerTab) => {
    setUi((prev) => ({ ...prev, activeDrawerTab: tab, drawerOpen: true }))
  }, [])

  const setMobileOverlay = useCallback((overlay: MobileOverlay) => {
    setUi((prev) => {
      if (prev.mobileOverlay === overlay) {
        return prev
      }
      const closingDock = overlay !== 'dock'
      const clearNote = closingDock && prev.selectedNoteId !== null
      const clearAutoPoint =
        closingDock && prev.automationTrackId === null && prev.selectedAutomationPointId !== null
      return {
        ...prev,
        mobileOverlay: overlay,
        ...(clearNote ? { selectedNoteId: null } : {}),
        ...(clearAutoPoint ? { selectedAutomationPointId: null } : {}),
      }
    })
  }, [])

  const openModal = useCallback((modal: Exclude<ActiveModal, 'none'>) => {
    setUi((prev) => ({ ...prev, activeModal: modal }))
  }, [])

  const closeModal = useCallback(() => {
    setPendingDeleteTrackId(null)
    setUi((prev) => (prev.activeModal === 'none' ? prev : { ...prev, activeModal: 'none' }))
  }, [])

  const importAudioFiles = useCallback(
    async (
      files: readonly File[],
      options?: {
        readonly targetTrackId?: string | null
        readonly startTick?: Tick
        readonly preferredTrackName?: string
      },
    ): Promise<{ readonly importedCount: number; readonly failedCount: number }> => {
      if (files.length === 0) {
        return { importedCount: 0, failedCount: 0 }
      }
      if (isReadOnlyRef.current) {
        setUi((prev) => ({
          ...prev,
          notice: '読み取り専用モードのため音声ファイルをインポートできません。',
        }))
        return { importedCount: 0, failedCount: files.length }
      }
      if (transport.getSnapshot().isInputLocked) {
        setUi((prev) => ({
          ...prev,
          notice: '録音中は音声ファイルをインポートできません。',
        }))
        return { importedCount: 0, failedCount: files.length }
      }

      const myGen = sessionGenRef.current
      const targetProjectId = projectRef.current.id
      const isStale = () =>
        myGen !== sessionGenRef.current || projectRef.current.id !== targetProjectId

      let decodeCtx = audioEngine.getAudioContext()
      let tempCtx: AudioContext | null = null
      if (!decodeCtx) {
        await audioEngine.resumeAudio()
        if (isStale()) {
          return { importedCount: 0, failedCount: files.length }
        }
        decodeCtx = audioEngine.getAudioContext()
      }
      if (!decodeCtx) {
        const AudioCtx =
          globalThis.AudioContext ??
          (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (typeof AudioCtx === 'function') {
          tempCtx = new AudioCtx()
          decodeCtx = tempCtx
        }
      }
      if (!decodeCtx) {
        setUi((prev) => ({
          ...prev,
          notice: 'Web Audio API が利用できないため音声ファイルをデコードできませんでした。',
        }))
        return { importedCount: 0, failedCount: files.length }
      }

      const currentProject = projectRef.current
      const startTick = options?.startTick ?? transport.getCurrentTick()
      const requestedTrack = options?.targetTrackId
        ? currentProject.tracks.find((track) => track.id === options.targetTrackId) ?? null
        : null
      const placeDirectlyOnAudioTrack =
        files.length === 1 && requestedTrack !== null && requestedTrack.kind === 'audio'

      const pendingAssetIds: string[] = []
      const peaksByAsset: Record<string, AssetPeaksResult> = {}
      const commitEntries: {
        readonly trackId: string
        readonly clip: Clip
        readonly newTrackIfMissing?: Track
      }[] = []
      const errors: string[] = []

      const cleanupPendingAssets = async () => {
        for (const assetId of pendingAssetIds) {
          try {
            await assetStore.deleteRecording?.(assetId)
          } catch {
            // ignore compensation delete failure
          }
        }
      }

      try {
        for (const file of files) {
          if (isStale()) {
            await cleanupPendingAssets()
            return { importedCount: 0, failedCount: files.length }
          }

          let decoded
          try {
            decoded = await decodeAudioFileForImport(file, decodeCtx)
          } catch (error) {
            errors.push(
              error instanceof AudioFileImportError
                ? error.message
                : `「${file.name}」の読み込みに失敗しました。`,
            )
            continue
          }

          if (isStale()) {
            await cleanupPendingAssets()
            return { importedCount: 0, failedCount: files.length }
          }

          const assetId = `asset:rec:${createId()}`
          assetStore.markPendingAsset?.(assetId)
          pendingAssetIds.push(assetId)

          const record: RecordingAssetRecord = {
            assetId,
            wavBlob: decoded.wavBlob,
            peaks: decoded.peaks,
            durationSec: decoded.durationSec,
            sampleRate: decoded.sampleRate,
            byteLength: decoded.byteLength,
            createdAt: Date.now(),
          }

          try {
            await assetStore.putRecording?.(record)
          } catch (error) {
            const code =
              error && typeof error === 'object' && 'code' in error
                ? String((error as { code: unknown }).code)
                : 'unknown'
            errors.push(
              code === 'quota'
                ? 'ブラウザの保存容量上限に達したため音声を保存できませんでした。'
                : `「${file.name}」の保存（IndexedDB）に失敗しました。`,
            )
            continue
          }

          if (isStale()) {
            await cleanupPendingAssets()
            return { importedCount: 0, failedCount: files.length }
          }

          const clip = buildImportedAudioClipMeta({
            clipId: createId(),
            assetId,
            fileName: file.name,
            startTick,
            durationSec: decoded.durationSec,
            bpm: currentProject.bpm,
          })

          if (placeDirectlyOnAudioTrack && requestedTrack) {
            commitEntries.push({ trackId: requestedTrack.id, clip })
          } else {
            const preferredName =
              files.length === 1 && options?.preferredTrackName?.trim()
                ? options.preferredTrackName.trim()
                : decoded.clipName
            const newTrack = createEmptyTrack(createId(), 'audio', preferredName)
            commitEntries.push({
              trackId: newTrack.id,
              clip,
              newTrackIfMissing: newTrack,
            })
          }

          peaksByAsset[assetId] = { status: 'ready', peaks: decoded.peaks }
        }

        if (isStale()) {
          await cleanupPendingAssets()
          return { importedCount: 0, failedCount: files.length }
        }

        if (commitEntries.length === 0) {
          setUi((prev) => ({
            ...prev,
            notice: errors[0] ?? '音声ファイルをインポートできませんでした。',
          }))
          return { importedCount: 0, failedCount: files.length }
        }

        const flushResult = await commitRecordingAndFlush(targetProjectId, commitEntries)
        if (!flushResult.ok) {
          await cleanupPendingAssets()
          if (!isStale()) {
            setUi((prev) => ({
              ...prev,
              notice: formatFlushErrorNotice(flushResult.errorCode),
            }))
          }
          return { importedCount: 0, failedCount: files.length }
        }

        if (isStale()) {
          return { importedCount: commitEntries.length, failedCount: errors.length }
        }

        setPeaksMap((prev) => ({ ...prev, ...peaksByAsset }))
        const lastEntry = commitEntries[commitEntries.length - 1]
        const successMsg =
          commitEntries.length === 1
            ? `「${commitEntries[0].clip.name}」をタイムラインに追加しました`
            : `${commitEntries.length} 件の音声ファイルをタイムラインに追加しました`
        const combinedNotice =
          errors.length > 0 ? `${successMsg}（${errors.length} 件失敗: ${errors[0]}）` : successMsg

        setUi((prev) => ({
          ...prev,
          selectedTrackId: lastEntry.trackId,
          selectedClipId: lastEntry.clip.id,
          notice: combinedNotice,
        }))

        return { importedCount: commitEntries.length, failedCount: errors.length }
      } catch (error) {
        console.warn('[import]', {
          event: 'import-audio-failed',
          error: String(error),
        })
        await cleanupPendingAssets()
        if (!isStale()) {
          setUi((prev) => ({
            ...prev,
            notice: '音声ファイルのインポート中にエラーが発生しました。',
          }))
        }
        return { importedCount: 0, failedCount: files.length }
      } finally {
        for (const assetId of pendingAssetIds) {
          assetStore.unmarkPendingAsset?.(assetId)
        }
        if (tempCtx) {
          void tempCtx.close().catch(() => {
            // ignore close error
          })
        }
      }
    },
    [audioEngine, transport, assetStore, commitRecordingAndFlush],
  )

  const setNotice = useCallback((notice: string | null) => {
    setUi((prev) => (prev.notice === notice ? prev : { ...prev, notice }))
  }, [])

  const collapseDesktopPanelsForMobile = useCallback(() => {
    setUi((prev) => {
      if (prev.dockOpen && prev.drawerOpen) {
        return {
          ...prev,
          drawerOpen: false,
          mobileOverlay: 'dock',
        }
      }
      if (prev.dockOpen && prev.mobileOverlay === 'none') {
        return { ...prev, mobileOverlay: 'dock' }
      }
      if (prev.drawerOpen && prev.mobileOverlay === 'none') {
        return { ...prev, mobileOverlay: 'drawer' }
      }
      return prev
    })
  }, [])

  const value = useMemo<StudioSessionContextValue>(
    () => ({
      project,
      transport,
      ui: resolvedUi,
      recordingKind,
      midiStatus,
      subscribeLastMidiNote,
      liveMidiTarget,
      connectMidi,
      disconnectMidi,
      togglePlay,
      stop,
      rewind,
      toggleRecord,
      toggleMetronome,
      toggleCountIn,
      cancelCountIn,
      subscribeMicLevel,
      manualLatencyOffsetMs,
      setManualLatencyOffsetMs,
      inputChannelMode,
      setInputChannelMode,
      inputDeviceId,
      setInputDeviceId,
      outputDeviceId,
      setOutputDeviceId,
      supportsOutputDeviceSelection,
      metronomeVolume,
      setMetronomeVolume,
      lowLatencyMonitorMode,
      setLowLatencyMonitorMode,
      importAudioFiles,
      getEstimatedRoundTripLatencyMs,
      playCalibrationClick,
      toggleTrackMonitor,
      resumeAudio,
      triggerKeyNoteOn,
      triggerKeyNoteOff,
      triggerPad,
      getAssetPeaks,
      getCompressorReduction,
      autoPitchStatusByTrack,
      namStatusByTrack,
      openTrackFx,
      setActiveFxCategory,
      openTrackAutomation,
      toggleAutomationOverlay,
      setActiveAutomationLane,
      seek,
      selectTrack,
      selectClip,
      selectNote,
      selectAutomationPoint,
      deleteSelectedNote,
      deleteSelectedAutomationPoint,
      deleteSelectedClip,
      pendingDeleteTrackId,
      requestDeleteTrack,
      confirmDeleteTrack,
      copiedClip,
      copySelectedClip,
      pasteCopiedClip,
      splitSelectedClipAtPlayhead,
      nudgeSelectedClip,
      moveSelectedClipToPlayhead,
      setPxPerBeat,
      toggleDock,
      setActiveDockTab,
      toggleDrawer,
      setActiveDrawerTab,
      setMobileOverlay,
      openModal,
      closeModal,
      setNotice,
      collapseDesktopPanelsForMobile,
    }),
    [
      project,
      transport,
      resolvedUi,
      recordingKind,
      midiStatus,
      subscribeLastMidiNote,
      liveMidiTarget,
      connectMidi,
      disconnectMidi,
      togglePlay,
      stop,
      rewind,
      toggleRecord,
      toggleMetronome,
      toggleCountIn,
      cancelCountIn,
      subscribeMicLevel,
      manualLatencyOffsetMs,
      setManualLatencyOffsetMs,
      inputChannelMode,
      setInputChannelMode,
      inputDeviceId,
      setInputDeviceId,
      outputDeviceId,
      setOutputDeviceId,
      supportsOutputDeviceSelection,
      metronomeVolume,
      setMetronomeVolume,
      lowLatencyMonitorMode,
      setLowLatencyMonitorMode,
      importAudioFiles,
      getEstimatedRoundTripLatencyMs,
      playCalibrationClick,
      toggleTrackMonitor,
      resumeAudio,
      triggerKeyNoteOn,
      triggerKeyNoteOff,
      triggerPad,
      getAssetPeaks,
      getCompressorReduction,
      autoPitchStatusByTrack,
      namStatusByTrack,
      openTrackFx,
      setActiveFxCategory,
      openTrackAutomation,
      toggleAutomationOverlay,
      setActiveAutomationLane,
      seek,
      selectTrack,
      selectClip,
      selectNote,
      selectAutomationPoint,
      deleteSelectedNote,
      deleteSelectedAutomationPoint,
      deleteSelectedClip,
      pendingDeleteTrackId,
      requestDeleteTrack,
      confirmDeleteTrack,
      copiedClip,
      copySelectedClip,
      pasteCopiedClip,
      splitSelectedClipAtPlayhead,
      nudgeSelectedClip,
      moveSelectedClipToPlayhead,
      setPxPerBeat,
      toggleDock,
      setActiveDockTab,
      toggleDrawer,
      setActiveDrawerTab,
      setMobileOverlay,
      openModal,
      closeModal,
      setNotice,
      collapseDesktopPanelsForMobile,
    ],
  )

  return <StudioSessionContext.Provider value={value}>{children}</StudioSessionContext.Provider>
}
