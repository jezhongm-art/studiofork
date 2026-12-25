import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  collectBandFolders,
  groupProjectsByBandFolder,
  isSeedDemoModified,
  MAX_FOLDER_NAME_LENGTH,
  MAX_PROJECT_TITLE_LENGTH,
  sanitizeFolderName,
  sanitizeProjectTitle,
} from '../src/domain/bandFolder.ts'
import { forkProject } from '../src/domain/fork.ts'
import { initialProjectsState, projectReducer } from '../src/domain/projectReducer.ts'
import {
  createBlankProject,
  createEmptyTrack,
  createSeedProjects,
} from '../src/domain/seedProjects.ts'
import {
  addBandFolder,
  BAND_FOLDERS_STORE_KEY,
  loadBandFolders,
  removeBandFolder,
  renameBandFolder,
} from '../src/storage/bandFolderStore.ts'
import { sanitizeProject } from '../src/storage/projectStore.ts'
import type { Project, StorageLike } from '../src/types/studio.ts'

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
    removeItem: (key: string) => {
      map.delete(key)
    },
  }
}

function makeProject(
  id: string,
  title: string,
  updatedAt: number,
  folderName?: string,
): Project {
  const base = createBlankProject(id, `${id}-t1`, updatedAt)
  return {
    ...base,
    title,
    ...(folderName !== undefined ? { folderName } : {}),
    updatedAt,
  }
}

describe('Phase 7C: Band folder domain & storage', () => {
  it('sanitizes folder names and project titles with trim, max length, and empty handling', () => {
    assert.equal(sanitizeFolderName(undefined), undefined)
    assert.equal(sanitizeFolderName(null), undefined)
    assert.equal(sanitizeFolderName(123), undefined)
    assert.equal(sanitizeFolderName('   '), undefined)
    assert.equal(sanitizeFolderName('  Midnight Club  '), 'Midnight Club')

    const longFolder = `  ${'A'.repeat(60)}  `
    const cleanFolder = sanitizeFolderName(longFolder)
    assert.equal(cleanFolder?.length, MAX_FOLDER_NAME_LENGTH)

    assert.equal(sanitizeProjectTitle('   '), null)
    assert.equal(sanitizeProjectTitle('  My Track  '), 'My Track')
    assert.equal(
      sanitizeProjectTitle('B'.repeat(120))?.length,
      MAX_PROJECT_TITLE_LENGTH,
    )
  })

  it('collects deduplicated sorted band folders and groups projects preserving empty bands and updatedAt desc', () => {
    const p1 = makeProject('p1', 'Song Old', 1_000, 'Alpha Band')
    const p2 = makeProject('p2', 'Song New', 5_000, 'Alpha Band')
    const p3 = makeProject('p3', 'Uncat 1', 2_000)
    const p4 = makeProject('p4', 'Uncat 2', 8_000, '   ')
    const p5 = makeProject('p5', 'Beta Song', 3_000, '  Beta Band  ')

    const folders = collectBandFolders(
      [p1, p2, p3, p4, p5],
      ['Empty Band', 'Alpha Band', '  ', 'Empty Band'],
    )
    assert.deepEqual(folders, ['Alpha Band', 'Beta Band', 'Empty Band'])

    const grouped = groupProjectsByBandFolder(
      [p1, p2, p3, p4, p5],
      ['Empty Band', 'Alpha Band'],
    )
    assert.equal(grouped.folders.length, 3)
    assert.deepEqual(
      grouped.folders.map((g) => g.folderName),
      ['Alpha Band', 'Beta Band', 'Empty Band'],
    )
    // Alpha Band sorted by updatedAt descending
    assert.deepEqual(
      grouped.folders[0].projects.map((p) => p.id),
      ['p2', 'p1'],
    )
    // Beta Band
    assert.deepEqual(
      grouped.folders[1].projects.map((p) => p.id),
      ['p5'],
    )
    // Empty Band retained with 0 projects
    assert.deepEqual(grouped.folders[2].projects, [])
    // Uncategorized sorted by updatedAt descending
    assert.deepEqual(
      grouped.uncategorized.map((p) => p.id),
      ['p4', 'p3'],
    )
  })

  it('persists, deletes, and renames empty band folders in bandFolderStore', () => {
    const storage = createMemoryStorage()
    assert.deepEqual(loadBandFolders(storage), [])

    addBandFolder('  Neon Trio  ', storage)
    addBandFolder('Acoustic Lab', storage)
    addBandFolder('Neon Trio', storage) // duplicate ignored
    assert.deepEqual(loadBandFolders(storage), ['Acoustic Lab', 'Neon Trio'])
    assert.ok(storage.getItem(BAND_FOLDERS_STORE_KEY))

    renameBandFolder('Neon Trio', 'Electric Trio', storage)
    assert.deepEqual(loadBandFolders(storage), ['Acoustic Lab', 'Electric Trio'])

    removeBandFolder('Acoustic Lab', storage)
    assert.deepEqual(loadBandFolders(storage), ['Electric Trio'])
  })

  it('detects direct edits on seed demos accurately', () => {
    const seeds = createSeedProjects(10_000)
    const demo = seeds['demo-midnight-groove']
    assert.equal(isSeedDemoModified(demo), false)

    const editedBpm: Project = { ...demo, bpm: 132 }
    assert.equal(isSeedDemoModified(editedBpm), true)

    const assignedFolder: Project = { ...demo, folderName: 'Live Set' }
    assert.equal(isSeedDemoModified(assignedFolder), true)
  })

  it('keeps seed demo unmodified after monitor ON->OFF toggle and sanitizeProject round-trip', () => {
    const seeds = createSeedProjects(10_000)
    const demo = seeds['demo-midnight-groove']
    const audioTrack = demo.tracks.find((track) => track.kind === 'audio')
    assert.ok(audioTrack)

    let state = projectReducer(initialProjectsState, {
      type: 'UPSERT_PROJECT',
      project: demo,
    })

    // Monitor ON -> modified
    state = projectReducer(state, {
      type: 'TOGGLE_MONITOR',
      projectId: demo.id,
      trackId: audioTrack.id,
      now: 10_100,
    })
    assert.equal(state.projects[demo.id].tracks.find((t) => t.id === audioTrack.id)?.monitorEnabled, true)
    assert.equal(isSeedDemoModified(state.projects[demo.id]), true)

    // Monitor OFF -> monitorEnabled key removed and unmodified again
    state = projectReducer(state, {
      type: 'TOGGLE_MONITOR',
      projectId: demo.id,
      trackId: audioTrack.id,
      now: 10_200,
    })
    const revertedTrack = state.projects[demo.id].tracks.find((t) => t.id === audioTrack.id)
    assert.ok(revertedTrack)
    assert.equal('monitorEnabled' in revertedTrack, false)
    assert.equal(isSeedDemoModified(state.projects[demo.id]), false)

    // Legacy monitorEnabled: false normalized in fingerprint and sanitizeProject round-trip
    const withExplicitFalse: Project = {
      ...state.projects[demo.id],
      tracks: state.projects[demo.id].tracks.map((t) =>
        t.id === audioTrack.id ? { ...t, monitorEnabled: false } : t,
      ),
    }
    assert.equal(isSeedDemoModified(withExplicitFalse), false)

    const roundTripped = sanitizeProject(JSON.parse(JSON.stringify(withExplicitFalse)))
    assert.ok(roundTripped)
    assert.equal(isSeedDemoModified(roundTripped), false)
  })

  it('strips folderName when forking a public project with folderName cleared', () => {
    const publicSrc = makeProject('pub-1', 'Shared Track', 2_000, 'Other Band')
    const forked = forkProject({ ...publicSrc, folderName: undefined }, 3_000)
    assert.equal(forked.folderName, undefined)
    assert.equal('folderName' in forked, false)
  })
})

