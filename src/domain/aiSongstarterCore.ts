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
