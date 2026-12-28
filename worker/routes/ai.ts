import {
  generateSongstarterBlueprint,
  synthesizeBlueprintFromDirection,
  type SongstarterRequest,
} from '../../src/domain/aiSongstarterCore.ts'
import type { Env } from '../env.ts'
import { jsonResponse, readJsonBody } from '../http.ts'
import {
  consumeRateLimit,
  getClientIp,
  RATE_LIMIT_POLICIES,
  rateLimitExceededResponse,
} from '../rateLimit.ts'
import { getAuthenticatedUser } from './auth.ts'

const MAX_AI_PROMPT_CHARS = 300
const AI_SONGSTARTER_TIMEOUT_MS = 9000
const WORKERS_AI_MODEL = '@cf/google/gemma-4-26b-a4b-it'

function extractTextFromContentParts(content: unknown): string | null {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return null
  const chunks: string[] = []
  for (const part of content) {
    if (
      part &&
      typeof part === 'object' &&
      (part as Record<string, unknown>).type === 'text' &&
      typeof (part as Record<string, unknown>).text === 'string'
    ) {
      chunks.push((part as Record<string, unknown>).text as string)
    }
  }
  return chunks.length > 0 ? chunks.join('\n') : null
}

export function extractJsonFromAiOutput(rawOutput: unknown): unknown {
  if (rawOutput && typeof rawOutput === 'object' && !Array.isArray(rawOutput)) {
    const record = rawOutput as Record<string, unknown>

    // OpenAI-compatible response: { choices: [{ message: { content } }] }
    if (Array.isArray(record.choices) && record.choices.length > 0) {
      const first = record.choices[0]
      if (first && typeof first === 'object') {
        const message = (first as Record<string, unknown>).message
        if (message && typeof message === 'object') {
          const text = extractTextFromContentParts((message as Record<string, unknown>).content)
          if (text !== null) {
            return extractJsonFromAiOutput(text)
          }
        }
      }
      return null
    }

    // Legacy Workers AI response: { response: string | object }
    if (record.response && typeof record.response === 'object' && !Array.isArray(record.response)) {
      return record.response
    }
    if (typeof record.response === 'string') {
      return extractJsonFromAiOutput(record.response)
    }

    // Direct direction / blueprint JSON object
    if (
      typeof record.title === 'string' ||
      Array.isArray(record.chords) ||
      typeof record.drumStyle === 'string' ||
      typeof record.bassStyle === 'string' ||
      typeof record.leadStyle === 'string'
    ) {
      return record
    }
    return null
  }
  if (typeof rawOutput !== 'string') {
    return null
  }
  const stripped = rawOutput.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(stripped)
  const candidate = fenced ? fenced[1].trim() : stripped
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')
  if (start < 0 || end <= start) {
    return null
  }
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as unknown
  } catch {
    return null
  }
}

async function runWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timerId = setTimeout(() => reject(new Error('AI timeout')), timeoutMs)
      }),
    ])
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId)
    }
  }
}

