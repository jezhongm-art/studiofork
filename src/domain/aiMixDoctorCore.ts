export const MIX_DOCTOR_MAX_TRACKS = 24 as const
export const MIX_DOCTOR_MAX_FINDINGS = 5 as const
export const MIX_DOCTOR_MAX_STRENGTHS = 2 as const

export type MixDoctorTrackKind = 'audio' | 'midi' | 'drum'

export interface MixDoctorTrackSummary {
  readonly id: string
  readonly name: string
  readonly kind: MixDoctorTrackKind
  readonly volume: number
  readonly pan: number
  readonly muted: boolean
  readonly clipCount: number
  readonly fxEnabled: boolean
  readonly eqEnabled?: boolean
  readonly eqLowDb?: number
  readonly eqMidDb?: number
  readonly eqHighDb?: number
  readonly hpfEnabled?: boolean
  readonly hpfHz?: number
  readonly compEnabled?: boolean
  readonly ampEnabled?: boolean
  readonly reverbMix?: number
  readonly delayMix?: number
}

export interface MixDoctorMasteringSummary {
  readonly enabled: boolean
  readonly preset?: string
  readonly inputLufs?: number
  readonly outputLufs?: number
  readonly inputPeakDb?: number
  readonly lowRatio?: number
  readonly midRatio?: number
  readonly highRatio?: number
}

export interface MixDoctorRequest {
  readonly title: string
  readonly bpm: number
  readonly tracks: readonly MixDoctorTrackSummary[]
  readonly mastering?: MixDoctorMasteringSummary
}

export type MixDoctorSeverity = 'high' | 'medium' | 'tip'
export type MixDoctorCategory = 'balance' | 'pan' | 'eq' | 'dynamics' | 'space'

export interface MixDoctorFinding {
  readonly severity: MixDoctorSeverity
  readonly category: MixDoctorCategory
  readonly trackId?: string
  readonly trackName?: string
  readonly title: string
  readonly detail: string
  readonly actionHint: string
}

export interface MixDoctorReport {
  readonly headline: string
  readonly findings: readonly MixDoctorFinding[]
  readonly strengths: readonly string[]
}

export interface MixDoctorProjectLike {
  readonly title?: string
  readonly bpm?: number
  readonly tracks?: readonly {
    readonly id?: string
    readonly name?: string
    readonly kind?: string
    readonly volume?: number
    readonly pan?: number
    readonly muted?: boolean
    readonly clips?: readonly unknown[]
    readonly fx?: {
      readonly fxEnabled?: boolean
      readonly eq?: {
        readonly enabled?: boolean
        readonly lowDb?: number
        readonly midDb?: number
        readonly highDb?: number
        readonly hpfEnabled?: boolean
        readonly hpfHz?: number
      }
      readonly compressor?: { readonly enabled?: boolean }
      readonly amp?: { readonly enabled?: boolean }
      readonly reverb?: { readonly enabled?: boolean; readonly mix?: number }
      readonly delay?: { readonly enabled?: boolean; readonly mix?: number }
    }
  }[]
  readonly mastering?: {
    readonly enabled?: boolean
    readonly preset?: string
    readonly analysis?: {
      readonly inputLufs?: number
      readonly outputLufs?: number
      readonly inputPeakDb?: number
      readonly lowRatio?: number
      readonly midRatio?: number
      readonly highRatio?: number
    }
  }
}

const VALID_TRACK_KINDS: ReadonlySet<string> = new Set(['audio', 'midi', 'drum'])
const VALID_SEVERITIES: ReadonlySet<string> = new Set(['high', 'medium', 'tip'])
const VALID_CATEGORIES: ReadonlySet<string> = new Set([
  'balance',
  'pan',
  'eq',
  'dynamics',
  'space',
])

const LOW_END_TRACK_PATTERN = /bass|ベース|kick|キック|sub|808|drum|ドラム|perc/i

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function finiteOrUndefined(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
  return round2(clamp(value, min, max))
}

function clampString(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (!trimmed) return fallback
  return trimmed.slice(0, maxLen)
}

