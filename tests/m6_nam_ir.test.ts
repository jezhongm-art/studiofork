import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  MAX_IR_DURATION_SEC,
  MAX_IR_FILE_BYTES,
  MAX_NAM_FILE_BYTES,
  sanitizeCustomAssetName,
  validateCustomIrFile,
  validateNamModelJson,
} from '../src/domain/fxCustomAsset.ts'

const encoder = new TextEncoder()

function makeWavHeaderBytes(extraBytes = 32): Uint8Array {
  const buf = new Uint8Array(12 + extraBytes)
  // RIFF
  buf[0] = 0x52
  buf[1] = 0x49
  buf[2] = 0x46
  buf[3] = 0x46
  // WAVE
  buf[8] = 0x57
  buf[9] = 0x41
  buf[10] = 0x56
  buf[11] = 0x45
  return buf
}

describe('M6 Step C: Custom NAM & Cabinet IR Validators', () => {
  it('exports expected size and duration limits', () => {
    assert.equal(MAX_NAM_FILE_BYTES, 5 * 1024 * 1024)
    assert.equal(MAX_IR_FILE_BYTES, 5 * 1024 * 1024)
    assert.equal(MAX_IR_DURATION_SEC, 2.0)
  })

  it('accepts valid .nam JSON with architecture, weights, and optional sample_rate', () => {
    const valid = encoder.encode(
      JSON.stringify({
        version: '0.5.4',
        architecture: 'WaveNet',
        sample_rate: 48000,
        weights: [0.1, -0.25, 0.5],
      }),
    )
    const res = validateNamModelJson(valid)
    assert.equal(res.ok, true)
    if (res.ok) {
      assert.equal(res.architecture, 'WaveNet')
      assert.equal(res.sampleRate, 48000)
    }

    const noSr = encoder.encode(
      JSON.stringify({
        architecture: 'LSTM',
        weights: [1, 2],
      }),
    )
    const res2 = validateNamModelJson(noSr)
    assert.equal(res2.ok, true)
    if (res2.ok) {
      assert.equal(res2.architecture, 'LSTM')
      assert.equal(res2.sampleRate, undefined)
    }
  })

  it('rejects empty, oversized, corrupt, and schema-invalid .nam files', () => {
    const empty = validateNamModelJson(new Uint8Array(0))
    assert.equal(empty.ok, false)

    const oversized = validateNamModelJson(new Uint8Array(MAX_NAM_FILE_BYTES + 1))
    assert.equal(oversized.ok, false)

    const corrupt = validateNamModelJson(encoder.encode('{not valid json'))
    assert.equal(corrupt.ok, false)

    const nonObject = validateNamModelJson(encoder.encode('[1, 2, 3]'))
    assert.equal(nonObject.ok, false)

    const missingArch = validateNamModelJson(encoder.encode(JSON.stringify({ weights: [0.1] })))
    assert.equal(missingArch.ok, false)

    const missingWeights = validateNamModelJson(
      encoder.encode(JSON.stringify({ architecture: 'WaveNet' })),
    )
    assert.equal(missingWeights.ok, false)

    const emptyWeights = validateNamModelJson(
      encoder.encode(JSON.stringify({ architecture: 'WaveNet', weights: [] })),
    )
    assert.equal(emptyWeights.ok, false)

    const nonNumericWeights = validateNamModelJson(
      encoder.encode(JSON.stringify({ architecture: 'WaveNet', weights: [0.1, 'bad'] })),
    )
    assert.equal(nonNumericWeights.ok, false)
  })

  it('accepts valid RIFF/WAVE IR headers and rejects invalid or oversized files', () => {
    const valid = validateCustomIrFile(makeWavHeaderBytes(64), 'Marshall_4x12.wav')
    assert.equal(valid.ok, true)

    const empty = validateCustomIrFile(new Uint8Array(0), 'empty.wav')
    assert.equal(empty.ok, false)

    const tooShort = validateCustomIrFile(new Uint8Array([0x52, 0x49, 0x46, 0x46]), 'short.wav')
    assert.equal(tooShort.ok, false)

    const nonWav = validateCustomIrFile(encoder.encode('ID3\x03\x00\x00not-a-wav-file'), 'fake.mp3')
    assert.equal(nonWav.ok, false)

    const oversized = new Uint8Array(MAX_IR_FILE_BYTES + 1)
    oversized.set(makeWavHeaderBytes(0), 0)
    const oversizedRes = validateCustomIrFile(oversized, 'huge.wav')
    assert.equal(oversizedRes.ok, false)
  })

  it('sanitizes custom asset names, strips extensions/paths, and caps at 64 chars', () => {
    assert.equal(sanitizeCustomAssetName('C:\\captures\\JCM800_Hot.nam'), 'JCM800_Hot')
    assert.equal(sanitizeCustomAssetName('/tmp/ir/4x12_V30_SM57.WAV'), '4x12_V30_SM57')
    assert.equal(sanitizeCustomAssetName('  Twin   Reverb.json  '), 'Twin Reverb')
    assert.equal(sanitizeCustomAssetName('   .nam  '), 'Untitled')
    assert.equal(sanitizeCustomAssetName(''), 'Untitled')

    const longName = `${'A'.repeat(80)}.nam`
    const sanitizedLong = sanitizeCustomAssetName(longName)
    assert.equal(sanitizedLong.length, 64)
    assert.equal(sanitizedLong, 'A'.repeat(64))
  })
})
