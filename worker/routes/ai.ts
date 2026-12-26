import {
  generateSongstarterBlueprint,
  sanitizeSongstarterBlueprint,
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
const WORKERS_AI_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'

function extractJsonFromAiOutput(rawOutput: unknown): unknown {
  if (rawOutput && typeof rawOutput === 'object') {
    const record = rawOutput as Record<string, unknown>
    if (record.response && typeof record.response === 'object') {
      return record.response
    }
    if (typeof record.response === 'string') {
      return extractJsonFromAiOutput(record.response)
    }
    if (typeof record.title === 'string' || Array.isArray(record.chords)) {
      return record
    }
  }
  if (typeof rawOutput !== 'string') {
    return null
  }
  const trimmed = rawOutput.trim()
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed)
  const candidate = fenced ? fenced[1].trim() : trimmed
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
        'You are a music composition assistant for a 480 PPQ DAW (1 bar = 1920 ticks, 4 bars = 7680 ticks).',
        'Return ONLY a single valid JSON object with NO markdown or commentary.',
        'Schema:',
        '{',
        '  "title": string,',
        '  "bpm": number (40..240),',
        '  "key": "C"|"C#"|"D"|"Eb"|"E"|"F"|"F#"|"G"|"Ab"|"A"|"Bb"|"B",',
        '  "scale": "major"|"minor",',
        '  "chords": [string, string, string, string] (4 bars),',
        '  "drumGrid": [boolean[16], boolean[16], boolean[16], boolean[16]] (Kick, Snare, Hi-Hat, Clap),',
        '  "bassNotes": [{"startTick": int 0..7560, "durationTicks": int 120..1920, "pitch": int 28..55, "velocity": number 0.3..1.0}],',
        '  "leadNotes": [{"startTick": int 0..7560, "durationTicks": int 120..1920, "pitch": int 52..84, "velocity": number 0.3..1.0}],',
        '  "summary": string (brief Japanese description of mood and chord progression)',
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

      const aiResponse = await runWithTimeout(
        env.AI.run(WORKERS_AI_MODEL as keyof AiModels, {
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          max_tokens: 1024,
          temperature: 0.7,
        }),
        AI_SONGSTARTER_TIMEOUT_MS,
      )

      const parsed = extractJsonFromAiOutput(aiResponse)
      if (parsed && typeof parsed === 'object') {
        const blueprint = sanitizeSongstarterBlueprint(parsed, songstarterInput)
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
