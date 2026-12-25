import { autoRun } from "./autoplay.testutil";
import { BOXES, MAX_WIND } from "./boxes";
import { DICE, INKS, plainDie } from "./dice";
import { ACTS } from "./enemies";
import { EVENTS, EVENT_IDS, eventExtras, optionCard } from "./events";
import { LABELS, LABEL_IDS, LABEL_SPACES } from "./labels";
import { ROWS, makeMap, reachable } from "./map";
import {
  addLabel,
  applyCard,
  cardProblem,
  cardText,
  priceOf,
  randomLabels,
  stockShop,
  targetOf,
} from "./offers";
import { SKIP_BONUS, newRun, runReducer } from "./run";

const start = (options) => newRun({ box: "original", seed: 7, ...options });
const go = (s, ...actions) => actions.reduce(runReducer, s);

const freeze = (value) => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
};

// What must be true at every moment of every run.
function problemsWith(s) {
  const wrong = [];
  const check = (ok, what) => ok || wrong.push(`${what} in ${s.phase}`);
  check(s.hp <= s.maxHp && (s.hp > 0 || s.phase === "lost"), `health ${s.hp}`);
  check(Number.isInteger(s.coins) && s.coins >= 0, `coins ${s.coins}`);
  check(s.dice.length === 5, "five dice");
  check(
    s.dice.every((d) => d.faces.length === 6 && d.faces.every(goodFace)),
    "faces",
  );
  check(s.labels.length <= LABEL_SPACES, "too many labels");
  check(new Set(s.labels.map((l) => l.id)).size === s.labels.length, "twins");
  check(s.matches.length <= s.matchSpaces, "too many matches");
  if (s.phase === "fight") {
    const { fight } = s;
    const { points, heat, block, enemy } = fight;
    check([points, heat, block].every(Number.isFinite), "numbers");
    check(heat >= 1 && block >= 0, "Heat and block");
    check(enemy.hp > 0 && enemy.hp <= enemy.max, `enemy at ${enemy.hp}`);
    check(["ready", "choose", "bust"].includes(fight.phase), fight.phase);
    check(fight.turnDice.length >= 2, "dice to roll");
  }
  return wrong;
}
const goodFace = ({ v, ink }) =>
  v >= 1 && v <= 6 && (!ink || ink === "soot" || !!INKS[ink]);

test("the same seed is the same run", () => {
  expect(start()).toEqual(start());
  const paths = [1, 1, 2].map((seed) => {
    const end = autoRun({ box: "original", seed });
    return JSON.stringify([end.beaten, end.stats, end.labels]);
  });
  expect(paths[0]).toBe(paths[1]);
  expect(paths[0]).not.toBe(paths[2]);
});

test.each(BOXES.map((b) => b.id))("whole runs work out with box %s", (box) => {
  const wrong = [];
  const ends = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const wind = seed % (MAX_WIND + 1);
    const end = autoRun({ box, wind, seed }, (s) => {
      wrong.push(...problemsWith(s));
    });
    ends.add(end.phase);
  }
  expect(wrong).toEqual([]);
  ends.forEach((phase) => expect(["won", "lost"]).toContain(phase));
});

