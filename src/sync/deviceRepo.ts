import type { SQLiteDatabase } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';

const DEVICE_ID_KEY = 'device_id';

export async function getOrCreateDeviceId(db: SQLiteDatabase): Promise<string> {
  const existing = await db.getFirstAsync<{ value: string }>(
    `SELECT value FROM sync_state WHERE key = ?`,
    DEVICE_ID_KEY,
  );
  if (existing?.value) {
    return existing.value;
  }

  const deviceId = randomUUID();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO sync_state (key, value, updated_at) VALUES (?, ?, ?)`,
    DEVICE_ID_KEY,
    deviceId,
    now,
  );
  return deviceId;
}
