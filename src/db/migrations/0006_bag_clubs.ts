export const MIGRATION_0006_BAG_CLUBS = `
CREATE TABLE IF NOT EXISTS bag_clubs (
  id TEXT PRIMARY KEY NOT NULL,
  label TEXT NOT NULL,
  carry_yards INTEGER NOT NULL,
  sort_order INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_bag_clubs_list
  ON bag_clubs (deleted_at, sort_order, created_at);
`;
