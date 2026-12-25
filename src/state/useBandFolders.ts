import { useCallback, useSyncExternalStore } from 'react'
import {
  addBandFolder,
  getBandFoldersSnapshot,
  removeBandFolder,
  renameBandFolder,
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
  const renameFolder = useCallback(
    (oldName: string, newName: string) => renameBandFolder(oldName, newName),
    [],
  )

  return {
    savedFolders,
    createFolder,
    deleteFolder,
    renameFolder,
  }
}
