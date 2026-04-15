export const MIGRATION_0002_INTEGRITY_GUARDS = `
CREATE TRIGGER IF NOT EXISTS trg_tee_sets_hole_count_insert
BEFORE INSERT ON tee_sets
FOR EACH ROW
WHEN NEW.hole_count NOT IN (9, 18)
BEGIN
  SELECT RAISE(ABORT, 'tee_sets.hole_count must be 9 or 18');
END;

CREATE TRIGGER IF NOT EXISTS trg_tee_sets_hole_count_update
BEFORE UPDATE OF hole_count ON tee_sets
FOR EACH ROW
WHEN NEW.hole_count NOT IN (9, 18)
BEGIN
  SELECT RAISE(ABORT, 'tee_sets.hole_count must be 9 or 18');
END;

CREATE TRIGGER IF NOT EXISTS trg_tee_holes_values_insert
BEFORE INSERT ON tee_holes
FOR EACH ROW
WHEN NEW.hole_number < 1 OR NEW.par < 3 OR NEW.par > 6 OR (NEW.yards IS NOT NULL AND (NEW.yards < 0 OR NEW.yards > 900))
BEGIN
  SELECT RAISE(ABORT, 'Invalid tee_holes values');
END;

CREATE TRIGGER IF NOT EXISTS trg_tee_holes_values_update
BEFORE UPDATE ON tee_holes
FOR EACH ROW
WHEN NEW.hole_number < 1 OR NEW.par < 3 OR NEW.par > 6 OR (NEW.yards IS NOT NULL AND (NEW.yards < 0 OR NEW.yards > 900))
BEGIN
  SELECT RAISE(ABORT, 'Invalid tee_holes values');
END;

CREATE TRIGGER IF NOT EXISTS trg_round_holes_values_insert
BEFORE INSERT ON round_holes
FOR EACH ROW
WHEN NEW.hole_number < 1 OR NEW.strokes < 1 OR NEW.strokes > 15 OR NEW.par_at_play < 3 OR NEW.par_at_play > 6
BEGIN
  SELECT RAISE(ABORT, 'Invalid round_holes values');
END;

CREATE TRIGGER IF NOT EXISTS trg_round_holes_values_update
BEFORE UPDATE ON round_holes
FOR EACH ROW
WHEN NEW.hole_number < 1 OR NEW.strokes < 1 OR NEW.strokes > 15 OR NEW.par_at_play < 3 OR NEW.par_at_play > 6
BEGIN
  SELECT RAISE(ABORT, 'Invalid round_holes values');
END;

CREATE TRIGGER IF NOT EXISTS trg_rounds_course_tee_match_insert
BEFORE INSERT ON rounds
FOR EACH ROW
WHEN (SELECT course_id FROM tee_sets WHERE id = NEW.tee_set_id) IS NULL
     OR (SELECT course_id FROM tee_sets WHERE id = NEW.tee_set_id) != NEW.course_id
BEGIN
  SELECT RAISE(ABORT, 'Round course_id must match tee_set.course_id');
END;

CREATE TRIGGER IF NOT EXISTS trg_rounds_course_tee_match_update
BEFORE UPDATE OF course_id, tee_set_id ON rounds
FOR EACH ROW
WHEN (SELECT course_id FROM tee_sets WHERE id = NEW.tee_set_id) IS NULL
     OR (SELECT course_id FROM tee_sets WHERE id = NEW.tee_set_id) != NEW.course_id
BEGIN
  SELECT RAISE(ABORT, 'Round course_id must match tee_set.course_id');
END;
`;
