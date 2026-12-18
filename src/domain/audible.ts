import type { Track } from '../types/studio.ts'

/**
 * Additive solo-priority audibility check shared by Track Header, Timeline, and Mixer.
 */
export function isTrackAudible(track: Track, tracks: readonly Track[]): boolean {
  if (tracks.some((item) => item.solo)) {
    return track.solo
  }
  return !track.muted
}
