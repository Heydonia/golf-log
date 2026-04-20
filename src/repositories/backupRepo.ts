import { getDatabase } from '@/src/db/client';

const BACKUP_FORMAT_VERSION = 2;
const LAST_BACKUP_KEY = 'lastBackupAt';

type CourseBackupRow = {
  id: string;
  name: string;
  notes: string | null;
  created_at: number;
  updated_at: number;
};

type TeeSetBackupRow = {
  id: string;
  course_id: string;
  name: string;
  hole_count: number;
  created_at: number;
  updated_at: number;
};

type TeeHoleBackupRow = {
  id: string;
  tee_set_id: string;
  hole_number: number;
  par: number;
  yards: number | null;
  updated_at: number;
};

type RoundBackupRow = {
  id: string;
  course_id: string;
  tee_set_id: string;
  played_at: number;
  notes: string | null;
  created_at: number;
  updated_at: number;
};

type RoundHoleBackupRow = {
  id: string;
  round_id: string;
  hole_number: number;
  strokes: number;
  par_at_play: number;
  yards_at_play: number | null;
  gir: number | null;
  fir: number | null;
  putts: number | null;
  updated_at: number;
};

type BagClubBackupRow = {
  id: string;
  label: string;
  carry_yards: number;
  sort_order: number;
  created_at: number;
  updated_at: number;
};

export type BackupPayload = {
  formatVersion: 1 | 2;
  exportedAt: number;
  data: {
    courses: CourseBackupRow[];
    tee_sets: TeeSetBackupRow[];
    tee_holes: TeeHoleBackupRow[];
    rounds: RoundBackupRow[];
    round_holes: RoundHoleBackupRow[];
    bag_clubs: BagClubBackupRow[];
  };
};

export type BackupPreview = {
  formatVersion: number;
  exportedAt: number;
  counts: {
    courses: number;
    teeSets: number;
    teeHoles: number;
    rounds: number;
    roundHoles: number;
    bagClubs: number;
  };
};

function isObj(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asString(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Invalid backup payload');
  return value;
}

function asNum(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('Invalid backup payload');
  return value;
}

function asNullableString(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== 'string') throw new Error('Invalid backup payload');
  return value;
}

function asNullableNum(value: unknown): number | null {
  if (value === null) return null;
  return asNum(value);
}

function validateRows<T>(rows: unknown, mapper: (row: unknown) => T): T[] {
  if (!Array.isArray(rows)) throw new Error('Invalid backup payload');
  return rows.map(mapper);
}

function parseBagClubRows(data: Record<string, unknown>): BagClubBackupRow[] {
  return validateRows(data.bag_clubs, (row) => {
    if (!isObj(row)) throw new Error('Invalid backup payload');
    const carry_yards = asNum(row.carry_yards);
    const sort_order = asNum(row.sort_order);
    if (!Number.isInteger(carry_yards) || !Number.isInteger(sort_order)) {
      throw new Error('Invalid backup payload');
    }
    return {
      id: asString(row.id),
      label: asString(row.label),
      carry_yards,
      sort_order,
      created_at: asNum(row.created_at),
      updated_at: asNum(row.updated_at),
    };
  });
}

