import type { SyncQueueItem } from '@/src/sync/types';

export type UploadResult = {
  ok: boolean;
  errorMessage?: string;
};

export interface CloudSyncAdapter {
  uploadMutation(item: SyncQueueItem): Promise<UploadResult>;
}

export class NoopCloudSyncAdapter implements CloudSyncAdapter {
  async uploadMutation(): Promise<UploadResult> {
    return { ok: true };
  }
}
