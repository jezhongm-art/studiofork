-- StudioFork M8: D1 band management & member invites

CREATE TABLE IF NOT EXISTS bands (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS band_members (
  band_id TEXT NOT NULL REFERENCES bands(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member',
  invited_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (band_id, user_id)
);

CREATE TABLE IF NOT EXISTS band_invites (
  token TEXT PRIMARY KEY,
  band_id TEXT NOT NULL REFERENCES bands(id) ON DELETE CASCADE,
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member',
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

ALTER TABLE projects ADD COLUMN band_id TEXT;

CREATE INDEX IF NOT EXISTS idx_band_members_user ON band_members(user_id);
CREATE INDEX IF NOT EXISTS idx_band_invites_band ON band_invites(band_id);
CREATE INDEX IF NOT EXISTS idx_projects_band ON projects(band_id);
