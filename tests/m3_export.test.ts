import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  buildExportFilename,
  encodeStereoMp3,
  encodeStereoWav,
  encodeStereoWav16,
} from '../src/audio/exportCodec.ts'
import { exportProjectToMidi } from '../src/audio/midiExport.ts'
import { PPQ, type Project, type Track } from '../src/types/studio.ts'

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  let out = ''
  for (let i = 0; i < length; i++) {
    out += String.fromCharCode(bytes[offset + i])
  }
  return out
}

function readVlq(bytes: Uint8Array, start: number): { value: number; nextOffset: number } {
  let value = 0
  let offset = start
  while (offset < bytes.length) {
    const b = bytes[offset++]
    value = (value << 7) | (b & 0x7f)
    if ((b & 0x80) === 0) {
      break
    }
  }
  return { value, nextOffset: offset }
}

interface ParsedTrackEvent {
  readonly tick: number
  readonly status: number
  readonly data1: number
  readonly data2: number
}

function parseMtrkChunks(smf: Uint8Array): Uint8Array[] {
  const view = new DataView(smf.buffer, smf.byteOffset, smf.byteLength)
  const chunks: Uint8Array[] = []
  let offset = 14
  while (offset + 8 <= smf.length) {
    const id = readAscii(smf, offset, 4)
    assert.equal(id, 'MTrk')
    const len = view.getUint32(offset + 4, false)
    chunks.push(smf.subarray(offset + 8, offset + 8 + len))
    offset += 8 + len
  }
  assert.equal(offset, smf.length)
  return chunks
}

function parseChannelEvents(trk: Uint8Array): ParsedTrackEvent[] {
  const events: ParsedTrackEvent[] = []
  let offset = 0
  let tick = 0
  while (offset < trk.length) {
    const delta = readVlq(trk, offset)
    tick += delta.value
    offset = delta.nextOffset
    const status = trk[offset++]
    if (status === 0xff) {
      offset++ // meta type
      const len = readVlq(trk, offset)
      offset = len.nextOffset + len.value
      continue
    }
    const data1 = trk[offset++]
    const data2 = trk[offset++]
    events.push({ tick, status, data1, data2 })
  }
  return events
}

function makeProject(tracks: readonly Track[], bpm = 120): Project {
  return {
    id: 'proj-export',
    title: 'Export Test',
    bpm,
    timeSignature: { numerator: 4, denominator: 4 },
    loop: { enabled: false, startTick: 0, endTick: 4 * PPQ },
    tracks,
    isSeedDemo: false,
    forkedFromId: null,
    forkedFromTitle: null,
    forkedAt: null,
    createdAt: 0,
    updatedAt: 0,
  }
}

