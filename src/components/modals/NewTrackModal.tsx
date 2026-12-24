import { AudioWaveform, Drum, Loader2, Music2, Plus, Sparkles, Wand2 } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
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
  readonly onClose: () => void
  readonly onCreateTrack: (kind: TrackKind, name: string) => void
  readonly onSongstarterResult?: (
    result: SongstarterResult,
    mode: SongstarterApplyMode,
  ) => void
}

const TRACK_KIND_OPTIONS: readonly {
  readonly kind: TrackKind
  readonly label: string
  readonly desc: string
}[] = [
  { kind: 'audio', label: 'Audio', desc: 'ボーカル・ギター・ループ素材' },
  { kind: 'midi', label: 'MIDI / Synth', desc: 'シンセ・ベース・コード入力' },
  { kind: 'drum', label: 'Drum / Pattern', desc: '16 ステップシーケンサー対応' },
]

function NewTrackModalContent({
  initialTab,
  allowAddTracks,
  onClose,
  onCreateTrack,
  onSongstarterResult,
}: {
  readonly initialTab: NewTrackModalTab
  readonly allowAddTracks: boolean
  readonly onClose: () => void
  readonly onCreateTrack: (kind: TrackKind, name: string) => void
  readonly onSongstarterResult?: (
    result: SongstarterResult,
    mode: SongstarterApplyMode,
  ) => void
}) {
  const [tab, setTab] = useState<NewTrackModalTab>(initialTab)
  const tabPrefix = useId()
  const [trackKind, setTrackKind] = useState<TrackKind>('audio')
  const [trackName, setTrackName] = useState('')

  const [prompt, setPrompt] = useState('')
  const [genre, setGenre] = useState<string>(SONGSTARTER_GENRES[0])
  const [mood, setMood] = useState<string>(SONGSTARTER_MOODS[0])
  const [tempo, setTempo] = useState(118)
  const [isGenerating, setIsGenerating] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)

  const handleTrackSubmit = (event: FormEvent) => {
    event.preventDefault()
    onCreateTrack(trackKind, trackName.trim())
    onClose()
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
      onSongstarterResult?.(result, mode)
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
          <span>トラック追加</span>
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

          <div className={styles.actions}>
            <button type="button" className={styles.secondaryBtn} onClick={onClose}>
              キャンセル
            </button>
            <button type="submit" className={styles.primaryBtn}>
              <Plus size={15} aria-hidden="true" />
              <span>トラックを追加</span>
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
            プロンプトやジャンル・ムード・テンポから、Drum・Bass・Chords &amp; Lead の 4 小節ブループリントを自動生成します（Workers AI / オフライン自動フォールバック対応）。
          </p>

          <label className={styles.field}>
            <span className={styles.label}>イメージ・プロンプト（任意・最大 300 文字）</span>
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
                    ? '現在の曲へトラック追加'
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
  onClose,
  onCreateTrack,
  onSongstarterResult,
}: NewTrackModalProps) {
  return (
    <ModalFrame open={open} title="新規トラック & AI Songstarter" onClose={onClose}>
      {open && (
        <NewTrackModalContent
          initialTab={initialTab}
          allowAddTracks={allowAddTracks}
          onClose={onClose}
          onCreateTrack={onCreateTrack}
          onSongstarterResult={onSongstarterResult}
        />
      )}
    </ModalFrame>
  )
}