describe('Phase 7C: Reducer actions, backward-compatible sanitizeProject & fork inheritance', () => {
  it('handles SET_PROJECT_FOLDER and RENAME_PROJECT actions cleanly', () => {
    const base = makeProject('proj-1', 'Draft 1', 1_000)
    let state = projectReducer(initialProjectsState, {
      type: 'UPSERT_PROJECT',
      project: base,
    })

    // Assign band folder
    state = projectReducer(state, {
      type: 'SET_PROJECT_FOLDER',
      projectId: 'proj-1',
      folderName: '  The Rockets  ',
      now: 2_000,
    })
    assert.equal(state.projects['proj-1'].folderName, 'The Rockets')
    assert.equal(state.projects['proj-1'].updatedAt, 2_000)

    // No-op when same folder is set
    const beforeNoop = state
    state = projectReducer(state, {
      type: 'SET_PROJECT_FOLDER',
      projectId: 'proj-1',
      folderName: 'The Rockets',
      now: 2_500,
    })
    assert.equal(state, beforeNoop)

    // Clear folder back to uncategorized (undefined)
    state = projectReducer(state, {
      type: 'SET_PROJECT_FOLDER',
      projectId: 'proj-1',
      folderName: '   ',
      now: 3_000,
    })
    assert.equal(state.projects['proj-1'].folderName, undefined)
    assert.equal('folderName' in state.projects['proj-1'], false)
    assert.equal(state.projects['proj-1'].updatedAt, 3_000)

    // Rename project (valid, trims & caps at 80 chars; empty is ignored)
    state = projectReducer(state, {
      type: 'RENAME_PROJECT',
      projectId: 'proj-1',
      title: '   ',
      now: 3_500,
    })
    assert.equal(state.projects['proj-1'].title, 'Draft 1')

    state = projectReducer(state, {
      type: 'RENAME_PROJECT',
      projectId: 'proj-1',
      title: '  Final Master Take  ',
      now: 4_000,
    })
    assert.equal(state.projects['proj-1'].title, 'Final Master Take')
    assert.equal(state.projects['proj-1'].updatedAt, 4_000)
  })

  it('sanitizes folderName in projectStore and remains 100% backward compatible with legacy projects', () => {
    const legacyRaw = makeProject('legacy-1', 'Old Song', 1_000)
    const sanitizedLegacy = sanitizeProject(legacyRaw)
    assert.ok(sanitizedLegacy)
    assert.equal(sanitizedLegacy.folderName, undefined)
    assert.equal('folderName' in sanitizedLegacy, false)

    const withDirtyFolder = {
      ...legacyRaw,
      folderName: `  ${'X'.repeat(55)}  `,
    }
    const sanitizedDirty = sanitizeProject(withDirtyFolder)
    assert.ok(sanitizedDirty)
    assert.equal(sanitizedDirty.folderName, 'X'.repeat(MAX_FOLDER_NAME_LENGTH))

    const withBlankFolder = {
      ...legacyRaw,
      folderName: '   ',
    }
    const sanitizedBlank = sanitizeProject(withBlankFolder)
    assert.ok(sanitizedBlank)
    assert.equal(sanitizedBlank.folderName, undefined)
  })

  it('inherits folderName and reflects 100% of edits (track add, BPM/timeSig change, clip split, step toggle) on forkProject', () => {
    const seeds = createSeedProjects(10_000)
    const demo = seeds['demo-midnight-groove']
    let state = projectReducer(initialProjectsState, {
      type: 'UPSERT_PROJECT',
      project: demo,
    })

    // 1. Assign folder & rename
    state = projectReducer(state, {
      type: 'SET_PROJECT_FOLDER',
      projectId: demo.id,
      folderName: 'Sunset Band',
      now: 11_000,
    })
    state = projectReducer(state, {
      type: 'RENAME_PROJECT',
      projectId: demo.id,
      title: 'Midnight Groove (Live Edit)',
      now: 11_100,
    })

    // 2. Change BPM and time signature
    state = projectReducer(state, {
      type: 'SET_BPM',
      projectId: demo.id,
      bpm: 134,
      now: 11_200,
    })
    state = projectReducer(state, {
      type: 'SET_TIME_SIGNATURE',
      projectId: demo.id,
      timeSignature: { numerator: 3, denominator: 4 },
      now: 11_300,
    })

    // 3. Add a new MIDI track
    const extraTrack = createEmptyTrack('track-added-lead', 'midi', 'Lead Synth')
    state = projectReducer(state, {
      type: 'ADD_TRACK',
      projectId: demo.id,
      track: extraTrack,
      now: 11_400,
    })

    // 4. Split an existing clip on the bass track
    const bassTrack = state.projects[demo.id].tracks.find((t) => t.id === 'seed-mg-track-bass')
    assert.ok(bassTrack)
    const originalBassClip = bassTrack.clips[0]
    state = projectReducer(state, {
      type: 'SPLIT_CLIP',
      projectId: demo.id,
      trackId: bassTrack.id,
      clipId: originalBassClip.id,
      splitTick: 1920,
      now: 11_500,
    })

    // 5. Toggle a drum step
    const drumTrack = state.projects[demo.id].tracks.find((t) => t.id === 'seed-mg-track-drum')
    assert.ok(drumTrack)
    const drumClip = drumTrack.clips[0]
    const prevStepVal = drumClip.pattern!.rows[0].steps[1]
    state = projectReducer(state, {
      type: 'TOGGLE_STEP',
      projectId: demo.id,
      trackId: drumTrack.id,
      clipId: drumClip.id,
      rowId: 'row-kick',
      stepIndex: 1,
      now: 11_600,
    })

    const editedSource = state.projects[demo.id]
    const forked = forkProject(editedSource, 12_000)

    // Verify all edits are 100% reflected in forked copy with fresh IDs
    assert.notEqual(forked.id, editedSource.id)
    assert.equal(forked.isSeedDemo, false)
    assert.equal(forked.title, 'Midnight Groove (Live Edit) (Fork)')
    assert.equal(forked.folderName, 'Sunset Band')
    assert.equal(forked.forkedFromId, editedSource.id)
    assert.equal(forked.bpm, 134)
    assert.deepEqual(forked.timeSignature, { numerator: 3, denominator: 4 })
    assert.equal(forked.tracks.length, editedSource.tracks.length)
    assert.equal(forked.tracks[forked.tracks.length - 1].name, 'Lead Synth')

    const forkedBassTrack = forked.tracks.find((t) => t.name === 'Analog Bass')
    assert.ok(forkedBassTrack)
    assert.equal(forkedBassTrack.clips.length, 2)
    assert.equal(forkedBassTrack.clips[0].durationTicks, 1920)
    assert.equal(forkedBassTrack.clips[1].startTick, 1920)
    assert.notEqual(forkedBassTrack.id, bassTrack.id)
    assert.notEqual(forkedBassTrack.clips[0].id, editedSource.tracks[1].clips[0].id)

    const forkedDrumTrack = forked.tracks.find((t) => t.name === 'Drum Kit 909')
    assert.ok(forkedDrumTrack)
    assert.equal(forkedDrumTrack.clips[0].pattern?.stepsPerBar, 12)
    assert.equal(forkedDrumTrack.clips[0].pattern?.rows[0].steps[1], !prevStepVal)
  })
})