function normalizeTrackKind(value: unknown): MixDoctorTrackKind {
  return typeof value === 'string' && VALID_TRACK_KINDS.has(value)
    ? (value as MixDoctorTrackKind)
    : 'audio'
}

export function buildMixDoctorRequest(projectLike: MixDoctorProjectLike): MixDoctorRequest {
  const title = clampString(projectLike.title, 80, 'Untitled')
  const rawBpm =
    typeof projectLike.bpm === 'number' && Number.isFinite(projectLike.bpm) ? projectLike.bpm : 120
  const bpm = Math.round(clamp(rawBpm, 40, 240))

  const rawTracks = Array.isArray(projectLike.tracks) ? projectLike.tracks : []
  const tracks: MixDoctorTrackSummary[] = rawTracks
    .slice(0, MIX_DOCTOR_MAX_TRACKS)
    .map((track, idx) => {
      const fx = track.fx
      const eq = fx?.eq
      const reverbMix =
        fx?.reverb?.enabled === true ? finiteOrUndefined(fx.reverb.mix, 0, 100) : undefined
      const delayMix =
        fx?.delay?.enabled === true ? finiteOrUndefined(fx.delay.mix, 0, 100) : undefined

      return {
        id: clampString(track.id, 64, `track-${idx + 1}`),
        name: clampString(track.name, 48, `Track ${idx + 1}`),
        kind: normalizeTrackKind(track.kind),
        volume: round2(
          clamp(
            typeof track.volume === 'number' && Number.isFinite(track.volume) ? track.volume : 0.8,
            0,
            1.5,
          ),
        ),
        pan: round2(
          clamp(
            typeof track.pan === 'number' && Number.isFinite(track.pan) ? track.pan : 0,
            -1,
            1,
          ),
        ),
        muted: Boolean(track.muted),
        clipCount: Array.isArray(track.clips) ? Math.min(999, track.clips.length) : 0,
        fxEnabled: Boolean(fx?.fxEnabled),
        ...(eq?.enabled !== undefined ? { eqEnabled: Boolean(eq.enabled) } : {}),
        ...(eq?.enabled ? { eqLowDb: finiteOrUndefined(eq.lowDb, -24, 24) } : {}),
        ...(eq?.enabled ? { eqMidDb: finiteOrUndefined(eq.midDb, -24, 24) } : {}),
        ...(eq?.enabled ? { eqHighDb: finiteOrUndefined(eq.highDb, -24, 24) } : {}),
        ...(eq?.hpfEnabled !== undefined ? { hpfEnabled: Boolean(eq.hpfEnabled) } : {}),
        ...(eq?.hpfEnabled ? { hpfHz: finiteOrUndefined(eq.hpfHz, 20, 2000) } : {}),
        ...(fx?.compressor?.enabled !== undefined
          ? { compEnabled: Boolean(fx.compressor.enabled) }
          : {}),
        ...(fx?.amp?.enabled !== undefined ? { ampEnabled: Boolean(fx.amp.enabled) } : {}),
        ...(reverbMix !== undefined ? { reverbMix } : {}),
        ...(delayMix !== undefined ? { delayMix } : {}),
      }
    })

  const rawMaster = projectLike.mastering
  const analysis = rawMaster?.analysis
  const mastering: MixDoctorMasteringSummary | undefined = rawMaster
    ? {
        enabled: Boolean(rawMaster.enabled),
        ...(rawMaster.preset ? { preset: clampString(rawMaster.preset, 32) } : {}),
        ...(analysis
          ? {
              inputLufs: finiteOrUndefined(analysis.inputLufs, -80, 12),
              outputLufs: finiteOrUndefined(analysis.outputLufs, -80, 12),
              inputPeakDb: finiteOrUndefined(analysis.inputPeakDb, -96, 12),
              lowRatio: finiteOrUndefined(analysis.lowRatio, 0, 1),
              midRatio: finiteOrUndefined(analysis.midRatio, 0, 1),
              highRatio: finiteOrUndefined(analysis.highRatio, 0, 1),
            }
          : {}),
      }
    : undefined

  return {
    title,
    bpm,
    tracks,
    ...(mastering ? { mastering } : {}),
  }
}

