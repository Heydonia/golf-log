export const MIGRATION_0005_ROUND_HOLE_SHOT_STATS = `
ALTER TABLE round_holes ADD COLUMN gir INTEGER;
ALTER TABLE round_holes ADD COLUMN fir INTEGER;
ALTER TABLE round_holes ADD COLUMN putts INTEGER;

DROP TRIGGER IF EXISTS trg_round_holes_values_insert;
DROP TRIGGER IF EXISTS trg_round_holes_values_update;

CREATE TRIGGER IF NOT EXISTS trg_round_holes_values_insert
BEFORE INSERT ON round_holes
FOR EACH ROW
WHEN NEW.hole_number < 1 OR NEW.strokes < 1 OR NEW.strokes > 15 OR NEW.par_at_play < 3 OR NEW.par_at_play > 6
     OR (NEW.gir IS NOT NULL AND NEW.gir NOT IN (0, 1))
     OR (NEW.fir IS NOT NULL AND NEW.fir NOT IN (0, 1))
     OR (NEW.putts IS NOT NULL AND (NEW.putts < 0 OR NEW.putts > 15))
BEGIN
  SELECT RAISE(ABORT, 'Invalid round_holes values');
END;

CREATE TRIGGER IF NOT EXISTS trg_round_holes_values_update
BEFORE UPDATE ON round_holes
FOR EACH ROW
WHEN NEW.hole_number < 1 OR NEW.strokes < 1 OR NEW.strokes > 15 OR NEW.par_at_play < 3 OR NEW.par_at_play > 6
     OR (NEW.gir IS NOT NULL AND NEW.gir NOT IN (0, 1))
     OR (NEW.fir IS NOT NULL AND NEW.fir NOT IN (0, 1))
     OR (NEW.putts IS NOT NULL AND (NEW.putts < 0 OR NEW.putts > 15))
BEGIN
  SELECT RAISE(ABORT, 'Invalid round_holes values');
END;
`;
