import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { encodeMonoMp3FromWavBlob } from '../src/audio/exportCodec.ts'
import {
  createWavHeader,
  DEFAULT_SILENCE_PAD_SEC,
  trimSilenceFromInt16Chunks,
} from '../src/audio/wavCodec.ts'
import { mergeCloudProjects } from '../src/domain/cloudSync.ts'
import { forkProject } from '../src/domain/fork.ts'
import {
  ARCHIVE_HEADER_FIXED_BYTES,
  packProjectArchive,
  unpackProjectArchive,
} from '../src/domain/projectArchive.ts'
import { initialProjectsState, projectReducer } from '../src/domain/projectReducer.ts'
import {
  computeUserStorageLimitBytes,
  extractReferencedRecAssetIdsFromPayloadJson,
  MAX_SINGLE_DB_BYTES,
  MAX_USER_STORAGE_CAP_BYTES,
  selectBestD1Shard,
} from '../src/domain/storageQuota.ts'
import { secondsToTicks } from '../src/domain/timebase.ts'
import {
  CLOUD_STORAGE_PREFS_KEY,
  loadCloudStoragePrefs,
  saveCloudStoragePrefs,
  updateCloudStoragePrefs,
} from '../src/storage/cloudStoragePrefsStore.ts'
import { getAvailableStorageProviders } from '../src/storage/externalStoragePort.ts'
import { sanitizeProject } from '../src/storage/projectStore.ts'
import type { Project, StorageLike } from '../src/types/studio.ts'

const MIB = 1024 * 1024

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
    removeItem: (key) => {
      map.delete(key)
    },
  }
}

function makeMonoSineWavBlob(durationSec: number, sampleRate: number, freqHz = 440): Blob {
  const totalSamples = Math.round(durationSec * sampleRate)
  const pcm = new Int16Array(new ArrayBuffer(totalSamples * 2))
  for (let i = 0; i < totalSamples; i++) {
    const sample = Math.sin((2 * Math.PI * freqHz * i) / sampleRate) * 0.6
    pcm[i] = Math.round(sample * 32767)
  }
  const header = createWavHeader(pcm.byteLength, sampleRate, 1)
  return new Blob([header, pcm], { type: 'audio/wav' })
}

function makeStereoSineWavBlob(durationSec: number, sampleRate: number, freqHz = 440): Blob {
  const totalFrames = Math.round(durationSec * sampleRate)
  const pcm = new Int16Array(new ArrayBuffer(totalFrames * 4))
  for (let i = 0; i < totalFrames; i++) {
    pcm[i * 2] = Math.round(Math.sin((2 * Math.PI * freqHz * i) / sampleRate) * 0.6 * 32767)
    pcm[i * 2 + 1] = Math.round(Math.cos((2 * Math.PI * freqHz * i) / sampleRate) * 0.6 * 32767)
  }
  const header = createWavHeader(pcm.byteLength, sampleRate, 2)
  return new Blob([header, pcm], { type: 'audio/wav' })
}

