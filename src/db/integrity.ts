import type { SQLiteDatabase } from 'expo-sqlite';

export type IntegrityReport = {
  integrityCheckOk: boolean;
  foreignKeyIssues: number;
  teeSetShapeIssues: number;
  roundShapeIssues: number;
};

export async function runIntegrityChecks(db: SQLiteDatabase): Promise<IntegrityReport> {
  const integrityRows = await db.getAllAsync<{ integrity_check: string }>(`PRAGMA integrity_check;`);
  const integrityCheckOk = integrityRows.every((row) => row.integrity_check === 'ok');

  const foreignKeyRows = await db.getAllAsync(`PRAGMA foreign_key_check;`);

  const teeSetShapeRows = await db.getAllAsync(
    `SELECT ts.id
     FROM tee_sets ts
     LEFT JOIN tee_holes th ON th.tee_set_id = ts.id
     GROUP BY ts.id, ts.hole_count
     HAVING COUNT(th.id) != ts.hole_count`,
  );

  const roundShapeRows = await db.getAllAsync(
    `SELECT r.id
     FROM rounds r
     JOIN tee_sets ts ON ts.id = r.tee_set_id
     LEFT JOIN round_holes rh ON rh.round_id = r.id
     GROUP BY r.id, ts.hole_count
     HAVING COUNT(rh.id) != ts.hole_count`,
  );

  return {
    integrityCheckOk,
    foreignKeyIssues: foreignKeyRows.length,
    teeSetShapeIssues: teeSetShapeRows.length,
    roundShapeIssues: roundShapeRows.length,
  };
}
