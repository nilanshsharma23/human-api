CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  answer TEXT,
  answered_by TEXT,
  api_key TEXT,
  channel TEXT,
  ts TEXT,
  created_at INTEGER,
  answered_at INTEGER
);