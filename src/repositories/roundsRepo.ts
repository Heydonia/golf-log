import { getDatabase } from '@/src/db/client';
import type { Round, RoundHole, RoundHoleShotInput, RoundListItem } from '@/src/domain/models';
import { newId } from '@/src/domain/ids';
import { listTeeHoles } from '@/src/repositories/teeHolesRepo';
import { assertValidRoundHoleShot } from '@/src/domain/validation';

type RoundRow = {
  id: string;
  course_id: string;
  tee_set_id: string;
  played_at: number;
  notes: string | null;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
};

type RoundHoleRow = {
  id: string;
  round_id: string;
  hole_number: number;
  strokes: number;
  par_at_play: number;
  yards_at_play: number | null;
  gir: number | null;
  fir: number | null;
  putts: number | null;
  deleted_at: number | null;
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
    gir: row.gir ?? null,
    fir: row.fir ?? null,
    putts: row.putts ?? null,
  };
}

export async function listRounds(options?: {
  courseId?: string;
  fromPlayedAt?: number;
  toPlayedAt?: number;
}): Promise<RoundListItem[]> {
  const db = await getDatabase();
  const where: string[] = ['r.deleted_at IS NULL'];
  const args: (string | number)[] = [];
  if (options?.courseId) {
    where.push('r.course_id = ?');
    args.push(options.courseId);
  }
  if (options?.fromPlayedAt != null) {
    where.push('r.played_at >= ?');
    args.push(options.fromPlayedAt);
  }
  if (options?.toPlayedAt != null) {
    where.push('r.played_at <= ?');
    args.push(options.toPlayedAt);
  }
  const sql = `SELECT r.*, c.name as course_name, t.name as tee_set_name,
            (SELECT SUM(rh.strokes) FROM round_holes rh WHERE rh.round_id = r.id AND rh.deleted_at IS NULL) as gross,
            (SELECT SUM(rh.par_at_play) FROM round_holes rh WHERE rh.round_id = r.id AND rh.deleted_at IS NULL) as par_total
     FROM rounds r
     JOIN courses c ON c.id = r.course_id AND c.deleted_at IS NULL
     JOIN tee_sets t ON t.id = r.tee_set_id AND t.deleted_at IS NULL
     WHERE ${where.join(' AND ')}
     ORDER BY r.played_at DESC, r.created_at DESC`;

  type Row = RoundRow & {
    course_name: string;
    tee_set_name: string;
    gross: number | null;
    par_total: number | null;
  };

  const rows = await db.getAllAsync<Row>(sql, ...args);

  return rows.map((row) => ({
    ...mapRound(row),
    courseName: row.course_name,
    teeSetName: row.tee_set_name,
    gross: row.gross ?? 0,
    parTotal: row.par_total ?? 0,
  }));
}

/** Latest round's course (course still exists). For stats default selection. */
export async function getLastPlayedCourseId(): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ course_id: string }>(
    `SELECT r.course_id
     FROM rounds r
     JOIN courses c ON c.id = r.course_id AND c.deleted_at IS NULL
     WHERE r.deleted_at IS NULL
     ORDER BY r.played_at DESC, r.created_at DESC
     LIMIT 1`,
  );
  return row?.course_id ?? null;
}

/** Course with the most logged rounds (tie-break by course_id). */
export async function getCourseIdWithMostRounds(): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ course_id: string }>(
    `SELECT r.course_id
     FROM rounds r
     JOIN courses c ON c.id = r.course_id AND c.deleted_at IS NULL
     WHERE r.deleted_at IS NULL
     GROUP BY r.course_id
     ORDER BY COUNT(*) DESC, r.course_id
     LIMIT 1`,
  );
  return row?.course_id ?? null;
}