describe('Phase 8A: D1 multi-shard routing & quota', () => {
  it('selects the shard with the largest remaining free space', () => {
    const res = selectBestD1Shard(
      [
        { backend: 'd1', usedBytes: 220 * MIB },
        { backend: 'd1:shard_1', usedBytes: 80 * MIB },
        { backend: 'd1:shard_2', usedBytes: 150 * MIB },
      ],
      10 * MIB,
    )
    assert.equal(res.ok, true)
    assert.equal(res.backend, 'd1:shard_1')
    assert.equal(res.remainingBytes, MAX_SINGLE_DB_BYTES - 90 * MIB)
  })

  it('skips shards that would exceed 450 MiB and picks an available shard', () => {
    const res = selectBestD1Shard(
      [
        { backend: 'd1', usedBytes: 445 * MIB },
        { backend: 'd1:shard_1', usedBytes: 440 * MIB },
      ],
      10 * MIB,
    )
    assert.equal(res.ok, true)
    assert.equal(res.backend, 'd1:shard_1')
    assert.equal(res.remainingBytes, 0)
  })

  it('returns 507 error when all bound shards would exceed 450 MiB', () => {
    const res = selectBestD1Shard(
      [
        { backend: 'd1', usedBytes: 445 * MIB },
        { backend: 'd1:shard_1', usedBytes: 449 * MIB },
      ],
      10 * MIB,
    )
    assert.equal(res.ok, false)
    assert.equal(res.status, 507)
  })

  it('scales user storage limit cleanly with active shard count up to 4.5 GiB cap', () => {
    assert.equal(MAX_SINGLE_DB_BYTES, 450 * MIB)
    assert.equal(MAX_USER_STORAGE_CAP_BYTES, 4500 * MIB)
    assert.equal(computeUserStorageLimitBytes(1), 450 * MIB)
    assert.equal(computeUserStorageLimitBytes(3), 1350 * MIB)
    assert.equal(computeUserStorageLimitBytes(10), 4500 * MIB)
    assert.equal(computeUserStorageLimitBytes(12), 4500 * MIB)
  })

  it('extracts referenced asset:rec:* IDs from project JSON and falls back safely on malformed JSON', () => {
    const validJson = JSON.stringify({
      id: 'p1',
      tracks: [
        {
          id: 't1',
          clips: [
            { id: 'c1', assetId: 'asset:rec:take_0001' },
            { id: 'c2', assetId: 'asset:demo:loop_1' },
            { id: 'c3', assetId: null },
          ],
        },
        {
          id: 't2',
          clips: [{ id: 'c4', assetId: 'asset:rec:take_0002' }],
        },
      ],
    })
    assert.deepEqual(
      Array.from(extractReferencedRecAssetIdsFromPayloadJson(validJson)).sort(),
      ['asset:rec:take_0001', 'asset:rec:take_0002'],
    )

    const corruptJson = '{"tracks":[{"clips":[{"assetId":"asset:rec:fallback_99"}'
    assert.deepEqual(Array.from(extractReferencedRecAssetIdsFromPayloadJson(corruptJson)), [
      'asset:rec:fallback_99',
    ])
  })
})

describe('Phase 8A: trimSilenceFromInt16Chunks', () => {
  it('trims leading and trailing silence while preserving 120ms safety pad and exact trimmedLeadingSec', () => {
    const sampleRate = 10_000
    // 1.0s silence + 0.5s loud tone + 1.0s silence = 2.5s total across multiple chunks
    const leadSilence = new Int16Array(new ArrayBuffer(10_000 * 2))
    const tone = new Int16Array(new ArrayBuffer(5_000 * 2))
    for (let i = 0; i < tone.length; i++) {
      tone[i] = i % 2 === 0 ? 12_000 : -12_000
    }
    const tailSilence = new Int16Array(new ArrayBuffer(10_000 * 2))

    // Split into arbitrary chunk boundaries to verify cross-chunk slicing
    const chunks = [
      leadSilence.slice(0, 6_000),
      leadSilence.slice(6_000),
      tone.slice(0, 2_500),
      tone.slice(2_500),
      tailSilence,
    ]

    const result = trimSilenceFromInt16Chunks(chunks, sampleRate)
    const padSamples = Math.round(DEFAULT_SILENCE_PAD_SEC * sampleRate) // 1200 samples

    assert.equal(result.wasTrimmed, true)
    assert.equal(result.trimmedLeadingSamples, 10_000 - padSamples) // 8800 samples = 0.88s
    assert.equal(result.trimmedTrailingSamples, 10_000 - padSamples)
    assert.equal(result.trimmedLeadingSec, (10_000 - padSamples) / sampleRate)
    assert.equal(result.totalSamples, 5_000 + padSamples * 2)

    const actualSamples = result.chunks.reduce((sum, c) => sum + c.length, 0)
    assert.equal(actualSamples, result.totalSamples)

    // Verify beat-locked startTick shift matches trimmedLeadingSec at 120 BPM (0ms drift)
    const bpm = 120
    const rawStartTick = 1920
    const shiftedStartTick = rawStartTick + secondsToTicks(result.trimmedLeadingSec, bpm)
    assert.equal(shiftedStartTick, 1920 + secondsToTicks(0.88, bpm))
  })

  it('preserves original data safely when the entire recording is silent', () => {
    const sampleRate = 44_100
    const silentA = new Int16Array(new ArrayBuffer(22_050 * 2))
    const silentB = new Int16Array(new ArrayBuffer(22_050 * 2))
    // Tiny -70 dBFS noise floor (amplitude ~10)
    silentA[100] = 10
    silentB[500] = -10

    const result = trimSilenceFromInt16Chunks([silentA, silentB], sampleRate)
    assert.equal(result.wasTrimmed, false)
    assert.equal(result.trimmedLeadingSec, 0)
    assert.equal(result.trimmedLeadingSamples, 0)
    assert.equal(result.trimmedTrailingSamples, 0)
    assert.equal(result.totalSamples, 44_100)
  })

  it('enforces minimum keep duration (0.25s) on very brief transients', () => {
    const sampleRate = 10_000
    const buf = new Int16Array(new ArrayBuffer(20_000 * 2)) // 2.0s
    buf[10_000] = 20_000 // single transient at 1.0s

    const result = trimSilenceFromInt16Chunks([buf], sampleRate, {
      padSec: 0.02,
      minKeepSec: 0.25,
    })
    assert.equal(result.wasTrimmed, true)
    assert.equal(result.totalSamples, 2_500) // 0.25s
  })
})

