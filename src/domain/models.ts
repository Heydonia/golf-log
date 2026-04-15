export type Course = {
  id: string;
  name: string;
  notes: string | null;
  createdAt: number;
  updatedAt: number;
};

export type TeeSet = {
  id: string;
  courseId: string;
  name: string;
  holeCount: 9 | 18;
  createdAt: number;
  updatedAt: number;
};

export type TeeHole = {
  id: string;
  teeSetId: string;
  holeNumber: number;
  par: number;
  yards: number | null;
};

export type Round = {
  id: string;
  courseId: string;
  teeSetId: string;
  playedAt: number;
  notes: string | null;
  createdAt: number;
};

export type RoundHole = {
  id: string;
  roundId: string;
  holeNumber: number;
  strokes: number;
  parAtPlay: number;
  yardsAtPlay: number | null;
  /** 1 = GIR, 0 = not, null = not recorded (legacy). */
  gir: number | null;
  /** 1 = fairway hit, 0 = miss; null = par 3 / N/A or not recorded. */
  fir: number | null;
  /** null = not recorded (legacy). */
  putts: number | null;
};

/** One hole line when creating a round; aligned with tee hole order. */
export type RoundHoleShotInput = {
  strokes: number;
  gir: 0 | 1;
  fir: 0 | 1 | null;
  putts: number;
};

export type CourseStats = {
  roundsPlayed: number;
  avgGross: number | null;
  bestGross: number | null;
  avgFront9: number | null;
  avgBack9: number | null;
  avgPar3: number | null;
  avgPar4: number | null;
  avgPar5: number | null;
  /** Percent 0–100, one decimal in repo; null if no holes with gir recorded. */
  girPct: number | null;
  /** Percent on holes with fir recorded (par 4/5 when app saves correctly). */
  firPct: number | null;
  /** null if no holes with putts recorded. */
  avgPuttsPerHole: number | null;
};

export type HoleAverage = {
  holeNumber: number;
  parAtPlay: number;
  avgStrokes: number;
  roundsCount: number;
};

export type RoundListItem = Round & {
  courseName: string;
  teeSetName: string;
  gross: number;
  parTotal: number;
};