function parseBackupPayload(input: unknown): BackupPayload {
  if (!isObj(input)) throw new Error('Backup file is invalid');
  const formatVersion = asNum(input.formatVersion);
  if (formatVersion !== 1 && formatVersion !== 2) {
    throw new Error('Backup file version is not supported');
  }
  const exportedAt = asNum(input.exportedAt);
  if (!isObj(input.data)) throw new Error('Backup file is missing data');
  const data = input.data;

  const core = {
    courses: validateRows(data.courses, (row) => {
      if (!isObj(row)) throw new Error('Invalid backup payload');
      return {
        id: asString(row.id),
        name: asString(row.name),
        notes: asNullableString(row.notes),
        created_at: asNum(row.created_at),
        updated_at: asNum(row.updated_at),
      };
    }),
    tee_sets: validateRows(data.tee_sets, (row) => {
      if (!isObj(row)) throw new Error('Invalid backup payload');
      const hole_count = asNum(row.hole_count);
      if (hole_count !== 9 && hole_count !== 18) throw new Error('Invalid tee set hole count');
      return {
        id: asString(row.id),
        course_id: asString(row.course_id),
        name: asString(row.name),
        hole_count,
        created_at: asNum(row.created_at),
        updated_at: asNum(row.updated_at),
      };
    }),
    tee_holes: validateRows(data.tee_holes, (row) => {
      if (!isObj(row)) throw new Error('Invalid backup payload');
      return {
        id: asString(row.id),
        tee_set_id: asString(row.tee_set_id),
        hole_number: asNum(row.hole_number),
        par: asNum(row.par),
        yards: asNullableNum(row.yards),
        updated_at: asNum(row.updated_at),
      };
    }),
    rounds: validateRows(data.rounds, (row) => {
      if (!isObj(row)) throw new Error('Invalid backup payload');
      return {
        id: asString(row.id),
        course_id: asString(row.course_id),
        tee_set_id: asString(row.tee_set_id),
        played_at: asNum(row.played_at),
        notes: asNullableString(row.notes),
        created_at: asNum(row.created_at),
        updated_at: asNum(row.updated_at),
      };
    }),
    round_holes: validateRows(data.round_holes, (row) => {
      if (!isObj(row)) throw new Error('Invalid backup payload');
      return {
        id: asString(row.id),
        round_id: asString(row.round_id),
        hole_number: asNum(row.hole_number),
        strokes: asNum(row.strokes),
        par_at_play: asNum(row.par_at_play),
        yards_at_play: asNullableNum(row.yards_at_play),
        gir: asNullableNum(row.gir),
        fir: asNullableNum(row.fir),
        putts: asNullableNum(row.putts),
        updated_at: asNum(row.updated_at),
      };
    }),
  };

  const bag_clubs = formatVersion === 2 ? parseBagClubRows(data) : [];

  return {
    formatVersion: formatVersion as 1 | 2,
    exportedAt,
    data: { ...core, bag_clubs },
  };
}

export function getBackupPreview(rawPayload: unknown): BackupPreview {
  const payload = parseBackupPayload(rawPayload);
  return {
    formatVersion: payload.formatVersion,
    exportedAt: payload.exportedAt,
    counts: {
      courses: payload.data.courses.length,
      teeSets: payload.data.tee_sets.length,
      teeHoles: payload.data.tee_holes.length,
      rounds: payload.data.rounds.length,
      roundHoles: payload.data.round_holes.length,
      bagClubs: payload.data.bag_clubs.length,
    },
  };
}

export async function buildBackupPayload(): Promise<BackupPayload> {
  const db = await getDatabase();
  const courses = await db.getAllAsync<CourseBackupRow>(
    `SELECT id, name, notes, created_at, updated_at
     FROM courses
     WHERE deleted_at IS NULL
     ORDER BY name COLLATE NOCASE`,
  );
  const tee_sets = await db.getAllAsync<TeeSetBackupRow>(
    `SELECT id, course_id, name, hole_count, created_at, updated_at
     FROM tee_sets
     WHERE deleted_at IS NULL
     ORDER BY created_at`,
  );
  const tee_holes = await db.getAllAsync<TeeHoleBackupRow>(
    `SELECT id, tee_set_id, hole_number, par, yards, updated_at
     FROM tee_holes
     WHERE deleted_at IS NULL
     ORDER BY tee_set_id, hole_number`,
  );
  const rounds = await db.getAllAsync<RoundBackupRow>(
    `SELECT id, course_id, tee_set_id, played_at, notes, created_at, updated_at
     FROM rounds
     WHERE deleted_at IS NULL
     ORDER BY played_at DESC, created_at DESC`,
  );
  const round_holes = await db.getAllAsync<RoundHoleBackupRow>(
    `SELECT id, round_id, hole_number, strokes, par_at_play, yards_at_play, gir, fir, putts, updated_at
     FROM round_holes
     WHERE deleted_at IS NULL
     ORDER BY round_id, hole_number`,
  );
  const bag_clubs = await db.getAllAsync<BagClubBackupRow>(
    `SELECT id, label, carry_yards, sort_order, created_at, updated_at
     FROM bag_clubs
     WHERE deleted_at IS NULL
     ORDER BY sort_order, created_at`,
  );

  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: Date.now(),
    data: { courses, tee_sets, tee_holes, rounds, round_holes, bag_clubs },
  };
}

