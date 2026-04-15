# Manual QA Checklist (Stabilization)

Use this checklist after each fix batch. Mark Pass/Fail and capture notes for failures.

## Environment Setup

- Fresh install/build launches without startup hang.
- Existing dataset build launches and all tabs open.

## P0 Core Flows

### 1) Create Course

- Create course with name only.
- Create course with name + notes.
- Verify new course appears in Courses list, Round wizard step 1, and Stats course chips.

### 2) Add Tee Set + Edit Holes

- Add 9-hole tee set to a course.
- Add 18-hole tee set to a course.
- Edit all hole pars and sample yards, save, reopen, and verify persistence.
- Attempt duplicate tee set name for same course and verify user-visible error.

### 3) Log Round

- Start round from Home and from History `+`.
- Select course and tee set, set date/notes, enter all scores, save successfully.
- Confirm totals on round detail equal manual sum of entered strokes/par.
- In round wizard step 2, when no tee set exists, use "Open selected course" recovery path.

### 4) History

- Verify saved round appears in History with correct date, course, tee, and gross/par.
- Filter by course chip and verify list scopes correctly.
- Delete round from detail and verify History updates immediately.
- If filtered course disappears, verify filter resets to All.

### 5) Stats

- Select course and confirm rounds count matches History count.
- Confirm average/best gross matches hand calculation.
- Confirm front/back metrics only use 18-hole rounds.
- Confirm per-hole averages render one row per hole number.

## P1 Validation/Integrity Cases

- Reject invalid strokes (<1, >15, non-numeric).
- Reject invalid hole edit values (par out of range, yards out of range).
- Prevent delete of course with linked rounds.
- Prevent delete of tee set with linked rounds.
- Edit tee pars, log new round, verify older round detail still shows historical par snapshot.

## Stabilization Exit

- All P0 tests pass on a clean install.
- All P0 tests pass on existing dataset.
- All P1 tests pass or have documented non-blocking exceptions.
- Run the full list twice consecutively without regression.