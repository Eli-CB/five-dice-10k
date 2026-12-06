export type DieValue = 1 | 2 | 3 | 4 | 5 | 6;

const FACES: DieValue[] = [1, 2, 3, 4, 5, 6];
const SMALL_STRAIGHT = 250;
const LARGE_STRAIGHT = 500;

type Counts = number[];

function toCounts(dice: readonly number[]): Counts {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const value of dice) counts[value] += 1;
  return counts;
}

function threeOfAKindValue(face: number): number {
  return face === 1 ? 1000 : face * 100;
}

export function ofAKindValue(face: number, count: number): number {
  return threeOfAKindValue(face) * 2 ** (count - 3);
}

function hasRun(counts: Counts, start: number, length: number): boolean {
  for (let face = start; face < start + length; face++) {
    if (counts[face] < 1) return false;
  }
  return true;
}

function without(counts: Counts, faces: Record<number, number>): Counts {
  const next = [...counts];
  for (const [face, n] of Object.entries(faces)) next[Number(face)] -= n;
  return next;
}

function runFaces(start: number, length: number): Record<number, number> {
  const faces: Record<number, number> = {};
  for (let face = start; face < start + length; face++) faces[face] = 1;
  return faces;
}

// Highest score that uses every die in `counts`, or -Infinity if some die cannot score.
function bestUsingAll(counts: Counts): number {
  if (counts.every((n) => n === 0)) return 0;

  let best = -Infinity;
  const consider = (points: number, rest: Counts) => {
    best = Math.max(best, points + bestUsingAll(rest));
  };

  for (const start of [1, 2]) {
    if (hasRun(counts, start, 5)) consider(LARGE_STRAIGHT, without(counts, runFaces(start, 5)));
  }
  for (const start of [1, 2, 3]) {
    if (hasRun(counts, start, 4)) consider(SMALL_STRAIGHT, without(counts, runFaces(start, 4)));
  }
  for (const triple of FACES) {
    if (counts[triple] < 3) continue;
    for (const pair of FACES) {
      if (pair !== triple && counts[pair] >= 2) {
        consider(threeOfAKindValue(triple) + pair * 100, without(counts, { [triple]: 3, [pair]: 2 }));
      }
    }
    for (let n = 3; n <= counts[triple]; n++) {
      consider(ofAKindValue(triple, n), without(counts, { [triple]: n }));
    }
  }
  if (counts[1] > 0) consider(100, without(counts, { 1: 1 }));
  if (counts[5] > 0) consider(50, without(counts, { 5: 1 }));

  return best;
}

/** Score for a set of dice where every die must contribute; 0 if the set is empty or invalid. */
export function scoreSelection(dice: readonly number[]): number {
  if (dice.length === 0) return 0;
  const score = bestUsingAll(toCounts(dice));
  return Number.isFinite(score) ? score : 0;
}

/** Indices of the highest-scoring subset of `dice` (preferring fewer dice on ties). */
export function bestSelection(dice: readonly number[]): number[] {
  let best: number[] = [];
  let bestScore = 0;
  for (let mask = 1; mask < 1 << dice.length; mask++) {
    const indices = dice.map((_, i) => i).filter((i) => mask & (1 << i));
    const score = scoreSelection(indices.map((i) => dice[i]));
    if (score > bestScore || (score === bestScore && score > 0 && indices.length < best.length)) {
      best = indices;
      bestScore = score;
    }
  }
  return best;
}

export function maxScore(dice: readonly number[]): number {
  return scoreSelection(bestSelection(dice).map((i) => dice[i]));
}

export function isFarkle(dice: readonly number[]): boolean {
  return maxScore(dice) === 0;
}
