import { getDatabase } from '@/src/db/client';
import type { Round, RoundHole, RoundListItem } from '@/src/domain/models';
import { newId } from '@/src/domain/ids';
import { listTeeHoles } from '@/src/repositories/teeHolesRepo';
import { assertValidStrokes } from '@/src/domain/validation';

type RoundRow = {
  id: string;
  course_id: string;
  tee_set_id: string;
  played_at: number;
  notes: string | null;
  created_at: number;
};

type RoundHoleRow = {
  id: string;
  round_id: string;
  hole_number: number;
  strokes: number;
  par_at_play: number;
  yards_at_play: number | null;
};

function mapRound(row: RoundRow): Round {
  return {
    id: row.id,
    courseId: row.course_id,
    teeSetId: row.tee_set_id,
    playedAt: row.played_at,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

function mapRoundHole(row: RoundHoleRow): RoundHole {
  return {
    id: row.id,
    roundId: row.round_id,
    holeNumber: row.hole_number,
    strokes: row.strokes,
    parAtPlay: row.par_at_play,
    yardsAtPlay: row.yards_at_play,
  };
}

export async function listRounds(options?: { courseId?: string }): Promise<RoundListItem[]> {
  const db = await getDatabase();
  const courseId = options?.courseId;
  const sql = courseId
    ? `SELECT r.*, c.name as course_name, t.name as tee_set_name,
              (SELECT SUM(rh.strokes) FROM round_holes rh WHERE rh.round_id = r.id) as gross,
              (SELECT SUM(rh.par_at_play) FROM round_holes rh WHERE rh.round_id = r.id) as par_total
       FROM rounds r
       JOIN courses c ON c.id = r.course_id
       JOIN tee_sets t ON t.id = r.tee_set_id
       WHERE r.course_id = ?
       ORDER BY r.played_at DESC, r.created_at DESC`
    : `SELECT r.*, c.name as course_name, t.name as tee_set_name,
              (SELECT SUM(rh.strokes) FROM round_holes rh WHERE rh.round_id = r.id) as gross,
              (SELECT SUM(rh.par_at_play) FROM round_holes rh WHERE rh.round_id = r.id) as par_total
       FROM rounds r
       JOIN courses c ON c.id = r.course_id
       JOIN tee_sets t ON t.id = r.tee_set_id
       ORDER BY r.played_at DESC, r.created_at DESC`;

  type Row = RoundRow & {
    course_name: string;
    tee_set_name: string;
    gross: number | null;
    par_total: number | null;
  };

  const rows = courseId
    ? await db.getAllAsync<Row>(sql, courseId)
    : await db.getAllAsync<Row>(sql);

  return rows.map((row) => ({
    ...mapRound(row),
    courseName: row.course_name,
    teeSetName: row.tee_set_name,
    gross: row.gross ?? 0,
    parTotal: row.par_total ?? 0,
  }));
}

export async function getRound(id: string): Promise<Round | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<RoundRow>(`SELECT * FROM rounds WHERE id = ?`, id);
  return row ? mapRound(row) : null;
}

export async function getRoundHoles(roundId: string): Promise<RoundHole[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<RoundHoleRow>(
    `SELECT * FROM round_holes WHERE round_id = ? ORDER BY hole_number`,
    roundId,
  );
  return rows.map(mapRoundHole);
}

export async function createRoundWithHoles(input: {
  courseId: string;
  teeSetId: string;
  playedAt: number;
  notes: string | null;
  strokesByHole: number[];
}): Promise<{ roundId: string }> {
  const db = await getDatabase();
  const teeOwnership = await db.getFirstAsync<{ course_id: string }>(
    `SELECT course_id FROM tee_sets WHERE id = ?`,
    input.teeSetId,
  );
  if (!teeOwnership) {
    throw new Error('Selected tee set was not found');
  }
  if (teeOwnership.course_id !== input.courseId) {
    throw new Error('Selected tee set does not belong to selected course');
  }

  const teeHoles = await listTeeHoles(input.teeSetId);
  if (teeHoles.length !== input.strokesByHole.length) {
    throw new Error('Score count does not match tee set hole count');
  }
  for (let i = 0; i < teeHoles.length; i++) {
    if (teeHoles[i].holeNumber !== i + 1) {
      throw new Error('Invalid tee hole configuration');
    }
    assertValidStrokes(input.strokesByHole[i], `Hole ${i + 1}`);
  }
  const roundId = newId();
  const now = Date.now();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO rounds (id, course_id, tee_set_id, played_at, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
      roundId,
      input.courseId,
      input.teeSetId,
      input.playedAt,
      input.notes,
      now,
    );
    for (let i = 0; i < teeHoles.length; i++) {
      const th = teeHoles[i];
      const strokes = input.strokesByHole[i];
      const holeId = newId();
      await db.runAsync(
        `INSERT INTO round_holes (id, round_id, hole_number, strokes, par_at_play, yards_at_play) VALUES (?, ?, ?, ?, ?, ?)`,
        holeId,
        roundId,
        th.holeNumber,
        strokes,
        th.par,
        th.yards,
      );
    }
  });

  return { roundId };
}

export async function deleteRound(id: string): Promise<void> {
  const db = await getDatabase();
  const result = await db.runAsync(`DELETE FROM rounds WHERE id = ?`, id);
  if (result.changes === 0) {
    throw new Error('Round was not found');
  }
}
