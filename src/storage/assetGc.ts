import type { Project, RecordingAssetMeta } from '../types/studio.ts'

export const DEFAULT_GC_GRACE_MS = 120_000 as const
export const REC_ASSET_PREFIX = 'asset:rec:' as const

/**
 * Collect every non-null Clip.assetId referenced across all projects (including forks).
 */
export function collectReferencedAssetIds(projects: Record<string, Project>): Set<string> {
  const referenced = new Set<string>()
  for (const project of Object.values(projects)) {
    for (const track of project.tracks) {
      for (const clip of track.clips) {
        if (clip.assetId) {
          referenced.add(clip.assetId)
        }
      }
    }
  }
  return referenced
}

/**
 * Select orphan recording assets eligible for Mark-and-Sweep GC.
 * Only `asset:rec:*` records that are unreferenced, not pending write/commit, and older than `graceMs` are returned.
 */
export function selectOrphanRecAssets(
  records: readonly RecordingAssetMeta[],
  referencedIds: ReadonlySet<string>,
  pendingAssetIds: ReadonlySet<string>,
  now: number,
  graceMs: number = DEFAULT_GC_GRACE_MS,
): string[] {
  const safeGrace = Math.max(0, Number.isFinite(graceMs) ? graceMs : DEFAULT_GC_GRACE_MS)
  const candidates: string[] = []
  for (const record of records) {
    if (!record.assetId.startsWith(REC_ASSET_PREFIX)) {
      continue
    }
    if (referencedIds.has(record.assetId)) {
      continue
    }
    if (pendingAssetIds.has(record.assetId)) {
      continue
    }
    if (!Number.isFinite(record.createdAt) || now - record.createdAt < safeGrace) {
      continue
    }
    candidates.push(record.assetId)
  }
  return candidates
}
