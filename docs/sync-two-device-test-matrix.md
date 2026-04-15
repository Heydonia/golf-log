# Two-Device Sync Test Matrix

Run all scenarios with two devices signed into same iCloud account once bidirectional sync is enabled.

## Preconditions

- Both devices have sync feature flag enabled.
- Both devices start from same synchronized baseline.

## Matrix

| Case | Device A | Device B | Expected Result |
|---|---|---|---|
| Course edit/edit | Rename course | Rename same course differently | Deterministic winner by `updated_at`, then `sync_revision`, then `origin_device_id` |
| Course edit/delete | Edit course | Delete same course | Delete wins unless edit has strictly newer sync stamp and explicit undelete policy |
| Tee set update vs round log | Update tee holes | Log round using tee set | Round snapshot remains valid (`par_at_play`/`yards_at_play`), no broken relationships |
| Round delete vs stats view | Delete round | View stats/history | Tombstoned round excluded from history/stats after sync settle |
| Offline queue replay | Create/edit entities offline | Stay online | On reconnect, queued mutations upload idempotently with no duplicates |
| Out-of-order pull | Receive older remote mutation late | Receive newer local mutation first | Older mutation does not overwrite newer canonical row |

## Additional Stress

- Kill and relaunch app during sync processing.
- Toggle network while queue is uploading.
- Execute 20+ queued mutations on one device before reconnect.
