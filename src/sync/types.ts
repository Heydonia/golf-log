export type SyncEntityType = 'course' | 'tee_set' | 'round';

export type SyncOperation = 'upsert' | 'delete';

export type SyncQueueItem = {
  id: string;
  entityType: SyncEntityType;
  entityId: string;
  operation: SyncOperation;
  syncRevision: number;
  enqueuedAt: number;
  attempts: number;
  status: 'pending' | 'processing' | 'failed';
  lastError: string | null;
};

export type SyncFeatureFlags = {
  cloudSyncEnabled: boolean;
  uploadEnabled: boolean;
  inboundEnabled: boolean;
};
