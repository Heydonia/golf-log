import { getDatabase } from '@/src/db/client';
import { createBagClub } from '@/src/repositories/bagRepo';
import { createCourse } from '@/src/repositories/coursesRepo';
import { createTeeSetWithDefaultHoles } from '@/src/repositories/teeSetsRepo';
import { updateTeeHoles } from '@/src/repositories/teeHolesRepo';
import type { RoundHoleShotInput } from '@/src/domain/models';
import { createRoundWithHoles } from '@/src/repositories/roundsRepo';

/** Marks demo courses for bulk delete; do not use on user-created courses. */
const DEMO_SEED_NOTES = 'DEMO_SEED';
const LEGACY_DEMO_COURSE_NAME = 'Pitch & Putt — Demo';
const LEGACY_DEMO_NOTES = 'Seeded for UI testing';

/** Prefix for seeded bag clubs so deleteDemoData can remove them safely. */
const DEMO_BAG_LABEL_PREFIX = 'Demo bag: ';

/** One regulation-style 18; yards nudged per course in seed. */
const DEMO_18_TEMPLATE: { par: number; yards: number }[] = [
  { par: 4, yards: 402 },
  { par: 4, yards: 418 },
  { par: 3, yards: 178 },
  { par: 5, yards: 512 },
  { par: 4, yards: 372 },
  { par: 4, yards: 428 },
  { par: 3, yards: 195 },
  { par: 5, yards: 485 },
  { par: 4, yards: 391 },
  { par: 4, yards: 395 },
  { par: 4, yards: 421 },
  { par: 3, yards: 165 },
  { par: 5, yards: 525 },
  { par: 4, yards: 368 },
  { par: 4, yards: 433 },
  { par: 3, yards: 188 },
  { par: 5, yards: 502 },
  { par: 4, yards: 385 },
];

const DEMO_COURSE_NAMES = [
  'Pine Marsh Club — Demo',
  'Riverside Municipal — Demo',
  'Oak Hill North — Demo',
  'Cypress Point Links — Demo',
  'Highland Ridge GC — Demo',
  'Sunset Dunes — Demo',
] as const;

const ROUNDS_PER_COURSE = 5;
const YEAR_EXTRA_ROUNDS = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Full 14-club carry set (yards within app limits). */
const DEMO_BAG_CARRY: { name: string; yards: number }[] = [
  { name: 'Driver', yards: 265 },
  { name: '3-wood', yards: 235 },
  { name: '5-wood', yards: 215 },
  { name: '4-hybrid', yards: 200 },
  { name: '5-iron', yards: 185 },
  { name: '6-iron', yards: 170 },
  { name: '7-iron', yards: 155 },
  { name: '8-iron', yards: 140 },
  { name: '9-iron', yards: 125 },
  { name: 'PW', yards: 110 },
  { name: 'GW', yards: 95 },
  { name: 'SW', yards: 82 },
  { name: 'LW', yards: 68 },
  { name: 'Putter', yards: 12 },
];

/** Month (0–11) and day for rounds spread across the current calendar year. */
const CURRENT_YEAR_ROUND_SLOTS: readonly (readonly [number, number])[] = [
  [0, 18],
  [1, 7],
  [2, 22],
  [3, 5],
  [4, 14],
  [5, 9],
  [6, 27],
  [7, 11],
  [8, 3],
  [9, 19],
];

function teeYardsForCourse(courseIdx: number): { holeNumber: number; par: number; yards: number | null }[] {
  return DEMO_18_TEMPLATE.map((h, i) => ({
    holeNumber: i + 1,
    par: h.par,
    yards: Math.min(650, Math.max(95, h.yards + courseIdx * 7 + (i % 3) * 4)),
  }));
}

function buildFullStatsRound(pars: number[], roundIdx: number, courseIdx: number): RoundHoleShotInput[] {
  return pars.map((par, i) => {
    const salt = roundIdx * 11 + courseIdx * 5 + i * 3;
    let strokes = par + (salt % 4) - 1;
    if (strokes < 1) strokes = 1;
    if (strokes > 15) strokes = 15;
    const gir: 0 | 1 = strokes <= par ? 1 : 0;
    const fir: 0 | 1 | null = par === 3 ? null : salt % 2 === 0 ? 1 : 0;
    const putts = 1 + (salt % 5);
    return { strokes, gir, fir, putts };
  });
}

function playedAtInCurrentYear(slotIndex: number): number {
  const y = new Date().getFullYear();
  const [month, day] = CURRENT_YEAR_ROUND_SLOTS[slotIndex % CURRENT_YEAR_ROUND_SLOTS.length]!;
  return new Date(y, month, day, 10, 30 + slotIndex, 0, 0).getTime();
}

