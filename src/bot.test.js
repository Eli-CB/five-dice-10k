import { botAction, rollValue } from "./bot";
import { canRoll, canSteal, newGame, reducer, rollValues } from "./game";

const player = (total, bot = true) => ({ name: "P", bot, total, turns: 0 });
const ready = (total, offer = null) => ({
  ...newGame([{ name: "Bot", bot: true }, { name: "Eve" }]),
  players: [player(total), player(0, false)],
  offer,
});
const roll = (state, ...values) => reducer(state, { type: "roll", values });
const act = (state) => reducer(state, botAction(state));

test("odds of a single die match a sum by hand", () => {
  // Needs 50 and only a 5 counts: 1 in 6 of 50 plus the 500 win bonus.
  expect(rollValue(50, 0, 1)).toBeCloseTo(550 / 6);
});

test("banks a big turn instead of risking it on one die", () => {
  let s = { ...roll(ready(0), 6, 6, 6, 6, 2), turnPoints: 1000 };
  s = act(s);
  expect(s.table.map((d) => d.picked)).toEqual([true, true, true, true, false]);
  expect(botAction(s)).toEqual({ type: "bank" });
});

test("rolls again when all five dice score", () => {
  const s = act(roll(ready(0), 1, 2, 3, 4, 5));
  expect(s.table.every((d) => d.picked)).toBe(true);
  expect(botAction(s)).toEqual({ type: "roll" });
});

test("takes exactly 10,000 when it can", () => {
  let s = act(roll(ready(9900), 1, 5, 2, 3, 3));
  expect(botAction(s)).toEqual({ type: "bank" });
  s = act(s);
  expect(s.phase).toBe("won");
});

test("steals a rich roll, leaves a poor one", () => {
  const offer = (points, dice) => ({ from: "Eve", points, dice, kept: [] });
  expect(botAction(ready(0, offer(2000, 4))).type).toBe("steal");
  expect(botAction(ready(0, offer(50, 1))).type).toBe("roll");
});

test("moves on after a bust and stops when the game is won", () => {
  expect(botAction(roll(ready(0), 2, 3, 4, 6, 6))).toEqual({ type: "next" });
  expect(botAction({ ...ready(10000), phase: "won" })).toBeNull();
});

test("beats a player who always takes the top score and banks at 300", () => {
  const simple = (s) => {
    if (s.phase === "ready") return { type: canSteal(s) ? "steal" : "roll" };
    if (s.phase === "bust") return { type: "next" };
    if (!s.table.some((d) => d.picked)) return { type: "pickBest" };
    const banked = reducer(s, { type: "bank" });
    const gain = banked.players[s.current].total - s.players[s.current].total;
    return { type: gain < 300 && canRoll(s) ? "roll" : "bank" };
  };
  const games = 300;
  let wins = 0;
  for (let g = 0; g < games; g++) {
    let s = newGame([{ name: "A", bot: true }, { name: "B" }]);
    s.current = g % 2;
    let steps = 0;
    while (s.phase !== "won") {
      if (++steps > 20000) throw new Error("game never ended");
      const action = s.players[s.current].bot ? botAction(s) : simple(s);
      const next = reducer(s, { ...action, values: rollValues(5) });
      // every action the bot picks has to be a legal one
      if (next === s) throw new Error(`ignored: ${JSON.stringify(action)}`);
      s = next;
    }
    if (s.current === 0) wins++;
  }
  expect(wins / games).toBeGreaterThan(0.5);
});
