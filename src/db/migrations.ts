import type { SQLiteDatabase } from 'expo-sqlite';
import { MIGRATION_0001_INIT } from '@/src/db/migrations/0001_init';
import { MIGRATION_0002_INTEGRITY_GUARDS } from '@/src/db/migrations/0002_integrity_guards';

const MIGRATIONS: { version: number; sql: string }[] = [
  { version: 1, sql: MIGRATION_0001_INIT },
  { version: 2, sql: MIGRATION_0002_INTEGRITY_GUARDS },
];

export async function applyMigrations(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  let current = row?.user_version ?? 0;

  for (const m of MIGRATIONS) {
    if (m.version > current) {
      await db.execAsync(m.sql);
      await db.execAsync(`PRAGMA user_version = ${m.version};`);
      current = m.version;
    }
  }
}
