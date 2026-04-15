export const MIGRATION_0001_INIT = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  notes TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tee_sets (
  id TEXT PRIMARY KEY NOT NULL,
  course_id TEXT NOT NULL,
  name TEXT NOT NULL,
  hole_count INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(course_id, name),
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tee_holes (
  id TEXT PRIMARY KEY NOT NULL,
  tee_set_id TEXT NOT NULL,
  hole_number INTEGER NOT NULL,
  par INTEGER NOT NULL,
  yards INTEGER,
  UNIQUE(tee_set_id, hole_number),
  FOREIGN KEY (tee_set_id) REFERENCES tee_sets(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS rounds (
  id TEXT PRIMARY KEY NOT NULL,
  course_id TEXT NOT NULL,
  tee_set_id TEXT NOT NULL,
  played_at INTEGER NOT NULL,
  notes TEXT,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE RESTRICT,
  FOREIGN KEY (tee_set_id) REFERENCES tee_sets(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS round_holes (
  id TEXT PRIMARY KEY NOT NULL,
  round_id TEXT NOT NULL,
  hole_number INTEGER NOT NULL,
  strokes INTEGER NOT NULL,
  par_at_play INTEGER NOT NULL,
  yards_at_play INTEGER,
  UNIQUE(round_id, hole_number),
  FOREIGN KEY (round_id) REFERENCES rounds(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_rounds_course ON rounds(course_id);
CREATE INDEX IF NOT EXISTS idx_rounds_played_at ON rounds(played_at DESC);
CREATE INDEX IF NOT EXISTS idx_round_holes_round ON round_holes(round_id);
CREATE INDEX IF NOT EXISTS idx_tee_holes_tee ON tee_holes(tee_set_id, hole_number);
`;
