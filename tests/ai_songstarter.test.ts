import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  parseChordSymbol,
  SONGSTARTER_FOUR_BARS_TICKS,
  synthesizeBlueprintFromDirection,
  type SongstarterBassStyle,
  type SongstarterDensity,
  type SongstarterDrumStyle,
  type SongstarterLeadStyle,
  type SongstarterNoteSpec,
} from '../src/domain/aiSongstarterCore.ts'

interface AiRouteModule {
  readonly extractJsonFromAiOutput: (rawOutput: unknown) => unknown
}

async function loadAiRoute(): Promise<AiRouteModule> {
  const url = new URL('../worker/routes/ai.ts', import.meta.url).href
  return (await import(url)) as AiRouteModule
}

const ALL_DRUM_STYLES: readonly SongstarterDrumStyle[] = [
  'four-on-floor',
  'boom-bap',
  'city-pop',
  'rock-8beat',
  'trap-half',
  'syncopated-funk',
]

const ALL_BASS_STYLES: readonly SongstarterBassStyle[] = [
  'root-8th',
  'octave-drive',
  'syncopated-groove',
  'walking',
  'sub-808',
  'pedal-pulse',
]

const ALL_LEAD_STYLES: readonly SongstarterLeadStyle[] = [
  'pad-and-motif',
  'arpeggio',
  'riff-stab',
  'pentatonic-hook',
  'lofi-epiano',
]

const ALL_DENSITIES: readonly SongstarterDensity[] = ['sparse', 'medium', 'busy']

function assertValidNotes(
  notes: readonly SongstarterNoteSpec[],
  minPitch: number,
  maxPitch: number,
  context: string,
): void {
  assert.ok(notes.length > 0, `${context}: notes must be non-empty`)
  for (const n of notes) {
    assert.ok(Number.isInteger(n.startTick), `${context}: startTick must be integer`)
    assert.ok(Number.isInteger(n.durationTicks), `${context}: durationTicks must be integer`)
    assert.ok(
      n.startTick >= 0 && n.startTick < SONGSTARTER_FOUR_BARS_TICKS,
      `${context}: startTick out of bounds (${n.startTick})`,
    )
    assert.ok(
      n.durationTicks >= 60 && n.startTick + n.durationTicks <= SONGSTARTER_FOUR_BARS_TICKS,
      `${context}: duration out of bounds (${n.startTick} + ${n.durationTicks})`,
    )
    assert.ok(
      n.pitch >= minPitch && n.pitch <= maxPitch,
      `${context}: pitch ${n.pitch} outside ${minPitch}..${maxPitch}`,
    )
    assert.ok(
      n.velocity >= 0.15 && n.velocity <= 1.0,
      `${context}: velocity ${n.velocity} outside 0.15..1.0`,
    )
  }
}

