import { scoreSelection } from "../rules";
import { DICE, plainDie } from "./dice";
import {
  COMBO_IDS,
  bestMask,
  bustChance,
  canScore,
  comboWorth,
  maskAfterTap,
  waysToKeep,
} from "./scoring";

const dice = (...values) =>
  values.map((v) =>
    typeof v === "number"
      ? { v, ink: null }
      : { v: Number(v.slice(1)) || 1, ink: INK[v[0]] },
  );
const INK = { w: "wild", s: "soot", c: "clover" };
const all = (list) => (1 << list.length) - 1;
const whole = (list, cfg) => waysToKeep(list, cfg)[all(list)];

function* rolls(n) {
  if (n === 0) yield [];
  else {
    for (const rest of rolls(n - 1)) {
      for (let v = 1; v <= 6; v++) yield [...rest, v];
    }
  }
}

test("the same dice score as in the classic game", () => {
  const wrong = [];
  for (let n = 1; n <= 5; n++) {
    for (const roll of rolls(n)) {
      const way = whole(dice(...roll));
      const classic = scoreSelection(roll);
      // Heat can make another split better, but never one that isn't there.
      const scores = classic > 0;
      if (!!way !== scores) wrong.push(roll);
      if (way && way.points > classic) wrong.push(roll);
    }
  }
  expect(wrong).toEqual([]);
});

test("every die of a way is in exactly one of its parts", () => {
  const list = dice(1, 1, 5, 5, 5);
  waysToKeep(list).forEach((way, mask) => {
    if (!way) return;
    const used = way.parts.flatMap((p) => p.dice).sort();
    expect(used).toEqual(list.map((_, i) => i).filter((i) => mask & (1 << i)));
  });
});

test("wild dice become whatever is best", () => {
  expect(whole(dice("w")).points).toBe(100);
  expect(whole(dice(6, 6, "w"))).toMatchObject({ points: 600 });
  expect(whole(dice(2, 3, "w", 5)).parts[0].type).toBe("short");
  expect(whole(dice(1, 2, "w", 4, "w")).parts[0].type).toBe("long");
  expect(whole(dice(4, 4, 4, 4, "w")).parts[0].type).toBe("quint");
  expect(whole(dice(1, 1, 3, 3, "w")).parts[0]).toMatchObject({
    type: "house",
    face: 1,
    pair: 3,
  });
});

test("soot never scores and clovers always do", () => {
  expect(canScore(dice("s1", "s5"))).toBe(false);
  expect(whole(dice("s1", 1))).toBe(null);
  expect(whole(dice("c4")).points).toBe(25);
  expect(whole(dice("c1")).points).toBe(100);
  // A clover still joins in with the others.
  expect(whole(dice("c4", 4, 4)).points).toBe(400);
});

test("a banned number scores nothing, except on a clover", () => {
  const cfg = { ban: [1] };
  expect(canScore(dice(1, 1, 1), cfg)).toBe(false);
  expect(whole(dice("c1"), cfg).points).toBe(25);
  expect(whole(dice(1, 2, 3, 4), cfg)).toBe(null);
  expect(whole(dice(5), cfg).points).toBe(50);
});

test("labels open up new ways to score", () => {
  expect(canScore(dice(6))).toBe(false);
  expect(whole(dice(6), { sixes: true }).points).toBe(60);
  expect(canScore(dice(4, 4))).toBe(false);
  expect(whole(dice(4, 4), { pairs: true }).points).toBe(80);
  expect(canScore(dice(2, 3, 4))).toBe(false);
  expect(whole(dice(2, 3, 4), { runs: true }).points).toBe(120);
});

test("every level is worth more than the last", () => {
  COMBO_IDS.forEach((id) => {
    const at = (n) => comboWorth(id, { levels: { [id]: n } });
    expect(at(1).points).toBeGreaterThan(at(0).points);
    expect(at(1).heat).toBeGreaterThanOrEqual(at(0).heat);
  });
  const levels = { triple: 2 };
  expect(whole(dice(2, 2, 2), { levels }).points).toBe(500);
});

test("picks the best dice, and no more than needed", () => {
  expect(bestMask(dice(2, 2, 2, 1, 6))).toBe(0b01111);
  expect(bestMask(dice(2, 3, 4, 6, 6))).toBe(0);
  expect(bestMask(dice(3, 5, 4))).toBe(0b010);
});

test("dice that only score together are tapped together", () => {
  const list = dice(2, 2, 2, 1, 4);
  expect(maskAfterTap(list, {}, 0, 0)).toBe(0b00111);
  expect(maskAfterTap(list, {}, 0b00111, 3)).toBe(0b01111);
  expect(maskAfterTap(list, {}, 0b01111, 1)).toBe(0b01000);
  expect(maskAfterTap(list, {}, 0b01000, 4)).toBe(0b01000);
});

test("whatever is tapped, the pick always scores", () => {
  const wrong = [];
  for (const roll of rolls(5)) {
    if (roll.some((v, i) => i && v < roll[i - 1])) continue;
    const list = dice(...roll);
    const ways = waysToKeep(list);
    let picked = 0;
    for (const i of [0, 3, 1, 4, 2, 0, 3]) {
      picked = maskAfterTap(list, {}, picked, i);
      if (picked && !ways[picked]) wrong.push(roll);
    }
  }
  expect(wrong).toEqual([]);
});

test("works out the chance of a bust", () => {
  const plain = (n) => Array.from({ length: n }, plainDie);
  expect(bustChance(plain(1))).toBeCloseTo(4 / 6);
  expect(bustChance(plain(2))).toBeCloseTo(16 / 36);
  // Counted one by one.
  [3, 4, 5].forEach((n) => {
    const lost = [...rolls(n)].filter((r) => !canScore(dice(...r))).length;
    expect(bustChance(plain(n))).toBeCloseTo(lost / 6 ** n);
  });
  expect(bustChance([DICE.odd()])).toBeCloseTo(2 / 6);
  expect(bustChance([DICE.lucky()])).toBeCloseTo(2 / 6);
  expect(bustChance([DICE.joker()])).toBeCloseTo(3 / 6);
  expect(bustChance([plainDie()], { ban: [5] })).toBeCloseTo(5 / 6);
  expect(bustChance([plainDie()], { sixes: true })).toBeCloseTo(3 / 6);
});
