import assert from 'node:assert/strict'
import test from 'node:test'
import { forkProject } from '../src/domain/fork.ts'
import {
  clampAbSwitchTick,
  clampUnitRatio,
  computeAbProgressPercent,
  computeSongDiff,
  isValidPrVerdict,
  mergeSongProjects,
  resolveAbSeekTick,
  validateBranchName,
  validateCommitMessage,
  validatePrDescription,
  validatePrReviewBody,
  validatePrTitle,
} from '../src/domain/songGit.ts'
import { sanitizeProject } from '../src/storage/projectStore.ts'
import type { Project, Track } from '../src/types/studio.ts'

function makeTrack(overrides: Partial<Track> = {}): Track {
  return {
    id: overrides.id ?? 'trk-1',
    name: overrides.name ?? 'Drums',
    kind: overrides.kind ?? 'drum',
    color: overrides.color ?? '#f59e0b',
    volume: overrides.volume ?? 0.85,
    pan: overrides.pan ?? 0,
    muted: overrides.muted ?? false,
    solo: overrides.solo ?? false,
    armed: overrides.armed ?? false,
    fx: overrides.fx ?? { fxEnabled: false, autoPitchEnabled: false },
    ...(overrides.automation ? { automation: overrides.automation } : {}),
    clips: overrides.clips ?? [
      {
        id: 'clip-1',
        kind: 'pattern',
        name: 'Beat 1',
        startTick: 0,
        durationTicks: 1920,
        assetId: null,
      },
    ],
  }
}

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: overrides.id ?? 'proj-main',
    title: overrides.title ?? 'Midnight Groove',
    bandId: overrides.bandId ?? 'band-1',
    folderName: overrides.folderName ?? 'The Forks',
    gitRepoId: overrides.gitRepoId ?? 'proj-main',
    gitBranchName: overrides.gitBranchName ?? 'main',
    bpm: overrides.bpm ?? 120,
    timeSignature: overrides.timeSignature ?? { numerator: 4, denominator: 4 },
    loop: overrides.loop ?? { enabled: false, startTick: 0, endTick: 7680 },
    tracks: overrides.tracks ?? [
      makeTrack({ id: 'trk-drums', name: 'Drums', kind: 'drum' }),
      makeTrack({
        id: 'trk-bass',
        name: 'Bass',
        kind: 'midi',
        clips: [
          {
            id: 'clip-bass',
            kind: 'midi',
            name: 'Bassline',
            startTick: 0,
            durationTicks: 1920,
            assetId: null,
            notes: [{ id: 'n1', startTick: 0, durationTicks: 480, pitch: 40, velocity: 0.8 }],
          },
        ],
      }),
    ],
    ...(overrides.mastering ? { mastering: overrides.mastering } : {}),
    isSeedDemo: false,
    forkedFromId: null,
    forkedFromTitle: null,
    forkedAt: null,
    createdAt: overrides.createdAt ?? 1000,
    updatedAt: overrides.updatedAt ?? 2000,
  }
}

