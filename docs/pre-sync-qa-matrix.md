# Pre-Sync Hardening QA Matrix

This matrix is for pressure-testing local data behavior before any iCloud sync work.

## Run Configuration

- Environment A: clean install with empty DB.
- Environment B: existing populated DB with mixed 9/18 rounds.
- Execute each scenario on both environments.
- Record failures in `docs/pre-sync-defect-log.md`.

## P0: Data Integrity and Persistence Reliability

1. DB startup succeeds and app loads tabs normally.
2. DB startup failure path:
   - Simulate migration/init failure in dev and verify startup is blocked with visible error state.
3. Create course with valid name, restart app, verify persistence.
4. Add tee set (9-hole), edit all holes, restart app, verify all values persist.
5. Add tee set (18-hole), edit all holes, restart app, verify all values persist.
6. Log complete round (9-hole), verify history/detail/stats update.
7. Log complete round (18-hole), verify history/detail/stats update.
8. Verify old rounds keep `par_at_play`/`yards_at_play` after tee edits.
9. Attempt invalid hole edits:
   - duplicate hole number payload
   - missing hole number in sequence
   - out-of-range par/yards
   - expect rejection and no partial write.
10. Attempt delete course/tee set with referenced rounds; verify deterministic block.

## P1: Volume and Edge Flows

1. Create 30-50 courses with mixed/similar names.
2. Create duplicate tee set name for one course; verify clear failure message.
3. Add 1-3 tee sets per course and save random hole values.
4. Log 40+ rounds across multiple courses and tee sets.
5. Mix 9-hole and 18-hole rounds and verify front/back metrics only for 18-hole.
6. Start round, partially enter scores, cancel navigation with discard prompt.
7. Start round with no tee set available and verify recovery path.
8. Switch tabs mid-flow, resume, and complete save without corruption.
9. Open detail views, mutate/delete related records elsewhere, verify graceful not-found handling.
10. Apply filters in history, delete selected course, verify filter auto-resets.

## P2: Stats Consistency

1. Hand-calculate expected values for a sample course:
   - rounds played
   - average gross
   - best gross
   - front/back averages
   - per-hole averages
2. Compare app values to hand calculation.
3. Edit tee pars/yards, log new rounds, and verify deterministic stats behavior remains correct.
4. Restart app and confirm stats are unchanged for same dataset.

## Exit Criteria

- All P0 tests pass in both environments.
- P1 has no unresolved integrity or persistence defects.
- P2 hand-calculated stats match app output.
- Defect log has no open blocker severity issues.
