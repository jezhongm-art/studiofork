import {
  Plus,
  Cloud,
  CloudOff,
  GitFork,
  Globe,
  HardDrive,
  Headphones,
  Heart,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  cloudForkPublicProject,
  fetchPublicFeed,
  fetchPublicProject,
  togglePublicProjectLike,
  type SongstarterResult,
} from '../cloud/cloudClient.ts'
import { NewTrackModal } from '../components/modals/NewTrackModal.tsx'
import { createProjectFromBlueprint } from '../domain/aiSongstarter.ts'
import type { PublicFeedItem, PublicFeedTrackSummary } from '../domain/collab.ts'
import { getEffectiveClipDurationTicks } from '../domain/timebase.ts'
import { useAuthSync, type SyncStatus } from '../state/authSyncContext.ts'
import { useProjects } from '../state/projectsContext.ts'
import { sanitizeProject } from '../storage/projectStore.ts'
import type { Project, TrackKind } from '../types/studio.ts'
import styles from './HomePage.module.css'

const MAX_PREVIEW_TRACKS = 4

function formatSyncBadgeLabel(isLoggedIn: boolean, syncStatus: SyncStatus): string {
  if (!isLoggedIn) {
    return 'このブラウザに保存 · ログインでクラウド同期'
  }
  switch (syncStatus) {
    case 'syncing':
      return 'クラウドに自動保存（同期中…）'
    case 'offline':
      return 'クラウドに自動保存（オフライン待機）'
    case 'error':
      return 'クラウドに自動保存（同期エラー）'
    default:
      return 'クラウドに自動保存'
  }
}

function DemoCover({ id }: { readonly id: string }) {
  return (
    <svg className={styles.cover} viewBox="0 0 400 120" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {id === 'demo-analog-horizon' ? (
        <>
          <rect width="400" height="120" fill="#ed995e" />
          <circle cx="270" cy="76" r="66" fill="#ffe4a3" />
          <path fill="#da6543" d="M0 32L50 48 72 41 196 79 290 63 400 86V120H0Z" />
          <path fill="#8f3940" d="M0 80L105 58 202 90 400 40V120H0Z" />
          <path fill="#362334" d="M0 68L135 90 192 95 333 65 400 70V120H0Z" />
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d={`M0 ${96+i*4} Q160 ${83+i*4} 400 ${117+i*2}`} stroke="#ffb172" fill="none" />
          ))}
        </>
      ) : id === 'demo-midnight-groove' ? (
        <>
          <rect width="400" height="120" fill="#0b373d" />
          {Array.from({ length: 30 }, (_, i) => (
            <path key={i} d={`M-10 ${32+i*3} C95 ${-60+i*3} 128 ${160-i*3} 220 ${54+i*2} S349 ${-4+i*4} 415 ${48+i*3}`}
              fill="none" stroke={i % 5 === 0 ? '#bbfee2' : '#38ceba'} strokeWidth="1.3" />
          ))}
          <circle cx="276" cy="50" r="36" fill="#071f29" />
          {Array.from({ length: 8 }, (_, i) => (
            <circle key={i} cx="276" cy="50" r={9+i*3.2} fill="none" stroke="#328881" />
          ))}
          <circle cx="276" cy="50" r="8" fill="#bcffde" />
        </>
      ) : (
        <>
          <rect width="400" height="120" fill="#879eed" />
          <circle cx="144" cy="56" r="40" fill="#ffc1af" />
          <path fill="#4354a2" d="M0 32H28V70H50V44H82V78H182V59H224V80H246V34H286V69H342V40H400V120H0Z" />
          <path fill="#18264c" d="M0 66H60V76H121V101H167V91H236V78H281V27H313V58H355V21H372V77H400V120H0Z" />
          {Array.from({ length: 6 }, (_, i) => (
            <path key={i} d={`M286 ${38+i*8}h21 M12 ${73+i*8}h40 M321 ${68+i*8}h24`} stroke="#ffc2a6" strokeWidth="3" strokeDasharray="4 5" />
          ))}
          <path d="M0 4Q172 111 400 12M0 10Q172 117 400 18M72 0V120M53 19H91" fill="none" stroke="#152340" strokeWidth="2" />
        </>
      )}
    </svg>
  )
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

