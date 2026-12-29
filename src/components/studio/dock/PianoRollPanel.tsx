import { ChevronDown, ChevronUp, Music2, Plus, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import {
  clampMidiPitch,
  DEFAULT_MIDI_NOTE_VELOCITY,
  formatMidiPitch,
  MAX_MIDI_NOTES_PER_CLIP,
} from '../../../domain/midi.ts'
import { createDefaultMidiClip } from '../../../domain/seedProjects.ts'
import {
  getStepsPerBar,
  getTicksPerBar,
  getTicksPerBeat,
  TICKS_PER_SIXTEENTH,
} from '../../../domain/timebase.ts'
import { createId } from '../../../domain/uuid.ts'
import { useProjects } from '../../../state/projectsContext.ts'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import type { Clip, MidiNote, Tick } from '../../../types/studio.ts'
import styles from './PianoRollPanel.module.css'

const LENGTH_PRESETS: readonly { readonly label: string; readonly ticks: Tick }[] = [
  { label: '1/16', ticks: 120 },
  { label: '1/8', ticks: 240 },
  { label: '1/4', ticks: 480 },
  { label: '1/2', ticks: 960 },
]

const MIN_BASE_OCTAVE = 1
const MAX_BASE_OCTAVE = 6
const VISIBLE_SEMITONES = 24 // 2 octaves
const BLACK_PITCH_CLASSES = new Set([1, 3, 6, 8, 10])

function inferInitialBaseOctave(notes: readonly MidiNote[] | undefined): number {
  if (!notes || notes.length === 0) {
    return 3 // C3..B4
  }
  let sum = 0
  for (const n of notes) {
    sum += n.pitch
  }
  const avgPitch = sum / notes.length
  const centerOct = Math.floor(avgPitch / 12) - 1
  return Math.min(MAX_BASE_OCTAVE, Math.max(MIN_BASE_OCTAVE, centerOct - 1))
}

export function PianoRollPanel() {
  const { createMidiClip, upsertMidiNote, deleteMidiNote, isReadOnly } = useProjects()
  const {
    project,
    transport,
    ui,
    seek,
    selectClip,
    selectNote,
    triggerKeyNoteOn,
    triggerKeyNoteOff,
  } = useStudioSession()

  const snapshot = useSyncExternalStore(
    transport.subscribe,
    transport.getSnapshot,
    transport.getSnapshot,
  )
  const isInputLocked = snapshot.isInputLocked

  const selectedTrack =
    project.tracks.find((track) => track.id === ui.selectedTrackId) ?? null

  const activeClip: Clip | null = useMemo(() => {
    if (!selectedTrack || selectedTrack.kind !== 'midi') {
      return null
    }
    if (ui.selectedClipId) {
      const matched = selectedTrack.clips.find(
        (clip) => clip.id === ui.selectedClipId && clip.kind === 'midi',
      )
      if (matched) {
        return matched
      }
    }
    return selectedTrack.clips.find((clip) => clip.kind === 'midi') ?? null
  }, [selectedTrack, ui.selectedClipId])

  const [baseOctaveByClip, setBaseOctaveByClip] = useState<Readonly<Record<string, number>>>({})
  const [defaultLengthTicks, setDefaultLengthTicks] = useState<Tick>(240)
  const auditionTimerRef = useRef<number | null>(null)
  const auditionNoteIdRef = useRef<string | null>(null)
  const auditionSeqRef = useRef(0)
  const viewportRef = useRef<HTMLDivElement>(null)
  const playheadRef = useRef<HTMLDivElement>(null)

  // Center the pitch of the earliest note when opening a clip.
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const notes = viewport.querySelectorAll<HTMLElement>('[data-note-id]')
    let note = notes[0]
    if (!note) return
    for (const candidate of notes) {
      if (parseFloat(candidate.style.left) < parseFloat(note.style.left)) note = candidate
    }
    const offset = note.getBoundingClientRect().top - viewport.getBoundingClientRect().top
    viewport.scrollTop += offset - viewport.clientHeight / 2
  }, [activeClip?.id])

  const ticksPerBar = getTicksPerBar(project.timeSignature)
  const ticksPerBeat = getTicksPerBeat(project.timeSignature)
  const stepsPerBar = getStepsPerBar(project.timeSignature)
  const stepsPerBeat = Math.max(1, Math.round(ticksPerBeat / TICKS_PER_SIXTEENTH))

  const totalSteps = activeClip
    ? Math.max(stepsPerBar, Math.ceil(activeClip.durationTicks / TICKS_PER_SIXTEENTH))
    : 0
  const clipStartTick = activeClip?.startTick ?? 0
  const clipEndTick = activeClip ? activeClip.startTick + activeClip.durationTicks : 0
  const totalGridTicks = totalSteps * TICKS_PER_SIXTEENTH

  // Direct DOM ref playhead update inside the active MIDI clip range (0 React re-renders)
  useEffect(() => {
    if (!activeClip) {
      return
    }
    const updatePlayhead = (tick: number) => {
      const el = playheadRef.current
      if (!el) {
        return
      }
      if (tick < clipStartTick || tick > clipEndTick || totalGridTicks <= 0) {
        el.style.opacity = '0'
        return
      }
      const ratio = Math.min(1, Math.max(0, (tick - clipStartTick) / totalGridTicks))
      el.style.opacity = '1'
      el.style.left = `${ratio * 100}%`
    }

    updatePlayhead(transport.getCurrentTick())
    return transport.subscribeFrame(updatePlayhead)
  }, [activeClip, clipStartTick, clipEndTick, totalGridTicks, transport])

  useEffect(() => {
    return () => {
      if (auditionTimerRef.current !== null) {
        window.clearTimeout(auditionTimerRef.current)
      }
      if (auditionNoteIdRef.current) {
        triggerKeyNoteOff(auditionNoteIdRef.current)
        auditionNoteIdRef.current = null
      }
    }
  }, [triggerKeyNoteOff])

  const auditionPitch = (pitch: number) => {
    if (auditionTimerRef.current !== null) {
      window.clearTimeout(auditionTimerRef.current)
    }
    if (auditionNoteIdRef.current) {
      triggerKeyNoteOff(auditionNoteIdRef.current)
    }
    auditionSeqRef.current += 1
    const id = `pr:${pitch}:${auditionSeqRef.current}`
    auditionNoteIdRef.current = id
    triggerKeyNoteOn(id, pitch, 0.75)
    auditionTimerRef.current = window.setTimeout(() => {
      auditionTimerRef.current = null
      if (auditionNoteIdRef.current === id) {
        triggerKeyNoteOff(id)
        auditionNoteIdRef.current = null
      }
    }, 180)
  }

  if (!selectedTrack || selectedTrack.kind !== 'midi') {
    return (
      <div className={styles.emptyState}>
        <p className={styles.emptyText}>MIDI トラックを選択するとピアノロールで編集できます。</p>
      </div>
    )
  }

  const canEdit = !isReadOnly && !isInputLocked

  const handleCreateClip = () => {
    if (!canEdit) return
    const startTick = Math.floor(transport.getCurrentTick() / ticksPerBar) * ticksPerBar
    const clip = createDefaultMidiClip(`${selectedTrack.name} Clip`, startTick, undefined, ticksPerBar)
    createMidiClip(project.id, selectedTrack.id, clip)
    selectClip(selectedTrack.id, clip.id)
  }

  if (!activeClip) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyCard}>
          <Music2 size={20} aria-hidden="true" className={styles.emptyIcon} />
          <div className={styles.emptyMeta}>
            <p className={styles.emptyTitle}>{selectedTrack.name} に MIDI クリップがありません</p>
            <p className={styles.emptyText}>
              2 小節の空 MIDI クリップを作成して、1/16 グリッドでノートを打ち込めます。
            </p>
          </div>
          <button
            type="button"
            className={styles.createBtn}
            disabled={!canEdit}
            onClick={handleCreateClip}
          >
            <Plus size={15} aria-hidden="true" />
            <span>MIDI クリップを作成（2 小節）</span>
          </button>
        </div>
      </div>
    )
  }

  const clipKey = activeClip.id
  const baseOctave =
    baseOctaveByClip[clipKey] ?? inferInitialBaseOctave(activeClip.notes)
  const lowestPitch = (baseOctave + 1) * 12 // C{baseOctave}
  const pitches: number[] = []
  for (let offset = VISIBLE_SEMITONES - 1; offset >= 0; offset--) {
    const p = lowestPitch + offset
    if (p >= 0 && p <= 127) {
      pitches.push(p)
    }
  }

  const notes = activeClip.notes ?? []
  const trimStartTicks =
    typeof activeClip.trimStartTicks === 'number' &&
    Number.isFinite(activeClip.trimStartTicks) &&
    activeClip.trimStartTicks > 0
      ? Math.floor(activeClip.trimStartTicks)
      : 0
  const visibleNotes = notes.filter((note) => {
    const relStart = note.startTick - trimStartTicks
    return relStart >= 0 && relStart < activeClip.durationTicks
  })
  const selectedNote =
    (ui.selectedNoteId ? visibleNotes.find((n) => n.id === ui.selectedNoteId) : null) ?? null

  const setBaseOctave = (next: number) => {
    const clamped = Math.min(MAX_BASE_OCTAVE, Math.max(MIN_BASE_OCTAVE, next))
    setBaseOctaveByClip((prev) => ({ ...prev, [clipKey]: clamped }))
  }

  const handleCellClick = (pitch: number, stepIndex: number) => {
    if (!canEdit) return
    const startTick = trimStartTicks + stepIndex * TICKS_PER_SIXTEENTH
    // If clicking an existing note cell, select it instead of stacking duplicates
    const existing = visibleNotes.find(
      (n) =>
        n.pitch === pitch &&
        startTick >= n.startTick &&
        startTick < n.startTick + n.durationTicks,
    )
    if (existing && existing.id) {
      selectNote(existing.id)
      auditionPitch(existing.pitch)
      return
    }
    const newId = createId()
    const newNote: MidiNote = {
      id: newId,
      startTick,
      durationTicks: defaultLengthTicks,
      pitch,
      velocity: DEFAULT_MIDI_NOTE_VELOCITY,
    }
    upsertMidiNote(project.id, selectedTrack.id, activeClip.id, newNote)
    selectNote(newId)
    auditionPitch(pitch)
  }

  const handleShiftPitch = (delta: number) => {
    if (!canEdit || !selectedNote || !selectedNote.id) return
    const nextPitch = clampMidiPitch(selectedNote.pitch + delta)
    if (nextPitch === selectedNote.pitch) return
    upsertMidiNote(project.id, selectedTrack.id, activeClip.id, {
      ...selectedNote,
      pitch: nextPitch,
    })
    auditionPitch(nextPitch)
  }

  const handleSetLength = (ticks: Tick) => {
    setDefaultLengthTicks(ticks)
    if (!canEdit || !selectedNote || !selectedNote.id) return
    if (selectedNote.durationTicks === ticks) return
    upsertMidiNote(project.id, selectedTrack.id, activeClip.id, {
      ...selectedNote,
      durationTicks: ticks,
    })
  }

  const handleDeleteNote = () => {
    if (!canEdit || !selectedNote || !selectedNote.id) return
    deleteMidiNote(project.id, selectedTrack.id, activeClip.id, selectedNote.id)
    selectNote(null)
  }

  const rangeLabel = `${formatMidiPitch(lowestPitch)}–${formatMidiPitch(
    Math.min(127, lowestPitch + VISIBLE_SEMITONES - 1),
  )}`

  return (
    <div className={styles.panel} data-testid="piano-roll-panel">
      <div className={styles.topBar}>
        <div className={styles.clipMeta}>
          <span
            className={styles.colorDot}
            style={{ backgroundColor: selectedTrack.color }}
            aria-hidden="true"
          />
          <span className={styles.trackLabel}>{selectedTrack.name}</span>
          <span className={styles.sep} aria-hidden="true">/</span>
          <span className={styles.clipLabel}>{activeClip.name}</span>
          <span className={`${styles.noteCount} tabular-nums`}>
            {notes.length}/{MAX_MIDI_NOTES_PER_CLIP}
          </span>
        </div>

        <div className={styles.actionBar} role="toolbar" aria-label="ピアノロール操作バー">
          <div className={styles.btnGroup}>
            <button
              type="button"
              className={styles.toolBtn}
              disabled={baseOctave <= MIN_BASE_OCTAVE}
              onClick={() => setBaseOctave(baseOctave - 1)}
              aria-label="オクターブを下げる"
            >
              <ChevronDown size={14} aria-hidden="true" />
              <span>Oct −</span>
            </button>
            <span className={`${styles.rangeBadge} tabular-nums`}>{rangeLabel}</span>
            <button
              type="button"
              className={styles.toolBtn}
              disabled={baseOctave >= MAX_BASE_OCTAVE}
              onClick={() => setBaseOctave(baseOctave + 1)}
              aria-label="オクターブを上げる"
            >
              <span>Oct +</span>
              <ChevronUp size={14} aria-hidden="true" />
            </button>
          </div>

          <div className={styles.btnGroup}>
            <button
              type="button"
              className={styles.toolBtn}
              disabled={!canEdit || !selectedNote || selectedNote.pitch <= 0}
              onClick={() => handleShiftPitch(-1)}
              aria-label="選択ノートの音程を1半音下げる"
            >
              −1半音
            </button>
            <span className={`${styles.selectedPitch} tabular-nums`} data-testid="selected-note-pitch">
              {selectedNote ? formatMidiPitch(selectedNote.pitch) : '未選択'}
            </span>
            <button
              type="button"
              className={styles.toolBtn}
              disabled={!canEdit || !selectedNote || selectedNote.pitch >= 127}
              onClick={() => handleShiftPitch(1)}
              aria-label="選択ノートの音程を1半音上げる"
            >
              +1半音
            </button>
          </div>

          <div className={styles.btnGroup} role="group" aria-label="ノート長さ">
            {LENGTH_PRESETS.map((preset) => {
              const active = selectedNote
                ? selectedNote.durationTicks === preset.ticks
                : defaultLengthTicks === preset.ticks
              return (
                <button
                  key={preset.label}
                  type="button"
                  className={`${styles.lenBtn} ${active ? styles.lenBtnActive : ''}`}
                  disabled={!canEdit}
                  onClick={() => handleSetLength(preset.ticks)}
                  aria-pressed={active}
                  aria-label={`ノート長さを ${preset.label} に設定`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            className={styles.deleteBtn}
            disabled={!canEdit || !selectedNote}
            onClick={handleDeleteNote}
            aria-label="選択ノートを削除"
            data-testid="piano-roll-delete-note"
          >
            <Trash2 size={14} aria-hidden="true" />
            <span>削除</span>
          </button>
        </div>
      </div>

      <div ref={viewportRef} className={styles.gridScroll} role="region" aria-label="ピアノロールのタイムライン">
        <div
          className={styles.rollGrid}
          style={{
            ['--step-count' as string]: String(totalSteps),
            ['--steps-per-bar' as string]: String(stepsPerBar),
            ['--steps-per-beat' as string]: String(stepsPerBeat),
            ['--track-accent' as string]: selectedTrack.color,
          }}
        >
          {/* Step header */}
          <div className={styles.stepHeaderRow}>
            <span className={styles.keyColHeader}>音程</span>
            <div
              className={styles.stepHeaderCells}
              data-locked={isInputLocked ? 'true' : undefined}
              onClick={(event) => {
                if (isInputLocked) return
                const rect = event.currentTarget.getBoundingClientRect()
                if (rect.width <= 0) return
                const x = Math.max(0, Math.min(rect.width - 1, event.clientX - rect.left))
                const stepIndex = Math.min(totalSteps - 1, Math.floor((x / rect.width) * totalSteps))
                seek(activeClip.startTick + stepIndex * TICKS_PER_SIXTEENTH)
              }}
            >
              {Array.from({ length: totalSteps }, (_, stepIdx) => (
                <span
                  key={stepIdx}
                  className={`${styles.stepHeaderCell} ${
                    stepIdx % stepsPerBar === 0
                      ? styles.stepBarStart
                      : stepIdx % stepsPerBeat === 0
                        ? styles.stepBeatStart
                        : ''
                  } tabular-nums`}
                >
                  {stepIdx % stepsPerBeat === 0
                    ? `${Math.floor(stepIdx / stepsPerBar) + 1}.${Math.floor((stepIdx % stepsPerBar) / stepsPerBeat) + 1}`
                    : ''}
                </span>
              ))}
            </div>
          </div>

          {/* Linked playhead line */}
          <div className={styles.playheadLayer} aria-hidden="true">
            <div
              ref={playheadRef}
              className={styles.playheadLine}
              data-testid="piano-roll-playhead"
            />
          </div>

          {/* Pitch rows */}
          {pitches.map((pitch) => {
            const isBlack = BLACK_PITCH_CLASSES.has(pitch % 12)
            const isC = pitch % 12 === 0
            const rowNotes = visibleNotes.filter((note) => note.pitch === pitch)
            return (
              <div
                key={pitch}
                className={`${styles.pitchRow} ${isBlack ? styles.pitchRowBlack : ''} ${
                  isC ? styles.pitchRowC : ''
                }`}
              >
                <button
                  type="button"
                  className={`${styles.keyLabelBtn} ${isBlack ? styles.keyLabelBlack : ''}`}
                  onClick={() => auditionPitch(pitch)}
                  aria-label={`鍵盤 ${formatMidiPitch(pitch)} を試聴`}
                >
                  <span className="tabular-nums">{formatMidiPitch(pitch)}</span>
                </button>

                <div
                  className={styles.rowTrack}
                  data-disabled={!canEdit ? 'true' : undefined}
                  onClick={(event) => {
                    if (!canEdit) return
                    const rect = event.currentTarget.getBoundingClientRect()
                    if (rect.width <= 0) return
                    const x = Math.max(0, Math.min(rect.width - 1, event.clientX - rect.left))
                    const stepIndex = Math.min(totalSteps - 1, Math.floor((x / rect.width) * totalSteps))
                    handleCellClick(pitch, stepIndex)
                  }}
                >
                  {rowNotes.map((note, idx) => {
                    const noteId = note.id ?? `note-${pitch}-${idx}`
                    const relStart = note.startTick - trimStartTicks
                    const leftPct = (relStart / (totalSteps * TICKS_PER_SIXTEENTH)) * 100
                    const widthPct = Math.max(
                      100 / totalSteps,
                      (note.durationTicks / (totalSteps * TICKS_PER_SIXTEENTH)) * 100,
                    )
                    const isSelected = ui.selectedNoteId === note.id
                    return (
                      <button
                        key={noteId}
                        type="button"
                        data-note-id={note.id}
                        data-selected={isSelected ? 'true' : undefined}
                        className={`${styles.noteBar} ${isSelected ? styles.noteBarSelected : ''}`}
                        style={{
                          left: `${leftPct}%`,
                          width: `${Math.min(100 - leftPct, widthPct)}%`,
                        }}
                        aria-label={`ノート ${formatMidiPitch(note.pitch)} (${note.durationTicks} ticks)`}
                        aria-pressed={isSelected}
                        onClick={(e) => {
                          e.stopPropagation()
                          selectNote(note.id ?? null)
                          auditionPitch(note.pitch)
                        }}
                      />
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
