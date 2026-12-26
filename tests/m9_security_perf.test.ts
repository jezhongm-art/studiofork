import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  ALLOWED_AUDIO_MIME_TYPES,
  evaluateRateLimitWindow,
  normalizeAllowedAudioMimeType,
} from '../src/domain/security.ts'
import { extractReferencedRecAssetIdsFromPayloadJson } from '../src/domain/storageQuota.ts'

describe('Wave 1: Audio MIME whitelist validation (Stored XSS defense)', () => {
  it('accepts all 6 strict audio MIME types and canonicalizes case/parameters', () => {
    for (const mime of ALLOWED_AUDIO_MIME_TYPES) {
      assert.equal(normalizeAllowedAudioMimeType(mime), mime)
    }
    assert.equal(normalizeAllowedAudioMimeType('  AUDIO/WAV  '), 'audio/wav')
    assert.equal(normalizeAllowedAudioMimeType('audio/mpeg; charset=binary'), 'audio/mpeg')
    assert.equal(normalizeAllowedAudioMimeType('audio/webm;codecs=opus'), 'audio/webm')
    assert.equal(normalizeAllowedAudioMimeType('Audio/Flac'), 'audio/flac')
  })

  it('rejects XSS-capable, non-audio, empty, and non-string MIME values', () => {
    const forbidden: readonly unknown[] = [
      'text/html',
      'text/html; charset=utf-8',
      'image/svg+xml',
      'application/javascript',
      'application/xhtml+xml',
      'text/plain',
      'application/octet-stream',
      'audio/x-wav',
      'text/html; audio/wav',
      '',
      '   ',
      null,
      undefined,
      42,
      {},
    ]
    for (const candidate of forbidden) {
      assert.equal(
        normalizeAllowedAudioMimeType(candidate),
        null,
        `Expected ${String(candidate)} to be rejected`,
      )
    }
  })
})

describe('Wave 1: D1 rate-limit pure window evaluation', () => {
  it('allows initial requests up to limit and preserves window bounds', () => {
    const windowMs = 15 * 60 * 1000
    const t0 = 1_700_000_000_000

    const first = evaluateRateLimitWindow(null, 3, windowMs, t0)
    assert.deepEqual(first, {
      allowed: true,
      nextCount: 1,
      nextWindowStart: t0,
      nextExpiresAt: t0 + windowMs,
      retryAfterSec: 0,
      remaining: 2,
    })

    const second = evaluateRateLimitWindow(
      { count: first.nextCount, windowStart: first.nextWindowStart, expiresAt: first.nextExpiresAt },
      3,
      windowMs,
      t0 + 10_000,
    )
    assert.equal(second.allowed, true)
    assert.equal(second.nextCount, 2)
    assert.equal(second.nextWindowStart, t0)
    assert.equal(second.nextExpiresAt, t0 + windowMs)
    assert.equal(second.remaining, 1)

    const third = evaluateRateLimitWindow(
      {
        count: second.nextCount,
        windowStart: second.nextWindowStart,
        expiresAt: second.nextExpiresAt,
      },
      3,
      windowMs,
      t0 + 20_000,
    )
    assert.equal(third.allowed, true)
    assert.equal(third.nextCount, 3)
    assert.equal(third.remaining, 0)
  })

  it('rejects requests once limit is reached and computes accurate Retry-After', () => {
    const windowMs = 60_000
    const t0 = 1_700_000_000_000
    const blocked = evaluateRateLimitWindow(
      { count: 15, windowStart: t0, expiresAt: t0 + windowMs },
      15,
      windowMs,
      t0 + 45_200,
    )
    assert.equal(blocked.allowed, false)
    assert.equal(blocked.remaining, 0)
    assert.equal(blocked.nextCount, 15)
    assert.equal(blocked.retryAfterSec, 15)
  })

  it('resets the window once expiresAt is reached', () => {
    const windowMs = 60_000
    const t0 = 1_700_000_000_000
    const reset = evaluateRateLimitWindow(
      { count: 15, windowStart: t0, expiresAt: t0 + windowMs },
      15,
      windowMs,
      t0 + windowMs,
    )
    assert.equal(reset.allowed, true)
    assert.equal(reset.nextCount, 1)
    assert.equal(reset.nextWindowStart, t0 + windowMs)
    assert.equal(reset.nextExpiresAt, t0 + 2 * windowMs)
    assert.equal(reset.retryAfterSec, 0)
    assert.equal(reset.remaining, 14)
  })
})

describe('Wave 1: project_audio_assets extraction consistency', () => {
  it('deduplicates referenced asset:rec:* IDs across tracks and ignores non-recording assets', () => {
    const payload = JSON.stringify({
      id: 'proj-sec-1',
      tracks: [
        {
          id: 't1',
          clips: [
            { id: 'c1', kind: 'audio', assetId: 'asset:rec:take_alpha' },
            { id: 'c2', kind: 'audio', assetId: 'asset:rec:take_alpha' },
            { id: 'c3', kind: 'audio', assetId: 'asset:demo:gtr_loop' },
            { id: 'c4', kind: 'midi', assetId: null },
          ],
        },
        {
          id: 't2',
          clips: [
            { id: 'c5', kind: 'audio', assetId: 'asset:rec:take_beta' },
            { id: 'c6', kind: 'pattern' },
          ],
        },
      ],
    })

    const extracted = Array.from(extractReferencedRecAssetIdsFromPayloadJson(payload)).sort()
    assert.deepEqual(extracted, ['asset:rec:take_alpha', 'asset:rec:take_beta'])
  })

  it('returns an empty set for projects without recordings and falls back safely on corrupt JSON', () => {
    assert.equal(
      extractReferencedRecAssetIdsFromPayloadJson(JSON.stringify({ id: 'p0', tracks: [] })).size,
      0,
    )
    assert.equal(extractReferencedRecAssetIdsFromPayloadJson('').size, 0)

    const corrupt = '{"tracks":[{"clips":[{"assetId":"asset:rec:corrupt_safe_1"}]},{"assetId":"asset:rec:corrupt_safe_2"'
    assert.deepEqual(
      Array.from(extractReferencedRecAssetIdsFromPayloadJson(corrupt)).sort(),
      ['asset:rec:corrupt_safe_1', 'asset:rec:corrupt_safe_2'],
    )
  })
})
