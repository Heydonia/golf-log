import { deleteDatabaseAsync, openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { applyMigrations } from '@/src/db/migrations';

let dbPromise: Promise<SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await openDatabaseAsync('golf-log.db');
      await applyMigrations(db);
      return db;
    })();
  }
  return dbPromise;
}

export async function resetDatabaseForDev(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    await db.closeAsync();
    dbPromise = null;
  }
  await deleteDatabaseAsync('golf-log.db');
}