describe('exportProjectToMidi', () => {
  it('writes SMF Format 1 header, 4/4 time signature, and tempo meta in track 0', () => {
    const smf = exportProjectToMidi(makeProject([], 125))
    const view = new DataView(smf.buffer, smf.byteOffset, smf.byteLength)

    assert.equal(readAscii(smf, 0, 4), 'MThd')
    assert.equal(view.getUint32(4, false), 6)
    assert.equal(view.getUint16(8, false), 1) // Format 1
    assert.equal(view.getUint16(10, false), 1) // Track 0 only
    assert.equal(view.getUint16(12, false), PPQ)

    const chunks = parseMtrkChunks(smf)
    assert.equal(chunks.length, 1)

    const expectedMpqn = Math.round(60_000_000 / 125)
    const metaBytes = Array.from(chunks[0])
    // Check 4/4 time sig meta: FF 58 04 04 02 18 08
    const tsIdx = metaBytes.findIndex(
      (_, i) => metaBytes[i] === 0xff && metaBytes[i + 1] === 0x58,
    )
    assert.ok(tsIdx >= 0)
    assert.deepEqual(metaBytes.slice(tsIdx, tsIdx + 7), [0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08])

    // Check tempo meta: FF 51 03 <mpqn>
    const tempoIdx = metaBytes.findIndex(
      (_, i) => metaBytes[i] === 0xff && metaBytes[i + 1] === 0x51,
    )
    assert.ok(tempoIdx >= 0)
    assert.equal(metaBytes[tempoIdx + 2], 3)
    const actualMpqn =
      (metaBytes[tempoIdx + 3] << 16) |
      (metaBytes[tempoIdx + 4] << 8) |
      metaBytes[tempoIdx + 5]
    assert.equal(actualMpqn, expectedMpqn)
  })

  it('emits audible MIDI notes with absolute ticks and Note Off before Note On on ties', () => {
    const midiTrack: Track = {
      id: 't-midi',
      name: 'Synth Lead',
      kind: 'midi',
      color: '#38bdf8',
      volume: 0.8,
      pan: 0,
      muted: false,
      solo: false,
      armed: false,
      fx: { fxEnabled: false, autoPitchEnabled: false },
      clips: [
        {
          id: 'c1',
          kind: 'midi',
          name: 'Lead',
          startTick: PPQ,
          durationTicks: 2 * PPQ,
          assetId: null,
          notes: [
            { id: 'n1', startTick: 0, durationTicks: PPQ, pitch: 60, velocity: 0.5 },
            { id: 'n2', startTick: PPQ, durationTicks: PPQ, pitch: 60, velocity: 0.9 },
          ],
        },
      ],
    }
    const mutedTrack: Track = {
      ...midiTrack,
      id: 't-muted',
      name: 'Muted',
      muted: true,
    }

    const smf = exportProjectToMidi(makeProject([midiTrack, mutedTrack], 120))
    const chunks = parseMtrkChunks(smf)
    assert.equal(chunks.length, 2) // meta + 1 audible track

    const events = parseChannelEvents(chunks[1])
    assert.equal(events.length, 4)
    // First note on at clipStart (480)
    assert.equal(events[0].tick, PPQ)
    assert.equal(events[0].status, 0x90)
    assert.equal(events[0].data1, 60)
    // At tick 960, Note Off (0x80) MUST precede Note On (0x90)
    assert.equal(events[1].tick, 2 * PPQ)
    assert.equal(events[1].status, 0x80)
    assert.equal(events[2].tick, 2 * PPQ)
    assert.equal(events[2].status, 0x90)
    // Final Note Off at tick 1440
    assert.equal(events[3].tick, 3 * PPQ)
    assert.equal(events[3].status, 0x80)
  })

  it('expands drum pattern clips across multiple bars on MIDI Ch 10 (GM notes)', () => {
    const emptySteps = Array.from({ length: 16 }, () => false)
    const kickSteps = [...emptySteps]
    kickSteps[0] = true
    const snareSteps = [...emptySteps]
    snareSteps[4] = true
    const hatSteps = [...emptySteps]
    hatSteps[8] = true
    const clapSteps = [...emptySteps]
    clapSteps[12] = true

    const drumTrack: Track = {
      id: 't-drum',
      name: 'Drums',
      kind: 'drum',
      color: '#f59e0b',
      volume: 0.9,
      pan: 0,
      muted: false,
      solo: false,
      armed: false,
      fx: { fxEnabled: false, autoPitchEnabled: false },
      clips: [
        {
          id: 'd1',
          kind: 'pattern',
          name: 'Beat',
          startTick: 0,
          durationTicks: 8 * PPQ, // 2 bars -> loops 1-bar pattern twice
          assetId: null,
          pattern: {
            stepsPerBar: 16,
            rows: [
              { id: 'kick', label: 'Kick', steps: kickSteps },
              { id: 'snare', label: 'Snare', steps: snareSteps },
              { id: 'hh', label: 'Hi-Hat', steps: hatSteps },
              { id: 'clap', label: 'Clap', steps: clapSteps },
            ],
          },
        },
      ],
    }

    const smf = exportProjectToMidi(makeProject([drumTrack], 120))
    const chunks = parseMtrkChunks(smf)
    assert.equal(chunks.length, 2)

    const noteOns = parseChannelEvents(chunks[1]).filter((e) => (e.status & 0xf0) === 0x90)
    assert.equal(noteOns.length, 8) // 4 hits * 2 bars
    assert.ok(noteOns.every((e) => e.status === 0x99)) // MIDI Ch 10
    assert.deepEqual(
      noteOns.map((e) => [e.tick, e.data1]),
      [
        [0, 36],
        [480, 38],
        [960, 42],
        [1440, 39],
        [1920, 36],
        [2400, 38],
        [2880, 42],
        [3360, 39],
      ],
    )
  })

  it('merges meta, melodic, and drum tracks into a single MTrk for SMF Format 0', () => {
    const midiTrack: Track = {
      id: 't-midi-0',
      name: 'Keys',
      kind: 'midi',
      color: '#38bdf8',
      volume: 0.8,
      pan: 0,
      muted: false,
      solo: false,
      armed: false,
      fx: { fxEnabled: false, autoPitchEnabled: false },
      clips: [
        {
          id: 'c-f0',
          kind: 'midi',
          name: 'Chord',
          startTick: 0,
          durationTicks: 2 * PPQ,
          assetId: null,
          notes: [
            { id: 'n1', startTick: 0, durationTicks: PPQ, pitch: 64, velocity: 0.8 },
            { id: 'n2', startTick: PPQ, durationTicks: PPQ, pitch: 64, velocity: 0.8 },
          ],
        },
      ],
    }
    const emptySteps = Array.from({ length: 16 }, () => false)
    const kickSteps = [...emptySteps]
    kickSteps[0] = true
    const drumTrack: Track = {
      id: 't-drum-0',
      name: 'Drums',
      kind: 'drum',
      color: '#f59e0b',
      volume: 0.9,
      pan: 0,
      muted: false,
      solo: false,
      armed: false,
      fx: { fxEnabled: false, autoPitchEnabled: false },
      clips: [
        {
          id: 'd-f0',
          kind: 'pattern',
          name: 'Beat',
          startTick: 0,
          durationTicks: PPQ,
          assetId: null,
          pattern: {
            stepsPerBar: 16,
            rows: [{ id: 'kick', label: 'Kick', steps: kickSteps }],
          },
        },
      ],
    }

    const project = makeProject([midiTrack, drumTrack], 128)
    const smf0 = exportProjectToMidi(project, { format: 0 })
    const view0 = new DataView(smf0.buffer, smf0.byteOffset, smf0.byteLength)

    assert.equal(readAscii(smf0, 0, 4), 'MThd')
    assert.equal(view0.getUint16(8, false), 0) // Format 0
    assert.equal(view0.getUint16(10, false), 1) // ntrks = 1
    assert.equal(view0.getUint16(12, false), PPQ)

    const chunks0 = parseMtrkChunks(smf0)
    assert.equal(chunks0.length, 1)

    // Tempo meta must be present before channel events
    const trkBytes = Array.from(chunks0[0])
    const tempoIdx = trkBytes.findIndex(
      (_, i) => trkBytes[i] === 0xff && trkBytes[i + 1] === 0x51,
    )
    assert.ok(tempoIdx >= 0)

    const events = parseChannelEvents(chunks0[0])
    // 2 melodic notes (4 events) + 1 drum kick (2 events) = 6 events
    assert.equal(events.length, 6)
    // Channels preserved: melodic Ch 1 (0x90/0x80) and drum Ch 10 (0x99/0x89)
    assert.ok(events.some((e) => e.status === 0x90 && e.data1 === 64))
    assert.ok(events.some((e) => e.status === 0x99 && e.data1 === 36))
    // Tie at tick PPQ: Note Off (0x80) precedes Note On (0x90)
    const atPpq = events.filter((e) => e.tick === PPQ)
    assert.equal(atPpq.length, 2)
    assert.equal(atPpq[0].status, 0x80)
    assert.equal(atPpq[1].status, 0x90)

    // Explicit format: 1 keeps separate track chunks
    const smf1 = exportProjectToMidi(project, { format: 1 })
    const view1 = new DataView(smf1.buffer, smf1.byteOffset, smf1.byteLength)
    assert.equal(view1.getUint16(8, false), 1)
    assert.equal(view1.getUint16(10, false), 3) // meta + midi + drum
  })
})

