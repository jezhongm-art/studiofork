import {
  MAX_PROJECT_TICKS,
  MIN_CLIP_TICKS,
  type Clip,
  type MidiNote,
  type Project,
  type Tick,
} from '../types/studio.ts'
import { createId } from './uuid.ts'

export const MAX_MIDI_NOTES_PER_CLIP = 1024 as const
export const MAX_MIDI_NOTES_PER_PROJECT = 4096 as const
export const DEFAULT_MIDI_NOTE_VELOCITY = 0.8 as const
export const MIN_MIDI_NOTE_TICKS = 60 as const // 32nd note at 480 PPQ
export const COUNT_IN_PREROLL_MS = 120 as const

const PITCH_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

export function midiPitchToHz(pitch: number): number {
  return 440 * Math.pow(2, (pitch - 69) / 12)
}

export function clampMidiPitch(pitch: number): number {
  if (!Number.isFinite(pitch)) {
    return 60
  }
  return Math.min(127, Math.max(0, Math.round(pitch)))
}

export function formatMidiPitch(pitch: number): string {
  const clamped = clampMidiPitch(pitch)
  const name = PITCH_NAMES[clamped % 12]
  const octave = Math.floor(clamped / 12) - 1
  return `${name}${octave}`
}

export type ParsedMidiMessage =
  | {
      readonly type: 'noteon'
      readonly channel: number
      readonly pitch: number
      readonly velocity: number
    }
  | {
      readonly type: 'noteoff'
      readonly channel: number
      readonly pitch: number
    }

/**
 * Parses raw MIDI byte streams into Note-On / Note-Off events.
 * Treats 0x9n with velocity === 0 as Note-Off; ignores CC/PitchBend/SysEx safely.
 */
export function parseMidiMessage(
  data: ArrayLike<number> | null | undefined,
): ParsedMidiMessage | null {
  if (!data || data.length < 2) {
    return null
  }
  const statusByte = data[0] & 0xff
  const command = statusByte & 0xf0
  if (command !== 0x80 && command !== 0x90) {
    return null
  }
  const channel = statusByte & 0x0f
  const pitch = clampMidiPitch(data[1] & 0x7f)
  const rawVelocity = data.length >= 3 ? data[2] & 0x7f : 0

  if (command === 0x80 || rawVelocity === 0) {
    return { type: 'noteoff', channel, pitch }
  }
  return {
    type: 'noteon',
    channel,
    pitch,
    velocity: Math.max(0.05, Math.min(1, rawVelocity / 127)),
  }
}

export function countProjectMidiNotes(project: Project): number {
  let total = 0
  for (const track of project.tracks) {
    for (const clip of track.clips) {
      if (clip.kind === 'midi' && clip.notes) {
        total += clip.notes.length
      }
    }
  }
  return total
}

function compareMidiNotes(a: MidiNote, b: MidiNote): number {
  if (a.startTick !== b.startTick) {
    return a.startTick - b.startTick
  }
  if (a.pitch !== b.pitch) {
    return a.pitch - b.pitch
  }
  return (a.id ?? '').localeCompare(b.id ?? '')
}

export function upsertMidiNoteInClip(
  clip: Clip,
  note: MidiNote,
  currentProjectNoteCount: number,
  idFactory: () => string = createId,
): Clip {
  if (clip.kind !== 'midi') {
    return clip
  }
  const currentNotes = clip.notes ?? []
  const noteId =
    typeof note.id === 'string' && note.id.trim().length > 0
      ? note.id.trim()
      : idFactory()
  const existingIndex = currentNotes.findIndex((item) => item.id === noteId)
  const isAdding = existingIndex === -1

  if (
    isAdding &&
    (currentNotes.length >= MAX_MIDI_NOTES_PER_CLIP ||
      currentProjectNoteCount >= MAX_MIDI_NOTES_PER_PROJECT)
  ) {
    return clip
  }

  const maxStart = Math.max(0, MAX_PROJECT_TICKS - clip.startTick - MIN_MIDI_NOTE_TICKS)
  const safeStart = Math.min(maxStart, Math.max(0, Math.round(note.startTick)))
  const maxDur = Math.max(MIN_MIDI_NOTE_TICKS, MAX_PROJECT_TICKS - clip.startTick - safeStart)
  const safeDur = Math.min(maxDur, Math.max(MIN_MIDI_NOTE_TICKS, Math.round(note.durationTicks)))
  const safePitch = clampMidiPitch(note.pitch)
  const safeVelocity =
    typeof note.velocity === 'number' && Number.isFinite(note.velocity)
      ? Math.min(1, Math.max(0.05, note.velocity))
      : DEFAULT_MIDI_NOTE_VELOCITY

  const normalized: MidiNote = {
    id: noteId,
    startTick: safeStart,
    durationTicks: safeDur,
    pitch: safePitch,
    velocity: safeVelocity,
  }

  const nextNotes = isAdding
    ? [...currentNotes, normalized]
    : currentNotes.map((item, idx) => (idx === existingIndex ? normalized : item))
  nextNotes.sort(compareMidiNotes)

  const trimStart =
    typeof clip.trimStartTicks === 'number' &&
    Number.isFinite(clip.trimStartTicks) &&
    clip.trimStartTicks > 0
      ? Math.floor(clip.trimStartTicks)
      : 0
  const requiredDuration = Math.max(MIN_CLIP_TICKS, safeStart - trimStart + safeDur)
  const nextDurationTicks = Math.min(
    MAX_PROJECT_TICKS - clip.startTick,
    Math.max(clip.durationTicks, requiredDuration),
  )

  return {
    ...clip,
    assetId: null,
    durationTicks: nextDurationTicks,
    notes: nextNotes,
  }
}

