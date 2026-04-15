# MVP Behavior Contract

This document defines the expected behavior for stabilization-critical user flows.
Each flow includes minimum acceptance criteria and data integrity expectations.

## 1) Create Course

- User can create a course with:
  - required `name`
  - optional `notes`
- Created course appears in:
  - courses list
  - course detail screen
  - round logging course picker
  - stats course picker

Acceptance criteria:
- Save with a valid name succeeds.
- Save with an empty/whitespace-only name is rejected.
- Reopening the app shows the course persisted.

## 2) Create Tee Set And Configure Holes

- User can add a tee set to a course with hole count `9` or `18`.
- Default holes are created immediately.
- User can edit every hole's par/yardage and save.

Acceptance criteria:
- Tee set save creates exactly `hole_count` rows.
- Hole numbers are continuous from `1..hole_count`.
- Par and yards validation errors are shown before invalid data is persisted.
- Reopening tee editor shows saved values.

## 3) Log Round From Existing Course/Tee

- User must select an existing course, then a tee set belonging to that course.
- User must enter strokes for all holes before save.
- Round save snapshots par/yardage at time of play.

Acceptance criteria:
- Save fails if tee set does not belong to selected course.
- Save fails if strokes count does not match hole count.
- Save fails for out-of-range strokes.
- Successful save creates one round row and one round-hole row per hole.

## 4) View Round History And Detail

- History shows rounds sorted by played date descending (then created date descending).
- User can filter by course.
- User can open round detail from history.

Acceptance criteria:
- Filter always points to an existing course or "All".
- Deleting a round removes it from history and updates related stats.
- Opening detail always loads consistent course, tee set, and holes.

## 5) Deletion Guards

- Course cannot be deleted while rounds exist for that course.
- Tee set cannot be deleted while rounds reference that tee set.

Acceptance criteria:
- Blocked deletes return clear error messages.
- Allowed deletes remove records and related cascades as expected.

## 6) Stats Behavior

- Stats are selected by course.
- Summary metrics include rounds played, average gross, best gross, front/back averages, and by-par averages.
- Hole averages are shown per hole number.

Acceptance criteria:
- Rounds played matches history count for selected course.
- Average/best gross values match manual calculation on sample rounds.
- Front/back averages use 18-hole rounds only.
- Per-hole average uses all rounds for that hole number.

## 7) Startup Reliability

- App initializes DB and migrations before interactive flow starts.

Acceptance criteria:
- App does not hang on startup for a valid DB.
- Migration failures surface a visible error state and stop write flows.
