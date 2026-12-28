import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  analyzeMixLocally,
  buildMixDoctorRequest,
  MIX_DOCTOR_MAX_TRACKS,
  sanitizeMixDoctorReport,
  type MixDoctorRequest,
} from '../src/domain/aiMixDoctorCore.ts'

interface AiRouteModule {
  readonly handleAiMixDoctor: (request: Request, env: unknown) => Promise<Response>
}

async function loadAiRoute(): Promise<AiRouteModule> {
  const url = new URL('../worker/routes/ai.ts', import.meta.url).href
  return (await import(url)) as AiRouteModule
}

function createMockEnv(aiRun?: (model: string, input: unknown) => Promise<unknown>) {
  return {
    DB: {
      prepare() {
        return {
          bind() {
            return {
              async first() {
                return { count: 1, window_start: Date.now(), expires_at: Date.now() + 3600_000 }
              },
              async run() {
                return { success: true }
              },
            }
          },
        }
      },
    },
    ...(aiRun ? { AI: { run: aiRun } } : {}),
  }
}

describe('AI Mix Doctor: buildMixDoctorRequest', () => {
  it('clamps to 24 tracks, strips clip payloads/notes, and forwards mastering analysis', () => {
    const tracks = Array.from({ length: 30 }, (_, idx) => ({
      id: `t-${idx + 1}`,
      name: `Track ${idx + 1}`,
      kind: idx === 0 ? 'drum' : 'midi',
      volume: 0.75,
      pan: 0,
      muted: false,
      fx: {
        fxEnabled: true,
        eq: { enabled: true, lowDb: 1.5, midDb: -1, highDb: 2, hpfEnabled: true, hpfHz: 90 },
        compressor: { enabled: true },
        amp: { enabled: false },
        reverb: { enabled: true, mix: 25 },
        delay: { enabled: false, mix: 50 },
      },
      clips: [
        {
          id: `c-${idx}`,
          kind: 'midi',
          notes: [{ pitch: 60, startTick: 0, durationTicks: 480 }],
          peaks: [0.1, 0.5, 0.9],
        },
      ],
    }))

    const req = buildMixDoctorRequest({
      title: 'Midnight Groove',
      bpm: 118,
      tracks,
      mastering: {
        enabled: true,
        preset: 'streaming',
        analysis: {
          inputLufs: -15.2,
          outputLufs: -14.0,
          inputPeakDb: -1.8,
          lowRatio: 0.36,
          midRatio: 0.42,
          highRatio: 0.22,
        },
      },
    })

    assert.equal(req.tracks.length, MIX_DOCTOR_MAX_TRACKS)
    assert.equal(req.tracks[0].clipCount, 1)
    assert.equal('clips' in req.tracks[0], false)
    assert.equal(req.tracks[0].reverbMix, 25)
    assert.equal(req.tracks[0].delayMix, undefined)
    assert.equal(req.mastering?.enabled, true)
    assert.equal(req.mastering?.inputLufs, -15.2)
    assert.equal(req.mastering?.outputLufs, -14)
    assert.equal(req.mastering?.inputPeakDb, -1.8)
    assert.equal(req.mastering?.lowRatio, 0.36)
    assert.equal(req.mastering?.midRatio, 0.42)
    assert.equal(req.mastering?.highRatio, 0.22)
  })
})

describe('AI Mix Doctor: analyzeMixLocally', () => {
  it('detects center-clustered pan, missing HPF, hot volumes, excessive reverb, and low-end heavy mastering', () => {
    const input: MixDoctorRequest = {
      title: 'Muddy Demo',
      bpm: 120,
      tracks: [
        {
          id: 'tr-drum',
          name: 'Drums',
          kind: 'drum',
          volume: 0.95,
          pan: 0,
          muted: false,
          clipCount: 2,
          fxEnabled: false,
        },
        {
          id: 'tr-bass',
          name: 'Sub Bass',
          kind: 'midi',
          volume: 0.92,
          pan: 0.05,
          muted: false,
          clipCount: 1,
          fxEnabled: false,
        },
        {
          id: 'tr-lead',
          name: 'Lead Guitar',
          kind: 'audio',
          volume: 0.85,
          pan: -0.05,
          muted: false,
          clipCount: 1,
          fxEnabled: true,
          eqEnabled: false,
          hpfEnabled: false,
          reverbMix: 55,
        },
      ],
      mastering: {
        enabled: true,
        inputPeakDb: -0.3,
        lowRatio: 0.56,
        midRatio: 0.3,
        highRatio: 0.14,
      },
    }

    const report = analyzeMixLocally(input)
    assert.ok(report.headline.length > 0 && report.headline.length <= 80)
    assert.ok(report.findings.length >= 3 && report.findings.length <= 5)

    const categories = new Set(report.findings.map((f) => f.category))
    assert.ok(categories.has('dynamics'), 'expected mastering peak dynamics finding')
    assert.ok(categories.has('balance'), 'expected loud tracks balance finding')
    assert.ok(categories.has('eq'), 'expected low-end / HPF eq finding')
    assert.ok(categories.has('pan'), 'expected center-clustered pan finding')
  })

  it('produces a safe positive report for a well-balanced mix', () => {
    const input: MixDoctorRequest = {
      title: 'Clean Mix',
      bpm: 110,
      tracks: [
        {
          id: 'tr-drum',
          name: 'Drums',
          kind: 'drum',
          volume: 0.78,
          pan: 0,
          muted: false,
          clipCount: 1,
          fxEnabled: true,
        },
        {
          id: 'tr-bass',
          name: 'Bass',
          kind: 'midi',
          volume: 0.76,
          pan: 0,
          muted: false,
          clipCount: 1,
          fxEnabled: true,
        },
        {
          id: 'tr-keys',
          name: 'Keys',
          kind: 'midi',
          volume: 0.72,
          pan: 0.35,
          muted: false,
          clipCount: 1,
          fxEnabled: true,
          eqEnabled: true,
          hpfEnabled: true,
          hpfHz: 100,
          reverbMix: 20,
        },
      ],
      mastering: {
        enabled: true,
        inputLufs: -16.0,
        outputLufs: -14.0,
        inputPeakDb: -3.2,
        lowRatio: 0.34,
        midRatio: 0.42,
        highRatio: 0.24,
      },
    }

    const report = analyzeMixLocally(input)
    assert.ok(report.headline.length > 0)
    assert.equal(report.findings.length, 1)
    assert.equal(report.findings[0].severity, 'tip')
    assert.ok(report.strengths.length >= 1 && report.strengths.length <= 2)
  })
})