describe('encodeStereoWav16', () => {
  it('creates a valid 44-byte stereo 16-bit interleaved RIFF/WAVE blob', async () => {
    const left = new Float32Array([0, 1, -1, 0.5])
    const right = new Float32Array([0, -1, 1, -0.5])
    const blob = encodeStereoWav16(left, right, 44100)

    assert.equal(blob.type, 'audio/wav')
    const bytes = new Uint8Array(await blob.arrayBuffer())
    const view = new DataView(bytes.buffer)

    assert.equal(readAscii(bytes, 0, 4), 'RIFF')
    assert.equal(readAscii(bytes, 8, 4), 'WAVE')
    assert.equal(readAscii(bytes, 12, 4), 'fmt ')
    assert.equal(view.getUint16(20, true), 1) // PCM
    assert.equal(view.getUint16(22, true), 2) // stereo
    assert.equal(view.getUint32(24, true), 44100)
    assert.equal(view.getUint16(32, true), 4) // blockAlign = 2 ch * 2 bytes
    assert.equal(view.getUint16(34, true), 16) // bitsPerSample
    assert.equal(readAscii(bytes, 36, 4), 'data')
    const expectedDataBytes = 4 * 4
    assert.equal(view.getUint32(40, true), expectedDataBytes)
    assert.equal(bytes.byteLength, 44 + expectedDataBytes)

    // Interleaved samples: [L0, R0, L1, R1, L2, R2, ...]
    assert.equal(view.getInt16(44, true), 0)
    assert.equal(view.getInt16(46, true), 0)
    assert.equal(view.getInt16(48, true), 32767)
    assert.equal(view.getInt16(50, true), -32768)
    assert.equal(view.getInt16(52, true), -32768)
    assert.equal(view.getInt16(54, true), 32767)
  })
})