// Presses anything, allowed or not. Nothing should break, and the state that
// goes in must never be changed.
test("random actions never break a run", () => {
  const wrong = [];
  let steps = 0;
  const any = (n) => Math.floor(Math.random() * n);
  const target = () => ({ die: any(6), face: any(7) });
  const one = (list) => list[any(list.length)];
  const actions = [
    (s) => ({ type: "travel", id: one(reachable(s)).id }),
    () => ({ type: "roll" }),
    () => ({ type: "best" }),
    () => ({ type: "bank" }),
    () => ({ type: "bust" }),
    () => ({ type: "tap", index: any(6) }),
    () => ({ type: "match", i: any(4), index: any(6) }),
    () => ({ type: "move", i: any(6), by: one([-1, 1]) }),
    () => ({ type: "takeCard", i: any(4), target: target() }),
    () => ({ type: "takeLabel", i: any(4) }),
    () => ({ type: "leaveReward" }),
    () => ({
      type: "buy",
      shelf: one(["labels", "cards", "matches", "nothing"]),
      i: any(4),
      target: target(),
    }),
    () => ({ type: "scrub", target: target() }),
    () => ({ type: "restock" }),
    () => ({ type: "leave" }),
    () => ({
      type: "rest",
      choice: one(["heal", "practise", "whittle", "dance"]),
      combo: one(["long", "nonsense"]),
      v: any(8),
      target: target(),
    }),
    () => ({ type: "choose", i: any(4), target: target() }),
    () => ({ type: "eventDone" }),
    () => ({ type: "keepGoing" }),
    () => (any(8) ? { type: "roll" } : { type: "sell", i: any(5) }),
    () => (any(8) ? { type: "best" } : { type: "dropMatch", i: any(4) }),
    () => ({ type: "nonsense" }),
  ];
  for (let seed = 1; seed <= 40; seed++) {
    // Plenty of health, to get somewhere.
    let s = { ...start({ seed }), hp: 900, maxHp: 900 };
    for (let i = 0; i < 700 && s.phase !== "lost"; i++) {
      freeze(s);
      const action = one(actions)(
        s.phase === "map" ? s : { ...s, path: [] }, // any stop at all
      );
      s = runReducer(s, action);
      steps++;
      wrong.push(...problemsWith(s));
    }
  }
  expect(steps).toBeGreaterThan(5000);
  expect(wrong).toEqual([]);
});

describe("the map", () => {
  const s = { rng: 3 };
  const maps = Array.from({ length: 100 }, () => makeMap(s, ["queen"]));

  test("every way in leads to the boss, and every stop can be reached", () => {
    maps.forEach((map) => {
      const reached = new Set();
      const stuck = [];
      const walk = (n) => {
        if (reached.has(n.id)) return;
        reached.add(n.id);
        if (n.type !== "boss" && n.next.length === 0) stuck.push(n);
        reachable({ map, path: [n.id] }).forEach(walk);
      };
      reachable({ map, path: [] }).forEach(walk);
      expect(stuck).toEqual([]);
      expect(reached.size).toBe(map.nodes.length);
      expect(reached.has("boss")).toBe(true);
    });
  });

  test("paths never cross", () => {
    maps.forEach(({ nodes }) => {
      const steps = nodes
        .filter((n) => n.row < ROWS - 1)
        .flatMap((n) => n.next.map((id) => [n.row, n.col, +id.split("-")[1]]));
      const crossed = steps.some(([row, from, to]) =>
        steps.some(([r, f, t]) => r === row && f < from && t > to),
      );
      expect(crossed).toBe(false);
    });
  });

  test("starts with a fight and rests before the boss", () => {
    maps.forEach(({ nodes }) => {
      const at = (row) => nodes.filter((n) => n.row === row);
      expect(at(0).every((n) => n.type === "fight")).toBe(true);
      expect(at(ROWS - 1).every((n) => n.type === "rest")).toBe(true);
    });
  });
});

describe("cards", () => {
  const at = { die: 0, face: 5 };

  test("ink, carving and new dice change your dice", () => {
    const s = start();
    expect(applyCard(s, { kind: "ink", ink: "gold" }, at)).toBe(true);
    expect(s.dice[0].faces[5]).toEqual({ v: 6, ink: "gold" });
    applyCard(s, { kind: "carve", v: 1 }, at);
    expect(s.dice[0].faces[5]).toEqual({ v: 1, ink: "gold" });
    applyCard(s, { kind: "scrub" }, at);
    expect(s.dice[0].faces[5]).toEqual({ v: 1, ink: null });
    applyCard(s, { kind: "die", die: DICE.odd() }, { die: 4 });
    expect(s.dice[4].name).toBe("Odd die");
    expect(s.dice[1]).toEqual(plainDie());
  });

  test("need somewhere to go", () => {
    const s = start();
    expect(applyCard(s, { kind: "ink", ink: "gold" })).toBe(false);
    expect(
      applyCard(s, { kind: "ink", ink: "gold" }, { die: 9, face: 0 }),
    ).toBe(false);
    LABEL_IDS.slice(0, LABEL_SPACES).forEach((id) => addLabel(s, id));
    const extra = { kind: "label", id: LABEL_IDS[LABEL_SPACES] };
    expect(cardProblem(s, extra)).toMatch(/no room/i);
    expect(applyCard(s, extra)).toBe(false);
  });

  test("everything for sale can be described and has a price", () => {
    for (let seed = 1; seed < 60; seed++) {
      const s = start({ seed });
      const { labels, cards, matches } = stockShop(s);
      [...labels, ...cards, ...matches].forEach((item) => {
        const { type, name, text } = cardText(s, item);
        expect(type && name && text).toBeTruthy();
        expect(priceOf(s, item)).toBeGreaterThan(0);
        expect(["face", "die", null]).toContain(targetOf(item));
      });
    }
  });

  test("labels you already have aren't offered", () => {
    const s = start();
    LABEL_IDS.slice(0, 5).forEach((id) => addLabel(s, id));
    for (let i = 0; i < 100; i++) {
      const offered = randomLabels(s, 3, "boss");
      expect(new Set(offered).size).toBe(3);
      offered.forEach((id) => {
        expect(LABELS[id]).toBeTruthy();
        expect(s.labels.some((l) => l.id === id)).toBe(false);
      });
    }
  });
});