test('M10 songGit validators enforce branch, commit, and PR bounds', () => {
  assert.deepEqual(validateBranchName('feat/guitar-solo'), {
    ok: true,
    value: 'feat/guitar-solo',
  })
  assert.deepEqual(validateBranchName('  v1.2_mix-final  '), {
    ok: true,
    value: 'v1.2_mix-final',
  })
  assert.equal(validateBranchName('').ok, false)
  assert.equal(validateBranchName('a'.repeat(49)).ok, false)
  assert.equal(validateBranchName('/leading').ok, false)
  assert.equal(validateBranchName('trailing/').ok, false)
  assert.equal(validateBranchName('bad..branch').ok, false)
  assert.equal(validateBranchName('bad//branch').ok, false)
  assert.equal(validateBranchName('bad\x00branch').ok, false)
  assert.equal(validateBranchName('space branch').ok, false)

  assert.deepEqual(validateCommitMessage('  Add solo take 2  '), {
    ok: true,
    value: 'Add solo take 2',
  })
  assert.equal(validateCommitMessage('   ').ok, false)
  assert.equal(validateCommitMessage('x'.repeat(161)).ok, false)

  assert.deepEqual(validatePrTitle('Add guitar solo'), { ok: true, value: 'Add guitar solo' })
  assert.equal(validatePrTitle('').ok, false)
  assert.equal(validatePrTitle('t'.repeat(101)).ok, false)

  assert.deepEqual(validatePrDescription(undefined), { ok: true, value: '' })
  assert.equal(validatePrDescription('d'.repeat(601)).ok, false)

  assert.deepEqual(validatePrReviewBody('LGTM'), { ok: true, value: 'LGTM' })
  assert.equal(validatePrReviewBody('r'.repeat(601)).ok, false)

  assert.equal(isValidPrVerdict('approve'), true)
  assert.equal(isValidPrVerdict('comment'), true)
  assert.equal(isValidPrVerdict('request_changes'), true)
  assert.equal(isValidPrVerdict('reject'), false)
})

test('M10 computeSongDiff detects added, removed, modified tracks and meta changes', () => {
  const base = makeProject({
    bpm: 120,
    timeSignature: { numerator: 4, denominator: 4 },
    tracks: [
      makeTrack({ id: 'trk-drums', name: 'Drums', kind: 'drum' }),
      makeTrack({ id: 'trk-bass', name: 'Bass', kind: 'midi', volume: 0.8 }),
      makeTrack({ id: 'trk-old-synth', name: 'Old Synth', kind: 'midi' }),
    ],
  })

  const head = makeProject({
    id: 'proj-feat',
    title: 'Midnight Groove v2',
    bpm: 128,
    timeSignature: { numerator: 3, denominator: 4 },
    mastering: {
      enabled: true,
      preset: 'streaming',
      eqLowDb: 1,
      eqMidDb: 0,
      eqHighDb: 1.5,
      compThresholdDb: -12,
      compRatio: 3,
      saturationDrive: 15,
      makeupGainDb: 2,
      ceilingDb: -1,
    },
    tracks: [
      // Unchanged
      makeTrack({ id: 'trk-drums', name: 'Drums', kind: 'drum' }),
      // Modified across rename, mix, fx, clips, automation
      makeTrack({
        id: 'trk-bass',
        name: 'Funk Bass',
        kind: 'midi',
        volume: 0.92,
        fx: { fxEnabled: true, autoPitchEnabled: false },
        automation: {
          volume: { enabled: true, points: [{ id: 'p1', tick: 0, value: 0.9 }] },
        },
        clips: [
          {
            id: 'clip-bass-2',
            kind: 'midi',
            name: 'New Bassline',
            startTick: 0,
            durationTicks: 3840,
            assetId: null,
          },
        ],
      }),
      // Added
      makeTrack({
        id: 'trk-guitar',
        name: 'Lead Guitar',
        kind: 'audio',
        clips: [
          {
            id: 'clip-gtr',
            kind: 'audio',
            name: 'Solo Take 1',
            startTick: 1920,
            durationTicks: 3840,
            assetId: 'asset:rec:solo001',
          },
        ],
      }),
    ],
  })

  const diff = computeSongDiff(base, head)
  assert.deepEqual(diff.bpmChanged, { from: 120, to: 128 })
  assert.deepEqual(diff.timeSignatureChanged, {
    from: { numerator: 4, denominator: 4 },
    to: { numerator: 3, denominator: 4 },
  })
  assert.equal(diff.masteringChanged, true)
  assert.deepEqual(diff.titleChanged, { from: 'Midnight Groove', to: 'Midnight Groove v2' })
  assert.equal(diff.unchangedCount, 1)
  assert.deepEqual(diff.added, [
    { trackId: 'trk-guitar', name: 'Lead Guitar', kind: 'audio', clipCount: 1 },
  ])
  assert.deepEqual(diff.removed, [
    { trackId: 'trk-old-synth', name: 'Old Synth', kind: 'midi', clipCount: 1 },
  ])
  assert.equal(diff.modified.length, 1)
  assert.equal(diff.modified[0].trackId, 'trk-bass')
  assert.equal(diff.modified[0].previousName, 'Bass')
  assert.deepEqual(diff.modified[0].changes, ['rename', 'clips', 'fx', 'mix', 'automation'])
})