function readInt24LE(bytes: Uint8Array, offset: number): number {
  const raw = bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16)
  return raw & 0x800000 ? raw | ~0xffffff : raw
}

describe('encodeStereoWav', () => {
  it('encodes 16-bit PCM identically via encodeStereoWav(..., 16)', async () => {
    const left = new Float32Array([0, 0.5, -1])
    const right = new Float32Array([1, -0.5, 0])
    const blob = encodeStereoWav(left, right, 48000, 16)
    const bytes = new Uint8Array(await blob.arrayBuffer())
    const view = new DataView(bytes.buffer)

    assert.equal(view.getUint16(20, true), 1) // PCM
    assert.equal(view.getUint16(32, true), 4) // blockAlign
    assert.equal(view.getUint16(34, true), 16) // bitsPerSample
    assert.equal(bytes.byteLength, 44 + 3 * 4)
  })

  it('encodes 24-bit signed little-endian PCM with clipping clamp', async () => {
    const left = new Float32Array([0, 1.5, -1.5, Number.NaN])
    const right = new Float32Array([-0.5, -1, 1, 0.5])
    const blob = encodeStereoWav(left, right, 48000, 24)
    const bytes = new Uint8Array(await blob.arrayBuffer())
    const view = new DataView(bytes.buffer)

    assert.equal(blob.type, 'audio/wav')
    assert.equal(readAscii(bytes, 0, 4), 'RIFF')
    assert.equal(readAscii(bytes, 8, 4), 'WAVE')
    assert.equal(view.getUint16(20, true), 1) // PCM
    assert.equal(view.getUint16(22, true), 2) // stereo
    assert.equal(view.getUint32(24, true), 48000)
    assert.equal(view.getUint32(28, true), 48000 * 6) // byteRate
    assert.equal(view.getUint16(32, true), 6) // blockAlign
    assert.equal(view.getUint16(34, true), 24) // bitsPerSample
    assert.equal(view.getUint32(40, true), 4 * 6)
    assert.equal(bytes.byteLength, 44 + 4 * 6)

    // Frame 0: L=0, R=-0.5
    assert.equal(readInt24LE(bytes, 44), 0)
    assert.equal(readInt24LE(bytes, 47), -4194304)
    // Frame 1: L=clamped +1 -> 8388607, R=-1 -> -8388608
    assert.equal(readInt24LE(bytes, 50), 8388607)
    assert.equal(readInt24LE(bytes, 53), -8388608)
    // Frame 2: L=clamped -1 -> -8388608, R=+1 -> 8388607
    assert.equal(readInt24LE(bytes, 56), -8388608)
    assert.equal(readInt24LE(bytes, 59), 8388607)
    // Frame 3: L=NaN -> 0
    assert.equal(readInt24LE(bytes, 62), 0)
  })

  it('encodes 32-bit IEEE Float stereo interleaved WAV', async () => {
    const left = new Float32Array([0.25, -0.75, 1.0])
    const right = new Float32Array([-0.25, 0.5, -1.0])
    const blob = encodeStereoWav(left, right, 44100, 32)
    const bytes = new Uint8Array(await blob.arrayBuffer())
    const view = new DataView(bytes.buffer)

    assert.equal(blob.type, 'audio/wav')
    assert.equal(view.getUint16(20, true), 3) // IEEE Float
    assert.equal(view.getUint16(22, true), 2) // stereo
    assert.equal(view.getUint32(24, true), 44100)
    assert.equal(view.getUint32(28, true), 44100 * 8) // byteRate
    assert.equal(view.getUint16(32, true), 8) // blockAlign
    assert.equal(view.getUint16(34, true), 32) // bitsPerSample
    assert.equal(view.getUint32(40, true), 3 * 8)
    assert.equal(bytes.byteLength, 44 + 3 * 8)

    assert.equal(view.getFloat32(44, true), 0.25)
    assert.equal(view.getFloat32(48, true), -0.25)
    assert.equal(view.getFloat32(52, true), -0.75)
    assert.equal(view.getFloat32(56, true), 0.5)
    assert.equal(view.getFloat32(60, true), 1.0)
    assert.equal(view.getFloat32(64, true), -1.0)
  })
})

