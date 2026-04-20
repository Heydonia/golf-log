import { getDatabase } from '@/src/db/client';
import type { BagClub } from '@/src/domain/models';
import { newId } from '@/src/domain/ids';
import {
  MAX_BAG_CARRY_YARDS,
  MAX_BAG_CLUB_LABEL_LENGTH,
  MIN_BAG_CARRY_YARDS,
} from '@/src/constants/limits';

type BagClubRow = {
  id: string;
  label: string;
  carry_yards: number;
  sort_order: number;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
};

function mapRow(row: BagClubRow): BagClub {
  return {
    id: row.id,
    label: row.label,
    carryYards: row.carry_yards,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function assertLabel(name: string): string {
  const n = name.trim();
  if (!n) throw new Error('Club name is required');
  if (n.length > MAX_BAG_CLUB_LABEL_LENGTH) {
    throw new Error(`Club name must be ${MAX_BAG_CLUB_LABEL_LENGTH} characters or fewer`);
  }
  return n;
}

function assertCarry(yards: number): number {
  if (!Number.isInteger(yards) || yards < MIN_BAG_CARRY_YARDS || yards > MAX_BAG_CARRY_YARDS) {
    throw new Error(`Carry must be ${MIN_BAG_CARRY_YARDS}–${MAX_BAG_CARRY_YARDS} yards`);
  }
  return yards;
}

export async function listBagClubs(): Promise<BagClub[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<BagClubRow>(
    `SELECT * FROM bag_clubs
     WHERE deleted_at IS NULL
     ORDER BY sort_order ASC, created_at ASC`,
  );
  return rows.map(mapRow);
}

export async function createBagClub(input: { label: string; carryYards: number }): Promise<BagClub> {
  const db = await getDatabase();
  const label = assertLabel(input.label);
  const carryYards = assertCarry(input.carryYards);
  const id = newId();
  const now = Date.now();
  const maxRow = await db.getFirstAsync<{ m: number | null }>(
    `SELECT MAX(sort_order) as m FROM bag_clubs WHERE deleted_at IS NULL`,
  );
  const sortOrder = (maxRow?.m ?? 0) + 1;
  await db.runAsync(
    `INSERT INTO bag_clubs (id, label, carry_yards, sort_order, created_at, updated_at, deleted_at)
     VALUES (?, ?, ?, ?, ?, ?, NULL)`,
    id,
    label,
    carryYards,
    sortOrder,
    now,
    now,
  );
  const row = await db.getFirstAsync<BagClubRow>(
    `SELECT * FROM bag_clubs WHERE id = ? AND deleted_at IS NULL`,
    id,
  );
  if (!row) throw new Error('Failed to create bag club');
  return mapRow(row);
}

export async function updateBagClub(
  id: string,
  input: { label: string; carryYards: number },
): Promise<void> {
  const db = await getDatabase();
  const label = assertLabel(input.label);
  const carryYards = assertCarry(input.carryYards);
  const now = Date.now();
  const res = await db.runAsync(
    `UPDATE bag_clubs
     SET label = ?, carry_yards = ?, updated_at = ?
     WHERE id = ? AND deleted_at IS NULL`,
    label,
    carryYards,
    now,
    id,
  );
  if (res.changes === 0) throw new Error('Club was not found');
}

export async function softDeleteBagClub(id: string): Promise<void> {
  const db = await getDatabase();
  const now = Date.now();
  const res = await db.runAsync(
    `UPDATE bag_clubs SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL`,
    now,
    now,
    id,
  );
  if (res.changes === 0) throw new Error('Club was not found');
}

export async function moveBagClub(id: string, direction: 'up' | 'down'): Promise<void> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ id: string; sort_order: number }>(
    `SELECT id, sort_order FROM bag_clubs WHERE deleted_at IS NULL ORDER BY sort_order ASC, created_at ASC`,
  );
  const idx = rows.findIndex((r) => r.id === id);
  if (idx < 0) throw new Error('Club was not found');
  if (direction === 'up' && idx === 0) return;
  if (direction === 'down' && idx === rows.length - 1) return;
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  const a = rows[idx];
  const b = rows[swapIdx];
  if (!a || !b) return;
  const now = Date.now();
  const temp = now + 1_000_000_000_000;
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE bag_clubs SET sort_order = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL`,
      temp,
      now,
      a.id,
    );
    await db.runAsync(
      `UPDATE bag_clubs SET sort_order = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL`,
      a.sort_order,
      now,
      b.id,
    );
    await db.runAsync(
      `UPDATE bag_clubs SET sort_order = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL`,
      b.sort_order,
      now,
      a.id,
    );
  });
}

export async function reorderBagClubs(orderedIds: string[]): Promise<void> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ id: string }>(
    `SELECT id FROM bag_clubs WHERE deleted_at IS NULL ORDER BY sort_order ASC, created_at ASC`,
  );

  if (rows.length !== orderedIds.length) {
    throw new Error('Bag changed while reordering. Pull to refresh and try again.');
  }

  const existing = new Set(rows.map((r) => r.id));
  if (new Set(orderedIds).size !== orderedIds.length) {
    throw new Error('Invalid reorder payload.');
  }
  for (const id of orderedIds) {
    if (!existing.has(id)) {
      throw new Error('Bag changed while reordering. Pull to refresh and try again.');
    }
  }

  const now = Date.now();
  await db.withTransactionAsync(async () => {
    for (let i = 0; i < orderedIds.length; i += 1) {
      const id = orderedIds[i];
      if (!id) continue;
      await db.runAsync(
        `UPDATE bag_clubs
         SET sort_order = ?, updated_at = ?
         WHERE id = ? AND deleted_at IS NULL`,
        i + 1,
        now,
        id,
      );
    }
  });
}
