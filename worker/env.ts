export interface Env {
  readonly DB: D1Database
  readonly AUDIO_BUCKET?: R2Bucket
  readonly ASSETS?: Fetcher
}
