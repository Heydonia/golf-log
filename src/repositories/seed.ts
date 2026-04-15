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

/** Dev-only seed using the same repos as production UI. */
export async function seedDemoData(): Promise<{ skipped: boolean }> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM courses WHERE name = ? LIMIT 1`,
    'Pitch & Putt — Demo',
  );
  if (existing) {
    return { skipped: true };
  }

  const course = await createCourse({
    name: 'Pitch & Putt — Demo',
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

  return { skipped: false };
}
