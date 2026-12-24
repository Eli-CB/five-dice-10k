import {
  bestOption,
  bustChance,
  scoreSelection,
  scoringOptions,
} from "./rules";

test.each([
  [[1], 100],
  [[5], 50],
  [[1, 5], 150],
  [[2], 0],
  [[2, 2], 0],
  [[1, 1, 1], 1000],
  [[2, 2, 2], 200],
  [[6, 6, 6], 600],
  [[6, 6, 6, 6], 1200],
  [[6, 6, 6, 6, 6], 2400],
  [[1, 1, 1, 1], 2000],
  [[1, 1, 1, 1, 1], 4000],
  [[3, 3, 3, 6, 6], 900],
  [[1, 1, 1, 4, 4], 1400],
  // two loose 1s (200) beat a pair of 1s (100)
  [[2, 2, 2, 1, 1], 400],
  [[1, 2, 3, 4], 250],
  [[6, 5, 4, 3], 250],
  [[1, 2, 3, 4, 5], 500],
  [[2, 3, 4, 5, 6], 500],
  [[1, 1, 2, 3, 4], 350],
  [[2, 3, 4, 5, 5], 300],
  // a die that does not score spoils the selection
  [[1, 3], 0],
  [[1, 2, 2, 2, 3], 0],
  [[], 0],
])("selection %p scores %p", (dice, points) => {
  expect(scoreSelection(dice)).toBe(points);
  expect(scoreSelection([...dice].reverse())).toBe(points);
});

test("README example: 1-3-2-2-2 is worth 300", () => {
  const best = bestOption([1, 3, 2, 2, 2]);
  expect(best.points).toBe(300);
  expect(best.indexes).toEqual([0, 2, 3, 4]);
});

test("a roll with nothing in it has no options", () => {
  expect(scoringOptions([2, 3, 4, 6, 6])).toEqual([]);
  expect(bestOption([2, 3, 4, 6, 6])).toBeNull();
});

test("options that pass the limit are dropped", () => {
  expect(bestOption([1, 5], 50)).toEqual({ indexes: [1], points: 50 });
  expect(bestOption([1], 50)).toBeNull();
});

test("bust chances match counting by hand", () => {
  expect(bustChance(1)).toBeCloseTo(4 / 6); // anything but a 1 or a 5
  expect(bustChance(2)).toBeCloseTo(16 / 36);
  expect(bustChance(1, 50)).toBeCloseTo(5 / 6); // only a 5 fits
});
