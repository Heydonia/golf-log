import type { SyncFeatureFlags } from '@/src/sync/types';

export function getSyncFeatureFlags(): SyncFeatureFlags {
  return {
    cloudSyncEnabled: false,
    uploadEnabled: false,
    inboundEnabled: false,
  };
}
