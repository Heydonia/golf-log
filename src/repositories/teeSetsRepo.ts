import { getDatabase } from '@/src/db/client';
import type { TeeSet } from '@/src/domain/models';
import { newId } from '@/src/domain/ids';
import { assertValidHoleCount } from '@/src/domain/validation';
import { MAX_TEE_SET_NAME_LENGTH } from '@/src/constants/limits';
import { getOrCreateDeviceId } from '@/src/sync/deviceRepo';
import { enqueueSyncMutation } from '@/src/sync/queueRepo';

type TeeSetRow = {
  id: string;
  course_id: string;
  name: string;
  hole_count: number;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
  origin_device_id: string | null;
  sync_revision: number;
};

function mapTeeSet(row: TeeSetRow): TeeSet {
  if (row.hole_count !== 9 && row.hole_count !== 18) {
    throw new Error(`Invalid persisted tee set hole count for ${row.id}`);
  }
  return {
    id: row.id,
    courseId: row.course_id,
    name: row.name,
    holeCount: row.hole_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listTeeSetsForCourse(courseId: string): Promise<TeeSet[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TeeSetRow>(
    `SELECT * FROM tee_sets
     WHERE course_id = ? AND deleted_at IS NULL
     ORDER BY name COLLATE NOCASE`,
    courseId,
  );
  return rows.map(mapTeeSet);
}

export async function getTeeSet(id: string): Promise<TeeSet | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<TeeSetRow>(
    `SELECT * FROM tee_sets WHERE id = ? AND deleted_at IS NULL`,
    id,
  );
  return row ? mapTeeSet(row) : null;
}

export async function createTeeSetWithDefaultHoles(input: {
  courseId: string;
  name: string;
  holeCount: 9 | 18;
}): Promise<TeeSet> {
  const name = input.name.trim();
  if (!name) {
    throw new Error('Tee set name is required');
  }
  if (name.length > MAX_TEE_SET_NAME_LENGTH) {
    throw new Error(`Tee set name must be ${MAX_TEE_SET_NAME_LENGTH} characters or fewer`);
  }
  assertValidHoleCount(input.holeCount);
  const db = await getDatabase();
  const now = Date.now();
  const teeSetId = newId();

  await db.withTransactionAsync(async () => {
    const deviceId = await getOrCreateDeviceId(db);
    const syncRevision = 1;
    await db.runAsync(
      `INSERT INTO tee_sets
       (id, course_id, name, hole_count, created_at, updated_at, deleted_at, origin_device_id, sync_revision)
       VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
      teeSetId,
      input.courseId,
      name,
      input.holeCount,
      now,
      now,
      deviceId,
      syncRevision,
    );
    for (let n = 1; n <= input.holeCount; n++) {
      const holeId = newId();
      await db.runAsync(
        `INSERT INTO tee_holes
         (id, tee_set_id, hole_number, par, yards, updated_at, deleted_at, origin_device_id, sync_revision)
         VALUES (?, ?, ?, ?, NULL, ?, NULL, ?, ?)`,
        holeId,
        teeSetId,
        n,
        4,
        now,
        deviceId,
        1,
      );
    }
    await enqueueSyncMutation(db, {
      entityType: 'tee_set',
      entityId: teeSetId,
      operation: 'upsert',
      syncRevision,
      enqueuedAt: now,
    });
  });

  const created = await getTeeSet(teeSetId);
  if (!created) throw new Error('Failed to create tee set');
  return created;
}

export async function deleteTeeSet(id: string): Promise<void> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) as c FROM rounds WHERE tee_set_id = ? AND deleted_at IS NULL`,
    id,
  );
  if ((row?.c ?? 0) > 0) {
    throw new Error('Cannot delete tee set that has logged rounds.');
  }
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    const teeSet = await db.getFirstAsync<{ sync_revision: number }>(
      `SELECT sync_revision FROM tee_sets WHERE id = ? AND deleted_at IS NULL`,
      id,
    );
    if (!teeSet) {
      throw new Error('Tee set was not found');
    }
    const deviceId = await getOrCreateDeviceId(db);
    const syncRevision = teeSet.sync_revision + 1;
    await db.runAsync(
      `UPDATE tee_sets
       SET deleted_at = ?, updated_at = ?, origin_device_id = ?, sync_revision = ?
       WHERE id = ? AND deleted_at IS NULL`,
      now,
      now,
      deviceId,
      syncRevision,
      id,
    );
    await db.runAsync(
      `UPDATE tee_holes
       SET deleted_at = ?, updated_at = ?, origin_device_id = ?, sync_revision = sync_revision + 1
       WHERE tee_set_id = ? AND deleted_at IS NULL`,
      now,
      now,
      deviceId,
      id,
    );
    await enqueueSyncMutation(db, {
      entityType: 'tee_set',
      entityId: id,
      operation: 'delete',
      syncRevision,
      enqueuedAt: now,
    });
  });
}
