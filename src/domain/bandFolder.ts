import type { Project } from '../types/studio.ts'
import { sanitizeBandId } from './band.ts'
import { createSeedProjects } from './seedProjects.ts'

export const MAX_FOLDER_NAME_LENGTH = 40 as const
export const MAX_PROJECT_TITLE_LENGTH = 80 as const

export interface BandFolderGroup {
  readonly folderName: string
  readonly projects: readonly Project[]
}

export interface GroupedBandProjects {
  readonly folders: readonly BandFolderGroup[]
  readonly uncategorized: readonly Project[]
}

/**
 * Normalizes a band/folder name: trims whitespace, caps at 40 chars,
 * and returns undefined for empty or non-string values.
 */
export function sanitizeFolderName(raw: unknown): string | undefined {
  if (typeof raw !== 'string') {
    return undefined
  }
  const trimmed = raw.trim().slice(0, MAX_FOLDER_NAME_LENGTH).trim()
  return trimmed.length > 0 ? trimmed : undefined
}

/**
 * Normalizes a project title: trims whitespace and caps at 80 chars.
 * Returns null if the resulting title is empty.
 */
export function sanitizeProjectTitle(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null
  }
  const trimmed = raw.trim().slice(0, MAX_PROJECT_TITLE_LENGTH).trim()
  return trimmed.length > 0 ? trimmed : null
}

/**
 * Collects unique, sorted band folder names from both projects and saved empty folders.
 */
export function collectBandFolders(
  projects: readonly Project[],
  savedFolders: readonly string[],
): readonly string[] {
  const unique = new Set<string>()
  for (const name of savedFolders) {
    const clean = sanitizeFolderName(name)
    if (clean) {
      unique.add(clean)
    }
  }
  for (const project of projects) {
    const clean = sanitizeFolderName(project.folderName)
    if (clean) {
      unique.add(clean)
    }
  }
  return Array.from(unique).sort((a, b) => a.localeCompare(b, 'ja'))
}

function sortByUpdatedDesc(a: Project, b: Project): number {
  if (b.updatedAt !== a.updatedAt) {
    return b.updatedAt - a.updatedAt
  }
  return a.id.localeCompare(b.id)
}

/**
 * Groups projects by band folder (preserving empty saved folders) plus uncategorized,
 * each sorted by latest updatedAt descending.
 */
export function groupProjectsByBandFolder(
  projects: readonly Project[],
  savedFolders: readonly string[],
): GroupedBandProjects {
  const folderNames = collectBandFolders(projects, savedFolders)
  const buckets = new Map<string, Project[]>()
  for (const folder of folderNames) {
    buckets.set(folder, [])
  }
  const uncategorized: Project[] = []

  const sortedProjects = [...projects].sort(sortByUpdatedDesc)
  for (const project of sortedProjects) {
    const folder = sanitizeFolderName(project.folderName)
    if (folder) {
      const list = buckets.get(folder)
      if (list) {
        list.push(project)
      } else {
        buckets.set(folder, [project])
      }
    } else {
      uncategorized.push(project)
    }
  }

  return {
    folders: folderNames.map((folderName) => ({
      folderName,
      projects: buckets.get(folderName) ?? [],
    })),
    uncategorized,
  }
}

let canonicalSeedFingerprints: ReadonlyMap<string, string> | null = null

function projectContentFingerprint(project: Project): string {
  return JSON.stringify({
    title: project.title,
    bandId: sanitizeBandId(project.bandId) ?? null,
    folderName: sanitizeFolderName(project.folderName) ?? null,
    bpm: project.bpm,
    timeSignature: project.timeSignature,
    loop: project.loop,
    tracks: project.tracks.map((track) => ({
      ...track,
      monitorEnabled: track.monitorEnabled === true,
    })),
    mastering: project.mastering ?? null,
  })
}

function getCanonicalSeedFingerprints(): ReadonlyMap<string, string> {
  if (!canonicalSeedFingerprints) {
    const seeds = createSeedProjects(0)
    const map = new Map<string, string>()
    for (const [id, seed] of Object.entries(seeds)) {
      map.set(id, projectContentFingerprint(seed))
    }
    canonicalSeedFingerprints = map
  }
  return canonicalSeedFingerprints
}

/**
 * Returns true if a seed demo has been directly modified (title, BPM, time signature,
 * folder assignment, loop, tracks, clips, or mastering) compared to its initial canonical state.
 */
export function isSeedDemoModified(project: Project): boolean {
  if (!project.isSeedDemo) {
    return false
  }
  const canonical = getCanonicalSeedFingerprints().get(project.id)
  if (!canonical) {
    return true
  }
  return projectContentFingerprint(project) !== canonical
}
