import { MAX_PAR, MAX_STROKES, MIN_PAR, MIN_STROKES } from '@/src/constants/limits';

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
