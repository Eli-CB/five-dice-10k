import { STYLES, botAction, rollValue } from "./bot";
import { newGame, reducer } from "./game";
import { playOut } from "./playOut.testutil";
import { LEVELS, ROSTER, botById } from "./roster";
import { speech } from "./speech";

const player = (total, bot = "prof") => ({ name: "P", bot, total, turns: 0 });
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

test("bots in games saved before there were characters still play", () => {
  const s = roll(
    { ...ready(0), players: [player(0, true), player(0)] },
    1,
    1,
    2,
    3,
    3,
  );
  expect(botAction(s).type).toBe("pick");
  expect(botById(true).id).toBe("prof");
});

test("one well-played turn is worth exactly one turn, from any distance", () => {
  for (const room of [50, 100, 450, 1000, 3350, 7000, 10000]) {
    expect(rollValue(room, 0, 5, "finish", true)).toBeCloseTo(1, 3);
    expect(rollValue(room, 0, 5, "finish", false)).toBeCloseTo(1, 3);
  }
});

describe("playstyles", () => {
  const offer = (points, dice) => ({ from: "Eve", points, dice, kept: [] });
  const at = (style, points, ...dice) => {
    let s = { ...roll(ready(0), ...dice), turnPoints: points };
    s = reducer(s, botAction(s, style));
    return botAction(s, style).type;
  };

  test("the gambler rolls where the careful one banks", () => {
    expect(at("gambler", 300, 1, 2, 3, 3, 6)).toBe("roll");
    expect(at("careful", 300, 1, 2, 3, 3, 6)).toBe("bank");
  });

  test("the thief steals anything, the careful one nothing", () => {
    expect(botAction(ready(0, offer(50, 1)), "thief").type).toBe("steal");
    expect(botAction(ready(0, offer(5000, 5)), "careful").type).toBe("roll");
  });

  test("the drill sergeant goes by the number of dice left", () => {
    expect(at("drill", 2000, 1, 2, 3, 3, 6)).toBe("roll");
    expect(at("drill", 0, 2, 2, 2, 3, 4)).toBe("bank");
  });

  test("the hoarder banks from 500", () => {
    expect(at("hoarder", 0, 4, 4, 4, 2, 3)).toBe("roll");
    expect(at("hoarder", 0, 6, 6, 6, 2, 3)).toBe("bank");
  });
});

test("every character finishes games and always has something to say", () => {
  const ids = ROSTER.map((b) => b.id);
  for (let g = 0; g < 24; g++) {
    const seats = [0, 1, 3, 6].map((i) => ids[(g + i) % ids.length]);
    playOut(seats, 0, (s) => {
      const said = speech(s);
      if (!said || !said.line) throw new Error(`silent at ${s.phase}`);
    });
  }
});

test("the roster is in order and complete", () => {
  const ratings = ROSTER.map((b) => b.rating);
  expect(ratings).toEqual([...ratings].sort((a, b) => a - b));
  ROSTER.forEach((b) => {
    expect(STYLES[b.style]).toBeDefined();
    expect(LEVELS).toContain(b.level);
    expect(Object.keys(b.lines)).toEqual(Object.keys(ROSTER[0].lines));
  });
});

test("every character finishes games under every mix of house rules", () => {
  const ids = ROSTER.map((b) => b.id);
  let g = 0;
  for (const target of [2500, 5000, 10000]) {
    for (const exact of [true, false]) {
      for (const steal of ["off", "keep", "take"]) {
        for (const opening of [0, 500, 1000]) {
          const rules = { target, exact, steal, opening };
          const seats = [0, 3, 5].map((i) => ids[(g + i) % ids.length]);
          let final;
          playOut(seats, 0, (s) => (final = s), rules);
          const { total } = final.players[final.current];
          if (exact) expect(total).toBe(target);
          else expect(total).toBeGreaterThanOrEqual(target);
          g++;
        }
      }
    }
  }
});
