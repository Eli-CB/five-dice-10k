import {
  canBank,
  canRoll,
  canSteal,
  newGame,
  nextRollCount,
  reducer,
  rollValues,
  usableDice,
} from "./game";
import { DEFAULT_RULES, TARGET } from "./rules";

const people = (...names) => names.map((name) => ({ name }));
const play = (state, ...actions) => actions.reduce(reducer, state);
const roll = (...values) => ({ type: "roll", values });
const steal = (...values) => ({ type: "steal", values });
const pick = (index) => ({ type: "tap", index });
const bank = { type: "bank" };
const next = { type: "next" };

const withTotals = (...totals) => {
  const game = newGame(totals.map((_, i) => ({ name: `P${i + 1}` })));
  game.players.forEach((p, i) => (p.total = totals[i]));
  return game;
};

test("rolls only the dice that were not set aside, and adds up the turn", () => {
  let s = play(newGame(people("A")), roll(1, 2, 3, 3, 6), pick(0));
  expect(nextRollCount(s)).toBe(4);
  s = play(s, roll(5, 2, 2, 3, 6));
  expect(s.table.map((d) => d.value)).toEqual([5, 2, 2, 3]);
  expect(s.turnPoints).toBe(100);
  expect(s.kept).toEqual([1]);
  s = play(s, pick(0), bank);
  expect(s.players[0]).toMatchObject({ total: 150, turns: 1 });
  expect(s.phase).toBe("ready");
});

test("needs a scoring pick before rolling again or banking", () => {
  const s = play(newGame(people("A")), roll(1, 2, 2, 2, 6));
  expect(canRoll(s)).toBe(false);
  expect(canBank(s)).toBe(false);
  expect(reducer(s, bank)).toBe(s);
});

test("dice that cannot score cannot be picked", () => {
  const s = play(newGame(people("A")), roll(1, 2, 2, 2, 6));
  expect([...usableDice(s)].sort()).toEqual([0, 1, 2, 3]);
  expect(reducer(s, pick(4))).toBe(s);
});

test("a roll worth nothing busts, loses the turn and passes on", () => {
  let s = play(newGame(people("A", "B")), roll(1, 2, 3, 3, 6), pick(0));
  s = play(s, roll(2, 3, 4, 6));
  expect(s.phase).toBe("bust");
  expect(s.lost).toBe(100);
  s = play(s, next);
  expect(s.players[0]).toMatchObject({ total: 0, turns: 1 });
  expect(s.current).toBe(1);
  expect(canSteal(s)).toBe(false);
});

test("scoring with all five dice gives five fresh dice", () => {
  let s = play(newGame(people("A")), roll(1, 2, 3, 4, 5), { type: "pickBest" });
  expect(nextRollCount(s)).toBe(5);
  s = play(s, roll(1, 1, 2, 3, 3));
  expect(s.table).toHaveLength(5);
  expect(s.kept).toEqual([]);
  expect(s.turnPoints).toBe(500);
});

test("the next player can steal the banked points and leftover dice", () => {
  let s = play(
    newGame(people("A", "B")),
    roll(1, 1, 3, 4, 6),
    pick(0),
    pick(1),
    bank,
  );
  expect(s.offer).toMatchObject({ from: "A", points: 200, dice: 3 });
  const stolen = play(s, steal(5, 2, 2, 1, 1));
  expect(stolen.table).toHaveLength(3);
  const banked = play(stolen, pick(0), bank);
  expect(banked.players.map((p) => p.total)).toEqual([200, 250]);
  // turning the offer down starts from zero with five dice
  const fresh = play(s, roll(5, 2, 2, 3, 3));
  expect(fresh.table).toHaveLength(5);
  expect(fresh.turnPoints).toBe(0);
  expect(fresh.offer).toBeNull();
  // busting a steal gains nothing and leaves the first player's points alone
  const bust = play(s, steal(2, 3, 4), next);
  expect(bust.players.map((p) => p.total)).toEqual([200, 0]);
});

test("there is nothing to steal when playing solo", () => {
  const s = play(newGame(people("A")), roll(1, 2, 3, 3, 6), pick(0), bank);
  expect(canSteal(s)).toBe(false);
});

test("no steal when it would leave no room under 10,000", () => {
  const actions = [roll(1, 2, 3, 3, 6), pick(0), bank];
  expect(canSteal(play(withTotals(0, 9900), ...actions))).toBe(false);
  expect(canSteal(play(withTotals(0, 9850), ...actions))).toBe(true);
});

