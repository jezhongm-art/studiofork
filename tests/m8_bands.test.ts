import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import {
  BAND_INVITE_TTL_MS,
  buildBandInviteUrl,
  isValidBandInviteToken,
  MAX_BAND_DESCRIPTION_LENGTH,
  MAX_BAND_NAME_LENGTH,
  sanitizeBandId,
  validateBandDescription,
  validateBandName,
} from '../src/domain/band.ts'
import { isSeedDemoModified } from '../src/domain/bandFolder.ts'
import { forkProject } from '../src/domain/fork.ts'
import { AMP_MODEL_PROFILES } from '../src/domain/fxExtended.ts'
import { initialProjectsState, projectReducer } from '../src/domain/projectReducer.ts'
import { createBlankProject, createSeedProjects } from '../src/domain/seedProjects.ts'
import { sanitizeProject } from '../src/storage/projectStore.ts'
import type { Project } from '../src/types/studio.ts'

function makeProject(
  id: string,
  title: string,
  updatedAt: number,
  extra?: { readonly bandId?: string; readonly folderName?: string },
): Project {
  const base = createBlankProject(id, `${id}-t1`, updatedAt)
  return {
    ...base,
    title,
    ...(extra?.bandId !== undefined ? { bandId: extra.bandId } : {}),
    ...(extra?.folderName !== undefined ? { folderName: extra.folderName } : {}),
    updatedAt,
  }
}