test('M10 mergeSongProjects cherry-pick preserves unselected target tracks 100% intact', () => {
  const originalDrums = makeTrack({ id: 'trk-drums', name: 'Drums (Main)', volume: 0.77 })
  const originalBass = makeTrack({ id: 'trk-bass', name: 'Bass (Main)', volume: 0.65 })
  const target = makeProject({
    id: 'proj-main',
    bandId: 'band-1',
    folderName: 'The Forks',
    gitRepoId: 'proj-main',
    gitBranchName: 'main',
    bpm: 120,
    createdAt: 1000,
    tracks: [originalDrums, originalBass],
  })

  const source = makeProject({
    id: 'proj-branch-guitar',
    gitRepoId: 'proj-main',
    gitBranchName: 'feat/guitar-solo',
    bpm: 132,
    tracks: [
      makeTrack({ id: 'trk-drums', name: 'Drums (Branch Edited)', volume: 0.4 }),
      makeTrack({ id: 'trk-bass', name: 'Bass (Branch Edited)', volume: 0.9 }),
      makeTrack({
        id: 'trk-guitar',
        name: 'Lead Guitar',
        kind: 'audio',
        clips: [
          {
            id: 'clip-gtr',
            kind: 'audio',
            name: 'Solo',
            startTick: 0,
            durationTicks: 3840,
            assetId: 'asset:rec:gtrsolo1',
          },
        ],
      }),
    ],
  })

  const merged = mergeSongProjects(target, source, {
    mode: 'cherry-pick',
    selectedTrackIds: ['trk-guitar'],
    applyMeta: false,
    now: 5000,
  })

  assert.equal(merged.id, 'proj-main')
  assert.equal(merged.bandId, 'band-1')
  assert.equal(merged.folderName, 'The Forks')
  assert.equal(merged.gitRepoId, 'proj-main')
  assert.equal(merged.gitBranchName, 'main')
  assert.equal(merged.createdAt, 1000)
  assert.equal(merged.updatedAt, 5000)
  assert.equal(merged.bpm, 120)
  assert.equal(merged.tracks.length, 3)
  // Unselected tracks remain untouched
  assert.deepEqual(merged.tracks[0], originalDrums)
  assert.deepEqual(merged.tracks[1], originalBass)
  // Selected new track appended
  assert.equal(merged.tracks[2].id, 'trk-guitar')
  assert.equal(merged.tracks[2].clips[0].assetId, 'asset:rec:gtrsolo1')

  // Full merge replaces tracks and meta while preserving target identity
  const fullMerged = mergeSongProjects(target, source, {
    mode: 'full',
    now: 6000,
  })
  assert.equal(fullMerged.id, 'proj-main')
  assert.equal(fullMerged.gitBranchName, 'main')
  assert.equal(fullMerged.bpm, 132)
  assert.equal(fullMerged.tracks[0].name, 'Drums (Branch Edited)')
  assert.equal(fullMerged.tracks.length, 3)
})

test('M10 sanitizeProject preserves git metadata and forkProject excludes it', () => {
  const project = makeProject({
    gitRepoId: 'repo-123',
    gitBranchName: 'feat/chorus',
  })
  const sanitized = sanitizeProject(project)
  assert.ok(sanitized)
  assert.equal(sanitized.gitRepoId, 'repo-123')
  assert.equal(sanitized.gitBranchName, 'feat/chorus')

  const forked = forkProject(sanitized, 9999)
  assert.equal(forked.gitRepoId, undefined)
  assert.equal(forked.gitBranchName, undefined)
})

