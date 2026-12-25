import {
  Cloud,
  CloudOff,
  ExternalLink,
  Folder,
  FolderPlus,
  GitFork,
  Globe,
  HardDrive,
  Heart,
  Loader2,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  preloadPreviewEngine,
  useHomePreviewPlayer,
  type PreviewSeekTarget,
} from '../audio/useHomePreviewPlayer.ts'
import {
  cloudForkPublicProject,
  fetchPublicFeed,
  fetchPublicProject,
  togglePublicProjectLike,
  type SongstarterResult,
} from '../cloud/cloudClient.ts'
import { ModalFrame } from '../components/modals/ModalFrame.tsx'
import {
  NewTrackModal,
  type SongstarterApplyMode,
} from '../components/modals/NewTrackModal.tsx'
import { createProjectFromBlueprint } from '../domain/aiSongstarter.ts'
import {
  collectBandFolders,
  groupProjectsByBandFolder,
  isSeedDemoModified,
  MAX_FOLDER_NAME_LENGTH,
  sanitizeFolderName,
} from '../domain/bandFolder.ts'
import type { PublicFeedItem } from '../domain/collab.ts'
import { useAuthSync, type SyncStatus } from '../state/authSyncContext.ts'
import { useProjects } from '../state/projectsContext.ts'
import { useBandFolders } from '../state/useBandFolders.ts'
import { sanitizeProject } from '../storage/projectStore.ts'
import type { Project, TrackKind } from '../types/studio.ts'
import styles from './HomePage.module.css'

const TAB_ALL = '__all__'
const TAB_UNCATEGORIZED = '__uncategorized__'
const SEED_DEMO_COVER_IDS = new Set([
  'demo-analog-horizon',
  'demo-midnight-groove',
  'demo-sunset-loft',
])

function hashSeedKey(seed: string): number {
  let hash = 2166136261
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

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

function formatUpdatedAt(ms: number): string {
  return new Intl.DateTimeFormat('ja-JP', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms))
}

function DemoCover({ id }: { readonly id: string }) {
  return (
    <svg
      className={styles.cover}
      viewBox="0 0 400 120"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      {id === 'demo-analog-horizon' ? (
        <>
          <rect width="400" height="120" fill="#ed995e" />
          <circle cx="270" cy="76" r="66" fill="#ffe4a3" />
          <path fill="#da6543" d="M0 32L50 48 72 41 196 79 290 63 400 86V120H0Z" />
          <path fill="#8f3940" d="M0 80L105 58 202 90 400 40V120H0Z" />
          <path fill="#362334" d="M0 68L135 90 192 95 333 65 400 70V120H0Z" />
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              d={`M0 ${96 + i * 4} Q160 ${83 + i * 4} 400 ${117 + i * 2}`}
              stroke="#ffb172"
              fill="none"
            />
          ))}
        </>
      ) : id === 'demo-midnight-groove' ? (
        <>
          <rect width="400" height="120" fill="#0b373d" />
          {Array.from({ length: 30 }, (_, i) => (
            <path
              key={i}
              d={`M-10 ${32 + i * 3} C95 ${-60 + i * 3} 128 ${160 - i * 3} 220 ${54 + i * 2} S349 ${-4 + i * 4} 415 ${48 + i * 3}`}
              fill="none"
              stroke={i % 5 === 0 ? '#bbfee2' : '#38ceba'}
              strokeWidth="1.3"
            />
          ))}
          <circle cx="276" cy="50" r="36" fill="#071f29" />
          {Array.from({ length: 8 }, (_, i) => (
            <circle key={i} cx="276" cy="50" r={9 + i * 3.2} fill="none" stroke="#328881" />
          ))}
          <circle cx="276" cy="50" r="8" fill="#bcffde" />
        </>
      ) : (
        <>
          <rect width="400" height="120" fill="#879eed" />
          <circle cx="144" cy="56" r="40" fill="#ffc1af" />
          <path
            fill="#4354a2"
            d="M0 32H28V70H50V44H82V78H182V59H224V80H246V34H286V69H342V40H400V120H0Z"
          />
          <path
            fill="#18264c"
            d="M0 66H60V76H121V101H167V91H236V78H281V27H313V58H355V21H372V77H400V120H0Z"
          />
          {Array.from({ length: 6 }, (_, i) => (
            <path
              key={i}
              d={`M286 ${38 + i * 8}h21 M12 ${73 + i * 8}h40 M321 ${68 + i * 8}h24`}
              stroke="#ffc2a6"
              strokeWidth="3"
              strokeDasharray="4 5"
            />
          ))}
          <path
            d="M0 4Q172 111 400 12M0 10Q172 117 400 18M72 0V120M53 19H91"
            fill="none"
            stroke="#152340"
            strokeWidth="2"
          />
        </>
      )}
    </svg>
  )
}