export async function handleAiSongstarter(request: Request, env: Env): Promise<Response> {
  const user = await getAuthenticatedUser(request, env)
  const policy = user
    ? RATE_LIMIT_POLICIES.aiSongstarterUser
    : RATE_LIMIT_POLICIES.aiSongstarterAnon
  const bucketKey = user
    ? `ai:songstarter:user:${user.id}`
    : `ai:songstarter:ip:${getClientIp(request)}`
  const rl = await consumeRateLimit(env, bucketKey, policy.limit, policy.windowMs)
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterSec)
  }

  const body = await readJsonBody(request, 8 * 1024)
  if (!body.ok) {
    return jsonResponse({ error: body.error }, body.status)
  }
  const record = (body.data && typeof body.data === 'object' ? body.data : {}) as Record<
    string,
    unknown
  >
  const rawPrompt = typeof record.prompt === 'string' ? record.prompt.trim() : ''
  if (rawPrompt.length > MAX_AI_PROMPT_CHARS) {
    return jsonResponse(
      { error: `プロンプトは ${MAX_AI_PROMPT_CHARS} 文字以内で入力してください。` },
      400,
    )
  }

  const songstarterInput: SongstarterRequest = {
    ...(rawPrompt.length > 0 ? { prompt: rawPrompt } : {}),
    ...(typeof record.genre === 'string' && record.genre.trim().length > 0
      ? { genre: record.genre.trim().slice(0, 48) }
      : {}),
    ...(typeof record.mood === 'string' && record.mood.trim().length > 0
      ? { mood: record.mood.trim().slice(0, 48) }
      : {}),
    ...(typeof record.bpm === 'number' && Number.isFinite(record.bpm)
      ? { bpm: record.bpm }
      : {}),
  }

  if (env.AI) {
    try {
      const systemPrompt = [
        'You are a music director for StudioFork DAW. Understand Japanese or English musical nuance, mood, genre, and chord requests.',
        'Return ONLY a single valid JSON object with NO markdown, NO commentary, and NO note/tick arrays.',
        'Choose a tasteful 4-bar chord progression (tensions like maj7/m9/add9/sus4, secondary dominants, and slash chords like G/B or Dm7/G are welcome) and matching groove styles.',
        'Schema:',
        '{',
        '  "title": string (short evocative track title matching the user prompt),',
        '  "bpm": integer (40..240),',
        '  "key": "C"|"C#"|"D"|"Eb"|"E"|"F"|"F#"|"G"|"Ab"|"A"|"Bb"|"B",',
        '  "scale": "major"|"minor",',
        '  "chords": [string, string, string, string] (4 standard chord symbols, 1 per bar),',
        '  "drumStyle": "four-on-floor"|"boom-bap"|"city-pop"|"rock-8beat"|"trap-half"|"syncopated-funk",',
        '  "bassStyle": "root-8th"|"octave-drive"|"syncopated-groove"|"walking"|"sub-808"|"pedal-pulse",',
        '  "leadStyle": "pad-and-motif"|"arpeggio"|"riff-stab"|"pentatonic-hook"|"lofi-epiano",',
        '  "density": "sparse"|"medium"|"busy",',
        '  "summary": string (1-2 concise Japanese sentences describing the groove, mood, and chord progression)',
        '}',
      ].join('\n')

      const userPrompt = [
        songstarterInput.prompt ? `Prompt: ${songstarterInput.prompt}` : '',
        songstarterInput.genre ? `Genre: ${songstarterInput.genre}` : '',
        songstarterInput.mood ? `Mood: ${songstarterInput.mood}` : '',
        songstarterInput.bpm ? `Preferred BPM: ${songstarterInput.bpm}` : '',
      ]
        .filter(Boolean)
        .join('\n') || 'Genre: Lo-Fi Hip Hop\nMood: Chill'

      const aiInput: Record<string, unknown> = {
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 512,
        temperature: 0.75,
        response_format: { type: 'json_object' },
      }

      const aiResponse = await runWithTimeout(
        env.AI.run(
          WORKERS_AI_MODEL as keyof AiModels,
          aiInput as unknown as Parameters<Ai['run']>[1],
        ),
        AI_SONGSTARTER_TIMEOUT_MS,
      )

      const parsed = extractJsonFromAiOutput(aiResponse)
      const blueprint =
        parsed !== null ? synthesizeBlueprintFromDirection(parsed, songstarterInput) : null
      if (blueprint) {
        return jsonResponse({
          ok: true,
          source: 'workers-ai' as const,
          blueprint,
        })
      }
    } catch (error) {
      console.warn('[worker-ai-songstarter-fallback]', {
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }

  const fallbackBlueprint = generateSongstarterBlueprint(songstarterInput)
  return jsonResponse({
    ok: true,
    source: 'local-theory' as const,
    blueprint: fallbackBlueprint,
  })
}
