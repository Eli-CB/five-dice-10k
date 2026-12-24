import { eventBetween } from "./feedback";
import { newGame, reducer } from "./game";
import { DEFAULT_RULES } from "./rules";
import {
  DEFAULTS,
  GROUPS,
  cleanSettings,
  describeRules,
  rulesFrom,
} from "./settings";
import {
  bestFor,
  loadBestScores,
  loadSeats,
  loadSettings,
  saveBestScores,
  saveSeats,
  saveSettings,
  withBest,
} from "./storage";

beforeEach(() => window.localStorage.clear());

test("the defaults are valid and play by the usual rules", () => {
  expect(cleanSettings(DEFAULTS)).toEqual(DEFAULTS);
  expect(rulesFrom(DEFAULTS)).toEqual(DEFAULT_RULES);
  expect(describeRules(DEFAULTS)).toEqual([]);
  const keys = GROUPS.flatMap((g) => g.settings.map((s) => s.key));
  expect(new Set(keys).size).toBe(keys.length);
});

test("settings survive a reload, and bad values fall back", () => {
  const mine = { ...DEFAULTS, theme: "green", target: 5000, name: "Eli" };
  saveSettings(mine);
  expect(loadSettings()).toEqual(mine);
  expect(
    cleanSettings({ theme: "plaid", target: 7, chat: "yes", name: 4, x: 1 }),
  ).toEqual(DEFAULTS);
  expect(cleanSettings(null)).toEqual(DEFAULTS);
});

test("best solo games are kept per set of rules, old record included", () => {
  window.localStorage.setItem("five-dice-10k:best-solo-turns", "31");
  const short = { ...DEFAULT_RULES, target: 2500 };
  let scores = loadBestScores();
  expect(bestFor(scores, DEFAULT_RULES)).toBe(31);
  expect(bestFor(scores, short)).toBeNull();
  saveBestScores(withBest(scores, short, 8));
  scores = loadBestScores();
  expect(bestFor(scores, DEFAULT_RULES)).toBe(31);
  expect(bestFor(scores, short)).toBe(8);
  // stealing makes no difference when playing alone
  expect(bestFor(scores, { ...short, steal: "off" })).toBe(8);
});

test("each change in the game gets the right sound", () => {
  const steps = [
    [{ type: "roll", values: [1, 2, 3, 3, 6] }, "roll"],
    [{ type: "tap", index: 0 }, "pick"],
    [{ type: "bank" }, "bank"],
    [{ type: "roll", values: [2, 3, 4, 6, 6] }, "bust"],
    [{ type: "next" }, null],
  ];
  let state = newGame([{ name: "A" }]);
  steps.forEach(([action, sound]) => {
    const after = reducer(state, action);
    expect(eventBetween(state, after)).toBe(sound);
    state = after;
  });
  expect(eventBetween(state, { ...state, phase: "won" })).toBe("win");
  expect(eventBetween(state, newGame([{ name: "A" }]))).toBeNull();
});

test("the last table is remembered, and nonsense is ignored", () => {
  const seats = {
    count: 3,
    names: ["", "Sam", "", ""],
    bots: [false, false, "sarge", "pip"],
  };
  saveSeats(seats);
  expect(loadSeats()).toEqual(seats);
  saveSeats({ ...seats, bots: [false, "hal", "sarge", "pip"] });
  expect(loadSeats().count).toBe(1);
});