test("landing on exactly 10,000 wins", () => {
  let s = play(withTotals(9900), roll(1, 5, 2, 3, 3), pick(0));
  expect(canRoll(s)).toBe(false);
  s = play(s, bank);
  expect(s.phase).toBe("won");
  expect(s.players[0].total).toBe(TARGET);
});

test("cannot pass 10,000; a roll that only overshoots is a bust", () => {
  const s = play(withTotals(9950), roll(1, 5, 2, 3, 3));
  expect(s.phase).toBe("choose");
  expect([...usableDice(s)]).toEqual([1]);
  expect(play(withTotals(9950), roll(1, 1, 2, 3, 3)).phase).toBe("bust");
});

describe("house rules", () => {
  const start = (rules, ...totals) => ({
    ...withTotals(...totals),
    rules: { ...DEFAULT_RULES, ...rules },
  });
  const bankOne = [roll(1, 2, 3, 3, 6), pick(0), bank];

  test("a shorter target ends the game sooner", () => {
    const s = play(start({ target: 2500 }, 2400), ...bankOne);
    expect(s.phase).toBe("won");
  });

  test("without the exact finish, passing the target wins", () => {
    const s = play(start({ exact: false }, 9950), roll(1, 2, 3, 3, 6), pick(0));
    expect(canRoll(s)).toBe(false);
    expect(play(s, bank)).toMatchObject({
      phase: "won",
      players: [{ total: 10050 }],
    });
  });

  test("stealing can be switched off", () => {
    expect(canSteal(play(start({ steal: "off" }, 0, 0), ...bankOne))).toBe(
      false,
    );
  });

  test("a steal takes the points once it is banked, and only then", () => {
    const s = play(start({ steal: "take" }, 500, 0), ...bankOne);
    expect(s.players[0].total).toBe(600);
    const banked = play(s, steal(5, 2, 3, 3, 1), pick(0), bank);
    expect(banked.players.map((p) => p.total)).toEqual([500, 150]);
    const bust = play(s, steal(2, 3, 4, 6), next);
    expect(bust.players.map((p) => p.total)).toEqual([600, 0]);
  });

  test("the opening score has to be made in one turn, once", () => {
    const rules = { opening: 500 };
    let s = play(start(rules, 0), roll(1, 2, 3, 3, 6), pick(0));
    expect(canBank(s)).toBe(false);
    expect(canRoll(s)).toBe(true);
    s = play(s, roll(4, 4, 4, 6), pick(0), pick(1), pick(2));
    expect(canBank(s)).toBe(true);
    expect(canBank(play(start(rules, 50), roll(1, 2, 3, 3, 6), pick(0)))).toBe(
      true,
    );
  });
});

describe("tapping dice", () => {
  const picked = (s) => s.table.map((d, i) => (d.picked ? i : "")).join("");
  const after = (dice, ...taps) =>
    picked(play(newGame(people("A")), roll(...dice), ...taps.map(pick)));

  test("dice that only score together are picked and dropped together", () => {
    expect(after([1, 2, 2, 2, 6], 2)).toBe("123");
    expect(after([1, 2, 2, 2, 6], 2, 0)).toBe("0123");
    expect(after([1, 2, 2, 2, 6], 2, 0, 3)).toBe("0");
    expect(after([2, 3, 4, 5, 2], 1)).toBe("0123");
  });

  test("four of a kind can be cut back to three, but not to two", () => {
    expect(after([4, 4, 4, 4, 6], 0)).toMatch(/^0..$/);
    expect(after([4, 4, 4, 4, 6], 0, 3)).toBe("0123");
    expect(after([4, 4, 4, 4, 6], 0, 3, 1)).toBe("023");
  });

  test("a die without room to join starts a new pick", () => {
    const s = play(withTotals(9900), roll(1, 5, 5, 3, 3), pick(0), pick(1));
    expect(picked(s)).toBe("1");
  });

  test("whatever is tapped, the pick is empty or scores", () => {
    for (let n = 0; n < 400; n++) {
      let s = play(newGame(people("A")), roll(...rollValues(5)));
      for (let t = 0; t < 6 && s.phase === "choose"; t++) {
        s = play(s, pick(Math.floor(Math.random() * 5)));
        if (picked(s) !== "" && !canBank(s)) throw new Error(picked(s));
      }
    }
  });
});
