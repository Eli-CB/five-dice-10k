// What dice are worth in a run. The combinations are those of the classic
// game, but they can be levelled up, some also add Heat, faces can be wild,
// and labels can add new ways to score.

export const COMBOS = {
  one: { name: "Ones", up: { points: 50 } },
  five: { name: "Fives", up: { points: 50 } },
  triple: { name: "Three of a kind", up: { points: 150 } },
  quad: { name: "Four of a kind", heat: 1, up: { points: 200, heat: 1 } },
  quint: { name: "Five of a kind", heat: 3, up: { points: 400, heat: 1 } },
  house: { name: "Full house", heat: 1, up: { points: 150, heat: 1 } },
  short: { name: "Four in a row", heat: 1, up: { points: 100, heat: 1 } },
  long: { name: "Five in a row", heat: 2, up: { points: 200, heat: 1 } },
};
export const COMBO_IDS = Object.keys(COMBOS);

const tripleValue = (face) => (face === 1 ? 1000 : face * 100);

function basePoints(type, face, pair) {
  switch (type) {
    case "one":
      return 100;
    case "five":
      return 50;
    case "six":
      return 60;
    case "clover":
      return 25;
    case "pair":
      return face * 20;
    case "run":
      return 120;
    case "triple":
      return tripleValue(face);
    case "quad":
      return tripleValue(face) * 2;
    case "quint":
      return tripleValue(face) * 4;
    case "house":
      return tripleValue(face) + pair * 100;
    case "short":
      return 250;
    default:
      return 500;
  }
}

// Points and Heat for one combination at the levels in `cfg`.
export function comboWorth(type, cfg, face = 2, pair = 0) {
  const combo = COMBOS[type];
  const level = (cfg.levels && cfg.levels[type]) || 0;
  const up = combo ? combo.up : {};
  return {
    points: basePoints(type, face, pair) + level * (up.points || 0),
    heat: ((combo && combo.heat) || 0) + level * (up.heat || 0),
  };
}

// The most valuable single combination that uses exactly these dice, or null.
// A die is its number, 0 when wild, -1 when it can't score, or -2 when it
// only scores as a clover.
function wholeCombo(values, clover, cfg) {
  const n = values.length;
  if (values.includes(-1)) return null;
  if (values.includes(-2)) {
    return n === 1 ? { type: "clover", face: 0, points: 25, heat: 0 } : null;
  }
  const plain = values.filter((v) => v > 0);
  const kinds = [...new Set(plain)].sort((a, b) => a - b);
  const found = [];
  const add = (type, face, pair) =>
    found.push({ type, face, pair, ...comboWorth(type, cfg, face, pair) });

  // With nothing but wild dice, ones are the best thing to be.
  if (kinds.length <= 1) {
    const face = kinds[0] || 1;
    if (n === 1) {
      if (face === 1) add("one", 1);
      if (face === 5) add("five", 5);
      if (face === 6 && cfg.sixes) add("six", 6);
      if (clover) add("clover", face);
    }
    if (n === 2 && cfg.pairs) add("pair", kinds[0] || 6);
    if (n === 3) add("triple", face);
    if (n === 4) add("quad", face);
    if (n === 5) add("quint", face);
  }
  if (n === 5 && kinds.length === 2) {
    kinds.forEach((face, i) => {
      const pair = kinds[1 - i];
      const count = (v) => plain.filter((p) => p === v).length;
      if (count(face) <= 3 && count(pair) <= 2) add("house", face, pair);
    });
  }
  // A row: all different and close enough together for the wild dice to fill.
  const inRow =
    kinds.length === plain.length &&
    (kinds.length === 0 || kinds[kinds.length - 1] - kinds[0] < n);
  if (inRow && n === 5) add("long", 0);
  if (inRow && n === 4) add("short", 0);
  if (inRow && n === 3 && cfg.runs) add("run", 0);

  return found.reduce((a, b) => (!a || worth(b) > worth(a) ? b : a), null);
}

// Compares points with Heat when choosing between ways to score.
const worth = ({ points, heat }) => points + heat * 120;

const valueOf = ({ v, ink }, cfg) => {
  if (ink === "soot") return -1;
  if (ink === "wild") return 0;
  if (cfg.ban && cfg.ban.includes(v)) return ink === "clover" ? -2 : -1;
  return v;
};

const cache = new Map();