export async function updateRoundWithHoles(input: {
  roundId: string;
  playedAt: number;
  notes: string | null;
  holes: RoundHoleShotInput[];
  /** When true, every hole must have null GIR/FIR/putts (strokes-only round). */
  scoresOnly?: boolean;
}): Promise<void> {
  const db = await getDatabase();
  const round = await db.getFirstAsync<{ id: string; tee_set_id: string }>(
    `SELECT id, tee_set_id FROM rounds WHERE id = ? AND deleted_at IS NULL`,
    input.roundId,
  );
  if (!round) throw new Error('Round was not found');

  const teeHoles = await listTeeHoles(round.tee_set_id);
  if (teeHoles.length !== input.holes.length) {
    throw new Error('Score count does not match tee set hole count');
  }
  for (let i = 0; i < teeHoles.length; i++) {
    const th = teeHoles[i];
    const shot = input.holes[i];
    if (!shot) throw new Error('Missing hole shot values');
    if (th.holeNumber !== i + 1) throw new Error('Invalid tee hole configuration');
    assertValidRoundHoleShot(th.par, shot, `Hole ${i + 1}`, {
      scoresOnly: input.scoresOnly === true,
    });
  }

  const now = Date.now();
  await db.withTransactionAsync(async () => {
    const head = await db.runAsync(
      `UPDATE rounds
       SET played_at = ?, notes = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      input.playedAt,
      input.notes,
      now,
      input.roundId,
    );
    if (head.changes === 0) throw new Error('Round was not found');

    const existing = await db.getAllAsync<{ id: string; hole_number: number }>(
      `SELECT id, hole_number
       FROM round_holes
       WHERE round_id = ? AND deleted_at IS NULL
       ORDER BY hole_number`,
      input.roundId,
    );
    if (existing.length !== teeHoles.length) {
      throw new Error('Round hole data is incomplete and cannot be edited safely');
    }
    for (let i = 0; i < existing.length; i++) {
      const row = existing[i];
      const th = teeHoles[i];
      const shot = input.holes[i]!;
      if (!row || row.hole_number !== th.holeNumber) {
        throw new Error('Round hole order mismatch');
      }
      const res = await db.runAsync(
        `UPDATE round_holes
         SET strokes = ?, par_at_play = ?, yards_at_play = ?, gir = ?, fir = ?, putts = ?, updated_at = ?
         WHERE id = ? AND deleted_at IS NULL`,
        shot.strokes,
        th.par,
        th.yards,
        shot.gir,
        shot.fir,
        shot.putts,
        now,
        row.id,
      );
      if (res.changes === 0) {
        throw new Error(`Round hole ${th.holeNumber} was not found`);
      }
    }
  });
}

export async function getRound(id: string): Promise<Round | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<RoundRow>(
    `SELECT * FROM rounds WHERE id = ? AND deleted_at IS NULL`,
    id,
  );
  return row ? mapRound(row) : null;
}

export async function getRoundHoles(roundId: string): Promise<RoundHole[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<RoundHoleRow>(
    `SELECT * FROM round_holes WHERE round_id = ? AND deleted_at IS NULL ORDER BY hole_number`,
    roundId,
  );
  return rows.map(mapRoundHole);
}

export async function createRoundWithHoles(input: {
  courseId: string;
  teeSetId: string;
  playedAt: number;
  notes: string | null;
  holes: RoundHoleShotInput[];
  /** When true, every hole must have null GIR/FIR/putts (strokes-only round). */
  scoresOnly?: boolean;
}): Promise<{ roundId: string }> {
  const db = await getDatabase();
  const teeOwnership = await db.getFirstAsync<{ course_id: string }>(
    `SELECT course_id FROM tee_sets WHERE id = ? AND deleted_at IS NULL`,
    input.teeSetId,
  );
  if (!teeOwnership) {
    throw new Error('Selected tee set was not found');
  }
  if (teeOwnership.course_id !== input.courseId) {
    throw new Error('Selected tee set does not belong to selected course');
  }

  const teeHoles = await listTeeHoles(input.teeSetId);
  if (teeHoles.length !== input.holes.length) {
    throw new Error('Score count does not match tee set hole count');
  }
  for (let i = 0; i < teeHoles.length; i++) {
    if (teeHoles[i].holeNumber !== i + 1) {
      throw new Error('Invalid tee hole configuration');
    }
    assertValidRoundHoleShot(teeHoles[i].par, input.holes[i]!, `Hole ${i + 1}`, {
      scoresOnly: input.scoresOnly === true,
    });
  }
  const roundId = newId();
  const now = Date.now();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO rounds
       (id, course_id, tee_set_id, played_at, notes, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
      roundId,
      input.courseId,
      input.teeSetId,
      input.playedAt,
      input.notes,
      now,
      now,
    );
    for (let i = 0; i < teeHoles.length; i++) {
      const th = teeHoles[i];
      const shot = input.holes[i]!;
      const holeId = newId();
      await db.runAsync(
        `INSERT INTO round_holes
         (id, round_id, hole_number, strokes, par_at_play, yards_at_play, gir, fir, putts, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        holeId,
        roundId,
        th.holeNumber,
        shot.strokes,
        th.par,
        th.yards,
        shot.gir,
        shot.fir,
        shot.putts,
        now,
      );
    }
  });

  return { roundId };
}

export async function deleteRound(id: string): Promise<void> {
  const db = await getDatabase();
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM rounds WHERE id = ? AND deleted_at IS NULL`,
      id,
    );
    if (!row) {
      throw new Error('Round was not found');
    }
    await db.runAsync(
      `UPDATE rounds
       SET deleted_at = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      now,
      now,
      id,
    );
    await db.runAsync(
      `UPDATE round_holes
       SET deleted_at = ?, updated_at = ?
       WHERE round_id = ? AND deleted_at IS NULL`,
      now,
      now,
      id,
    );
  });
}
