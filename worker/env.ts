export interface Env {
  readonly DB: D1Database
  readonly DB_AUDIO_1?: D1Database
  readonly DB_AUDIO_2?: D1Database
  readonly DB_AUDIO_3?: D1Database
  readonly DB_AUDIO_4?: D1Database
  readonly DB_AUDIO_5?: D1Database
  readonly DB_AUDIO_6?: D1Database
  readonly DB_AUDIO_7?: D1Database
  readonly DB_AUDIO_8?: D1Database
  readonly DB_AUDIO_9?: D1Database
  readonly AI?: Ai
  readonly AUDIO_BUCKET?: R2Bucket
  readonly ASSETS?: Fetcher
  readonly EXTERNAL_SPLITTER_URL?: string
  readonly EXTERNAL_SPLITTER_KEY?: string
}