describe('Phase 8A: encodeMonoMp3FromWavBlob', () => {
  it('compresses 16-bit mono WAV into audio/mpeg at < 1/4 of WAV size (128 kbps and 96 kbps)', async () => {
    const wavBlob = makeMonoSineWavBlob(2.0, 44_100, 440)

    const mp3128 = await encodeMonoMp3FromWavBlob(wavBlob, 128)
    assert.equal(mp3128.blob.type, 'audio/mpeg')
    assert.equal(mp3128.byteLength, mp3128.blob.size)
    assert.ok(mp3128.byteLength > 1000)
    assert.ok(
      mp3128.byteLength * 4 <= wavBlob.size,
      `Expected 128 kbps MP3 (${mp3128.byteLength}) <= 1/4 of WAV (${wavBlob.size})`,
    )

    const mp396 = await encodeMonoMp3FromWavBlob(wavBlob, 96)
    assert.equal(mp396.blob.type, 'audio/mpeg')
    assert.ok(mp396.byteLength < mp3128.byteLength)
    assert.ok(
      mp396.byteLength * 4 <= wavBlob.size,
      `Expected 96 kbps MP3 (${mp396.byteLength}) <= 1/4 of WAV (${wavBlob.size})`,
    )
  })

  it('downmixes 16-bit stereo WAV into mono audio/mpeg MP3', async () => {
    const stereoWav = makeStereoSineWavBlob(2.0, 44_100, 440)
    const mp3 = await encodeMonoMp3FromWavBlob(stereoWav, 128)
    assert.equal(mp3.blob.type, 'audio/mpeg')
    assert.equal(mp3.byteLength, mp3.blob.size)
    assert.ok(mp3.byteLength > 1000)
    assert.ok(mp3.byteLength * 8 <= stereoWav.size)
  })

  it('passes existing audio/mpeg blobs through without re-encoding', async () => {
    const fakeMp3Bytes = new Uint8Array([0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00])
    const existingMp3 = new Blob([fakeMp3Bytes], { type: 'audio/mpeg' })

    const res = await encodeMonoMp3FromWavBlob(existingMp3, 128)
    assert.equal(res.blob, existingMp3)
    assert.equal(res.byteLength, existingMp3.size)
  })
})