interface MockGitHandlers {
  readonly handleListBandRepos: (
    bandId: string,
    user: { readonly id: string; readonly username: string },
    env: { readonly DB: unknown },
  ) => Promise<Response>
  readonly handleCreatePr: (
    repoId: string,
    user: { readonly id: string; readonly username: string },
    request: Request,
    env: { readonly DB: unknown },
  ) => Promise<Response>
  readonly handleGetPrDetail: (
    repoId: string,
    prId: string,
    user: { readonly id: string; readonly username: string },
    env: { readonly DB: unknown },
  ) => Promise<Response>
  readonly handleMergePr: (
    repoId: string,
    prId: string,
    user: { readonly id: string; readonly username: string },
    request: Request,
    env: { readonly DB: unknown },
  ) => Promise<Response>
}

async function loadGitHandlers(): Promise<MockGitHandlers> {
  const url = new URL('../worker/routes/git.ts', import.meta.url).href
  return (await import(url)) as MockGitHandlers
}

function makeMockEnv(
  handler: (sql: string, args: unknown[]) => {
    readonly first?: unknown
    readonly all?: unknown[]
    readonly changes?: number
  },
) {
  const queries: string[] = []
  const db = {
    prepare(sql: string) {
      let args: unknown[] = []
      const stmt = {
        bind(...nextArgs: unknown[]) {
          args = nextArgs
          return stmt
        },
        async first() {
          queries.push(sql)
          return handler(sql, args).first ?? null
        },
        async all() {
          queries.push(sql)
          return { results: handler(sql, args).all ?? [] }
        },
        async run() {
          queries.push(sql)
          const res = handler(sql, args)
          return { success: true, meta: { changes: res.changes ?? 1 } }
        },
      }
      return stmt
    },
    async batch(stmts: readonly { run: () => Promise<unknown> }[]) {
      const results = []
      for (const stmt of stmts) {
        results.push(await stmt.run())
      }
      return results
    },
  }
  return { env: { DB: db }, queries }
}

test('M10 handleMergePr returns 409 on concurrent second merge without duplicate commit', async () => {
  const { handleMergePr } = await loadGitHandlers()
  const baseProj = makeProject({ id: 'repo-main', gitRepoId: 'repo-main', gitBranchName: 'main' })
  const featProj = makeProject({
    id: 'repo-feat',
    gitRepoId: 'repo-main',
    gitBranchName: 'feat/solo',
    bpm: 128,
  })
  let prStatus = 'open'
  let version = 1
  let mergeCommitCount = 0

  const { env } = makeMockEnv((sql, args) => {
    if (sql.includes('AS my_role')) {
      return {
        first: {
          owner_id: 'u1',
          owner_username: 'alice',
          version,
          updated_at: 2000,
          my_role: 'owner',
        },
      }
    }
    if (sql.includes('FROM projects') && sql.includes('deleted_at IS NULL')) {
      const id = String(args[0])
      if (id === 'repo-feat') return { first: { payload_json: JSON.stringify(featProj) } }
      return {
        first: {
          id: 'repo-main',
          owner_id: 'u1',
          band_id: 'band-1',
          title: baseProj.title,
          bpm: baseProj.bpm,
          updated_at: 2000,
          version,
          payload_json: JSON.stringify(baseProj),
          git_repo_id: 'repo-main',
          git_branch_name: 'main',
        },
      }
    }
    if (sql.includes('FROM band_members')) {
      return { first: { found: 1 } }
    }
    if (sql.includes('FROM song_pull_requests pr')) {
      return {
        first: {
          id: 'pr-1',
          pr_number: 1,
          repo_project_id: 'repo-main',
          source_branch: 'feat/solo',
          target_branch: 'main',
          title: 'Add solo',
          description: '',
          status: prStatus,
          author_id: 'u1',
          author_username: 'alice',
          merged_by: null,
          merged_by_username: null,
          merge_commit_id: null,
          review_count: 0,
          approve_count: 0,
          created_at: 1000,
          updated_at: 1000,
          merged_at: null,
        },
      }
    }
    if (sql.includes('FROM song_branches')) {
      const branchName = String(args[1])
      return {
        first: {
          id: branchName === 'main' ? 'br-main' : 'br-feat',
          name: branchName,
          head_commit_id: 'c0',
          working_project_id: branchName === 'main' ? 'repo-main' : 'repo-feat',
        },
      }
    }
    if (sql.includes("UPDATE song_pull_requests") && sql.includes("status = 'merged'")) {
      if (prStatus !== 'open') return { changes: 0 }
      prStatus = 'merged'
      return { changes: 1 }
    }
    if (sql.includes('UPDATE projects') && sql.includes('AND version = ?')) {
      if (Number(args[6]) !== version) return { changes: 0 }
      version = Number(args[3])
      return { changes: 1 }
    }
    if (sql.includes('INSERT INTO song_commits')) {
      mergeCommitCount += 1
      return { changes: 1 }
    }
    return { changes: 1 }
  })

  const user = { id: 'u1', username: 'alice' }
  const makeReq = () =>
    new Request('http://127.0.0.1/api/repos/repo-main/prs/pr-1/merge', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ mode: 'full' }),
    })

  const [res1, res2] = await Promise.all([
    handleMergePr('repo-main', 'pr-1', user, makeReq(), env),
    handleMergePr('repo-main', 'pr-1', user, makeReq(), env),
  ])

  const statuses = [res1.status, res2.status].sort((a, b) => a - b)
  assert.deepEqual(statuses, [200, 409])
  assert.equal(mergeCommitCount, 1)
})

