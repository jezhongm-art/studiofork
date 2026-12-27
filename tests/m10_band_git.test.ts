import assert from 'node:assert/strict'
import test from 'node:test'
import { forkProject } from '../src/domain/fork.ts'
import {
  computeSongDiff,
  isValidPrVerdict,
  mergeSongProjects,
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
