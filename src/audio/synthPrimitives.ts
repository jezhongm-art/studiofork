import { midiPitchToHz } from '../domain/midi.ts'
import type { SynthVoiceKind } from '../domain/seedProjects.ts'
import { MAX_CLIP_FADE_SEC, MIN_ANTICLICK_FADE_SEC } from '../types/studio.ts'

export { midiPitchToHz }

const noiseBufferCache = new WeakMap<BaseAudioContext, AudioBuffer>()

function getNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const existing = noiseBufferCache.get(ctx)
  if (existing) {
    return existing
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate * 1.0))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  // Deterministic LCG noise so offline synthesis peaks are reproducible
  let seed = 0x12345678
  for (let i = 0; i < length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    data[i] = (seed / 0x7fffffff) - 1
  }
  noiseBufferCache.set(ctx, buffer)
  return buffer
}

function scheduleKick(
  ctx: BaseAudioContext,
  destination: AudioNode,
  when: number,
  velocity: number,
  startFreq = 155,
  endFreq = 42,
  decaySec = 0.24,
): void {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(startFreq, when)
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), when + Math.min(0.11, decaySec))

  gain.gain.setValueAtTime(0.0001, when)
  gain.gain.linearRampToValueAtTime(Math.max(0.0001, velocity * 0.9), when + 0.003)
  gain.gain.exponentialRampToValueAtTime(0.0001, when + decaySec)

  osc.connect(gain)
  gain.connect(destination)
  osc.start(when)
  osc.stop(when + decaySec + 0.02)
}

function scheduleSnareClap(
  ctx: BaseAudioContext,
  destination: AudioNode,
  when: number,
  velocity: number,
  isClap: boolean,
  filterHz = 1800,
  decaySec = 0.16,
): void {
  const noise = ctx.createBufferSource()
  noise.buffer = getNoiseBuffer(ctx)

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(filterHz, when)
  filter.Q.setValueAtTime(isClap ? 1.4 : 0.85, when)

  const gain = ctx.createGain()
  const peak = Math.max(0.0001, velocity * 0.55)
  if (isClap) {
    gain.gain.setValueAtTime(0.0001, when)
    gain.gain.linearRampToValueAtTime(peak, when + 0.003)
    gain.gain.exponentialRampToValueAtTime(peak * 0.35, when + 0.015)
    gain.gain.linearRampToValueAtTime(peak * 0.85, when + 0.022)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + decaySec)
  } else {
    gain.gain.setValueAtTime(0.0001, when)
    gain.gain.linearRampToValueAtTime(peak, when + 0.002)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + decaySec)

    const body = ctx.createOscillator()
    const bodyGain = ctx.createGain()
    body.type = 'triangle'
    body.frequency.setValueAtTime(195, when)
    body.frequency.exponentialRampToValueAtTime(110, when + 0.08)
    bodyGain.gain.setValueAtTime(Math.max(0.0001, velocity * 0.35), when)
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.09)
    body.connect(bodyGain)
    bodyGain.connect(destination)
    body.start(when)
    body.stop(when + 0.11)
  }

  noise.connect(filter)
  filter.connect(gain)
  gain.connect(destination)
  noise.start(when)
  noise.stop(when + decaySec + 0.02)
}

function scheduleHatCymbal(
  ctx: BaseAudioContext,
  destination: AudioNode,
  when: number,
  velocity: number,
  filterHz = 7200,
  decaySec = 0.065,
): void {
  const noise = ctx.createBufferSource()
  noise.buffer = getNoiseBuffer(ctx)

  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.setValueAtTime(filterHz, when)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, when)
  gain.gain.linearRampToValueAtTime(Math.max(0.0001, velocity * 0.34), when + 0.002)
  gain.gain.exponentialRampToValueAtTime(0.0001, when + decaySec)

  noise.connect(filter)
  filter.connect(gain)
  gain.connect(destination)
  noise.start(when)
  noise.stop(when + decaySec + 0.02)
}

