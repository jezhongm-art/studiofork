import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  DEFAULT_CLOUD_CHUNK_BYTES,
  mergeCloudProjects,
  shouldSkipAutoPushForUser,
  sliceBlobToChunkRanges,
  validatePassword,
  validateUsername,
  type CloudProjectRecord,
} from '../src/domain/cloudSync.ts'
import { initialProjectsState, projectReducer } from '../src/domain/projectReducer.ts'
import { createBlankProject } from '../src/domain/seedProjects.ts'
import type { Project } from '../src/types/studio.ts'

function makeProject(
  id: string,
  title: string,
  updatedAt: number,
  isSeedDemo: boolean = false,
): Project {
  const base = createBlankProject(id, `${id}-track-1`, updatedAt)
  return {
    ...base,
    title,
    isSeedDemo,
    createdAt: updatedAt - 1000,
    updatedAt,
  }
}

function makeCloudRecord(project: Project): CloudProjectRecord {
  return {
    id: project.id,
    title: project.title,
    bpm: project.bpm,
    updatedAt: project.updatedAt,
    isPublic: false,
    allowFork: true,
    version: 1,
    payload: project,
  }
}

describe('M3 Phase 3B cloud auth validation', () => {
  it('validates usernames (3..24 chars, alphanumeric, _, -)', () => {
    assert.deepEqual(validateUsername('abc'), { ok: true, value: 'abc' })
    assert.deepEqual(validateUsername('  Studio_User-01  '), {
      ok: true,
      value: 'Studio_User-01',
    })
    assert.equal(validateUsername('ab').ok, false)
    assert.equal(validateUsername('a'.repeat(25)).ok, false)
    assert.equal(validateUsername('bad user').ok, false)
    assert.equal(validateUsername('user@example').ok, false)
    assert.equal(validateUsername(123).ok, false)
  })

  it('validates passwords (8..128 chars)', () => {
    assert.deepEqual(validatePassword('12345678'), { ok: true, value: '12345678' })
    assert.equal(validatePassword('a'.repeat(128)).ok, true)
    assert.equal(validatePassword('1234567').ok, false)
    assert.equal(validatePassword('a'.repeat(129)).ok, false)
    assert.equal(validatePassword(null).ok, false)
  })
})

describe('M3 Phase 3B chunk range slicing', () => {
  it('returns empty array for zero or negative lengths', () => {
    assert.deepEqual(sliceBlobToChunkRanges(0), [])
    assert.deepEqual(sliceBlobToChunkRanges(-10), [])
    assert.deepEqual(sliceBlobToChunkRanges(Number.NaN), [])
  })

  it('slices exact and remainder byte lengths into 512 KiB chunks', () => {
    const exact = sliceBlobToChunkRanges(DEFAULT_CLOUD_CHUNK_BYTES)
    assert.equal(exact.length, 1)
    assert.deepEqual(exact[0], {
      index: 0,
      start: 0,
      end: DEFAULT_CLOUD_CHUNK_BYTES,
      size: DEFAULT_CLOUD_CHUNK_BYTES,
    })

    const multi = sliceBlobToChunkRanges(DEFAULT_CLOUD_CHUNK_BYTES * 2 + 123)
    assert.equal(multi.length, 3)
    assert.deepEqual(multi[0], {
      index: 0,
      start: 0,
      end: DEFAULT_CLOUD_CHUNK_BYTES,
      size: DEFAULT_CLOUD_CHUNK_BYTES,
    })
    assert.deepEqual(multi[1], {
      index: 1,
      start: DEFAULT_CLOUD_CHUNK_BYTES,
      end: DEFAULT_CLOUD_CHUNK_BYTES * 2,
      size: DEFAULT_CLOUD_CHUNK_BYTES,
    })
    assert.deepEqual(multi[2], {
      index: 2,
      start: DEFAULT_CLOUD_CHUNK_BYTES * 2,
      end: DEFAULT_CLOUD_CHUNK_BYTES * 2 + 123,
      size: 123,
    })
  })
})