test('M10 handleCreatePr retries once on UNIQUE pr_number collision', async () => {
  const { handleCreatePr } = await loadGitHandlers()
  const baseProj = makeProject({ id: 'repo-main', gitRepoId: 'repo-main', gitBranchName: 'main' })
  const featProj = makeProject({ id: 'repo-feat', gitRepoId: 'repo-main', gitBranchName: 'feat/solo' })
  let maxNumReads = 0
  let insertAttempts = 0
  let insertedPrNumber = 0

  const { env } = makeMockEnv((sql, args) => {
    if (sql.includes('AS my_role')) {
      return {
        first: {
          owner_id: 'u1',
          owner_username: 'alice',
          version: 1,
          updated_at: 2000,
          my_role: 'owner',
        },
      }
    }
    if (sql.includes('FROM projects') && sql.includes('deleted_at IS NULL')) {
      const id = String(args[0])
      if (id === 'repo-feat') return { first: { payload_json: JSON.stringify(featProj) } }
      return {
        first: {
          id: 'repo-main',
          owner_id: 'u1',
          band_id: 'band-1',
          title: baseProj.title,
          bpm: baseProj.bpm,
          updated_at: 2000,
          version: 1,
          payload_json: JSON.stringify(baseProj),
          git_repo_id: 'repo-main',
          git_branch_name: 'main',
        },
      }
    }
    if (sql.includes('FROM song_branches') && sql.includes('is_default = 1')) {
      return { first: { id: 'br-main' } }
    }
    if (sql.includes('FROM song_branches')) {
      const branchName = String(args[1])
      return {
        first: {
          working_project_id: branchName === 'main' ? 'repo-main' : 'repo-feat',
          head_commit_id: 'c0',
        },
      }
    }
    if (sql.includes('MAX(pr_number)')) {
      maxNumReads += 1
      return { first: { next_num: maxNumReads === 1 ? 1 : 2 } }
    }
    if (sql.includes('INSERT INTO song_pull_requests')) {
      insertAttempts += 1
      if (insertAttempts === 1) {
        throw new Error('D1_ERROR: UNIQUE constraint failed: song_pull_requests.repo_project_id, song_pull_requests.pr_number')
      }
      insertedPrNumber = Number(args[1])
      return { changes: 1 }
    }
    return {}
  })

  const req = new Request('http://127.0.0.1/api/repos/repo-main/prs', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      sourceBranch: 'feat/solo',
      targetBranch: 'main',
      title: 'Retry PR',
    }),
  })
  const res = await handleCreatePr('repo-main', { id: 'u1', username: 'alice' }, req, env)
  assert.equal(res.status, 201)
  assert.equal(insertAttempts, 2)
  assert.equal(insertedPrNumber, 2)
  const payload = (await res.json()) as { pullRequest: { prNumber: number } }
  assert.equal(payload.pullRequest.prNumber, 2)
})

