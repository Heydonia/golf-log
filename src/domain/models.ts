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