export async function getLastBackupAt(): Promise<number | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    `SELECT value FROM sync_state WHERE key = ? LIMIT 1`,
    LAST_BACKUP_KEY,
  );
  if (!row) return null;
  const n = Number(row.value);
  return Number.isFinite(n) ? n : null;
}

export async function setLastBackupAt(ts: number): Promise<void> {
  const db = await getDatabase();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO sync_state (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    LAST_BACKUP_KEY,
    String(ts),
    now,
  );
}

export async function replaceAllDataFromBackup(rawPayload: unknown): Promise<void> {
  const payload = parseBackupPayload(rawPayload);
  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    await db.runAsync(`DELETE FROM round_holes`);
    await db.runAsync(`DELETE FROM rounds`);
    await db.runAsync(`DELETE FROM tee_holes`);
    await db.runAsync(`DELETE FROM tee_sets`);
    await db.runAsync(`DELETE FROM courses`);
    await db.runAsync(`DELETE FROM bag_clubs`);
    await db.runAsync(`DELETE FROM sync_queue`);

    for (const row of payload.data.courses) {
      await db.runAsync(
        `INSERT INTO courses (id, name, notes, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, NULL)`,
        row.id,
        row.name,
        row.notes,
        row.created_at,
        row.updated_at,
      );
    }

    for (const row of payload.data.tee_sets) {
      await db.runAsync(
        `INSERT INTO tee_sets (id, course_id, name, hole_count, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL)`,
        row.id,
        row.course_id,
        row.name,
        row.hole_count,
        row.created_at,
        row.updated_at,
      );
    }

    for (const row of payload.data.tee_holes) {
      await db.runAsync(
        `INSERT INTO tee_holes (id, tee_set_id, hole_number, par, yards, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL)`,
        row.id,
        row.tee_set_id,
        row.hole_number,
        row.par,
        row.yards,
        row.updated_at,
      );
    }

    for (const row of payload.data.rounds) {
      await db.runAsync(
        `INSERT INTO rounds (id, course_id, tee_set_id, played_at, notes, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
        row.id,
        row.course_id,
        row.tee_set_id,
        row.played_at,
        row.notes,
        row.created_at,
        row.updated_at,
      );
    }

    for (const row of payload.data.round_holes) {
      await db.runAsync(
        `INSERT INTO round_holes
         (id, round_id, hole_number, strokes, par_at_play, yards_at_play, gir, fir, putts, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        row.id,
        row.round_id,
        row.hole_number,
        row.strokes,
        row.par_at_play,
        row.yards_at_play,
        row.gir,
        row.fir,
        row.putts,
        row.updated_at,
      );
    }

    for (const row of payload.data.bag_clubs) {
      await db.runAsync(
        `INSERT INTO bag_clubs (id, label, carry_yards, sort_order, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL)`,
        row.id,
        row.label,
        row.carry_yards,
        row.sort_order,
        row.created_at,
        row.updated_at,
      );
    }
  });
}

