export interface Env {
  readonly DB: D1Database
  readonly AI?: Ai
  readonly AUDIO_BUCKET?: R2Bucket
  readonly ASSETS?: Fetcher
  readonly EXTERNAL_SPLITTER_URL?: string
  readonly EXTERNAL_SPLITTER_KEY?: string
}