describe('encodeStereoMp3', () => {
  it('encodes stereo audio at 128 kbps and 320 kbps with expected relative sizes', async () => {
    const sampleRate = 44100
    const frameCount = Math.round(sampleRate * 0.25)
    const left = new Float32Array(frameCount)
    const right = new Float32Array(frameCount)
    for (let i = 0; i < frameCount; i++) {
      left[i] = Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 0.6
      right[i] = Math.sin((2 * Math.PI * 554.37 * i) / sampleRate) * 0.6
    }

    const blob128 = await encodeStereoMp3(left, right, sampleRate, 128)
    const blob320 = await encodeStereoMp3(left, right, sampleRate, 320)

    assert.equal(blob128.type, 'audio/mpeg')
    assert.equal(blob320.type, 'audio/mpeg')
    assert.ok(blob128.size > 0)
    assert.ok(blob320.size > 0)
    assert.ok(
      blob128.size < blob320.size,
      `Expected 128 kbps (${blob128.size}) < 320 kbps (${blob320.size})`,
    )
  })
})

describe('buildExportFilename', () => {
  it('sanitizes forbidden characters, whitespace, and empty titles', () => {
    assert.equal(buildExportFilename('My:Song/Demo?* "v1"', 128, 'wav'), 'My_Song_Demo_v1_128bpm.wav')
    assert.equal(buildExportFilename('   ...   ', 120, 'mp3'), 'studiofork-project_120bpm.mp3')
    assert.equal(buildExportFilename('Night Drive', 999, 'mid'), 'Night_Drive_240bpm.mid')
  })
})
