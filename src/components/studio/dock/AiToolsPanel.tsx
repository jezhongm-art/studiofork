import { Loader2, Plus, Scissors, Sparkles, Upload, Wand2, X } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { renderProjectMixdown } from '../../../audio/offlineMixdown.ts'
import {
  createStemSplitterClient,
  StemSplitCancelledError,
  type StemSplitterClient,
} from '../../../audio/stemSplitterClient.ts'
import {
  requestAiMixDoctor,
  requestSongstarter,
  type MixDoctorResult,
  type SongstarterSource,
} from '../../../cloud/cloudClient.ts'
import type {
  MixDoctorCategory,
  MixDoctorSeverity,
} from '../../../domain/aiMixDoctorCore.ts'
import {
  analyzeMixdownAudio,
  computeAiMasteringSettings,
  MASTERING_PRESET_LIST,
} from '../../../domain/aiMastering.ts'
import {
  buildTracksFromBlueprint,
  createProjectFromBlueprint,
  SONGSTARTER_GENRES,
  SONGSTARTER_MOODS,
} from '../../../domain/aiSongstarter.ts'
import {
  STEM_SPLITTER_MAX_DURATION_SEC,
  type StemSplitMode,
} from '../../../domain/stemSplitterDsp.ts'
import { clampBpm, MAX_BPM, MIN_BPM, secondsToTicks } from '../../../domain/timebase.ts'
import { createId } from '../../../domain/uuid.ts'
import { useAuthSync } from '../../../state/authSyncContext.ts'
import { useProjects } from '../../../state/projectsContext.ts'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import { REC_ASSET_PREFIX } from '../../../storage/assetGc.ts'
import { getAssetStore } from '../../../storage/assetStore.ts'
import {
  MIN_CLIP_TICKS,
  type Clip,
  type MasteringPreset,
  type Track,
} from '../../../types/studio.ts'
import styles from './AiToolsPanel.module.css'

type AiToolKind = 'songstarter' | 'mastering' | 'splitter' | 'mix-doctor'
type SplitterSourceMode = 'file' | 'clip'
type SplitterStage = 'idle' | 'decoding' | 'splitting' | 'saving'

const AI_TOOL_LABELS: Record<AiToolKind, string> = {
  songstarter: 'Songstarter',
  mastering: 'Mastering',
  splitter: 'Splitter',
  'mix-doctor': 'Mix診断',
}

const SEVERITY_LABELS: Record<MixDoctorSeverity, string> = {
  high: '重要',
  medium: '推奨',
  tip: 'ヒント',
}

const CATEGORY_LABELS: Record<MixDoctorCategory, string> = {
  balance: 'バランス',
  pan: 'パン',
  eq: 'EQ',
  dynamics: 'ダイナミクス',
  space: '空間',
}

interface ProjectAudioClipOption {
  readonly key: string
  readonly trackId: string
  readonly trackName: string
  readonly clip: Clip
  readonly assetId: string
}

function stripFileExtension(fileName: string): string {
  const trimmed = fileName.trim()
  const idx = trimmed.lastIndexOf('.')
  const base = idx > 0 ? trimmed.slice(0, idx) : trimmed
  return base.slice(0, 28) || 'Audio'
}

function formatSignedDb(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return `${rounded >= 0 ? '+' : ''}${rounded.toFixed(1)} dB`
}

