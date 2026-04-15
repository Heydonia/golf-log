import { getDatabase } from '@/src/db/client';
import type { Course } from '@/src/domain/models';
import { newId } from '@/src/domain/ids';
import { MAX_COURSE_NAME_LENGTH } from '@/src/constants/limits';
import { getOrCreateDeviceId } from '@/src/sync/deviceRepo';
import { enqueueSyncMutation } from '@/src/sync/queueRepo';

type CourseRow = {
  id: string;
  name: string;
  notes: string | null;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
  origin_device_id: string | null;
  sync_revision: number;
};

function mapCourse(row: CourseRow): Course {
  return {
    id: row.id,
    name: row.name,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listCourses(search?: string): Promise<Course[]> {
  const db = await getDatabase();
  const q = search?.trim();
  if (q) {
    const like = `%${q}%`;
    const rows = await db.getAllAsync<CourseRow>(
      `SELECT * FROM courses
       WHERE deleted_at IS NULL AND name LIKE ? COLLATE NOCASE
       ORDER BY name COLLATE NOCASE`,
      like,
    );
    return rows.map(mapCourse);
  }
  const rows = await db.getAllAsync<CourseRow>(
    `SELECT * FROM courses WHERE deleted_at IS NULL ORDER BY name COLLATE NOCASE`,
  );
  return rows.map(mapCourse);
}

export async function getCourse(id: string): Promise<Course | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<CourseRow>(
    `SELECT * FROM courses WHERE id = ? AND deleted_at IS NULL`,
    id,
  );
  return row ? mapCourse(row) : null;
}

export async function createCourse(input: { name: string; notes: string | null }): Promise<Course> {
  const name = input.name.trim();
  if (!name) {
    throw new Error('Course name is required');
  }
  if (name.length > MAX_COURSE_NAME_LENGTH) {
    throw new Error(`Course name must be ${MAX_COURSE_NAME_LENGTH} characters or fewer`);
  }
  const db = await getDatabase();
  const now = Date.now();
  const id = newId();
  await db.withTransactionAsync(async () => {
    const deviceId = await getOrCreateDeviceId(db);
    const syncRevision = 1;
    await db.runAsync(
      `INSERT INTO courses (id, name, notes, created_at, updated_at, deleted_at, origin_device_id, sync_revision)
       VALUES (?, ?, ?, ?, ?, NULL, ?, ?)`,
      id,
      name,
      input.notes,
      now,
      now,
      deviceId,
      syncRevision,
    );
    await enqueueSyncMutation(db, {
      entityType: 'course',
      entityId: id,
      operation: 'upsert',
      syncRevision,
      enqueuedAt: now,
    });
  });
  const created = await getCourse(id);
  if (!created) throw new Error('Failed to create course');
  return created;
}

export async function updateCourse(
  id: string,
  input: { name: string; notes: string | null },
): Promise<void> {
  const name = input.name.trim();
  if (!name) {
    throw new Error('Course name is required');
  }
  if (name.length > MAX_COURSE_NAME_LENGTH) {
    throw new Error(`Course name must be ${MAX_COURSE_NAME_LENGTH} characters or fewer`);
  }
  const db = await getDatabase();
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{ sync_revision: number }>(
      `SELECT sync_revision FROM courses WHERE id = ? AND deleted_at IS NULL`,
      id,
    );
    if (!row) {
      throw new Error('Course was not found');
    }
    const deviceId = await getOrCreateDeviceId(db);
    const syncRevision = row.sync_revision + 1;
    await db.runAsync(
      `UPDATE courses
       SET name = ?, notes = ?, updated_at = ?, origin_device_id = ?, sync_revision = ?
       WHERE id = ? AND deleted_at IS NULL`,
      name,
      input.notes,
      now,
      deviceId,
      syncRevision,
      id,
    );
    await enqueueSyncMutation(db, {
      entityType: 'course',
      entityId: id,
      operation: 'upsert',
      syncRevision,
      enqueuedAt: now,
    });
  });
}

export async function countRoundsForCourse(courseId: string): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) as c FROM rounds WHERE course_id = ? AND deleted_at IS NULL`,
    courseId,
  );
  return row?.c ?? 0;
}

export async function deleteCourse(id: string): Promise<void> {
  const n = await countRoundsForCourse(id);
  if (n > 0) {
    throw new Error('Cannot delete course while rounds exist. Delete rounds first.');
  }
  const db = await getDatabase();
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{ sync_revision: number }>(
      `SELECT sync_revision FROM courses WHERE id = ? AND deleted_at IS NULL`,
      id,
    );
    if (!row) {
      throw new Error('Course was not found');
    }
    const deviceId = await getOrCreateDeviceId(db);
    const syncRevision = row.sync_revision + 1;
    await db.runAsync(
      `UPDATE courses
       SET deleted_at = ?, updated_at = ?, origin_device_id = ?, sync_revision = ?
       WHERE id = ? AND deleted_at IS NULL`,
      now,
      now,
      deviceId,
      syncRevision,
      id,
    );
    await enqueueSyncMutation(db, {
      entityType: 'course',
      entityId: id,
      operation: 'delete',
      syncRevision,
      enqueuedAt: now,
    });
  });
}
