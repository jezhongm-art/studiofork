import { AudioWaveform, Drum, Music2, Plus, Sparkles, Wand2 } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { clampBpm, MAX_BPM, MIN_BPM } from '../../domain/timebase.ts'
import type { TrackKind } from '../../types/studio.ts'
import { ModalFrame } from './ModalFrame.tsx'
import styles from './NewTrackModal.module.css'

export type NewTrackModalTab = 'track' | 'ai'

interface NewTrackModalProps {
  readonly open: boolean
  readonly initialTab?: NewTrackModalTab
  readonly onClose: () => void
  readonly onCreateTrack: (kind: TrackKind, name: string) => void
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
  onClose,
  onCreateTrack,
}: {
  readonly initialTab: NewTrackModalTab
  readonly onClose: () => void
  readonly onCreateTrack: (kind: TrackKind, name: string) => void
}) {
  const [tab, setTab] = useState<NewTrackModalTab>(initialTab)
  const tabPrefix = useId()
  const [trackKind, setTrackKind] = useState<TrackKind>('audio')
  const [trackName, setTrackName] = useState('')

  const [genre, setGenre] = useState('Lo-Fi Hip Hop')
  const [mood, setMood] = useState('Chill')
  const [tempo, setTempo] = useState(118)
  const [aiPreview, setAiPreview] = useState<string | null>(null)

  const handleTrackSubmit = (event: FormEvent) => {
    event.preventDefault()
    onCreateTrack(trackKind, trackName.trim())
    onClose()
  }

  const handleAiPreview = (event: FormEvent) => {
    event.preventDefault()
    const safeTempo = clampBpm(tempo)
    setAiPreview(
      `条件（${genre} / ${mood} / ${safeTempo} BPM）を受け付けました。M4 で AI 楽曲生成 API と連携予定です。`,
    )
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
          onSubmit={handleAiPreview}
        >
          <p className={styles.note}>
            ジャンル・ムード・テンポを指定してアイデアの下書きを生成する枠です（M4 で AI 推論 API と連携予定）。
          </p>

          <div className={styles.twoCol}>
            <label className={styles.field}>
              <span className={styles.label}>ジャンル</span>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className={styles.input}
              >
                <option value="Lo-Fi Hip Hop">Lo-Fi Hip Hop</option>
                <option value="City Pop">City Pop</option>
                <option value="House">House</option>
                <option value="Indie Rock">Indie Rock</option>
                <option value="Ambient">Ambient</option>
              </select>
            </label>

            <label className={styles.field}>
              <span className={styles.label}>ムード</span>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className={styles.input}
              >
                <option value="Chill">Chill</option>
                <option value="Energetic">Energetic</option>
                <option value="Nocturnal">Nocturnal</option>
                <option value="Warm">Warm</option>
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
              onChange={(e) => setTempo(Number(e.target.value))}
              className={`${styles.input} tabular-nums`}
            />
          </label>

          {aiPreview && (
            <p className={styles.previewBox} role="status" aria-live="polite">
              {aiPreview}
            </p>
          )}

          <div className={styles.actions}>
            <button type="button" className={styles.secondaryBtn} onClick={onClose}>
              閉じる
            </button>
            <button type="submit" className={styles.primaryBtn}>
              <Wand2 size={15} aria-hidden="true" />
              <span>生成条件をプレビュー</span>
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
  onClose,
  onCreateTrack,
}: NewTrackModalProps) {
  return (
    <ModalFrame open={open} title="新規トラック & AI Songstarter" onClose={onClose}>
      {open && (
        <NewTrackModalContent
          initialTab={initialTab}
          onClose={onClose}
          onCreateTrack={onCreateTrack}
        />
      )}
    </ModalFrame>
  )
}
