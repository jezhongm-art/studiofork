import {
  ArrowRight,
  Check,
  Cloud,
  CloudOff,
  CloudUpload,
  Copy,
  Crown,
  Database,
  Folder,
  HardDrive,
  Link2,
  Loader2,
  LogIn,
  LogOut,
  Music,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  UserMinus,
  Users,
} from 'lucide-react'
import { lazy, Suspense, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  createBand,
  createBandInvite,
  deleteBand,
  removeBandMember,
  updateBand,
} from '../cloud/cloudClient.ts'
import { ModalFrame } from '../components/modals/ModalFrame.tsx'
import {
  buildBandInviteUrl,
  MAX_BAND_DESCRIPTION_LENGTH,
  MAX_BAND_NAME_LENGTH,
  validateBandDescription,
  validateBandName,
  type BandMember,
  type BandSummary,
} from '../domain/band.ts'
import { collectBandFolders, sanitizeFolderName } from '../domain/bandFolder.ts'
import { useAuthSync, type SyncStatus } from '../state/authSyncContext.ts'
import { useProjects } from '../state/projectsContext.ts'
import { useBandFolders } from '../state/useBandFolders.ts'
import styles from './HomePage.module.css'

const StorageManagerModal = lazy(() => import('../components/modals/StorageManagerModal.tsx'))
const BandReposSection = lazy(() =>
  import('../components/bands/BandReposSection.tsx').then((m) => ({
    default: m.BandReposSection,
  })),
)

type BandListItem =
  | {
      readonly kind: 'cloud'
      readonly key: string
      readonly band: BandSummary
      readonly songCount: number
    }
  | {
      readonly kind: 'local'
      readonly key: string
      readonly name: string
      readonly songCount: number
    }

function formatSyncBadgeLabel(isLoggedIn: boolean, syncStatus: SyncStatus): string {
  if (!isLoggedIn) {
    return 'ローカル保存 · ログインするとメンバー招待とクラウド自動共有が使えます'
  }
  switch (syncStatus) {
    case 'syncing':
      return 'クラウド同期中…'
    case 'offline':
      return 'クラウド保存（オフライン待機）'
    case 'error':
      return 'クラウド同期エラー'
    default:
      return 'クラウド同期済 · バンドの曲はメンバーと自動共有されます'
  }
}

function formatDate(ms: number): string {
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(ms))
}

function formatDateTime(ms: number): string {
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms))
}

