import { Grid2x2, Piano } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import styles from './InstrumentPanel.module.css'

type InstrumentView = 'keys' | 'pads'

interface KeySpec {
  readonly id: string
  readonly note: string
  readonly midiPitch: number
  readonly isBlack: boolean
  readonly blackOffsetIndex?: number
}

const OCTAVE_KEYS: readonly KeySpec[] = [
  { id: 'C4', note: 'C4', midiPitch: 60, isBlack: false },
  { id: 'D4', note: 'D4', midiPitch: 62, isBlack: false },
  { id: 'E4', note: 'E4', midiPitch: 64, isBlack: false },
  { id: 'F4', note: 'F4', midiPitch: 65, isBlack: false },
  { id: 'G4', note: 'G4', midiPitch: 67, isBlack: false },
  { id: 'A4', note: 'A4', midiPitch: 69, isBlack: false },
  { id: 'B4', note: 'B4', midiPitch: 71, isBlack: false },
  { id: 'C5', note: 'C5', midiPitch: 72, isBlack: false },
  { id: 'Cs4', note: 'C#4', midiPitch: 61, isBlack: true, blackOffsetIndex: 0 },
  { id: 'Ds4', note: 'D#4', midiPitch: 63, isBlack: true, blackOffsetIndex: 1 },
  { id: 'Fs4', note: 'F#4', midiPitch: 66, isBlack: true, blackOffsetIndex: 3 },
  { id: 'Gs4', note: 'G#4', midiPitch: 68, isBlack: true, blackOffsetIndex: 4 },
  { id: 'As4', note: 'A#4', midiPitch: 70, isBlack: true, blackOffsetIndex: 5 },
]

const PAD_LABELS = [
  'Kick 1',
  'Kick 2',
  'Snare 1',
  'Rim',
  'Clap',
  'Closed HH',
  'Open HH',
  'Crash',
  'Tom Lo',
  'Tom Mid',
  'Tom Hi',
  'Perc 1',
  'Perc 2',
  'Ride',
  'FX Hit',
  'Vox Chop',
] as const