export function deleteMidiNoteInClip(clip: Clip, noteId: string): Clip {
  if (clip.kind !== 'midi' || !clip.notes || clip.notes.length === 0) {
    return clip
  }
  const nextNotes = clip.notes.filter((note) => note.id !== noteId)
  if (nextNotes.length === clip.notes.length) {
    return clip
  }
  return {
    ...clip,
    notes: nextNotes,
  }
}

interface ActiveRecordedNote {
  readonly pitch: number
  readonly velocity: number
  readonly relStartTick: Tick
}

interface PrerollHeldNote {
  readonly pitch: number
  readonly velocity: number
  readonly pressedMs: number
}

export interface MidiRecordingSessionOptions {
  readonly existingProjectNoteCount?: number
  readonly idFactory?: () => string
}

export interface MidiRecordingFinalResult {
  readonly startTick: Tick
  readonly durationTicks: Tick
  readonly notes: readonly MidiNote[]
  readonly limitReached: boolean
}

export interface MidiRecordingSession {
  recordPrerollNoteOn(sourceKey: string, pitch: number, velocity: number, nowMs: number): void
  recordPrerollNoteOff(sourceKey: string): void
  beginRecording(recordStartTick: Tick, recordingStartMs: number): void
  noteOn(sourceKey: string, pitch: number, velocity: number, currentTick: Tick): void
  noteOff(sourceKey: string, currentTick: Tick): void
  releaseBySourcePrefix(prefix: string, currentTick: Tick): void
  finalize(endTick: Tick): MidiRecordingFinalResult
  getActiveCount(): number
}

/**
 * Pure finite-state machine for linear non-destructive MIDI recording.
 * Isolates held notes by input source key, auto-closes re-triggered notes,
 * snaps late count-in preroll notes (<= 120ms before start) to tick 0,
 * closes stuck notes on stop/disconnect/hide, and enforces clip/project note caps.
 */
