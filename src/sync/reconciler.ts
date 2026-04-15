type SyncStampedRecord = {
  updatedAt: number;
  syncRevision: number;
  originDeviceId: string | null;
  deletedAt: number | null;
};

export function compareSyncPrecedence(
  local: SyncStampedRecord,
  remote: SyncStampedRecord,
): 'local' | 'remote' {
  if (remote.updatedAt !== local.updatedAt) {
    return remote.updatedAt > local.updatedAt ? 'remote' : 'local';
  }
  if (remote.syncRevision !== local.syncRevision) {
    return remote.syncRevision > local.syncRevision ? 'remote' : 'local';
  }
  const localDevice = local.originDeviceId ?? '';
  const remoteDevice = remote.originDeviceId ?? '';
  return remoteDevice > localDevice ? 'remote' : 'local';
}

export function resolveDeleteWins(
  local: SyncStampedRecord,
  remote: SyncStampedRecord,
): 'local' | 'remote' {
  if (local.deletedAt != null && remote.deletedAt == null) {
    return 'local';
  }
  if (remote.deletedAt != null && local.deletedAt == null) {
    return 'remote';
  }
  return compareSyncPrecedence(local, remote);
}
