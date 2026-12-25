import { useCallback, useSyncExternalStore } from 'react'
import {
  addBandFolder,
  getBandFoldersSnapshot,
  removeBandFolder,
  subscribeBandFolders,
} from '../storage/bandFolderStore.ts'

export function useBandFolders() {
  const savedFolders = useSyncExternalStore(
    subscribeBandFolders,
    getBandFoldersSnapshot,
    getBandFoldersSnapshot,
  )

  const createFolder = useCallback((name: string) => addBandFolder(name), [])
  const deleteFolder = useCallback((name: string) => removeBandFolder(name), [])

  return {
    savedFolders,
    createFolder,
    deleteFolder,
  }
}