test('M10 handleListBandRepos aggregates multiple repos in at most 4 data queries', async () => {
  const { handleListBandRepos } = await loadGitHandlers()
  const { env, queries } = makeMockEnv((sql) => {
    if (sql.includes('FROM band_members')) {
      return { first: { found: 1 } }
    }
    if (sql.includes('FROM projects') && sql.includes('ORDER BY updated_at DESC')) {
      return {
        all: [
          { id: 'repo-1', title: 'Song A', bpm: 120, updated_at: 2000 },
          { id: 'repo-2', title: 'Song B', bpm: 140, updated_at: 1000 },
        ],
      }
    }
    if (sql.includes('FROM song_branches b')) {
      return {
        all: [
          { repo_project_id: 'repo-1', name: 'main', is_default: 1, head_commit_id: 'c1', working_project_id: 'repo-1', updated_at: 2000 },
          { repo_project_id: 'repo-1', name: 'feat/solo', is_default: 0, head_commit_id: 'c2', working_project_id: 'repo-1-feat', updated_at: 2100 },
          { repo_project_id: 'repo-2', name: 'main', is_default: 1, head_commit_id: 'c3', working_project_id: 'repo-2', updated_at: 1000 },
        ],
      }
    }
    if (sql.includes('FROM song_pull_requests pr')) {
      return {
        all: [{ repo_project_id: 'repo-1', cnt: 2 }],
      }
    }
    if (sql.includes('FROM song_commits c')) {
      return {
        all: [
          { id: 'c2', repo_project_id: 'repo-1', branch_name: 'feat/solo', parent_commit_id: 'c1', message: 'Add solo', author_id: 'u1', author_username: 'alice', created_at: 2100 },
        ],
      }
    }
    return {}
  })

  const res = await handleListBandRepos('band-1', { id: 'u1', username: 'alice' }, env)
  assert.equal(res.status, 200)
  // 1 membership check + at most 4 data queries (repos + branches + open PRs + latest commits)
  const dataQueries = queries.filter((sql) => !sql.includes('FROM band_members'))
  assert.equal(dataQueries.length, 4)

  const body = (await res.json()) as {
    repos: Array<{
      repoProjectId: string
      branchCount: number
      openPrCount: number
      latestCommit: { message: string } | null
    }>
  }
  assert.equal(body.repos.length, 2)
  assert.equal(body.repos[0].repoProjectId, 'repo-1')
  assert.equal(body.repos[0].branchCount, 2)
  assert.equal(body.repos[0].openPrCount, 2)
  assert.equal(body.repos[0].latestCommit?.message, 'Add solo')
  assert.equal(body.repos[1].repoProjectId, 'repo-2')
  assert.equal(body.repos[1].branchCount, 1)
  assert.equal(body.repos[1].openPrCount, 0)
  assert.equal(body.repos[1].latestCommit, null)
})

