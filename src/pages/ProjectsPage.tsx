import {
  ChevronRight,
  Cloud,
  CloudOff,
  Folder,
  FolderOpen,
  GitFork,
  HardDrive,
  Loader2,
  LogIn,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  preloadPreviewEngine,
  useHomePreviewPlayer,
  type PreviewSeekTarget,
} from '../audio/useHomePreviewPlayer.ts'
import type { SongstarterResult } from '../cloud/cloudClient.ts'
import { ModalFrame } from '../components/modals/ModalFrame.tsx'
import {
  NewTrackModal,
  type SongstarterApplyMode,
} from '../components/modals/NewTrackModal.tsx'
import { createProjectFromBlueprint } from '../domain/aiSongstarter.ts'
import { collectBandFolders, sanitizeFolderName } from '../domain/bandFolder.ts'
import { useAuthSync, type SyncStatus } from '../state/authSyncContext.ts'
import { useProjects } from '../state/projectsContext.ts'
import { useBandFolders } from '../state/useBandFolders.ts'
import type { Project, TrackKind } from '../types/studio.ts'
import styles from './ProjectsPage.module.css'

const FILTER_ALL = '__all__'
const FILTER_UNCATEGORIZED = '__uncategorized__'
const FILTER_DEMOS = '__demos__'

