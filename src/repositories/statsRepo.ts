import { getDatabase } from '@/src/db/client';
import type { CourseStats, HoleAverage, HomeScoreAverages } from '@/src/domain/models';

export async function getCourseSummary(courseId: string): Promise<CourseStats> {
  const db = await getDatabase();

  const summary = await db.getFirstAsync<{
    rounds_played: number | null;
    avg_gross: number | null;
    best_gross: number | null;
  }>(
    `WITH per_round AS (
       SELECT r.id, SUM(rh.strokes) AS gross
       FROM rounds r
       JOIN round_holes rh ON rh.round_id = r.id
       WHERE r.course_id = ? AND r.deleted_at IS NULL AND rh.deleted_at IS NULL
       GROUP BY r.id
     )
     SELECT COUNT(*) as rounds_played, AVG(gross) as avg_gross, MIN(gross) as best_gross
     FROM per_round`,
    courseId,
  );

  const nine = await db.getFirstAsync<{
    avg_front: number | null;
    avg_back: number | null;
  }>(
    `WITH eligible AS (
       SELECT r.id
       FROM rounds r
       JOIN round_holes rh ON rh.round_id = r.id
       WHERE r.course_id = ? AND r.deleted_at IS NULL AND rh.deleted_at IS NULL
       GROUP BY r.id
       HAVING COUNT(*) = 18
     ),
     splits AS (
       SELECT r.id,
              SUM(CASE WHEN rh.hole_number BETWEEN 1 AND 9 THEN rh.strokes ELSE 0 END) AS front9,
              SUM(CASE WHEN rh.hole_number BETWEEN 10 AND 18 THEN rh.strokes ELSE 0 END) AS back9
       FROM rounds r
       JOIN round_holes rh ON rh.round_id = r.id
       WHERE r.id IN (SELECT id FROM eligible) AND rh.deleted_at IS NULL
       GROUP BY r.id
     )
     SELECT AVG(front9) as avg_front, AVG(back9) as avg_back FROM splits`,
    courseId,
  );

  const parBuckets = await db.getAllAsync<{ par_at_play: number; avg_strokes: number | null }>(
    `SELECT rh.par_at_play, AVG(rh.strokes) as avg_strokes
     FROM round_holes rh
     JOIN rounds r ON r.id = rh.round_id
     WHERE r.course_id = ? AND r.deleted_at IS NULL AND rh.deleted_at IS NULL
     GROUP BY rh.par_at_play`,
    courseId,
  );

  const shotStats = await db.getFirstAsync<{
    gir_pct: number | null;
    fir_pct: number | null;
    avg_putts: number | null;
  }>(
    `SELECT
       CASE WHEN COUNT(CASE WHEN rh.gir IS NOT NULL THEN 1 END) = 0 THEN NULL
            ELSE 100.0 * SUM(rh.gir) / COUNT(CASE WHEN rh.gir IS NOT NULL THEN 1 END)
       END AS gir_pct,
       CASE WHEN COUNT(CASE WHEN rh.fir IS NOT NULL THEN 1 END) = 0 THEN NULL
            ELSE 100.0 * SUM(rh.fir) / COUNT(CASE WHEN rh.fir IS NOT NULL THEN 1 END)
       END AS fir_pct,
       AVG(rh.putts) AS avg_putts
     FROM round_holes rh
     JOIN rounds r ON r.id = rh.round_id
     WHERE r.course_id = ? AND r.deleted_at IS NULL AND rh.deleted_at IS NULL`,
    courseId,
  );

  const avgForPar = (p: number) => {
    const row = parBuckets.find((x) => x.par_at_play === p);
    return row?.avg_strokes != null ? Math.round(row.avg_strokes * 10) / 10 : null;
  };

  return {
    roundsPlayed: summary?.rounds_played ?? 0,
    avgGross:
      summary?.avg_gross != null ? Math.round(summary.avg_gross * 10) / 10 : null,
    bestGross: summary?.best_gross ?? null,
    avgFront9: nine?.avg_front != null ? Math.round(nine.avg_front * 10) / 10 : null,
    avgBack9: nine?.avg_back != null ? Math.round(nine.avg_back * 10) / 10 : null,
    avgPar3: avgForPar(3),
    avgPar4: avgForPar(4),
    avgPar5: avgForPar(5),
    girPct:
      shotStats?.gir_pct != null ? Math.round(shotStats.gir_pct * 10) / 10 : null,
    firPct:
      shotStats?.fir_pct != null ? Math.round(shotStats.fir_pct * 10) / 10 : null,
    avgPuttsPerHole:
      shotStats?.avg_putts != null ? Math.round(shotStats.avg_putts * 10) / 10 : null,
  };
}