export function AiToolsPanel() {
  const navigate = useNavigate()
  const {
    isReadOnly,
    toggleMute,
    applySongstarterTracks,
    addGeneratedTracksAndFlush,
    createProjectFromSongstarter,
    setProjectMastering,
  } = useProjects()
  const { project, selectTrack, setNotice } = useStudioSession()
  const { user } = useAuthSync()
  const projectRef = useRef(project)
  useLayoutEffect(() => {
    projectRef.current = project
  }, [project])

  const [aiTool, setAiTool] = useState<AiToolKind>('songstarter')
  const aiTabsId = useId()

  // Songstarter state
  const [prompt, setPrompt] = useState('')
  const [genre, setGenre] = useState<string>(SONGSTARTER_GENRES[0])
  const [mood, setMood] = useState<string>(SONGSTARTER_MOODS[0])
  const [bpmInput, setBpmInput] = useState<string>('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [lastSource, setLastSource] = useState<SongstarterSource | null>(null)
  const [lastSummary, setLastSummary] = useState<string | null>(null)
  const [songstarterError, setSongstarterError] = useState<string | null>(null)

  // Mastering state
  const [masterPreset, setMasterPreset] = useState<MasteringPreset>(
    project.mastering?.preset ?? 'streaming',
  )
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [masterError, setMasterError] = useState<string | null>(null)

  // Splitter state (Phase 4B)
  const [splitterSourceMode, setSplitterSourceMode] = useState<SplitterSourceMode>('file')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [selectedClipKey, setSelectedClipKey] = useState<string>('')
  const [splitMode, setSplitMode] = useState<StemSplitMode>('4stems')
  const [splitStage, setSplitStage] = useState<SplitterStage>('idle')
  const [splitProgress, setSplitProgress] = useState<number>(0)
  const [splitterFeedback, setSplitterFeedback] = useState<string | null>(null)
  const [splitterError, setSplitterError] = useState<string | null>(null)

  // Mix Doctor state (scoped by project.id to auto-reset on project switch)
  const [diagnosingProjectId, setDiagnosingProjectId] = useState<string | null>(null)
  const isDiagnosing = diagnosingProjectId === project.id
  const [mixDoctorState, setMixDoctorState] = useState<{
    readonly projectId: string
    readonly result: MixDoctorResult | null
    readonly error: string | null
  } | null>(null)

  const mixDoctorResult =
    mixDoctorState?.projectId === project.id ? mixDoctorState.result : null
  const mixDoctorError =
    mixDoctorState?.projectId === project.id ? mixDoctorState.error : null

  const splitterClientRef = useRef<StemSplitterClient | null>(null)
  const splitRunIdRef = useRef(0)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    return () => {
      splitRunIdRef.current += 1
      splitterClientRef.current?.dispose()
    }
  }, [])

  const projectAudioClips = useMemo<readonly ProjectAudioClipOption[]>(() => {
    const items: ProjectAudioClipOption[] = []
    for (const track of project.tracks) {
      for (const clip of track.clips) {
        if (clip.kind === 'audio' && clip.assetId) {
          items.push({
            key: `${track.id}:${clip.id}`,
            trackId: track.id,
            trackName: track.name,
            clip,
            assetId: clip.assetId,
          })
        }
      }
    }
    return items
  }, [project.tracks])

  const effectiveClipKey =
    projectAudioClips.some((item) => item.key === selectedClipKey)
      ? selectedClipKey
      : (projectAudioClips[0]?.key ?? '')

  const isSplitting = splitStage !== 'idle'

  const mastering = project.mastering

  const handleRunSongstarter = async (mode: 'addTracks' | 'newProject') => {
    if (isGenerating || isReadOnly) return
    setIsGenerating(true)
    setSongstarterError(null)
    try {
      const parsedBpm = bpmInput.trim().length > 0 ? Number(bpmInput) : undefined
      const safeBpm =
        parsedBpm !== undefined && Number.isFinite(parsedBpm)
          ? clampBpm(parsedBpm)
          : undefined

      const result = await requestSongstarter({
        prompt: prompt.trim().slice(0, 300) || undefined,
        genre,
        mood,
        bpm: safeBpm,
      })

      setLastSource(result.source)
      setLastSummary(result.blueprint.summary)

      if (mode === 'newProject') {
        const created = createProjectFromSongstarter(
          createProjectFromBlueprint(result.blueprint, Date.now()),
        )
        navigate(`/studio/${created.id}`)
      } else {
        const generatedTracks = buildTracksFromBlueprint(result.blueprint)
        applySongstarterTracks(project.id, generatedTracks, result.blueprint.bpm)
        if (generatedTracks[0]) {
          selectTrack(generatedTracks[0].id)
        }
        const sourceLabel = result.source === 'workers-ai' ? 'Workers AI' : 'ローカル生成'
        setNotice(`Songstarter（${sourceLabel}）で 3 トラックを追加しました。`)
      }
    } catch (error) {
      setSongstarterError(
        error instanceof Error ? error.message : 'Songstarter の生成に失敗しました。',
      )
    } finally {
      setIsGenerating(false)
    }
  }

  const handleAnalyzeMastering = async () => {
    if (isAnalyzing || isReadOnly) return
    setIsAnalyzing(true)
    setMasterError(null)
    try {
      const dryMix = await renderProjectMixdown({
        project,
        assetStore: getAssetStore(),
        applyMastering: false,
      })
      const analysis = analyzeMixdownAudio(dryMix.left, dryMix.right, dryMix.sampleRate)
      const nextSettings = computeAiMasteringSettings(analysis, masterPreset, Date.now())
      setProjectMastering(project.id, nextSettings)
      setNotice('AI マスタリングを適用しました。A/B スイッチで聴き比べできます。')
    } catch (error) {
      setMasterError(
        error instanceof Error ? error.message : 'マスタリング解析に失敗しました。',
      )
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleToggleMasteringAb = () => {
    if (!mastering || isReadOnly) return
    setProjectMastering(project.id, {
      ...mastering,
      enabled: !mastering.enabled,
    })
  }

  const handleRunMixDoctor = async () => {
    if (isDiagnosing || project.tracks.length === 0) return
    const targetProjectId = project.id
    setDiagnosingProjectId(targetProjectId)
    setMixDoctorState((prev) =>
      prev?.projectId === targetProjectId ? { ...prev, error: null } : null,
    )
    try {
      const result = await requestAiMixDoctor(project)
      if (projectRef.current.id !== targetProjectId) return
      setMixDoctorState({ projectId: targetProjectId, result, error: null })
    } catch (error) {
      if (projectRef.current.id !== targetProjectId) return
      setMixDoctorState({
        projectId: targetProjectId,
        result: null,
        error: error instanceof Error ? error.message : 'ミックス診断に失敗しました。',
      })
    } finally {
      setDiagnosingProjectId((prev) => (prev === targetProjectId ? null : prev))
    }
  }

  const handleCancelSplit = () => {
    splitRunIdRef.current += 1
    splitterClientRef.current?.cancel()
    setSplitStage('idle')
    setSplitProgress(0)
    setSplitterFeedback('ステム分離をキャンセルしました。')
  }

  const handleRunSplitter = async () => {
    if (isSplitting || isReadOnly) return
    setSplitterError(null)
    setSplitterFeedback(null)

    const runId = ++splitRunIdRef.current
    const assetStore = getAssetStore()
    const pendingAssetIds: string[] = []
    const savedAssetIds: string[] = []

    const rollbackSavedAssets = async () => {
      for (const assetId of savedAssetIds) {
        try {
          await assetStore.deleteRecording?.(assetId)
        } catch {
          // ignore cleanup failure
        }
      }
    }

    let decodeCtx: AudioContext | null = null
    try {
      setSplitStage('decoding')
      setSplitProgress(0)

      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtxCtor) {
        throw new Error('このブラウザでは Web Audio API が利用できません。')
      }
      decodeCtx = new AudioCtxCtor()

      let audioBuffer: AudioBuffer | null = null
      let sourceBaseName = 'Audio'
      let sourceStartTick = 0
      let sourceTrackId: string | null = null

      if (splitterSourceMode === 'file') {
        if (!selectedFile) {
          throw new Error('分離する音声ファイルを選択してください。')
        }
        sourceBaseName = stripFileExtension(selectedFile.name)
        const arrayBuf = await selectedFile.arrayBuffer()
        if (splitRunIdRef.current !== runId) {
          throw new StemSplitCancelledError()
        }
        audioBuffer = await decodeCtx.decodeAudioData(arrayBuf.slice(0))
      } else {
        const chosen = projectAudioClips.find((item) => item.key === effectiveClipKey)
        if (!chosen) {
          throw new Error('プロジェクト内に Audio クリップがありません。')
        }
        sourceTrackId = chosen.trackId
        sourceBaseName = chosen.clip.name.slice(0, 28) || 'Clip'
        sourceStartTick = chosen.clip.startTick
        audioBuffer = await assetStore.getAudioBuffer(chosen.assetId, decodeCtx)
        if (!audioBuffer) {
          throw new Error('選択したクリップの音声データを読み込めませんでした。')
        }
      }

      if (splitRunIdRef.current !== runId) {
        throw new StemSplitCancelledError()
      }

      if (audioBuffer.duration > STEM_SPLITTER_MAX_DURATION_SEC) {
        throw new Error(
          `入力音声が上限の ${STEM_SPLITTER_MAX_DURATION_SEC} 秒を超えています（${Math.round(audioBuffer.duration)} 秒）。${STEM_SPLITTER_MAX_DURATION_SEC} 秒以内の音声を選択してください。`,
        )
      }

      setSplitStage('splitting')
      if (!splitterClientRef.current) {
        splitterClientRef.current = createStemSplitterClient()
      }

      const splitResult = await splitterClientRef.current.splitAudioBuffer({
        audioBuffer,
        mode: splitMode,
        onProgress: (ratio) => {
          if (splitRunIdRef.current === runId) {
            setSplitProgress(Math.round(ratio * 100))
          }
        },
      })

      if (splitRunIdRef.current !== runId) {
        throw new StemSplitCancelledError()
      }

      if (!assetStore.putRecording) {
        throw new Error('このブラウザには音声を保存できません。')
      }

      setSplitStage('saving')
      setSplitProgress(100)

      const now = Date.now()
      const generatedTracks: Track[] = []

      // Write-ahead: mark pending -> write all stems to IndexedDB -> add tracks + flush
      for (const stem of splitResult.stems) {
        if (splitRunIdRef.current !== runId) {
          throw new StemSplitCancelledError()
        }
        const assetId = `${REC_ASSET_PREFIX}${createId()}`
        pendingAssetIds.push(assetId)
        assetStore.markPendingAsset?.(assetId)

        const wavBlob = new Blob([stem.wavBuffer], { type: 'audio/wav' })
        await assetStore.putRecording({
          assetId,
          wavBlob,
          peaks: stem.peaks,
          durationSec: stem.durationSec,
          sampleRate: stem.sampleRate,
          byteLength: stem.byteLength,
          createdAt: now,
        })
        savedAssetIds.push(assetId)

        const durationTicks = Math.max(
          MIN_CLIP_TICKS,
          secondsToTicks(stem.durationSec, project.bpm),
        )
        const clip: Clip = {
          id: createId(),
          kind: 'audio',
          name: `${sourceBaseName} - ${stem.label}`,
          startTick: sourceStartTick,
          durationTicks,
          assetId,
          durationSec: stem.durationSec,
          recordedBpm: project.bpm,
        }
        generatedTracks.push({
          id: createId(),
          name: `${stem.label} (${sourceBaseName})`,
          kind: 'audio',
          color: stem.color,
          volume: 0.8,
          pan: 0,
          muted: false,
          solo: false,
          armed: false,
          fx: {
            fxEnabled: false,
            autoPitchEnabled: false,
          },
          clips: [clip],
        })
      }

      if (splitRunIdRef.current !== runId) {
        throw new StemSplitCancelledError()
      }

      const flushResult = await addGeneratedTracksAndFlush(project.id, generatedTracks)
      if (!flushResult.ok) {
        throw new Error(
          flushResult.errorCode === 'quota'
            ? 'ブラウザの保存容量上限に達したためステムを保存できませんでした。'
            : 'タイムラインへのトラック保存に失敗しました。',
        )
      }

      let autoMutedSource = false
      if (splitterSourceMode === 'clip' && sourceTrackId) {
        const sourceTrack = projectRef.current.tracks.find((t) => t.id === sourceTrackId)
        if (sourceTrack && !sourceTrack.muted) {
          toggleMute(project.id, sourceTrackId)
          autoMutedSource = true
        }
      }

      if (generatedTracks[0]) {
        selectTrack(generatedTracks[0].id)
      }
      const modeLabel = splitMode === '4stems' ? '4 ステム' : '2 ステム'
      const muteHint = autoMutedSource
        ? ' 元のトラックを自動ミュートしました（二重鳴り防止）。'
        : ''
      const baseDoneMsg = `Splitter（${modeLabel}）で ${generatedTracks.length} トラックをタイムラインへ追加しました。${muteHint}`
      const cloudSaveHint =
        user && project.syncMode !== 'local'
          ? ' クラウド容量を節約したい場合はマイプロジェクトの容量管理から『ローカル専用』へ切替できます。'
          : ''
      setSplitterFeedback(`${baseDoneMsg}${cloudSaveHint}`)
      setNotice(baseDoneMsg)
    } catch (error) {
      await rollbackSavedAssets()
      if (error instanceof StemSplitCancelledError) {
        setSplitterFeedback('ステム分離をキャンセルしました。')
      } else {
        setSplitterError(
          error instanceof Error ? error.message : 'ステム分離に失敗しました。',
        )
      }
    } finally {
      for (const assetId of pendingAssetIds) {
        assetStore.unmarkPendingAsset?.(assetId)
      }
      if (decodeCtx) {
        void decodeCtx.close().catch(() => undefined)
      }
      if (splitRunIdRef.current === runId) {
        setSplitStage('idle')
        setSplitProgress(0)
      }
    }
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <Sparkles size={15} aria-hidden="true" className={styles.icon} />
          <span className={styles.title}>AI ツール</span>
        </div>
        <span className={styles.milestoneNote}>
          {aiTool === 'songstarter'
            ? '作りたい曲の雰囲気から、4 小節の下書きを作ります。'
            : aiTool === 'mastering'
              ? '音量と音質を整え、A/B で原音と聴き比べます。'
              : aiTool === 'splitter'
                ? '音声をパートごとに分け、別々のトラックに追加します。'
                : '各トラックの音量・パン・FX・解析値からミックスの改善点を診断します。'}
        </span>
      </div>

      <div className={styles.aiLayout}>
        <div className={styles.aiSegment} role="tablist" aria-label="AI ツール選択">
          {(['songstarter', 'mastering', 'splitter', 'mix-doctor'] as const).map((tool) => (
            <button
              key={tool}
              id={`${aiTabsId}-tab-${tool}`}
              type="button"
              role="tab"
              aria-selected={aiTool === tool}
              aria-controls={`${aiTabsId}-panel`}
              className={`${styles.aiTabBtn} ${aiTool === tool ? styles.aiTabActive : ''}`}
              onClick={() => {
                setAiTool(tool)
                setSplitterFeedback(null)
              }}
            >
              {AI_TOOL_LABELS[tool]}
            </button>
          ))}
        </div>

        <div
          id={`${aiTabsId}-panel`}
          role="tabpanel"
          aria-labelledby={`${aiTabsId}-tab-${aiTool}`}
          className={styles.tabBody}
        >
          {aiTool === 'songstarter' && (
            <div className={styles.songstarterWrap}>
              <label className={styles.promptField}>
                <span className={styles.fieldLabel}>
                  曲のイメージ（任意・300 文字まで）
                </span>
                <input
                  type="text"
                  className={styles.textInput}
                  value={prompt}
                  maxLength={300}
                  disabled={isGenerating || isReadOnly}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="例: 切ない深夜の Lo-Fi ビート、118bpm / 速い EDM"
                />
              </label>

              <div className={styles.aiFormRow}>
                <label className={styles.field}>
                  <span className={styles.fieldLabel}>ジャンル</span>
                  <select
                    className={styles.select}
                    value={genre}
                    disabled={isGenerating || isReadOnly}
                    onChange={(e) => setGenre(e.target.value)}
                  >
                    {SONGSTARTER_GENRES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={styles.field}>
                  <span className={styles.fieldLabel}>ムード</span>
                  <select
                    className={styles.select}
                    value={mood}
                    disabled={isGenerating || isReadOnly}
                    onChange={(e) => setMood(e.target.value)}
                  >
                    {SONGSTARTER_MOODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={styles.bpmField}>
                  <span className={styles.fieldLabel}>BPM（任意）</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={MIN_BPM}
                    max={MAX_BPM}
                    className={`${styles.textInput} tabular-nums`}
                    value={bpmInput}
                    disabled={isGenerating || isReadOnly}
                    onChange={(e) => setBpmInput(e.target.value)}
                    placeholder={String(project.bpm)}
                  />
                </label>

                <div className={styles.actionGroup}>
                  <button
                    type="button"
                    className={styles.runBtn}
                    disabled={isGenerating || isReadOnly}
                    onClick={() => void handleRunSongstarter('addTracks')}
                  >
                    {isGenerating ? (
                      <Loader2 size={14} aria-hidden="true" className={styles.spin} />
                    ) : (
                      <Plus size={14} aria-hidden="true" />
                    )}
                    <span>この曲に追加</span>
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    disabled={isGenerating || isReadOnly}
                    onClick={() => void handleRunSongstarter('newProject')}
                  >
                    <Wand2 size={14} aria-hidden="true" />
                    <span>新しい曲として生成</span>
                  </button>
                </div>
              </div>

              {lastSummary && (
                <div className={styles.resultBanner} role="status" aria-live="polite">
                  <span
                    className={`${styles.sourceBadge} ${
                      lastSource === 'workers-ai' ? styles.sourceCloud : styles.sourceLocal
                    }`}
                  >
                    {lastSource === 'workers-ai' ? 'Workers AI' : 'ローカル生成'}
                  </span>
                  <span className={styles.resultText}>{lastSummary}</span>
                </div>
              )}

              {songstarterError && (
                <p className={styles.errorBox} role="alert">
                  {songstarterError}
                </p>
              )}
            </div>
          )}

          {aiTool === 'mastering' && (
            <div className={styles.masteringWrap}>
              <div className={styles.aiFormRow}>
                <label className={styles.field}>
                  <span className={styles.fieldLabel}>ターゲットプリセット</span>
                  <select
                    className={styles.select}
                    value={masterPreset}
                    disabled={isAnalyzing || isReadOnly}
                    onChange={(e) => setMasterPreset(e.target.value as MasteringPreset)}
                  >
                    {MASTERING_PRESET_LIST.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  className={styles.runBtn}
                  disabled={isAnalyzing || isReadOnly}
                  onClick={() => void handleAnalyzeMastering()}
                >
                  {isAnalyzing ? (
                    <Loader2 size={14} aria-hidden="true" className={styles.spin} />
                  ) : (
                    <Wand2 size={14} aria-hidden="true" />
                  )}
                  <span>{isAnalyzing ? '解析中…' : '解析してマスタリング'}</span>
                </button>

                {mastering && (
                  <button
                    type="button"
                    className={`${styles.abBtn} ${mastering.enabled ? styles.abOn : ''}`}
                    aria-pressed={mastering.enabled}
                    disabled={isReadOnly}
                    onClick={handleToggleMasteringAb}
                  >
                    <span>A/B: {mastering.enabled ? 'マスター適用中' : '原音'}</span>
                  </button>
                )}
              </div>

              {mastering && mastering.preset !== masterPreset && (
                <p
                  className={styles.presetChangeNotice}
                  role="status"
                  data-testid="mastering-preset-changed-notice"
                >
                  プリセットを変更しました。再解析して反映してください。
                </p>
              )}

              {mastering?.analysis && (
                <div className={styles.metricsGrid} aria-label="AI マスタリング解析結果">
                  <div className={styles.metricCard}>
                    <span className={styles.metricLabel}>推定 LUFS</span>
                    <span className={`${styles.metricValue} tabular-nums`}>
                      {mastering.analysis.inputLufs.toFixed(1)} →{' '}
                      {mastering.analysis.outputLufs.toFixed(1)}
                    </span>
                  </div>
                  <div className={styles.metricCard}>
                    <span className={styles.metricLabel}>入力 Peak</span>
                    <span className={`${styles.metricValue} tabular-nums`}>
                      {mastering.analysis.inputPeakDb.toFixed(1)} dBFS
                    </span>
                  </div>
                  <div className={styles.metricCard}>
                    <span className={styles.metricLabel}>自動 EQ (L / M / H)</span>
                    <span className={`${styles.metricValue} tabular-nums`}>
                      {formatSignedDb(mastering.eqLowDb)} / {formatSignedDb(mastering.eqMidDb)} /{' '}
                      {formatSignedDb(mastering.eqHighDb)}
                    </span>
                  </div>
                  <div className={styles.metricCard}>
                    <span className={styles.metricLabel}>Makeup / Ceiling</span>
                    <span className={`${styles.metricValue} tabular-nums`}>
                      {formatSignedDb(mastering.makeupGainDb)} / {mastering.ceilingDb.toFixed(1)}{' '}
                      dBTP
                    </span>
                  </div>
                </div>
              )}

              {masterError && (
                <p className={styles.errorBox} role="alert">
                  {masterError}
                </p>
              )}
            </div>
          )}

          {aiTool === 'splitter' && (
            <div className={styles.splitterWrap}>
              <div className={styles.sourceSwitch} role="group" aria-label="入力ソース方式">
                <button
                  type="button"
                  className={`${styles.sourceBtn} ${
                    splitterSourceMode === 'file' ? styles.sourceBtnActive : ''
                  }`}
                  aria-pressed={splitterSourceMode === 'file'}
                  disabled={isSplitting || isReadOnly}
                  onClick={() => {
                    setSplitterSourceMode('file')
                    setSplitterError(null)
                  }}
                >
                  音声ファイル
                </button>
                <button
                  type="button"
                  className={`${styles.sourceBtn} ${
                    splitterSourceMode === 'clip' ? styles.sourceBtnActive : ''
                  }`}
                  aria-pressed={splitterSourceMode === 'clip'}
                  disabled={isSplitting || isReadOnly}
                  onClick={() => {
                    setSplitterSourceMode('clip')
                    setSplitterError(null)
                  }}
                >
                  曲内のクリップ ({projectAudioClips.length})
                </button>
              </div>

              <div className={styles.aiFormRow}>
                {splitterSourceMode === 'file' ? (
                  <div className={styles.fileField}>
                    <span className={styles.fieldLabel}>
                      音声ファイル（WAV / MP3 / M4A 等・最大 {STEM_SPLITTER_MAX_DURATION_SEC} 秒）
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="audio/*"
                      className={styles.hiddenFileInput}
                      disabled={isSplitting || isReadOnly}
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null
                        setSelectedFile(file)
                        setSplitterError(null)
                        setSplitterFeedback(null)
                      }}
                    />
                    <button
                      type="button"
                      className={styles.filePickerBtn}
                      disabled={isSplitting || isReadOnly}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload size={14} aria-hidden="true" />
                      <span className={styles.filePickerText}>
                        {selectedFile
                          ? `${selectedFile.name} (${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB)`
                          : '音声ファイルを選択…'}
                      </span>
                    </button>
                  </div>
                ) : (
                  <label className={styles.field}>
                    <span className={styles.fieldLabel}>分離するクリップ</span>
                    <select
                      className={styles.select}
                      value={effectiveClipKey}
                      disabled={isSplitting || isReadOnly || projectAudioClips.length === 0}
                      onChange={(e) => setSelectedClipKey(e.target.value)}
                    >
                      {projectAudioClips.length === 0 ? (
                        <option value="">Audio クリップがありません</option>
                      ) : (
                        projectAudioClips.map((item) => (
                          <option key={item.key} value={item.key}>
                            {item.trackName} / {item.clip.name}
                          </option>
                        ))
                      )}
                    </select>
                  </label>
                )}

                <label className={styles.field}>
                  <span className={styles.fieldLabel}>分離モード</span>
                  <select
                    className={styles.select}
                    value={splitMode}
                    disabled={isSplitting || isReadOnly}
                    onChange={(e) => setSplitMode(e.target.value as StemSplitMode)}
                  >
                    <option value="4stems">4 Stems (Vocals / Drums / Bass / Other)</option>
                    <option value="2stems">2 Stems (Vocals / Instrumental)</option>
                  </select>
                </label>

                <div className={styles.actionGroup}>
                  <button
                    type="button"
                    className={styles.runBtn}
                    disabled={
                      isSplitting ||
                      isReadOnly ||
                      (splitterSourceMode === 'file'
                        ? !selectedFile
                        : projectAudioClips.length === 0)
                    }
                    onClick={() => void handleRunSplitter()}
                  >
                    {isSplitting ? (
                      <Loader2 size={14} aria-hidden="true" className={styles.spin} />
                    ) : (
                      <Scissors size={14} aria-hidden="true" />
                    )}
                    <span>{isSplitting ? '分離中…' : 'ステム分離を実行'}</span>
                  </button>

                  {isSplitting && (
                    <button
                      type="button"
                      className={styles.cancelBtn}
                      onClick={handleCancelSplit}
                    >
                      <X size={14} aria-hidden="true" />
                      <span>キャンセル</span>
                    </button>
                  )}
                </div>
              </div>

              {isSplitting && (
                <div className={styles.progressWrap} role="status" aria-live="polite">
                  <div className={styles.progressHeader}>
                    <span className={styles.progressLabel}>
                      {splitStage === 'decoding'
                        ? 'デコード中…'
                        : splitStage === 'saving'
                          ? '音声を保存中…'
                          : `ステム分離中 ${splitProgress}%`}
                    </span>
                    <span className={`${styles.progressPct} tabular-nums`}>
                      {splitProgress}%
                    </span>
                  </div>
                  <div
                    className={styles.progressTrack}
                    role="progressbar"
                    aria-valuenow={splitProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={styles.progressBar}
                      style={{ width: `${splitProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {splitterFeedback && !isSplitting && (
                <p className={styles.feedbackBox} role="status" aria-live="polite">
                  {splitterFeedback}
                </p>
              )}

              {splitterError && (
                <p className={styles.errorBox} role="alert">
                  {splitterError}
                </p>
              )}
            </div>
          )}

          {aiTool === 'mix-doctor' && (
            <div className={styles.mixDoctorWrap} data-testid="ai-mix-doctor-panel">
              <div className={styles.aiFormRow}>
                <button
                  type="button"
                  className={styles.runBtn}
                  data-testid="ai-mix-doctor-run-btn"
                  disabled={isDiagnosing || project.tracks.length === 0}
                  onClick={() => void handleRunMixDoctor()}
                >
                  {isDiagnosing ? (
                    <Loader2 size={14} aria-hidden="true" className={styles.spin} />
                  ) : (
                    <Sparkles size={14} aria-hidden="true" />
                  )}
                  <span>{isDiagnosing ? '診断中…' : '現在のミックスを診断'}</span>
                </button>
                {!mastering?.analysis && (
                  <span className={styles.mixHint}>
                    Mastering タブで解析済みだと音圧・帯域バランスも診断に含まれます
                  </span>
                )}
              </div>

              {mixDoctorResult && (
                <div className={styles.mixResults} aria-live="polite">
                  <div className={styles.resultBanner} role="status">
                    <span
                      className={`${styles.sourceBadge} ${
                        mixDoctorResult.source === 'workers-ai'
                          ? styles.sourceCloud
                          : styles.sourceLocal
                      }`}
                    >
                      {mixDoctorResult.source === 'workers-ai' ? 'Gemma 4 AI' : 'ローカル診断'}
                    </span>
                    <span className={styles.resultText}>{mixDoctorResult.report.headline}</span>
                  </div>

                  <div className={styles.findingsList}>
                    {mixDoctorResult.report.findings.map((finding, idx) => (
                      <article key={`${finding.category}-${idx}`} className={styles.findingCard}>
                        <div className={styles.findingHeader}>
                          <span
                            className={`${styles.severityBadge} ${
                              finding.severity === 'high'
                                ? styles.sevHigh
                                : finding.severity === 'medium'
                                  ? styles.sevMedium
                                  : styles.sevTip
                            }`}
                          >
                            {SEVERITY_LABELS[finding.severity]}
                          </span>
                          <span className={styles.categoryTag}>
                            {CATEGORY_LABELS[finding.category]}
                          </span>
                          {finding.trackId ? (
                            <button
                              type="button"
                              className={styles.trackChip}
                              onClick={() => {
                                selectTrack(finding.trackId!)
                                setNotice(
                                  `トラック「${finding.trackName ?? finding.trackId}」を選択しました。`,
                                )
                              }}
                            >
                              {finding.trackName ?? finding.trackId}
                            </button>
                          ) : finding.trackName ? (
                            <span className={styles.trackLabel}>{finding.trackName}</span>
                          ) : null}
                        </div>
                        <h4 className={styles.findingTitle}>{finding.title}</h4>
                        <p className={styles.findingDetail}>{finding.detail}</p>
                        <p className={styles.findingAction}>次の一手: {finding.actionHint}</p>
                      </article>
                    ))}
                  </div>

                  {mixDoctorResult.report.strengths.length > 0 && (
                    <div className={styles.strengthsBox}>
                      <span className={styles.strengthsTitle}>良い点</span>
                      <ul className={styles.strengthsList}>
                        {mixDoctorResult.report.strengths.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {mixDoctorError && (
                <p className={styles.errorBox} role="alert">
                  {mixDoctorError}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
