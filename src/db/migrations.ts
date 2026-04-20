import type { SQLiteDatabase } from 'expo-sqlite';
import { MIGRATION_0001_INIT } from '@/src/db/migrations/0001_init';
import { MIGRATION_0002_INTEGRITY_GUARDS } from '@/src/db/migrations/0002_integrity_guards';
import { MIGRATION_0003_HOLE_SHAPE_GUARDS } from '@/src/db/migrations/0003_hole_shape_guards';
import { MIGRATION_0004_SYNC_METADATA } from '@/src/db/migrations/0004_sync_metadata';
import { MIGRATION_0005_ROUND_HOLE_SHOT_STATS } from '@/src/db/migrations/0005_round_hole_shot_stats';
import { MIGRATION_0006_BAG_CLUBS } from '@/src/db/migrations/0006_bag_clubs';

const MIGRATIONS: { version: number; sql: string }[] = [
  { version: 1, sql: MIGRATION_0001_INIT },
  { version: 2, sql: MIGRATION_0002_INTEGRITY_GUARDS },
  { version: 3, sql: MIGRATION_0003_HOLE_SHAPE_GUARDS },
  { version: 4, sql: MIGRATION_0004_SYNC_METADATA },
  { version: 5, sql: MIGRATION_0005_ROUND_HOLE_SHOT_STATS },
  { version: 6, sql: MIGRATION_0006_BAG_CLUBS },
];

export async function applyMigrations(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  let current = row?.user_version ?? 0;

  for (const m of MIGRATIONS) {
    if (m.version > current) {
      await db.withTransactionAsync(async () => {
        await db.execAsync(m.sql);
        await db.execAsync(`PRAGMA user_version = ${m.version};`);
      });
      current = m.version;
    }
  }
}
