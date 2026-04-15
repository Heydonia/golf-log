import { getDatabase } from '@/src/db/client';
import type { Course } from '@/src/domain/models';
import { newId } from '@/src/domain/ids';

type CourseRow = {
  id: string;
  name: string;
  notes: string | null;
  created_at: number;
  updated_at: number;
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
      `SELECT * FROM courses WHERE name LIKE ? COLLATE NOCASE ORDER BY name COLLATE NOCASE`,
      like,
    );
    return rows.map(mapCourse);
  }
  const rows = await db.getAllAsync<CourseRow>(
    `SELECT * FROM courses ORDER BY name COLLATE NOCASE`,
  );
  return rows.map(mapCourse);
}

export async function getCourse(id: string): Promise<Course | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<CourseRow>(`SELECT * FROM courses WHERE id = ?`, id);
  return row ? mapCourse(row) : null;
}

export async function createCourse(input: { name: string; notes: string | null }): Promise<Course> {
  const name = input.name.trim();
  if (!name) {
    throw new Error('Course name is required');
  }
  const db = await getDatabase();
  const now = Date.now();
  const id = newId();
  await db.runAsync(
    `INSERT INTO courses (id, name, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`,
    id,
    name,
    input.notes,
    now,
    now,
  );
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
  const db = await getDatabase();
  const now = Date.now();
  const result = await db.runAsync(
    `UPDATE courses SET name = ?, notes = ?, updated_at = ? WHERE id = ?`,
    name,
    input.notes,
    now,
    id,
  );
  if (result.changes === 0) {
    throw new Error('Course was not found');
  }
}

export async function countRoundsForCourse(courseId: string): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) as c FROM rounds WHERE course_id = ?`,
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
  const result = await db.runAsync(`DELETE FROM courses WHERE id = ?`, id);
  if (result.changes === 0) {
    throw new Error('Course was not found');
  }
}