/** Dev-only seed using the same repos as production UI. */
export async function seedDemoData(): Promise<{ skipped: boolean }> {
  const db = await getDatabase();
  const newDemo = await db.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) as n FROM courses WHERE notes = ? AND deleted_at IS NULL`,
    DEMO_SEED_NOTES,
  );
  if ((newDemo?.n ?? 0) > 0) {
    return { skipped: true };
  }
  const legacy = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM courses WHERE name = ? AND deleted_at IS NULL LIMIT 1`,
    LEGACY_DEMO_COURSE_NAME,
  );
  if (legacy) {
    return { skipped: true };
  }

  const basePlayedAt = Date.now() - 140 * DAY_MS;
  let roundCounter = 0;
  const seededCourses: { courseId: string; teeSetId: string }[] = [];

  for (let c = 0; c < DEMO_COURSE_NAMES.length; c++) {
    const courseName = DEMO_COURSE_NAMES[c]!;
    const course = await createCourse({
      name: courseName,
      notes: DEMO_SEED_NOTES,
    });
    const tee = await createTeeSetWithDefaultHoles({
      courseId: course.id,
      name: 'Championship',
      holeCount: 18,
    });
    await updateTeeHoles(tee.id, teeYardsForCourse(c));
    seededCourses.push({ courseId: course.id, teeSetId: tee.id });

    const pars = DEMO_18_TEMPLATE.map((h) => h.par);

    for (let r = 0; r < ROUNDS_PER_COURSE; r++) {
      const playedAt = basePlayedAt + roundCounter * DAY_MS + c * 3 * 60 * 60 * 1000;
      const holes = buildFullStatsRound(pars, r, c);
      await createRoundWithHoles({
        courseId: course.id,
        teeSetId: tee.id,
        playedAt,
        notes: r === 0 ? 'Demo round with full stats' : null,
        holes,
      });
      roundCounter += 1;
    }
  }

  const pars = DEMO_18_TEMPLATE.map((h) => h.par);
  const first = seededCourses[0];
  const second = seededCourses[1];
  if (first && second) {
    for (let y = 0; y < YEAR_EXTRA_ROUNDS; y++) {
      const target = y % 2 === 0 ? first : second;
      const playedAt = playedAtInCurrentYear(y);
      const holes = buildFullStatsRound(pars, y + 100, y % 2);
      await createRoundWithHoles({
        courseId: target.courseId,
        teeSetId: target.teeSetId,
        playedAt,
        notes: y === 0 ? 'Demo round (current year)' : null,
        holes,
      });
    }
  }

  const demoBagExisting = await db.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) as n FROM bag_clubs WHERE deleted_at IS NULL AND label LIKE ?`,
    `${DEMO_BAG_LABEL_PREFIX}%`,
  );
  if ((demoBagExisting?.n ?? 0) === 0) {
    for (const row of DEMO_BAG_CARRY) {
      await createBagClub({
        label: `${DEMO_BAG_LABEL_PREFIX}${row.name}`,
        carryYards: row.yards,
      });
    }
  }

  return { skipped: false };
}

export async function deleteDemoData(): Promise<{ deleted: boolean; roundsDeleted: number }> {
  const db = await getDatabase();
  const courses = await db.getAllAsync<{ id: string }>(
    `SELECT id FROM courses
     WHERE deleted_at IS NULL
       AND (
         notes = ?
         OR (name = ? AND notes = ?)
       )`,
    DEMO_SEED_NOTES,
    LEGACY_DEMO_COURSE_NAME,
    LEGACY_DEMO_NOTES,
  );

  const demoBagToDelete = await db.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) as n FROM bag_clubs WHERE deleted_at IS NULL AND label LIKE ?`,
    `${DEMO_BAG_LABEL_PREFIX}%`,
  );
  if (courses.length === 0 && (demoBagToDelete?.n ?? 0) === 0) {
    return { deleted: false, roundsDeleted: 0 };
  }

  const now = Date.now();
  let roundsDeleted = 0;

  await db.withTransactionAsync(async () => {
    for (const course of courses) {
      const roundIds = await db.getAllAsync<{ id: string }>(
        `SELECT id FROM rounds WHERE course_id = ? AND deleted_at IS NULL`,
        course.id,
      );
      roundsDeleted += roundIds.length;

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

      const teeSetIds = await db.getAllAsync<{ id: string }>(
        `SELECT id FROM tee_sets WHERE course_id = ? AND deleted_at IS NULL`,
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
    }

    await db.runAsync(
      `UPDATE bag_clubs
       SET deleted_at = ?, updated_at = ?
       WHERE deleted_at IS NULL AND label LIKE ?`,
      now,
      now,
      `${DEMO_BAG_LABEL_PREFIX}%`,
    );
  });

  return { deleted: true, roundsDeleted };
}