test('M10 handleGetPrDetail includes baseProject and headProject snapshots', async () => {
  const { handleGetPrDetail } = await loadGitHandlers()
  const baseProj = makeProject({
    id: 'repo-main',
    gitRepoId: 'repo-main',
    gitBranchName: 'main',
    bpm: 120,
  })
  const headProj = makeProject({
    id: 'repo-feat',
    gitRepoId: 'repo-main',
    gitBranchName: 'chorus-guitar-v2',
    bpm: 126,
  })

  const { env } = makeMockEnv((sql, args) => {
    if (sql.includes('AS my_role')) {
      return {
        first: {
          owner_id: 'u1',
          owner_username: 'alice',
          version: 1,
          updated_at: 2000,
          my_role: 'owner',
        },
      }
    }
    if (sql.includes('FROM projects') && sql.includes('deleted_at IS NULL')) {
      const id = String(args[0])
      if (id === 'repo-feat') return { first: { payload_json: JSON.stringify(headProj) } }
      return {
        first: {
          id: 'repo-main',
          owner_id: 'u1',
          band_id: 'band-1',
          title: baseProj.title,
          bpm: baseProj.bpm,
          updated_at: 2000,
          version: 1,
          payload_json: JSON.stringify(baseProj),
          git_repo_id: 'repo-main',
          git_branch_name: 'main',
        },
      }
    }
    if (sql.includes('FROM song_pull_requests pr')) {
      return {
        first: {
          id: 'pr-ab-1',
          pr_number: 3,
          repo_project_id: 'repo-main',
          source_branch: 'chorus-guitar-v2',
          target_branch: 'main',
          title: 'サビギター追加',
          description: 'A/Bテスト用',
          status: 'open',
          author_id: 'u1',
          author_username: 'alice',
          merged_by: null,
          merged_by_username: null,
          merge_commit_id: null,
          review_count: 0,
          approve_count: 0,
          created_at: 1000,
          updated_at: 1000,
          merged_at: null,
        },
      }
    }
    if (sql.includes('FROM song_branches')) {
      const branchName = String(args[1])
      return {
        first: {
          working_project_id: branchName === 'main' ? 'repo-main' : 'repo-feat',
          head_commit_id: 'c0',
        },
      }
    }
    if (sql.includes('FROM song_pr_reviews')) {
      return { all: [] }
    }
    return {}
  })

  const res = await handleGetPrDetail('repo-main', 'pr-ab-1', { id: 'u1', username: 'alice' }, env)
  assert.equal(res.status, 200)
  const payload = (await res.json()) as {
    pullRequest: { prNumber: number }
    diff: { bpmChanged: { from: number; to: number } | null }
    baseProject?: { id: string; bpm: number }
    headProject?: { id: string; bpm: number }
  }
  assert.equal(payload.pullRequest.prNumber, 3)
  assert.deepEqual(payload.diff.bpmChanged, { from: 120, to: 126 })
  assert.equal(payload.baseProject?.id, 'repo-main')
  assert.equal(payload.baseProject?.bpm, 120)
  assert.equal(payload.headProject?.id, 'repo-feat')
  assert.equal(payload.headProject?.bpm, 126)
})

test('PR A/B preview helpers clamp switch ticks, ratios, and progress percentages safely', () => {
  assert.equal(clampUnitRatio(-0.5), 0)
  assert.equal(clampUnitRatio(0.42), 0.42)
  assert.equal(clampUnitRatio(1.8), 1)
  assert.equal(clampUnitRatio(Number.NaN), 0)
  assert.equal(clampUnitRatio(Number.POSITIVE_INFINITY), 0)

  assert.equal(clampAbSwitchTick(1920, 7680), 1920)
  assert.equal(clampAbSwitchTick(9000, 3840), 3839)
  assert.equal(clampAbSwitchTick(-100, 3840), 0)
  assert.equal(clampAbSwitchTick(Number.NaN, 3840), 0)
  assert.equal(clampAbSwitchTick(50, 0), 0)

  assert.equal(resolveAbSeekTick(0.5, 7680), 3840)
  assert.equal(resolveAbSeekTick(2, 7680), 7680)
  assert.equal(resolveAbSeekTick(-1, 7680), 0)

  assert.equal(computeAbProgressPercent(1920, 7680), 25)
  assert.equal(computeAbProgressPercent(9999, 7680), 100)
  assert.equal(computeAbProgressPercent(-10, 7680), 0)
  assert.equal(computeAbProgressPercent(Number.NaN, 7680), 0)
})