export function InstrumentPanel() {
  const { project, ui, triggerKeyNoteOn, triggerKeyNoteOff, triggerPad } = useStudioSession()
  const [view, setView] = useState<InstrumentView>('keys')
  const [activeInputs, setActiveInputs] = useState<ReadonlySet<string>>(() => new Set())
  const [lastTriggered, setLastTriggered] = useState<string | null>(null)
  const heldKeysRef = useRef<Set<string>>(new Set())

  const selectedTrack =
    project.tracks.find((track) => track.id === ui.selectedTrackId) ?? project.tracks[0] ?? null

  useEffect(() => {
    const heldKeys = heldKeysRef.current
    return () => {
      for (const noteId of heldKeys) {
        triggerKeyNoteOff(noteId)
      }
      heldKeys.clear()
    }
  }, [triggerKeyNoteOff, view])

  const pressKey = (key: KeySpec) => {
    if (!heldKeysRef.current.has(key.id)) {
      heldKeysRef.current.add(key.id)
      triggerKeyNoteOn(key.id, key.midiPitch)
    }
    setLastTriggered(key.note)
    setActiveInputs((prev) => {
      if (prev.has(key.id)) {
        return prev
      }
      const next = new Set(prev)
      next.add(key.id)
      return next
    })
  }

  const releaseKey = (id: string) => {
    if (heldKeysRef.current.has(id)) {
      heldKeysRef.current.delete(id)
      triggerKeyNoteOff(id)
    }
    setActiveInputs((prev) => {
      if (!prev.has(id)) {
        return prev
      }
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  const pressPad = (id: string, padIndex: number, label: string) => {
    triggerPad(padIndex)
    setLastTriggered(label)
    setActiveInputs((prev) => {
      if (prev.has(id)) {
        return prev
      }
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  const releasePad = (id: string) => {
    setActiveInputs((prev) => {
      if (!prev.has(id)) {
        return prev
      }
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  const whiteKeys = OCTAVE_KEYS.filter((item) => !item.isBlack)
  const blackKeys = OCTAVE_KEYS.filter((item) => item.isBlack)

  return (
    <div className={styles.panel}>
      <div className={styles.topRow}>
        <div className={styles.segment} role="tablist" aria-label="入力面モード切替">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'keys'}
            className={`${styles.segmentBtn} ${view === 'keys' ? styles.segmentActive : ''}`}
            onClick={() => setView('keys')}
          >
            <Piano size={14} aria-hidden="true" />
            <span>鍵盤</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'pads'}
            className={`${styles.segmentBtn} ${view === 'pads' ? styles.segmentActive : ''}`}
            onClick={() => setView('pads')}
          >
            <Grid2x2 size={14} aria-hidden="true" />
            <span>16 パッド</span>
          </button>
        </div>

        <div className={styles.meta}>
          <span className={styles.trackHint}>
            対象: {selectedTrack ? selectedTrack.name : '未選択'}
          </span>
          <span className={styles.previewHint}>
            {lastTriggered ? `発音: ${lastTriggered}（Audition バス）` : '鍵盤・パッドを押してリアルタイム発音'}
          </span>
        </div>
      </div>

      {view === 'keys' ? (
        <div className={styles.keyboardStage} aria-label="1オクターブ鍵盤">
          <div className={styles.whiteKeyRow}>
            {whiteKeys.map((key) => {
              const pressed = activeInputs.has(key.id)
              return (
                <button
                  key={key.id}
                  type="button"
                  className={`${styles.whiteKey} ${pressed ? styles.whiteKeyPressed : ''}`}
                  aria-label={`鍵盤 ${key.note}`}
                  aria-pressed={pressed}
                  onPointerDown={() => pressKey(key)}
                  onPointerUp={() => releaseKey(key.id)}
                  onPointerLeave={() => releaseKey(key.id)}
                  onPointerCancel={() => releaseKey(key.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.repeat) {
                      pressKey(key)
                    }
                  }}
                  onKeyUp={(e) => {
                    if (e.key === 'Enter') {
                      releaseKey(key.id)
                    }
                  }}
                >
                  <span className={styles.keyLabel}>{key.note}</span>
                </button>
              )
            })}
          </div>

          <div className={styles.blackKeyLayer}>
            {blackKeys.map((key) => {
              const pressed = activeInputs.has(key.id)
              const leftPercent = ((key.blackOffsetIndex ?? 0) + 0.68) * (100 / whiteKeys.length)
              return (
                <button
                  key={key.id}
                  type="button"
                  className={`${styles.blackKey} ${pressed ? styles.blackKeyPressed : ''}`}
                  style={{ left: `${leftPercent}%` }}
                  aria-label={`黒鍵 ${key.note}`}
                  aria-pressed={pressed}
                  onPointerDown={() => pressKey(key)}
                  onPointerUp={() => releaseKey(key.id)}
                  onPointerLeave={() => releaseKey(key.id)}
                  onPointerCancel={() => releaseKey(key.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.repeat) {
                      pressKey(key)
                    }
                  }}
                  onKeyUp={(e) => {
                    if (e.key === 'Enter') {
                      releaseKey(key.id)
                    }
                  }}
                >
                  <span className={styles.blackKeyLabel}>{key.note}</span>
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        <div className={styles.padGrid} aria-label="16 ドラムパッド">
          {PAD_LABELS.map((label, idx) => {
            const id = `pad-${idx}`
            const pressed = activeInputs.has(id)
            return (
              <button
                key={id}
                type="button"
                className={`${styles.pad} ${pressed ? styles.padPressed : ''}`}
                aria-label={`パッド ${idx + 1}: ${label}`}
                aria-pressed={pressed}
                onPointerDown={() => pressPad(id, idx, label)}
                onPointerUp={() => releasePad(id)}
                onPointerLeave={() => releasePad(id)}
                onPointerCancel={() => releasePad(id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.repeat) {
                    pressPad(id, idx, label)
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === 'Enter') {
                    releasePad(id)
                  }
                }}
              >
                <span className={`${styles.padNumber} tabular-nums`}>{idx + 1}</span>
                <span className={styles.padLabel}>{label}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