export function HomePage() {
  const { projects, isReadOnly, setProjectBand, deleteProject } = useProjects()
  const { savedFolders, createFolder, deleteFolder, renameFolder } = useBandFolders()
  const {
    user,
    syncStatus,
    bands,
    bandsLoading,
    roleByProjectId,
    accessSourceByProjectId,
    openAuthModal,
    refreshBands,
    syncNow,
  } = useAuthSync()

  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [storageModalOpen, setStorageModalOpen] = useState(false)
  const [statusBanner, setStatusBanner] = useState<{
    readonly kind: 'ok' | 'error'
    readonly text: string
  } | null>(null)

  // Create band modal
  const [createOpen, setCreateOpen] = useState(false)
  const [createName, setCreateName] = useState('')
  const [createDescription, setCreateDescription] = useState('')
  const [createError, setCreateError] = useState<string | null>(null)
  const [createBusy, setCreateBusy] = useState(false)

  // Edit band modal (works for both cloud band and local folder)
  const [editTarget, setEditTarget] = useState<BandListItem | null>(null)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editError, setEditError] = useState<string | null>(null)
  const [editBusy, setEditBusy] = useState(false)

  // Delete band confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<BandListItem | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  // Member remove / leave confirmation modal
  const [memberActionTarget, setMemberActionTarget] = useState<{
    readonly band: BandSummary
    readonly member: BandMember
    readonly isSelf: boolean
  } | null>(null)
  const [memberActionBusy, setMemberActionBusy] = useState(false)

  // Invite link per bandId
  const [inviteByBandId, setInviteByBandId] = useState<
    Record<string, { readonly url: string; readonly expiresAt: number }>
  >({})
  const [inviteBusyBandId, setInviteBusyBandId] = useState<string | null>(null)
  const [copiedBandId, setCopiedBandId] = useState<string | null>(null)

  // Promote local folder -> cloud band
  const [promotingFolder, setPromotingFolder] = useState<string | null>(null)

  const projectList = useMemo(() => Object.values(projects), [projects])

  const localFolderNames = useMemo(
    () => collectBandFolders(projectList, savedFolders),
    [projectList, savedFolders],
  )

  const bandItems = useMemo<readonly BandListItem[]>(() => {
    const items: BandListItem[] = []
    const cloudNames = new Set<string>()

    for (const band of bands) {
      cloudNames.add(band.name)
      const localMatches = projectList.filter(
        (p) =>
          p.bandId === band.id ||
          (!p.bandId && sanitizeFolderName(p.folderName) === band.name),
      ).length
      items.push({
        kind: 'cloud',
        key: `cloud:${band.id}`,
        band,
        songCount: Math.max(band.projectCount, localMatches),
      })
    }

    for (const folderName of localFolderNames) {
      if (cloudNames.has(folderName)) {
        continue
      }
      const songCount = projectList.filter(
        (p) => sanitizeFolderName(p.folderName) === folderName,
      ).length
      items.push({
        kind: 'local',
        key: `local:${folderName}`,
        name: folderName,
        songCount,
      })
    }

    return items
  }, [bands, localFolderNames, projectList])

  const activeItem = useMemo<BandListItem | null>(() => {
    if (bandItems.length === 0) return null
    if (selectedKey) {
      const found = bandItems.find((item) => item.key === selectedKey)
      if (found) return found
    }
    return bandItems[0]
  }, [bandItems, selectedKey])

  const openCreateModal = () => {
    setCreateName('')
    setCreateDescription('')
    setCreateError(null)
    setCreateOpen(true)
  }

  const handleCreateSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (createBusy) return
    const nameRes = validateBandName(createName)
    if (!nameRes.ok) {
      setCreateError(nameRes.error)
      return
    }
    const descRes = validateBandDescription(createDescription)
    if (!descRes.ok) {
      setCreateError(descRes.error)
      return
    }

    if (user && (typeof navigator === 'undefined' || navigator.onLine)) {
      setCreateBusy(true)
      setCreateError(null)
      try {
        const created = await createBand(nameRes.value, descRes.value)
        await refreshBands()
        setSelectedKey(`cloud:${created.id}`)
        setCreateOpen(false)
        setStatusBanner({
          kind: 'ok',
          text: `クラウドバンド「${created.name}」を作成しました。`,
        })
      } catch (error) {
        setCreateError(error instanceof Error ? error.message : 'バンドの作成に失敗しました。')
      } finally {
        setCreateBusy(false)
      }
      return
    }

    createFolder(nameRes.value)
    setSelectedKey(`local:${nameRes.value}`)
    setCreateOpen(false)
    setStatusBanner({
      kind: 'ok',
      text: `ローカルバンド「${nameRes.value}」を作成しました。`,
    })
  }

  const openEditModal = (item: BandListItem) => {
    setEditTarget(item)
    setEditName(item.kind === 'cloud' ? item.band.name : item.name)
    setEditDescription(item.kind === 'cloud' ? item.band.description : '')
    setEditError(null)
  }

  const handleEditSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!editTarget || editBusy) return

    const nameRes = validateBandName(editName)
    if (!nameRes.ok) {
      setEditError(nameRes.error)
      return
    }

    if (editTarget.kind === 'cloud') {
      const descRes = validateBandDescription(editDescription)
      if (!descRes.ok) {
        setEditError(descRes.error)
        return
      }
      setEditBusy(true)
      setEditError(null)
      try {
        const updated = await updateBand(editTarget.band.id, {
          name: nameRes.value,
          description: descRes.value,
        })
        if (updated.name !== editTarget.band.name) {
          for (const project of projectList) {
            if (
              project.bandId === updated.id ||
              (!project.bandId && sanitizeFolderName(project.folderName) === editTarget.band.name)
            ) {
              setProjectBand(project.id, updated.id, updated.name)
            }
          }
        }
        await refreshBands()
        setEditTarget(null)
        setStatusBanner({
          kind: 'ok',
          text: `バンド「${updated.name}」を更新しました。`,
        })
      } catch (error) {
        setEditError(error instanceof Error ? error.message : 'バンドの更新に失敗しました。')
      } finally {
        setEditBusy(false)
      }
      return
    }

    const oldName = editTarget.name
    const newName = nameRes.value
    if (oldName !== newName) {
      renameFolder(oldName, newName)
      for (const project of projectList) {
        if (!project.bandId && sanitizeFolderName(project.folderName) === oldName) {
          setProjectBand(project.id, undefined, newName)
        }
      }
      setSelectedKey(`local:${newName}`)
    }
    setEditTarget(null)
    setStatusBanner({
      kind: 'ok',
      text: `ローカルバンド名を「${newName}」に変更しました。`,
    })
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteBusy) return
    setDeleteBusy(true)

    if (deleteTarget.kind === 'cloud') {
      const band = deleteTarget.band
      try {
        await deleteBand(band.id)
        for (const project of projectList) {
          if (project.bandId === band.id) {
            setProjectBand(project.id, undefined, undefined)
          }
        }
        deleteFolder(band.name)
        await refreshBands()
        await syncNow()
        setSelectedKey(null)
        setDeleteTarget(null)
        setStatusBanner({
          kind: 'ok',
          text: `バンド「${band.name}」を削除しました。紐付いていた曲は「未分類」として残っています。`,
        })
      } catch (error) {
        setStatusBanner({
          kind: 'error',
          text: error instanceof Error ? error.message : 'バンドの削除に失敗しました。',
        })
        setDeleteTarget(null)
      } finally {
        setDeleteBusy(false)
      }
      return
    }

    const folderName = deleteTarget.name
    for (const project of projectList) {
      if (!project.bandId && sanitizeFolderName(project.folderName) === folderName) {
        setProjectBand(project.id, undefined, undefined)
      }
    }
    deleteFolder(folderName)
    setSelectedKey(null)
    setDeleteTarget(null)
    setDeleteBusy(false)
    setStatusBanner({
      kind: 'ok',
      text: `ローカルバンド「${folderName}」を削除しました。紐付いていた曲は「未分類」として残っています。`,
    })
  }

  const handleIssueInvite = async (band: BandSummary) => {
    if (inviteBusyBandId) return
    setInviteBusyBandId(band.id)
    setStatusBanner(null)
    try {
      const created = await createBandInvite(band.id)
      const url = buildBandInviteUrl(window.location.origin, created.token)
      setInviteByBandId((prev) => ({
        ...prev,
        [band.id]: { url, expiresAt: created.expiresAt },
      }))
      setCopiedBandId(null)
    } catch (error) {
      setStatusBanner({
        kind: 'error',
        text: error instanceof Error ? error.message : '招待リンクの発行に失敗しました。',
      })
    } finally {
      setInviteBusyBandId(null)
    }
  }

  const handleCopyInvite = async (bandId: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopiedBandId(bandId)
      window.setTimeout(() => {
        setCopiedBandId((curr) => (curr === bandId ? null : curr))
      }, 2200)
    } catch {
      setStatusBanner({
        kind: 'error',
        text: 'クリップボードへコピーできませんでした。URL を手動で選択してコピーしてください。',
      })
    }
  }

  const handleConfirmMemberAction = async () => {
    if (!memberActionTarget || memberActionBusy) return
    const { band, member, isSelf } = memberActionTarget
    setMemberActionBusy(true)
    try {
      await removeBandMember(band.id, member.userId)
      if (isSelf) {
        for (const project of projectList) {
          if (
            project.bandId === band.id &&
            roleByProjectId[project.id] === 'editor' &&
            accessSourceByProjectId[project.id] === 'band'
          ) {
            deleteProject(project.id)
          }
        }
        setSelectedKey(null)
      }
      await refreshBands()
      await syncNow()
      setMemberActionTarget(null)
      setStatusBanner({
        kind: 'ok',
        text: isSelf
          ? `バンド「${band.name}」から退出しました。`
          : `@${member.username} を「${band.name}」から除名しました。`,
      })
    } catch (error) {
      setStatusBanner({
        kind: 'error',
        text: error instanceof Error ? error.message : 'メンバー操作に失敗しました。',
      })
      setMemberActionTarget(null)
    } finally {
      setMemberActionBusy(false)
    }
  }

  const handlePromoteLocalFolder = async (folderName: string) => {
    if (!user || promotingFolder) return
    setPromotingFolder(folderName)
    setStatusBanner(null)
    try {
      const created = await createBand(folderName, '')
      for (const project of projectList) {
        if (!project.bandId && sanitizeFolderName(project.folderName) === folderName) {
          setProjectBand(project.id, created.id, created.name)
        }
      }
      deleteFolder(folderName)
      await refreshBands()
      setSelectedKey(`cloud:${created.id}`)
      setStatusBanner({
        kind: 'ok',
        text: `「${created.name}」をクラウドバンドへ昇格しました。メンバー招待リンクを発行できます。`,
      })
    } catch (error) {
      setStatusBanner({
        kind: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'クラウドバンドへの昇格に失敗しました。',
      })
    } finally {
      setPromotingFolder(null)
    }
  }

  const activeInvite =
    activeItem?.kind === 'cloud' ? inviteByBandId[activeItem.band.id] ?? null : null

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerCopy}>
          <h1 className={styles.heading}>バンド管理</h1>
          <p className={styles.syncNotice}>
            {user ? (
              syncStatus === 'offline' || syncStatus === 'error' ? (
                <CloudOff size={14} aria-hidden="true" className={styles.syncIconWarn} />
              ) : (
                <Cloud size={14} aria-hidden="true" className={styles.syncIconCloud} />
              )
            ) : (
              <HardDrive size={14} aria-hidden="true" className={styles.syncIconLocal} />
            )}
            <span>{formatSyncBadgeLabel(Boolean(user), syncStatus)}</span>
          </p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => setStorageModalOpen(true)}
            data-testid="home-storage-manager-btn"
          >
            <Database size={15} aria-hidden="true" />
            <span>容量管理</span>
          </button>
          {user && (
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => void refreshBands()}
              disabled={bandsLoading}
              aria-label="バンド一覧を再読み込み"
            >
              <RefreshCw
                size={15}
                aria-hidden="true"
                className={bandsLoading ? styles.spinIcon : undefined}
              />
              <span>更新</span>
            </button>
          )}
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={openCreateModal}
            disabled={isReadOnly}
            data-testid="create-band-btn"
          >
            <Plus size={16} aria-hidden="true" />
            <span>バンドを作成</span>
          </button>
        </div>
      </header>

      {isReadOnly && (
        <p className={styles.warnBanner} role="alert">
          新しい保存データのため読み取り専用モードです。
        </p>
      )}

      {statusBanner && (
        <p
          className={
            statusBanner.kind === 'error' ? styles.errorBanner : styles.statusBanner
          }
          role={statusBanner.kind === 'error' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {statusBanner.text}
        </p>
      )}

      {bandItems.length === 0 ? (
        <section className={styles.emptyHub} aria-label="バンド未作成の状態">
          <div className={styles.emptyHubIcon} aria-hidden="true">
            <Users size={28} />
          </div>
          <h2 className={styles.emptyHubTitle}>まだバンドがありません</h2>
          <p className={styles.emptyHubText}>
            バンドを作成すると、メンバーを招待リンクで呼び込み、バンドに紐付けた曲をチーム全員で自動共有できます。
          </p>
          <div className={styles.emptyHubActions}>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={openCreateModal}
              disabled={isReadOnly}
            >
              <Plus size={16} aria-hidden="true" />
              <span>最初のバンドを作成</span>
            </button>
            {!user && (
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={openAuthModal}
              >
                <LogIn size={15} aria-hidden="true" />
                <span>ログインしてクラウドバンドを使う</span>
              </button>
            )}
            <Link to="/projects" className={styles.secondaryLink}>
              <span>マイプロジェクトを見る</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : (
        <div className={styles.hubGrid}>
          <section className={styles.listPane} aria-label="所属バンド一覧">
            <div className={styles.paneHeader}>
              <h2 className={styles.paneTitle}>所属バンド</h2>
              <span className={`${styles.paneCount} tabular-nums`}>{bandItems.length}</span>
            </div>

            <ul className={styles.bandList}>
              {bandItems.map((item) => {
                const isSelected = activeItem?.key === item.key
                const name = item.kind === 'cloud' ? item.band.name : item.name
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      className={`${styles.bandRowBtn} ${
                        isSelected ? styles.bandRowBtnActive : ''
                      }`}
                      onClick={() => setSelectedKey(item.key)}
                      aria-pressed={isSelected}
                      data-testid={`band-item-${name}`}
                    >
                      <div className={styles.bandRowTop}>
                        <span className={styles.bandRowName}>{name}</span>
                        {item.kind === 'cloud' ? (
                          <span
                            className={
                              item.band.myRole === 'owner'
                                ? styles.roleBadgeOwner
                                : styles.roleBadgeMember
                            }
                          >
                            {item.band.myRole === 'owner' ? 'オーナー' : 'メンバー'}
                          </span>
                        ) : (
                          <span className={styles.roleBadgeLocal}>ローカル</span>
                        )}
                      </div>
                      <div className={`${styles.bandRowMeta} tabular-nums`}>
                        {item.kind === 'cloud' ? (
                          <span>
                            <Users size={12} aria-hidden="true" /> {item.band.memberCount} 人
                          </span>
                        ) : (
                          <span>
                            <Folder size={12} aria-hidden="true" /> ローカルフォルダ
                          </span>
                        )}
                        <span>
                          <Music size={12} aria-hidden="true" /> {item.songCount} 曲
                        </span>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          {activeItem && (
            <section className={styles.detailPane} aria-label="バンド詳細管理">
              {activeItem.kind === 'cloud' ? (
                <>
                  <div className={styles.detailHeader}>
                    <div className={styles.detailTitleGroup}>
                      <div className={styles.detailTitleRow}>
                        <h2 className={styles.detailTitle}>{activeItem.band.name}</h2>
                        <span
                          className={
                            activeItem.band.myRole === 'owner'
                              ? styles.roleBadgeOwner
                              : styles.roleBadgeMember
                          }
                        >
                          {activeItem.band.myRole === 'owner' ? 'オーナー' : 'メンバー'}
                        </span>
                      </div>
                      <p className={styles.detailDescription}>
                        {activeItem.band.description || 'バンドの説明メモはまだ登録されていません。'}
                      </p>
                      <p className={`${styles.detailMeta} tabular-nums`}>
                        オーナー: @{activeItem.band.ownerUsername} · 作成{' '}
                        {formatDate(activeItem.band.createdAt)}
                      </p>
                    </div>

                    {activeItem.band.myRole === 'owner' && (
                      <div className={styles.detailHeaderActions}>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() => openEditModal(activeItem)}
                          disabled={isReadOnly}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          <span>編集</span>
                        </button>
                        <button
                          type="button"
                          className={styles.dangerBtn}
                          onClick={() => setDeleteTarget(activeItem)}
                          disabled={isReadOnly}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          <span>削除</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className={styles.projectJumpCard}>
                    <div className={styles.projectJumpCopy}>
                      <span className={styles.projectJumpLabel}>このバンドの曲</span>
                      <strong className={`${styles.projectJumpCount} tabular-nums`}>
                        {activeItem.songCount} 件のプロジェクト
                      </strong>
                    </div>
                    <Link
                      to={`/projects?band=${encodeURIComponent(activeItem.band.name)}`}
                      className={styles.primaryLink}
                      data-testid="goto-band-projects-link"
                    >
                      <span>このバンドのプロジェクトを見る</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>

                  <Suspense fallback={null}>
                    <BandReposSection bandId={activeItem.band.id} />
                  </Suspense>

                  <div className={styles.sectionBlock}>
                    <div className={styles.sectionHeader}>
                      <h3 className={styles.sectionTitle}>メンバー招待</h3>
                      {activeItem.band.myRole === 'owner' && (
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() => void handleIssueInvite(activeItem.band)}
                          disabled={inviteBusyBandId === activeItem.band.id}
                          data-testid="issue-band-invite-btn"
                        >
                          {inviteBusyBandId === activeItem.band.id ? (
                            <Loader2 size={14} aria-hidden="true" className={styles.spinIcon} />
                          ) : (
                            <Link2 size={14} aria-hidden="true" />
                          )}
                          <span>招待リンクを発行</span>
                        </button>
                      )}
                    </div>

                    {activeItem.band.myRole === 'owner' ? (
                      activeInvite ? (
                        <div className={styles.inviteBox}>
                          <div className={styles.inviteUrlRow}>
                            <textarea
                              rows={4}
                              readOnly
                              value={activeInvite.url}
                              className={styles.inviteUrlInput}
                              aria-label="バンド招待リンク"
                              onFocus={(e) => e.currentTarget.select()}
                              data-testid="band-invite-url-input"
                            />
                            <button
                              type="button"
                              className={styles.primaryBtn}
                              onClick={() =>
                                void handleCopyInvite(activeItem.band.id, activeInvite.url)
                              }
                            >
                              {copiedBandId === activeItem.band.id ? (
                                <Check size={15} aria-hidden="true" />
                              ) : (
                                <Copy size={15} aria-hidden="true" />
                              )}
                              <span>
                                {copiedBandId === activeItem.band.id ? 'コピー済' : 'コピー'}
                              </span>
                            </button>
                          </div>
                          <p className={`${styles.inviteExpiry} tabular-nums`}>
                            有効期限: {formatDateTime(activeInvite.expiresAt)}（7 日間有効）
                          </p>
                        </div>
                      ) : (
                        <p className={styles.mutedNote}>
                          招待リンクを発行してメンバーに共有すると、参加したメンバーへこのバンドの曲が自動共有されます。
                        </p>
                      )
                    ) : (
                      <p className={styles.mutedNote}>
                        メンバーの招待リンク発行はバンドオーナー（@{activeItem.band.ownerUsername}）のみ行えます。
                      </p>
                    )}
                  </div>

                  <div className={styles.sectionBlock}>
                    <div className={styles.sectionHeader}>
                      <h3 className={styles.sectionTitle}>
                        メンバー一覧（{activeItem.band.memberCount} 人）
                      </h3>
                    </div>

                    <ul className={styles.memberList}>
                      {activeItem.band.members.map((member) => {
                        const isBandOwner = member.userId === activeItem.band.ownerId
                        const isSelf = user?.id === member.userId
                        const canKick =
                          activeItem.band.myRole === 'owner' && !isBandOwner
                        const canLeave =
                          activeItem.band.myRole !== 'owner' && isSelf

                        return (
                          <li key={member.userId} className={styles.memberRow}>
                            <div className={styles.memberInfo}>
                              <span className={styles.memberName}>
                                {isBandOwner && (
                                  <Crown
                                    size={14}
                                    aria-hidden="true"
                                    className={styles.ownerCrown}
                                  />
                                )}
                                <span>@{member.username}</span>
                                {isSelf && <span className={styles.selfTag}>自分</span>}
                              </span>
                              <span className={`${styles.memberMeta} tabular-nums`}>
                                {isBandOwner ? 'オーナー' : 'メンバー'} · 参加{' '}
                                {formatDate(member.joinedAt)}
                              </span>
                            </div>

                            {canKick && (
                              <button
                                type="button"
                                className={styles.dangerMiniBtn}
                                onClick={() =>
                                  setMemberActionTarget({
                                    band: activeItem.band,
                                    member,
                                    isSelf: false,
                                  })
                                }
                              >
                                <UserMinus size={14} aria-hidden="true" />
                                <span>除名</span>
                              </button>
                            )}
                            {canLeave && (
                              <button
                                type="button"
                                className={styles.dangerMiniBtn}
                                onClick={() =>
                                  setMemberActionTarget({
                                    band: activeItem.band,
                                    member,
                                    isSelf: true,
                                  })
                                }
                              >
                                <LogOut size={14} aria-hidden="true" />
                                <span>退出</span>
                              </button>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                </>
              ) : (
                <>
                  <div className={styles.detailHeader}>
                    <div className={styles.detailTitleGroup}>
                      <div className={styles.detailTitleRow}>
                        <h2 className={styles.detailTitle}>{activeItem.name}</h2>
                        <span className={styles.roleBadgeLocal}>ローカルバンド</span>
                      </div>
                      <p className={styles.detailDescription}>
                        このブラウザ内に保存されているバンドフォルダです。
                      </p>
                    </div>

                    <div className={styles.detailHeaderActions}>
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        onClick={() => openEditModal(activeItem)}
                        disabled={isReadOnly}
                      >
                        <Pencil size={14} aria-hidden="true" />
                        <span>改名</span>
                      </button>
                      <button
                        type="button"
                        className={styles.dangerBtn}
                        onClick={() => setDeleteTarget(activeItem)}
                        disabled={isReadOnly}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>削除</span>
                      </button>
                    </div>
                  </div>

                  <div className={styles.projectJumpCard}>
                    <div className={styles.projectJumpCopy}>
                      <span className={styles.projectJumpLabel}>このバンドの曲</span>
                      <strong className={`${styles.projectJumpCount} tabular-nums`}>
                        {activeItem.songCount} 件のプロジェクト
                      </strong>
                    </div>
                    <Link
                      to={`/projects?band=${encodeURIComponent(activeItem.name)}`}
                      className={styles.primaryLink}
                      data-testid="goto-band-projects-link"
                    >
                      <span>このバンドのプロジェクトを見る</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>

                  <div className={styles.sectionBlock}>
                    <h3 className={styles.sectionTitle}>メンバー招待・クラウド共有</h3>
                    {user ? (
                      <div className={styles.promoteCard}>
                        <p className={styles.mutedNote}>
                          このローカルフォルダをクラウドバンドへ昇格すると、招待リンクでメンバーを招待し、紐付いた曲を自動共有できます。
                        </p>
                        <button
                          type="button"
                          className={styles.primaryBtn}
                          onClick={() => void handlePromoteLocalFolder(activeItem.name)}
                          disabled={promotingFolder === activeItem.name}
                          data-testid="promote-local-band-btn"
                        >
                          {promotingFolder === activeItem.name ? (
                            <Loader2 size={15} aria-hidden="true" className={styles.spinIcon} />
                          ) : (
                            <CloudUpload size={15} aria-hidden="true" />
                          )}
                          <span>クラウドバンドへ昇格して招待を有効化</span>
                        </button>
                      </div>
                    ) : (
                      <div className={styles.loginInviteCard}>
                        <p className={styles.mutedNote}>
                          ログインするとメンバーをバンドへ招待して曲を自動共有できます。
                        </p>
                        <button
                          type="button"
                          className={styles.primaryBtn}
                          onClick={openAuthModal}
                          data-testid="band-invite-login-btn"
                        >
                          <LogIn size={15} aria-hidden="true" />
                          <span>ログイン / 新規登録</span>
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>
          )}
        </div>
      )}

      {/* Create Band Modal */}
      <ModalFrame
        open={createOpen}
        title="バンドを作成"
        onClose={() => {
          if (!createBusy) setCreateOpen(false)
        }}
      >
        <form className={styles.modalForm} onSubmit={(e) => void handleCreateSubmit(e)}>
          <label className={styles.modalField}>
            <span className={styles.modalLabel}>バンド名（1〜40 文字）</span>
            <input
              type="text"
              value={createName}
              maxLength={MAX_BAND_NAME_LENGTH}
              onChange={(e) => {
                setCreateName(e.target.value)
                setCreateError(null)
              }}
              placeholder="例: Midnight Club / 軽音部 A バンド"
              className={styles.modalInput}
              autoFocus
              disabled={createBusy}
              data-testid="create-band-name-input"
            />
          </label>

          {user && (
            <label className={styles.modalField}>
              <span className={styles.modalLabel}>説明メモ（任意・200 文字まで）</span>
              <textarea
                value={createDescription}
                maxLength={MAX_BAND_DESCRIPTION_LENGTH}
                onChange={(e) => {
                  setCreateDescription(e.target.value)
                  setCreateError(null)
                }}
                placeholder="例: 学園祭ライブ用セットリスト・新曲デモ共有"
                className={styles.modalTextarea}
                rows={3}
                disabled={createBusy}
                data-testid="create-band-desc-input"
              />
            </label>
          )}

          {createError && (
            <p className={styles.modalError} role="alert">
              {createError}
            </p>
          )}

          <div className={styles.modalActions}>
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={createBusy}
              onClick={() => setCreateOpen(false)}
            >
              キャンセル
            </button>
            <button
              type="submit"
              className={styles.primaryBtn}
              disabled={createBusy}
              data-testid="create-band-submit-btn"
            >
              {createBusy ? (
                <Loader2 size={15} aria-hidden="true" className={styles.spinIcon} />
              ) : (
                <Plus size={15} aria-hidden="true" />
              )}
              <span>作成する</span>
            </button>
          </div>
        </form>
      </ModalFrame>

      {/* Edit Band Modal */}
      <ModalFrame
        open={editTarget !== null}
        title={editTarget?.kind === 'cloud' ? 'バンド情報を編集' : 'ローカルバンド名を変更'}
        onClose={() => {
          if (!editBusy) setEditTarget(null)
        }}
      >
        <form className={styles.modalForm} onSubmit={(e) => void handleEditSubmit(e)}>
          <label className={styles.modalField}>
            <span className={styles.modalLabel}>バンド名（1〜40 文字）</span>
            <input
              type="text"
              value={editName}
              maxLength={MAX_BAND_NAME_LENGTH}
              onChange={(e) => {
                setEditName(e.target.value)
                setEditError(null)
              }}
              className={styles.modalInput}
              autoFocus
              disabled={editBusy}
            />
          </label>

          {editTarget?.kind === 'cloud' && (
            <label className={styles.modalField}>
              <span className={styles.modalLabel}>説明メモ（任意・200 文字まで）</span>
              <textarea
                value={editDescription}
                maxLength={MAX_BAND_DESCRIPTION_LENGTH}
                onChange={(e) => {
                  setEditDescription(e.target.value)
                  setEditError(null)
                }}
                className={styles.modalTextarea}
                rows={3}
                disabled={editBusy}
              />
            </label>
          )}

          {editError && (
            <p className={styles.modalError} role="alert">
              {editError}
            </p>
          )}

          <div className={styles.modalActions}>
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={editBusy}
              onClick={() => setEditTarget(null)}
            >
              キャンセル
            </button>
            <button type="submit" className={styles.primaryBtn} disabled={editBusy}>
              <span>保存する</span>
            </button>
          </div>
        </form>
      </ModalFrame>

      {/* Delete Band Confirmation Modal */}
      <ModalFrame
        open={deleteTarget !== null}
        title="バンドを削除"
        onClose={() => {
          if (!deleteBusy) setDeleteTarget(null)
        }}
      >
        {deleteTarget && (
          <div className={styles.modalForm}>
            <p className={styles.dialogText}>
              「{deleteTarget.kind === 'cloud' ? deleteTarget.band.name : deleteTarget.name}」を削除しますか？
            </p>
            <p className={styles.dialogSubText}>
              バンドに紐付いている曲自体は削除されず、「未分類」になります。
              {deleteTarget.kind === 'cloud' &&
                ' メンバー一覧と発行済み招待リンクは削除されます。'}
            </p>
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={deleteBusy}
                onClick={() => setDeleteTarget(null)}
              >
                キャンセル
              </button>
              <button
                type="button"
                className={styles.dangerBtn}
                disabled={deleteBusy}
                onClick={() => void handleConfirmDelete()}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>削除する</span>
              </button>
            </div>
          </div>
        )}
      </ModalFrame>

      {/* Kick / Leave Band Confirmation Modal */}
      <ModalFrame
        open={memberActionTarget !== null}
        title={memberActionTarget?.isSelf ? 'バンドから退出' : 'メンバーを除名'}
        onClose={() => {
          if (!memberActionBusy) setMemberActionTarget(null)
        }}
      >
        {memberActionTarget && (
          <div className={styles.modalForm}>
            <p className={styles.dialogText}>
              {memberActionTarget.isSelf
                ? `「${memberActionTarget.band.name}」から退出しますか？`
                : `@${memberActionTarget.member.username} を「${memberActionTarget.band.name}」から除名しますか？`}
            </p>
            <p className={styles.dialogSubText}>
              {memberActionTarget.isSelf
                ? '退出すると、このバンドに共有されている他のメンバーの曲へアクセスできなくなります。'
                : '除名されたメンバーは、このバンドに共有されている曲へアクセスできなくなります。'}
            </p>
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={memberActionBusy}
                onClick={() => setMemberActionTarget(null)}
              >
                キャンセル
              </button>
              <button
                type="button"
                className={styles.dangerBtn}
                disabled={memberActionBusy}
                onClick={() => void handleConfirmMemberAction()}
              >
                <span>{memberActionTarget.isSelf ? '退出する' : '除名する'}</span>
              </button>
            </div>
          </div>
        )}
      </ModalFrame>

      {storageModalOpen && (
        <Suspense fallback={null}>
          <StorageManagerModal
            open={storageModalOpen}
            onClose={() => setStorageModalOpen(false)}
          />
        </Suspense>
      )}
    </main>
  )
}