describe("stops", () => {
  test("shopping", () => {
    const s = { ...start(), phase: "shop", coins: 50 };
    s.shop = stockShop(s);
    const price = priceOf(s, s.shop.labels[0]);
    const buy = { type: "buy", shelf: "labels", i: 0 };
    const after = go(s, buy);
    expect(after.coins).toBe(50 - price);
    expect(after.labels[0].id).toBe(s.shop.labels[0].id);
    expect(go(after, buy)).toBe(after);
    const poor = { ...s, coins: price - 1 };
    expect(go(poor, buy)).toBe(poor);
    expect(go(after, { type: "leave" }).phase).toBe("map");
  });

  test("resting", () => {
    const s = { ...start(), phase: "rest", hp: 10 };
    expect(go(s, { type: "rest", choice: "heal" })).toMatchObject({
      hp: 31,
      phase: "map",
    });
    const level = { type: "rest", choice: "practise", combo: "triple" };
    expect(go(s, level).levels.triple).toBe(1);
  });

  test("every choice of every event works", () => {
    EVENT_IDS.forEach((id) =>
      EVENTS[id].options.forEach((option, i) => {
        for (let seed = 1; seed < 12; seed++) {
          const s = { ...start({ seed }), phase: "event", coins: 30, hp: 40 };
          addLabel(s, "aces");
          s.event = { id, result: null, ...eventExtras(s, id) };
          if (option.can && !option.can(s)) continue;
          const card = optionCard(s.event, option);
          const target = card ? { die: 1, face: 2 } : undefined;
          const after = go(s, { type: "choose", i, target });
          expect([id, i, typeof after.event.result]).toEqual([id, i, "string"]);
          expect(problemsWith(after)).toEqual([]);
          expect(go(after, { type: "eventDone" }).phase).toBe("map");
        }
      }),
    );
  });
});

test("an act ends with its boss, and the run goes on after the Queen", () => {
  let won = null;
  for (let seed = 1; !won; seed++) {
    const wrong = [];
    const end = autoRun({ box: "original", seed }, (s) => {
      const beaten = s.act - 1;
      const between = ["reward", "won"].includes(s.phase);
      if (s.stats.bosses !== beaten && !between) wrong.push(s.phase);
    });
    expect(wrong).toEqual([]);
    if (end.phase === "won") won = end;
  }
  expect(won).toMatchObject({ won: true, act: ACTS.length });
  expect(won.beaten[won.beaten.length - 1]).toBe("queen");
  const coins = won.coins;
  const on = go(won, { type: "keepGoing" });
  expect(on.phase).toBe("reward");
  const next = go(on, { type: "leaveReward" });
  expect(next).toMatchObject({ phase: "map", act: 4, path: [], won: true });
  expect(next.coins).toBe(coins + SKIP_BONUS);
  // Everyone is back, and tougher.
  const fight = go(next, { type: "travel", id: reachable(next)[0].id });
  const { enemy } = fight.fight;
  expect(enemy.hp).toBeGreaterThan(3000);
});