function schedulePerc(
  ctx: BaseAudioContext,
  destination: AudioNode,
  when: number,
  velocity: number,
  startFreq = 320,
  endFreq = 160,
  decaySec = 0.14,
  wave: OscillatorType = 'triangle',
): void {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = wave
  osc.frequency.setValueAtTime(startFreq, when)
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), when + decaySec)

  gain.gain.setValueAtTime(0.0001, when)
  gain.gain.linearRampToValueAtTime(Math.max(0.0001, velocity * 0.5), when + 0.002)
  gain.gain.exponentialRampToValueAtTime(0.0001, when + decaySec)

  osc.connect(gain)
  gain.connect(destination)
  osc.start(when)
  osc.stop(when + decaySec + 0.02)
}

/**
 * All 16 drum pads mapped onto the 4 core drum primitives.
 */
export function scheduleDrumPad(
  ctx: BaseAudioContext,
  destination: AudioNode,
  when: number,
  padIndex: number,
  velocity = 0.85,
): void {
  const safeVel = Math.min(1, Math.max(0.05, velocity))
  switch (padIndex) {
    case 0: // Kick 1
      scheduleKick(ctx, destination, when, safeVel, 155, 42, 0.24)
      return
    case 1: // Kick 2
      scheduleKick(ctx, destination, when, safeVel, 185, 50, 0.18)
      return
    case 2: // Snare 1
      scheduleSnareClap(ctx, destination, when, safeVel, false, 1850, 0.16)
      return
    case 3: // Rim
      schedulePerc(ctx, destination, when, safeVel * 0.8, 920, 460, 0.055, 'triangle')
      return
    case 4: // Clap
      scheduleSnareClap(ctx, destination, when, safeVel, true, 1600, 0.18)
      return
    case 5: // Closed HH
      scheduleHatCymbal(ctx, destination, when, safeVel, 7600, 0.055)
      return
    case 6: // Open HH
      scheduleHatCymbal(ctx, destination, when, safeVel, 6800, 0.26)
      return
    case 7: // Crash
      scheduleHatCymbal(ctx, destination, when, safeVel * 0.9, 5200, 0.62)
      return
    case 8: // Tom Lo
      schedulePerc(ctx, destination, when, safeVel, 145, 78, 0.22, 'sine')
      return
    case 9: // Tom Mid
      schedulePerc(ctx, destination, when, safeVel, 210, 115, 0.18, 'sine')
      return
    case 10: // Tom Hi
      schedulePerc(ctx, destination, when, safeVel, 290, 165, 0.16, 'sine')
      return
    case 11: // Perc 1
      schedulePerc(ctx, destination, when, safeVel * 0.8, 560, 320, 0.09, 'triangle')
      return
    case 12: // Perc 2
      schedulePerc(ctx, destination, when, safeVel * 0.8, 780, 440, 0.08, 'sine')
      return
    case 13: // Ride
      scheduleHatCymbal(ctx, destination, when, safeVel * 0.72, 8200, 0.36)
      return
    case 14: // FX Hit
      scheduleSnareClap(ctx, destination, when, safeVel * 0.8, true, 2800, 0.32)
      return
    default: // Vox Chop (15)
      schedulePerc(ctx, destination, when, safeVel * 0.78, 520, 680, 0.14, 'triangle')
  }
}

export function scheduleDrumRow(
  ctx: BaseAudioContext,
  destination: AudioNode,
  when: number,
  rowId: string,
  rowLabel: string,
  velocity = 0.82,
): void {
  const key = `${rowId} ${rowLabel}`.toLowerCase()
  if (key.includes('kick')) {
    scheduleDrumPad(ctx, destination, when, 0, velocity)
  } else if (key.includes('snare')) {
    scheduleDrumPad(ctx, destination, when, 2, velocity)
  } else if (key.includes('hat') || key.includes('hh')) {
    scheduleDrumPad(ctx, destination, when, 5, velocity)
  } else if (key.includes('clap')) {
    scheduleDrumPad(ctx, destination, when, 4, velocity)
  } else {
    scheduleDrumPad(ctx, destination, when, 11, velocity)
  }
}

