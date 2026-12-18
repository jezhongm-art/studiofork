import { GitFork, Sliders, Sparkles, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { NewTrackModal } from '../components/modals/NewTrackModal.tsx'
import { useProjects } from '../state/projectsContext.ts'
import type { Project, TrackKind } from '../types/studio.ts'
import styles from './HomePage.module.css'

function TrackPreviewBars({ project }: { readonly project: Project }) {
  return (
    <div className={styles.trackPreview} aria-hidden="true">
      {project.tracks.slice(0, 4).map((track) => (
        <div key={track.id} className={styles.previewLane}>
          <span
            className={styles.previewAccent}
            style={{ backgroundColor: track.color }}
          />
          <span className={styles.previewName}>{track.name}</span>
          <span className={`${styles.previewClips} tabular-nums`}>
            {track.clips.length} clips
          </span>
        </div>
      ))}
    </div>
  )
}

export function HomePage() {
  const navigate = useNavigate()
  const {
    projects,
    hydrated,
    isReadOnly,
    forkExistingProject,
    createProject,
    resetSeedDemos,
  } = useProjects()

  const [aiModalOpen, setAiModalOpen] = useState(false)
  const autoReseededRef = useRef(false)

  const demos = Object.values(projects)
    .filter((project) => project.isSeedDemo)
    .sort((a, b) => a.id.localeCompare(b.id))

  // Regenerate initial seed demos if none exist and storage is writable
  useEffect(() => {
    if (hydrated && !isReadOnly && demos.length === 0 && !autoReseededRef.current) {
      autoReseededRef.current = true
      resetSeedDemos()
    }
  }, [hydrated, isReadOnly, demos.length, resetSeedDemos])

  const handleForkDemo = (demoId: string) => {
    const forked = forkExistingProject(demoId)
    if (forked) {
      navigate(`/studio/${forked.id}`)
    }
  }

  const handleCreateFromModal = (kind: TrackKind, name: string) => {
    const created = createProject(kind, name || undefined)
    navigate(`/studio/${created.id}`)
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerCopy}>
          <h1 className={styles.heading}>デモ楽曲を Fork して制作を始める</h1>
          <p className={styles.subtitle}>
            気になる構成をそのまま複製して Studio で編集できます。すべての変更はこのブラウザへローカル保存されます。
          </p>
        </div>

        <div className={styles.silentNotice} role="status">
          <VolumeX size={15} aria-hidden="true" className={styles.silentIcon} />
          <span>無音プレビュー（M0 / 音声エンジン未接続）</span>
        </div>
      </header>

      <section className={styles.quickBar} aria-label="AI Songstarter クイック起動">
        <div className={styles.quickCopy}>
          <h2 className={styles.quickTitle}>AI Songstarter から下書きを始める</h2>
          <p className={styles.quickDesc}>
            ジャンル・ムード・テンポの条件設定プレビュー、または指定トラックからの新規プロジェクト作成を開きます。
          </p>
        </div>
        <button
          type="button"
          className={styles.quickBtn}
          onClick={() => setAiModalOpen(true)}
        >
          <Sparkles size={15} aria-hidden="true" />
          <span>AI Songstarter を開く</span>
        </button>
      </section>

      <section className={styles.feedSection} aria-label="初期デモ楽曲一覧">
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>スターターデモ</h2>
          <span className={`${styles.sectionCount} tabular-nums`}>
            {demos.length} プロジェクト
          </span>
        </div>

        {!hydrated ? (
          <p className={styles.loadingText}>デモプロジェクトを読み込んでいます...</p>
        ) : demos.length === 0 ? (
          <div className={styles.emptyState}>
            <p className={styles.emptyText}>表示できる初期デモがありません。</p>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={resetSeedDemos}
              disabled={isReadOnly}
            >
              初期デモを復元
            </button>
          </div>
        ) : (
          <div className={styles.cardGrid}>
            {demos.map((demo) => (
              <article key={demo.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <h3 className={styles.cardTitle}>{demo.title}</h3>
                  <p className={`${styles.cardMeta} tabular-nums`}>
                    {demo.bpm} BPM · {demo.tracks.length} トラック · 無音プレビュー
                  </p>
                </div>

                <TrackPreviewBars project={demo} />

                <div className={styles.cardActions}>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={() => handleForkDemo(demo.id)}
                    disabled={isReadOnly}
                  >
                    <GitFork size={15} aria-hidden="true" />
                    <span>Fork して編集</span>
                  </button>
                  <Link
                    to={`/studio/${demo.id}`}
                    className={styles.secondaryLink}
                  >
                    <Sliders size={15} aria-hidden="true" />
                    <span>そのまま開く</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <NewTrackModal
        open={aiModalOpen}
        initialTab="ai"
        onClose={() => setAiModalOpen(false)}
        onCreateTrack={handleCreateFromModal}
      />
    </main>
  )
}