export function sanitizeMixDoctorRequest(raw: unknown): MixDoctorRequest | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  if (!Array.isArray(record.tracks) || record.tracks.length === 0) return null

  const title = clampString(record.title, 80, 'Untitled')
  const rawBpm =
    typeof record.bpm === 'number' && Number.isFinite(record.bpm) ? record.bpm : 120
  const bpm = Math.round(clamp(rawBpm, 40, 240))

  const tracks: MixDoctorTrackSummary[] = []
  for (let i = 0; i < Math.min(record.tracks.length, MIX_DOCTOR_MAX_TRACKS); i++) {
    const item = record.tracks[i]
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const t = item as Record<string, unknown>
    const eqLowDb = finiteOrUndefined(t.eqLowDb, -24, 24)
    const eqMidDb = finiteOrUndefined(t.eqMidDb, -24, 24)
    const eqHighDb = finiteOrUndefined(t.eqHighDb, -24, 24)
    const hpfHz = finiteOrUndefined(t.hpfHz, 20, 2000)
    const reverbMix = finiteOrUndefined(t.reverbMix, 0, 100)
    const delayMix = finiteOrUndefined(t.delayMix, 0, 100)
    const clipCount =
      typeof t.clipCount === 'number' && Number.isFinite(t.clipCount)
        ? Math.max(0, Math.min(999, Math.floor(t.clipCount)))
        : 0

    tracks.push({
      id: clampString(t.id, 64, `track-${i + 1}`),
      name: clampString(t.name, 48, `Track ${i + 1}`),
      kind: normalizeTrackKind(t.kind),
      volume: round2(
        clamp(typeof t.volume === 'number' && Number.isFinite(t.volume) ? t.volume : 0.8, 0, 1.5),
      ),
      pan: round2(
        clamp(typeof t.pan === 'number' && Number.isFinite(t.pan) ? t.pan : 0, -1, 1),
      ),
      muted: Boolean(t.muted),
      clipCount,
      fxEnabled: Boolean(t.fxEnabled),
      ...(typeof t.eqEnabled === 'boolean' ? { eqEnabled: t.eqEnabled } : {}),
      ...(eqLowDb !== undefined ? { eqLowDb } : {}),
      ...(eqMidDb !== undefined ? { eqMidDb } : {}),
      ...(eqHighDb !== undefined ? { eqHighDb } : {}),
      ...(typeof t.hpfEnabled === 'boolean' ? { hpfEnabled: t.hpfEnabled } : {}),
      ...(hpfHz !== undefined ? { hpfHz } : {}),
      ...(typeof t.compEnabled === 'boolean' ? { compEnabled: t.compEnabled } : {}),
      ...(typeof t.ampEnabled === 'boolean' ? { ampEnabled: t.ampEnabled } : {}),
      ...(reverbMix !== undefined ? { reverbMix } : {}),
      ...(delayMix !== undefined ? { delayMix } : {}),
    })
  }

  if (tracks.length === 0) return null

  let mastering: MixDoctorMasteringSummary | undefined
  if (record.mastering && typeof record.mastering === 'object' && !Array.isArray(record.mastering)) {
    const m = record.mastering as Record<string, unknown>
    const preset = clampString(m.preset, 32)
    const inputLufs = finiteOrUndefined(m.inputLufs, -80, 12)
    const outputLufs = finiteOrUndefined(m.outputLufs, -80, 12)
    const inputPeakDb = finiteOrUndefined(m.inputPeakDb, -96, 12)
    const lowRatio = finiteOrUndefined(m.lowRatio, 0, 1)
    const midRatio = finiteOrUndefined(m.midRatio, 0, 1)
    const highRatio = finiteOrUndefined(m.highRatio, 0, 1)
    mastering = {
      enabled: Boolean(m.enabled),
      ...(preset ? { preset } : {}),
      ...(inputLufs !== undefined ? { inputLufs } : {}),
      ...(outputLufs !== undefined ? { outputLufs } : {}),
      ...(inputPeakDb !== undefined ? { inputPeakDb } : {}),
      ...(lowRatio !== undefined ? { lowRatio } : {}),
      ...(midRatio !== undefined ? { midRatio } : {}),
      ...(highRatio !== undefined ? { highRatio } : {}),
    }
  }

  return {
    title,
    bpm,
    tracks,
    ...(mastering ? { mastering } : {}),
  }
}