describe('Phase 8A: cloudStoragePrefsStore & externalStoragePort', () => {
  it('defaults to mp3-128 and autoTrimRecordingSilence=true and persists updates', () => {
    const storage = makeMemoryStorage()
    const defaults = loadCloudStoragePrefs(storage)
    assert.equal(defaults.uploadAudioQuality, 'mp3-128')
    assert.equal(defaults.autoTrimRecordingSilence, true)

    const updated = updateCloudStoragePrefs(
      { uploadAudioQuality: 'mp3-96', autoTrimRecordingSilence: false },
      storage,
    )
    assert.equal(updated.uploadAudioQuality, 'mp3-96')
    assert.equal(updated.autoTrimRecordingSilence, false)

    const reloaded = loadCloudStoragePrefs(storage)
    assert.deepEqual(reloaded, updated)

    // Corrupt storage falls back cleanly
    storage.setItem(CLOUD_STORAGE_PREFS_KEY, '{bad-json')
    assert.deepEqual(loadCloudStoragePrefs(storage), defaults)

    // Explicit save round-trip
    saveCloudStoragePrefs({ uploadAudioQuality: 'wav', autoTrimRecordingSilence: true }, storage)
    assert.equal(loadCloudStoragePrefs(storage).uploadAudioQuality, 'wav')
  })

  it('exposes reserved google-drive-byos provider slot as planned and unconfigured', () => {
    const providers = getAvailableStorageProviders({ hasR2: false, activeD1Shards: 3 })
    const gdrive = providers.find((p) => p.id === 'google-drive-byos')
    assert.ok(gdrive)
    assert.equal(gdrive.configured, false)
    assert.equal(gdrive.status, 'planned')

    const d1 = providers.find((p) => p.id === 'cloudflare-d1-sharded')
    assert.ok(d1)
    assert.equal(d1.configured, true)
    assert.equal(d1.maxBytesHint, 3 * MAX_SINGLE_DB_BYTES)
  })
})

function makeRichSampleProject(overrides?: Partial<Project>): Project {
  return {
    id: 'proj-rich-001',
    title: 'Phase8B Archive Session',
    folderName: 'Midnight Club',
    syncMode: 'cloud',
    bpm: 124,
    timeSignature: { numerator: 4, denominator: 4 },
    loop: { enabled: true, startTick: 0, endTick: 7680 },
    tracks: [
      {
        id: 'trk-vox',
        name: 'Lead Vocal',
        kind: 'audio',
        color: '#38bdf8',
        volume: 0.85,
        pan: -0.15,
        muted: false,
        solo: false,
        armed: false,
        fx: {
          fxEnabled: true,
          autoPitchEnabled: false,
          eq: { enabled: true, lowDb: -2, midDb: 1.5, highDb: 2.5, hpfEnabled: true, hpfHz: 90 },
          delay: {
            enabled: true,
            timeMs: 320,
            feedback: 0.35,
            toneHz: 4200,
            pingPong: true,
            mix: 22,
          },
        },
        automation: {
          volume: {
            enabled: true,
            points: [
              { id: 'ap-1', tick: 0, value: 0.7 },
              { id: 'ap-2', tick: 1920, value: 0.92 },
            ],
          },
          pan: {
            enabled: true,
            points: [{ id: 'ap-3', tick: 960, value: 0.25 }],
          },
        },
        clips: [
          {
            id: 'clip-vox-1',
            kind: 'audio',
            name: 'Verse Take 1',
            startTick: 0,
            durationTicks: 3840,
            assetId: 'asset:rec:vox_take_1',
            durationSec: 4.0,
            recordedBpm: 124,
          },
        ],
      },
      {
        id: 'trk-gtr',
        name: 'Guitar',
        kind: 'audio',
        color: '#f59e0b',
        volume: 0.75,
        pan: 0.3,
        muted: false,
        solo: false,
        armed: false,
        fx: {
          fxEnabled: true,
          autoPitchEnabled: false,
          amp: {
            enabled: true,
            drive: 65,
            tone: 55,
            ampModel: 'british_plexi',
            cabinetModel: '4x12_v30',
          },
        },
        clips: [
          {
            id: 'clip-gtr-1',
            kind: 'audio',
            name: 'Riff Take 1',
            startTick: 1920,
            durationTicks: 3840,
            assetId: 'asset:rec:gtr_take_1',
            durationSec: 3.5,
            recordedBpm: 124,
          },
        ],
      },
    ],
    mastering: {
      enabled: true,
      preset: 'streaming',
      eqLowDb: 0.5,
      eqMidDb: 0,
      eqHighDb: 1.0,
      compThresholdDb: -14,
      compRatio: 2.5,
      saturationDrive: 12,
      makeupGainDb: 2.0,
      ceilingDb: -1.0,
    },
    isSeedDemo: true,
    forkedFromId: null,
    forkedFromTitle: null,
    forkedAt: null,
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_100_000,
    ...overrides,
  }
}

