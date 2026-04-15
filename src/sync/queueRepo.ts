import type { SQLiteDatabase } from 'expo-sqlite';
import { newId } from '@/src/domain/ids';
import type { SyncEntityType, SyncOperation, SyncQueueItem } from '@/src/sync/types';

type SyncQueueRow = {
  id: string;
  entity_type: SyncEntityType;
  entity_id: string;
  operation: SyncOperation;
  sync_revision: number;
  enqueued_at: number;
  attempts: number;
  status: 'pending' | 'processing' | 'failed';
  last_error: string | null;
};

function mapQueueRow(row: SyncQueueRow): SyncQueueItem {
  return {
    id: row.id,
    entityType: row.entity_type,
    entityId: row.entity_id,
    operation: row.operation,
    syncRevision: row.sync_revision,
    enqueuedAt: row.enqueued_at,
    attempts: row.attempts,
    status: row.status,
    lastError: row.last_error,
  };
}

export async function enqueueSyncMutation(
  db: SQLiteDatabase,
  input: {
    entityType: SyncEntityType;
    entityId: string;
    operation: SyncOperation;
    syncRevision: number;
    enqueuedAt?: number;
  },
): Promise<void> {
  const now = input.enqueuedAt ?? Date.now();
  await db.runAsync(
    `INSERT INTO sync_queue (id, entity_type, entity_id, operation, sync_revision, enqueued_at, attempts, status, last_error)
     VALUES (?, ?, ?, ?, ?, ?, 0, 'pending', NULL)`,
    newId(),
    input.entityType,
    input.entityId,
    input.operation,
    input.syncRevision,
    now,
  );
}

export async function listPendingSyncMutations(
  db: SQLiteDatabase,
  limit = 100,
): Promise<SyncQueueItem[]> {
  const rows = await db.getAllAsync<SyncQueueRow>(
    `SELECT *
     FROM sync_queue
     WHERE status = 'pending'
     ORDER BY enqueued_at ASC
     LIMIT ?`,
    limit,
  );
  return rows.map(mapQueueRow);
}

export async function markSyncMutationProcessing(
  db: SQLiteDatabase,
  queueId: string,
): Promise<void> {
  await db.runAsync(
    `UPDATE sync_queue
     SET status = 'processing', last_error = NULL
     WHERE id = ?`,
    queueId,
  );
}

export async function markSyncMutationSucceeded(
  db: SQLiteDatabase,
  queueId: string,
): Promise<void> {
  await db.runAsync(`DELETE FROM sync_queue WHERE id = ?`, queueId);
}

export async function markSyncMutationFailed(
  db: SQLiteDatabase,
  queueId: string,
  errorMessage: string,
): Promise<void> {
  await db.runAsync(
    `UPDATE sync_queue
     SET status = 'failed', attempts = attempts + 1, last_error = ?
     WHERE id = ?`,
    errorMessage,
    queueId,
  );
}
