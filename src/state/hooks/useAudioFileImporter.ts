import {
  useCallback,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from 'react'
import {
  AudioFileImportError,
  buildImportedAudioClipMeta,
  decodeAudioFileForImport,
} from '../../audio/audioFileImport.ts'
import type { createWebAudioEngine } from '../../audio/webAudioEngine.ts'
import { createEmptyTrack } from '../../domain/seedProjects.ts'
import { createId } from '../../domain/uuid.ts'
import type { getAssetStore } from '../../storage/assetStore.ts'
import type {
  AssetPeaksResult,
  AudioTransportPort,
  Clip,
  Project,
  RecordingAssetRecord,
  StudioUiState,
  Tick,
  Track,
} from '../../types/studio.ts'
import type { ProjectsContextValue } from '../projectsContext.ts'

export function formatFlushErrorNotice(
  errorCode?: 'quota' | 'security' | 'readonly' | 'unknown',
): string {
  switch (errorCode) {
    case 'quota':
      return '保存容量上限に達したため、録音クリップのメタデータ保存を中止しました（音声データも自動削除済み）。'
    case 'security':
      return 'ブラウザ設定によりローカル保存が制限されているため、録音を確定できませんでした。'
    case 'readonly':
      return '読み取り専用モードのため、録音を保存できませんでした。'
    default:
      return '録音データの確定保存に失敗したため、一時音声データを破棄しました。'
  }
}

export interface UseAudioFileImporterParams {
  readonly audioEngine: ReturnType<typeof createWebAudioEngine>['audioEngine']
  readonly transport: AudioTransportPort
  readonly assetStore: ReturnType<typeof getAssetStore>
  readonly projectRef: RefObject<Project>
  readonly isReadOnlyRef: RefObject<boolean>
  readonly sessionGenRef: RefObject<number>
  readonly commitRecordingAndFlush: ProjectsContextValue['commitRecordingAndFlush']
  readonly setPeaksMap: Dispatch<SetStateAction<Readonly<Record<string, AssetPeaksResult>>>>
  readonly setUi: Dispatch<SetStateAction<StudioUiState>>
}

export function useAudioFileImporter({
  audioEngine,
  transport,
  assetStore,
  projectRef,
  isReadOnlyRef,
  sessionGenRef,
  commitRecordingAndFlush,
  setPeaksMap,
  setUi,
}: UseAudioFileImporterParams) {
  return useCallback(
    async (
      files: readonly File[],
      options?: {
        readonly targetTrackId?: string | null
        readonly startTick?: Tick
        readonly preferredTrackName?: string
      },
    ): Promise<{ readonly importedCount: number; readonly failedCount: number }> => {
      if (files.length === 0) {
        return { importedCount: 0, failedCount: 0 }
      }
      if (isReadOnlyRef.current) {
        setUi((prev) => ({
          ...prev,
          notice: '読み取り専用モードのため音声ファイルをインポートできません。',
        }))
        return { importedCount: 0, failedCount: files.length }
      }
      if (transport.getSnapshot().isInputLocked) {
        setUi((prev) => ({
          ...prev,
          notice: '録音中は音声ファイルをインポートできません。',
        }))
        return { importedCount: 0, failedCount: files.length }
      }

      const myGen = sessionGenRef.current
      const targetProjectId = projectRef.current.id
      const isStale = () =>
        myGen !== sessionGenRef.current || projectRef.current.id !== targetProjectId

      let decodeCtx = audioEngine.getAudioContext()
      let tempCtx: AudioContext | null = null
      if (!decodeCtx) {
        await audioEngine.resumeAudio()
        if (isStale()) {
          return { importedCount: 0, failedCount: files.length }
        }
        decodeCtx = audioEngine.getAudioContext()
      }
      if (!decodeCtx) {
        const AudioCtx =
          globalThis.AudioContext ??
          (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (typeof AudioCtx === 'function') {
          tempCtx = new AudioCtx()
          decodeCtx = tempCtx
        }
      }
      if (!decodeCtx) {
        setUi((prev) => ({
          ...prev,
          notice: 'Web Audio API が利用できないため音声ファイルをデコードできませんでした。',
        }))
        return { importedCount: 0, failedCount: files.length }
      }

      const currentProject = projectRef.current
      const startTick = options?.startTick ?? transport.getCurrentTick()
      const requestedTrack = options?.targetTrackId
        ? currentProject.tracks.find((track) => track.id === options.targetTrackId) ?? null
        : null
      const placeDirectlyOnAudioTrack =
        files.length === 1 && requestedTrack !== null && requestedTrack.kind === 'audio'

      const pendingAssetIds: string[] = []
      const peaksByAsset: Record<string, AssetPeaksResult> = {}
      const commitEntries: {
        readonly trackId: string
        readonly clip: Clip
        readonly newTrackIfMissing?: Track
      }[] = []
      const errors: string[] = []

      const cleanupPendingAssets = async () => {
        for (const assetId of pendingAssetIds) {
          try {
            await assetStore.deleteRecording?.(assetId)
          } catch {
            // ignore compensation delete failure
          }
        }
      }

      try {
        for (const file of files) {
          if (isStale()) {
            await cleanupPendingAssets()
            return { importedCount: 0, failedCount: files.length }
          }

          let decoded
          try {
            decoded = await decodeAudioFileForImport(file, decodeCtx)
          } catch (error) {
            errors.push(
              error instanceof AudioFileImportError
                ? error.message
                : `「${file.name}」の読み込みに失敗しました。`,
            )
            continue
          }

          if (isStale()) {
            await cleanupPendingAssets()
            return { importedCount: 0, failedCount: files.length }
          }

          const assetId = `asset:rec:${createId()}`
          assetStore.markPendingAsset?.(assetId)
          pendingAssetIds.push(assetId)

          const record: RecordingAssetRecord = {
            assetId,
            wavBlob: decoded.wavBlob,
            peaks: decoded.peaks,
            durationSec: decoded.durationSec,
            sampleRate: decoded.sampleRate,
            byteLength: decoded.byteLength,
            createdAt: Date.now(),
          }

          try {
            await assetStore.putRecording?.(record)
          } catch (error) {
            const code =
              error && typeof error === 'object' && 'code' in error
                ? String((error as { code: unknown }).code)
                : 'unknown'
            errors.push(
              code === 'quota'
                ? 'ブラウザの保存容量上限に達したため音声を保存できませんでした。'
                : `「${file.name}」の保存（IndexedDB）に失敗しました。`,
            )
            continue
          }

          if (isStale()) {
            await cleanupPendingAssets()
            return { importedCount: 0, failedCount: files.length }
          }

          const clip = buildImportedAudioClipMeta({
            clipId: createId(),
            assetId,
            fileName: file.name,
            startTick,
            durationSec: decoded.durationSec,
            bpm: currentProject.bpm,
          })

          if (placeDirectlyOnAudioTrack && requestedTrack) {
            commitEntries.push({ trackId: requestedTrack.id, clip })
          } else {
            const preferredName =
              files.length === 1 && options?.preferredTrackName?.trim()
                ? options.preferredTrackName.trim()
                : decoded.clipName
            const newTrack = createEmptyTrack(createId(), 'audio', preferredName)
            commitEntries.push({
              trackId: newTrack.id,
              clip,
              newTrackIfMissing: newTrack,
            })
          }

          peaksByAsset[assetId] = { status: 'ready', peaks: decoded.peaks }
        }

        if (isStale()) {
          await cleanupPendingAssets()
          return { importedCount: 0, failedCount: files.length }
        }

        if (commitEntries.length === 0) {
          setUi((prev) => ({
            ...prev,
            notice: errors[0] ?? '音声ファイルをインポートできませんでした。',
          }))
          return { importedCount: 0, failedCount: files.length }
        }

        const flushResult = await commitRecordingAndFlush(targetProjectId, commitEntries)
        if (!flushResult.ok) {
          await cleanupPendingAssets()
          if (!isStale()) {
            setUi((prev) => ({
              ...prev,
              notice: formatFlushErrorNotice(flushResult.errorCode),
            }))
          }
          return { importedCount: 0, failedCount: files.length }
        }

        if (isStale()) {
          return { importedCount: commitEntries.length, failedCount: errors.length }
        }

        setPeaksMap((prev) => ({ ...prev, ...peaksByAsset }))
        const lastEntry = commitEntries[commitEntries.length - 1]
        const successMsg =
          commitEntries.length === 1
            ? `「${commitEntries[0].clip.name}」をタイムラインに追加しました`
            : `${commitEntries.length} 件の音声ファイルをタイムラインに追加しました`
        const combinedNotice =
          errors.length > 0 ? `${successMsg}（${errors.length} 件失敗: ${errors[0]}）` : successMsg

        setUi((prev) => ({
          ...prev,
          selectedTrackId: lastEntry.trackId,
          selectedClipId: lastEntry.clip.id,
          notice: combinedNotice,
        }))

        return { importedCount: commitEntries.length, failedCount: errors.length }
      } catch (error) {
        console.warn('[import]', {
          event: 'import-audio-failed',
          error: String(error),
        })
        await cleanupPendingAssets()
        if (!isStale()) {
          setUi((prev) => ({
            ...prev,
            notice: '音声ファイルのインポート中にエラーが発生しました。',
          }))
        }
        return { importedCount: 0, failedCount: files.length }
      } finally {
        for (const assetId of pendingAssetIds) {
          assetStore.unmarkPendingAsset?.(assetId)
        }
        if (tempCtx) {
          void tempCtx.close().catch(() => {
            // ignore close error
          })
        }
      }
    },
    [
      audioEngine,
      transport,
      assetStore,
      projectRef,
      isReadOnlyRef,
      sessionGenRef,
      commitRecordingAndFlush,
      setPeaksMap,
      setUi,
    ],
  )
}
