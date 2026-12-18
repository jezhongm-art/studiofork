import { Grid2x2, Piano } from 'lucide-react'
import { useState } from 'react'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import styles from './InstrumentPanel.module.css'

type InstrumentView = 'keys' | 'pads'

interface KeySpec {
  readonly id: string
  readonly note: string
  readonly isBlack: boolean
  readonly blackOffsetIndex?: number
}

const OCTAVE_KEYS: readonly KeySpec[] = [
  { id: 'C4', note: 'C4', isBlack: false },
  { id: 'D4', note: 'D4', isBlack: false },
  { id: 'E4', note: 'E4', isBlack: false },
  { id: 'F4', note: 'F4', isBlack: false },
  { id: 'G4', note: 'G4', isBlack: false },
  { id: 'A4', note: 'A4', isBlack: false },
  { id: 'B4', note: 'B4', isBlack: false },
  { id: 'C5', note: 'C5', isBlack: false },
  { id: 'Cs4', note: 'C#4', isBlack: true, blackOffsetIndex: 0 },
  { id: 'Ds4', note: 'D#4', isBlack: true, blackOffsetIndex: 1 },
  { id: 'Fs4', note: 'F#4', isBlack: true, blackOffsetIndex: 3 },
  { id: 'Gs4', note: 'G#4', isBlack: true, blackOffsetIndex: 4 },
  { id: 'As4', note: 'A#4', isBlack: true, blackOffsetIndex: 5 },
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
  const { project, ui } = useStudioSession()
  const [view, setView] = useState<InstrumentView>('keys')
  const [activeInputs, setActiveInputs] = useState<ReadonlySet<string>>(() => new Set())
  const [lastTriggered, setLastTriggered] = useState<string | null>(null)

  const selectedTrack =
    project.tracks.find((track) => track.id === ui.selectedTrackId) ?? project.tracks[0] ?? null

  const pressInput = (id: string, label: string) => {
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

  const releaseInput = (id: string) => {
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
            {lastTriggered ? `押下: ${lastTriggered}（無音プレビュー）` : '押下ハイライトのみ（M0）'}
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
                  onPointerDown={() => pressInput(key.id, key.note)}
                  onPointerUp={() => releaseInput(key.id)}
                  onPointerLeave={() => releaseInput(key.id)}
                  onPointerCancel={() => releaseInput(key.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      pressInput(key.id, key.note)
                    }
                  }}
                  onKeyUp={(e) => {
                    if (e.key === 'Enter') {
                      releaseInput(key.id)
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
                  onPointerDown={() => pressInput(key.id, key.note)}
                  onPointerUp={() => releaseInput(key.id)}
                  onPointerLeave={() => releaseInput(key.id)}
                  onPointerCancel={() => releaseInput(key.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      pressInput(key.id, key.note)
                    }
                  }}
                  onKeyUp={(e) => {
                    if (e.key === 'Enter') {
                      releaseInput(key.id)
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
                onPointerDown={() => pressInput(id, label)}
                onPointerUp={() => releaseInput(id)}
                onPointerLeave={() => releaseInput(id)}
                onPointerCancel={() => releaseInput(id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    pressInput(id, label)
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === 'Enter') {
                    releaseInput(id)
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