function ProjectCover({
  id,
  forkedFromId,
  folderName,
}: {
  readonly id: string
  readonly forkedFromId?: string | null
  readonly folderName?: string
}) {
  const demoCoverId = SEED_DEMO_COVER_IDS.has(id)
    ? id
    : forkedFromId && SEED_DEMO_COVER_IDS.has(forkedFromId)
      ? forkedFromId
      : null

  if (demoCoverId) {
    return <DemoCover id={demoCoverId} />
  }

  const patternIndex = hashSeedKey(folderName ? `${folderName}:${id}` : id) % 6

  return (
    <svg
      className={styles.cover}
      viewBox="0 0 400 120"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      {patternIndex === 0 ? (
        <>
          <rect width="400" height="120" fill="#11181f" />
          <rect x="0" y="0" width="400" height="120" fill="#16212b" opacity="0.6" />
          <circle cx="142" cy="64" r="76" fill="#0b1015" stroke="#223240" strokeWidth="1.5" />
          {Array.from({ length: 9 }, (_, i) => (
            <circle
              key={i}
              cx="142"
              cy="64"
              r={26 + i * 5.2}
              fill="none"
              stroke={i % 3 === 0 ? '#2b444b' : '#1b2833'}
              strokeWidth="1"
            />
          ))}
          <circle cx="142" cy="64" r="22" fill="#2c8f7d" />
          <circle cx="142" cy="64" r="15" fill="#60e2c2" opacity="0.88" />
          <circle cx="142" cy="64" r="4" fill="#0e141a" />
          <path d="M238 14L224 72L196 90" fill="none" stroke="#9fb5c5" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="238" cy="14" r="6" fill="#293947" stroke="#60e2c2" strokeWidth="1.5" />
          {Array.from({ length: 14 }, (_, i) => {
            const h = 12 + ((i * 19 + 7) % 44)
            return (
              <rect
                key={i}
                x={262 + i * 9}
                y={64 - h / 2}
                width="4"
                height={h}
                rx="2"
                fill={i % 4 === 0 ? '#60e2c2' : '#2d4752'}
              />
            )
          })}
        </>
      ) : patternIndex === 1 ? (
        <>
          <rect width="400" height="120" fill="#0d161b" />
          {Array.from({ length: 9 }, (_, i) => (
            <line key={`v${i}`} x1={i * 50} y1="0" x2={i * 50} y2="120" stroke="#182931" strokeWidth="1" />
          ))}
          {Array.from({ length: 4 }, (_, i) => (
            <line key={`h${i}`} x1="0" y1={24 + i * 24} x2="400" y2={24 + i * 24} stroke="#182931" strokeWidth="1" />
          ))}
          <path
            d="M0 64 Q50 18 100 64 T200 64 T300 64 T400 64"
            fill="none"
            stroke="#246e66"
            strokeWidth="2.2"
          />
          <path
            d="M0 64 Q40 104 80 64 T160 64 T240 64 T320 64 T400 64"
            fill="none"
            stroke="#34d399"
            strokeWidth="2"
            opacity="0.72"
          />
          <path
            d="M0 62 C64 12 112 112 178 58 S290 10 400 66"
            fill="none"
            stroke="#60e2c2"
            strokeWidth="2.6"
          />
          <circle cx="178" cy="58" r="5" fill="#60e2c2" />
          <circle cx="290" cy="40" r="3.5" fill="#d1fae5" />
          <rect x="20" y="16" width="54" height="6" rx="3" fill="#1f3640" />
          <rect x="20" y="16" width="28" height="6" rx="3" fill="#60e2c2" opacity="0.75" />
        </>
      ) : patternIndex === 2 ? (
        <>
          <rect width="400" height="120" fill="#131920" />
          <circle cx="326" cy="24" r="68" fill="#1d3238" opacity="0.65" />
          <circle cx="326" cy="24" r="34" fill="#2d635d" opacity="0.35" />
          {Array.from({ length: 10 }, (_, i) => {
            const x = 22 + i * 36
            const level = 26 + ((i * 23 + 11) % 62)
            return (
              <g key={i}>
                <rect x={x} y="16" width="22" height="88" rx="4" fill="#0d1217" stroke="#222e3a" strokeWidth="1" />
                <rect x={x + 9} y="24" width="4" height="72" rx="2" fill="#1d2934" />
                <rect
                  x={x + 9}
                  y={96 - level}
                  width="4"
                  height={level}
                  rx="2"
                  fill={i === 7 ? '#f59e0b' : '#60e2c2'}
                  opacity="0.85"
                />
                <rect x={x + 4} y={90 - level} width="14" height="7" rx="2" fill="#cad8e3" />
              </g>
            )
          })}
        </>
      ) : patternIndex === 3 ? (
        <>
          <rect width="400" height="120" fill="#121820" />
          <rect x="14" y="14" width="114" height="92" rx="8" fill="#18222d" stroke="#263645" />
          <rect x="142" y="14" width="116" height="92" rx="8" fill="#162129" stroke="#263645" />
          <rect x="272" y="14" width="114" height="92" rx="8" fill="#18222d" stroke="#263645" />
          {[50, 92, 180, 222, 310, 352].map((cx, idx) => (
            <g key={cx}>
              <circle cx={cx} cy="48" r="14" fill="#0f151b" stroke="#2c4452" strokeWidth="1.5" />
              <circle
                cx={cx}
                cy="48"
                r="8"
                fill="none"
                stroke={idx % 2 === 0 ? '#60e2c2' : '#38bdf8'}
                strokeWidth="2"
                strokeDasharray="24 12"
              />
              <circle cx={cx} cy="84" r="5" fill="#0d1217" stroke="#476678" strokeWidth="1.5" />
            </g>
          ))}
          <path d="M50 84 C96 118 136 118 180 84" fill="none" stroke="#60e2c2" strokeWidth="2.2" />
          <path d="M222 84 C256 108 282 108 310 84" fill="none" stroke="#38bdf8" strokeWidth="2" opacity="0.8" />
        </>
      ) : patternIndex === 4 ? (
        <>
          <rect width="400" height="120" fill="#0a1f28" />
          <path d="M0 72 Q100 54 200 72 T400 66 V120 H0 Z" fill="#0e2c36" />
          <path d="M0 88 Q120 74 240 90 T400 84 V120 H0 Z" fill="#133d48" />
          <circle cx="288" cy="46" r="54" fill="none" stroke="#225f6d" strokeWidth="1.2" />
          <circle cx="288" cy="46" r="38" fill="none" stroke="#2e838e" strokeWidth="1.3" />
          <circle cx="288" cy="46" r="22" fill="none" stroke="#60e2c2" strokeWidth="1.6" opacity="0.8" />
          <circle cx="288" cy="46" r="6" fill="#99f6e4" />
          {Array.from({ length: 5 }, (_, i) => (
            <path
              key={i}
              d={`M20 ${26 + i * 11} H${145 - i * 16}`}
              stroke="#4fd1c5"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity={0.55 - i * 0.08}
            />
          ))}
        </>
      ) : (
        <>
          <rect width="400" height="120" fill="#19171c" />
          <path d="M0 0 H400 V58 Q280 74 170 54 T0 64 Z" fill="#2d2326" />
          <path d="M0 60 Q140 42 260 66 T400 56 V120 H0 Z" fill="#12161c" />
          <rect x="64" y="20" width="272" height="80" rx="10" fill="#161b22" stroke="#36424f" strokeWidth="1.5" />
          <rect x="116" y="34" width="168" height="44" rx="6" fill="#0d1217" stroke="#283542" />
          <circle cx="152" cy="56" r="15" fill="none" stroke="#e2a857" strokeWidth="2.2" />
          <circle cx="152" cy="56" r="6" fill="#1f2933" stroke="#f5c97b" strokeWidth="1.5" />
          <circle cx="248" cy="56" r="15" fill="none" stroke="#60e2c2" strokeWidth="2.2" />
          <circle cx="248" cy="56" r="6" fill="#1f2933" stroke="#99f6e4" strokeWidth="1.5" />
          <line x1="167" y1="56" x2="233" y2="56" stroke="#475569" strokeWidth="2" strokeDasharray="4 4" />
          <rect x="86" y="88" width="228" height="5" rx="2.5" fill="#e2a857" opacity="0.65" />
        </>
      )}
    </svg>
  )
}

