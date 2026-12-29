import type { Track } from '../types/studio.ts'

export type TrackInaudibleReason = 'muted' | 'other-solo'

/**
 * Determine why a track is silenced under additive solo-priority rules.
 */
export function getTrackInaudibleReason(
  track: Track,
  tracks: readonly Track[],
): TrackInaudibleReason | null {
  if (tracks.some((item) => item.solo)) {
    return track.solo ? null : 'other-solo'
  }
  return track.muted ? 'muted' : null
}

/**
 * Additive solo-priority audibility check shared by Track Header, Timeline, and Mixer.
 */
export function isTrackAudible(track: Track, tracks: readonly Track[]): boolean {
  return getTrackInaudibleReason(track, tracks) === null
}
