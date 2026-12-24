import { canRoll, canSteal, newGame, reducer, rollValues } from "./game";
import { TARGET } from "./rules";

const people = (...names) => names.map((name) => ({ name }));
const bank = { type: "bank" };
const next = { type: "next" };

test("300 random games always finish legally", () => {
  for (let g = 0; g < 300; g++) {
    let s = newGame(people("A", "B", "C").slice(0, 1 + (g % 3)));
    let steps = 0;
    const problems = [];
    while (s.phase !== "won") {
      if (++steps > 20000) throw new Error("game never ended");
      const values = rollValues(5);
      if (s.phase === "bust") s = reducer(s, next);
      else if (s.phase === "ready") {
        s = reducer(s, {
          type: canSteal(s) && Math.random() < 0.5 ? "steal" : "roll",
          values,
        });
      } else {
        s = reducer(s, { type: "pickBest" });
        const push = canRoll(s) && Math.random() < 0.4;
        s = reducer(s, push ? { type: "roll", values } : bank);
      }
      // Checked on every step, asserted once per game: expect() is slow here.
      if (
        s.table.length + s.kept.length > 5 ||
        s.players.some((p) => p.total > TARGET || p.total % 50 !== 0)
      ) {
        problems.push(s);
      }
    }
    expect(problems).toEqual([]);
  }
});
