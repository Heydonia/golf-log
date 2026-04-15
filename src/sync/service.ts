import { getDatabase } from '@/src/db/client';
import type { CloudSyncAdapter } from '@/src/sync/cloudAdapter';
import { NoopCloudSyncAdapter } from '@/src/sync/cloudAdapter';
import { getSyncFeatureFlags } from '@/src/sync/flags';
import {
  listPendingSyncMutations,
  markSyncMutationFailed,
  markSyncMutationProcessing,
  markSyncMutationSucceeded,
} from '@/src/sync/queueRepo';

type SyncRunResult = {
  attempted: number;
  succeeded: number;
  failed: number;
  skipped: boolean;
};

export async function runUploadSync(
  adapter: CloudSyncAdapter = new NoopCloudSyncAdapter(),
): Promise<SyncRunResult> {
  const flags = getSyncFeatureFlags();
  if (!flags.cloudSyncEnabled || !flags.uploadEnabled) {
    return { attempted: 0, succeeded: 0, failed: 0, skipped: true };
  }

  const db = await getDatabase();
  const queue = await listPendingSyncMutations(db, 100);
  let succeeded = 0;
  let failed = 0;

  for (const item of queue) {
    await markSyncMutationProcessing(db, item.id);
    const result = await adapter.uploadMutation(item);
    if (result.ok) {
      await markSyncMutationSucceeded(db, item.id);
      succeeded += 1;
    } else {
      await markSyncMutationFailed(db, item.id, result.errorMessage ?? 'Upload failed');
      failed += 1;
    }
  }

  return {
    attempted: queue.length,
    succeeded,
    failed,
    skipped: false,
  };
}