function SlimSeekBar({
  cardId,
  title,
  isPlaying,
  setPlayheadRef,
  onSeek,
}: {
  readonly cardId: string
  readonly title: string
  readonly isPlaying: boolean
  readonly setPlayheadRef: (cardId: string, el: HTMLElement | null) => void
  readonly onSeek: (ratio: number) => void
}) {
  const handleSeekClick = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width <= 0) return
    const ratio = (event.clientX - rect.left) / rect.width
    onSeek(Math.min(1, Math.max(0, ratio)))
  }

  return (
    <div
      className={`${styles.seekBarHit} ${isPlaying ? styles.seekBarActive : ''}`}
      onClick={handleSeekClick}
      role="slider"
      tabIndex={0}
      aria-label={`${title} の試聴再生位置`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      title="クリックして再生位置を移動"
      data-testid={`mini-timeline-${cardId}`}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') {
          event.preventDefault()
          onSeek(0.25)
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault()
          onSeek(0)
        }
      }}
    >
      <div className={styles.seekTrack} aria-hidden="true">
        <span
          ref={(el) => setPlayheadRef(cardId, el)}
          className={styles.seekFill}
          data-testid={`mini-playhead-${cardId}`}
        />
      </div>
    </div>
  )
}

function PreviewButton({
  cardId,
  title,
  isPlaying,
  isLoading,
  loadingLabel,
  onToggle,
}: {
  readonly cardId: string
  readonly title: string
  readonly isPlaying: boolean
  readonly isLoading: boolean
  readonly loadingLabel?: string
  readonly onToggle: () => void
}) {
  const handlePreload = () => {
    void preloadPreviewEngine()
  }

  return (
    <button
      type="button"
      className={`${styles.previewBtn} ${isPlaying ? styles.previewBtnActive : ''}`}
      onClick={onToggle}
      onPointerEnter={handlePreload}
      onFocus={handlePreload}
      disabled={isLoading}
      aria-pressed={isPlaying}
      aria-label={`${title} を${isPlaying ? '停止' : '試聴'}`}
      data-testid={`preview-btn-${cardId}`}
    >
      {isLoading ? (
        <Loader2 size={15} aria-hidden="true" className={styles.spinIcon} />
      ) : isPlaying ? (
        <Square size={14} fill="currentColor" aria-hidden="true" />
      ) : (
        <Play size={15} fill="currentColor" aria-hidden="true" />
      )}
      <span>{isLoading ? (loadingLabel ?? '準備中…') : isPlaying ? '停止' : '試聴'}</span>
    </button>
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
    setProjectFolder,
    resetSeedDemos,
  } = useProjects()
  const { savedFolders, createFolder, deleteFolder } = useBandFolders()
  const { user, syncStatus, openAuthModal, syncNow } = useAuthSync()
  const preview = useHomePreviewPlayer()

  const [createTab, setCreateTab] = useState<'track' | 'ai' | null>(null)
  const [createDefaultFolder, setCreateDefaultFolder] = useState<string | undefined>(undefined)
  const [selectedFolderTab, setSelectedFolderTab] = useState<string>(TAB_ALL)
  const [bandModalOpen, setBandModalOpen] = useState(false)
  const [newBandDraft, setNewBandDraft] = useState('')
  const [newBandError, setNewBandError] = useState<string | null>(null)

  const [feedItems, setFeedItems] = useState<readonly PublicFeedItem[]>([])
  const [feedLoading, setFeedLoading] = useState(true)
  const [feedError, setFeedError] = useState<string | null>(null)
  const [forkingFeedId, setForkingFeedId] = useState<string | null>(null)
  const [likingFeedId, setLikingFeedId] = useState<string | null>(null)
  const autoReseededRef = useRef(false)

  const allProjects = useMemo(() => Object.values(projects), [projects])

  const demos = useMemo(
    () =>
      allProjects
        .filter((project) => project.isSeedDemo)
        .sort((a, b) => a.id.localeCompare(b.id)),
    [allProjects],
  )

  const modifiedDemoIds = useMemo(() => {
    const ids = new Set<string>()
    for (const project of allProjects) {
      if (project.isSeedDemo && isSeedDemoModified(project)) {
        ids.add(project.id)
      }
    }
    return ids
  }, [allProjects])

  const myProjects = useMemo(
    () =>
      allProjects.filter(
        (project) => !project.isSeedDemo || modifiedDemoIds.has(project.id),
      ),
    [allProjects, modifiedDemoIds],
  )

  const bandFolders = useMemo(
    () => collectBandFolders(allProjects, savedFolders),
    [allProjects, savedFolders],
  )

  const groupedMyProjects = useMemo(
    () => groupProjectsByBandFolder(myProjects, savedFolders),
    [myProjects, savedFolders],
  )

  const activeFolderTab =
    selectedFolderTab === TAB_ALL ||
    selectedFolderTab === TAB_UNCATEGORIZED ||
    groupedMyProjects.folders.some((group) => group.folderName === selectedFolderTab)
      ? selectedFolderTab
      : TAB_ALL

  const latestDerivedByDemoId = useMemo(() => {
    const map = new Map<string, Project>()
    const demoIds = new Set(demos.map((d) => d.id))
    for (const project of allProjects) {
      if (project.isSeedDemo || !project.forkedFromId || !demoIds.has(project.forkedFromId)) {
        continue
      }
      const prev = map.get(project.forkedFromId)
      if (!prev || project.updatedAt > prev.updatedAt) {
        map.set(project.forkedFromId, project)
      }
    }
    return map
  }, [allProjects, demos])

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
      setFeedError(
        'オフラインのためコミュニティ公開フィードを取得できません。オンライン復帰後に再読み込みしてください。',
      )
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

  // Preload preview audio engine on idle so first tap on iOS Safari stays synchronous
  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(() => {
        void preloadPreviewEngine()
      }, { timeout: 1200 })
      return () => {
        win.cancelIdleCallback?.(idleId)
      }
    }
    const timer = window.setTimeout(() => {
      void preloadPreviewEngine()
    }, 800)
    return () => {
      window.clearTimeout(timer)
    }
  }, [])

  const handleSelectFolderTab = (tab: string) => {
    preview.stopPreview()
    setSelectedFolderTab(tab)
  }

  const openCreateModal = (tab: 'track' | 'ai', explicitFolder?: string) => {
    const inferredFolder =
      explicitFolder ??
      (activeFolderTab !== TAB_ALL && activeFolderTab !== TAB_UNCATEGORIZED
        ? activeFolderTab
        : undefined)
    setCreateDefaultFolder(inferredFolder)
    setCreateTab(tab)
  }

  const handleForkProject = (projectId: string) => {
    preview.stopPreview()
    const forked = forkExistingProject(projectId)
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
    preview.stopPreview()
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
        const forked = forkProjectObject({
          ...sanitized,
          id: item.id,
          folderName: undefined,
        })
        navigate(`/studio/${forked.id}`)
      }
    } catch (error) {
      setFeedError(error instanceof Error ? error.message : 'Fork に失敗しました。')
    } finally {
      setForkingFeedId(null)
    }
  }

  const handleCreateFromModal = (kind: TrackKind, name: string, folderName?: string) => {
    preview.stopPreview()
    const created = createProject(kind, name || undefined, folderName)
    navigate(`/studio/${created.id}`)
  }

  const handleSongstarterFromHome = (
    result: SongstarterResult,
    _mode: SongstarterApplyMode,
    folderName?: string,
  ) => {
    preview.stopPreview()
    const created = createProjectFromSongstarter(
      createProjectFromBlueprint(result.blueprint, Date.now()),
      folderName,
    )
    navigate(`/studio/${created.id}`)
  }

  const handleCreateBandSubmit = (event: FormEvent) => {
    event.preventDefault()
    const clean = sanitizeFolderName(newBandDraft)
    if (!clean) {
      setNewBandError('バンド名を入力してください（1〜40文字）。')
      return
    }
    createFolder(clean)
    setSelectedFolderTab(clean)
    setNewBandDraft('')
    setNewBandError(null)
    setBandModalOpen(false)
  }

  const handleDeleteEmptyFolder = (folderName: string) => {
    deleteFolder(folderName)
    if (selectedFolderTab === folderName) {
      setSelectedFolderTab(TAB_ALL)
    }
  }

  const renderMyProjectCard = (project: Project) => {
    const cardId = `my:${project.id}`
    const isPlaying = preview.activeId === cardId
    const isLoading = preview.loadingId === cardId
    const target: PreviewSeekTarget = { kind: 'local', project }

    return (
      <article
        key={project.id}
        className={`${styles.card} ${isPlaying ? styles.cardPlaying : ''}`}
        data-testid={`my-project-card-${project.id}`}
      >
        <div className={styles.coverWrap}>
          <ProjectCover
            id={project.id}
            forkedFromId={project.forkedFromId}
            folderName={project.folderName}
          />
          <SlimSeekBar
            cardId={cardId}
            title={project.title}
            isPlaying={isPlaying}
            setPlayheadRef={preview.setPlayheadRef}
            onSeek={(ratio) => preview.seekPreview(cardId, ratio, target)}
          />
        </div>

        <div className={styles.cardTop}>
          <div className={styles.cardTitleRow}>
            <h3 className={styles.cardTitle}>{project.title}</h3>
            {project.isSeedDemo ? (
              <span className={styles.editedBadge}>原本を編集済</span>
            ) : project.forkedFromTitle ? (
              <span className={styles.forkBadge} title={`Fork 元: ${project.forkedFromTitle}`}>
                <GitFork size={11} aria-hidden="true" />
                <span>Fork</span>
              </span>
            ) : null}
          </div>
          <p className={`${styles.cardMeta} tabular-nums`}>
            {project.bpm} BPM · {project.timeSignature.numerator}/
            {project.timeSignature.denominator} · {project.tracks.length} トラック · 更新{' '}
            {formatUpdatedAt(project.updatedAt)}
          </p>
        </div>

        <div className={styles.folderAssignRow}>
          <Folder size={13} aria-hidden="true" className={styles.folderAssignIcon} />
          <label className={styles.folderAssignLabel}>
            <span className={styles.srOnly}>{project.title} の所属バンドフォルダ</span>
            <select
              className={styles.folderAssignSelect}
              value={project.folderName ?? ''}
              disabled={isReadOnly}
              onChange={(e) => setProjectFolder(project.id, e.target.value || undefined)}
              aria-label={`${project.title} の所属バンドフォルダ`}
              data-testid={`folder-select-${project.id}`}
            >
              <option value="">未分類</option>
              {bandFolders.map((folder) => (
                <option key={folder} value={folder}>
                  {folder}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className={styles.cardActions}>
          <PreviewButton
            cardId={cardId}
            title={project.title}
            isPlaying={isPlaying}
            isLoading={isLoading}
            onToggle={() => preview.toggleLocalPreview(cardId, project)}
          />

          <Link
            to={`/studio/${project.id}`}
            className={styles.secondaryLink}
            onClick={() => preview.stopPreview()}
            aria-label={`${project.title} を開いて編集`}
          >
            <Pencil size={14} aria-hidden="true" />
            <span>開いて編集</span>
          </Link>

          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => handleForkProject(project.id)}
            disabled={isReadOnly}
            title="最新の編集済み構成をそのまま丸ごと複製して Studio で開きます"
            aria-label={`${project.title} の最新状態を複製して編集`}
            data-testid={`fork-btn-${project.id}`}
          >
            <GitFork size={14} aria-hidden="true" />
            <span>複製して編集</span>
          </button>
        </div>
      </article>
    )
  }

  const isLoggedIn = Boolean(user)
  const syncBadgeLabel = formatSyncBadgeLabel(isLoggedIn, syncStatus)
  const isSyncDegraded = isLoggedIn && (syncStatus === 'offline' || syncStatus === 'error')

  const selectedBandGroup =
    activeFolderTab !== TAB_ALL && activeFolderTab !== TAB_UNCATEGORIZED
      ? groupedMyProjects.folders.find((group) => group.folderName === activeFolderTab) ?? null
      : null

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
          <button
            type="button"
            className={styles.quickBtn}
            onClick={() => openCreateModal('ai')}
            disabled={isReadOnly}
          >
            <Sparkles size={17} aria-hidden="true" />
            AI Songstarter
          </button>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => openCreateModal('track')}
            disabled={isReadOnly}
          >
            <Plus size={18} aria-hidden="true" />
            新規作成
          </button>
        </div>
      </div>

      {preview.previewError && (
        <p className={styles.feedNotice} role="status">
          {preview.previewError}
        </p>
      )}

      {isReadOnly && (
        <p className={styles.readOnlyNotice} role="status">
          読み取り専用モードのため、複製（Fork）・新規作成・フォルダ編集・初期デモ復元は無効になっています。
        </p>
      )}

      {/* Section 1: Band Folders & My Projects */}
      <section className={styles.feedSection} aria-label="バンド・マイプロジェクト">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionHeadingGroup}>
            <div className={styles.sectionTitleRow}>
              <Folder size={18} aria-hidden="true" className={styles.feedIcon} />
              <h2 className={styles.sectionTitle}>バンド・マイプロジェクト</h2>
            </div>
            <p className={styles.sectionNote}>
              バンド毎に曲を整理し、最新の編集状態をその場で試聴・そのまま複製して制作できます。
            </p>
          </div>
          <span className={`${styles.sectionCount} tabular-nums`}>{myProjects.length} 曲</span>
        </div>

        <div className={styles.bandFolderBar} role="tablist" aria-label="バンドフォルダ切替">
          <button
            type="button"
            role="tab"
            aria-selected={activeFolderTab === TAB_ALL}
            className={`${styles.folderTab} ${
              activeFolderTab === TAB_ALL ? styles.folderTabActive : ''
            }`}
            onClick={() => handleSelectFolderTab(TAB_ALL)}
            data-testid="band-tab-all"
          >
            <span>すべて</span>
            <span className={`${styles.folderCountBadge} tabular-nums`}>{myProjects.length}</span>
          </button>

          {groupedMyProjects.folders.map((group) => (
            <button
              key={group.folderName}
              type="button"
              role="tab"
              aria-selected={activeFolderTab === group.folderName}
              className={`${styles.folderTab} ${
                activeFolderTab === group.folderName ? styles.folderTabActive : ''
              }`}
              onClick={() => handleSelectFolderTab(group.folderName)}
              data-testid={`band-tab-${group.folderName}`}
            >
              <Folder size={13} aria-hidden="true" />
              <span>{group.folderName}</span>
              <span className={`${styles.folderCountBadge} tabular-nums`}>
                {group.projects.length}
              </span>
            </button>
          ))}

          <button
            type="button"
            role="tab"
            aria-selected={activeFolderTab === TAB_UNCATEGORIZED}
            className={`${styles.folderTab} ${
              activeFolderTab === TAB_UNCATEGORIZED ? styles.folderTabActive : ''
            }`}
            onClick={() => handleSelectFolderTab(TAB_UNCATEGORIZED)}
            data-testid="band-tab-uncategorized"
          >
            <span>未分類</span>
            <span className={`${styles.folderCountBadge} tabular-nums`}>
              {groupedMyProjects.uncategorized.length}
            </span>
          </button>

          <button
            type="button"
            className={styles.addBandBtn}
            onClick={() => {
              setNewBandDraft('')
              setNewBandError(null)
              setBandModalOpen(true)
            }}
            disabled={isReadOnly}
            data-testid="create-band-btn"
          >
            <FolderPlus size={14} aria-hidden="true" />
            <span>＋ バンドを作成</span>
          </button>
        </div>

        {!hydrated ? (
          <p className={styles.loadingText}>マイプロジェクトを読み込んでいます...</p>
        ) : activeFolderTab === TAB_ALL ? (
          myProjects.length === 0 && groupedMyProjects.folders.length === 0 ? (
            <div className={styles.emptyState}>
              <p className={styles.emptyText}>
                まだマイプロジェクトはありません。下のスターターデモを「複製して編集」するか、「新規作成」や「＋ バンドを作成」から制作を始めましょう。
              </p>
            </div>
          ) : groupedMyProjects.folders.length === 0 ? (
            <div className={styles.cardGrid}>
              {groupedMyProjects.uncategorized.map(renderMyProjectCard)}
            </div>
          ) : (
            <div className={styles.folderGroupList}>
              {groupedMyProjects.folders.map((group) => (
                <div key={group.folderName} className={styles.folderGroup}>
                  <div className={styles.folderGroupHeader}>
                    <div className={styles.folderGroupTitleRow}>
                      <Folder size={15} aria-hidden="true" className={styles.feedIcon} />
                      <h3 className={styles.folderGroupTitle}>{group.folderName}</h3>
                      <span className={`${styles.sectionCount} tabular-nums`}>
                        {group.projects.length} 曲
                      </span>
                    </div>
                    {group.projects.length === 0 && !isReadOnly && (
                      <div className={styles.folderGroupActions}>
                        <button
                          type="button"
                          className={styles.folderMiniBtn}
                          onClick={() => openCreateModal('track', group.folderName)}
                        >
                          <Plus size={13} aria-hidden="true" />
                          <span>このバンドで作成</span>
                        </button>
                        <button
                          type="button"
                          className={styles.folderDeleteBtn}
                          onClick={() => handleDeleteEmptyFolder(group.folderName)}
                          aria-label={`空のバンドフォルダ「${group.folderName}」を削除`}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          <span>空フォルダを削除</span>
                        </button>
                      </div>
                    )}
                  </div>
                  {group.projects.length === 0 ? (
                    <p className={styles.emptyFolderHint}>
                      まだ曲が入っていません。曲カードのフォルダ選択から割り当てるか、「このバンドで作成」で追加できます。
                    </p>
                  ) : (
                    <div className={styles.cardGrid}>
                      {group.projects.map(renderMyProjectCard)}
                    </div>
                  )}
                </div>
              ))}

              {groupedMyProjects.uncategorized.length > 0 && (
                <div className={styles.folderGroup}>
                  <div className={styles.folderGroupHeader}>
                    <div className={styles.folderGroupTitleRow}>
                      <h3 className={styles.folderGroupTitle}>未分類</h3>
                      <span className={`${styles.sectionCount} tabular-nums`}>
                        {groupedMyProjects.uncategorized.length} 曲
                      </span>
                    </div>
                  </div>
                  <div className={styles.cardGrid}>
                    {groupedMyProjects.uncategorized.map(renderMyProjectCard)}
                  </div>
                </div>
              )}
            </div>
          )
        ) : activeFolderTab === TAB_UNCATEGORIZED ? (
          groupedMyProjects.uncategorized.length === 0 ? (
            <div className={styles.emptyState}>
              <p className={styles.emptyText}>未分類のプロジェクトはありません。</p>
            </div>
          ) : (
            <div className={styles.cardGrid}>
              {groupedMyProjects.uncategorized.map(renderMyProjectCard)}
            </div>
          )
        ) : selectedBandGroup && selectedBandGroup.projects.length > 0 ? (
          <div className={styles.cardGrid}>
            {selectedBandGroup.projects.map(renderMyProjectCard)}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <p className={styles.emptyText}>
              バンド「{activeFolderTab}」にはまだ曲が入っていません。
            </p>
            <div className={styles.emptyActions}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => openCreateModal('track', activeFolderTab)}
                disabled={isReadOnly}
              >
                <Plus size={15} aria-hidden="true" />
                <span>このバンドで新規作成</span>
              </button>
              <button
                type="button"
                className={styles.folderDeleteBtn}
                onClick={() => handleDeleteEmptyFolder(activeFolderTab)}
                disabled={isReadOnly}
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>空フォルダを削除</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Starter Demos */}
      <section className={styles.feedSection} aria-label="スターターデモ楽曲一覧">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionHeadingGroup}>
            <h2 className={styles.sectionTitle}>スターターデモから始める</h2>
            <p className={styles.sectionNote}>
              デモをその場で試聴したり、「複製して編集」で最新状態のまま自分用の曲を作れます。
            </p>
          </div>
          <span className={`${styles.sectionCount} tabular-nums`}>{demos.length} 曲</span>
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
            {demos.map((demo) => {
              const cardId = `demo:${demo.id}`
              const isPlaying = preview.activeId === cardId
              const isLoading = preview.loadingId === cardId
              const modified = modifiedDemoIds.has(demo.id)
              const latestDerived = latestDerivedByDemoId.get(demo.id) ?? null
              const target: PreviewSeekTarget = { kind: 'local', project: demo }

              return (
                <article
                  key={demo.id}
                  className={`${styles.card} ${isPlaying ? styles.cardPlaying : ''}`}
                  data-testid={`demo-card-${demo.id}`}
                >
                  <div className={styles.coverWrap}>
                    <ProjectCover id={demo.id} forkedFromId={demo.forkedFromId} />
                    <SlimSeekBar
                      cardId={cardId}
                      title={demo.title}
                      isPlaying={isPlaying}
                      setPlayheadRef={preview.setPlayheadRef}
                      onSeek={(ratio) => preview.seekPreview(cardId, ratio, target)}
                    />
                  </div>
                  <div className={styles.cardTop}>
                    <div className={styles.cardTitleRow}>
                      <h3 className={styles.cardTitle}>{demo.title}</h3>
                      {modified && (
                        <span className={styles.editedBadge}>編集済みを反映</span>
                      )}
                    </div>
                    <p className={`${styles.cardMeta} tabular-nums`}>
                      {demo.bpm} BPM · {demo.timeSignature.numerator}/
                      {demo.timeSignature.denominator} · {demo.tracks.length} トラック
                    </p>
                  </div>

                  {latestDerived && (
                    <div
                      className={styles.derivedCallout}
                      data-testid={`demo-derived-${demo.id}`}
                    >
                      <div className={styles.derivedInfo}>
                        <span className={styles.derivedLabel}>最新の編集版あり</span>
                        <span className={styles.derivedTitle}>{latestDerived.title}</span>
                        <span className={`${styles.derivedMeta} tabular-nums`}>
                          {latestDerived.bpm} BPM · {latestDerived.tracks.length} トラック
                        </span>
                      </div>
                      <div className={styles.derivedActions}>
                        <Link
                          to={`/studio/${latestDerived.id}`}
                          className={styles.derivedLink}
                          onClick={() => preview.stopPreview()}
                        >
                          開く
                        </Link>
                        <button
                          type="button"
                          className={styles.derivedForkBtn}
                          onClick={() => handleForkProject(latestDerived.id)}
                          disabled={isReadOnly}
                        >
                          最新版を複製
                        </button>
                      </div>
                    </div>
                  )}

                  <div className={styles.cardActions}>
                    <PreviewButton
                      cardId={cardId}
                      title={demo.title}
                      isPlaying={isPlaying}
                      isLoading={isLoading}
                      onToggle={() => preview.toggleLocalPreview(cardId, demo)}
                    />

                    <button
                      type="button"
                      className={styles.primaryBtn}
                      onClick={() => handleForkProject(demo.id)}
                      disabled={isReadOnly}
                      title="元デモの最新状態を複製して自分専用のコピーを作成します"
                      aria-label={`${demo.title} を複製して制作（Fork）`}
                      data-testid={`fork-btn-${demo.id}`}
                    >
                      <GitFork size={14} aria-hidden="true" />
                      <span>複製して編集</span>
                    </button>

                    <Link
                      to={`/studio/${demo.id}`}
                      className={styles.secondaryLink}
                      onClick={() => preview.stopPreview()}
                      title="コピーを増やさず Studio で開いて構成を確認・編集します"
                      aria-label={`${demo.title} を Studio で開く`}
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      <span>Studio で開く</span>
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* Section 3: Community Public Feed */}
      <section className={styles.feedSection} aria-label="コミュニティ公開フィード">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionHeadingGroup}>
            <div className={styles.sectionTitleRow}>
              <Globe size={17} aria-hidden="true" className={styles.feedIcon} />
              <h2 className={styles.sectionTitle}>コミュニティ公開フィード</h2>
            </div>
            <p className={styles.sectionNote}>
              トップ画面のまま試聴して、いいねや Fork で参加しましょう。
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
            {feedItems.map((item) => {
              const cardId = `feed:${item.id}`
              const isPlaying = preview.activeId === cardId
              const isLoading = preview.loadingId === cardId
              const target: PreviewSeekTarget = { kind: 'public', feedProjectId: item.id }

              return (
                <article
                  key={item.id}
                  className={`${styles.card} ${isPlaying ? styles.cardPlaying : ''}`}
                >
                  <div className={styles.coverWrap}>
                    <ProjectCover id={item.id} />
                    <SlimSeekBar
                      cardId={cardId}
                      title={item.title}
                      isPlaying={isPlaying}
                      setPlayheadRef={preview.setPlayheadRef}
                      onSeek={(ratio) => preview.seekPreview(cardId, ratio, target)}
                    />
                  </div>
                  <div className={styles.cardTop}>
                    <div className={styles.cardTitleRow}>
                      <h3 className={styles.cardTitle}>{item.title}</h3>
                      <span className={styles.authorTag}>@{item.ownerUsername}</span>
                    </div>
                    <p className={`${styles.cardMeta} tabular-nums`}>
                      {item.bpm} BPM · {item.trackCount} トラック
                    </p>
                  </div>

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
                    <PreviewButton
                      cardId={cardId}
                      title={item.title}
                      isPlaying={isPlaying}
                      isLoading={isLoading}
                      loadingLabel="読込中…"
                      onToggle={() => preview.togglePublicPreview(cardId, item.id)}
                    />

                    {item.allowFork ? (
                      <button
                        type="button"
                        className={styles.primaryBtn}
                        onClick={() => void handleForkFeedItem(item)}
                        disabled={isReadOnly || forkingFeedId === item.id}
                        aria-label={`${item.title} を複製して制作（Fork）`}
                      >
                        <GitFork size={14} aria-hidden="true" />
                        <span>{forkingFeedId === item.id ? '複製中…' : '複製して編集'}</span>
                      </button>
                    ) : (
                      <span className={styles.forkDisabledNote}>Fork 不可</span>
                    )}

                    <Link
                      to={`/studio/${item.id}`}
                      className={styles.secondaryLink}
                      onClick={() => preview.stopPreview()}
                      aria-label={`${item.title} を Studio で開く`}
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      <span>Studio で開く</span>
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <ModalFrame
        open={bandModalOpen}
        title="バンドフォルダを作成"
        onClose={() => setBandModalOpen(false)}
      >
        <form className={styles.bandModalForm} onSubmit={handleCreateBandSubmit}>
          <label className={styles.bandModalField}>
            <span className={styles.bandModalLabel}>バンド名・フォルダ名（最大 40 文字）</span>
            <input
              type="text"
              value={newBandDraft}
              onChange={(e) => {
                setNewBandDraft(e.target.value)
                setNewBandError(null)
              }}
              placeholder="例: Midnight Club / アコースティック編成"
              maxLength={MAX_FOLDER_NAME_LENGTH}
              autoFocus
              className={styles.bandModalInput}
              data-testid="band-name-input"
            />
          </label>
          {newBandError && (
            <p className={styles.bandModalError} role="alert">
              {newBandError}
            </p>
          )}
          <div className={styles.bandModalActions}>
            <button
              type="button"
              className={styles.secondaryLink}
              onClick={() => setBandModalOpen(false)}
            >
              キャンセル
            </button>
            <button
              type="submit"
              className={styles.primaryBtn}
              data-testid="band-create-submit-btn"
            >
              <FolderPlus size={15} aria-hidden="true" />
              <span>作成する</span>
            </button>
          </div>
        </form>
      </ModalFrame>

      <NewTrackModal
        open={createTab !== null}
        initialTab={createTab ?? 'ai'}
        allowAddTracks={false}
        bandFolders={bandFolders}
        defaultFolderName={createDefaultFolder}
        onClose={() => setCreateTab(null)}
        onCreateTrack={handleCreateFromModal}
        onSongstarterResult={handleSongstarterFromHome}
      />
    </main>
  )
}
