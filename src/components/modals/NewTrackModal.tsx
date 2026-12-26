import { AudioWaveform, Drum, Loader2, Music2, Plus, Sparkles, Upload, Wand2 } from 'lucide-react'
import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { AUDIO_FILE_INPUT_ACCEPT } from '../../audio/audioFileImport.ts'
import { requestSongstarter, type SongstarterResult } from '../../cloud/cloudClient.ts'
import { SONGSTARTER_GENRES, SONGSTARTER_MOODS } from '../../domain/aiSongstarter.ts'
import { clampBpm, MAX_BPM, MIN_BPM } from '../../domain/timebase.ts'
import type { TrackKind } from '../../types/studio.ts'
import { ModalFrame } from './ModalFrame.tsx'
import styles from './NewTrackModal.module.css'

export type NewTrackModalTab = 'track' | 'ai'
export type SongstarterApplyMode = 'newProject' | 'addTracks'

interface NewTrackModalProps {
  readonly open: boolean
  readonly initialTab?: NewTrackModalTab
  readonly allowAddTracks?: boolean
  readonly bandFolders?: readonly string[]
  readonly defaultFolderName?: string
  readonly onClose: () => void
  readonly onCreateTrack: (kind: TrackKind, name: string, folderName?: string) => void
  readonly onImportAudioFiles?: (
    files: readonly File[],
    preferredTrackName?: string,
  ) => Promise<void> | void
  readonly onSongstarterResult?: (
    result: SongstarterResult,
    mode: SongstarterApplyMode,
    folderName?: string,
  ) => void
}

const TRACK_KIND_OPTIONS: readonly {
  readonly kind: TrackKind
  readonly label: string
  readonly desc: string
}[] = [
  { kind: 'audio', label: 'オーディオ', desc: 'ボーカル・ギター・ループ素材' },
  { kind: 'midi', label: 'MIDI', desc: 'シンセ・ベース・コード入力' },
  { kind: 'drum', label: 'ドラム', desc: '16 ステップでリズムを入力' },
]

