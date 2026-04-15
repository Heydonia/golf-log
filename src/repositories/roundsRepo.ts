import { getDatabase } from '@/src/db/client';
import type { Round, RoundHole, RoundHoleShotInput, RoundListItem } from '@/src/domain/models';
import { newId } from '@/src/domain/ids';
import { listTeeHoles } from '@/src/repositories/teeHolesRepo';
import { assertValidRoundHoleShot } from '@/src/domain/validation';
import { getOrCreateDeviceId } from '@/src/sync/deviceRepo';
import { enqueueSyncMutation } from '@/src/sync/queueRepo';

type RoundRow = {
  id: string;
  course_id: string;
  tee_set_id: string;
  played_at: number;
  notes: string | null;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
  origin_device_id: string | null;
  sync_revision: number;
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

export async function listRounds(options?: { courseId?: string }): Promise<RoundListItem[]> {
  const db = await getDatabase();
  const courseId = options?.courseId;
  const sql = courseId
    ? `SELECT r.*, c.name as course_name, t.name as tee_set_name,
              (SELECT SUM(rh.strokes) FROM round_holes rh WHERE rh.round_id = r.id AND rh.deleted_at IS NULL) as gross,
              (SELECT SUM(rh.par_at_play) FROM round_holes rh WHERE rh.round_id = r.id AND rh.deleted_at IS NULL) as par_total
       FROM rounds r
       JOIN courses c ON c.id = r.course_id AND c.deleted_at IS NULL
       JOIN tee_sets t ON t.id = r.tee_set_id AND t.deleted_at IS NULL
       WHERE r.course_id = ? AND r.deleted_at IS NULL
       ORDER BY r.played_at DESC, r.created_at DESC`
    : `SELECT r.*, c.name as course_name, t.name as tee_set_name,
              (SELECT SUM(rh.strokes) FROM round_holes rh WHERE rh.round_id = r.id AND rh.deleted_at IS NULL) as gross,
              (SELECT SUM(rh.par_at_play) FROM round_holes rh WHERE rh.round_id = r.id AND rh.deleted_at IS NULL) as par_total
       FROM rounds r
       JOIN courses c ON c.id = r.course_id AND c.deleted_at IS NULL
       JOIN tee_sets t ON t.id = r.tee_set_id AND t.deleted_at IS NULL
       WHERE r.deleted_at IS NULL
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
    assertValidRoundHoleShot(teeHoles[i].par, input.holes[i]!, `Hole ${i + 1}`);
  }
  const roundId = newId();
  const now = Date.now();

  await db.withTransactionAsync(async () => {
    const deviceId = await getOrCreateDeviceId(db);
    const syncRevision = 1;
    await db.runAsync(
      `INSERT INTO rounds
       (id, course_id, tee_set_id, played_at, notes, created_at, updated_at, deleted_at, origin_device_id, sync_revision)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
      roundId,
      input.courseId,
      input.teeSetId,
      input.playedAt,
      input.notes,
      now,
      now,
      deviceId,
      syncRevision,
    );
    for (let i = 0; i < teeHoles.length; i++) {
      const th = teeHoles[i];
      const shot = input.holes[i]!;
      const holeId = newId();
      await db.runAsync(
        `INSERT INTO round_holes
         (id, round_id, hole_number, strokes, par_at_play, yards_at_play, gir, fir, putts, updated_at, deleted_at, origin_device_id, sync_revision)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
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
        deviceId,
        1,
      );
    }
    await enqueueSyncMutation(db, {
      entityType: 'round',
      entityId: roundId,
      operation: 'upsert',
      syncRevision,
      enqueuedAt: now,
    });
  });

  return { roundId };
}

export async function deleteRound(id: string): Promise<void> {
  const db = await getDatabase();
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{ sync_revision: number }>(
      `SELECT sync_revision FROM rounds WHERE id = ? AND deleted_at IS NULL`,
      id,
    );
    if (!row) {
      throw new Error('Round was not found');
    }
    const deviceId = await getOrCreateDeviceId(db);
    const syncRevision = row.sync_revision + 1;
    await db.runAsync(
      `UPDATE rounds
       SET deleted_at = ?, updated_at = ?, origin_device_id = ?, sync_revision = ?
       WHERE id = ? AND deleted_at IS NULL`,
      now,
      now,
      deviceId,
      syncRevision,
      id,
    );
    await db.runAsync(
      `UPDATE round_holes
       SET deleted_at = ?, updated_at = ?, origin_device_id = ?, sync_revision = sync_revision + 1
       WHERE round_id = ? AND deleted_at IS NULL`,
      now,
      now,
      deviceId,
      id,
    );
    await enqueueSyncMutation(db, {
      entityType: 'round',
      entityId: id,
      operation: 'delete',
      syncRevision,
      enqueuedAt: now,
    });
  });
}
