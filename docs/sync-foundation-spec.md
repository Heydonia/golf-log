# Sync Foundation Spec (Pre-iCloud)

This document defines the minimum data contract required before implementing iCloud sync.

## Goals

- Deterministic cross-device convergence.
- No data loss for offline edits/deletes.
- Conflict outcomes that are explainable and testable.

## Required Schema Additions

Apply to all syncable mutable tables (`courses`, `tee_sets`, `tee_holes`, `rounds`, `round_holes`):

- `updated_at INTEGER NOT NULL` (epoch ms, mutation time)
- `deleted_at INTEGER NULL` (tombstone marker, null means active)
- `origin_device_id TEXT NOT NULL` (first writer identity)
- `sync_revision INTEGER NOT NULL DEFAULT 0` (monotonic local revision bump per row)

Notes:
- Keep existing immutable primary keys (`id`) unchanged.
- `created_at` remains creation audit field only.

## Delete Strategy (Tombstones)

- Replace hard deletes with soft delete (`deleted_at = now`, bump `updated_at`, `sync_revision`).
- Exclude tombstoned rows from normal read queries.
- Physically purge only after retention window and remote-ack horizon is confirmed.

## Conflict Policy

Use deterministic row-level conflict resolution:

1. Higher `updated_at` wins.
2. If tie, higher `sync_revision` wins.
3. If tie, lexicographically higher `origin_device_id` wins.

Domain constraints:
- `round_holes` for a round are treated as one mutation unit.
- If any hole in a round conflicts, resolve all holes for the round by same winner row-set.

## Write Ordering Rules

- Parent-first for creates:
  - `courses` -> `tee_sets` -> `tee_holes`
  - `courses` + `tee_sets` -> `rounds` -> `round_holes`
- Child-first for tombstone cascade safety is not allowed; preserve FK-safe ordering.
- Import pipeline retries deferred children after parent arrival.

## Read Rules

- All repository reads must include `deleted_at IS NULL`.
- Stats queries must ignore tombstones and derive only from active rows.
- Per-hole and per-round aggregates must be computed from canonical rows, not cached derived records.

## Integrity and Migration Requirements

- Migration failure must block app startup (fail-closed behavior).
- Each migration executes in transaction.
- Add upgrade tests from oldest supported schema to latest.

## Pre-Sync Readiness Gates

- Zero integrity violations from audit checks:
  - `PRAGMA integrity_check`
  - `PRAGMA foreign_key_check`
  - tee-set hole shape completeness
  - round hole shape completeness
- P0/P1 QA passes twice (clean DB and populated DB).
- Conflict/tombstone logic has deterministic test fixtures.

## Rollout Plan (High-Level)

1. Add metadata columns + read filters.
2. Convert deletes to tombstones and update repos.
3. Introduce merge/reconcile module with deterministic comparator.
4. Add sync integration only after local reconciliation tests pass.
