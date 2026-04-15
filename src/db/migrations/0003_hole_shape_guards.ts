export const MIGRATION_0003_HOLE_SHAPE_GUARDS = `
CREATE TRIGGER IF NOT EXISTS trg_tee_holes_number_within_hole_count_insert
BEFORE INSERT ON tee_holes
FOR EACH ROW
WHEN NEW.hole_number > (
  SELECT hole_count
  FROM tee_sets
  WHERE id = NEW.tee_set_id
)
BEGIN
  SELECT RAISE(ABORT, 'tee_holes.hole_number exceeds tee_sets.hole_count');
END;

CREATE TRIGGER IF NOT EXISTS trg_tee_holes_number_within_hole_count_update
BEFORE UPDATE OF tee_set_id, hole_number ON tee_holes
FOR EACH ROW
WHEN NEW.hole_number > (
  SELECT hole_count
  FROM tee_sets
  WHERE id = NEW.tee_set_id
)
BEGIN
  SELECT RAISE(ABORT, 'tee_holes.hole_number exceeds tee_sets.hole_count');
END;

CREATE TRIGGER IF NOT EXISTS trg_round_holes_number_within_hole_count_insert
BEFORE INSERT ON round_holes
FOR EACH ROW
WHEN NEW.hole_number > (
  SELECT ts.hole_count
  FROM rounds r
  JOIN tee_sets ts ON ts.id = r.tee_set_id
  WHERE r.id = NEW.round_id
)
BEGIN
  SELECT RAISE(ABORT, 'round_holes.hole_number exceeds round tee_set.hole_count');
END;

CREATE TRIGGER IF NOT EXISTS trg_round_holes_number_within_hole_count_update
BEFORE UPDATE OF round_id, hole_number ON round_holes
FOR EACH ROW
WHEN NEW.hole_number > (
  SELECT ts.hole_count
  FROM rounds r
  JOIN tee_sets ts ON ts.id = r.tee_set_id
  WHERE r.id = NEW.round_id
)
BEGIN
  SELECT RAISE(ABORT, 'round_holes.hole_number exceeds round tee_set.hole_count');
END;
`;