export async function getHomeScoreAverages(): Promise<HomeScoreAverages> {
  const db = await getDatabase();
  const y = new Date().getFullYear();
  const yearStartMs = new Date(y, 0, 1).getTime();
  const yearEndExclusiveMs = new Date(y + 1, 0, 1).getTime();

  const row = await db.getFirstAsync<{
    avg18_all: number | null;
    avg18_this_year: number | null;
  }>(
    `WITH per_round AS (
       SELECT r.id,
              r.played_at AS played_at,
              COUNT(rh.id) AS hole_count,
              SUM(rh.strokes) AS gross
       FROM rounds r
       JOIN round_holes rh ON rh.round_id = r.id
       WHERE r.deleted_at IS NULL AND rh.deleted_at IS NULL
       GROUP BY r.id, r.played_at
     )
     SELECT
       AVG(CASE WHEN hole_count = 18 THEN gross END) AS avg18_all,
       AVG(CASE
             WHEN hole_count = 18 AND played_at >= ? AND played_at < ? THEN gross
           END) AS avg18_this_year
     FROM per_round`,
    yearStartMs,
    yearEndExclusiveMs,
  );

  return {
    avg18All:
      row?.avg18_all != null ? Math.round(row.avg18_all * 10) / 10 : null,
    avg18ThisYear:
      row?.avg18_this_year != null
        ? Math.round(row.avg18_this_year * 10) / 10
        : null,
  };
}

export async function getHoleAverages(courseId: string): Promise<HoleAverage[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    hole_number: number;
    par_at_play: number;
    avg_strokes: number;
    rounds_count: number;
    gir_pct: number | null;
    fir_pct: number | null;
    avg_putts: number | null;
  }>(
    `WITH hole_agg AS (
       SELECT rh.hole_number,
              AVG(rh.strokes) as avg_strokes,
              COUNT(*) as rounds_count,
              CASE
                WHEN SUM(CASE WHEN rh.gir IS NOT NULL THEN 1 ELSE 0 END) = 0 THEN NULL
                ELSE 100.0 * SUM(rh.gir) / SUM(CASE WHEN rh.gir IS NOT NULL THEN 1 ELSE 0 END)
              END AS gir_pct,
              CASE
                WHEN SUM(CASE WHEN rh.par_at_play != 3 AND rh.fir IS NOT NULL THEN 1 ELSE 0 END) = 0 THEN NULL
                ELSE 100.0 * SUM(CASE WHEN rh.par_at_play != 3 AND rh.fir IS NOT NULL THEN rh.fir ELSE 0 END)
                     / SUM(CASE WHEN rh.par_at_play != 3 AND rh.fir IS NOT NULL THEN 1 ELSE 0 END)
              END AS fir_pct,
              AVG(rh.putts) AS avg_putts
       FROM round_holes rh
       JOIN rounds r ON r.id = rh.round_id
       WHERE r.course_id = ? AND r.deleted_at IS NULL AND rh.deleted_at IS NULL
       GROUP BY rh.hole_number
     ),
     latest_par AS (
       SELECT x.hole_number, x.par_at_play
       FROM (
         SELECT rh.hole_number,
                rh.par_at_play,
                r.played_at,
                r.created_at,
                ROW_NUMBER() OVER (
                  PARTITION BY rh.hole_number
                  ORDER BY r.played_at DESC, r.created_at DESC
                ) AS rn
         FROM round_holes rh
         JOIN rounds r ON r.id = rh.round_id
         WHERE r.course_id = ? AND r.deleted_at IS NULL AND rh.deleted_at IS NULL
       ) x
       WHERE x.rn = 1
     )
     SELECT ha.hole_number,
            lp.par_at_play,
            ha.avg_strokes,
            ha.rounds_count,
            ha.gir_pct,
            ha.fir_pct,
            ha.avg_putts
     FROM hole_agg ha
     JOIN latest_par lp ON lp.hole_number = ha.hole_number
     ORDER BY ha.hole_number`,
    courseId,
    courseId,
  );

  return rows.map((row) => ({
    holeNumber: row.hole_number,
    parAtPlay: row.par_at_play,
    avgStrokes: Math.round(row.avg_strokes * 10) / 10,
    roundsCount: row.rounds_count,
    girPct: row.gir_pct != null ? Math.round(row.gir_pct * 10) / 10 : null,
    firPct: row.fir_pct != null ? Math.round(row.fir_pct * 10) / 10 : null,
    avgPutts: row.avg_putts != null ? Math.round(row.avg_putts * 10) / 10 : null,
  }));
}
