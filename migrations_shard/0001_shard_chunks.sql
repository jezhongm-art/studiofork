-- StudioFork Phase 8A: Audio chunk shard database schema (DB_AUDIO_1 .. DB_AUDIO_9)

CREATE TABLE IF NOT EXISTS audio_asset_chunks (
  asset_id TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  data BLOB NOT NULL,
  PRIMARY KEY (asset_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS idx_shard_chunks_asset ON audio_asset_chunks(asset_id);