export function scheduleMetronomeClick(
  ctx: BaseAudioContext,
  destination: AudioNode,
  when: number,
  isAccent: boolean,
  volume = 0.7,
): void {
  const safeVol = Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0.7
  if (safeVol <= 0.001) {
    return
  }
  const peak = Math.max(0.0001, (isAccent ? 0.54 : 0.31) * safeVol)
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(isAccent ? 1520 : 1020, when)
  gain.gain.setValueAtTime(0.0001, when)
  gain.gain.linearRampToValueAtTime(peak, when + 0.002)
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.045)
  osc.connect(gain)
  gain.connect(destination)
  osc.start(when)
  osc.stop(when + 0.06)
}

export interface ClipFadeEnvelopeOptions {
  readonly fadeInSec?: number
  readonly fadeOutSec?: number
  readonly clipElapsedSec?: number
  readonly clipTotalDurationSec?: number
}

/**
 * Apply click-free linear fade-in/fade-out envelope (>= 4ms anti-click ramp at both ends)
 * identically across live playback and offline mixdown.
 */
export function applyClipFadeEnvelope(
  gainParam: AudioParam,
  startWhen: number,
  playDurSec: number,
  options?: ClipFadeEnvelopeOptions,
): void {
  if (!Number.isFinite(playDurSec) || playDurSec <= 0) {
    return
  }
  const clipElapsed = Math.max(0, options?.clipElapsedSec ?? 0)
  const clipTotal = Math.max(playDurSec + clipElapsed, options?.clipTotalDurationSec ?? playDurSec)
  const rawFadeIn = Math.min(MAX_CLIP_FADE_SEC, Math.max(0, options?.fadeInSec ?? 0))
  const rawFadeOut = Math.min(MAX_CLIP_FADE_SEC, Math.max(0, options?.fadeOutSec ?? 0))

  const segEndInClip = clipElapsed + playDurSec
  const remainingFadeIn = clipElapsed < rawFadeIn ? rawFadeIn - clipElapsed : 0
  const reachesClipEnd = segEndInClip >= clipTotal - 0.001
  const fadeOutStartInClip = Math.max(0, clipTotal - Math.max(MIN_ANTICLICK_FADE_SEC, rawFadeOut))
  const overlapFadeOut = reachesClipEnd
    ? Math.max(MIN_ANTICLICK_FADE_SEC, rawFadeOut)
    : segEndInClip > fadeOutStartInClip
      ? Math.max(MIN_ANTICLICK_FADE_SEC, segEndInClip - fadeOutStartInClip)
      : MIN_ANTICLICK_FADE_SEC

  let effIn = Math.max(MIN_ANTICLICK_FADE_SEC, remainingFadeIn)
  let effOut = Math.max(MIN_ANTICLICK_FADE_SEC, overlapFadeOut)

  if (effIn + effOut > playDurSec) {
    const scale = playDurSec / (effIn + effOut)
    effIn *= scale
    effOut *= scale
  }

  const endWhen = startWhen + playDurSec
  const fadeInEnd = startWhen + effIn
  const fadeOutStart = Math.max(fadeInEnd, endWhen - effOut)

  const targetLevelAtFadeInEnd =
    rawFadeIn > 0 && clipElapsed + effIn < rawFadeIn
      ? Math.min(1, Math.max(0, (clipElapsed + effIn) / rawFadeIn))
      : 1

  gainParam.setValueAtTime(0, startWhen)

  // Mid-fade-in seek: 4ms anti-click ramp to current curve level, then continue linear ramp to fadeInEnd
  if (clipElapsed > 0 && clipElapsed < rawFadeIn && effIn > MIN_ANTICLICK_FADE_SEC + 1e-6) {
    const midRampTime = startWhen + MIN_ANTICLICK_FADE_SEC
    const midLevel = Math.min(targetLevelAtFadeInEnd, Math.max(0, clipElapsed / rawFadeIn))
    gainParam.linearRampToValueAtTime(midLevel, midRampTime)
    gainParam.linearRampToValueAtTime(targetLevelAtFadeInEnd, fadeInEnd)
  } else {
    gainParam.linearRampToValueAtTime(targetLevelAtFadeInEnd, fadeInEnd)
  }

  if (fadeOutStart > fadeInEnd + 1e-6) {
    gainParam.setValueAtTime(targetLevelAtFadeInEnd, fadeOutStart)
  }
  gainParam.linearRampToValueAtTime(0, endWhen)
}

