import { getDatabase } from '@/src/db/client';
import { createCourse } from '@/src/repositories/coursesRepo';
import { createTeeSetWithDefaultHoles } from '@/src/repositories/teeSetsRepo';
import { updateTeeHoles } from '@/src/repositories/teeHolesRepo';
import type { RoundHoleShotInput } from '@/src/domain/models';
import { createRoundWithHoles } from '@/src/repositories/roundsRepo';

const DEMO_HOLES: { holeNumber: number; par: number; yards: number | null }[] = [
  { holeNumber: 1, par: 3, yards: 120 },
  { holeNumber: 2, par: 3, yards: 105 },
  { holeNumber: 3, par: 4, yards: 280 },
  { holeNumber: 4, par: 4, yards: 295 },
  { holeNumber: 5, par: 3, yards: 132 },
  { holeNumber: 6, par: 4, yards: 310 },
  { holeNumber: 7, par: 5, yards: 480 },
  { holeNumber: 8, par: 4, yards: 350 },
  { holeNumber: 9, par: 3, yards: 140 },
];
const DEMO_COURSE_NAME = 'Pitch & Putt — Demo';

/** Dev-only seed using the same repos as production UI. */
export async function seedDemoData(): Promise<{ skipped: boolean }> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM courses WHERE name = ? AND deleted_at IS NULL LIMIT 1`,
    DEMO_COURSE_NAME,
  );
  if (existing) {
    return { skipped: true };
  }

  const course = await createCourse({
    name: DEMO_COURSE_NAME,
    notes: 'Seeded for UI testing',
  });
  const tee = await createTeeSetWithDefaultHoles({
    courseId: course.id,
    name: 'Yellow',
    holeCount: 9,
  });
  await updateTeeHoles(
    tee.id,
    DEMO_HOLES.map((h) => ({ holeNumber: h.holeNumber, par: h.par, yards: h.yards })),
  );

  const day = 24 * 60 * 60 * 1000;
  const base = Date.now() - 5 * day;

  const round1Strokes = [3, 3, 5, 4, 3, 5, 6, 4, 3];
  const round1Shots: RoundHoleShotInput[] = round1Strokes.map((strokes, i) => ({
    strokes,
    gir: [1, 1, 0, 1, 1, 0, 0, 1, 1][i]! as 0 | 1,
    fir: [null, null, 1, 0, null, 1, 0, 1, null][i] as 0 | 1 | null,
    putts: [2, 2, 2, 2, 2, 3, 3, 2, 2][i]!,
  }));
  await createRoundWithHoles({
    courseId: course.id,
    teeSetId: tee.id,
    playedAt: base,
    notes: null,
    holes: round1Shots,
  });

  const round2Strokes = [4, 4, 5, 5, 3, 5, 7, 5, 3];
  const round2Shots: RoundHoleShotInput[] = round2Strokes.map((strokes, i) => ({
    strokes,
    gir: [0, 0, 0, 0, 1, 1, 0, 0, 1][i]! as 0 | 1,
    fir: [null, null, 0, 1, null, 1, 0, 0, null][i] as 0 | 1 | null,
    putts: [3, 2, 2, 3, 2, 2, 4, 3, 2][i]!,
  }));
  await createRoundWithHoles({
    courseId: course.id,
    teeSetId: tee.id,
    playedAt: base + 2 * day,
    notes: 'Windy',
    holes: round2Shots,
  });

  const round3Strokes = [3, 3, 4, 4, 3, 4, 6, 4, 3];
  const round3Shots: RoundHoleShotInput[] = round3Strokes.map((strokes, i) => ({
    strokes,
    gir: [1, 1, 1, 1, 1, 1, 0, 1, 1][i]! as 0 | 1,
    fir: [null, null, 1, 1, null, 1, 0, 0, null][i] as 0 | 1 | null,
    putts: [2, 2, 2, 2, 2, 2, 3, 2, 2][i]!,
  }));
  await createRoundWithHoles({
    courseId: course.id,
    teeSetId: tee.id,
    playedAt: base + 4 * day,
    notes: null,
    holes: round3Shots,
  });

  const round4Strokes = [3, 2, 4, 5, 3, 4, 5, 4, 3];
  const round4Shots: RoundHoleShotInput[] = round4Strokes.map((strokes, i) => ({
    strokes,
    gir: [1, 1, 1, 0, 1, 1, 1, 1, 1][i]! as 0 | 1,
    fir: [null, null, 1, 0, null, 1, 1, 1, null][i] as 0 | 1 | null,
    putts: [2, 1, 2, 2, 2, 2, 2, 2, 2][i]!,
  }));
  await createRoundWithHoles({
    courseId: course.id,
    teeSetId: tee.id,
    playedAt: base + 5 * day,
    notes: 'Solid GIR/FIR day',
    holes: round4Shots,
  });

  return { skipped: false };
}

export async function deleteDemoData(): Promise<{ deleted: boolean; roundsDeleted: number }> {
  const db = await getDatabase();
  const course = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM courses WHERE name = ? AND deleted_at IS NULL LIMIT 1`,
    DEMO_COURSE_NAME,
  );
  if (!course) {
    return { deleted: false, roundsDeleted: 0 };
  }

  const now = Date.now();
  const roundIds = await db.getAllAsync<{ id: string }>(
    `SELECT id FROM rounds WHERE course_id = ? AND deleted_at IS NULL`,
    course.id,
  );
  const teeSetIds = await db.getAllAsync<{ id: string }>(
    `SELECT id FROM tee_sets WHERE course_id = ? AND deleted_at IS NULL`,
    course.id,
  );

  await db.withTransactionAsync(async () => {
    for (const r of roundIds) {
      await db.runAsync(
        `UPDATE round_holes
         SET deleted_at = ?, updated_at = ?
         WHERE round_id = ? AND deleted_at IS NULL`,
        now,
        now,
        r.id,
      );
    }
    await db.runAsync(
      `UPDATE rounds
       SET deleted_at = ?, updated_at = ?
       WHERE course_id = ? AND deleted_at IS NULL`,
      now,
      now,
      course.id,
    );

    for (const ts of teeSetIds) {
      await db.runAsync(
        `UPDATE tee_holes
         SET deleted_at = ?, updated_at = ?
         WHERE tee_set_id = ? AND deleted_at IS NULL`,
        now,
        now,
        ts.id,
      );
    }
    await db.runAsync(
      `UPDATE tee_sets
       SET deleted_at = ?, updated_at = ?
       WHERE course_id = ? AND deleted_at IS NULL`,
      now,
      now,
      course.id,
    );
    await db.runAsync(
      `UPDATE courses
       SET deleted_at = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      now,
      now,
      course.id,
    );
  });

  return { deleted: true, roundsDeleted: roundIds.length };
}