describe('Phase 8B: .studiofork binary archive pack & unpack', () => {
  it('round-trips project, multiple recording assets, peaks, FX, and automation with local-only restore', () => {
    const project = makeRichSampleProject()
    const voxBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 5, 6, 7, 8])
    const gtrBytes = new Uint8Array([0x49, 0x44, 0x33, 9, 10, 11, 12, 13, 14])

    const archive = packProjectArchive(
      project,
      [
        {
          assetId: 'asset:rec:vox_take_1',
          mimeType: 'audio/wav',
          sampleRate: 48_000,
          durationSec: 4.0,
          peaks: [0.1, 0.5, 0.9, 0.2],
          createdAt: 1_700_000_010_000,
          bytes: voxBytes,
        },
        {
          assetId: 'asset:rec:gtr_take_1',
          mimeType: 'audio/mpeg',
          sampleRate: 44_100,
          durationSec: 3.5,
          peaks: [0.3, 0.7, 0.4],
          createdAt: 1_700_000_020_000,
          bytes: gtrBytes,
        },
      ],
      1_700_000_200_000,
    )

    // Verify binary header magic ("SFBK") and version (1 LE)
    assert.equal(new TextDecoder().decode(archive.subarray(0, 4)), 'SFBK')
    const headerView = new DataView(archive.buffer, archive.byteOffset, archive.byteLength)
    assert.equal(headerView.getUint16(4, true), 1)

    let seq = 0
    const restored = unpackProjectArchive(archive, {
      idFactory: () => `restored-${++seq}`,
      now: 1_700_000_500_000,
    })

    // Fresh project ID, non-seed, local-only mode so it never consumes cloud quota automatically
    assert.equal(restored.project.id, 'restored-1')
    assert.notEqual(restored.project.id, project.id)
    assert.equal(restored.project.syncMode, 'local')
    assert.equal(restored.project.isSeedDemo, false)
    assert.equal(restored.project.title, project.title)
    assert.equal(restored.project.bpm, 124)
    assert.equal(restored.project.tracks.length, 2)

    // FX, automation, and mastering preserved intact
    assert.equal(restored.project.tracks[0].fx.delay?.pingPong, true)
    assert.equal(restored.project.tracks[0].automation?.volume?.points.length, 2)
    assert.equal(restored.project.tracks[0].automation?.pan?.points[0].value, 0.25)
    assert.equal(restored.project.tracks[1].fx.amp?.ampModel, 'british_plexi')
    assert.equal(restored.project.mastering?.preset, 'streaming')

    // Recording assets preserved byte-for-byte with original non-colliding IDs
    assert.equal(restored.assets.length, 2)
    assert.equal(restored.assets[0].assetId, 'asset:rec:vox_take_1')
    assert.equal(restored.assets[0].mimeType, 'audio/wav')
    assert.equal(restored.assets[0].sampleRate, 48_000)
    assert.deepEqual(restored.assets[0].peaks, [0.1, 0.5, 0.9, 0.2])
    assert.deepEqual(Array.from(restored.assets[0].bytes), Array.from(voxBytes))

    assert.equal(restored.assets[1].assetId, 'asset:rec:gtr_take_1')
    assert.equal(restored.assets[1].mimeType, 'audio/mpeg')
    assert.deepEqual(Array.from(restored.assets[1].bytes), Array.from(gtrBytes))

    // When an existing assetId collides in local IndexedDB, safely remap assetId & clip references
    let seq2 = 0
    const remapped = unpackProjectArchive(archive, {
      idFactory: () => `remap-${++seq2}`,
      existingAssetIds: new Set(['asset:rec:vox_take_1']),
    })
    assert.equal(remapped.assets[0].assetId, 'asset:rec:remap-1')
    assert.equal(remapped.project.tracks[0].clips[0].assetId, 'asset:rec:remap-1')
    assert.equal(remapped.assets[1].assetId, 'asset:rec:gtr_take_1')
    assert.equal(remapped.project.tracks[1].clips[0].assetId, 'asset:rec:gtr_take_1')
  })

  it('rejects invalid magic, unsupported version, corrupt JSON header, and out-of-bounds asset slices', () => {
    const project = makeRichSampleProject()
    const valid = packProjectArchive(project, [
      {
        assetId: 'asset:rec:ok_1',
        mimeType: 'audio/wav',
        sampleRate: 44_100,
        durationSec: 1.0,
        peaks: [0.5],
        createdAt: 1_700_000_000_000,
        bytes: new Uint8Array([1, 2, 3, 4]),
      },
    ])

    // 1. Too short
    assert.throws(() => unpackProjectArchive(new Uint8Array([0x53, 0x46, 0x42])), /短すぎる/)

    // 2. Bad magic
    const badMagic = valid.slice()
    badMagic[0] = 0x58 // 'X'
    assert.throws(() => unpackProjectArchive(badMagic), /アーカイブ形式/)

    // 3. Unsupported version
    const badVersion = valid.slice()
    new DataView(badVersion.buffer).setUint16(4, 99, true)
    assert.throws(() => unpackProjectArchive(badVersion), /未対応のアーカイブバージョン/)

    // 4. Corrupt JSON manifest
    const badJsonBytes = new TextEncoder().encode('{not-valid-json')
    const corruptHeader = new Uint8Array(ARCHIVE_HEADER_FIXED_BYTES + badJsonBytes.byteLength)
    corruptHeader.set(new TextEncoder().encode('SFBK'), 0)
    const corruptView = new DataView(corruptHeader.buffer)
    corruptView.setUint16(4, 1, true)
    corruptView.setUint32(6, badJsonBytes.byteLength, true)
    corruptHeader.set(badJsonBytes, ARCHIVE_HEADER_FIXED_BYTES)
    assert.throws(() => unpackProjectArchive(corruptHeader), /JSON が破損/)

    // 5. Out-of-bounds asset byteOffset / byteLength
    const oobManifest = new TextEncoder().encode(
      JSON.stringify({
        format: 'studiofork-archive',
        version: 1,
        exportedAt: 1_700_000_000_000,
        project,
        assets: [
          {
            assetId: 'asset:rec:oob_1',
            mimeType: 'audio/wav',
            sampleRate: 44_100,
            durationSec: 1.0,
            peaks: [0.5],
            createdAt: 1_700_000_000_000,
            byteOffset: 0,
            byteLength: 9999,
          },
        ],
      }),
    )
    const oobArchive = new Uint8Array(ARCHIVE_HEADER_FIXED_BYTES + oobManifest.byteLength + 4)
    oobArchive.set(new TextEncoder().encode('SFBK'), 0)
    const oobView = new DataView(oobArchive.buffer)
    oobView.setUint16(4, 1, true)
    oobView.setUint32(6, oobManifest.byteLength, true)
    oobArchive.set(oobManifest, ARCHIVE_HEADER_FIXED_BYTES)
    assert.throws(() => unpackProjectArchive(oobArchive), /境界を超えて/)
  })
})