describe('AI SongStarter: parseChordSymbol', () => {
  it('parses major, minor, 7th, 9th, sus, dim, half-dim, aug, 6th, and accidentals', () => {
    const cases: readonly [string, number, number, readonly number[]][] = [
      ['C', 0, 0, [0, 4, 7]],
      ['Cm', 0, 0, [0, 3, 7]],
      ['Cmaj7', 0, 0, [0, 4, 7, 11]],
      ['Cm7', 0, 0, [0, 3, 7, 10]],
      ['C7', 0, 0, [0, 4, 7, 10]],
      ['Cm9', 0, 0, [0, 3, 7, 10, 14]],
      ['Cmaj9', 0, 0, [0, 4, 7, 11, 14]],
      ['C9', 0, 0, [0, 4, 7, 10, 14]],
      ['Cadd9', 0, 0, [0, 4, 7, 14]],
      ['Csus4', 0, 0, [0, 5, 7]],
      ['Csus2', 0, 0, [0, 2, 7]],
      ['Cdim', 0, 0, [0, 3, 6]],
      ['Cdim7', 0, 0, [0, 3, 6, 9]],
      ['Cm7b5', 0, 0, [0, 3, 6, 10]],
      ['Caug', 0, 0, [0, 4, 8]],
      ['C6', 0, 0, [0, 4, 7, 9]],
      ['Cm6', 0, 0, [0, 3, 7, 9]],
      ['F#m7', 6, 6, [0, 3, 7, 10]],
      ['Bbmaj7', 10, 10, [0, 4, 7, 11]],
      ['Eb7', 3, 3, [0, 4, 7, 10]],
    ]

    for (const [symbol, expectedRoot, expectedBass, expectedIntervals] of cases) {
      const parsed = parseChordSymbol(symbol)
      assert.ok(parsed, `expected ${symbol} to parse`)
      assert.equal(parsed.rootPc, expectedRoot, `${symbol} rootPc`)
      assert.equal(parsed.bassPc, expectedBass, `${symbol} bassPc`)
      assert.deepEqual(parsed.intervals, expectedIntervals, `${symbol} intervals`)
      assert.equal(parsed.label, symbol)
    }
  })

  it('parses slash chords with distinct rootPc and bassPc', () => {
    const gOverB = parseChordSymbol('G/B')
    assert.ok(gOverB)
    assert.equal(gOverB.rootPc, 7)
    assert.equal(gOverB.bassPc, 11)
    assert.deepEqual(gOverB.intervals, [0, 4, 7])
    assert.equal(gOverB.label, 'G/B')

    const dm7OverG = parseChordSymbol('Dm7/G')
    assert.ok(dm7OverG)
    assert.equal(dm7OverG.rootPc, 2)
    assert.equal(dm7OverG.bassPc, 7)
    assert.deepEqual(dm7OverG.intervals, [0, 3, 7, 10])
    assert.equal(dm7OverG.label, 'Dm7/G')
  })

  it('returns null for invalid chord strings', () => {
    const invalids = ['', '   ', 'H7', 'Cxyz', 'G/', 'G/H', '123', 'Cmaj7/Z']
    for (const bad of invalids) {
      assert.equal(parseChordSymbol(bad), null, `expected "${bad}" to return null`)
    }
  })
})

describe('AI SongStarter: synthesizeBlueprintFromDirection', () => {
  it('synthesizes valid 480 PPQ blueprints across all drum/bass/lead/density combinations', () => {
    for (const drumStyle of ALL_DRUM_STYLES) {
      for (const bassStyle of ALL_BASS_STYLES) {
        for (const leadStyle of ALL_LEAD_STYLES) {
          for (const density of ALL_DENSITIES) {
            const ctx = `${drumStyle}/${bassStyle}/${leadStyle}/${density}`
            const bp = synthesizeBlueprintFromDirection(
              {
                title: 'Midnight Drive',
                bpm: 112,
                key: 'Eb',
                scale: 'major',
                chords: ['Abmaj7', 'G7', 'Cm9', 'Fm7'],
                drumStyle,
                bassStyle,
                leadStyle,
                density,
                summary: '都会的なシティポップ進行。',
              },
              { prompt: '夜のドライブ' },
              77,
            )
            assert.ok(bp, `${ctx}: blueprint must not be null`)
            assert.equal(bp.chords.length, 4)
            assert.equal(bp.drumGrid.length, 4)
            for (const row of bp.drumGrid) {
              assert.equal(row.length, 16)
            }
            assertValidNotes(bp.bassNotes, 28, 55, `${ctx} bass`)
            assertValidNotes(bp.leadNotes, 48, 84, `${ctx} lead`)
          }
        }
      }
    }
  })

  it('reflects slash chord bass notes on bar downbeats', () => {
    const bp = synthesizeBlueprintFromDirection(
      {
        title: 'Slash Harmony',
        bpm: 96,
        key: 'C',
        scale: 'major',
        chords: ['Cmaj7', 'G/B', 'Am7', 'Dm7/G'],
        drumStyle: 'city-pop',
        bassStyle: 'syncopated-groove',
        leadStyle: 'lofi-epiano',
        density: 'medium',
      },
      {},
      12,
    )
    assert.ok(bp)
    const bar2Downbeat = bp.bassNotes.find((n) => n.startTick === 1920)
    const bar4Downbeat = bp.bassNotes.find((n) => n.startTick === 5760)
    assert.ok(bar2Downbeat, 'bar 2 downbeat bass note missing')
    assert.ok(bar4Downbeat, 'bar 4 downbeat bass note missing')
    assert.equal(bar2Downbeat.pitch % 12, 11, 'G/B downbeat bass should be B (pc 11)')
    assert.equal(bar4Downbeat.pitch % 12, 7, 'Dm7/G downbeat bass should be G (pc 7)')
  })

  it('returns null for corrupted or directionless input', () => {
    assert.equal(synthesizeBlueprintFromDirection(null, {}), null)
    assert.equal(synthesizeBlueprintFromDirection('invalid', {}), null)
    assert.equal(synthesizeBlueprintFromDirection({}, {}), null)
    assert.equal(
      synthesizeBlueprintFromDirection({ chords: ['???', 'bad', 'nope', 'xxx'] }, {}),
      null,
    )
    assert.equal(
      synthesizeBlueprintFromDirection({ chords: ['Cm7', '???', '???', '???'] }, {}),
      null,
    )
    assert.equal(
      synthesizeBlueprintFromDirection(
        { drumStyle: 'unknown', bassStyle: 'unknown', leadStyle: 'unknown' },
        {},
      ),
      null,
    )
  })
})