function NewTrackModalContent({
  initialTab,
  allowAddTracks,
  bandFolders,
  defaultFolderName,
  onClose,
  onCreateTrack,
  onImportAudioFiles,
  onSongstarterResult,
}: {
  readonly initialTab: NewTrackModalTab
  readonly allowAddTracks: boolean
  readonly bandFolders: readonly string[]
  readonly defaultFolderName?: string
  readonly onClose: () => void
  readonly onCreateTrack: (kind: TrackKind, name: string, folderName?: string) => void
  readonly onImportAudioFiles?: (
    files: readonly File[],
    preferredTrackName?: string,
  ) => Promise<void> | void
  readonly onSongstarterResult?: (
    result: SongstarterResult,
    mode: SongstarterApplyMode,
    folderName?: string,
  ) => void
}) {
  const [tab, setTab] = useState<NewTrackModalTab>(initialTab)
  const tabPrefix = useId()
  const [trackKind, setTrackKind] = useState<TrackKind>('audio')
  const [trackName, setTrackName] = useState('')
  const [selectedFolder, setSelectedFolder] = useState<string>(defaultFolderName ?? '')
  const [isImportingAudio, setIsImportingAudio] = useState(false)
  const audioFileInputRef = useRef<HTMLInputElement>(null)

  const [prompt, setPrompt] = useState('')
  const [genre, setGenre] = useState<string>(SONGSTARTER_GENRES[0])
  const [mood, setMood] = useState<string>(SONGSTARTER_MOODS[0])
  const [tempo, setTempo] = useState(118)
  const [isGenerating, setIsGenerating] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)

  const folderOptions =
    defaultFolderName && !bandFolders.includes(defaultFolderName)
      ? [defaultFolderName, ...bandFolders]
      : bandFolders

  const handleTrackSubmit = (event: FormEvent) => {
    event.preventDefault()
    onCreateTrack(trackKind, trackName.trim(), selectedFolder || undefined)
    onClose()
  }

  const handleAudioFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0 || !onImportAudioFiles || isImportingAudio) {
      return
    }
    setIsImportingAudio(true)
    try {
      await onImportAudioFiles(files, trackName.trim() || undefined)
      onClose()
    } finally {
      setIsImportingAudio(false)
    }
  }

  const runSongstarter = async (mode: SongstarterApplyMode) => {
    if (isGenerating) return
    setIsGenerating(true)
    setAiError(null)
    try {
      const safeTempo = clampBpm(tempo)
      const result = await requestSongstarter({
        prompt: prompt.trim().slice(0, 300) || undefined,
        genre,
        mood,
        bpm: safeTempo,
      })
      onSongstarterResult?.(result, mode, selectedFolder || undefined)
      onClose()
    } catch (error) {
      setAiError(error instanceof Error ? error.message : 'AI 生成に失敗しました。')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleAiSubmit = (event: FormEvent) => {
    event.preventDefault()
    void runSongstarter(allowAddTracks ? 'addTracks' : 'newProject')
  }

  return (
    <div className={styles.content}>
      <div className={styles.tabList} role="tablist" aria-label="作成モード切替">
        <button
          id={`${tabPrefix}-tab-track`}
          type="button"
          role="tab"
          aria-selected={tab === 'track'}
          aria-controls={`${tabPrefix}-panel`}
          className={`${styles.tabBtn} ${tab === 'track' ? styles.tabBtnActive : ''}`}
          onClick={() => setTab('track')}
        >
          <Plus size={15} aria-hidden="true" />
          <span>{allowAddTracks ? 'トラック' : '楽器から作る'}</span>
        </button>
        <button
          id={`${tabPrefix}-tab-ai`}
          type="button"
          role="tab"
          aria-selected={tab === 'ai'}
          aria-controls={`${tabPrefix}-panel`}
          className={`${styles.tabBtn} ${tab === 'ai' ? styles.tabBtnActive : ''}`}
          onClick={() => setTab('ai')}
        >
          <Sparkles size={15} aria-hidden="true" />
          <span>AI Songstarter</span>
        </button>
      </div>

      {tab === 'track' ? (
        <form
          id={`${tabPrefix}-panel`}
          role="tabpanel"
          aria-labelledby={`${tabPrefix}-tab-track`}
          className={styles.form}
          onSubmit={handleTrackSubmit}
        >
          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>トラック種別</legend>
            <div className={styles.kindGrid}>
              {TRACK_KIND_OPTIONS.map((option) => {
                const selected = trackKind === option.kind
                return (
                  <label
                    key={option.kind}
                    className={`${styles.kindOption} ${
                      selected ? styles.kindOptionSelected : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="trackKind"
                      value={option.kind}
                      checked={selected}
                      onChange={() => setTrackKind(option.kind)}
                      className={styles.srOnly}
                    />
                    <span className={styles.kindIcon} aria-hidden="true">
                      {option.kind === 'audio' && <AudioWaveform size={16} />}
                      {option.kind === 'midi' && <Music2 size={16} />}
                      {option.kind === 'drum' && <Drum size={16} />}
                    </span>
                    <span className={styles.kindLabel}>{option.label}</span>
                    <span className={styles.kindDesc}>{option.desc}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>

          <label className={styles.field}>
            <span className={styles.label}>トラック名（任意）</span>
            <input
              type="text"
              value={trackName}
              onChange={(e) => setTrackName(e.target.value)}
              placeholder="空欄の場合は自動命名されます"
              className={styles.input}
              maxLength={48}
            />
          </label>

          {!allowAddTracks && (
            <label className={styles.field}>
              <span className={styles.label}>バンドフォルダ（任意）</span>
              <select
                value={selectedFolder}
                onChange={(e) => setSelectedFolder(e.target.value)}
                className={styles.input}
                aria-label="新規プロジェクトのバンドフォルダ"
                data-testid="new-track-folder-select"
              >
                <option value="">未分類</option>
                {folderOptions.map((folder) => (
                  <option key={folder} value={folder}>
                    {folder}
                  </option>
                ))}
              </select>
            </label>
          )}

          {allowAddTracks && trackKind === 'audio' && onImportAudioFiles && (
            <div className={styles.importBox}>
              <input
                ref={audioFileInputRef}
                type="file"
                accept={AUDIO_FILE_INPUT_ACCEPT}
                multiple
                className={styles.srOnly}
                onChange={(e) => void handleAudioFileChange(e)}
                data-testid="new-track-import-audio-input"
              />
              <button
                type="button"
                className={styles.importBtn}
                disabled={isImportingAudio}
                onClick={() => audioFileInputRef.current?.click()}
                data-testid="new-track-import-audio-btn"
              >
                {isImportingAudio ? (
                  <Loader2 size={15} aria-hidden="true" />
                ) : (
                  <Upload size={15} aria-hidden="true" />
                )}
                <span>
                  {isImportingAudio
                    ? '音声ファイルを読み込み中…'
                    : 'WAV / 音声ファイルを読み込んで追加'}
                </span>
              </button>
              <p className={styles.note}>
                WAV / MP3 / M4A / OGG 対応（最大 20MB・180秒 / タイムラインへ直接ドロップも可）
              </p>
            </div>
          )}

          <div className={styles.actions}>
            <button type="button" className={styles.secondaryBtn} onClick={onClose}>
              キャンセル
            </button>
            <button type="submit" className={styles.primaryBtn}>
              <Plus size={15} aria-hidden="true" />
              <span>{allowAddTracks ? 'トラックを追加' : '作成して開く'}</span>
            </button>
          </div>
        </form>
      ) : (
        <form
          id={`${tabPrefix}-panel`}
          role="tabpanel"
          aria-labelledby={`${tabPrefix}-tab-ai`}
          className={styles.form}
          onSubmit={handleAiSubmit}
        >
          <p className={styles.note}>
            ドラム、ベース、コードとメロディを組み合わせて 4 小節の下書きを作ります。オフラインでも使えます。
          </p>

          <label className={styles.field}>
            <span className={styles.label}>曲のイメージ（任意・300 文字まで）</span>
            <input
              type="text"
              value={prompt}
              maxLength={300}
              disabled={isGenerating}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="例: 切ない深夜の Lo-Fi ビート / 速い EDM 128bpm"
              className={styles.input}
            />
          </label>

          <div className={styles.twoCol}>
            <label className={styles.field}>
              <span className={styles.label}>ジャンル</span>
              <select
                value={genre}
                disabled={isGenerating}
                onChange={(e) => setGenre(e.target.value)}
                className={styles.input}
              >
                {SONGSTARTER_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.field}>
              <span className={styles.label}>ムード</span>
              <select
                value={mood}
                disabled={isGenerating}
                onChange={(e) => setMood(e.target.value)}
                className={styles.input}
              >
                {SONGSTARTER_MOODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className={styles.field}>
            <span className={styles.label}>テンポ（BPM）</span>
            <input
              type="number"
              inputMode="numeric"
              min={MIN_BPM}
              max={MAX_BPM}
              value={tempo}
              disabled={isGenerating}
              onChange={(e) => setTempo(Number(e.target.value))}
              className={`${styles.input} tabular-nums`}
            />
          </label>

          {!allowAddTracks && (
            <label className={styles.field}>
              <span className={styles.label}>バンドフォルダ（任意）</span>
              <select
                value={selectedFolder}
                disabled={isGenerating}
                onChange={(e) => setSelectedFolder(e.target.value)}
                className={styles.input}
                aria-label="AI Songstarter のバンドフォルダ"
                data-testid="ai-songstarter-folder-select"
              >
                <option value="">未分類</option>
                {folderOptions.map((folder) => (
                  <option key={folder} value={folder}>
                    {folder}
                  </option>
                ))}
              </select>
            </label>
          )}

          {aiError && (
            <p className={styles.previewBox} role="alert">
              {aiError}
            </p>
          )}

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={isGenerating}
              onClick={onClose}
            >
              キャンセル
            </button>
            {allowAddTracks && (
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={isGenerating}
                onClick={() => void runSongstarter('newProject')}
              >
                <Sparkles size={15} aria-hidden="true" />
                <span>新しい曲として生成</span>
              </button>
            )}
            <button type="submit" className={styles.primaryBtn} disabled={isGenerating}>
              {isGenerating ? (
                <Loader2 size={15} aria-hidden="true" />
              ) : (
                <Wand2 size={15} aria-hidden="true" />
              )}
              <span>
                {isGenerating
                  ? '生成中…'
                  : allowAddTracks
                    ? 'この曲に追加'
                    : '新しい曲を生成して開く'}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export function NewTrackModal({
  open,
  initialTab = 'track',
  allowAddTracks = false,
  bandFolders = [],
  defaultFolderName,
  onClose,
  onCreateTrack,
  onImportAudioFiles,
  onSongstarterResult,
}: NewTrackModalProps) {
  return (
    <ModalFrame open={open} title={allowAddTracks ? 'トラックを追加' : '新規プロジェクト'} onClose={onClose}>
      {open && (
        <NewTrackModalContent
          initialTab={initialTab}
          allowAddTracks={allowAddTracks}
          bandFolders={bandFolders}
          defaultFolderName={defaultFolderName}
          onClose={onClose}
          onCreateTrack={onCreateTrack}
          onImportAudioFiles={onImportAudioFiles}
          onSongstarterResult={onSongstarterResult}
        />
      )}
    </ModalFrame>
  )
}
