import { ChevronDown, ChevronUp, Grid2x2, Piano, Plug } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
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

const MIN_OCTAVE = 2
const MAX_OCTAVE = 6

function buildOctaveKeys(octave: number): readonly KeySpec[] {
  const basePitch = (octave + 1) * 12
  return [
    { id: `C${octave}`, note: `C${octave}`, midiPitch: basePitch, isBlack: false },
    { id: `D${octave}`, note: `D${octave}`, midiPitch: basePitch + 2, isBlack: false },
    { id: `E${octave}`, note: `E${octave}`, midiPitch: basePitch + 4, isBlack: false },
    { id: `F${octave}`, note: `F${octave}`, midiPitch: basePitch + 5, isBlack: false },
    { id: `G${octave}`, note: `G${octave}`, midiPitch: basePitch + 7, isBlack: false },
    { id: `A${octave}`, note: `A${octave}`, midiPitch: basePitch + 9, isBlack: false },
    { id: `B${octave}`, note: `B${octave}`, midiPitch: basePitch + 11, isBlack: false },
    { id: `C${octave + 1}`, note: `C${octave + 1}`, midiPitch: basePitch + 12, isBlack: false },
    { id: `Cs${octave}`, note: `C#${octave}`, midiPitch: basePitch + 1, isBlack: true, blackOffsetIndex: 0 },
    { id: `Ds${octave}`, note: `D#${octave}`, midiPitch: basePitch + 3, isBlack: true, blackOffsetIndex: 1 },
    { id: `Fs${octave}`, note: `F#${octave}`, midiPitch: basePitch + 6, isBlack: true, blackOffsetIndex: 3 },
    { id: `Gs${octave}`, note: `G#${octave}`, midiPitch: basePitch + 8, isBlack: true, blackOffsetIndex: 4 },
    { id: `As${octave}`, note: `A#${octave}`, midiPitch: basePitch + 10, isBlack: true, blackOffsetIndex: 5 },
  ]
}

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
  const {
    project,
    ui,
    midiStatus,
    subscribeLastMidiNote,
    liveMidiTarget,
    connectMidi,
    disconnectMidi,
    triggerKeyNoteOn,
    triggerKeyNoteOff,
    triggerPad,
  } = useStudioSession()
  const [view, setView] = useState<InstrumentView>('keys')
  const [octave, setOctave] = useState(4)
  const [activeInputs, setActiveInputs] = useState<ReadonlySet<string>>(() => new Set())
  const [lastTriggered, setLastTriggered] = useState<string | null>(null)
  const [lastMidiNoteLabel, setLastMidiNoteLabel] = useState<string | null>(null)
  const heldKeysRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    return subscribeLastMidiNote((label) => {
      setLastMidiNoteLabel(label)
    })
  }, [subscribeLastMidiNote])

  const selectedTrack =
    project.tracks.find((track) => track.id === ui.selectedTrackId) ?? project.tracks[0] ?? null

  const octaveKeys = useMemo(() => buildOctaveKeys(octave), [octave])

  useEffect(() => {
    const heldKeys = heldKeysRef.current
    return () => {
      for (const noteId of heldKeys) {
        triggerKeyNoteOff(noteId)
      }
      heldKeys.clear()
    }
  }, [triggerKeyNoteOff, view, octave])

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

  const whiteKeys = octaveKeys.filter((item) => !item.isBlack)
  const blackKeys = octaveKeys.filter((item) => item.isBlack)

  const routingHint = liveMidiTarget.isMutedFallback
    ? 'ミュート中のため試聴出力で発音中'
    : liveMidiTarget.track
      ? `${liveMidiTarget.track.name}（FX 経由）`
      : '試聴出力'

  const midiLabel =
    midiStatus.state === 'unsupported'
      ? 'Web MIDI 非対応（画面鍵盤を使用）'
      : midiStatus.state === 'connected'
        ? midiStatus.inputNames.length > 0
          ? `MIDI ${midiStatus.inputNames.length}台: ${midiStatus.inputNames.join(', ')}`
          : 'MIDI 接続済み（デバイス未検出）'
        : midiStatus.state === 'connecting'
          ? 'MIDI 接続中...'
          : midiStatus.message ?? '外部 MIDI 未接続'

  return (
    <div className={styles.panel}>
      <div className={styles.topRow}>
        <div className={styles.leftControls}>
          <div className={styles.segment} role="tablist" aria-label="入力面モード切替">
            <button
              type="button"
              role="tab"
              id="instrument-tab-keys"
              aria-controls="instrument-input"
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
              id="instrument-tab-pads"
              aria-controls="instrument-input"
              aria-selected={view === 'pads'}
              className={`${styles.segmentBtn} ${view === 'pads' ? styles.segmentActive : ''}`}
              onClick={() => setView('pads')}
            >
              <Grid2x2 size={14} aria-hidden="true" />
              <span>16 パッド</span>
            </button>
          </div>

          {view === 'keys' && (
            <div className={styles.octaveGroup} role="group" aria-label="鍵盤オクターブ切替">
              <button
                type="button"
                className={styles.octBtn}
                disabled={octave <= MIN_OCTAVE}
                onClick={() => setOctave((o) => Math.max(MIN_OCTAVE, o - 1))}
                aria-label="オクターブを下げる"
              >
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              <span className={`${styles.octLabel} tabular-nums`}>C{octave}</span>
              <button
                type="button"
                className={styles.octBtn}
                disabled={octave >= MAX_OCTAVE}
                onClick={() => setOctave((o) => Math.min(MAX_OCTAVE, o + 1))}
                aria-label="オクターブを上げる"
              >
                <ChevronUp size={14} aria-hidden="true" />
              </button>
            </div>
          )}

          {midiStatus.state !== 'unsupported' ? (
            <button
              type="button"
              className={`${styles.midiBtn} ${
                midiStatus.state === 'connected' ? styles.midiBtnConnected : ''
              }`}
              disabled={midiStatus.state === 'connecting'}
              onClick={() => {
                if (midiStatus.state === 'connected') {
                  disconnectMidi()
                } else {
                  void connectMidi()
                }
              }}
              aria-label={
                midiStatus.state === 'connected'
                  ? '外部 MIDI デバイスを切断'
                  : '外部 MIDI デバイスを接続'
              }
            >
              <Plug size={13} aria-hidden="true" />
              <span>{midiStatus.state === 'connected' ? 'MIDI 切断' : 'MIDI 接続'}</span>
            </button>
          ) : (
            <span className={styles.midiUnsupported} data-testid="midi-unsupported-badge">
              Web MIDI 非対応
            </span>
          )}
        </div>

        <div className={styles.meta}>
          <span className={styles.trackHint}>
            対象: {liveMidiTarget.track ? liveMidiTarget.track.name : selectedTrack ? selectedTrack.name : '未選択'}
          </span>
          <span
            className={`${styles.previewHint} ${
              liveMidiTarget.isMutedFallback ? styles.mutedFallbackHint : ''
            }`}
            data-testid="instrument-routing-hint"
          >
            {liveMidiTarget.isMutedFallback
              ? routingHint
              : lastTriggered || lastMidiNoteLabel
                ? `発音: ${lastTriggered ?? lastMidiNoteLabel}（${routingHint}）`
                : `${routingHint} · ${midiLabel}`}
          </span>
        </div>
      </div>

      {view === 'keys' ? (
        <div id="instrument-input" role="tabpanel" aria-labelledby={`instrument-tab-${view}`} className={styles.keyboardStage} aria-label="1オクターブ鍵盤">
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
        <div id="instrument-input" role="tabpanel" aria-labelledby={`instrument-tab-${view}`} className={styles.padGrid} aria-label="16 ドラムパッド">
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
