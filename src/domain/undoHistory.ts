import type { Project } from '../types/studio.ts'

export const MAX_UNDO_STEPS = 30 as const

export interface ProjectUndoEntry {
  readonly past: readonly Project[]
  readonly future: readonly Project[]
}

export type UndoHistoryMap = Readonly<Record<string, ProjectUndoEntry>>

export const EMPTY_UNDO_HISTORY: UndoHistoryMap = {}

export function pushUndoSnapshot(
  history: UndoHistoryMap,
  projectId: string,
  previousProject: Project,
  maxSteps: number = MAX_UNDO_STEPS,
): UndoHistoryMap {
  const limit = Math.max(1, Math.floor(maxSteps))
  const existing = history[projectId]
  const nextPast = existing ? [...existing.past, previousProject] : [previousProject]
  const trimmedPast = nextPast.length > limit ? nextPast.slice(nextPast.length - limit) : nextPast
  return {
    ...history,
    [projectId]: {
      past: trimmedPast,
      future: [],
    },
  }
}

export function popUndo(
  history: UndoHistoryMap,
  projectId: string,
  currentProject: Project,
  maxSteps: number = MAX_UNDO_STEPS,
): { readonly history: UndoHistoryMap; readonly restored: Project | null } {
  const existing = history[projectId]
  if (!existing || existing.past.length === 0) {
    return { history, restored: null }
  }
  const limit = Math.max(1, Math.floor(maxSteps))
  const restored = existing.past[existing.past.length - 1]
  const nextPast = existing.past.slice(0, -1)
  const nextFutureRaw = [...existing.future, currentProject]
  const nextFuture =
    nextFutureRaw.length > limit
      ? nextFutureRaw.slice(nextFutureRaw.length - limit)
      : nextFutureRaw
  return {
    history: {
      ...history,
      [projectId]: {
        past: nextPast,
        future: nextFuture,
      },
    },
    restored,
  }
}

export function popRedo(
  history: UndoHistoryMap,
  projectId: string,
  currentProject: Project,
  maxSteps: number = MAX_UNDO_STEPS,
): { readonly history: UndoHistoryMap; readonly restored: Project | null } {
  const existing = history[projectId]
  if (!existing || existing.future.length === 0) {
    return { history, restored: null }
  }
  const limit = Math.max(1, Math.floor(maxSteps))
  const restored = existing.future[existing.future.length - 1]
  const nextFuture = existing.future.slice(0, -1)
  const nextPastRaw = [...existing.past, currentProject]
  const nextPast =
    nextPastRaw.length > limit ? nextPastRaw.slice(nextPastRaw.length - limit) : nextPastRaw
  return {
    history: {
      ...history,
      [projectId]: {
        past: nextPast,
        future: nextFuture,
      },
    },
    restored,
  }
}

export function clearProjectUndoHistory(
  history: UndoHistoryMap,
  projectId: string,
): UndoHistoryMap {
  if (!(projectId in history)) {
    return history
  }
  const next = { ...history }
  delete next[projectId]
  return next
}

export function canUndoProject(history: UndoHistoryMap, projectId: string): boolean {
  return (history[projectId]?.past.length ?? 0) > 0
}

export function canRedoProject(history: UndoHistoryMap, projectId: string): boolean {
  return (history[projectId]?.future.length ?? 0) > 0
}