// Every way to keep dice from this roll, as a list indexed by bit mask. Each
// entry is { points, heat, parts } when all the dice in the mask score, or
// null. Each part is { type, face, pair, points, heat, dice }.
export function waysToKeep(dice, cfg = {}) {
  const values = dice.map((d) => valueOf(d, cfg));
  const clovers = dice.map((d) => d.ink === "clover");
  const key = JSON.stringify([values, clovers, cfg]);
  if (cache.has(key)) return cache.get(key);
  const size = 1 << dice.length;
  const at = (mask) => dice.map((_, i) => i).filter((i) => mask & (1 << i));
  const whole = [null];
  const best = [{ points: 0, heat: 0, parts: [] }];
  for (let mask = 1; mask < size; mask++) {
    const indexes = at(mask);
    const combo = wholeCombo(
      indexes.map((i) => values[i]),
      clovers[indexes[0]],
      cfg,
    );
    whole[mask] = combo && { ...combo, dice: indexes };
    best[mask] = null;
    const low = mask & -mask;
    // Split off every group that holds the lowest die, score the rest.
    for (let part = mask; part; part = (part - 1) & mask) {
      const rest = part & low && whole[part] && best[mask ^ part];
      if (!rest) continue;
      const option = {
        points: whole[part].points + rest.points,
        heat: whole[part].heat + rest.heat,
        parts: [whole[part], ...rest.parts],
      };
      if (!best[mask] || worth(option) > worth(best[mask])) {
        best[mask] = option;
      }
    }
  }
  best[0] = null;
  if (cache.size > 20000) cache.clear();
  cache.set(key, best);
  return best;
}

export const canScore = (dice, cfg) => waysToKeep(dice, cfg).some(Boolean);

const bits = (mask) => {
  let n = 0;
  for (let m = mask; m; m &= m - 1) n++;
  return n;
};

// The mask of the most valuable way to keep; on a tie, the fewest dice.
export function bestMask(dice, cfg) {
  let best = 0;
  waysToKeep(dice, cfg).forEach((way, mask) => {
    if (!way) return;
    const lead = best ? worth(way) - worth(waysToKeep(dice, cfg)[best]) : 1;
    if (lead > 0 || (lead === 0 && bits(mask) < bits(best))) best = mask;
  });
  return best;
}

// Which dice are kept after tapping one. Dice that only score together move
// together, as in the classic game.
export function maskAfterTap(dice, cfg, picked, index) {
  const bit = 1 << index;
  const masks = waysToKeep(dice, cfg)
    .map((way, mask) => (way ? mask : 0))
    .filter(Boolean)
    .sort((a, b) => bits(a) - bits(b));
  if (picked & bit) {
    return masks.filter((m) => !(m & bit) && (m & picked) === m).pop() || 0;
  }
  const withIt = masks.filter((m) => m & bit);
  return withIt.find((m) => (m & picked) === picked) || withIt[0] || picked;
}

const bustCache = new Map();

// Chance that rolling these dice scores nothing.
export function bustChance(dice, cfg = {}) {
  if (dice.length === 0) return 0;
  const sorted = dice
    .map((d) =>
      d.faces
        .map((f) => `${valueOf(f, cfg)}${f.ink === "clover" ? "c" : ""}`)
        .sort(),
    )
    .sort();
  const key = JSON.stringify([sorted, !!cfg.sixes, !!cfg.pairs, !!cfg.runs]);
  if (bustCache.has(key)) return bustCache.get(key);
  // Levels never change whether something scores.
  const rules = { sixes: cfg.sixes, pairs: cfg.pairs, runs: cfg.runs };
  const faceOf = (code) => ({
    v: parseInt(code, 10) || 1,
    ink: code.startsWith("-1")
      ? "soot"
      : code === "0"
        ? "wild"
        : code.endsWith("c")
          ? "clover"
          : null,
  });
  let rolls = [{ faces: [], ways: 1 }];
  sorted.forEach((codes) => {
    const next = new Map();
    rolls.forEach(({ faces, ways }) =>
      codes.forEach((code) => {
        const all = [...faces, code].sort();
        const id = all.join();
        const seen = next.get(id);
        if (seen) seen.ways += ways;
        else next.set(id, { faces: all, ways });
      }),
    );
    rolls = [...next.values()];
  });
  const lost = rolls.reduce(
    (sum, { faces, ways }) =>
      canScore(faces.map(faceOf), rules) ? sum : sum + ways,
    0,
  );
  const chance = lost / 6 ** dice.length;
  if (bustCache.size > 5000) bustCache.clear();
  bustCache.set(key, chance);
  return chance;
}

const COUNTS = ["", "One", "Two", "Three", "Four", "Five"];

export function partName({ type, face }) {
  switch (type) {
    case "one":
      return "A 1";
    case "five":
      return "A 5";
    case "six":
      return "A 6";
    case "clover":
      return "A clover";
    case "pair":
      return `Two ${face}s`;
    case "triple":
    case "quad":
    case "quint":
      return `${COUNTS[["triple", "quad", "quint"].indexOf(type) + 3]} ${face}s`;
    case "run":
      return "Three in a row";
    default:
      return COMBOS[type].name;
  }
}