function isLowEndTrack(track: MixDoctorTrackSummary): boolean {
  return track.kind === 'drum' || LOW_END_TRACK_PATTERN.test(track.name)
}

export function analyzeMixLocally(input: MixDoctorRequest): MixDoctorReport {
  const unmuted = input.tracks.filter((t) => !t.muted)
  const withClips = unmuted.filter((t) => t.clipCount > 0)
  const active = withClips.length > 0 ? withClips : unmuted

  const findings: MixDoctorFinding[] = []
  const strengths: string[] = []

  const mastering = input.mastering

  // 1. Mastering input peak clipping / headroom risk
  if (mastering?.inputPeakDb !== undefined && mastering.inputPeakDb > -1.0) {
    findings.push({
      severity: 'high',
      category: 'dynamics',
      title: 'マスター入力のピークが高すぎます',
      detail: `入力ピークが ${mastering.inputPeakDb.toFixed(1)} dBFS に達しており、リミッター前段で歪みやすい状態です。`,
      actionHint: '各トラックの音量を全体的に 10〜15% 下げ、-3 dBFS 前後のヘッドルームを確保してください。',
    })
  } else if (mastering?.inputPeakDb !== undefined && mastering.inputPeakDb <= -1.5) {
    strengths.push('マスター入力ピークに十分なヘッドルームが確保されています。')
  }

  // 2. Multiple tracks pushed near max volume (>= 0.9)
  const loudTracks = active.filter((t) => t.volume >= 0.9)
  if (loudTracks.length >= 2) {
    const loudest = [...loudTracks].sort((a, b) => b.volume - a.volume)[0]
    findings.push({
      severity: 'high',
      category: 'balance',
      trackId: loudest.id,
      trackName: loudest.name,
      title: '複数トラックの音量が上限付近です',
      detail: `${loudTracks.length} トラックが音量 90% 以上に設定されており、全体のヘッドルームが不足しています。`,
      actionHint: `「${loudest.name}」など音量の高いトラックを 70〜80% 程度まで下げてバランスを取り直してください。`,
    })
  } else if (active.length >= 2 && loudTracks.length === 0) {
    strengths.push('各トラックの音量バランスに無理がなく、ヘッドルームに余裕があります。')
  }

  // 3. Mastering low-end heavy ratio
  if (mastering?.lowRatio !== undefined && mastering.lowRatio > 0.48) {
    findings.push({
      severity: 'high',
      category: 'eq',
      title: '低域エネルギーが過多になっています',
      detail: `帯域解析の低域比率が ${Math.round(mastering.lowRatio * 100)}% と高く、ミックス全体がこもりやすい状態です。`,
      actionHint: 'ベース・ドラム以外のトラックに HPF (80〜120 Hz) を適用し、低域の重なりを整理してください。',
    })
  }

  // 4. Center-clustered panning
  if (active.length >= 3 && active.every((t) => Math.abs(t.pan) < 0.15)) {
    const panCandidate = active.find((t) => !isLowEndTrack(t)) ?? active[0]
    findings.push({
      severity: 'medium',
      category: 'pan',
      trackId: panCandidate.id,
      trackName: panCandidate.name,
      title: '全トラックが中央付近に集中しています',
      detail: `${active.length} トラックすべてがパン ±15% 以内にあり、音の分離感とステレオ幅が狭くなっています。`,
      actionHint: `ベースとドラムを中央に残しつつ、「${panCandidate.name}」などの上モノを左右 ±25〜45% に振ってください。`,
    })
  } else if (active.length >= 3 && active.some((t) => Math.abs(t.pan) >= 0.2)) {
    strengths.push('パンが左右に配置されており、ステレオの広がりが確保されています。')
  }

  // 5. Missing HPF on non-bass / non-drum Audio or MIDI tracks
  const missingHpfTracks = active.filter(
    (t) => !isLowEndTrack(t) && !(t.fxEnabled && t.eqEnabled && t.hpfEnabled),
  )
  if (missingHpfTracks.length > 0 && active.length >= 2) {
    const target = missingHpfTracks[0]
    findings.push({
      severity: 'medium',
      category: 'eq',
      trackId: target.id,
      trackName: target.name,
      title: '上モノトラックに HPF が未設定です',
      detail: `「${target.name}」など ${missingHpfTracks.length} トラックで不要な超低域がカットされておらず、ベース帯域と干渉しやすくなります。`,
      actionHint: `「${target.name}」の FX で EQ と HPF を有効にし、80〜120 Hz 付近からローカットしてください。`,
    })
  } else if (active.length >= 2 && active.some((t) => !isLowEndTrack(t))) {
    strengths.push('非ベース系トラックに HPF が設定され、低域の濁りが抑えられています。')
  }

  // 6. Excessive reverb mix (>= 45)
  const wetReverbTracks = active.filter((t) => t.fxEnabled && (t.reverbMix ?? 0) >= 45)
  if (wetReverbTracks.length > 0) {
    const wettest = [...wetReverbTracks].sort(
      (a, b) => (b.reverbMix ?? 0) - (a.reverbMix ?? 0),
    )[0]
    findings.push({
      severity: 'medium',
      category: 'space',
      trackId: wettest.id,
      trackName: wettest.name,
      title: 'リバーブ量が多めで輪郭がぼやけやすい状態です',
      detail: `「${wettest.name}」のリバーブ Mix が ${Math.round(wettest.reverbMix ?? 0)}% に達しています。`,
      actionHint: `「${wettest.name}」の Reverb Mix を 15〜30% 程度へ下げると定位と明瞭度が改善します。`,
    })
  }

  // 7. Mastering high-frequency balance tip
  if (mastering?.highRatio !== undefined && mastering.highRatio < 0.12) {
    findings.push({
      severity: 'tip',
      category: 'eq',
      title: '高域の抜け感がやや控えめです',
      detail: `帯域解析の高域比率が ${Math.round(mastering.highRatio * 100)}% と低めで、やや暗い印象になりやすい状態です。`,
      actionHint: 'ハイハットやリードの EQ High を +1〜2 dB 上げるか、Mastering プリセット「Clarity」を試してください。',
    })
  } else if (mastering?.highRatio !== undefined && mastering.highRatio > 0.42) {
    findings.push({
      severity: 'tip',
      category: 'eq',
      title: '高域成分がやや強めです',
      detail: `帯域解析の高域比率が ${Math.round(mastering.highRatio * 100)}% と高めで、耳疲れしやすい傾向があります。`,
      actionHint: 'シンバルやリードの高域を -1.5 dB ほど抑えるか、Mastering プリセット「Warm Tape」を試してください。',
    })
  }

  // 8. Safe fallback tip when mix looks clean
  if (findings.length === 0) {
    if (mastering?.inputLufs === undefined) {
      findings.push({
        severity: 'tip',
        category: 'dynamics',
        title: '基本バランスは良好です — 音圧解析で仕上げを確認',
        detail: 'トラック設定に大きな問題は見つかりませんでした。マスタリング解析を行うと音圧や帯域バランスも確認できます。',
        actionHint: '「Mastering」タブで「解析してマスタリング」を実行し、LUFS とピーク値を確認してください。',
      })
    } else {
      findings.push({
        severity: 'tip',
        category: 'balance',
        title: '全体のミックスバランスは良好です',
        detail: '音量・パン・低域整理ともに安定しています。小音量再生やモノラル環境での聴こえ方も確認すると万全です。',
        actionHint: 'Mastering タブの A/B スイッチで原音と聴き比べ、主役パートの聴こえ方を最終確認してください。',
      })
    }
  }

  const trimmedFindings = findings.slice(0, MIX_DOCTOR_MAX_FINDINGS)
  const trimmedStrengths = strengths.slice(0, MIX_DOCTOR_MAX_STRENGTHS)
  if (trimmedStrengths.length === 0 && active.length > 0) {
    trimmedStrengths.push(`アクティブな ${active.length} トラック構成でミックスの全体像が掴みやすい状態です。`)
  }

  const highCount = trimmedFindings.filter((f) => f.severity === 'high').length
  const mediumCount = trimmedFindings.filter((f) => f.severity === 'medium').length
  let headline: string
  if (highCount > 0) {
    headline = `優先度高の改善点が ${highCount} 件あります。音量・低域の整理から着手すると効果的です。`
  } else if (mediumCount > 0) {
    headline = `基本バランスは安定しています。定位や FX の調整 (${mediumCount} 件) で分離感が向上します。`
  } else {
    headline = '全体のミックスバランスは良好です。仕上げの確認ポイントをまとめました。'
  }

  return {
    headline: headline.slice(0, 80),
    findings: trimmedFindings,
    strengths: trimmedStrengths,
  }
}

