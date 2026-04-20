import {
  MAX_PAR,
  MAX_PUTTS,
  MAX_STROKES,
  MIN_PAR,
  MIN_PUTTS,
  MIN_STROKES,
} from '@/src/constants/limits';
import type { RoundHoleShotInput } from '@/src/domain/models';

export function assertValidHoleCount(holeCount: number): asserts holeCount is 9 | 18 {
  if (holeCount !== 9 && holeCount !== 18) {
    throw new Error('Hole count must be 9 or 18');
  }
}

export function assertValidPar(par: number, context: string): void {
  if (!Number.isFinite(par) || par < MIN_PAR || par > MAX_PAR) {
    throw new Error(`${context}: par must be between ${MIN_PAR} and ${MAX_PAR}`);
  }
}

export function assertValidStrokes(strokes: number, context: string): void {
  if (!Number.isFinite(strokes) || strokes < MIN_STROKES || strokes > MAX_STROKES) {
    throw new Error(`${context}: strokes must be between ${MIN_STROKES} and ${MAX_STROKES}`);
  }
}

export function assertValidHoleNumber(holeNumber: number, context: string): void {
  if (!Number.isInteger(holeNumber) || holeNumber < 1) {
    throw new Error(`${context}: hole number must be a positive integer`);
  }
}

export function assertValidYards(yards: number | null, context: string): void {
  if (yards == null) return;
  if (!Number.isInteger(yards) || yards < 0 || yards > 900) {
    throw new Error(`${context}: yards must be between 0 and 900`);
  }
}

export function assertValidPutts(putts: number, context: string): void {
  if (!Number.isInteger(putts) || putts < MIN_PUTTS || putts > MAX_PUTTS) {
    throw new Error(`${context}: putts must be between ${MIN_PUTTS} and ${MAX_PUTTS}`);
  }
}

export function assertValidRoundHoleShot(
  parAtPlay: number,
  shot: RoundHoleShotInput,
  context: string,
  options?: { scoresOnly?: boolean },
): void {
  assertValidStrokes(shot.strokes, context);
  const scoresOnly = options?.scoresOnly === true;
  if (scoresOnly) {
    if (shot.gir != null) {
      throw new Error(`${context}: GIR must not be recorded in scores-only mode`);
    }
    if (shot.putts != null) {
      throw new Error(`${context}: putts must not be recorded in scores-only mode`);
    }
    if (shot.fir != null) {
      throw new Error(`${context}: fairway must not be recorded in scores-only mode`);
    }
    return;
  }
  if (shot.gir !== 0 && shot.gir !== 1) {
    throw new Error(`${context}: GIR must be yes or no`);
  }
  if (shot.putts == null) {
    throw new Error(`${context}: putts are required when tracking shot stats`);
  }
  assertValidPutts(shot.putts, context);
  if (parAtPlay === 3) {
    if (shot.fir != null) {
      throw new Error(`${context}: fairway does not apply on par 3`);
    }
  } else {
    if (shot.fir !== 0 && shot.fir !== 1) {
      throw new Error(`${context}: fairway must be yes or no`);
    }
  }
}