function syncStatusText(status: SyncStatus): string {
  switch (status) {
    case 'synced':
      return 'クラウド同期済'
    case 'syncing':
      return '同期中…'
    case 'offline':
      return 'オフライン待機'
    case 'error':
      return '同期エラー'
    case 'local':
      return 'ローカル保存'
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

function SlimSeekBar({
  cardId,
  title,
  setPlayheadRef,
  onSeek,
}: {
  readonly cardId: string
  readonly title: string
  readonly setPlayheadRef: (cardId: string, el: HTMLElement | null) => void
  readonly onSeek: (ratio: number) => void
}) {
  const handleSeekClick = (event: MouseEvent<HTMLDivElement>) => {
    event.stopPropagation()
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width <= 0) return
    const ratio = (event.clientX - rect.left) / rect.width
    onSeek(Math.min(1, Math.max(0, ratio)))
  }

  return (
    <div
      className={styles.seekBarHit}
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
          event.stopPropagation()
          onSeek(0.25)
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault()
          event.stopPropagation()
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

export function ProjectsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    projects,
    hydrated,
    isReadOnly,
    createProject,
    createProjectFromSongstarter,
    forkExistingProject,
    setProjectBand,
    resetSeedDemos,
  } = useProjects()
  const {
    user,
    syncStatus,
    syncError,
    roleByProjectId,
    accessSourceByProjectId,
    bands,
    openAuthModal,
    syncNow,
    logout,
    deleteProjectEverywhere,
  } = useAuthSync()
  const { savedFolders } = useBandFolders()
  const preview = useHomePreviewPlayer()

  const [createModalTab, setCreateModalTab] = useState<'track' | 'ai' | null>(null)
  const [openChoiceProject, setOpenChoiceProject] = useState<Project | null>(null)
  const [resetDialogOpen, setResetDialogOpen] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{
    readonly kind: 'ok' | 'error'
    readonly text: string
  } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{
    readonly project: Project
    readonly isCollabEditor: boolean
  } | null>(null)
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null)
  const autoReseededRef = useRef(false)

  const projectList = useMemo(
    () => Object.values(projects).sort((a, b) => b.updatedAt - a.updatedAt),
    [projects],
  )

  const demos = useMemo(
    () => projectList.filter((project) => project.isSeedDemo),
    [projectList],
  )

  const cloudBandById = useMemo(
    () => new Map(bands.map((b) => [b.id, b])),
    [bands],
  )
  const cloudBandByName = useMemo(
    () => new Map(bands.map((b) => [b.name, b])),
    [bands],
  )

  const resolveProjectBandName = (project: Project): string | undefined => {
    if (project.bandId) {
      const matched = cloudBandById.get(project.bandId)
      if (matched) return matched.name
    }
    return sanitizeFolderName(project.folderName)
  }

  const allBandNames = useMemo(() => {
    const cloudNames = bands.map((b) => b.name)
    return collectBandFolders(projectList, [...savedFolders, ...cloudNames])
  }, [bands, projectList, savedFolders])

  const queryBandParam = searchParams.get('band')
  const activeFilter = useMemo(() => {
    if (!queryBandParam) return FILTER_ALL
    if (queryBandParam === FILTER_UNCATEGORIZED || queryBandParam === FILTER_DEMOS) {
      return queryBandParam
    }
    const clean = sanitizeFolderName(queryBandParam)
    if (clean) return clean
    return FILTER_ALL
  }, [queryBandParam])

  const filterBandTabs = useMemo(() => {
    if (
      activeFilter !== FILTER_ALL &&
      activeFilter !== FILTER_UNCATEGORIZED &&
      activeFilter !== FILTER_DEMOS &&
      !allBandNames.includes(activeFilter)
    ) {
      return [activeFilter, ...allBandNames]
    }
    return allBandNames
  }, [activeFilter, allBandNames])

  // Regenerate initial seed demos if none exist and storage is writable
  useEffect(() => {
    if (hydrated && !isReadOnly && demos.length === 0 && !autoReseededRef.current) {
      autoReseededRef.current = true
      resetSeedDemos()
    }
  }, [hydrated, isReadOnly, demos.length, resetSeedDemos])

  // Preload preview audio engine on idle so first tap on iOS Safari stays synchronous
  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(
        () => {
          void preloadPreviewEngine()
        },
        { timeout: 1200 },
      )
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

  const folderCounts = useMemo(() => {
    const counts = new Map<string, number>()
    let uncategorized = 0
    for (const project of projectList) {
      const bandName = project.bandId
        ? cloudBandById.get(project.bandId)?.name ?? sanitizeFolderName(project.folderName)
        : sanitizeFolderName(project.folderName)
      if (bandName) {
        counts.set(bandName, (counts.get(bandName) ?? 0) + 1)
      } else {
        uncategorized += 1
      }
    }
    return { counts, uncategorized }
  }, [projectList, cloudBandById])

  const filteredProjects = useMemo(() => {
    if (activeFilter === FILTER_ALL) return projectList
    if (activeFilter === FILTER_DEMOS) {
      return projectList.filter((project) => project.isSeedDemo)
    }
    if (activeFilter === FILTER_UNCATEGORIZED) {
      return projectList.filter((project) => {
        const bandName = project.bandId
          ? cloudBandById.get(project.bandId)?.name ?? sanitizeFolderName(project.folderName)
          : sanitizeFolderName(project.folderName)
        return !bandName
      })
    }
    return projectList.filter((project) => {
      const bandName = project.bandId
        ? cloudBandById.get(project.bandId)?.name ?? sanitizeFolderName(project.folderName)
        : sanitizeFolderName(project.folderName)
      return bandName === activeFilter
    })
  }, [projectList, activeFilter, cloudBandById])

  const activeDefaultFolder =
    activeFilter !== FILTER_ALL &&
    activeFilter !== FILTER_UNCATEGORIZED &&
    activeFilter !== FILTER_DEMOS
      ? activeFilter
      : undefined

  const handleSelectFilter = (nextFilter: string) => {
    preview.stopPreview()
    const nextParams = new URLSearchParams(searchParams)
    if (nextFilter === FILTER_ALL) {
      nextParams.delete('band')
    } else {
      nextParams.set('band', nextFilter)
    }
    setSearchParams(nextParams, { replace: true })
  }

  const handleCreateTrackFromModal = (
    kind: TrackKind,
    name: string,
    folderName?: string,
  ) => {
    preview.stopPreview()
    const matchedBand = folderName ? cloudBandByName.get(folderName) : undefined
    const created = createProject(
      kind,
      name || undefined,
      matchedBand ? matchedBand.name : folderName,
      matchedBand?.id,
    )
    navigate(`/studio/${created.id}`)
  }

  const handleSongstarterFromModal = (
    result: SongstarterResult,
    _mode: SongstarterApplyMode,
    folderName?: string,
  ) => {
    preview.stopPreview()
    const matchedBand = folderName ? cloudBandByName.get(folderName) : undefined
    const created = createProjectFromSongstarter(
      createProjectFromBlueprint(result.blueprint, Date.now()),
      matchedBand ? matchedBand.name : folderName,
      matchedBand?.id,
    )
    navigate(`/studio/${created.id}`)
  }

  const handleAssignBand = (project: Project, selectedName: string) => {
    if (!selectedName) {
      setProjectBand(project.id, undefined, undefined)
      return
    }
    const matchedBand = cloudBandByName.get(selectedName)
    setProjectBand(project.id, matchedBand?.id, matchedBand ? matchedBand.name : selectedName)
  }

  const handleOpenAsIs = (project: Project) => {
    preview.stopPreview()
    setOpenChoiceProject(null)
    navigate(`/studio/${project.id}`)
  }

  const handleForkAndOpen = (project: Project) => {
    if (isReadOnly) return
    preview.stopPreview()
    const forked = forkExistingProject(project.id)
    setOpenChoiceProject(null)
    if (forked) {
      navigate(`/studio/${forked.id}`)
    }
  }

  const handleConfirmDemoReset = () => {
    preview.stopPreview()
    resetSeedDemos()
    setResetDialogOpen(false)
    setStatusMessage({
      kind: 'ok',
      text: 'デモを復元しました。作成した曲や複製した曲はそのままです。',
    })
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deletingProjectId) {
      return
    }
    preview.stopPreview()
    const { project, isCollabEditor } = deleteTarget
    setDeletingProjectId(project.id)
    const result = await deleteProjectEverywhere(project.id)
    setDeletingProjectId(null)
    setDeleteTarget(null)

    if (!result.ok) {
      setStatusMessage({
        kind: 'error',
        text: result.error ?? (isCollabEditor ? '退出に失敗しました。' : '削除に失敗しました。'),
      })
      return
    }

    setStatusMessage({
      kind: 'ok',
      text: isCollabEditor
        ? `「${project.title}」から退出しました。`
        : `「${project.title}」を削除しました。`,
    })
  }

  const openChoiceBandName = openChoiceProject
    ? resolveProjectBandName(openChoiceProject)
    : undefined

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleBlock}>
          <h1 className={styles.heading}>マイプロジェクト</h1>
          <div className={styles.storageMeta}>
            {user ? (
              <>
                {syncStatus === 'offline' || syncStatus === 'error' ? (
                  <CloudOff size={14} aria-hidden="true" />
                ) : (
                  <Cloud size={14} aria-hidden="true" />
                )}
                <span>
                  @{user.username} · {syncStatusText(syncStatus)}
                </span>
                <button
                  type="button"
                  className={styles.inlineActionBtn}
                  onClick={() => void syncNow()}
                  disabled={syncStatus === 'syncing'}
                >
                  <RefreshCw size={13} aria-hidden="true" />
                  <span>今すぐ同期</span>
                </button>
                <button
                  type="button"
                  className={styles.inlineActionBtn}
                  onClick={() => void logout()}
                >
                  <LogOut size={13} aria-hidden="true" />
                  <span>ログアウト</span>
                </button>
              </>
            ) : (
              <>
                <HardDrive size={14} aria-hidden="true" />
                <span>このブラウザに保存</span>
                <button
                  type="button"
                  className={styles.inlineActionBtn}
                  onClick={openAuthModal}
                >
                  <LogIn size={13} aria-hidden="true" />
                  <span>ログイン</span>
                </button>
              </>
            )}
          </div>
          {syncError && user && (
            <p className={styles.syncErrorText} role="alert">
              {syncError}
            </p>
          )}
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => setResetDialogOpen(true)}
            disabled={isReadOnly}
            data-testid="reset-demos-btn"
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>デモを復元</span>
          </button>

          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => setCreateModalTab('track')}
            disabled={isReadOnly}
            data-testid="new-project-btn"
          >
            <Plus size={16} aria-hidden="true" />
            <span>新規作成</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <p
          className={
            statusMessage.kind === 'error' ? styles.errorBanner : styles.statusBanner
          }
          role={statusMessage.kind === 'error' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {statusMessage.text}
        </p>
      )}

      {preview.previewError && (
        <p className={styles.errorBanner} role="alert">
          {preview.previewError}
        </p>
      )}

      {!hydrated ? (
        <p className={styles.loadingText}>プロジェクトを読み込んでいます...</p>
      ) : projectList.length === 0 ? (
        <section className={styles.emptyState} aria-label="プロジェクト空状態">
          <h2 className={styles.emptyTitle}>プロジェクトがまだありません</h2>
          <p className={styles.emptyText}>
            新しい曲を作成するか、デモを復元して Studio を開けます。
          </p>
          <div className={styles.emptyActions}>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => setCreateModalTab('track')}
              disabled={isReadOnly}
            >
              <Plus size={15} aria-hidden="true" />
              <span>新規作成</span>
            </button>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={handleConfirmDemoReset}
              disabled={isReadOnly}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>初期デモを復元</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          <div
            className={styles.folderFilterBar}
            role="tablist"
            aria-label="バンド・種別絞り込み"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === FILTER_ALL}
              className={`${styles.folderFilterPill} ${
                activeFilter === FILTER_ALL ? styles.folderFilterPillActive : ''
              }`}
              onClick={() => handleSelectFilter(FILTER_ALL)}
              data-testid="filter-tab-all"
            >
              <span>すべて</span>
              <span className={`${styles.filterCount} tabular-nums`}>{projectList.length}</span>
            </button>

            {filterBandTabs.map((bandName) => {
              const isCloudBand = cloudBandByName.has(bandName)
              return (
                <button
                  key={bandName}
                  type="button"
                  role="tab"
                  aria-selected={activeFilter === bandName}
                  className={`${styles.folderFilterPill} ${
                    activeFilter === bandName ? styles.folderFilterPillActive : ''
                  }`}
                  onClick={() => handleSelectFilter(bandName)}
                  data-testid={`filter-tab-band-${bandName}`}
                >
                  {isCloudBand ? (
                    <Users size={13} aria-hidden="true" />
                  ) : (
                    <Folder size={13} aria-hidden="true" />
                  )}
                  <span>{bandName}</span>
                  <span className={`${styles.filterCount} tabular-nums`}>
                    {folderCounts.counts.get(bandName) ?? 0}
                  </span>
                </button>
              )
            })}

            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === FILTER_UNCATEGORIZED}
              className={`${styles.folderFilterPill} ${
                activeFilter === FILTER_UNCATEGORIZED ? styles.folderFilterPillActive : ''
              }`}
              onClick={() => handleSelectFilter(FILTER_UNCATEGORIZED)}
              data-testid="filter-tab-uncategorized"
            >
              <span>未分類</span>
              <span className={`${styles.filterCount} tabular-nums`}>
                {folderCounts.uncategorized}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === FILTER_DEMOS}
              className={`${styles.folderFilterPill} ${
                activeFilter === FILTER_DEMOS ? styles.folderFilterPillActive : ''
              }`}
              onClick={() => handleSelectFilter(FILTER_DEMOS)}
              data-testid="filter-tab-demos"
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>スターターデモ</span>
              <span className={`${styles.filterCount} tabular-nums`}>{demos.length}</span>
            </button>
          </div>

          {filteredProjects.length === 0 ? (
            <section className={styles.emptyState} aria-label="絞り込み結果が空">
              <h2 className={styles.emptyTitle}>
                {activeDefaultFolder
                  ? `「${activeDefaultFolder}」にはまだ曲がありません`
                  : '該当するプロジェクトがありません'}
              </h2>
              <p className={styles.emptyText}>
                「新規作成」からこのバンドに曲を追加するか、既存行の所属バンド切替から割り当てできます。
              </p>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => setCreateModalTab('track')}
                disabled={isReadOnly}
              >
                <Plus size={15} aria-hidden="true" />
                <span>新規作成</span>
              </button>
            </section>
          ) : (
            <ul className={styles.list} aria-label="プロジェクト一覧">
              {filteredProjects.map((project) => {
                const cardId = `proj:${project.id}`
                const isPlaying = preview.activeId === cardId
                const isLoading = preview.loadingId === cardId
                const target: PreviewSeekTarget = { kind: 'local', project }
                const bandName = resolveProjectBandName(project)
                const isSharedEditor = Boolean(user && roleByProjectId[project.id] === 'editor')
                const isBandSharedNonOwner =
                  isSharedEditor && accessSourceByProjectId[project.id] === 'band'
                const isCollabEditor = isSharedEditor && !isBandSharedNonOwner
                const canChangeBand = !isReadOnly && !isSharedEditor
                const selectOptions =
                  bandName && !allBandNames.includes(bandName)
                    ? [bandName, ...allBandNames]
                    : allBandNames

                const actionLabel = isBandSharedNonOwner
                  ? `「${project.title}」はバンド共有中のため個別削除できません`
                  : isCollabEditor
                    ? `「${project.title}」から退出`
                    : `「${project.title}」を削除`

                return (
                  <li
                    key={project.id}
                    className={`${styles.listItem} ${isPlaying ? styles.listItemPlaying : ''}`}
                    data-testid={`project-row-${project.id}`}
                  >
                    <div className={styles.rowInner}>
                      <button
                        type="button"
                        className={`${styles.previewBtn} ${
                          isPlaying ? styles.previewBtnActive : ''
                        }`}
                        onClick={(event) => {
                          event.stopPropagation()
                          preview.toggleLocalPreview(cardId, project)
                        }}
                        onPointerEnter={() => void preloadPreviewEngine()}
                        onFocus={() => void preloadPreviewEngine()}
                        disabled={isLoading}
                        aria-pressed={isPlaying}
                        aria-label={`${project.title} を${isPlaying ? '停止' : '試聴'}`}
                        title={isLoading ? '準備中…' : isPlaying ? '停止' : '試聴'}
                        data-testid={`preview-btn-${project.id}`}
                      >
                        {isLoading ? (
                          <Loader2 size={16} aria-hidden="true" className={styles.spinIcon} />
                        ) : isPlaying ? (
                          <Square size={14} fill="currentColor" aria-hidden="true" />
                        ) : (
                          <Play size={16} fill="currentColor" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        className={styles.rowMainBtn}
                        onClick={() => setOpenChoiceProject(project)}
                        data-testid={`open-choice-btn-${project.id}`}
                      >
                        <div className={styles.rowTitleLine}>
                          <span className={styles.projectTitle}>{project.title}</span>
                          {bandName && (
                            <span className={styles.folderBadge}>
                              {project.bandId ? (
                                <Users size={11} aria-hidden="true" />
                              ) : (
                                <Folder size={11} aria-hidden="true" />
                              )}
                              <span>{bandName}</span>
                            </span>
                          )}
                          {project.isSeedDemo && (
                            <span className={styles.originBadge}>初期デモ</span>
                          )}
                          {project.forkedFromTitle && (
                            <span
                              className={styles.originBadge}
                              title={`Fork 元: ${project.forkedFromTitle}`}
                            >
                              <GitFork size={11} aria-hidden="true" />
                              <span>Fork</span>
                            </span>
                          )}
                          {isSharedEditor && (
                            <span className={styles.sharedBadge}>共有中</span>
                          )}
                        </div>

                        <div className={`${styles.rowMeta} tabular-nums`}>
                          <span>
                            {project.bpm} BPM · {project.timeSignature.numerator}/
                            {project.timeSignature.denominator} · {project.tracks.length} トラック ·
                            更新 {formatUpdatedAt(project.updatedAt)}
                          </span>
                        </div>
                      </button>

                      <div
                        className={styles.rowRight}
                        onClick={(event) => event.stopPropagation()}
                      >
                        {canChangeBand && (
                          <select
                            className={styles.bandSelect}
                            value={bandName ?? ''}
                            onChange={(e) => handleAssignBand(project, e.target.value)}
                            aria-label={`${project.title} の所属バンド`}
                            data-testid={`project-band-select-${project.id}`}
                          >
                            <option value="">未分類</option>
                            {selectOptions.map((optionName) => (
                              <option key={optionName} value={optionName}>
                                {optionName}
                              </option>
                            ))}
                          </select>
                        )}

                        <button
                          type="button"
                          className={styles.rowActionBtn}
                          aria-label={actionLabel}
                          title={
                            isBandSharedNonOwner
                              ? 'バンド共有中（バンド管理から退出できます）'
                              : isCollabEditor
                                ? '退出'
                                : '削除'
                          }
                          disabled={
                            isReadOnly ||
                            isBandSharedNonOwner ||
                            deletingProjectId === project.id
                          }
                          onClick={(event) => {
                            event.stopPropagation()
                            setDeleteTarget({ project, isCollabEditor })
                          }}
                          data-testid={`project-delete-btn-${project.id}`}
                        >
                          {isCollabEditor ? (
                            <LogOut size={16} aria-hidden="true" />
                          ) : (
                            <Trash2 size={16} aria-hidden="true" />
                          )}
                        </button>

                        <ChevronRight
                          size={16}
                          aria-hidden="true"
                          className={styles.chevron}
                          onClick={() => setOpenChoiceProject(project)}
                        />
                      </div>
                    </div>

                    {isPlaying && (
                      <SlimSeekBar
                        cardId={cardId}
                        title={project.title}
                        setPlayheadRef={preview.setPlayheadRef}
                        onSeek={(ratio) => preview.seekPreview(cardId, ratio, target)}
                      />
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      {/* Open or Fork Selection Modal (simple, no cover image) */}
      <ModalFrame
        open={openChoiceProject !== null}
        title="開く方法を選択"
        onClose={() => setOpenChoiceProject(null)}
      >
        {openChoiceProject && (
          <div className={styles.openChoiceBody} data-testid="open-choice-modal">
            <div className={styles.openChoiceInfo}>
              <h3 className={styles.openChoiceTitle}>{openChoiceProject.title}</h3>
              <p className={`${styles.openChoiceMeta} tabular-nums`}>
                {openChoiceProject.bpm} BPM · {openChoiceProject.timeSignature.numerator}/
                {openChoiceProject.timeSignature.denominator} ·{' '}
                {openChoiceProject.tracks.length} トラック · 所属:{' '}
                {openChoiceBandName ?? '未分類'}
              </p>
            </div>

            <div className={styles.openChoiceActions}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => handleOpenAsIs(openChoiceProject)}
                data-testid="open-as-is-btn"
              >
                <FolderOpen size={16} aria-hidden="true" />
                <span>そのまま開く</span>
              </button>

              <button
                type="button"
                className={styles.forkChoiceBtn}
                disabled={isReadOnly}
                onClick={() => handleForkAndOpen(openChoiceProject)}
                data-testid="fork-and-open-btn"
              >
                <GitFork size={16} aria-hidden="true" />
                <span>複製して開く（Fork）</span>
              </button>

              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => setOpenChoiceProject(null)}
              >
                キャンセル
              </button>
            </div>
          </div>
        )}
      </ModalFrame>

      {/* New Project / AI Songstarter Modal */}
      <NewTrackModal
        open={createModalTab !== null}
        initialTab={createModalTab ?? 'track'}
        allowAddTracks={false}
        bandFolders={allBandNames}
        defaultFolderName={activeDefaultFolder}
        onClose={() => setCreateModalTab(null)}
        onCreateTrack={handleCreateTrackFromModal}
        onSongstarterResult={handleSongstarterFromModal}
      />

      {/* Reset Demo Confirmation Modal */}
      <ModalFrame
        open={resetDialogOpen}
        title="初期デモプロジェクトを復元"
        onClose={() => setResetDialogOpen(false)}
      >
        <div className={styles.dialogBody}>
          <p className={styles.dialogText}>
            デモに加えた変更は失われます。元の状態に戻しますか？
          </p>
          <p className={styles.dialogSubText}>
            新しく作った曲と Fork した曲は残ります。
          </p>
          <div className={styles.dialogActions}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => setResetDialogOpen(false)}
            >
              キャンセル
            </button>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={handleConfirmDemoReset}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>初期デモを復元する</span>
            </button>
          </div>
        </div>
      </ModalFrame>

      {/* Delete / Leave Project Confirmation Modal */}
      <ModalFrame
        open={deleteTarget !== null}
        title={deleteTarget?.isCollabEditor ? 'プロジェクトから退出' : 'プロジェクトを削除'}
        onClose={() => {
          if (!deletingProjectId) {
            setDeleteTarget(null)
          }
        }}
      >
        {deleteTarget && (
          <div className={styles.dialogBody}>
            <p className={styles.dialogText}>
              {deleteTarget.isCollabEditor
                ? `「${deleteTarget.project.title}」から退出しますか？`
                : `「${deleteTarget.project.title}」を削除しますか？`}
            </p>
            <p className={styles.dialogSubText}>
              {deleteTarget.isCollabEditor
                ? '自分のアカウントから退出するだけで、オーナーや他のメンバーのプロジェクトは削除されません。'
                : deleteTarget.project.isSeedDemo
                  ? '初期デモは「デモを復元」からいつでも元の状態に戻せます。'
                  : user
                    ? 'このブラウザとクラウドの両方から削除されます。オフライン時は次回オンライン復帰時にクラウドへ反映されます。'
                    : 'このブラウザに保存されているプロジェクトデータが削除されます。'}
            </p>
            <div className={styles.dialogActions}>
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={deletingProjectId !== null}
                onClick={() => setDeleteTarget(null)}
              >
                キャンセル
              </button>
              <button
                type="button"
                className={styles.dangerBtn}
                disabled={deletingProjectId !== null}
                onClick={() => void handleConfirmDelete()}
              >
                {deleteTarget.isCollabEditor ? (
                  <LogOut size={15} aria-hidden="true" />
                ) : (
                  <Trash2 size={15} aria-hidden="true" />
                )}
                <span>{deleteTarget.isCollabEditor ? '退出する' : '削除する'}</span>
              </button>
            </div>
          </div>
        )}
      </ModalFrame>
    </main>
  )
}
