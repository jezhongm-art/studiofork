-- StudioFork Step 2A: Band Git-style song workflow (additive, zero-downtime)

CREATE TABLE IF NOT EXISTS song_branches (
  id TEXT PRIMARY KEY,
  repo_project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  head_commit_id TEXT,
  working_project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_default INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (repo_project_id, name)
);

CREATE TABLE IF NOT EXISTS song_commits (
  id TEXT PRIMARY KEY,
  repo_project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  branch_name TEXT NOT NULL,
  parent_commit_id TEXT,
  message TEXT NOT NULL,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  payload_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS song_pull_requests (
  id TEXT PRIMARY KEY,
  pr_number INTEGER NOT NULL,
  repo_project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  source_branch TEXT NOT NULL,
  target_branch TEXT NOT NULL DEFAULT 'main',
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  merged_by TEXT,
  merge_commit_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  merged_at INTEGER,
  UNIQUE (repo_project_id, pr_number)
);

CREATE TABLE IF NOT EXISTS song_pr_reviews (
  id TEXT PRIMARY KEY,
  pr_id TEXT NOT NULL REFERENCES song_pull_requests(id) ON DELETE CASCADE,
  reviewer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  verdict TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS commit_audio_assets (
  commit_id TEXT NOT NULL REFERENCES song_commits(id) ON DELETE CASCADE,
  asset_id TEXT NOT NULL,
  PRIMARY KEY (commit_id, asset_id)
);

ALTER TABLE projects ADD COLUMN git_repo_id TEXT;
ALTER TABLE projects ADD COLUMN git_branch_name TEXT;

CREATE INDEX IF NOT EXISTS idx_song_branches_repo ON song_branches(repo_project_id);
CREATE INDEX IF NOT EXISTS idx_song_branches_working ON song_branches(working_project_id);
CREATE INDEX IF NOT EXISTS idx_song_commits_repo_branch ON song_commits(repo_project_id, branch_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_song_prs_repo_status ON song_pull_requests(repo_project_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_song_pr_reviews_pr ON song_pr_reviews(pr_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_commit_audio_assets_asset ON commit_audio_assets(asset_id);
CREATE INDEX IF NOT EXISTS idx_projects_git_repo ON projects(git_repo_id);
