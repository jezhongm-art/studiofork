import { SlidersHorizontal, Sparkles, Wand2 } from 'lucide-react'
import { useId, useState } from 'react'
import { useProjects } from '../../../state/projectsContext.ts'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import styles from './Tier2PreviewPanel.module.css'

interface Tier2PreviewPanelProps {
  readonly mode: 'fx' | 'ai'
}

type AiToolKind = 'songstarter' | 'splitter' | 'mastering'

const AI_TOOL_LABELS: Record<AiToolKind, string> = {
  songstarter: 'Songstarter',
  splitter: 'Splitter（ステム分離）',
  mastering: 'Mastering（最終音圧調整）',
}

export function Tier2PreviewPanel({ mode }: Tier2PreviewPanelProps) {
  const { toggleTrackFx } = useProjects()
  const { project, ui } = useStudioSession()

  const [aiTool, setAiTool] = useState<AiToolKind>('songstarter')
  const aiTabsId = useId()
  const [genre, setGenre] = useState('Lo-Fi Hip Hop')
  const [mood, setMood] = useState('Chill')
  const [stemTarget, setStemTarget] = useState('4 Stems (Vocal / Drum / Bass / Other)')
  const [masterTarget, setMasterTarget] = useState('Streaming (-14 LUFS)')
  const [aiFeedback, setAiFeedback] = useState<string | null>(null)

  const selectedTrack =
    project.tracks.find((track) => track.id === ui.selectedTrackId) ?? project.tracks[0] ?? null

  if (mode === 'fx') {
    return (
      <div className={styles.panel}>
        <div className={styles.header}>
          <div className={styles.titleRow}>
            <SlidersHorizontal size={15} aria-hidden="true" className={styles.icon} />
            <span className={styles.title}>FX・AutoPitch（音程補正）</span>
          </div>
          <span className={styles.milestoneNote}>詳細 DSP パラメータは M2 で接続予定</span>
        </div>

        {!selectedTrack ? (
          <p className={styles.emptyText}>対象トラックを選択してください。</p>
        ) : (
          <div className={styles.fxBody}>
            <div className={styles.trackSummary}>
              <span
                className={styles.trackDot}
                style={{ backgroundColor: selectedTrack.color }}
                aria-hidden="true"
              />
              <span className={styles.trackName}>{selectedTrack.name}</span>
              <span className={styles.trackKind}>{selectedTrack.kind}</span>
            </div>

            <div className={styles.toggleCards}>
              <div className={styles.toggleCard}>
                <div className={styles.toggleMeta}>
                  <span className={styles.toggleName}>トラック FX チェーン</span>
                  <span className={styles.toggleDesc}>EQ / コンプレッサー / リバーブ枠（M2 DSP 接続予定）</span>
                </div>
                <button
                  type="button"
                  className={`${styles.switchBtn} ${
                    selectedTrack.fx.fxEnabled ? styles.switchOn : ''
                  }`}
                  aria-pressed={selectedTrack.fx.fxEnabled}
                  aria-label={`${selectedTrack.name} の FX を切替`}
                  onClick={() => toggleTrackFx(project.id, selectedTrack.id, 'fxEnabled')}
                >
                  {selectedTrack.fx.fxEnabled ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className={styles.toggleCard}>
                <div className={styles.toggleMeta}>
                  <span className={styles.toggleName}>AutoPitch（音程補正）</span>
                  <span className={styles.toggleDesc}>リアルタイムピッチ補正枠（M2 DSP 接続予定）</span>
                </div>
                <button
                  type="button"
                  className={`${styles.switchBtn} ${
                    selectedTrack.fx.autoPitchEnabled ? styles.switchOn : ''
                  }`}
                  aria-pressed={selectedTrack.fx.autoPitchEnabled}
                  aria-label={`${selectedTrack.name} の AutoPitch を切替`}
                  onClick={() => toggleTrackFx(project.id, selectedTrack.id, 'autoPitchEnabled')}
                >
                  {selectedTrack.fx.autoPitchEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  const handlePreviewAi = () => {
    if (aiTool === 'songstarter') {
      setAiFeedback(
        `Songstarter（${genre} / ${mood} / ${project.bpm} BPM）: M4 で推論連携予定のため、M0 ではプレビューのみ表示しています。`,
      )
      return
    }
    if (aiTool === 'splitter') {
      setAiFeedback(
        `Splitter（${stemTarget}）: M4 で推論連携予定のため、M0 ではステム分離を実行しません。`,
      )
      return
    }
    setAiFeedback(
      `Mastering（${masterTarget}）: M4 で推論連携予定のため、M0 では音圧調整を実行しません。`,
    )
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <Sparkles size={15} aria-hidden="true" className={styles.icon} />
          <span className={styles.title}>AI Tools</span>
        </div>
        <span className={styles.milestoneNote}>M4 で推論連携予定（プレビュー UI）</span>
      </div>

      <div className={styles.aiLayout}>
        <div className={styles.aiSegment} role="tablist" aria-label="AI ツール選択">
          {(['songstarter', 'splitter', 'mastering'] as const).map((tool) => (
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
                setAiFeedback(null)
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
          className={styles.aiFormRow}
        >
          {aiTool === 'songstarter' && (
            <>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>ジャンル</span>
                <select
                  className={styles.select}
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                >
                  <option value="Lo-Fi Hip Hop">Lo-Fi Hip Hop</option>
                  <option value="City Pop">City Pop</option>
                  <option value="House">House</option>
                  <option value="Synthwave">Synthwave</option>
                </select>
              </label>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>ムード</span>
                <select
                  className={styles.select}
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                >
                  <option value="Chill">Chill</option>
                  <option value="Energetic">Energetic</option>
                  <option value="Nocturnal">Nocturnal</option>
                  <option value="Bright">Bright</option>
                </select>
              </label>
            </>
          )}

          {aiTool === 'splitter' && (
            <label className={styles.field}>
              <span className={styles.fieldLabel}>分離モード</span>
              <select
                className={styles.select}
                value={stemTarget}
                onChange={(e) => setStemTarget(e.target.value)}
              >
                <option value="4 Stems (Vocal / Drum / Bass / Other)">
                  4 Stems (Vocal / Drum / Bass / Other)
                </option>
                <option value="2 Stems (Vocal / Instrumental)">
                  2 Stems (Vocal / Instrumental)
                </option>
              </select>
            </label>
          )}

          {aiTool === 'mastering' && (
            <label className={styles.field}>
              <span className={styles.fieldLabel}>ターゲット音圧</span>
              <select
                className={styles.select}
                value={masterTarget}
                onChange={(e) => setMasterTarget(e.target.value)}
              >
                <option value="Streaming (-14 LUFS)">Streaming (-14 LUFS)</option>
                <option value="Club (-9 LUFS)">Club (-9 LUFS)</option>
                <option value="Warm Tape (-12 LUFS)">Warm Tape (-12 LUFS)</option>
              </select>
            </label>
          )}

          <button type="button" className={styles.runBtn} onClick={handlePreviewAi}>
            <Wand2 size={14} aria-hidden="true" />
            <span>プレビュー確認</span>
          </button>
        </div>

        {aiFeedback && (
          <p className={styles.feedbackBox} role="status" aria-live="polite">
            {aiFeedback}
          </p>
        )}
      </div>
    </div>
  )
}