describe('AI SongStarter: extractJsonFromAiOutput', () => {
  it('extracts JSON from OpenAI choices[0].message.content string', async () => {
    const { extractJsonFromAiOutput } = await loadAiRoute()
    const result = extractJsonFromAiOutput({
      choices: [
        {
          message: {
            content: '{"title":"Neon Rain","bpm":108,"chords":["Fm7","Bb7","Ebmaj7","Cm7"]}',
          },
        },
      ],
    })
    assert.deepEqual(result, {
      title: 'Neon Rain',
      bpm: 108,
      chords: ['Fm7', 'Bb7', 'Ebmaj7', 'Cm7'],
    })
  })

  it('extracts JSON from OpenAI structured text content parts', async () => {
    const { extractJsonFromAiOutput } = await loadAiRoute()
    const result = extractJsonFromAiOutput({
      choices: [
        {
          message: {
            content: [
              { type: 'text', text: '<think>choosing chords...</think>' },
              { type: 'text', text: '{"title":"Parted","bpm":92}' },
            ],
          },
        },
      ],
    })
    assert.deepEqual(result, { title: 'Parted', bpm: 92 })
  })

  it('strips <think>...</think> blocks and markdown code fences', async () => {
    const { extractJsonFromAiOutput } = await loadAiRoute()
    const raw = `<think>
Let's design a chill lo-fi chord progression with {braces} inside thinking.
</think>
\`\`\`json
{
  "title": "Late Night Lo-Fi",
  "bpm": 82,
  "drumStyle": "boom-bap"
}
\`\`\``
    const result = extractJsonFromAiOutput(raw)
    assert.deepEqual(result, {
      title: 'Late Night Lo-Fi',
      bpm: 82,
      drumStyle: 'boom-bap',
    })
  })

  it('supports legacy Workers AI response string and object formats', async () => {
    const { extractJsonFromAiOutput } = await loadAiRoute()
    assert.deepEqual(
      extractJsonFromAiOutput({ response: '{"title":"LegacyStr","bpm":120}' }),
      { title: 'LegacyStr', bpm: 120 },
    )
    assert.deepEqual(
      extractJsonFromAiOutput({ response: { title: 'LegacyObj', bpm: 124 } }),
      { title: 'LegacyObj', bpm: 124 },
    )
  })

  it('returns null for invalid or unparseable inputs', async () => {
    const { extractJsonFromAiOutput } = await loadAiRoute()
    assert.equal(extractJsonFromAiOutput(null), null)
    assert.equal(extractJsonFromAiOutput(42), null)
    assert.equal(extractJsonFromAiOutput('no json here'), null)
    assert.equal(extractJsonFromAiOutput('{broken json'), null)
    assert.equal(extractJsonFromAiOutput({ choices: [] }), null)
    assert.equal(extractJsonFromAiOutput({ unrelated: true }), null)
  })
})
