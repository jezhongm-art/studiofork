export type SongstarterGenre =
  | 'Lo-Fi Hip Hop'
  | 'City Pop'
  | 'House'
  | 'Synthwave'
  | 'Rock'
  | 'Trap'

export type SongstarterMood =
  | 'Chill'
  | 'Energetic'
  | 'Nocturnal'
  | 'Bright'
  | 'Dark'
  | 'Emotional'

export interface SongstarterRequest {
  readonly prompt?: string
  readonly genre?: string
  readonly mood?: string
  readonly bpm?: number
}

export interface SongstarterNoteSpec {
  readonly startTick: number
  readonly durationTicks: number
  readonly pitch: number
  readonly velocity: number
}

export type SongstarterDrumStyle =
  | 'four-on-floor'
  | 'boom-bap'
  | 'city-pop'
  | 'rock-8beat'
  | 'trap-half'
  | 'syncopated-funk'

export type SongstarterBassStyle =
  | 'root-8th'
  | 'octave-drive'
  | 'syncopated-groove'
  | 'walking'
  | 'sub-808'
  | 'pedal-pulse'

export type SongstarterLeadStyle =
  | 'pad-and-motif'
  | 'arpeggio'
  | 'riff-stab'
  | 'pentatonic-hook'
  | 'lofi-epiano'

export type SongstarterDensity = 'sparse' | 'medium' | 'busy'

export interface ParsedChord {
  readonly rootPc: number
  readonly bassPc: number
  readonly intervals: readonly number[]
  readonly label: string
}

export interface SongstarterDirection {
  readonly title?: string
  readonly bpm?: number
  readonly key?: string
  readonly scale?: 'major' | 'minor'
  readonly chords?: readonly string[]
  readonly drumStyle?: SongstarterDrumStyle
  readonly bassStyle?: SongstarterBassStyle
  readonly leadStyle?: SongstarterLeadStyle
  readonly density?: SongstarterDensity
  readonly summary?: string
}

export interface SongstarterBlueprint {
  readonly title: string
  readonly bpm: number
  readonly key: string
  readonly scale: 'major' | 'minor'
  readonly chords: readonly [string, string, string, string]
  readonly drumGrid: readonly [
    readonly boolean[],
    readonly boolean[],
    readonly boolean[],
    readonly boolean[],
  ]
  readonly bassNotes: readonly SongstarterNoteSpec[]
  readonly leadNotes: readonly SongstarterNoteSpec[]
  readonly summary: string
}

export const SONGSTARTER_GENRES: readonly SongstarterGenre[] = [
  'Lo-Fi Hip Hop',
  'City Pop',
  'House',
  'Synthwave',
  'Rock',
  'Trap',
]

export const SONGSTARTER_MOODS: readonly SongstarterMood[] = [
  'Chill',
  'Energetic',
  'Nocturnal',
  'Bright',
  'Dark',
  'Emotional',
]

const PPQ = 480
const BAR_TICKS = 4 * PPQ // 1920
export const SONGSTARTER_FOUR_BARS_TICKS = 4 * BAR_TICKS // 7680
const Q = PPQ // 480
const E = PPQ / 2 // 240
const S = PPQ / 4 // 120

const KEY_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const

const KEY_ALIASES: Readonly<Record<string, number>> = {
  C: 0,
  'C#': 1,
  DB: 1,
  D: 2,
  'D#': 3,
  EB: 3,
  E: 4,
  F: 5,
  'F#': 6,
  GB: 6,
  G: 7,
  'G#': 8,
  AB: 8,
  A: 9,
  'A#': 10,
  BB: 10,
  B: 11,
}

const MAJOR_INTERVALS = [0, 2, 4, 5, 7, 9, 11] as const
const MINOR_INTERVALS = [0, 2, 3, 5, 7, 8, 10] as const
const MAJOR_PENTATONIC = [0, 2, 4, 7, 9] as const
const MINOR_PENTATONIC = [0, 3, 5, 7, 10] as const

const DRUM_STYLES: readonly SongstarterDrumStyle[] = [
  'four-on-floor',
  'boom-bap',
  'city-pop',
  'rock-8beat',
  'trap-half',
  'syncopated-funk',
]

const BASS_STYLES: readonly SongstarterBassStyle[] = [
  'root-8th',
  'octave-drive',
  'syncopated-groove',
  'walking',
  'sub-808',
  'pedal-pulse',
]

const LEAD_STYLES: readonly SongstarterLeadStyle[] = [
  'pad-and-motif',
  'arpeggio',
  'riff-stab',
  'pentatonic-hook',
  'lofi-epiano',
]

const DENSITIES: readonly SongstarterDensity[] = ['sparse', 'medium', 'busy']