function resolveTrackRef(
  rawTrackId: unknown,
  rawTrackName: unknown,
  tracks: readonly MixDoctorTrackSummary[],
): { readonly trackId?: string; readonly trackName?: string } {
  const idCandidate = clampString(rawTrackId, 64)
  if (idCandidate) {
    const byId = tracks.find((t) => t.id === idCandidate)
    if (byId) {
      return { trackId: byId.id, trackName: byId.name }
    }
  }

  const nameCandidate = clampString(rawTrackName, 48)
  if (nameCandidate) {
    const lower = nameCandidate.toLowerCase()
    const exact = tracks.find((t) => t.name.trim().toLowerCase() === lower)
    if (exact) {
      return { trackId: exact.id, trackName: exact.name }
    }
    const partial = tracks.find(
      (t) =>
        t.name.trim().toLowerCase().includes(lower) ||
        lower.includes(t.name.trim().toLowerCase()),
    )
    if (partial) {
      return { trackId: partial.id, trackName: partial.name }
    }
    return { trackName: nameCandidate }
  }

  return {}
}

export function sanitizeMixDoctorReport(
  raw: unknown,
  input: MixDoctorRequest,
): MixDoctorReport | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  if (!Array.isArray(record.findings)) return null

  const findings: MixDoctorFinding[] = []
  for (const item of record.findings) {
    if (findings.length >= MIX_DOCTOR_MAX_FINDINGS) break
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const f = item as Record<string, unknown>

    const severity: MixDoctorSeverity =
      typeof f.severity === 'string' && VALID_SEVERITIES.has(f.severity)
        ? (f.severity as MixDoctorSeverity)
        : 'tip'
    const category: MixDoctorCategory =
      typeof f.category === 'string' && VALID_CATEGORIES.has(f.category)
        ? (f.category as MixDoctorCategory)
        : 'balance'

    const title = clampString(f.title, 72)
    const detail = clampString(f.detail, 220)
    const actionHint = clampString(f.actionHint, 180)
    if (!title || !detail || !actionHint) continue

    const trackRef = resolveTrackRef(f.trackId, f.trackName, input.tracks)

    findings.push({
      severity,
      category,
      ...(trackRef.trackId ? { trackId: trackRef.trackId } : {}),
      ...(trackRef.trackName ? { trackName: trackRef.trackName } : {}),
      title,
      detail,
      actionHint,
    })
  }

  if (findings.length === 0) return null

  const rawStrengths = Array.isArray(record.strengths) ? record.strengths : []
  const strengths: string[] = []
  for (const s of rawStrengths) {
    if (strengths.length >= MIX_DOCTOR_MAX_STRENGTHS) break
    const text = clampString(s, 120)
    if (text) strengths.push(text)
  }

  const headline = clampString(
    record.headline,
    80,
    `ミックスの改善ポイントを ${findings.length} 件抽出しました。`,
  )

  return {
    headline,
    findings,
    strengths,
  }
}
