import { GitFork, Sliders, Sparkles, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { NewTrackModal } from '../components/modals/NewTrackModal.tsx'
import { getEffectiveClipDurationTicks } from '../domain/timebase.ts'
import { useProjects } from '../state/projectsContext.ts'
import type { Project, TrackKind } from '../types/studio.ts'
import styles from './HomePage.module.css'

const MAX_PREVIEW_TRACKS = 4

function TrackPreviewBars({ project }: { readonly project: Project }) {
  const maxClipEndTick = project.tracks.reduce(
    (projectMax, track) =>
      track.clips.reduce(
        (trackMax, clip) =>
          Math.max(trackMax, clip.startTick + getEffectiveClipDurationTicks(clip, project.bpm)),
        projectMax,
      ),
    0,
  )
  const totalTicks = Math.max(project.loop.endTick, maxClipEndTick, 1)
  const visibleTracks = project.tracks.slice(0, MAX_PREVIEW_TRACKS)
  const overflowCount = Math.max(0, project.tracks.length - MAX_PREVIEW_TRACKS)

  return (
    <ul className={styles.trackPreview} aria-label={`${project.title} のトラック構成`}>
      {visibleTracks.map((track) => (
        <li key={track.id} className={styles.previewLane}>
          <span
            className={styles.previewAccent}
            style={{ backgroundColor: track.color }}
            aria-hidden="true"
          />
          <span className={styles.previewName}>{track.name}</span>
          <span className={styles.previewTimeline} aria-hidden="true">
            {track.clips.map((clip) => {
              const leftPct = Math.min(96, (clip.startTick / totalTicks) * 100)
              const clipDuration = getEffectiveClipDurationTicks(clip, project.bpm)
              const widthPct = Math.min(
                100 - leftPct,
                Math.max(4, (clipDuration / totalTicks) * 100),
              )
              return (
                <span
                  key={clip.id}
                  className={styles.previewClipBlock}
                  style={{
                    left: `${leftPct}%`,
                    width: `${widthPct}%`,
                    ['--clip-color' as string]: track.color,
                  }}
                  title={clip.name}
                />
              )
            })}
          </span>
          <span className={`${styles.previewClips} tabular-nums`}>
            {track.clips.length} クリップ
          </span>
        </li>
      ))}
      {overflowCount > 0 && (
        <li className={`${styles.previewOverflow} tabular-nums`}>
          +{overflowCount} トラック
        </li>
      )}
    </ul>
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
      <div className={styles.header}>
        <div className={styles.headerCopy}>
          <h1 className={styles.heading}>デモ楽曲を Fork して制作を始める</h1>
          <p className={styles.subtitle}>
            気になる構成をそのまま複製して Studio で編集できます。すべての変更はこのブラウザへローカル保存されます。
          </p>
        </div>

        <div className={styles.silentNotice} role="status">
          <Volume2 size={15} aria-hidden="true" className={styles.silentIcon} />
          <span>Web Audio 実音対応（ローカル保存）</span>
        </div>
      </div>

      <section className={styles.feedSection} aria-label="初期デモ楽曲一覧">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionHeadingGroup}>
            <h2 className={styles.sectionTitle}>スターターデモ</h2>
            <p className={styles.sectionNote}>
              Fork すると元デモを残したまま自分用に複製されます。
            </p>
          </div>
          <span className={`${styles.sectionCount} tabular-nums`}>
            {demos.length} プロジェクト
          </span>
        </div>

        {isReadOnly && (
          <p className={styles.readOnlyNotice} role="status">
            読み取り専用モードのため、複製（Fork）・新規作成・初期デモ復元は無効になっています。
          </p>
        )}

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
                    {demo.bpm} BPM · {demo.tracks.length} トラック · 実音再生
                  </p>
                </div>

                <TrackPreviewBars project={demo} />

                <div className={styles.cardActions}>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={() => handleForkDemo(demo.id)}
                    disabled={isReadOnly}
                    aria-label={`${demo.title} を複製して編集（Fork）`}
                  >
                    <GitFork size={15} aria-hidden="true" />
                    <span>複製して編集（Fork）</span>
                  </button>
                  <Link
                    to={`/studio/${demo.id}`}
                    className={styles.secondaryLink}
                    aria-label={`${demo.title} の原本を開く`}
                  >
                    <Sliders size={15} aria-hidden="true" />
                    <span>原本を開く</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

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
          disabled={isReadOnly}
        >
          <Sparkles size={15} aria-hidden="true" />
          <span>AI Songstarter を開く</span>
        </button>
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
