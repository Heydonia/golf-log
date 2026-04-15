import { getDatabase } from '@/src/db/client';
import type { TeeSet } from '@/src/domain/models';
import { newId } from '@/src/domain/ids';
import { assertValidHoleCount } from '@/src/domain/validation';

type TeeSetRow = {
  id: string;
  course_id: string;
  name: string;
  hole_count: number;
  created_at: number;
  updated_at: number;
};

function mapTeeSet(row: TeeSetRow): TeeSet {
  const hc = row.hole_count === 9 || row.hole_count === 18 ? row.hole_count : 18;
  return {
    id: row.id,
    courseId: row.course_id,
    name: row.name,
    holeCount: hc as 9 | 18,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listTeeSetsForCourse(courseId: string): Promise<TeeSet[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TeeSetRow>(
    `SELECT * FROM tee_sets WHERE course_id = ? ORDER BY name COLLATE NOCASE`,
    courseId,
  );
  return rows.map(mapTeeSet);
}

export async function getTeeSet(id: string): Promise<TeeSet | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<TeeSetRow>(`SELECT * FROM tee_sets WHERE id = ?`, id);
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
  assertValidHoleCount(input.holeCount);
  const db = await getDatabase();
  const now = Date.now();
  const teeSetId = newId();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO tee_sets (id, course_id, name, hole_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
      teeSetId,
      input.courseId,
      name,
      input.holeCount,
      now,
      now,
    );
    for (let n = 1; n <= input.holeCount; n++) {
      const holeId = newId();
      await db.runAsync(
        `INSERT INTO tee_holes (id, tee_set_id, hole_number, par, yards) VALUES (?, ?, ?, ?, NULL)`,
        holeId,
        teeSetId,
        n,
        4,
      );
    }
  });

  const created = await getTeeSet(teeSetId);
  if (!created) throw new Error('Failed to create tee set');
  return created;
}

export async function deleteTeeSet(id: string): Promise<void> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) as c FROM rounds WHERE tee_set_id = ?`,
    id,
  );
  if ((row?.c ?? 0) > 0) {
    throw new Error('Cannot delete tee set that has logged rounds.');
  }
  const result = await db.runAsync(`DELETE FROM tee_sets WHERE id = ?`, id);
  if (result.changes === 0) {
    throw new Error('Tee set was not found');
  }
}