export interface VoiceHandle {
  stop(fadeSec?: number): void
}

export interface SynthNoteOptions {
  readonly voice?: SynthVoiceKind
  readonly filterHz?: number
  readonly attackSec?: number
  readonly releaseSec?: number
  readonly onEnded?: () => void
}

export function scheduleSynthNote(
  ctx: BaseAudioContext,
  destination: AudioNode,
  when: number,
  pitch: number,
  durationSec: number | null,
  velocity = 0.75,
  options?: SynthNoteOptions,
): VoiceHandle {
  const voiceType: SynthVoiceKind = options?.voice ?? (pitch < 48 ? 'sawtooth' : 'triangle')
  const filterHz = options?.filterHz ?? (pitch < 48 ? 640 : 1900)
  const attackSec = options?.attackSec ?? 0.008
  const releaseSec = options?.releaseSec ?? 0.12
  const peakGain = Math.min(0.45, Math.max(0.0001, velocity * (voiceType === 'sawtooth' ? 0.26 : 0.36)))

  const osc = ctx.createOscillator()
  osc.type = voiceType
  osc.frequency.setValueAtTime(midiPitchToHz(pitch), when)

  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(filterHz, when)
  filter.Q.setValueAtTime(1.0, when)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, when)
  gain.gain.linearRampToValueAtTime(peakGain, when + attackSec)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(destination)

  osc.start(when)

  let stopped = false
  osc.onended = () => {
    stopped = true
    options?.onEnded?.()
  }
  if (durationSec !== null) {
    const safeDur = Math.max(0.02, durationSec)
    const releaseStart = when + safeDur
    const stopAt = releaseStart + releaseSec + 0.02
    gain.gain.setValueAtTime(peakGain, releaseStart)
    gain.gain.exponentialRampToValueAtTime(0.0001, releaseStart + releaseSec)
    osc.stop(stopAt)
  }

  return {
    stop(fadeSec = 0.005) {
      if (stopped) {
        return
      }
      stopped = true
      const now = ctx.currentTime
      const safeFade = Math.max(0.003, fadeSec)
      try {
        gain.gain.cancelScheduledValues(now)
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + safeFade)
        osc.stop(now + safeFade + 0.015)
      } catch {
        // Oscillator may already be stopped
      }
    },
  }
}

interface ActiveVoiceEntry {
  readonly id: string | null
  readonly handle: VoiceHandle
}

export function createPolyVoicePool(maxVoices = 20) {
  const voices: ActiveVoiceEntry[] = []

  function evictOldestIfNeeded(): void {
    while (voices.length >= maxVoices) {
      const oldest = voices.shift()
      oldest?.handle.stop(0.005)
    }
  }

  return {
    addVoice(id: string | null, handle: VoiceHandle): void {
      if (id !== null) {
        this.releaseById(id, 0.005)
      }
      evictOldestIfNeeded()
      voices.push({ id, handle })
    },

    releaseById(id: string, fadeSec = 0.08): void {
      for (let i = voices.length - 1; i >= 0; i--) {
        if (voices[i].id === id) {
          const [entry] = voices.splice(i, 1)
          entry.handle.stop(fadeSec)
        }
      }
    },

    removeVoice(handle: VoiceHandle): void {
      for (let i = voices.length - 1; i >= 0; i--) {
        if (voices[i].handle === handle) {
          voices.splice(i, 1)
        }
      }
    },

    stopAll(fadeSec = 0.005): void {
      while (voices.length > 0) {
        const entry = voices.pop()
        entry?.handle.stop(fadeSec)
      }
    },

    get activeCount(): number {
      return voices.length
    },
  }
}
