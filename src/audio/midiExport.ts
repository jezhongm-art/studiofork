import { isTrackAudible } from '../domain/audible.ts'
import {
  clampBpm,
  getEffectiveClipDurationTicks,
  sanitizeTimeSignature,
  TICKS_PER_SIXTEENTH,
} from '../domain/timebase.ts'
import { PPQ, type Project, type Tick, type Track } from '../types/studio.ts'

const GM_DRUM_KICK = 36
const GM_DRUM_SNARE = 38
const GM_DRUM_CLAP = 39
const GM_DRUM_HIHAT = 42
const MIDI_DRUM_CHANNEL = 9 // 0-indexed channel 9 === MIDI Ch 10

const encoder = new TextEncoder()

interface RawMidiEvent {
  readonly tick: Tick
  readonly order: 0 | 1 // 0 = Note Off (first on tie), 1 = Note On
  readonly note: number
  readonly bytes: readonly number[]
}

function encodeVlq(value: number): number[] {
  let v = Math.max(0, Math.floor(value))
  const bytes = [v & 0x7f]
  v >>>= 7
  while (v > 0) {
    bytes.push((v & 0x7f) | 0x80)
    v >>>= 7
  }
  bytes.reverse()
  return bytes
}

function pushUint16BE(out: number[], value: number): void {
  out.push((value >>> 8) & 0xff, value & 0xff)
}

function pushUint32BE(out: number[], value: number): void {
  out.push(
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  )
}

function pushAscii(out: number[], text: string): void {
  for (let i = 0; i < text.length; i++) {
    out.push(text.charCodeAt(i) & 0x7f)
  }
}

function buildTrackChunk(data: readonly number[]): number[] {
  const chunk: number[] = []
  pushAscii(chunk, 'MTrk')
  pushUint32BE(chunk, data.length)
  for (let i = 0; i < data.length; i++) {
    chunk.push(data[i])
  }
  return chunk
}

function pushTrackNameMeta(out: number[], name: string): void {
  const trimmed = name.trim()
  if (!trimmed) {
    return
  }
  const utf8 = encoder.encode(trimmed)
  out.push(0x00, 0xff, 0x03, ...encodeVlq(utf8.length))
  for (let i = 0; i < utf8.length; i++) {
    out.push(utf8[i])
  }
}

function resolveDrumNote(rowId: string, rowLabel: string): number {
  const key = `${rowId} ${rowLabel}`.toLowerCase()
  if (key.includes('kick')) {
    return GM_DRUM_KICK
  }
  if (key.includes('snare')) {
    return GM_DRUM_SNARE
  }
  if (key.includes('hat') || key.includes('hh')) {
    return GM_DRUM_HIHAT
  }
  if (key.includes('clap')) {
    return GM_DRUM_CLAP
  }
  return GM_DRUM_CLAP
}

function collectMidiTrackEvents(track: Track, channel: number, bpm: number): RawMidiEvent[] {
  const events: RawMidiEvent[] = []
  for (const clip of track.clips) {
    if (clip.kind !== 'midi' || !clip.notes || clip.notes.length === 0) {
      continue
    }
    const clipStart = clip.startTick
    const clipDuration = getEffectiveClipDurationTicks(clip, bpm)
    const clipEnd = clipStart + clipDuration
    const trimStart =
      typeof clip.trimStartTicks === 'number' &&
      Number.isFinite(clip.trimStartTicks) &&
      clip.trimStartTicks > 0
        ? Math.floor(clip.trimStartTicks)
        : 0
    for (const note of clip.notes) {
      const relStart = note.startTick - trimStart
      if (relStart < 0 || relStart >= clipDuration) {
        continue
      }
      const noteStart = clipStart + relStart
      if (noteStart >= clipEnd) {
        continue
      }
      const noteEnd = Math.min(clipEnd, noteStart + Math.max(1, note.durationTicks))
      if (noteEnd <= noteStart) {
        continue
      }
      const pitch = Math.max(0, Math.min(127, Math.round(note.pitch)))
      const velocity = Math.max(1, Math.min(127, Math.round((note.velocity ?? 0.8) * 127)))
      events.push({
        tick: noteStart,
        order: 1,
        note: pitch,
        bytes: [0x90 | channel, pitch, velocity],
      })
      events.push({
        tick: noteEnd,
        order: 0,
        note: pitch,
        bytes: [0x80 | channel, pitch, 0],
      })
    }
  }
  return events
}

function collectDrumTrackEvents(track: Track, bpm: number): RawMidiEvent[] {
  const events: RawMidiEvent[] = []
  for (const clip of track.clips) {
    if (clip.kind !== 'pattern' || !clip.pattern) {
      continue
    }
    const clipStart = clip.startTick
    const clipEnd = clipStart + getEffectiveClipDurationTicks(clip, bpm)
    const stepsPerBar = clip.pattern.stepsPerBar
    for (let stepNum = 0; ; stepNum++) {
      const tick = clipStart + stepNum * TICKS_PER_SIXTEENTH
      if (tick >= clipEnd) {
        break
      }
      const stepIndex = ((stepNum % stepsPerBar) + stepsPerBar) % stepsPerBar
      const noteEnd = Math.min(clipEnd, tick + TICKS_PER_SIXTEENTH)
      for (const row of clip.pattern.rows) {
        if (!row.steps[stepIndex]) {
          continue
        }
        const pitch = resolveDrumNote(row.id, row.label)
        events.push({
          tick,
          order: 1,
          note: pitch,
          bytes: [0x90 | MIDI_DRUM_CHANNEL, pitch, 100],
        })
        events.push({
          tick: noteEnd,
          order: 0,
          note: pitch,
          bytes: [0x80 | MIDI_DRUM_CHANNEL, pitch, 0],
        })
      }
    }
  }
  return events
}

