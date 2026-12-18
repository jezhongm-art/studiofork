import { Download } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { ModalFrame } from './ModalFrame.tsx'
import styles from './ExportShareModal.module.css'

type ExportFormat = 'WAV' | 'MP3' | 'MIDI'

interface ExportShareModalProps {
  readonly open: boolean
  readonly projectTitle: string
  readonly bpm: number
  readonly trackCount: number
  readonly onClose: () => void
}

const FORMAT_OPTIONS: readonly { readonly id: ExportFormat; readonly note: string }[] = [
  { id: 'WAV', note: '非圧縮 24-bit PCM' },
  { id: 'MP3', note: '320 kbps 共有用' },
  { id: 'MIDI', note: 'ノート・テンポ情報' },
]

function ExportShareModalContent({
  projectTitle,
  bpm,
  trackCount,
  onClose,
}: {
  readonly projectTitle: string
  readonly bpm: number
  readonly trackCount: number
  readonly onClose: () => void
}) {
  const [format, setFormat] = useState<ExportFormat>('WAV')
  const [aiMastering, setAiMastering] = useState(false)
  const [isPublic, setIsPublic] = useState(false)
  const [allowFork, setAllowFork] = useState(true)
  const [previewMessage, setPreviewMessage] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const summaryParts = [
      `形式: ${format}`,
      `AI マスタリング: ${aiMastering ? 'ON' : 'OFF'}`,
      `公開設定: ${isPublic ? '公開' : '非公開'}`,
      `Fork 許可: ${allowFork ? 'ON' : 'OFF'}`,
    ]
    setPreviewMessage(
      `${summaryParts.join(' / ')}。M3 で実エンコード・共有リンク発行を予定しています（M0 はローカル保存のみ）。`,
    )
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.projectInfo}>
        <span className={styles.projectName}>{projectTitle}</span>
        <span className={`${styles.projectMeta} tabular-nums`}>
          {bpm} BPM · {trackCount} トラック · ローカル保存
        </span>
      </div>

      <fieldset className={styles.fieldset}>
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
            <span className={styles.toggleDesc}>最終音圧バランスを自動調整（M4 連携予定）</span>
          </div>
          <button
            type="button"
            className={`${styles.switchBtn} ${aiMastering ? styles.switchOn : ''}`}
            aria-pressed={aiMastering}
            aria-label="AI マスタリングを切替"
            onClick={() => setAiMastering((prev) => !prev)}
          >
            {aiMastering ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className={styles.toggleRow}>
          <div className={styles.toggleMeta}>
            <span className={styles.toggleTitle}>プロジェクトを公開</span>
            <span className={styles.toggleDesc}>共有 URL から再生可能にする（M3 連携予定）</span>
          </div>
          <button
            type="button"
            className={`${styles.switchBtn} ${isPublic ? styles.switchOn : ''}`}
            aria-pressed={isPublic}
            aria-label="公開設定を切替"
            onClick={() => setIsPublic((prev) => !prev)}
          >
            {isPublic ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className={styles.toggleRow}>
          <div className={styles.toggleMeta}>
            <span className={styles.toggleTitle}>Fork を許可</span>
            <span className={styles.toggleDesc}>他ユーザーによるリミックス複製を許可（M5 連携予定）</span>
          </div>
          <button
            type="button"
            className={`${styles.switchBtn} ${allowFork ? styles.switchOn : ''}`}
            aria-pressed={allowFork}
            aria-label="Fork 許可を切替"
            onClick={() => setAllowFork((prev) => !prev)}
          >
            {allowFork ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {previewMessage && (
        <p className={styles.previewBox} role="status" aria-live="polite">
          {previewMessage}
        </p>
      )}

      <div className={styles.actions}>
        <button type="button" className={styles.secondaryBtn} onClick={onClose}>
          閉じる
        </button>
        <button type="submit" className={styles.primaryBtn}>
          <Download size={15} aria-hidden="true" />
          <span>書き出し設定を確認</span>
        </button>
      </div>
    </form>
  )
}

export function ExportShareModal({
  open,
  projectTitle,
  bpm,
  trackCount,
  onClose,
}: ExportShareModalProps) {
  return (
    <ModalFrame open={open} title="書き出し & 共有" onClose={onClose}>
      {open && (
        <ExportShareModalContent
          projectTitle={projectTitle}
          bpm={bpm}
          trackCount={trackCount}
          onClose={onClose}
        />
      )}
    </ModalFrame>
  )
}