export function createMidiRecordingSession(
  options: MidiRecordingSessionOptions = {},
): MidiRecordingSession {
  const idFactory = options.idFactory ?? createId
  const existingCount = Math.max(0, options.existingProjectNoteCount ?? 0)
  const remainingProjectBudget = Math.max(0, MAX_MIDI_NOTES_PER_PROJECT - existingCount)
  const maxAllowedNotes = Math.min(MAX_MIDI_NOTES_PER_CLIP, remainingProjectBudget)

  let recordStartTick: Tick = 0
  let started = false
  let finalized = false
  let limitReached = false

  const prerollHeld = new Map<string, PrerollHeldNote>()
  const activeNotes = new Map<string, ActiveRecordedNote>()
  const completedNotes: MidiNote[] = []

  function canAcceptMoreNotes(): boolean {
    return completedNotes.length + activeNotes.size < maxAllowedNotes
  }

  function closeActiveNote(sourceKey: string, endAbsTick: Tick): void {
    const active = activeNotes.get(sourceKey)
    if (!active) {
      return
    }
    activeNotes.delete(sourceKey)
    const relEnd = Math.max(0, Math.round(endAbsTick - recordStartTick))
    const rawDur = Math.max(MIN_MIDI_NOTE_TICKS, relEnd - active.relStartTick)
    const maxDur = Math.max(
      MIN_MIDI_NOTE_TICKS,
      MAX_PROJECT_TICKS - recordStartTick - active.relStartTick,
    )
    const durationTicks = Math.min(maxDur, rawDur)
    if (completedNotes.length < maxAllowedNotes) {
      completedNotes.push({
        id: idFactory(),
        startTick: active.relStartTick,
        durationTicks,
        pitch: active.pitch,
        velocity: active.velocity,
      })
    } else {
      limitReached = true
    }
  }

  return {
    recordPrerollNoteOn(sourceKey, pitch, velocity, nowMs) {
      if (started || finalized) {
        return
      }
      prerollHeld.set(sourceKey, {
        pitch: clampMidiPitch(pitch),
        velocity: Math.max(0.05, Math.min(1, Number.isFinite(velocity) ? velocity : DEFAULT_MIDI_NOTE_VELOCITY)),
        pressedMs: nowMs,
      })
    },

    recordPrerollNoteOff(sourceKey) {
      prerollHeld.delete(sourceKey)
    },

    beginRecording(startTick, recordingStartMs) {
      if (started || finalized) {
        return
      }
      recordStartTick = Math.max(0, Math.min(MAX_PROJECT_TICKS, Math.round(startTick)))
      started = true

      for (const [sourceKey, held] of prerollHeld.entries()) {
        const deltaMs = recordingStartMs - held.pressedMs
        if (deltaMs >= 0 && deltaMs <= COUNT_IN_PREROLL_MS) {
          if (canAcceptMoreNotes()) {
            activeNotes.set(sourceKey, {
              pitch: held.pitch,
              velocity: held.velocity,
              relStartTick: 0,
            })
          } else {
            limitReached = true
          }
        }
      }
      prerollHeld.clear()
    },

    noteOn(sourceKey, pitch, velocity, currentTick) {
      if (!started || finalized) {
        return
      }
      // Close any existing held note on the same source key (re-trigger)
      if (activeNotes.has(sourceKey)) {
        closeActiveNote(sourceKey, currentTick)
      }
      if (!canAcceptMoreNotes()) {
        limitReached = true
        return
      }
      const relStartTick = Math.max(
        0,
        Math.min(
          MAX_PROJECT_TICKS - recordStartTick - MIN_MIDI_NOTE_TICKS,
          Math.round(currentTick - recordStartTick),
        ),
      )
      activeNotes.set(sourceKey, {
        pitch: clampMidiPitch(pitch),
        velocity: Math.max(
          0.05,
          Math.min(1, Number.isFinite(velocity) ? velocity : DEFAULT_MIDI_NOTE_VELOCITY),
        ),
        relStartTick,
      })
    },

    noteOff(sourceKey, currentTick) {
      if (!started || finalized) {
        prerollHeld.delete(sourceKey)
        return
      }
      closeActiveNote(sourceKey, currentTick)
    },

    releaseBySourcePrefix(prefix, currentTick) {
      for (const key of Array.from(prerollHeld.keys())) {
        if (key.startsWith(prefix)) {
          prerollHeld.delete(key)
        }
      }
      if (!started || finalized) {
        return
      }
      for (const key of Array.from(activeNotes.keys())) {
        if (key.startsWith(prefix)) {
          closeActiveNote(key, currentTick)
        }
      }
    },

    finalize(endTick) {
      if (!finalized) {
        finalized = true
        const safeEnd = Math.max(recordStartTick, Math.round(endTick))
        for (const key of Array.from(activeNotes.keys())) {
          closeActiveNote(key, safeEnd)
        }
        prerollHeld.clear()
      }

      if (completedNotes.length === 0) {
        return {
          startTick: recordStartTick,
          durationTicks: 0,
          notes: [],
          limitReached,
        }
      }

      completedNotes.sort(compareMidiNotes)
      let maxNoteEnd = 0
      for (const note of completedNotes) {
        const noteEnd = note.startTick + note.durationTicks
        if (noteEnd > maxNoteEnd) {
          maxNoteEnd = noteEnd
        }
      }
      const elapsedTicks = Math.max(0, Math.round(endTick) - recordStartTick)
      const rawDuration = Math.max(MIN_CLIP_TICKS, elapsedTicks, maxNoteEnd)
      const durationTicks = Math.min(
        Math.max(MIN_CLIP_TICKS, MAX_PROJECT_TICKS - recordStartTick),
        rawDuration,
      )

      return {
        startTick: recordStartTick,
        durationTicks,
        notes: [...completedNotes],
        limitReached,
      }
    },

    getActiveCount() {
      return activeNotes.size
    },
  }
}
