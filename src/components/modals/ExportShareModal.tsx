import { Check, Copy, Download, Loader2, LogIn, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  buildExportFilename,
  encodeStereoMp3,
  encodeStereoWav16,
} from '../../audio/exportCodec.ts'
import { exportProjectToMidi } from '../../audio/midiExport.ts'
import { renderProjectMixdown, type MixdownPhase } from '../../audio/offlineMixdown.ts'
import {
  analyzeMixdownAudio,
  computeAiMasteringSettings,
  MASTERING_PRESETS,
} from '../../domain/aiMastering.ts'
import { useAuthSync } from '../../state/authSyncContext.ts'
import { useProjects } from '../../state/projectsContext.ts'
import { getAssetStore } from '../../storage/assetStore.ts'
import type { Project, ProjectMasteringSettings } from '../../types/studio.ts'
import { ModalFrame } from './ModalFrame.tsx'
import styles from './ExportShareModal.module.css'

type ExportFormat = 'WAV' | 'MP3' | 'MIDI'

interface ExportShareModalProps {
  readonly open: boolean
  readonly project: Project
  readonly onClose: () => void
}

const FORMAT_OPTIONS: readonly { readonly id: ExportFormat; readonly note: string }[] = [
  { id: 'WAV', note: '非圧縮 16-bit ステレオ PCM' },
  { id: 'MP3', note: '320 kbps 共有用' },
  { id: 'MIDI', note: 'SMF Format 1・ノート/テンポ' },
]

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

  const [format, setFormat] = useState<ExportFormat>('WAV')
  const [aiMastering, setAiMastering] = useState(project.mastering?.enabled ?? false)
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
    if (isExporting) {
      return
    }

    const controller = new AbortController()
    abortRef.current = controller
    setIsExporting(true)
    setErrorMessage(null)
    setProgress(null)

    try {
      if (format === 'MIDI') {
        setStatusMessage('MIDI データを生成しています…')
        const midiBytes = exportProjectToMidi(project)
        const blob = new Blob([midiBytes], { type: 'audio/midi' })
        const filename = buildExportFilename(project.title, project.bpm, 'mid')
        triggerDownload(blob, filename)
        if (mountedRef.current) {
          setStatusMessage(`${filename} のダウンロードを開始しました。`)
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

      const mixdown = await renderProjectMixdown({
        project,
        assetStore: getAssetStore(),
        signal: controller.signal,
        applyMastering: aiMastering,
        masteringOverride: masteringToApply,
        onPhase: (phase) => {
          if (mountedRef.current) {
            setStatusMessage(phaseLabel(phase, format))
          }
        },
      })

      if (controller.signal.aborted) {
        return
      }

      if (mountedRef.current) {
        setStatusMessage(phaseLabel('encoding', format))
      }

      if (format === 'WAV') {
        const blob = encodeStereoWav16(mixdown.left, mixdown.right, mixdown.sampleRate)
        const filename = buildExportFilename(project.title, project.bpm, 'wav')
        triggerDownload(blob, filename)
        if (mountedRef.current) {
          setProgress(1)
          setStatusMessage(`${filename} のダウンロードを開始しました。`)
        }
      } else {
        setProgress(0)
        const blob = await encodeStereoMp3(
          mixdown.left,
          mixdown.right,
          mixdown.sampleRate,
          320,
          (ratio) => {
            if (mountedRef.current) {
              setProgress(ratio)
            }
          },
          controller.signal,
        )
        const filename = buildExportFilename(project.title, project.bpm, 'mp3')
        triggerDownload(blob, filename)
        if (mountedRef.current) {
          setProgress(1)
          setStatusMessage(`${filename} のダウンロードを開始しました。`)
        }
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

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.projectInfo}>
        <span className={styles.projectName}>{project.title}</span>
        <span className={`${styles.projectMeta} tabular-nums`}>
          {project.bpm} BPM · {project.tracks.length} トラック · ブラウザ内で直接書き出し
        </span>
      </div>

      <fieldset className={styles.fieldset} disabled={isExporting}>
        <legend className={styles.legend}>書き出しフォーマット</legend>
        <div className={styles.formatGrid}>
          {FORMAT_OPTIONS.map((item) => {
            const selected = format === item.id
            return (
              <label
                key={item.id}
                className={`${styles.formatOption} ${
                  selected ? styles.formatOptionSelected : ''
                }`}
              >
                <input
                  type="radio"
                  name="exportFormat"
                  value={item.id}
                  checked={selected}
                  onChange={() => setFormat(item.id)}
                  className={styles.srOnly}
                />
                <span className={styles.formatLabel}>{item.id}</span>
                <span className={styles.formatNote}>{item.note}</span>
              </label>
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
                ? '共有 URL から非ログインでも再生・視聴可能にする'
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
              <LogIn size={13} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className={styles.toggleRow}>
          <div className={styles.toggleMeta}>
            <span className={styles.toggleTitle}>Fork を許可</span>
            <span className={styles.toggleDesc}>公開リンクからのリミックス複製を許可する</span>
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
        <button type="submit" className={styles.primaryBtn} disabled={isExporting}>
          {isExporting ? (
            <Loader2 size={15} aria-hidden="true" />
          ) : (
            <Download size={15} aria-hidden="true" />
          )}
          <span>{isExporting ? '書き出し中…' : `${format} を書き出す`}</span>
        </button>
      </div>
    </form>
  )
}

export function ExportShareModal({ open, project, onClose }: ExportShareModalProps) {
  return (
    <ModalFrame open={open} title="書き出し & 共有" onClose={onClose}>
      {open && <ExportShareModalContent project={project} onClose={onClose} />}
    </ModalFrame>
  )
}
