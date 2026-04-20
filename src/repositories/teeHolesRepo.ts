import { getDatabase } from '@/src/db/client';
import type { TeeHole } from '@/src/domain/models';
import { assertValidHoleNumber, assertValidPar, assertValidYards } from '@/src/domain/validation';

type TeeHoleRow = {
  id: string;
  tee_set_id: string;
  hole_number: number;
  par: number;
  yards: number | null;
  deleted_at: number | null;
};

function mapTeeHole(row: TeeHoleRow): TeeHole {
  return {
    id: row.id,
    teeSetId: row.tee_set_id,
    holeNumber: row.hole_number,
    par: row.par,
    yards: row.yards,
  };
}

export async function listTeeHoles(teeSetId: string): Promise<TeeHole[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TeeHoleRow>(
    `SELECT * FROM tee_holes WHERE tee_set_id = ? AND deleted_at IS NULL ORDER BY hole_number`,
    teeSetId,
  );
  return rows.map(mapTeeHole);
}

export async function updateTeeHoles(
  teeSetId: string,
  rows: { holeNumber: number; par: number; yards: number | null }[],
): Promise<void> {
  const db = await getDatabase();
  const teeSet = await db.getFirstAsync<{ hole_count: number }>(
    `SELECT hole_count FROM tee_sets WHERE id = ?`,
    teeSetId,
  );
  if (!teeSet) {
    throw new Error('Tee set was not found');
  }
  if (rows.length !== teeSet.hole_count) {
    throw new Error(`Expected ${teeSet.hole_count} holes, received ${rows.length}`);
  }
  const holeNumbers = rows.map((row) => row.holeNumber);
  const uniqueHoleNumbers = new Set(holeNumbers);
  if (uniqueHoleNumbers.size !== rows.length) {
    throw new Error('Duplicate hole numbers are not allowed');
  }
  for (let expected = 1; expected <= teeSet.hole_count; expected++) {
    if (!uniqueHoleNumbers.has(expected)) {
      throw new Error(`Missing hole ${expected} in tee hole update`);
    }
  }

  await db.withTransactionAsync(async () => {
    const teeSet = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM tee_sets WHERE id = ? AND deleted_at IS NULL`,
      teeSetId,
    );
    if (!teeSet) {
      throw new Error('Tee set was not found');
    }
    const now = Date.now();
    for (const r of rows) {
      assertValidHoleNumber(r.holeNumber, `Hole ${r.holeNumber}`);
      assertValidPar(r.par, `Hole ${r.holeNumber}`);
      assertValidYards(r.yards, `Hole ${r.holeNumber}`);

      const result = await db.runAsync(
        `UPDATE tee_holes
         SET par = ?, yards = ?, updated_at = ?
         WHERE tee_set_id = ? AND hole_number = ? AND deleted_at IS NULL`,
        r.par,
        r.yards,
        now,
        teeSetId,
        r.holeNumber,
      );
      if (result.changes === 0) {
        throw new Error(`Hole ${r.holeNumber} was not found for this tee set`);
      }
    }
    const touch = await db.runAsync(
      `UPDATE tee_sets
       SET updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      now,
      teeSetId,
    );
    if (touch.changes === 0) {
      throw new Error('Tee set was not found');
    }
  });
}
