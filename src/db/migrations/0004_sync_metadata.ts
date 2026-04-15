export const MIGRATION_0004_SYNC_METADATA = `
ALTER TABLE courses ADD COLUMN deleted_at INTEGER;
ALTER TABLE courses ADD COLUMN origin_device_id TEXT;
ALTER TABLE courses ADD COLUMN sync_revision INTEGER NOT NULL DEFAULT 0;

ALTER TABLE tee_sets ADD COLUMN deleted_at INTEGER;
ALTER TABLE tee_sets ADD COLUMN origin_device_id TEXT;
ALTER TABLE tee_sets ADD COLUMN sync_revision INTEGER NOT NULL DEFAULT 0;

ALTER TABLE tee_holes ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE tee_holes ADD COLUMN deleted_at INTEGER;
ALTER TABLE tee_holes ADD COLUMN origin_device_id TEXT;
ALTER TABLE tee_holes ADD COLUMN sync_revision INTEGER NOT NULL DEFAULT 0;

ALTER TABLE rounds ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE rounds ADD COLUMN deleted_at INTEGER;
ALTER TABLE rounds ADD COLUMN origin_device_id TEXT;
ALTER TABLE rounds ADD COLUMN sync_revision INTEGER NOT NULL DEFAULT 0;

ALTER TABLE round_holes ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE round_holes ADD COLUMN deleted_at INTEGER;
ALTER TABLE round_holes ADD COLUMN origin_device_id TEXT;
ALTER TABLE round_holes ADD COLUMN sync_revision INTEGER NOT NULL DEFAULT 0;

UPDATE courses SET sync_revision = 1 WHERE sync_revision = 0;
UPDATE tee_sets SET sync_revision = 1 WHERE sync_revision = 0;
UPDATE tee_holes SET sync_revision = 1 WHERE sync_revision = 0;
UPDATE rounds SET sync_revision = 1 WHERE sync_revision = 0;
UPDATE round_holes SET sync_revision = 1 WHERE sync_revision = 0;

UPDATE tee_holes
SET updated_at = CAST(strftime('%s', 'now') AS INTEGER) * 1000
WHERE updated_at = 0;

UPDATE rounds
SET updated_at = created_at
WHERE updated_at = 0;

UPDATE round_holes
SET updated_at = (
  SELECT r.created_at
  FROM rounds r
  WHERE r.id = round_holes.round_id
)
WHERE updated_at = 0;

CREATE TABLE IF NOT EXISTS sync_queue (
  id TEXT PRIMARY KEY NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  sync_revision INTEGER NOT NULL,
  enqueued_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  last_error TEXT
);

CREATE INDEX IF NOT EXISTS idx_sync_queue_status_enqueued
  ON sync_queue(status, enqueued_at);

CREATE TABLE IF NOT EXISTS sync_cursor (
  scope TEXT PRIMARY KEY NOT NULL,
  token TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_state (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_courses_deleted_at ON courses(deleted_at);
CREATE INDEX IF NOT EXISTS idx_tee_sets_deleted_at ON tee_sets(deleted_at);
CREATE INDEX IF NOT EXISTS idx_tee_holes_deleted_at ON tee_holes(deleted_at);
CREATE INDEX IF NOT EXISTS idx_rounds_deleted_at ON rounds(deleted_at);
CREATE INDEX IF NOT EXISTS idx_round_holes_deleted_at ON round_holes(deleted_at);

CREATE INDEX IF NOT EXISTS idx_courses_updated_at ON courses(updated_at);
CREATE INDEX IF NOT EXISTS idx_tee_sets_updated_at ON tee_sets(updated_at);
CREATE INDEX IF NOT EXISTS idx_tee_holes_updated_at ON tee_holes(updated_at);
CREATE INDEX IF NOT EXISTS idx_rounds_updated_at ON rounds(updated_at);
CREATE INDEX IF NOT EXISTS idx_round_holes_updated_at ON round_holes(updated_at);
`;
