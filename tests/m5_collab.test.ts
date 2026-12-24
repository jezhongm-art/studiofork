import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  buildInviteUrl,
  detectVersionConflict,
  isValidInviteToken,
  MAX_COMMENT_BODY_CHARS,
  sanitizeCommentTick,
  shouldPollCollabProject,
  summarizeProjectForFeed,
  validateCommentBody,
} from '../src/domain/collab.ts'
import { MAX_PROJECT_TICKS } from '../src/types/studio.ts'

describe('M5 collaboration domain helpers', () => {
  it('detectVersionConflict compares expectedVersion against currentVersion', () => {
    assert.equal(detectVersionConflict(undefined, 3), false)
    assert.equal(detectVersionConflict(3, 3), false)
    assert.equal(detectVersionConflict(2, 3), true)
    assert.equal(detectVersionConflict(4, 3), true)
    assert.equal(detectVersionConflict(0, 1), true)
    assert.equal(detectVersionConflict(1.5, 1), true)
  })

  it('validateCommentBody enforces 1..400 trimmed characters', () => {
    assert.equal(validateCommentBody('').ok, false)
    assert.equal(validateCommentBody('   \n\t ').ok, false)
    assert.equal(validateCommentBody(123).ok, false)
    assert.equal(validateCommentBody('a'.repeat(MAX_COMMENT_BODY_CHARS + 1)).ok, false)

    const valid = validateCommentBody('  サビ前のフィル良い感じ！  ')
    assert.equal(valid.ok, true)
    if (valid.ok) {
      assert.equal(valid.value, 'サビ前のフィル良い感じ！')
    }

    const boundary = validateCommentBody('x'.repeat(MAX_COMMENT_BODY_CHARS))
    assert.equal(boundary.ok, true)
  })

  it('sanitizeCommentTick clamps invalid and out-of-range ticks', () => {
    assert.equal(sanitizeCommentTick(-100), 0)
    assert.equal(sanitizeCommentTick(Number.NaN), 0)
    assert.equal(sanitizeCommentTick('1920'), 0)
    assert.equal(sanitizeCommentTick(1920.9), 1920)
    assert.equal(sanitizeCommentTick(MAX_PROJECT_TICKS + 5000), MAX_PROJECT_TICKS)
  })

  it('isValidInviteToken and buildInviteUrl validate 64-char hex tokens', () => {
    const validToken = 'a1b2c3d4'.repeat(8)
    assert.equal(isValidInviteToken(validToken), true)
    assert.equal(isValidInviteToken(validToken.toUpperCase()), false)
    assert.equal(isValidInviteToken('short-token'), false)
    assert.equal(isValidInviteToken(null), false)

    assert.equal(
      buildInviteUrl('https://studiofork.example.com/', validToken),
      `https://studiofork.example.com/invite/${validToken}`,
    )
  })

  it('shouldPollCollabProject enables polling only for shared projects', () => {
    assert.equal(shouldPollCollabProject(undefined), false)
    assert.equal(shouldPollCollabProject({ role: 'owner', collaboratorCount: 0 }), false)
    assert.equal(shouldPollCollabProject({ role: 'owner', collaboratorCount: 1 }), true)
    assert.equal(shouldPollCollabProject({ role: 'editor', collaboratorCount: 0 }), true)
  })

  it('summarizeProjectForFeed builds compact timeline summary and handles invalid payloads', () => {
    const empty = summarizeProjectForFeed(null)
    assert.equal(empty.trackCount, 0)
    assert.equal(empty.tracks.length, 0)
    assert.equal(empty.totalTicks, 7680)

    const summary = summarizeProjectForFeed({
      bpm: 120,
      loop: { enabled: true, startTick: 0, endTick: 7680 },
      tracks: [
        {
          id: 't1',
          name: 'Drums',
          color: '#38bdf8',
          clips: [{ id: 'c1', name: 'Beat', kind: 'pattern', startTick: 0, durationTicks: 3840 }],
        },
        {
          id: 't2',
          name: 'Vocal',
          color: '#f43f5e',
          clips: [
            {
              id: 'c2',
              name: 'Take 1',
              kind: 'audio',
              startTick: 1920,
              durationTicks: 1920,
              durationSec: 10,
            },
          ],
        },
        { id: 't3', name: 'Bass', color: '#22c55e', clips: [] },
        { id: 't4', name: 'Lead', color: '#f59e0b', clips: [] },
        { id: 't5', name: 'Pad', color: '#a855f7', clips: [] },
      ],
    })

    assert.equal(summary.trackCount, 5)
    assert.equal(summary.tracks.length, 4)
    assert.equal(summary.tracks[0]?.name, 'Drums')
    // 10s at 120 BPM = 20 beats = 9600 ticks; startTick 1920 + 9600 = 11520
    assert.equal(summary.tracks[1]?.clips[0]?.durationTicks, 9600)
    assert.equal(summary.totalTicks, 11520)
  })
})
