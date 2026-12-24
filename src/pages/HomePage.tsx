import { Cloud, CloudOff, GitFork, HardDrive, Headphones, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { SongstarterResult } from '../cloud/cloudClient.ts'
import { NewTrackModal } from '../components/modals/NewTrackModal.tsx'
import { createProjectFromBlueprint } from '../domain/aiSongstarter.ts'
import { getEffectiveClipDurationTicks } from '../domain/timebase.ts'
import { useAuthSync, type SyncStatus } from '../state/authSyncContext.ts'
import { useProjects } from '../state/projectsContext.ts'
import type { Project, TrackKind } from '../types/studio.ts'
import styles from './HomePage.module.css'

const MAX_PREVIEW_TRACKS = 4

function formatSyncBadgeLabel(isLoggedIn: boolean, syncStatus: SyncStatus): string {
  if (!isLoggedIn) {
    return 'ローカル保存 · ログインでクラウド同期可'
  }
  switch (syncStatus) {
    case 'syncing':
      return 'クラウド自動同期 ON（同期中…）'
    case 'offline':
      return 'クラウド自動同期 ON（オフライン待機）'
    case 'error':
      return 'クラウド自動同期 ON（同期エラー）'
    default:
      return 'クラウド自動同期 ON'
  }
}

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
    createProjectFromSongstarter,
    resetSeedDemos,
  } = useProjects()
  const { user, syncStatus } = useAuthSync()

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

  const handleSongstarterFromHome = (result: SongstarterResult) => {
    const created = createProjectFromSongstarter(
      createProjectFromBlueprint(result.blueprint, Date.now()),
    )
    navigate(`/studio/${created.id}`)
  }

  const isLoggedIn = Boolean(user)
  const syncBadgeLabel = formatSyncBadgeLabel(isLoggedIn, syncStatus)
  const isSyncDegraded = isLoggedIn && (syncStatus === 'offline' || syncStatus === 'error')

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerCopy}>
          <h1 className={styles.heading}>デモ楽曲を Fork して制作を始める</h1>
          <p className={styles.subtitle}>
            {isLoggedIn
              ? '気になるデモを自分用に複製（Fork）して制作を始められます。作成・編集したプロジェクトはクラウドへ自動同期されます。'
              : '気になるデモを自分用に複製（Fork）して制作を始められます。変更はこのブラウザへローカル保存され、ログインするとクラウド同期できます。'}
          </p>
        </div>

        <div
          className={`${styles.syncNotice} ${
            isLoggedIn
              ? isSyncDegraded
                ? styles.syncNoticeWarn
                : styles.syncNoticeCloud
              : styles.syncNoticeLocal
          }`}
          role="status"
          data-testid="home-sync-status"
        >
          {isLoggedIn ? (
            isSyncDegraded ? (
              <CloudOff size={15} aria-hidden="true" className={styles.syncIcon} />
            ) : (
              <Cloud size={15} aria-hidden="true" className={styles.syncIcon} />
            )
          ) : (
            <HardDrive size={15} aria-hidden="true" className={styles.syncIcon} />
          )}
          <span>{syncBadgeLabel}</span>
        </div>
      </div>

      <section className={styles.feedSection} aria-label="初期デモ楽曲一覧">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionHeadingGroup}>
            <h2 className={styles.sectionTitle}>スターターデモ</h2>
            <p className={styles.sectionNote}>
              用途に合わせて「複製して制作（Fork）」と「そのまま試聴・確認」を使い分けられます。
            </p>
          </div>
          <span className={`${styles.sectionCount} tabular-nums`}>
            {demos.length} プロジェクト
          </span>
        </div>

        <div className={styles.actionGuide} aria-label="操作ガイド">
          <div className={styles.guideItem}>
            <span className={`${styles.guideBadge} ${styles.guideBadgeFork}`}>
              <GitFork size={13} aria-hidden="true" />
              <span>自分用に複製して制作（Fork）</span>
            </span>
            <p className={styles.guideDesc}>
              元デモを残したまま自分専用のコピーを作成して編集・保存（ログイン時はクラウド同期対象）
            </p>
          </div>
          <div className={styles.guideItem}>
            <span className={`${styles.guideBadge} ${styles.guideBadgePreview}`}>
              <Headphones size={13} aria-hidden="true" />
              <span>デモをそのまま試聴・確認</span>
            </span>
            <p className={styles.guideDesc}>
              コピーを増やさず元デモを開いて音を聴いたり中身を確認（編集しても「初期デモを復元」でいつでも戻せる）
            </p>
          </div>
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
                    {demo.bpm} BPM · {demo.tracks.length} トラック · Web Audio 実音再生
                  </p>
                </div>

                <TrackPreviewBars project={demo} />

                <div className={styles.cardActions}>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={() => handleForkDemo(demo.id)}
                    disabled={isReadOnly}
                    title="元デモを残したまま自分専用のコピーを作成して編集・保存します"
                    aria-label={`${demo.title} を複製して制作（Fork）`}
                  >
                    <GitFork size={15} aria-hidden="true" />
                    <span>複製して制作（Fork）</span>
                  </button>
                  <Link
                    to={`/studio/${demo.id}`}
                    className={styles.secondaryLink}
                    title="コピーを増やさず元デモを開いて音を聴いたり構成を確認します"
                    aria-label={`${demo.title} をそのまま試聴・確認`}
                  >
                    <Headphones size={15} aria-hidden="true" />
                    <span>そのまま試聴・確認</span>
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
            ジャンル・ムード・テンポの条件設定や、指定トラック構成からの新規プロジェクト作成をすぐ開始できます。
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
        allowAddTracks={false}
        onClose={() => setAiModalOpen(false)}
        onCreateTrack={handleCreateFromModal}
        onSongstarterResult={handleSongstarterFromHome}
      />
    </main>
  )
}
