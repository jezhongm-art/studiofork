import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createMicRecorder, formatMicErrorNotice } from '../audio/micRecorder.ts'
import { createWebAudioEngine } from '../audio/webAudioEngine.ts'
import {
  createInitialWebMidiStatus,
  createWebMidiAdapter,
  type WebMidiAdapter,
} from '../audio/webMidiAdapter.ts'
import { isTrackAudible } from '../domain/audible.ts'
import {
  cloneClipForPaste,
  moveClipToTick,
  nudgeAudioClipTimingMs,
  type ClipTrimEdge,
} from '../domain/clipEdit.ts'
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
import { createId } from '../domain/uuid.ts'
import { getAssetStore } from '../storage/assetStore.ts'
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
  type MobileOverlay,
  type NamTrackStatus,
  type Project,
  type RecordingAssetRecord,
  type StudioUiState,
  type Tick,
  type WebMidiStatus,
} from '../types/studio.ts'
import {
  formatFlushErrorNotice,
  useAudioFileImporter,
} from './hooks/useAudioFileImporter.ts'
import { useAudioInputMonitor } from './hooks/useAudioInputMonitor.ts'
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

export function StudioSessionProvider({ project, children }: StudioSessionProviderProps) {
  const {
    commitRecordingAndFlush,
    deleteTrack,
    deleteClip,
    splitClip,
    moveClip,
    trimClip: trimClipInProject,
    nudgeAudioClipTiming,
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

  const [recordingKind, setRecordingKind] = useState<'audio' | 'midi' | null>(null)
  const [pendingDeleteTrackId, setPendingDeleteTrackId] = useState<string | null>(null)
  const [copiedClip, setCopiedClip] = useState<CopiedClipState | null>(null)
  const [midiStatus, setMidiStatus] = useState<WebMidiStatus>(() => createInitialWebMidiStatus())
  const [peaksMap, setPeaksMap] = useState<Readonly<Record<string, AssetPeaksResult>>>({})
  const [buffersMap, setBuffersMap] = useState<Readonly<Record<string, AudioBuffer>>>({})
  const decodeCtxRef = useRef<OfflineAudioContext | null>(null)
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

  const {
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
  } = useAudioInputMonitor({
    audioEngine,
    transport,
    projectId: project.id,
    projectRef,
    isReadOnlyRef,
    recordKindRef,
    toggleMonitor,
    setUi,
  })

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
      manualLatencyOffsetMsRef,
    ],
  )

  useEffect(() => {
    micRecorder.setOnLimitReached(() => {
      void finalizeRecording(true)
    })
    micRecorder.setOnError((error) => {
      micRecorder.abort()
      clearRecordingRefs()
      transport.setRecording(false)
      transport.setPhase('idle', null)
      syncOrReleaseMonitorStream()
      setUi((prev) => ({
        ...prev,
        notice: formatMicErrorNotice(error),
      }))
    })
    return () => {
      micRecorder.setOnLimitReached(null)
      micRecorder.setOnError(null)
    }
  }, [micRecorder, finalizeRecording, clearRecordingRefs, transport, syncOrReleaseMonitorStream])

  // Sync project BPM, loop range, and track mixer graph to Web Audio engine
  useEffect(() => {
    resetMonitorOnProjectChange(project.id)
    audioEngine.syncProject(project)
    syncOrReleaseMonitorStream(project.tracks)
  }, [audioEngine, project, resetMonitorOnProjectChange, syncOrReleaseMonitorStream])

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

  // Lazy-decode AudioBuffers for high-resolution PCM waveform rendering (StrictMode-safe)
  useEffect(() => {
    if (typeof OfflineAudioContext === 'undefined') {
      return undefined
    }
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
      queueMicrotask(() => {
        if (!active) return
        setBuffersMap((prev) => (Object.keys(prev).length === 0 ? prev : {}))
      })
      return () => {
        active = false
      }
    }
    queueMicrotask(() => {
      if (!active) return
      setBuffersMap((prev) => {
        let changed = false
        const next: Record<string, AudioBuffer> = {}
        for (const [id, buffer] of Object.entries(prev)) {
          if (assetIds.has(id)) {
            next[id] = buffer
          } else {
            changed = true
          }
        }
        return changed ? next : prev
      })
    })
    if (!decodeCtxRef.current) {
      decodeCtxRef.current = new OfflineAudioContext(1, 1, 44100)
    }
    const decodeCtx = decodeCtxRef.current
    for (const assetId of assetIds) {
      void assetStore
        .getAudioBuffer(assetId, decodeCtx)
        .then((buffer) => {
          if (!active || !buffer) return
          setBuffersMap((prev) => {
            if (prev[assetId] === buffer) {
              return prev
            }
            return { ...prev, [assetId]: buffer }
          })
        })
        .catch(() => {
          // Keep peaks fallback on decode failure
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

  const getMasterMeterLevel = useCallback(
    () => audioEngine.getMasterMeterLevel(),
    [audioEngine],
  )

  const getTrackMeterLevel = useCallback(
    (trackId: string) => audioEngine.getTrackMeterLevel(trackId),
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
      clearCountInTimer()
      clearRecordingRefs()
      micRecorder.abort()
      disposeMonitor()
      assetStore.releaseInactiveBuffers(new Set())
      audioEngine.dispose()
    }
  }, [
    assetStore,
    audioEngine,
    micRecorder,
    clearCountInTimer,
    clearRecordingRefs,
    disposeMonitor,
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

  const [rewindScrollSeq, setRewindScrollSeq] = useState(0)

  const rewind = useCallback(() => {
    if (transport.getSnapshot().isInputLocked) {
      return
    }
    transport.seek(0)
    setRewindScrollSeq((prev) => prev + 1)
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
        const liveSharedStream = getLiveSharedMonitorStream()
        await micRecorder.prepare({
          sharedStream: liveSharedStream,
          inputChannelMode: inputChannelModeRef.current,
          inputDeviceId: inputDeviceIdRef.current,
          inputGainDb: inputGainDbRef.current,
          preferredBufferSize: preferredBufferSizeRef.current,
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
    getLiveSharedMonitorStream,
    inputChannelModeRef,
    inputDeviceIdRef,
    inputGainDbRef,
    preferredBufferSizeRef,
  ])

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

  const getAssetAudioBuffer = useCallback(
    (assetId: string | null): AudioBuffer | null => {
      if (!assetId) {
        return null
      }
      return buffersMap[assetId] ?? null
    },
    [buffersMap],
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

  const trimClip = useCallback(
    (
      projectId: string,
      trackId: string,
      clipId: string,
      edge: ClipTrimEdge,
      nextEdgeTick: Tick,
    ) => {
      if (isReadOnlyRef.current || transport.getSnapshot().isInputLocked) {
        return
      }
      trimClipInProject(projectId, trackId, clipId, edge, nextEdgeTick)
    },
    [transport, trimClipInProject],
  )

  const nudgeSelectedAudioClipTimingMs = useCallback(
    (deltaMs: number): number => {
      const targetClipId = resolvedUi.selectedClipId
      if (!targetClipId || isReadOnlyRef.current || transport.getSnapshot().isInputLocked) {
        return 0
      }
      const currentProject = projectRef.current
      for (const track of currentProject.tracks) {
        const clip = track.clips.find((c) => c.id === targetClipId && c.kind === 'audio')
        if (clip) {
          const { appliedDeltaMs } = nudgeAudioClipTimingMs(clip, deltaMs, currentProject.bpm)
          if (appliedDeltaMs !== 0) {
            nudgeAudioClipTiming(currentProject.id, track.id, clip.id, deltaMs)
          }
          return appliedDeltaMs
        }
      }
      return 0
    },
    [resolvedUi.selectedClipId, transport, nudgeAudioClipTiming],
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

  const importAudioFiles = useAudioFileImporter({
    audioEngine,
    transport,
    assetStore,
    projectRef,
    isReadOnlyRef,
    sessionGenRef,
    commitRecordingAndFlush,
    setPeaksMap,
    setUi,
  })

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
      rewindScrollSeq,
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
      inputGainDb,
      setInputGainDb,
      preferredBufferSize,
      setPreferredBufferSize,
      nativeMonitorMode,
      setNativeMonitorMode,
      outputDeviceId,
      outputDeviceWarning,
      setOutputDeviceId,
      supportsOutputDeviceSelection,
      metronomeVolume,
      setMetronomeVolume,
      lowLatencyMonitorMode,
      setLowLatencyMonitorMode,
      importAudioFiles,
      getEstimatedRoundTripLatencyMs,
      getAudioLatencyBreakdown,
      playCalibrationClick,
      playOutputTestTone,
      toggleTrackMonitor,
      getLiveSharedMonitorStream,
      resumeAudio,
      triggerKeyNoteOn,
      triggerKeyNoteOff,
      triggerPad,
      getAssetPeaks,
      getAssetAudioBuffer,
      getCompressorReduction,
      getMasterMeterLevel,
      getTrackMeterLevel,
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
      trimClip,
      nudgeSelectedAudioClipTimingMs,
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
      rewindScrollSeq,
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
      inputGainDb,
      setInputGainDb,
      preferredBufferSize,
      setPreferredBufferSize,
      nativeMonitorMode,
      setNativeMonitorMode,
      outputDeviceId,
      outputDeviceWarning,
      setOutputDeviceId,
      supportsOutputDeviceSelection,
      metronomeVolume,
      setMetronomeVolume,
      lowLatencyMonitorMode,
      setLowLatencyMonitorMode,
      importAudioFiles,
      getEstimatedRoundTripLatencyMs,
      getAudioLatencyBreakdown,
      playCalibrationClick,
      playOutputTestTone,
      toggleTrackMonitor,
      getLiveSharedMonitorStream,
      resumeAudio,
      triggerKeyNoteOn,
      triggerKeyNoteOff,
      triggerPad,
      getAssetPeaks,
      getAssetAudioBuffer,
      getCompressorReduction,
      getMasterMeterLevel,
      getTrackMeterLevel,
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
      trimClip,
      nudgeSelectedAudioClipTimingMs,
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