const CHORD_QUALITY_INTERVALS: Readonly<Record<string, readonly number[]>> = {
  '': [0, 4, 7],
  maj: [0, 4, 7],
  M: [0, 4, 7],
  m: [0, 3, 7],
  min: [0, 3, 7],
  '-': [0, 3, 7],
  maj7: [0, 4, 7, 11],
  M7: [0, 4, 7, 11],
  'Δ7': [0, 4, 7, 11],
  'Δ': [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  min7: [0, 3, 7, 10],
  '-7': [0, 3, 7, 10],
  '7': [0, 4, 7, 10],
  dom7: [0, 4, 7, 10],
  m9: [0, 3, 7, 10, 14],
  min9: [0, 3, 7, 10, 14],
  '-9': [0, 3, 7, 10, 14],
  maj9: [0, 4, 7, 11, 14],
  M9: [0, 4, 7, 11, 14],
  '9': [0, 4, 7, 10, 14],
  add9: [0, 4, 7, 14],
  add2: [0, 4, 7, 14],
  madd9: [0, 3, 7, 14],
  sus4: [0, 5, 7],
  sus: [0, 5, 7],
  '7sus4': [0, 5, 7, 10],
  sus2: [0, 2, 7],
  dim: [0, 3, 6],
  '°': [0, 3, 6],
  dim7: [0, 3, 6, 9],
  '°7': [0, 3, 6, 9],
  m7b5: [0, 3, 6, 10],
  'm7-5': [0, 3, 6, 10],
  min7b5: [0, 3, 6, 10],
  'ø': [0, 3, 6, 10],
  'ø7': [0, 3, 6, 10],
  aug: [0, 4, 8],
  '+': [0, 4, 8],
  aug7: [0, 4, 8, 10],
  '+7': [0, 4, 8, 10],
  '7#5': [0, 4, 8, 10],
  '6': [0, 4, 7, 9],
  maj6: [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  min6: [0, 3, 7, 9],
  '-6': [0, 3, 7, 9],
  mmaj7: [0, 3, 7, 11],
  mM7: [0, 3, 7, 11],
  'm(maj7)': [0, 3, 7, 11],
  '5': [0, 7],
  '11': [0, 4, 7, 10, 17],
  m11: [0, 3, 7, 10, 17],
  '13': [0, 4, 7, 10, 21],
  m13: [0, 3, 7, 10, 21],
  maj13: [0, 4, 7, 11, 21],
  '7b9': [0, 4, 7, 10, 13],
  '7#9': [0, 4, 7, 10, 15],
  '7b5': [0, 4, 6, 10],
}

/**
 * Parses a chord symbol (with optional accidentals, tensions, and slash bass) into pitch classes and intervals.
 */
export function parseChordSymbol(symbol: string): ParsedChord | null {
  if (typeof symbol !== 'string') return null
  const trimmed = symbol.trim()
  if (trimmed.length === 0 || trimmed.length > 24) return null

  const normalized = trimmed.replace(/♭/g, 'b').replace(/♯/g, '#').replace(/\s+/g, '')
  const match = /^([A-Ga-g])([#b]?)([^/]*?)(?:\/([A-Ga-g])([#b]?))?$/.exec(normalized)
  if (!match) return null

  const rootKey = `${match[1].toUpperCase()}${match[2].toUpperCase()}`
  if (!Object.prototype.hasOwnProperty.call(KEY_ALIASES, rootKey)) return null
  const rootPc = KEY_ALIASES[rootKey]

  const qualityRaw = match[3]
  if (!Object.prototype.hasOwnProperty.call(CHORD_QUALITY_INTERVALS, qualityRaw)) {
    return null
  }
  const intervals = CHORD_QUALITY_INTERVALS[qualityRaw]

  let bassPc = rootPc
  if (match[4]) {
    const bassKey = `${match[4].toUpperCase()}${match[5].toUpperCase()}`
    if (!Object.prototype.hasOwnProperty.call(KEY_ALIASES, bassKey)) return null
    bassPc = KEY_ALIASES[bassKey]
  }

  return {
    rootPc,
    bassPc,
    intervals,
    label: trimmed.slice(0, 16),
  }
}

interface ChordDegree {
  readonly degree: number // 0..6
  readonly quality: 'maj7' | 'min7' | '7' | 'maj' | 'min'
}

const PROGRESSIONS_MAJOR: readonly (readonly [ChordDegree, ChordDegree, ChordDegree, ChordDegree])[] = [
  [
    { degree: 3, quality: 'maj7' },
    { degree: 4, quality: '7' },
    { degree: 2, quality: 'min7' },
    { degree: 5, quality: 'min7' },
  ],
  [
    { degree: 0, quality: 'maj7' },
    { degree: 5, quality: 'min7' },
    { degree: 1, quality: 'min7' },
    { degree: 4, quality: '7' },
  ],
  [
    { degree: 0, quality: 'maj' },
    { degree: 4, quality: 'maj' },
    { degree: 5, quality: 'min' },
    { degree: 3, quality: 'maj' },
  ],
]

const PROGRESSIONS_MINOR: readonly (readonly [ChordDegree, ChordDegree, ChordDegree, ChordDegree])[] = [
  [
    { degree: 0, quality: 'min7' },
    { degree: 5, quality: 'maj7' },
    { degree: 2, quality: 'maj7' },
    { degree: 6, quality: '7' },
  ],
  [
    { degree: 0, quality: 'min7' },
    { degree: 3, quality: 'min7' },
    { degree: 5, quality: 'maj7' },
    { degree: 4, quality: 'min7' },
  ],
  [
    { degree: 5, quality: 'maj7' },
    { degree: 6, quality: 'maj' },
    { degree: 0, quality: 'min7' },
    { degree: 0, quality: 'min7' },
  ],
]

function clampSafeBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return 120
  return Math.min(240, Math.max(40, Math.round(bpm)))
}

function hashString(input: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function createRng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function stepsFromIndices(indices: readonly number[]): readonly boolean[] {
  const set = new Set(indices)
  return Array.from({ length: 16 }, (_, idx) => set.has(idx))
}

function inferGenre(input: SongstarterRequest): SongstarterGenre {
  const combined = `${input.prompt ?? ''} ${input.genre ?? ''}`.toLowerCase()
  if (/(trap|トラップ|808|ヒップホップ)/.test(combined)) return 'Trap'
  if (/(lo-fi|lofi|ローファイ|boom\s?bap|chillhop)/.test(combined)) return 'Lo-Fi Hip Hop'
  if (/(city\s?pop|シティポップ|funk|ファンク|disco)/.test(combined)) return 'City Pop'
  if (/(house|edm|ハウス|クラブ|ダンス|techno|dance)/.test(combined)) return 'House'
  if (/(synthwave|シンセ|レトロ|80s|cyber|neon)/.test(combined)) return 'Synthwave'
  if (/(rock|ロック|indie|ギター|バンド|punk)/.test(combined)) return 'Rock'
  if (
    input.genre &&
    (SONGSTARTER_GENRES as readonly string[]).includes(input.genre)
  ) {
    return input.genre as SongstarterGenre
  }
  return 'Lo-Fi Hip Hop'
}

function inferMood(input: SongstarterRequest): SongstarterMood {
  const combined = `${input.prompt ?? ''} ${input.mood ?? ''}`.toLowerCase()
  if (/(切ない|悲しい|エモ|emotional|sad|melanchol|泣ける)/.test(combined)) return 'Emotional'
  if (/(ダーク|暗い|重い|dark|horror|heavy)/.test(combined)) return 'Dark'
  if (/(夜|深夜|nocturnal|midnight|night|クール)/.test(combined)) return 'Nocturnal'
  if (/(速い|アゲ|激しい|fast|energetic|upbeat|high|熱い)/.test(combined)) return 'Energetic'
  if (/(明るい|爽やか|bright|happy|sunny|ポップ|pop)/.test(combined)) return 'Bright'
  if (/(チル|落ち着|ゆったり|chill|relax|warm|slow|ambient)/.test(combined)) return 'Chill'
  if (
    input.mood &&
    (SONGSTARTER_MOODS as readonly string[]).includes(input.mood)
  ) {
    return input.mood as SongstarterMood
  }
  return 'Chill'
}

function defaultBpmFor(genre: SongstarterGenre, mood: SongstarterMood, prompt: string): number {
  let base: number
  switch (genre) {
    case 'Lo-Fi Hip Hop':
      base = 84
      break
    case 'City Pop':
      base = 114
      break
    case 'House':
      base = 124
      break
    case 'Synthwave':
      base = 108
      break
    case 'Rock':
      base = 132
      break
    case 'Trap':
      base = 140
      break
  }
  const lower = prompt.toLowerCase()
  if (mood === 'Energetic' || /(速い|fast|アゲ)/.test(lower)) base += 10
  if (mood === 'Chill' || /(ゆったり|slow|スロー)/.test(lower)) base -= 8
  return clampSafeBpm(base)
}

function extractBpmFromPrompt(prompt: string): number | undefined {
  const match = /\b(\d{2,3})\s*bpm\b/i.exec(prompt)
  if (!match) return undefined
  const parsed = Number.parseInt(match[1], 10)
  return Number.isFinite(parsed) && parsed >= 40 && parsed <= 240 ? parsed : undefined
}

function buildDrumGridForGenre(
  genre: SongstarterGenre,
  rng: () => number,
): readonly [readonly boolean[], readonly boolean[], readonly boolean[], readonly boolean[]] {
  const alt = rng() > 0.5
  switch (genre) {
    case 'House':
      return [
        stepsFromIndices([0, 4, 8, 12]),
        stepsFromIndices([4, 12]),
        stepsFromIndices(alt ? [2, 6, 10, 14] : [0, 2, 4, 6, 8, 10, 12, 14]),
        stepsFromIndices([4, 12]),
      ]
    case 'Trap':
      return [
        stepsFromIndices(alt ? [0, 6, 10, 14] : [0, 7, 10]),
        stepsFromIndices([8]),
        stepsFromIndices([0, 2, 4, 6, 7, 8, 10, 11, 12, 14, 15]),
        stepsFromIndices([8, 15]),
      ]
    case 'Rock':
      return [
        stepsFromIndices(alt ? [0, 6, 8, 10] : [0, 8, 10]),
        stepsFromIndices([4, 12]),
        stepsFromIndices([0, 2, 4, 6, 8, 10, 12, 14]),
        stepsFromIndices([]),
      ]
    case 'Synthwave':
      return [
        stepsFromIndices([0, 4, 8, 12]),
        stepsFromIndices([4, 12]),
        stepsFromIndices([0, 2, 4, 6, 8, 10, 12, 14]),
        stepsFromIndices([12]),
      ]
    case 'City Pop':
      return [
        stepsFromIndices(alt ? [0, 4, 8, 10, 12] : [0, 6, 8, 12]),
        stepsFromIndices([4, 12]),
        stepsFromIndices([0, 2, 4, 6, 8, 10, 12, 14]),
        stepsFromIndices([4, 12]),
      ]
    case 'Lo-Fi Hip Hop':
    default:
      return [
        stepsFromIndices(alt ? [0, 7, 10] : [0, 6, 10]),
        stepsFromIndices([4, 12]),
        stepsFromIndices([0, 2, 4, 6, 8, 10, 12, 14]),
        stepsFromIndices(alt ? [12] : []),
      ]
  }
}

function formatChordName(rootPc: number, quality: ChordDegree['quality']): string {
  const root = KEY_NAMES[((rootPc % 12) + 12) % 12]
  switch (quality) {
    case 'maj7':
      return `${root}maj7`
    case 'min7':
      return `${root}m7`
    case '7':
      return `${root}7`
    case 'min':
      return `${root}m`
    case 'maj':
    default:
      return root
  }
}

function chordIntervals(quality: ChordDegree['quality']): readonly number[] {
  switch (quality) {
    case 'maj7':
      return [0, 4, 7, 11]
    case 'min7':
      return [0, 3, 7, 10]
    case '7':
      return [0, 4, 7, 10]
    case 'min':
      return [0, 3, 7]
    case 'maj':
    default:
      return [0, 4, 7]
  }
}

/**
 * Deterministic music-theory 4-bar blueprint generator (offline & fallback engine).
 */
export function generateSongstarterBlueprint(
  input: SongstarterRequest,
  seed?: number,
): SongstarterBlueprint {
  const prompt = (input.prompt ?? '').trim().slice(0, 300)
  const genre = inferGenre(input)
  const mood = inferMood(input)
  const effectiveSeed =
    seed !== undefined
      ? seed >>> 0
      : hashString(`${prompt}|${genre}|${mood}|${input.bpm ?? ''}`)
  const rng = createRng(effectiveSeed)

  const promptBpm = extractBpmFromPrompt(prompt)
  const bpm =
    typeof input.bpm === 'number' && Number.isFinite(input.bpm)
      ? clampSafeBpm(input.bpm)
      : (promptBpm ?? defaultBpmFor(genre, mood, prompt))

  const scale: 'major' | 'minor' =
    mood === 'Dark' || mood === 'Nocturnal' || mood === 'Emotional' || genre === 'Trap'
      ? 'minor'
      : mood === 'Bright' || genre === 'City Pop'
        ? 'major'
        : rng() > 0.45
          ? 'minor'
          : 'major'

  const rootPool = scale === 'minor' ? [0, 2, 5, 7, 9] : [0, 5, 7, 9, 3]
  const keyPc = rootPool[Math.floor(rng() * rootPool.length)]
  const key = KEY_NAMES[keyPc]
  const scaleIntervals = scale === 'major' ? MAJOR_INTERVALS : MINOR_INTERVALS

  const progList = scale === 'major' ? PROGRESSIONS_MAJOR : PROGRESSIONS_MINOR
  const prog = progList[Math.floor(rng() * progList.length)]

  const chordNames: string[] = []
  const bassNotes: SongstarterNoteSpec[] = []
  const leadNotes: SongstarterNoteSpec[] = []

  const melodyPattern =
    genre === 'House' || genre === 'Synthwave'
      ? [0, 2, 4, 6, 8, 10, 12, 14]
      : genre === 'Trap'
        ? [0, 3, 6, 10, 12]
        : [0, 4, 6, 10, 12]

  for (let bar = 0; bar < 4; bar++) {
    const barStart = bar * BAR_TICKS
    const deg = prog[bar]
    const chordRootPc = (keyPc + scaleIntervals[deg.degree]) % 12
    chordNames.push(formatChordName(chordRootPc, deg.quality))

    const bassRoot = 36 + chordRootPc
    const bassFifth = bassRoot + 7 <= 52 ? bassRoot + 7 : bassRoot - 5
    if (genre === 'House' || genre === 'Synthwave') {
      for (let beat = 0; beat < 4; beat++) {
        const pitch = beat === 3 && bar === 3 ? bassFifth : bassRoot
        bassNotes.push({
          startTick: barStart + beat * Q,
          durationTicks: E + S,
          pitch,
          velocity: beat === 0 ? 0.88 : 0.76,
        })
      }
    } else if (genre === 'Trap') {
      bassNotes.push(
        { startTick: barStart, durationTicks: Q + E, pitch: bassRoot, velocity: 0.92 },
        { startTick: barStart + 2 * Q + E, durationTicks: Q, pitch: bassFifth, velocity: 0.82 },
      )
    } else {
      bassNotes.push(
        { startTick: barStart, durationTicks: Q + E, pitch: bassRoot, velocity: 0.86 },
        { startTick: barStart + 2 * Q, durationTicks: Q, pitch: bassRoot, velocity: 0.78 },
        { startTick: barStart + 3 * Q, durationTicks: Q - S, pitch: bassFifth, velocity: 0.74 },
      )
    }

    const intervals = chordIntervals(deg.quality)
    const chordBase = 54 + ((chordRootPc + 6) % 12) - 6
    const chordDur = genre === 'House' ? Q + E : 3 * Q + E
    for (const iv of intervals) {
      leadNotes.push({
        startTick: barStart,
        durationTicks: chordDur,
        pitch: Math.min(78, Math.max(48, chordBase + iv)),
        velocity: 0.52,
      })
    }

    for (let idx = 0; idx < melodyPattern.length; idx++) {
      const step = melodyPattern[idx]
      if (idx > 0 && rng() < 0.25) continue
      const scaleDeg = (deg.degree + idx * 2 + (bar % 2)) % scaleIntervals.length
      const pitch = Math.min(84, Math.max(60, 60 + keyPc + scaleIntervals[scaleDeg]))
      const startTick = barStart + step * S
      const dur = Math.min(SONGSTARTER_FOUR_BARS_TICKS - startTick, E + (idx % 2 === 0 ? S : 0))
      if (dur >= S) {
        leadNotes.push({
          startTick,
          durationTicks: dur,
          pitch,
          velocity: idx === 0 ? 0.78 : 0.66,
        })
      }
    }
  }

  const drumGrid = buildDrumGridForGenre(genre, rng)
  const titlePrefix = prompt.length > 0 ? prompt.slice(0, 18) : `${mood} ${genre}`
  const title = `${titlePrefix} (${key} ${scale === 'minor' ? 'Min' : 'Maj'})`
  const summary = `${genre} / ${mood} · ${bpm} BPM · Key: ${key} ${scale} · ${chordNames.join(' → ')}`

  return {
    title,
    bpm,
    key,
    scale,
    chords: [chordNames[0], chordNames[1], chordNames[2], chordNames[3]],
    drumGrid,
    bassNotes,
    leadNotes,
    summary,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function sanitizeDrumRow(rawRow: unknown, fallbackRow: readonly boolean[]): readonly boolean[] {
  if (!Array.isArray(rawRow) || rawRow.length < 16) {
    return fallbackRow
  }
  const steps: boolean[] = []
  for (let i = 0; i < 16; i++) {
    const val = rawRow[i]
    steps.push(val === true || val === 1)
  }
  return steps
}

function sanitizeNoteList(
  rawNotes: unknown,
  fallbackNotes: readonly SongstarterNoteSpec[],
  minPitch: number,
  maxPitch: number,
): readonly SongstarterNoteSpec[] {
  if (!Array.isArray(rawNotes) || rawNotes.length === 0) {
    return fallbackNotes
  }
  const out: SongstarterNoteSpec[] = []
  for (let i = 0; i < rawNotes.length && out.length < 128; i++) {
    const item = rawNotes[i]
    if (!isRecord(item)) continue
    const rawStart = item.startTick
    const rawDur = item.durationTicks
    const rawPitch = item.pitch
    if (
      typeof rawStart !== 'number' ||
      !Number.isFinite(rawStart) ||
      typeof rawDur !== 'number' ||
      !Number.isFinite(rawDur) ||
      typeof rawPitch !== 'number' ||
      !Number.isFinite(rawPitch)
    ) {
      continue
    }
    const startTick = Math.min(SONGSTARTER_FOUR_BARS_TICKS - S, Math.max(0, Math.round(rawStart)))
    const maxDur = Math.max(S, SONGSTARTER_FOUR_BARS_TICKS - startTick)
    const durationTicks = Math.min(maxDur, Math.max(60, Math.round(rawDur)))
    const pitch = Math.min(maxPitch, Math.max(minPitch, Math.round(rawPitch)))
    const rawVel = item.velocity
    const velocity =
      typeof rawVel === 'number' && Number.isFinite(rawVel)
        ? Math.min(1, Math.max(0.15, rawVel))
        : 0.78
    out.push({ startTick, durationTicks, pitch, velocity })
  }
  return out.length > 0 ? out : fallbackNotes
}

/**
 * Strictly validates and sanitizes untrusted Workers AI JSON output into a guaranteed playable blueprint.
 */
export function sanitizeSongstarterBlueprint(
  raw: unknown,
  fallbackInput: SongstarterRequest,
): SongstarterBlueprint {
  const fallback = generateSongstarterBlueprint(fallbackInput)
  if (!isRecord(raw)) {
    return fallback
  }

  const title =
    typeof raw.title === 'string' && raw.title.trim().length > 0
      ? raw.title.trim().slice(0, 64)
      : fallback.title

  const bpm =
    typeof raw.bpm === 'number' && Number.isFinite(raw.bpm)
      ? clampSafeBpm(raw.bpm)
      : fallback.bpm

  let key = fallback.key
  if (typeof raw.key === 'string') {
    const normalized = raw.key.trim().toUpperCase().replace(/\s+/g, '')
    if (Object.prototype.hasOwnProperty.call(KEY_ALIASES, normalized)) {
      key = KEY_NAMES[KEY_ALIASES[normalized]]
    }
  }

  const scale: 'major' | 'minor' =
    raw.scale === 'major' || raw.scale === 'minor' ? raw.scale : fallback.scale

  let chords: readonly [string, string, string, string] = fallback.chords
  if (Array.isArray(raw.chords) && raw.chords.length >= 4) {
    const cleaned = raw.chords.slice(0, 4).map((c, idx) =>
      typeof c === 'string' && c.trim().length > 0 ? c.trim().slice(0, 16) : fallback.chords[idx],
    )
    chords = [cleaned[0], cleaned[1], cleaned[2], cleaned[3]]
  }

  let drumGrid = fallback.drumGrid
  if (Array.isArray(raw.drumGrid) && raw.drumGrid.length >= 4) {
    drumGrid = [
      sanitizeDrumRow(raw.drumGrid[0], fallback.drumGrid[0]),
      sanitizeDrumRow(raw.drumGrid[1], fallback.drumGrid[1]),
      sanitizeDrumRow(raw.drumGrid[2], fallback.drumGrid[2]),
      sanitizeDrumRow(raw.drumGrid[3], fallback.drumGrid[3]),
    ]
  }

  const bassNotes = sanitizeNoteList(raw.bassNotes, fallback.bassNotes, 24, 60)
  const leadNotes = sanitizeNoteList(raw.leadNotes, fallback.leadNotes, 42, 96)

  const summary =
    typeof raw.summary === 'string' && raw.summary.trim().length > 0
      ? raw.summary.trim().slice(0, 200)
      : `${title} · ${bpm} BPM · ${key} ${scale} · ${chords.join(' → ')}`

  return {
    title,
    bpm,
    key,
    scale,
    chords,
    drumGrid,
    bassNotes,
    leadNotes,
    summary,
  }
}

function isDrumStyle(value: unknown): value is SongstarterDrumStyle {
  return typeof value === 'string' && (DRUM_STYLES as readonly string[]).includes(value)
}

function isBassStyle(value: unknown): value is SongstarterBassStyle {
  return typeof value === 'string' && (BASS_STYLES as readonly string[]).includes(value)
}

function isLeadStyle(value: unknown): value is SongstarterLeadStyle {
  return typeof value === 'string' && (LEAD_STYLES as readonly string[]).includes(value)
}

function isDensity(value: unknown): value is SongstarterDensity {
  return typeof value === 'string' && (DENSITIES as readonly string[]).includes(value)
}

function defaultStylesFor(
  genre: SongstarterGenre,
  mood: SongstarterMood,
): {
  drumStyle: SongstarterDrumStyle
  bassStyle: SongstarterBassStyle
  leadStyle: SongstarterLeadStyle
  density: SongstarterDensity
} {
  const density: SongstarterDensity =
    mood === 'Energetic' ? 'busy' : mood === 'Chill' || mood === 'Dark' ? 'sparse' : 'medium'
  switch (genre) {
    case 'House':
      return { drumStyle: 'four-on-floor', bassStyle: 'octave-drive', leadStyle: 'riff-stab', density }
    case 'Trap':
      return { drumStyle: 'trap-half', bassStyle: 'sub-808', leadStyle: 'pentatonic-hook', density }
    case 'Rock':
      return { drumStyle: 'rock-8beat', bassStyle: 'root-8th', leadStyle: 'riff-stab', density }
    case 'City Pop':
      return { drumStyle: 'city-pop', bassStyle: 'syncopated-groove', leadStyle: 'lofi-epiano', density }
    case 'Synthwave':
      return { drumStyle: 'four-on-floor', bassStyle: 'pedal-pulse', leadStyle: 'arpeggio', density }
    case 'Lo-Fi Hip Hop':
    default:
      return { drumStyle: 'boom-bap', bassStyle: 'walking', leadStyle: 'lofi-epiano', density }
  }
}

function pushBoundedNote(
  target: SongstarterNoteSpec[],
  startTick: number,
  durationTicks: number,
  pitch: number,
  velocity: number,
  minPitch: number,
  maxPitch: number,
): void {
  const safeStart = Math.round(startTick)
  if (safeStart < 0 || safeStart >= SONGSTARTER_FOUR_BARS_TICKS) return
  const maxDur = SONGSTARTER_FOUR_BARS_TICKS - safeStart
  if (maxDur < 60) return
  const safeDur = Math.min(maxDur, Math.max(60, Math.round(durationTicks)))
  const safePitch = Math.min(maxPitch, Math.max(minPitch, Math.round(pitch)))
  const safeVel = Math.round(Math.min(1, Math.max(0.15, velocity)) * 100) / 100
  target.push({
    startTick: safeStart,
    durationTicks: safeDur,
    pitch: safePitch,
    velocity: safeVel,
  })
}

function clampBassPitch(pitch: number): number {
  let p = Math.round(pitch)
  while (p < 28) p += 12
  while (p > 55) p -= 12
  return Math.min(55, Math.max(28, p))
}

function buildDrumGridFromStyle(
  style: SongstarterDrumStyle,
  density: SongstarterDensity,
  rng: () => number,
): readonly [readonly boolean[], readonly boolean[], readonly boolean[], readonly boolean[]] {
  const alt = rng() > 0.5
  switch (style) {
    case 'four-on-floor':
      return [
        stepsFromIndices(density === 'busy' && alt ? [0, 4, 8, 12, 14] : [0, 4, 8, 12]),
        stepsFromIndices([4, 12]),
        stepsFromIndices(
          density === 'sparse'
            ? [2, 6, 10, 14]
            : density === 'busy'
              ? [0, 2, 3, 4, 6, 8, 10, 11, 12, 14, 15]
              : [0, 2, 4, 6, 8, 10, 12, 14],
        ),
        stepsFromIndices(density === 'sparse' ? [] : density === 'busy' ? [4, 12, 15] : [4, 12]),
      ]
    case 'boom-bap':
      return [
        stepsFromIndices(
          density === 'sparse'
            ? [0, 10]
            : density === 'busy'
              ? [0, 6, 7, 10, 14]
              : alt
                ? [0, 7, 10]
                : [0, 6, 10],
        ),
        stepsFromIndices(density === 'busy' ? [4, 12, 15] : [4, 12]),
        stepsFromIndices(
          density === 'sparse'
            ? [0, 4, 8, 12]
            : density === 'busy'
              ? [0, 2, 4, 6, 7, 8, 10, 12, 14, 15]
              : [0, 2, 4, 6, 8, 10, 12, 14],
        ),
        stepsFromIndices(density === 'sparse' ? [] : density === 'busy' ? [4, 12] : [12]),
      ]
    case 'city-pop':
      return [
        stepsFromIndices(
          density === 'sparse'
            ? [0, 8, 12]
            : density === 'busy'
              ? [0, 4, 6, 8, 10, 12]
              : alt
                ? [0, 4, 8, 10, 12]
                : [0, 6, 8, 12],
        ),
        stepsFromIndices([4, 12]),
        stepsFromIndices(
          density === 'sparse'
            ? [2, 6, 10, 14]
            : density === 'busy'
              ? [0, 1, 2, 4, 6, 8, 9, 10, 12, 14, 15]
              : [0, 2, 4, 6, 8, 10, 12, 14],
        ),
        stepsFromIndices(density === 'sparse' ? [12] : density === 'busy' ? [4, 12, 14] : [4, 12]),
      ]
    case 'rock-8beat':
      return [
        stepsFromIndices(
          density === 'sparse'
            ? [0, 8]
            : density === 'busy'
              ? [0, 6, 8, 10, 14]
              : alt
                ? [0, 6, 8, 10]
                : [0, 8, 10],
        ),
        stepsFromIndices(density === 'busy' ? [4, 12, 14] : [4, 12]),
        stepsFromIndices(
          density === 'sparse'
            ? [0, 4, 8, 12]
            : density === 'busy'
              ? [0, 2, 4, 6, 8, 10, 12, 14, 15]
              : [0, 2, 4, 6, 8, 10, 12, 14],
        ),
        stepsFromIndices(density === 'busy' ? [12] : []),
      ]
    case 'trap-half':
      return [
        stepsFromIndices(
          density === 'sparse'
            ? [0, 10]
            : density === 'busy'
              ? [0, 3, 6, 10, 14]
              : alt
                ? [0, 6, 10, 14]
                : [0, 7, 10],
        ),
        stepsFromIndices([8]),
        stepsFromIndices(
          density === 'sparse'
            ? [0, 2, 4, 6, 8, 10, 12, 14]
            : density === 'busy'
              ? [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 14, 15]
              : [0, 2, 4, 6, 7, 8, 10, 11, 12, 14, 15],
        ),
        stepsFromIndices(density === 'sparse' ? [8] : density === 'busy' ? [8, 11, 15] : [8, 15]),
      ]
    case 'syncopated-funk':
      return [
        stepsFromIndices(
          density === 'sparse'
            ? [0, 6, 10]
            : density === 'busy'
              ? [0, 3, 6, 10, 13]
              : [0, 3, 6, 10],
        ),
        stepsFromIndices(
          density === 'sparse' ? [4, 12] : density === 'busy' ? [4, 7, 9, 12, 15] : [4, 7, 12],
        ),
        stepsFromIndices(
          density === 'sparse'
            ? [0, 2, 6, 8, 10, 14]
            : density === 'busy'
              ? [0, 1, 2, 4, 6, 7, 8, 10, 11, 12, 14, 15]
              : [0, 2, 4, 6, 8, 10, 12, 14],
        ),
        stepsFromIndices(density === 'sparse' ? [] : density === 'busy' ? [4, 12, 14] : [4, 12]),
      ]
  }
}

function buildBassNotesFromStyle(
  chords: readonly [ParsedChord, ParsedChord, ParsedChord, ParsedChord],
  style: SongstarterBassStyle,
  density: SongstarterDensity,
): readonly SongstarterNoteSpec[] {
  const notes: SongstarterNoteSpec[] = []

  for (let bar = 0; bar < 4; bar++) {
    const barStart = bar * BAR_TICKS
    const chord = chords[bar]
    const nextChord = chords[(bar + 1) % 4]

    const root = clampBassPitch(36 + chord.bassPc)
    const fifth = clampBassPitch(root + 7 <= 55 ? root + 7 : root - 5)
    const octave = root + 12 <= 55 ? root + 12 : root
    const thirdInterval = chord.intervals.length > 1 ? chord.intervals[1] : 4
    const third = clampBassPitch(36 + ((chord.rootPc + thirdInterval) % 12))
    const nextRoot = clampBassPitch(36 + nextChord.bassPc)
    const approach = nextRoot - 1 >= 28 ? nextRoot - 1 : clampBassPitch(nextRoot + 2)

    switch (style) {
      case 'root-8th': {
        const steps = density === 'sparse' ? [0, 4, 8, 12] : [0, 2, 4, 6, 8, 10, 12, 14]
        for (let i = 0; i < steps.length; i++) {
          const step = steps[i]
          const isLast = i === steps.length - 1
          const pitch = isLast && density !== 'sparse' ? approach : i % 4 === 2 ? fifth : root
          const vel = step % 4 === 0 ? 0.88 : 0.72
          pushBoundedNote(notes, barStart + step * S, density === 'sparse' ? Q - S : E - 30, pitch, vel, 28, 55)
        }
        break
      }
      case 'octave-drive': {
        const pattern: readonly [number, number, number, number][] =
          density === 'sparse'
            ? [
                [0, E + S, root, 0.9],
                [6, E, octave, 0.76],
                [8, E + S, root, 0.86],
                [14, E, fifth, 0.74],
              ]
            : density === 'busy'
              ? [
                  [0, E - 20, root, 0.92],
                  [2, E - 20, octave, 0.78],
                  [4, E - 20, root, 0.84],
                  [6, E - 20, octave, 0.78],
                  [8, E - 20, root, 0.88],
                  [10, E - 20, octave, 0.78],
                  [12, E - 20, fifth, 0.82],
                  [14, E - 20, approach, 0.76],
                ]
              : [
                  [0, E, root, 0.9],
                  [2, E - 30, octave, 0.76],
                  [4, E, root, 0.84],
                  [8, E, root, 0.86],
                  [10, E - 30, octave, 0.76],
                  [14, E - 30, approach, 0.74],
                ]
        for (const [step, dur, pitch, vel] of pattern) {
          pushBoundedNote(notes, barStart + step * S, dur, pitch, vel, 28, 55)
        }
        break
      }
      case 'syncopated-groove': {
        const pattern: readonly [number, number, number, number][] =
          density === 'sparse'
            ? [
                [0, Q + S, root, 0.88],
                [6, Q, fifth, 0.76],
                [12, Q - S, root, 0.8],
              ]
            : density === 'busy'
              ? [
                  [0, E + S, root, 0.9],
                  [3, S + 40, octave, 0.74],
                  [6, E, fifth, 0.8],
                  [10, E, root, 0.82],
                  [12, E - 20, third, 0.76],
                  [14, E - 20, approach, 0.78],
                ]
              : [
                  [0, Q, root, 0.88],
                  [6, E + S, fifth, 0.78],
                  [10, E + S, octave, 0.76],
                  [14, E - 20, approach, 0.74],
                ]
        for (const [step, dur, pitch, vel] of pattern) {
          pushBoundedNote(notes, barStart + step * S, dur, pitch, vel, 28, 55)
        }
        break
      }
      case 'walking': {
        const walkPitches = [root, third, fifth, approach]
        for (let beat = 0; beat < 4; beat++) {
          const dur = density === 'sparse' && beat % 2 === 1 ? E : Q - 40
          const vel = beat === 0 ? 0.86 : beat === 2 ? 0.8 : 0.72
          pushBoundedNote(notes, barStart + beat * Q, dur, walkPitches[beat], vel, 28, 55)
        }
        if (density === 'busy') {
          pushBoundedNote(notes, barStart + 14 * S, E - 20, fifth, 0.68, 28, 55)
        }
        break
      }
      case 'sub-808': {
        const subRoot = clampBassPitch(root - 12 >= 28 ? root - 12 : root)
        const subFifth = clampBassPitch(subRoot + 7)
        pushBoundedNote(notes, barStart, Q * 2 + E, subRoot, 0.94, 28, 55)
        if (density === 'sparse') {
          pushBoundedNote(notes, barStart + 10 * S, Q + E, subFifth, 0.82, 28, 55)
        } else {
          pushBoundedNote(notes, barStart + 10 * S, Q, subFifth, 0.84, 28, 55)
          if (density === 'busy') {
            pushBoundedNote(notes, barStart + 14 * S, E, clampBassPitch(subRoot + 12), 0.78, 28, 55)
          }
        }
        break
      }
      case 'pedal-pulse': {
        const stepSize = density === 'busy' ? 1 : density === 'sparse' ? 4 : 2
        for (let step = 0; step < 16; step += stepSize) {
          const isAccent = step % 4 === 0
          const pitch = step === 14 && density !== 'sparse' ? fifth : root
          const dur = stepSize * S - 20
          const vel = isAccent ? 0.88 : 0.66
          pushBoundedNote(notes, barStart + step * S, Math.max(60, dur), pitch, vel, 28, 55)
        }
        break
      }
    }
  }

  return notes
}

function selectVoicingIntervals(intervals: readonly number[]): readonly number[] {
  if (intervals.length <= 4) return intervals
  return [intervals[0], intervals[1], intervals[3], intervals[4]]
}

function voiceChordNear(chord: ParsedChord, targetCentroid: number): readonly number[] {
  const baseIntervals = selectVoicingIntervals(chord.intervals)
  let bestVoicing: number[] | null = null
  let bestScore = Number.POSITIVE_INFINITY

  for (let octShift = 3; octShift <= 5; octShift++) {
    const baseRoot = octShift * 12 + chord.rootPc
    const rawPitches = baseIntervals.map((iv) => baseRoot + iv)

    for (let inv = 0; inv < rawPitches.length; inv++) {
      const candidate = rawPitches.map((p, idx) => (idx < inv ? p + 12 : p)).sort((a, b) => a - b)
      if (candidate[0] < 48 || candidate[candidate.length - 1] > 76) continue
      const centroid = candidate.reduce((sum, p) => sum + p, 0) / candidate.length
      const spreadPenalty = candidate[candidate.length - 1] - candidate[0] > 16 ? 4 : 0
      const score = Math.abs(centroid - targetCentroid) + spreadPenalty
      if (score < bestScore) {
        bestScore = score
        bestVoicing = candidate
      }
    }
  }

  if (bestVoicing) return bestVoicing
  return baseIntervals.map((iv) => Math.min(76, Math.max(48, 54 + ((chord.rootPc + 6) % 12) - 6 + iv)))
}

function buildScalePool(keyPc: number, intervals: readonly number[], minPitch: number, maxPitch: number): number[] {
  const pool: number[] = []
  for (let p = minPitch; p <= maxPitch; p++) {
    const rel = (((p - keyPc) % 12) + 12) % 12
    if (intervals.includes(rel)) {
      pool.push(p)
    }
  }
  return pool
}

function pickNearestPitch(pool: readonly number[], target: number, rng: () => number): number {
  if (pool.length === 0) return Math.min(84, Math.max(48, Math.round(target)))
  const sorted = [...pool].sort((a, b) => Math.abs(a - target) - Math.abs(b - target))
  const pickIdx = sorted.length > 1 && rng() > 0.65 ? 1 : 0
  return sorted[pickIdx]
}

function buildLeadNotesFromStyle(
  chords: readonly [ParsedChord, ParsedChord, ParsedChord, ParsedChord],
  keyPc: number,
  scale: 'major' | 'minor',
  style: SongstarterLeadStyle,
  density: SongstarterDensity,
  rng: () => number,
): readonly SongstarterNoteSpec[] {
  const notes: SongstarterNoteSpec[] = []
  const scaleIntervals = scale === 'major' ? MAJOR_INTERVALS : MINOR_INTERVALS
  const pentaIntervals = scale === 'major' ? MAJOR_PENTATONIC : MINOR_PENTATONIC
  const scalePool = buildScalePool(keyPc, scaleIntervals, 62, 82)
  const pentaPool = buildScalePool(keyPc, pentaIntervals, 62, 82)

  let prevCentroid = 60
  let prevMelodyPitch = 72

  for (let bar = 0; bar < 4; bar++) {
    const barStart = bar * BAR_TICKS
    const chord = chords[bar]
    const voicing = voiceChordNear(chord, prevCentroid)
    prevCentroid = voicing.reduce((sum, p) => sum + p, 0) / voicing.length

    const chordTonePool = buildScalePool(
      chord.rootPc,
      chord.intervals.map((iv) => iv % 12),
      64,
      82,
    )

    switch (style) {
      case 'pad-and-motif': {
        for (const p of voicing) {
          pushBoundedNote(notes, barStart, BAR_TICKS - S, p, 0.48, 48, 84)
        }
        const steps =
          density === 'sparse'
            ? [0, 6, 12]
            : density === 'busy'
              ? [0, 3, 6, 8, 10, 12, 14]
              : [0, 4, 6, 10, 12]
        for (let i = 0; i < steps.length; i++) {
          if (i > 0 && rng() < 0.2) continue
          const pool = i % 2 === 0 && chordTonePool.length > 0 ? chordTonePool : scalePool
          const target = prevMelodyPitch + (rng() > 0.5 ? 2 : -2)
          const pitch = pickNearestPitch(pool, target, rng)
          prevMelodyPitch = pitch
          const dur = i === steps.length - 1 ? Q : E + S
          pushBoundedNote(notes, barStart + steps[i] * S, dur, pitch, i === 0 ? 0.78 : 0.68, 48, 84)
        }
        break
      }
      case 'arpeggio': {
        const arpPitches = [...voicing, Math.min(84, voicing[0] + 12)]
        const stepSize = density === 'busy' ? 1 : density === 'sparse' ? 4 : 2
        let arpIdx = 0
        for (let step = 0; step < 16; step += stepSize) {
          const cycle = arpIdx % (arpPitches.length * 2 - 2 || 1)
          const idx =
            cycle < arpPitches.length ? cycle : arpPitches.length * 2 - 2 - cycle
          const pitch = arpPitches[Math.max(0, Math.min(arpPitches.length - 1, idx))]
          const vel = step % 4 === 0 ? 0.78 : 0.64
          pushBoundedNote(notes, barStart + step * S, Math.max(90, stepSize * S - 20), pitch, vel, 48, 84)
          arpIdx++
        }
        break
      }
      case 'riff-stab': {
        const stabSteps =
          density === 'sparse'
            ? [0, 6, 12]
            : density === 'busy'
              ? [0, 3, 6, 8, 10, 13]
              : [0, 3, 6, 10, 12]
        for (let i = 0; i < stabSteps.length; i++) {
          const step = stabSteps[i]
          const dur = i % 2 === 0 ? E + 40 : E - 20
          const vel = step === 0 ? 0.8 : 0.68
          for (const p of voicing) {
            pushBoundedNote(notes, barStart + step * S, dur, p, vel, 48, 84)
          }
        }
        break
      }
      case 'pentatonic-hook': {
        for (const p of voicing) {
          pushBoundedNote(notes, barStart, Q * 2, p, 0.44, 48, 84)
        }
        const hookSteps =
          density === 'sparse'
            ? [0, 6, 10]
            : density === 'busy'
              ? [0, 2, 4, 6, 8, 10, 12, 14]
              : [0, 3, 6, 10, 12, 14]
        for (let i = 0; i < hookSteps.length; i++) {
          if (i > 0 && density !== 'busy' && rng() < 0.18) continue
          const target = i === 0 ? 72 + (chord.rootPc % 7) : prevMelodyPitch + (rng() > 0.45 ? 3 : -2)
          const pitch = pickNearestPitch(pentaPool, target, rng)
          prevMelodyPitch = pitch
          const dur = i % 2 === 0 ? E + S : E
          pushBoundedNote(notes, barStart + hookSteps[i] * S, dur, pitch, i === 0 ? 0.82 : 0.72, 48, 84)
        }
        break
      }
      case 'lofi-epiano': {
        voicing.forEach((p, idx) => {
          pushBoundedNote(notes, barStart + idx * 20, Q * 2 + E, p, 0.54 + idx * 0.03, 48, 84)
        })
        if (density !== 'sparse') {
          voicing.forEach((p, idx) => {
            pushBoundedNote(
              notes,
              barStart + 10 * S + idx * 15,
              Q + S,
              p,
              0.46 + idx * 0.02,
              48,
              84,
            )
          })
        }
        const topSteps = density === 'busy' ? [4, 7, 12, 14] : [6, 12]
        for (let i = 0; i < topSteps.length; i++) {
          const pool = chordTonePool.length > 0 ? chordTonePool : scalePool
          const pitch = pickNearestPitch(pool, prevMelodyPitch + (i % 2 === 0 ? 2 : -2), rng)
          prevMelodyPitch = pitch
          pushBoundedNote(notes, barStart + topSteps[i] * S, Q - S, pitch, 0.7, 48, 84)
        }
        break
      }
    }
  }

  return notes
}

/**
 * Synthesizes a full 480 PPQ SongstarterBlueprint from high-level LLM musical direction.
 * Returns null if the raw payload contains neither valid chords (>=2 parseable) nor valid style direction.
 */
export function synthesizeBlueprintFromDirection(
  raw: unknown,
  fallbackInput: SongstarterRequest,
  seed?: number,
): SongstarterBlueprint | null {
  if (!isRecord(raw)) {
    return null
  }

  const parsedSlots: (ParsedChord | null)[] = []
  let validChordCount = 0
  if (Array.isArray(raw.chords) && raw.chords.length >= 4) {
    for (let i = 0; i < 4; i++) {
      const slot = typeof raw.chords[i] === 'string' ? parseChordSymbol(raw.chords[i]) : null
      if (slot) validChordCount++
      parsedSlots.push(slot)
    }
  }

  const hasValidStyle =
    isDrumStyle(raw.drumStyle) ||
    isBassStyle(raw.bassStyle) ||
    isLeadStyle(raw.leadStyle) ||
    isDensity(raw.density)

  if (validChordCount < 2 && !hasValidStyle) {
    return null
  }

  const fallback = generateSongstarterBlueprint(fallbackInput, seed)
  const genre = inferGenre(fallbackInput)
  const mood = inferMood(fallbackInput)
  const defaults = defaultStylesFor(genre, mood)

  const drumStyle = isDrumStyle(raw.drumStyle) ? raw.drumStyle : defaults.drumStyle
  const bassStyle = isBassStyle(raw.bassStyle) ? raw.bassStyle : defaults.bassStyle
  const leadStyle = isLeadStyle(raw.leadStyle) ? raw.leadStyle : defaults.leadStyle
  const density = isDensity(raw.density) ? raw.density : defaults.density

  const bpm =
    typeof raw.bpm === 'number' && Number.isFinite(raw.bpm)
      ? clampSafeBpm(raw.bpm)
      : fallback.bpm

  let key = fallback.key
  let keyPc = KEY_ALIASES[fallback.key.toUpperCase()] ?? 0
  if (typeof raw.key === 'string') {
    const normalized = raw.key.trim().toUpperCase().replace(/\s+/g, '')
    if (Object.prototype.hasOwnProperty.call(KEY_ALIASES, normalized)) {
      keyPc = KEY_ALIASES[normalized]
      key = KEY_NAMES[keyPc]
    }
  }

  const scale: 'major' | 'minor' =
    raw.scale === 'major' || raw.scale === 'minor' ? raw.scale : fallback.scale

  const resolvedChords: ParsedChord[] = []
  for (let i = 0; i < 4; i++) {
    const parsed = parsedSlots[i]
    if (parsed) {
      resolvedChords.push(parsed)
    } else {
      const fb = parseChordSymbol(fallback.chords[i]) ?? {
        rootPc: keyPc,
        bassPc: keyPc,
        intervals: scale === 'minor' ? [0, 3, 7, 10] : [0, 4, 7, 11],
        label: fallback.chords[i],
      }
      resolvedChords.push(fb)
    }
  }
  const chordTuple: readonly [ParsedChord, ParsedChord, ParsedChord, ParsedChord] = [
    resolvedChords[0],
    resolvedChords[1],
    resolvedChords[2],
    resolvedChords[3],
  ]
  const chordLabels: readonly [string, string, string, string] = [
    chordTuple[0].label,
    chordTuple[1].label,
    chordTuple[2].label,
    chordTuple[3].label,
  ]

  const effectiveSeed =
    seed !== undefined
      ? seed >>> 0
      : hashString(
          `${chordLabels.join('|')}|${drumStyle}|${bassStyle}|${leadStyle}|${density}|${bpm}|${key}|${scale}`,
        )
  const rng = createRng(effectiveSeed)

  const drumGrid = buildDrumGridFromStyle(drumStyle, density, rng)
  const bassNotes = buildBassNotesFromStyle(chordTuple, bassStyle, density)
  const leadNotes = buildLeadNotesFromStyle(chordTuple, keyPc, scale, leadStyle, density, rng)

  const title =
    typeof raw.title === 'string' && raw.title.trim().length > 0
      ? raw.title.trim().slice(0, 64)
      : fallback.title

  const summary =
    typeof raw.summary === 'string' && raw.summary.trim().length > 0
      ? raw.summary.trim().slice(0, 200)
      : `${title} · ${bpm} BPM · ${key} ${scale} · ${chordLabels.join(' → ')}`

  return {
    title,
    bpm,
    key,
    scale,
    chords: chordLabels,
    drumGrid,
    bassNotes,
    leadNotes,
    summary,
  }
}