describe('AI Mix Doctor: sanitizeMixDoctorReport', () => {
  const sampleInput: MixDoctorRequest = {
    title: 'Test',
    bpm: 120,
    tracks: [
      {
        id: 'trk-vox',
        name: 'Lead Vocal',
        kind: 'audio',
        volume: 0.85,
        pan: 0,
        muted: false,
        clipCount: 1,
        fxEnabled: false,
      },
    ],
  }

  it('resolves trackId from matching trackName and clamps fields', () => {
    const report = sanitizeMixDoctorReport(
      {
        headline: 'ボーカルの低域整理と定位調整で明瞭度が上がります。',
        findings: [
          {
            severity: 'high',
            category: 'eq',
            trackName: 'lead vocal',
            title: 'HPF を有効化',
            detail: '不要な低域が混入しています。',
            actionHint: 'EQ で HPF 100Hz を設定してください。',
          },
        ],
        strengths: ['音量に余裕があります。'],
      },
      sampleInput,
    )

    assert.ok(report)
    assert.equal(report.findings.length, 1)
    assert.equal(report.findings[0].trackId, 'trk-vox')
    assert.equal(report.findings[0].trackName, 'Lead Vocal')
    assert.equal(report.strengths.length, 1)
  })

  it('returns null on corrupted or empty findings input', () => {
    assert.equal(sanitizeMixDoctorReport(null, sampleInput), null)
    assert.equal(sanitizeMixDoctorReport({}, sampleInput), null)
    assert.equal(sanitizeMixDoctorReport({ findings: [] }, sampleInput), null)
    assert.equal(
      sanitizeMixDoctorReport({ findings: [{ severity: 'high', title: 'only title' }] }, sampleInput),
      null,
    )
  })
})

describe('AI Mix Doctor: handleAiMixDoctor worker route', () => {
  const validPayload: MixDoctorRequest = {
    title: 'Worker Test',
    bpm: 124,
    tracks: [
      {
        id: 't-1',
        name: 'Synth Lead',
        kind: 'midi',
        volume: 0.8,
        pan: 0,
        muted: false,
        clipCount: 1,
        fxEnabled: false,
      },
    ],
  }

  it('returns source workers-ai when mock env.AI returns valid JSON', async () => {
    const { handleAiMixDoctor } = await loadAiRoute()
    const env = createMockEnv(async () => ({
      choices: [
        {
          message: {
            content: JSON.stringify({
              headline: 'リードの低域整理で抜けが良くなります。',
              findings: [
                {
                  severity: 'medium',
                  category: 'eq',
                  trackName: 'Synth Lead',
                  title: 'ハイパスフィルターを追加',
                  detail: '低域が不要に膨らみやすい設定です。',
                  actionHint: 'Synth Lead の EQ で HPF を 100 Hz に設定してください。',
                },
              ],
              strengths: ['音量バランスが安定しています。'],
            }),
          },
        },
      ],
    }))

    const request = new Request('https://studiofork.example/api/ai/mix-doctor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayload),
    })

    const res = await handleAiMixDoctor(request, env)
    assert.equal(res.status, 200)
    const data = (await res.json()) as {
      ok: boolean
      source: string
      report: { findings: { trackId?: string }[] }
    }
    assert.equal(data.ok, true)
    assert.equal(data.source, 'workers-ai')
    assert.equal(data.report.findings[0].trackId, 't-1')
  })

  it('falls back to local-rules when env.AI throws an error', async () => {
    const { handleAiMixDoctor } = await loadAiRoute()
    const env = createMockEnv(async () => {
      throw new Error('Workers AI quota exceeded')
    })

    const request = new Request('https://studiofork.example/api/ai/mix-doctor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayload),
    })

    const res = await handleAiMixDoctor(request, env)
    assert.equal(res.status, 200)
    const data = (await res.json()) as {
      ok: boolean
      source: string
      report: { findings: unknown[] }
    }
    assert.equal(data.ok, true)
    assert.equal(data.source, 'local-rules')
    assert.ok(data.report.findings.length >= 1)
  })

  it('returns 400 when tracks array is empty', async () => {
    const { handleAiMixDoctor } = await loadAiRoute()
    const env = createMockEnv()

    const request = new Request('https://studiofork.example/api/ai/mix-doctor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Empty', bpm: 120, tracks: [] }),
    })

    const res = await handleAiMixDoctor(request, env)
    assert.equal(res.status, 400)
  })
})