describe('M8: Band domain validation, URL generation, amp label & project bandId', () => {
  it('validates band names (1..40 chars) and descriptions (0..200 chars)', () => {
    assert.equal(validateBandName('').ok, false)
    assert.equal(validateBandName('   ').ok, false)
    assert.equal(validateBandName(123).ok, false)
    assert.equal(validateBandName('A'.repeat(MAX_BAND_NAME_LENGTH + 1)).ok, false)

    const validName = validateBandName('  Neon Groove  ')
    assert.equal(validName.ok, true)
    if (validName.ok) {
      assert.equal(validName.value, 'Neon Groove')
    }

    const exactName = validateBandName('B'.repeat(MAX_BAND_NAME_LENGTH))
    assert.equal(exactName.ok, true)

    assert.deepEqual(validateBandDescription(undefined), { ok: true, value: '' })
    assert.deepEqual(validateBandDescription(null), { ok: true, value: '' })
    assert.deepEqual(validateBandDescription('  週末スタジオ練習用  '), {
      ok: true,
      value: '週末スタジオ練習用',
    })
    assert.equal(
      validateBandDescription('C'.repeat(MAX_BAND_DESCRIPTION_LENGTH)).ok,
      true,
    )
    assert.equal(
      validateBandDescription('C'.repeat(MAX_BAND_DESCRIPTION_LENGTH + 1)).ok,
      false,
    )
    assert.equal(validateBandDescription(42).ok, false)
  })

  it('validates band IDs, invite tokens, TTL, and invite URLs', () => {
    assert.equal(BAND_INVITE_TTL_MS, 7 * 24 * 60 * 60 * 1000)

    assert.equal(sanitizeBandId('band_01-abc'), 'band_01-abc')
    assert.equal(sanitizeBandId('  band-123  '), 'band-123')
    assert.equal(sanitizeBandId('a'), undefined)
    assert.equal(sanitizeBandId('bad/id'), undefined)
    assert.equal(sanitizeBandId(''), undefined)
    assert.equal(sanitizeBandId(null), undefined)

    const validToken = 'a1b2c3d4'.repeat(8)
    assert.equal(isValidBandInviteToken(validToken), true)
    assert.equal(isValidBandInviteToken('short'), false)
    assert.equal(isValidBandInviteToken('G'.repeat(64)), false)
    assert.equal(isValidBandInviteToken(null), false)

    assert.equal(
      buildBandInviteUrl('https://studiofork.example.com/', validToken),
      `https://studiofork.example.com/band-invite/${validToken}`,
    )
    assert.equal(
      buildBandInviteUrl('http://localhost:8787', validToken),
      `http://localhost:8787/band-invite/${validToken}`,
    )
  })

  it('uses English-only Mesa Boogie amp label with no katakana anywhere in amp presets', () => {
    assert.equal(AMP_MODEL_PROFILES.mesa_boogie.label, 'Mesa Boogie')
    for (const profile of Object.values(AMP_MODEL_PROFILES)) {
      assert.equal(profile.label.includes('メサブギー'), false)
    }
    const fxPresetsSource = readFileSync(
      new URL('../src/components/studio/dock/fxPresets.ts', import.meta.url),
      'utf8',
    )
    assert.equal(fxPresetsSource.includes('メサブギー'), false)
    assert.equal(fxPresetsSource.includes("label: 'Mesa Boogie'"), true)
  })

  it('sanitizes bandId in projectStore and strips bandId & folderName on public fork', () => {
    const legacy = makeProject('p-legacy', 'Legacy', 1_000)
    const sanitizedLegacy = sanitizeProject(legacy)
    assert.ok(sanitizedLegacy)
    assert.equal('bandId' in sanitizedLegacy, false)

    const withValidBand = makeProject('p-band', 'Band Song', 2_000, {
      bandId: 'band-uuid-1234',
      folderName: 'The Rockets',
    })
    const sanitizedValid = sanitizeProject(withValidBand)
    assert.ok(sanitizedValid)
    assert.equal(sanitizedValid.bandId, 'band-uuid-1234')
    assert.equal(sanitizedValid.folderName, 'The Rockets')

    const withBadBand = makeProject('p-bad', 'Bad Band', 2_000, {
      bandId: 'invalid/band/id!',
      folderName: 'The Rockets',
    })
    const sanitizedBad = sanitizeProject(withBadBand)
    assert.ok(sanitizedBad)
    assert.equal('bandId' in sanitizedBad, false)
    assert.equal(sanitizedBad.folderName, 'The Rockets')

    // Normal fork inherits both bandId and folderName
    const normalFork = forkProject(withValidBand, 3_000)
    assert.equal(normalFork.bandId, 'band-uuid-1234')
    assert.equal(normalFork.folderName, 'The Rockets')

    // Public fork strips both bandId and folderName
    const publicFork = forkProject(
      { ...withValidBand, bandId: undefined, folderName: undefined },
      3_100,
    )
    assert.equal('bandId' in publicFork, false)
    assert.equal('folderName' in publicFork, false)
  })

  it('keeps bandId and folderName consistent in SET_PROJECT_FOLDER reducer actions', () => {
    const base = makeProject('p1', 'Track 1', 1_000)
    let state = projectReducer(initialProjectsState, {
      type: 'UPSERT_PROJECT',
      project: base,
    })

    // Assign cloud band
    state = projectReducer(state, {
      type: 'SET_PROJECT_FOLDER',
      projectId: 'p1',
      bandId: 'band-alpha-1',
      folderName: 'Alpha Band',
      now: 2_000,
    })
    assert.equal(state.projects.p1.bandId, 'band-alpha-1')
    assert.equal(state.projects.p1.folderName, 'Alpha Band')

    // Changing to local-only folder clears stale bandId
    state = projectReducer(state, {
      type: 'SET_PROJECT_FOLDER',
      projectId: 'p1',
      folderName: 'Local Band',
      now: 3_000,
    })
    assert.equal('bandId' in state.projects.p1, false)
    assert.equal(state.projects.p1.folderName, 'Local Band')

    // Promoting local folder to cloud band sets bandId even when folderName is unchanged
    state = projectReducer(state, {
      type: 'SET_PROJECT_FOLDER',
      projectId: 'p1',
      bandId: 'band-local-promoted',
      folderName: 'Local Band',
      now: 4_000,
    })
    assert.equal(state.projects.p1.bandId, 'band-local-promoted')
    assert.equal(state.projects.p1.folderName, 'Local Band')

    // Clearing folder clears bandId too
    state = projectReducer(state, {
      type: 'SET_PROJECT_FOLDER',
      projectId: 'p1',
      folderName: undefined,
      now: 5_000,
    })
    assert.equal('bandId' in state.projects.p1, false)
    assert.equal('folderName' in state.projects.p1, false)

    // Seed demo modification detection catches bandId assignment
    const seed = createSeedProjects(10_000)['demo-midnight-groove']
    assert.equal(isSeedDemoModified(seed), false)
    assert.equal(isSeedDemoModified({ ...seed, bandId: 'band-1' }), true)
  })
})