describe('Phase 8B: syncMode reducer, sanitizeProject, fork inheritance & mergeCloudProjects', () => {
  it('excludes syncMode=local projects from mergeCloudProjects toPush queue', () => {
    const localOnlyNew = makeRichSampleProject({
      id: 'proj-local-new',
      isSeedDemo: false,
      syncMode: 'local',
      updatedAt: 5000,
    })
    const localOnlyWithOlderRemote = makeRichSampleProject({
      id: 'proj-local-existing',
      isSeedDemo: false,
      syncMode: 'local',
      updatedAt: 9000,
    })
    const cloudNew = makeRichSampleProject({
      id: 'proj-cloud-new',
      isSeedDemo: false,
      syncMode: 'cloud',
      updatedAt: 6000,
    })
    const legacyImplicitCloud = makeRichSampleProject({
      id: 'proj-legacy-cloud',
      isSeedDemo: false,
      syncMode: undefined,
      updatedAt: 7000,
    })

    const result = mergeCloudProjects(
      {
        [localOnlyNew.id]: localOnlyNew,
        [localOnlyWithOlderRemote.id]: localOnlyWithOlderRemote,
        [cloudNew.id]: cloudNew,
        [legacyImplicitCloud.id]: legacyImplicitCloud,
      },
      [
        {
          id: localOnlyWithOlderRemote.id,
          title: localOnlyWithOlderRemote.title,
          bpm: 124,
          updatedAt: 4000,
          isPublic: false,
          allowFork: false,
          version: 2,
          payload: makeRichSampleProject({
            id: localOnlyWithOlderRemote.id,
            isSeedDemo: false,
            syncMode: 'cloud',
            updatedAt: 4000,
          }),
        },
      ],
    )

    const pushIds = result.toPush.map((p) => p.id).sort()
    assert.deepEqual(pushIds, ['proj-cloud-new', 'proj-legacy-cloud'])
    assert.equal(result.merged[localOnlyWithOlderRemote.id].syncMode, 'local')
  })

  it('toggles syncMode via SET_PROJECT_SYNC_MODE reducer, sanitizes invalid values, and inherits on fork', () => {
    const base = makeRichSampleProject({
      id: 'proj-mode-1',
      isSeedDemo: false,
      syncMode: undefined,
      updatedAt: 1000,
    })
    const hydrated = projectReducer(initialProjectsState, {
      type: 'HYDRATE_PROJECTS',
      projects: { [base.id]: base },
      loadStatus: 'ok',
    })

    const toLocal = projectReducer(hydrated, {
      type: 'SET_PROJECT_SYNC_MODE',
      projectId: base.id,
      syncMode: 'local',
      now: 2000,
    })
    assert.equal(toLocal.projects[base.id].syncMode, 'local')
    assert.equal(toLocal.projects[base.id].updatedAt, 2000)

    // Fork inherits syncMode='local'
    const forkedLocal = forkProject(toLocal.projects[base.id], 2500)
    assert.equal(forkedLocal.syncMode, 'local')

    const toCloud = projectReducer(toLocal, {
      type: 'SET_PROJECT_SYNC_MODE',
      projectId: base.id,
      syncMode: 'cloud',
      now: 3000,
    })
    assert.equal(toCloud.projects[base.id].syncMode, 'cloud')
    assert.equal(toCloud.projects[base.id].updatedAt, 3000)

    // Sanitizer preserves valid values and strips invalid ones
    assert.equal(sanitizeProject({ ...base, syncMode: 'local' })?.syncMode, 'local')
    assert.equal(sanitizeProject({ ...base, syncMode: 'cloud' })?.syncMode, 'cloud')
    assert.equal(sanitizeProject({ ...base, syncMode: 'invalid' })?.syncMode, undefined)
  })
})
