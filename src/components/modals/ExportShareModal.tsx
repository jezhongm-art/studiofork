import { Check, Copy, Download, Loader2, LogIn, X } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import {
  buildExportFilename,
  encodeStereoMp3,
  encodeStereoWav,
  type Mp3BitrateKbps,
  type WavBitDepth,
} from '../../audio/exportCodec.ts'
import { exportProjectToMidi, type MidiFileFormat } from '../../audio/midiExport.ts'
import { renderProjectMixdown, type MixdownPhase } from '../../audio/offlineMixdown.ts'
import {
  analyzeMixdownAudio,
  computeAiMasteringSettings,
  MASTERING_PRESETS,
} from '../../domain/aiMastering.ts'
import { isTrackAudible } from '../../domain/audible.ts'
import { useAuthSync } from '../../state/authSyncContext.ts'
import { useProjects } from '../../state/projectsContext.ts'
import { getAssetStore } from '../../storage/assetStore.ts'
import type { Project, ProjectMasteringSettings, Track } from '../../types/studio.ts'
import { ModalFrame } from './ModalFrame.tsx'
import styles from './ExportShareModal.module.css'

type ExportFormat = 'WAV' | 'MP3' | 'MIDI'
type ExportScope = 'master' | 'single' | 'stems'

interface ExportShareModalProps {
  readonly open: boolean
  readonly project: Project
  readonly onClose: () => void
}

const WAV_BIT_DEPTH_OPTIONS: readonly { readonly value: WavBitDepth; readonly label: string }[] = [
  { value: 16, label: '16-bit PCM' },
  { value: 24, label: '24-bit PCM' },
  { value: 32, label: '32-bit Float' },
]

const MP3_BITRATE_OPTIONS: readonly { readonly value: Mp3BitrateKbps; readonly label: string }[] = [
  { value: 128, label: '128 kbps' },
  { value: 192, label: '192 kbps' },
  { value: 256, label: '256 kbps' },
  { value: 320, label: '320 kbps' },
]

const MIDI_FORMAT_OPTIONS: readonly { readonly value: MidiFileFormat; readonly label: string }[] = [
  { value: 1, label: 'Format 1' },
  { value: 0, label: 'Format 0' },
]

const SCOPE_OPTIONS: readonly { readonly id: ExportScope; readonly label: string; readonly note: string }[] = [
  { id: 'master', label: 'マスター', note: '全可聴トラックを統合' },
  { id: 'single', label: '選択トラック', note: '1 本のみソロ書き出し' },
  { id: 'stems', label: '全ステム', note: 'トラック別に順番保存' },
]

function waitAbortable(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      const err =
        typeof DOMException === 'function'
          ? new DOMException('Export cancelled', 'AbortError')
          : Object.assign(new Error('Export cancelled'), { name: 'AbortError' })
      reject(err)
      return
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      window.clearTimeout(timer)
      const err =
        typeof DOMException === 'function'
          ? new DOMException('Export cancelled', 'AbortError')
          : Object.assign(new Error('Export cancelled'), { name: 'AbortError' })
      reject(err)
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 10_000)
}

function phaseLabel(phase: MixdownPhase, format: ExportFormat): string {
  switch (phase) {
    case 'preparing':
      return '音源とオートメーションを準備しています…'
    case 'rendering':
      return 'マルチトラックをオフライン合成しています…'
    case 'encoding':
      return `${format} ファイルへエンコードしています…`
  }
}