describe('M3 Phase 3B LWW cloud project merge', () => {
  it('merges newer remote projects, queues newer local projects, and skips seed demos', () => {
    const localSeed = makeProject('demo-1', 'Seed Demo', 1000, true)
    const localOnly = makeProject('local-only', 'My Local Song', 2000, false)
    const localNewer = makeProject('shared-a', 'Local Newer', 5000, false)
    const localOlder = makeProject('shared-b', 'Local Older', 3000, false)

    const remoteOlderForA = makeProject('shared-a', 'Remote Older', 4000, false)
    const remoteNewerForB = makeProject('shared-b', 'Remote Newer', 6000, false)
    const remoteOnly = makeProject('remote-only', 'From Mobile', 7000, false)

    const local: Record<string, Project> = {
      [localSeed.id]: localSeed,
      [localOnly.id]: localOnly,
      [localNewer.id]: localNewer,
      [localOlder.id]: localOlder,
    }

    const remote: CloudProjectRecord[] = [
      makeCloudRecord(remoteOlderForA),
      makeCloudRecord(remoteNewerForB),
      makeCloudRecord(remoteOnly),
      // Corrupted remote payload should be safely ignored
      {
        id: 'corrupt-id',
        title: 'Broken',
        bpm: 120,
        updatedAt: 9999,
        isPublic: false,
        allowFork: true,
        version: 1,
        payload: { invalid: true },
      },
    ]

    const result = mergeCloudProjects(local, remote)

    assert.equal(result.remoteChanged, true)
    assert.equal(result.merged['shared-a'].title, 'Local Newer')
    assert.equal(result.merged['shared-b'].title, 'Remote Newer')
    assert.equal(result.merged['remote-only'].title, 'From Mobile')
    assert.equal(result.merged['corrupt-id'], undefined)

    const pushedIds = result.toPush.map((p) => p.id).sort()
    assert.deepEqual(pushedIds, ['local-only', 'shared-a'])
  })

  it('updates state via MERGE_CLOUD_PROJECTS reducer action', () => {
    const p1 = makeProject('p1', 'Local', 1000)
    const p2 = makeProject('p2', 'Remote', 2000)
    const hydratedState = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: { [p1.id]: p1 },
      loadStatus: 'ok',
    })

    const next = projectReducer(hydratedState, {
      type: 'MERGE_CLOUD_PROJECTS',
      projects: { [p1.id]: p1, [p2.id]: p2 },
    })

    assert.equal(next.hydrated, true)
    assert.equal(next.loadStatus, 'ok')
    assert.deepEqual(Object.keys(next.projects).sort(), ['p1', 'p2'])
  })

  it('skips foreign-account cached projects and 403-forbidden projects on auto-push while allowing band-shared and new local projects', () => {
    const cloudOwnerByProjectId = {
      'user-a-private': 'user-a',
      'user-a-band-shared': 'user-a',
      'user-b-own': 'user-b',
    }
    const accessibleRemoteProjectIds = new Set(['user-a-band-shared', 'user-b-own'])
    const forbiddenProjectIds = new Set(['explicit-403'])

    const opts = {
      cloudOwnerByProjectId,
      accessibleRemoteProjectIds,
      forbiddenProjectIds,
    }

    // Foreign private cache not in User B's remote list -> skip
    assert.equal(shouldSkipAutoPushForUser('user-a-private', 'user-b', opts), true)
    // Shared band song returned in User B's remote list -> allow push
    assert.equal(shouldSkipAutoPushForUser('user-a-band-shared', 'user-b', opts), false)
    // User B's own song -> allow push
    assert.equal(shouldSkipAutoPushForUser('user-b-own', 'user-b', opts), false)
    // Brand-new offline song with no recorded cloud owner -> allow push
    assert.equal(shouldSkipAutoPushForUser('new-offline-song', 'user-b', opts), false)
    // Project that previously returned 403 -> skip infinite retry
    assert.equal(shouldSkipAutoPushForUser('explicit-403', 'user-b', opts), true)
  })
})