function FeedTrackPreviewBars({
  title,
  tracks,
  trackCount,
  totalTicks,
}: {
  readonly title: string
  readonly tracks: readonly PublicFeedTrackSummary[]
  readonly trackCount: number
  readonly totalTicks: number
}) {
  const safeTotal = Math.max(totalTicks, 1)
  const overflowCount = Math.max(0, trackCount - tracks.length)

  return (
    <ul className={styles.trackPreview} aria-label={`${title} のトラック構成`}>
      {tracks.map((track) => (
        <li key={track.id} className={styles.previewLane}>
          <span
            className={styles.previewAccent}
            style={{ backgroundColor: track.color }}
            aria-hidden="true"
          />
          <span className={styles.previewName}>{track.name}</span>
          <span className={styles.previewTimeline} aria-hidden="true">
            {track.clips.map((clip) => {
              const leftPct = Math.min(96, (clip.startTick / safeTotal) * 100)
              const widthPct = Math.min(
                100 - leftPct,
                Math.max(4, (clip.durationTicks / safeTotal) * 100),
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
            {track.clipCount} クリップ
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
    forkProjectObject,
    mergeCloudProjects,
    createProject,
    createProjectFromSongstarter,
    resetSeedDemos,
  } = useProjects()
  const { user, syncStatus, openAuthModal, syncNow } = useAuthSync()

  const [createTab, setCreateTab] = useState<'track' | 'ai' | null>(null)
  const [feedItems, setFeedItems] = useState<readonly PublicFeedItem[]>([])
  const [feedLoading, setFeedLoading] = useState(true)
  const [feedError, setFeedError] = useState<string | null>(null)
  const [forkingFeedId, setForkingFeedId] = useState<string | null>(null)
  const [likingFeedId, setLikingFeedId] = useState<string | null>(null)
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

  const loadPublicFeed = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setFeedLoading(false)
      setFeedError('オフラインのためコミュニティ公開フィードを取得できません。オンライン復帰後に再読み込みしてください。')
      return
    }
    setFeedLoading(true)
    setFeedError(null)
    try {
      const items = await fetchPublicFeed()
      setFeedItems(items)
    } catch {
      setFeedError('コミュニティ公開フィードを取得できませんでした。')
    } finally {
      setFeedLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPublicFeed()
    }, 0)
    return () => {
      window.clearTimeout(timer)
    }
  }, [loadPublicFeed, user?.id])

  const handleForkDemo = (demoId: string) => {
    const forked = forkExistingProject(demoId)
    if (forked) {
      navigate(`/studio/${forked.id}`)
    }
  }

  const handleToggleFeedLike = async (item: PublicFeedItem) => {
    if (!user) {
      openAuthModal()
      return
    }
    if (likingFeedId) return
    setLikingFeedId(item.id)
    try {
      const res = await togglePublicProjectLike(item.id)
      setFeedItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id
            ? { ...entry, likeCount: res.likeCount, likedByMe: res.likedByMe }
            : entry,
        ),
      )
    } catch {
      setFeedError('いいねの更新に失敗しました。')
    } finally {
      setLikingFeedId(null)
    }
  }

  const handleForkFeedItem = async (item: PublicFeedItem) => {
    if (!item.allowFork || isReadOnly || forkingFeedId) return
    setForkingFeedId(item.id)
    setFeedError(null)
    try {
      if (user) {
        const res = await cloudForkPublicProject(item.id)
        const sanitized = sanitizeProject(res.project)
        if (sanitized) {
          mergeCloudProjects({
            ...projects,
            [res.id]: { ...sanitized, id: res.id },
          })
        }
        await syncNow()
        navigate(`/studio/${res.id}`)
      } else {
        const record = await fetchPublicProject(item.id)
        const sanitized = record ? sanitizeProject(record.payload) : null
        if (!sanitized) {
          setFeedError('公開プロジェクトの読み込みに失敗しました。')
          return
        }
        const forked = forkProjectObject({ ...sanitized, id: item.id })
        navigate(`/studio/${forked.id}`)
      }
    } catch (error) {
      setFeedError(error instanceof Error ? error.message : 'Fork に失敗しました。')
    } finally {
      setForkingFeedId(null)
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
          <h1 className={styles.heading}>制作を始める</h1>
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
        <div className={styles.startActions}>
          <button type="button" className={styles.quickBtn} onClick={() => setCreateTab('ai')} disabled={isReadOnly}>
            <Sparkles size={17} aria-hidden="true" />
            AI Songstarter
          </button>
          <button type="button" className={styles.primaryBtn} onClick={() => setCreateTab('track')} disabled={isReadOnly}>
            <Plus size={18} aria-hidden="true" />
            新規作成
          </button>
        </div>
      </div>

      <section className={styles.feedSection} aria-label="初期デモ楽曲一覧">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionHeadingGroup}>
            <h2 className={styles.sectionTitle}>デモから始める</h2>
            <p className={styles.sectionNote}>「複製して編集」で元のデモを残したまま曲を作れます。</p>
          </div>
          <span className={styles.sectionCount}>{demos.length} 曲</span>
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
                <DemoCover id={demo.id} />
                <div className={styles.cardTop}>
                  <h3 className={styles.cardTitle}>{demo.title}</h3>
                  <p className={`${styles.cardMeta} tabular-nums`}>
                    {demo.bpm} BPM · {demo.tracks.length} トラック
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
                    <span>複製して編集</span>
                  </button>
                  <Link
                    to={`/studio/${demo.id}`}
                    className={styles.secondaryLink}
                    title="コピーを増やさず元デモを開いて音を聴いたり構成を確認します"
                    aria-label={`${demo.title} をそのまま試聴・確認`}
                  >
                    <Headphones size={15} aria-hidden="true" />
                    <span>試聴する</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className={styles.feedSection} aria-label="コミュニティ公開フィード">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionHeadingGroup}>
            <div className={styles.sectionTitleRow}>
              <Globe size={17} aria-hidden="true" className={styles.feedIcon} />
              <h2 className={styles.sectionTitle}>コミュニティ公開フィード</h2>
            </div>
            <p className={styles.sectionNote}>
              気になる曲を聴いて、いいねや Fork で参加しましょう。
            </p>
          </div>
          <button
            type="button"
            className={styles.refreshBtn}
            onClick={() => void loadPublicFeed()}
            disabled={feedLoading}
            aria-label="公開フィードを再読み込み"
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>更新</span>
          </button>
        </div>

        {feedError && (
          <p className={styles.feedNotice} role="status">
            {feedError}
          </p>
        )}

        {feedLoading ? (
          <p className={styles.loadingText}>コミュニティ公開フィードを読み込んでいます...</p>
        ) : feedItems.length === 0 ? (
          <div className={styles.emptyState}>
            <p className={styles.emptyText}>
              まだ公開されているプロジェクトはありません。スタジオの「書き出し・共有」から自分の楽曲を公開するとここに表示されます。
            </p>
          </div>
        ) : (
          <div className={styles.cardGrid}>
            {feedItems.map((item) => (
              <article key={item.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <div className={styles.cardTitleRow}>
                    <h3 className={styles.cardTitle}>{item.title}</h3>
                    <span className={styles.authorTag}>@{item.ownerUsername}</span>
                  </div>
                  <p className={`${styles.cardMeta} tabular-nums`}>
                    {item.bpm} BPM · {item.trackCount} トラック
                  </p>
                </div>

                <FeedTrackPreviewBars
                  title={item.title}
                  tracks={item.tracks}
                  trackCount={item.trackCount}
                  totalTicks={item.totalTicks}
                />

                <div className={styles.socialRow}>
                  <button
                    type="button"
                    className={`${styles.likeBtn} ${item.likedByMe ? styles.likeBtnActive : ''}`}
                    onClick={() => void handleToggleFeedLike(item)}
                    disabled={likingFeedId === item.id}
                    aria-pressed={item.likedByMe}
                    aria-label={`${item.title} にいいね（現在 ${item.likeCount} 件）`}
                  >
                    <Heart
                      size={14}
                      aria-hidden="true"
                      fill={item.likedByMe ? 'currentColor' : 'none'}
                    />
                    <span className="tabular-nums">{item.likeCount}</span>
                  </button>
                  <span className={`${styles.forkStat} tabular-nums`}>
                    <GitFork size={13} aria-hidden="true" />
                    <span>{item.forkCount} Fork</span>
                  </span>
                </div>

                <div className={styles.cardActions}>
                  {item.allowFork ? (
                    <button
                      type="button"
                      className={styles.primaryBtn}
                      onClick={() => void handleForkFeedItem(item)}
                      disabled={isReadOnly || forkingFeedId === item.id}
                      aria-label={`${item.title} を複製して制作（Fork）`}
                    >
                      <GitFork size={15} aria-hidden="true" />
                      <span>
                        {forkingFeedId === item.id ? '複製中…' : '複製して編集'}
                      </span>
                    </button>
                  ) : (
                    <span className={styles.forkDisabledNote}>Fork 不可</span>
                  )}
                  <Link
                    to={`/studio/${item.id}`}
                    className={styles.secondaryLink}
                    aria-label={`${item.title} を試聴・確認`}
                  >
                    <Headphones size={15} aria-hidden="true" />
                    <span>試聴する</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <NewTrackModal
        open={createTab !== null}
        initialTab={createTab ?? 'ai'}
        allowAddTracks={false}
        onClose={() => setCreateTab(null)}
        onCreateTrack={handleCreateFromModal}
        onSongstarterResult={handleSongstarterFromHome}
      />
    </main>
  )
}