function ExportShareModalContent({
  project,
  onClose,
}: {
  readonly project: Project
  readonly onClose: () => void
}) {
  const { user, sharingByProjectId, openAuthModal, updateProjectSharing } = useAuthSync()
  const { setProjectMastering, isReadOnly } = useProjects()
  const savedSharing = sharingByProjectId[project.id]

  const exportFormId = useId()
  const [format, setFormat] = useState<ExportFormat>('WAV')
  const [wavBitDepth, setWavBitDepth] = useState<WavBitDepth>(16)
  const [mp3Bitrate, setMp3Bitrate] = useState<Mp3BitrateKbps>(320)
  const [midiFormat, setMidiFormat] = useState<MidiFileFormat>(1)
  const [scope, setScope] = useState<ExportScope>('master')
  const [includeMutedStems, setIncludeMutedStems] = useState(false)
  const [selectedTrackId, setSelectedTrackId] = useState<string>(
    () => project.tracks[0]?.id ?? '',
  )
  const [aiMastering, setAiMastering] = useState(project.mastering?.enabled ?? false)

  const resolvedTrack: Track | null =
    project.tracks.find((track) => track.id === selectedTrackId) ??
    project.tracks[0] ??
    null
  const audibleTracks = project.tracks.filter((track) => isTrackAudible(track, project.tracks))
  const inaudibleTrackCount = project.tracks.length - audibleTracks.length
  const baseStemTracks: readonly Track[] = includeMutedStems ? project.tracks : audibleTracks
  const stemTargets: readonly Track[] =
    format === 'MIDI'
      ? baseStemTracks.filter((track) => track.kind === 'midi' || track.kind === 'drum')
      : baseStemTracks

  let scopeBlockReason: string | null = null
  if (scope === 'single') {
    if (!resolvedTrack) {
      scopeBlockReason = '書き出すトラックがありません。'
    } else if (format === 'MIDI' && resolvedTrack.kind === 'audio') {
      scopeBlockReason =
        'Audio トラックは MIDI 形式では書き出せません。WAV / MP3 を選択するか、MIDI / Drum トラックを選んでください。'
    }
  } else if (scope === 'stems') {
    if (project.tracks.length === 0) {
      scopeBlockReason = '書き出すトラックがありません。'
    } else if (stemTargets.length === 0) {
      scopeBlockReason =
        format === 'MIDI'
          ? includeMutedStems
            ? 'MIDI 形式で書き出せる MIDI / Drum トラックがありません。WAV または MP3 を選択してください。'
            : 'MIDI 形式で書き出せる可聴トラックがありません。ミュートを解除するか「ミュート中トラックも含める」を ON にしてください。'
          : '書き出せる可聴トラックがありません。ミュートを解除するか「ミュート中トラックも含める」を ON にしてください。'
    }
  }
  const [isPublic, setIsPublic] = useState(savedSharing?.isPublic ?? false)
  const [allowFork, setAllowFork] = useState(savedSharing?.allowFork ?? true)
  const [sharingBusy, setSharingBusy] = useState(false)
  const [sharingNotice, setSharingNotice] = useState<string | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/studio/${project.id}`
      : `/studio/${project.id}`

  const handleToggleSharing = async (nextIsPublic: boolean, nextAllowFork: boolean) => {
    if (!user || sharingBusy) return
    setSharingBusy(true)
    setSharingNotice(null)
    const prevPublic = isPublic
    const prevAllowFork = allowFork
    setIsPublic(nextIsPublic)
    setAllowFork(nextAllowFork)
    const res = await updateProjectSharing(project, {
      isPublic: nextIsPublic,
      allowFork: nextAllowFork,
    })
    setSharingBusy(false)
    if (!res.ok) {
      setIsPublic(prevPublic)
      setAllowFork(prevAllowFork)
      setSharingNotice(res.error ?? '公開設定の保存に失敗しました。')
    } else {
      setSharingNotice(
        nextIsPublic ? '公開リンクを有効化しました。' : 'プロジェクトを非公開にしました。',
      )
    }
  }

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      setSharingNotice('URL のコピーに失敗しました。手動で選択してコピーしてください。')
    }
  }

  const abortRef = useRef<AbortController | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      abortRef.current?.abort()
      abortRef.current = null
    }
  }, [])

  const handleCancel = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
  }, [])

  const handleClose = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    onClose()
  }, [onClose])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isExporting || scopeBlockReason !== null) {
      return
    }

    const controller = new AbortController()
    abortRef.current = controller
    setIsExporting(true)
    setErrorMessage(null)
    setProgress(null)

    try {
      const renderAndDownloadAudio = async (
        onlyTrackId: string | undefined,
        suffix: string | undefined,
        masteringToApply: ProjectMasteringSettings | null,
        labelPrefix: string,
        onEncodeRatio?: (ratio: number) => void,
      ): Promise<string | null> => {
        const mixdown = await renderProjectMixdown({
          project,
          assetStore: getAssetStore(),
          signal: controller.signal,
          applyMastering: aiMastering,
          masteringOverride: masteringToApply,
          onlyTrackId,
          onPhase: (phase) => {
            if (mountedRef.current) {
              setStatusMessage(`${labelPrefix}${phaseLabel(phase, format)}`)
            }
          },
        })
        if (controller.signal.aborted) {
          return null
        }
        if (mountedRef.current) {
          setStatusMessage(`${labelPrefix}${phaseLabel('encoding', format)}`)
        }
        if (format === 'WAV') {
          const blob = encodeStereoWav(mixdown.left, mixdown.right, mixdown.sampleRate, wavBitDepth)
          const filename = buildExportFilename(project.title, project.bpm, 'wav', suffix)
          triggerDownload(blob, filename)
          onEncodeRatio?.(1)
          return filename
        }
        onEncodeRatio?.(0)
        const blob = await encodeStereoMp3(
          mixdown.left,
          mixdown.right,
          mixdown.sampleRate,
          mp3Bitrate,
          (ratio) => {
            onEncodeRatio?.(ratio)
          },
          controller.signal,
        )
        if (controller.signal.aborted) {
          return null
        }
        const filename = buildExportFilename(project.title, project.bpm, 'mp3', suffix)
        triggerDownload(blob, filename)
        onEncodeRatio?.(1)
        return filename
      }

      const qualitySummary =
        format === 'WAV'
          ? wavBitDepth === 32
            ? '32-bit Float'
            : `${wavBitDepth}-bit PCM`
          : format === 'MP3'
            ? `${mp3Bitrate} kbps`
            : midiFormat === 0
              ? 'SMF Format 0'
              : 'SMF Format 1'

      if (format === 'MIDI') {
        if (scope === 'stems') {
          const targets = stemTargets
          for (let i = 0; i < targets.length; i++) {
            if (controller.signal.aborted) {
              return
            }
            const track = targets[i]
            if (mountedRef.current) {
              setStatusMessage(`${i + 1} / ${targets.length} トラック書き出し中（${track.name}）…`)
              setProgress(i / targets.length)
            }
            const midiBytes = exportProjectToMidi(project, {
              onlyTrackId: track.id,
              format: midiFormat,
            })
            const blob = new Blob([midiBytes], { type: 'audio/midi' })
            const filename = buildExportFilename(project.title, project.bpm, 'mid', track.name)
            triggerDownload(blob, filename)
            if (mountedRef.current) {
              setProgress((i + 1) / targets.length)
            }
            if (i < targets.length - 1) {
              await waitAbortable(150, controller.signal)
            }
          }
          if (mountedRef.current) {
            setStatusMessage(
              `${targets.length} トラックの MIDI（${qualitySummary}）個別書き出しが完了しました。`,
            )
          }
          return
        }

        const onlyTrack = scope === 'single' ? resolvedTrack : null
        setStatusMessage('MIDI データを生成しています…')
        const midiBytes = exportProjectToMidi(project, {
          onlyTrackId: onlyTrack?.id,
          format: midiFormat,
        })
        const blob = new Blob([midiBytes], { type: 'audio/midi' })
        const filename = buildExportFilename(
          project.title,
          project.bpm,
          'mid',
          onlyTrack?.name,
        )
        triggerDownload(blob, filename)
        if (mountedRef.current) {
          setStatusMessage(`${filename}（${qualitySummary}）のダウンロードを開始しました。`)
        }
        return
      }

      let masteringToApply: ProjectMasteringSettings | null = null
      if (aiMastering) {
        if (project.mastering) {
          masteringToApply = { ...project.mastering, enabled: true }
        } else {
          if (mountedRef.current) {
            setStatusMessage('AI マスタリング用の音響解析を実行しています…')
          }
          const dryMix = await renderProjectMixdown({
            project,
            assetStore: getAssetStore(),
            signal: controller.signal,
            applyMastering: false,
            onlyTrackId: scope === 'single' ? resolvedTrack?.id : undefined,
          })
          if (controller.signal.aborted) {
            return
          }
          const analysis = analyzeMixdownAudio(dryMix.left, dryMix.right, dryMix.sampleRate)
          masteringToApply = computeAiMasteringSettings(analysis, 'streaming', Date.now())
          if (!isReadOnly) {
            setProjectMastering(project.id, masteringToApply)
          }
        }
      }

      if (scope === 'stems') {
        const targets = stemTargets
        for (let i = 0; i < targets.length; i++) {
          if (controller.signal.aborted) {
            return
          }
          const track = targets[i]
          const prefix = `${i + 1} / ${targets.length} トラック書き出し中（${track.name}）: `
          if (mountedRef.current) {
            setStatusMessage(`${i + 1} / ${targets.length} トラック書き出し中（${track.name}）…`)
            setProgress(i / targets.length)
          }
          const filename = await renderAndDownloadAudio(
            track.id,
            track.name,
            masteringToApply,
            prefix,
            (subRatio) => {
              if (mountedRef.current) {
                setProgress((i + subRatio) / targets.length)
              }
            },
          )
          if (!filename || controller.signal.aborted) {
            return
          }
          if (i < targets.length - 1) {
            await waitAbortable(150, controller.signal)
          }
        }
        if (mountedRef.current) {
          setProgress(1)
          setStatusMessage(
            `${targets.length} トラックの ${format}（${qualitySummary}）個別書き出しが完了しました。`,
          )
        }
        return
      }

      const onlyTrack = scope === 'single' ? resolvedTrack : null
      const filename = await renderAndDownloadAudio(
        onlyTrack?.id,
        onlyTrack?.name,
        masteringToApply,
        '',
        (ratio) => {
          if (mountedRef.current) {
            setProgress(ratio)
          }
        },
      )
      if (filename && mountedRef.current) {
        setProgress(1)
        setStatusMessage(`${filename}（${qualitySummary}）のダウンロードを開始しました。`)
      }
    } catch (error) {
      if (isAbortError(error)) {
        if (mountedRef.current) {
          setStatusMessage('書き出しをキャンセルしました。')
          setProgress(null)
        }
      } else if (mountedRef.current) {
        const detail = error instanceof Error ? error.message : '不明なエラー'
        setErrorMessage(`書き出しに失敗しました: ${detail}`)
        setStatusMessage(null)
        setProgress(null)
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
      }
      if (mountedRef.current) {
        setIsExporting(false)
      }
    }
  }

  const progressPct = progress !== null ? Math.round(progress * 100) : null

  const footerActions = (
    <div className={styles.actions}>
      {isExporting ? (
        <button type="button" className={styles.secondaryBtn} onClick={handleCancel}>
          <X size={15} aria-hidden="true" />
          <span>キャンセル</span>
        </button>
      ) : (
        <button type="button" className={styles.secondaryBtn} onClick={handleClose}>
          閉じる
        </button>
      )}
      <button
        type="submit"
        form={exportFormId}
        className={styles.primaryBtn}
        disabled={isExporting || scopeBlockReason !== null}
        data-testid="export-submit-btn"
      >
        {isExporting ? (
          <Loader2 size={15} aria-hidden="true" />
        ) : (
          <Download size={15} aria-hidden="true" />
        )}
        <span>
          {isExporting
            ? '書き出し中…'
            : scope === 'stems'
              ? `${stemTargets.length} トラックを ${format} 書き出し`
              : scope === 'single' && resolvedTrack
                ? `選択トラックを ${format} 書き出し`
                : `${format} を書き出す`}
        </span>
      </button>
    </div>
  )

  return (
    <ModalFrame open={true} title="書き出し・共有" onClose={handleClose} footer={footerActions}>
      <form id={exportFormId} className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.projectInfo}>
        <span className={styles.projectName}>{project.title}</span>
        <span className={`${styles.projectMeta} tabular-nums`}>
          {project.bpm} BPM · {project.timeSignature.numerator}/{project.timeSignature.denominator} · {project.tracks.length} トラック
        </span>
      </div>

      <fieldset className={styles.fieldset} disabled={isExporting}>
        <legend className={styles.legend}>書き出し対象</legend>
        <div className={styles.scopeGrid}>
          {SCOPE_OPTIONS.map((item) => {
            const selected = scope === item.id
            return (
              <label
                key={item.id}
                className={`${styles.scopeOption} ${
                  selected ? styles.formatOptionSelected : ''
                }`}
                data-testid={`export-scope-${item.id}`}
              >
                <input
                  type="radio"
                  name="exportScope"
                  value={item.id}
                  checked={selected}
                  onChange={() => setScope(item.id)}
                  className={styles.srOnly}
                />
                <span className={styles.scopeLabel}>{item.label}</span>
                <span className={styles.scopeNote}>{item.note}</span>
              </label>
            )
          })}
        </div>

        {scope === 'single' && project.tracks.length > 0 && (
          <label className={styles.trackSelectField}>
            <span className={styles.trackSelectLabel}>対象トラック</span>
            <select
              className={styles.trackSelect}
              value={resolvedTrack?.id ?? ''}
              disabled={isExporting}
              onChange={(e) => setSelectedTrackId(e.target.value)}
              aria-label="書き出し対象トラック"
              data-testid="export-track-select"
            >
              {project.tracks.map((track) => (
                <option key={track.id} value={track.id}>
                  {track.name} ({track.kind})
                </option>
              ))}
            </select>
          </label>
        )}

        {scope === 'stems' && project.tracks.length > 0 && (
          <>
            <label className={styles.stemOptionCheckbox}>
              <input
                type="checkbox"
                checked={includeMutedStems}
                disabled={isExporting}
                onChange={(e) => setIncludeMutedStems(e.target.checked)}
                data-testid="export-include-muted-stems"
              />
              <span>
                ミュート中トラックも含める
                {inaudibleTrackCount > 0 ? `（現在 ${inaudibleTrackCount} 本）` : ''}
              </span>
            </label>
            {!scopeBlockReason && (
              <p className={styles.scopeHint}>
                {format === 'MIDI'
                  ? `MIDI / Drum トラック（${stemTargets.length} 本）を順番に個別ダウンロードします。`
                  : `対象 ${stemTargets.length} トラックを曲全体と同一尺・頭揃えで順番に個別ダウンロードします（${includeMutedStems ? 'ミュート中を含む' : 'ミュート中は除外'}）。`}
              </p>
            )}
          </>
        )}

        {scopeBlockReason && (
          <p className={styles.scopeWarn} role="status" data-testid="export-scope-warning">
            {scopeBlockReason}
          </p>
        )}
      </fieldset>

      <fieldset className={styles.fieldset} disabled={isExporting}>
        <legend className={styles.legend}>ファイル形式</legend>
        <div className={styles.formatGrid}>
          {(
            [
              {
                id: 'WAV' as const,
                note:
                  wavBitDepth === 32
                    ? '非圧縮 32-bit Float'
                    : `非圧縮 ${wavBitDepth}-bit PCM`,
                selectLabel: 'WAV 量子化ビット数',
                selectTestId: 'export-quality-wav',
                selectValue: wavBitDepth,
                options: WAV_BIT_DEPTH_OPTIONS,
                onSelectChange: (value: string) => setWavBitDepth(Number(value) as WavBitDepth),
              },
              {
                id: 'MP3' as const,
                note: `軽量圧縮 (${mp3Bitrate} kbps)`,
                selectLabel: 'MP3 ビットレート',
                selectTestId: 'export-quality-mp3',
                selectValue: mp3Bitrate,
                options: MP3_BITRATE_OPTIONS,
                onSelectChange: (value: string) => setMp3Bitrate(Number(value) as Mp3BitrateKbps),
              },
              {
                id: 'MIDI' as const,
                note:
                  midiFormat === 1
                    ? 'ノート・テンポ (トラック別)'
                    : 'ノート・テンポ (1トラック統合)',
                selectLabel: 'MIDI SMF 形式',
                selectTestId: 'export-quality-midi',
                selectValue: midiFormat,
                options: MIDI_FORMAT_OPTIONS,
                onSelectChange: (value: string) => setMidiFormat(Number(value) as MidiFileFormat),
              },
            ]
          ).map((item) => {
            const selected = format === item.id
            return (
              <div
                key={item.id}
                className={`${styles.formatOption} ${
                  selected ? styles.formatOptionSelected : ''
                }`}
                data-testid={`export-format-${item.id.toLowerCase()}`}
                onClick={() => {
                  if (!isExporting) {
                    setFormat(item.id)
                  }
                }}
              >
                <label className={styles.formatMain}>
                  <input
                    type="radio"
                    name="exportFormat"
                    value={item.id}
                    checked={selected}
                    onChange={() => setFormat(item.id)}
                    className={styles.srOnly}
                  />
                  <span
                    className={`${styles.formatRadio} ${
                      selected ? styles.formatRadioSelected : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span className={styles.formatLabel}>{item.id}</span>
                  <span className={styles.formatNote}>{item.note}</span>
                </label>

                <select
                  className={styles.qualitySelect}
                  value={item.selectValue}
                  disabled={isExporting}
                  aria-label={item.selectLabel}
                  data-testid={item.selectTestId}
                  onClick={(e) => {
                    e.stopPropagation()
                    setFormat(item.id)
                  }}
                  onChange={(e) => {
                    e.stopPropagation()
                    setFormat(item.id)
                    item.onSelectChange(e.target.value)
                  }}
                >
                  {item.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )
          })}
        </div>
      </fieldset>

      <div className={styles.toggleList}>
        <div className={styles.toggleRow}>
          <div className={styles.toggleMeta}>
            <span className={styles.toggleTitle}>AI マスタリング</span>
            <span className={styles.toggleDesc}>
              {project.mastering
                ? `${MASTERING_PRESETS[project.mastering.preset].label} 設定を WAV / MP3 書き出しへ適用`
                : 'ON にすると書き出し前に自動解析し Streaming (-14 LUFS) へ最適化'}
            </span>
          </div>
          <button
            type="button"
            className={`${styles.switchBtn} ${aiMastering ? styles.switchOn : ''}`}
            aria-pressed={aiMastering}
            aria-label="AI マスタリングを切替"
            disabled={isExporting || format === 'MIDI'}
            onClick={() => setAiMastering((prev) => !prev)}
          >
            {aiMastering ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className={styles.toggleRow}>
          <div className={styles.toggleMeta}>
            <span className={styles.toggleTitle}>プロジェクトを公開</span>
            <span className={styles.toggleDesc}>
              {user
                ? 'リンクを知っている人はログインせずに再生できます'
                : 'ログインすると公開リンクを発行できます'}
            </span>
          </div>
          {user ? (
            <button
              type="button"
              className={`${styles.switchBtn} ${isPublic ? styles.switchOn : ''}`}
              aria-pressed={isPublic}
              aria-label="公開設定を切替"
              disabled={isExporting || sharingBusy}
              onClick={() => void handleToggleSharing(!isPublic, allowFork)}
            >
              {isPublic ? 'ON' : 'OFF'}
            </button>
          ) : (
            <button
              type="button"
              className={styles.switchBtn}
              onClick={() => {
                handleClose()
                openAuthModal()
              }}
            >
              <LogIn size={13} aria-hidden="true" /> ログイン
            </button>
          )}
        </div>

        <div className={styles.toggleRow}>
          <div className={styles.toggleMeta}>
            <span className={styles.toggleTitle}>Fork を許可</span>
            <span className={styles.toggleDesc}>ほかの人が曲を複製して編集できます</span>
          </div>
          <button
            type="button"
            className={`${styles.switchBtn} ${allowFork ? styles.switchOn : ''}`}
            aria-pressed={allowFork}
            aria-label="Fork 許可を切替"
            disabled={!user || isExporting || sharingBusy}
            onClick={() => void handleToggleSharing(isPublic, !allowFork)}
          >
            {allowFork ? 'ON' : 'OFF'}
          </button>
        </div>

        {user && isPublic && (
          <div className={styles.shareLinkBox}>
            <input
              type="text"
              readOnly
              value={shareUrl}
              className={styles.shareLinkInput}
              aria-label="公開共有 URL"
              onFocus={(e) => e.currentTarget.select()}
            />
            <button
              type="button"
              className={styles.copyBtn}
              onClick={() => void handleCopyShareUrl()}
            >
              {copiedLink ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copiedLink ? 'コピー済' : 'コピー'}</span>
            </button>
          </div>
        )}

        {sharingNotice && (
          <p className={styles.previewBox} role="status" aria-live="polite">
            {sharingNotice}
          </p>
        )}
      </div>

      {isExporting && (
        <div className={styles.progressWrap} role="status" aria-live="polite">
          <div className={styles.progressTrack}>
            <div
              className={`${styles.progressBar} ${
                progressPct === null ? styles.progressBarIndeterminate : ''
              }`}
              style={progressPct !== null ? { width: `${progressPct}%` } : undefined}
            />
          </div>
          <span className={styles.progressText}>
            {statusMessage ?? '書き出し処理中…'}
            {progressPct !== null ? ` (${progressPct}%)` : ''}
          </span>
        </div>
      )}

      {!isExporting && statusMessage && (
        <p className={styles.previewBox} role="status" aria-live="polite">
          {statusMessage}
        </p>
      )}

      {errorMessage && (
        <p className={`${styles.previewBox} ${styles.errorBox}`} role="alert">
          {errorMessage}
        </p>
      )}
      </form>
    </ModalFrame>
  )
}

export function ExportShareModal({ open, project, onClose }: ExportShareModalProps) {
  if (!open) {
    return null
  }
  return <ExportShareModalContent project={project} onClose={onClose} />
}