function appendEncodedEvents(data: number[], events: RawMidiEvent[]): number[] {
  events.sort((a, b) => a.tick - b.tick || a.order - b.order || a.note - b.note)
  let prevTick = 0
  for (const event of events) {
    const delta = Math.max(0, event.tick - prevTick)
    prevTick = event.tick
    data.push(...encodeVlq(delta), ...event.bytes)
  }
  // End of Track meta event
  data.push(0x00, 0xff, 0x2f, 0x00)
  return data
}

function nextMelodicChannel(index: number): number {
  const ch = index % 15
  // Skip MIDI channel 9 (1-based Ch 10, reserved for GM drums)
  return ch >= MIDI_DRUM_CHANNEL ? ch + 1 : ch
}

function collectTargetTrackEvents(
  tracks: readonly Track[],
  bpm: number,
): { readonly name: string; readonly events: RawMidiEvent[] }[] {
  const collected: { readonly name: string; readonly events: RawMidiEvent[] }[] = []
  let melodicChannelIdx = 0
  for (const track of tracks) {
    if (track.kind === 'midi') {
      const channel = nextMelodicChannel(melodicChannelIdx++)
      const events = collectMidiTrackEvents(track, channel, bpm)
      if (events.length > 0) {
        collected.push({ name: track.name, events })
      }
    } else if (track.kind === 'drum') {
      const events = collectDrumTrackEvents(track, bpm)
      if (events.length > 0) {
        collected.push({ name: track.name, events })
      }
    }
  }
  return collected
}

export type MidiFileFormat = 0 | 1

export interface ExportProjectToMidiOptions {
  readonly onlyTrackId?: string
  readonly format?: MidiFileFormat
}

/**
 * Export audible MIDI and Drum tracks (or a single specified track) of a project
 * as a Standard MIDI File (Format 1 or Format 0, 480 PPQ, dynamic time signature).
 */
export function exportProjectToMidi(
  project: Project,
  options?: ExportProjectToMidiOptions,
): Uint8Array<ArrayBuffer> {
  const format: MidiFileFormat = options?.format === 0 ? 0 : 1
  const bpm = clampBpm(project.bpm)
  const mpqn = Math.round(60_000_000 / bpm)
  const ts = sanitizeTimeSignature(project.timeSignature)
  const tsDenominatorPow = Math.max(0, Math.round(Math.log2(ts.denominator)))

  // Shared meta events at tick 0: project title, time signature, tempo
  const metaHeader: number[] = []
  pushTrackNameMeta(metaHeader, project.title)
  // Time signature: FF 58 04 nn dd 18 08 (24 MIDI clocks/quarter, 8 32nd-notes/24 clocks)
  metaHeader.push(0x00, 0xff, 0x58, 0x04, ts.numerator & 0xff, tsDenominatorPow & 0xff, 0x18, 0x08)
  // Tempo meta: microseconds per quarter note (3 bytes BE)
  metaHeader.push(
    0x00,
    0xff,
    0x51,
    0x03,
    (mpqn >>> 16) & 0xff,
    (mpqn >>> 8) & 0xff,
    mpqn & 0xff,
  )

  const onlyTrackId = options?.onlyTrackId
  const targetTracks = onlyTrackId
    ? project.tracks.filter((track) => track.id === onlyTrackId)
    : project.tracks.filter((track) => isTrackAudible(track, project.tracks))

  const collectedTracks = collectTargetTrackEvents(targetTracks, bpm)
  const trackChunks: number[][] = []

  if (format === 0) {
    const mergedEvents: RawMidiEvent[] = []
    for (const entry of collectedTracks) {
      for (const event of entry.events) {
        mergedEvents.push(event)
      }
    }
    trackChunks.push(buildTrackChunk(appendEncodedEvents([...metaHeader], mergedEvents)))
  } else {
    trackChunks.push(buildTrackChunk([...metaHeader, 0x00, 0xff, 0x2f, 0x00]))
    for (const entry of collectedTracks) {
      const trackData: number[] = []
      pushTrackNameMeta(trackData, entry.name)
      trackChunks.push(buildTrackChunk(appendEncodedEvents(trackData, entry.events)))
    }
  }

  const header: number[] = []
  pushAscii(header, 'MThd')
  pushUint32BE(header, 6)
  pushUint16BE(header, format)
  pushUint16BE(header, trackChunks.length)
  pushUint16BE(header, PPQ)

  let totalLength = header.length
  for (const chunk of trackChunks) {
    totalLength += chunk.length
  }

  const output = new Uint8Array(new ArrayBuffer(totalLength))
  let offset = 0
  output.set(header, offset)
  offset += header.length
  for (const chunk of trackChunks) {
    output.set(chunk, offset)
    offset += chunk.length
  }
  return output
}
