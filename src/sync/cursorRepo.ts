import type { SQLiteDatabase } from 'expo-sqlite';

export async function getSyncCursor(
  db: SQLiteDatabase,
  scope: string,
): Promise<string | null> {
  const row = await db.getFirstAsync<{ token: string | null }>(
    `SELECT token FROM sync_cursor WHERE scope = ?`,
    scope,
  );
  return row?.token ?? null;
}

export async function setSyncCursor(
  db: SQLiteDatabase,
  scope: string,
  token: string | null,
): Promise<void> {
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO sync_cursor (scope, token, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(scope) DO UPDATE SET
       token = excluded.token,
       updated_at = excluded.updated_at`,
    scope,
    token,
    now,
  );
}