export async function mergeDataFromBackup(rawPayload: unknown): Promise<void> {
  const payload = parseBackupPayload(rawPayload);
  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    for (const row of payload.data.courses) {
      await db.runAsync(
        `INSERT INTO courses (id, name, notes, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, NULL)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           notes = excluded.notes,
           created_at = excluded.created_at,
           updated_at = excluded.updated_at,
           deleted_at = excluded.deleted_at`,
        row.id,
        row.name,
        row.notes,
        row.created_at,
        row.updated_at,
      );
    }

    for (const row of payload.data.tee_sets) {
      await db.runAsync(
        `INSERT INTO tee_sets (id, course_id, name, hole_count, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT(course_id, name) DO UPDATE SET
           id = excluded.id,
           hole_count = excluded.hole_count,
           created_at = excluded.created_at,
           updated_at = excluded.updated_at,
           deleted_at = excluded.deleted_at`,
        row.id,
        row.course_id,
        row.name,
        row.hole_count,
        row.created_at,
        row.updated_at,
      );
    }

    for (const row of payload.data.tee_holes) {
      await db.runAsync(
        `INSERT INTO tee_holes (id, tee_set_id, hole_number, par, yards, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT(tee_set_id, hole_number) DO UPDATE SET
           id = excluded.id,
           par = excluded.par,
           yards = excluded.yards,
           updated_at = excluded.updated_at,
           deleted_at = excluded.deleted_at`,
        row.id,
        row.tee_set_id,
        row.hole_number,
        row.par,
        row.yards,
        row.updated_at,
      );
    }

    for (const row of payload.data.rounds) {
      await db.runAsync(
        `INSERT INTO rounds (id, course_id, tee_set_id, played_at, notes, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT(id) DO UPDATE SET
           course_id = excluded.course_id,
           tee_set_id = excluded.tee_set_id,
           played_at = excluded.played_at,
           notes = excluded.notes,
           created_at = excluded.created_at,
           updated_at = excluded.updated_at,
           deleted_at = excluded.deleted_at`,
        row.id,
        row.course_id,
        row.tee_set_id,
        row.played_at,
        row.notes,
        row.created_at,
        row.updated_at,
      );
    }

    for (const row of payload.data.round_holes) {
      await db.runAsync(
        `INSERT INTO round_holes
         (id, round_id, hole_number, strokes, par_at_play, yards_at_play, gir, fir, putts, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT(round_id, hole_number) DO UPDATE SET
           id = excluded.id,
           strokes = excluded.strokes,
           par_at_play = excluded.par_at_play,
           yards_at_play = excluded.yards_at_play,
           gir = excluded.gir,
           fir = excluded.fir,
           putts = excluded.putts,
           updated_at = excluded.updated_at,
           deleted_at = excluded.deleted_at`,
        row.id,
        row.round_id,
        row.hole_number,
        row.strokes,
        row.par_at_play,
        row.yards_at_play,
        row.gir,
        row.fir,
        row.putts,
        row.updated_at,
      );
    }

    for (const row of payload.data.bag_clubs) {
      await db.runAsync(
        `INSERT INTO bag_clubs (id, label, carry_yards, sort_order, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT(id) DO UPDATE SET
           label = excluded.label,
           carry_yards = excluded.carry_yards,
           sort_order = excluded.sort_order,
           created_at = excluded.created_at,
           updated_at = excluded.updated_at,
           deleted_at = excluded.deleted_at`,
        row.id,
        row.label,
        row.carry_yards,
        row.sort_order,
        row.created_at,
        row.updated_at,
      );
    }
  });
}

export async function deleteAllUserData(): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync(`DELETE FROM round_holes`);
    await db.runAsync(`DELETE FROM rounds`);
    await db.runAsync(`DELETE FROM tee_holes`);
    await db.runAsync(`DELETE FROM tee_sets`);
    await db.runAsync(`DELETE FROM courses`);
    await db.runAsync(`DELETE FROM bag_clubs`);
    await db.runAsync(`DELETE FROM sync_queue`);
    await db.runAsync(`DELETE FROM sync_state`);
  });
}
