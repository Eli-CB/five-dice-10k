// Pure scoring rules. Nothing in here knows about players, turns or React.

export const TARGET = 10000;
export const DICE_COUNT = 5;

// House rules. A game keeps the ones it was started with.
export const DEFAULT_RULES = {
  target: TARGET,
  exact: true, // land on the target exactly, or reach or pass it
  steal: "keep", // "off", "keep" (banker keeps the points) or "take"
  opening: 0, // points needed in one turn while your score is still 0
};

const tripleValue = (face) => (face === 1 ? 1000 : face * 100);

// Every way a group of dice can score, as { faces, points }.
const COMBOS = buildCombos();

function buildCombos() {
  const combos = [
    { faces: [1], points: 100 },
    { faces: [5], points: 50 },
    { faces: [1, 2, 3, 4], points: 250 },
    { faces: [2, 3, 4, 5], points: 250 },
    { faces: [3, 4, 5, 6], points: 250 },
    { faces: [1, 2, 3, 4, 5], points: 500 },
    { faces: [2, 3, 4, 5, 6], points: 500 },
  ];
  for (let face = 1; face <= 6; face++) {
    const triple = tripleValue(face);
    combos.push({ faces: Array(3).fill(face), points: triple });
    combos.push({ faces: Array(4).fill(face), points: triple * 2 });
    combos.push({ faces: Array(5).fill(face), points: triple * 4 });
    for (let pair = 1; pair <= 6; pair++) {
      if (pair !== face) {
        combos.push({
          faces: [face, face, face, pair, pair],
          points: triple + pair * 100,
        });
      }
    }
  }
  return combos;
}

// Returns what is left after taking `faces` out of `dice`, or null if they
// are not all there.
function without(dice, faces) {
  const rest = [...dice];
  for (const face of faces) {
    const at = rest.indexOf(face);
    if (at === -1) return null;
    rest.splice(at, 1);
  }
  return rest;
}

const scoreCache = new Map();

// Best score for a set of dice where EVERY die has to count.
// Returns 0 when any die would be left over.
export function scoreSelection(dice) {
  const key = [...dice].sort().join("");
  if (!scoreCache.has(key)) scoreCache.set(key, computeScore(dice));
  return scoreCache.get(key);
}

function computeScore(dice) {
  let best = 0;
  for (const { faces, points } of COMBOS) {
    const rest = without(dice, faces);
    if (!rest) continue;
    if (rest.length === 0) {
      best = Math.max(best, points);
    } else {
      const restScore = scoreSelection(rest);
      if (restScore > 0) best = Math.max(best, points + restScore);
    }
  }
  return best;
}

// Every group of dice that could be set aside from this roll without going
// past `limit`, as { indexes, points }.
export function scoringOptions(dice, limit = Infinity) {
  const options = [];
  for (let mask = 1; mask < 1 << dice.length; mask++) {
    const indexes = dice.map((_, i) => i).filter((i) => mask & (1 << i));
    const points = scoreSelection(indexes.map((i) => dice[i]));
    if (points > 0 && points <= limit) options.push({ indexes, points });
  }
  return options;
}

// Highest-scoring option; on a tie, the one that uses the fewest dice.
export function bestOption(dice, limit = Infinity) {
  return scoringOptions(dice, limit).reduce(
    (best, option) =>
      !best ||
      option.points > best.points ||
      (option.points === best.points &&
        option.indexes.length < best.indexes.length)
        ? option
        : best,
    null,
  );
}

// Every distinct roll of `count` dice, as { dice, chance }.
const rollCache = [];
export function distinctRolls(count) {
  if (!rollCache[count]) {
    const seen = new Map();
    const total = 6 ** count;
    for (let n = 0; n < total; n++) {
      const dice = [];
      for (let i = 0, rest = n; i < count; i++, rest = Math.floor(rest / 6)) {
        dice.push((rest % 6) + 1);
      }
      const key = dice.sort().join("");
      if (!seen.has(key)) seen.set(key, { dice, ways: 0 });
      seen.get(key).ways++;
    }
    rollCache[count] = [...seen.values()].map(({ dice, ways }) => ({
      dice,
      chance: ways / total,
    }));
  }
  return rollCache[count];
}

// Chance that a roll of `count` dice has nothing worth up to `limit`.
const bustCache = new Map();
export function bustChance(count, limit = Infinity) {
  const key = `${count}:${limit}`;
  if (!bustCache.has(key)) {
    bustCache.set(
      key,
      distinctRolls(count).reduce(
        (sum, { dice, chance }) =>
          bestOption(dice, limit) ? sum : sum + chance,
        0,
      ),
    );
  }
  return bustCache.get(key);
}
