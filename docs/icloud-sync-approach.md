# iCloud Sync Approach Decision

This project will use **CloudKit private database** with a custom sync layer on top of existing SQLite repositories.

## Decision

- Keep SQLite as local source of truth.
- Sync canonical entities only:
  - `courses`
  - `tee_sets`
  - `tee_holes`
  - `rounds`
  - `round_holes`
- Recompute derived stats locally from canonical data after local or inbound sync changes.

## Why

- Current app already has stable UUID IDs, relational constraints, and repository boundaries.
- Switching to Core Data + CloudKit would require a high-risk persistence rewrite.
- iCloud key-value storage is not suitable for relational/domain records.

## Initial rollout scope

- iOS-only, feature-flagged.
- Upload-first flow before full bidirectional reconcile.
- Tombstone deletes and deterministic conflict rules required before broad rollout.
