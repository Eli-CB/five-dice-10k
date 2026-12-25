import { plainDie } from "./dice";
import { ENEMIES } from "./enemies";
import { LABELS, LABEL_IDS, labelAt, stat } from "./labels";
import { MATCHES } from "./matches";
import {
  canBank,
  nextDice,
  preview,
  rollProblem,
  startFight,
  usableDice,
} from "./fight";
import { addLabel } from "./offers";
import { newRun, runReducer } from "./run";

// A run in a fight against `enemy`, with these labels and matches.
function fight(enemy, { labels = [], matches = [], ...rest } = {}) {
  const s = { ...newRun({ box: "original", seed: 1 }), matches, ...rest };
  labels.forEach((id) => addLabel(s, id));
  s.phase = "fight";
  startFight(s, enemy, "fight");
  s.beats = [];
  return s;
}

// The same state with these numbers on the table, all rolled this turn.
const lay = (s, ...values) => ({
  ...s,
  fight: {
    ...s.fight,
    phase: "choose",
    rolls: Math.max(1, s.fight.rolls),
    table: values.map((v, die) => ({ die, face: v - 1, picked: false })),
  },
});

const act = (s, ...actions) =>
  actions.reduce(
    (now, a) => runReducer(now, typeof a === "string" ? { type: a } : a),
    s,
  );
const tap = (index) => ({ type: "tap", index });
const healthy = { hp: 500, maxHp: 500 };

test("a bank hits for points times Heat, and unrolled dice block", () => {
  let s = lay(fight("moth"), 1, 1, 1, 2, 4);
  s = act(s, "best");
  expect(preview(s)).toMatchObject({
    points: 1000,
    heat: 1,
    damage: 1000,
    block: 4,
  });
  s = act(s, "bank");
  expect(s.fight.enemy.hp).toBe(ENEMIES.moth.hp - 1000);
  // Moth hits for 6, of which 2 dice stop 4.
  expect(s.hp).toBe(58);
  expect(s.fight).toMatchObject({ phase: "ready", turn: 2, points: 0 });
});

test("rolling on adds Heat and leaves the kept dice out", () => {
  let s = act(lay(fight("moth"), 1, 5, 2, 3, 3), tap(0));
  expect(nextDice(s)).toEqual([1, 2, 3, 4]);
  s = act(s, "roll");
  expect(s.fight).toMatchObject({ points: 100, heat: 1.5, rolls: 2 });
  expect(s.fight.table.map((d) => d.die)).toEqual([1, 2, 3, 4]);
});

test("scoring all five gives all five back", () => {
  const s = act(lay(fight("moth"), 1, 2, 3, 4, 5), "best");
  expect(nextDice(s)).toHaveLength(5);
  expect(preview(s).block).toBe(10);
  expect(act(s, "roll").fight.table).toHaveLength(5);
});

test("a bust loses the pile and the enemy still hits", () => {
  const start = fight("moth");
  const s = {
    ...start,
    fight: { ...start.fight, phase: "bust", points: 400, heat: 3 },
  };
  const after = act(s, "bust");
  expect(after.fight.enemy.hp).toBe(ENEMIES.moth.hp);
  expect(after.hp).toBe(54);
  expect(after.stats.busts).toBe(1);
});

test("nothing happens until the pick scores", () => {
  const s = lay(fight("moth"), 1, 2, 2, 3, 4);
  expect(canBank(s)).toBe(false);
  expect(act(s, "bank")).toBe(s);
  expect(act(s, "roll")).toBe(s);
  expect([...usableDice(s)]).toEqual([0, 1, 3, 4, 2]);
  expect(act(s, { type: "travel", id: "0-0" })).toBe(s);
});

test("finishing with exactly the health left earns extra coins", () => {
  const start = lay(fight("moth"), 1, 2, 2, 3, 3);
  const at = (hp) => {
    start.fight.enemy.hp = hp;
    return act(start, tap(0), "bank");
  };
  expect(at(100).reward.exact).toBe(true);
  expect(at(90).reward.exact).toBe(false);
  expect(at(110).phase).toBe("fight");
});

test("running out of health ends the run", () => {
  const s = lay({ ...fight("moth"), hp: 2 }, 5, 2, 2, 3, 3);
  s.dice = s.dice.map(plainDie);
  s.fight.enemy.str = 50;
  const lost = act(s, tap(0), "bank");
  expect(lost).toMatchObject({ phase: "lost", hp: 0 });
  expect(act(lost, "roll")).toBe(lost);
});

test("a reflected hit can end the run in your own turn", () => {
  const s = { ...fight("mirror", { matches: ["flash"] }), act: 3, hp: 5 };
  expect(act(s, { type: "match", i: 0 }).phase).toBe("lost");
});

describe("enemies change the rules", () => {
  test("Nana Dot stops you after four rolls", () => {
    const s = act(lay(fight("dot"), 1, 2, 2, 3, 3), tap(0));
    s.fight.rolls = 4;
    expect(rollProblem(s)).toMatch(/4 rolls/);
    expect(act(s, "roll")).toBe(s);
    expect(canBank(s)).toBe(true);
  });

  test("Sarge won't have fewer than three dice rolled", () => {
    const three = act(lay(fight("sarge"), 1, 1, 2, 2, 3), tap(0), tap(1));
    expect(rollProblem(three)).toBe(null);
    const two = act(lay(fight("sarge"), 1, 1, 5, 2, 3), tap(0), tap(1), tap(2));
    expect(rollProblem(two)).toMatch(/3 dice/);
    const none = act(lay(fight("sarge"), 1, 2, 3, 4, 5), "best");
    expect(rollProblem(none)).toBe(null);
  });

  test("Prof Odds bans another number every turn", () => {
    let s = fight("prof", healthy);
    const bans = [s.fight.ban];
    for (let i = 0; i < 5; i++) {
      s = act({ ...s, fight: { ...s.fight, phase: "bust" } }, "bust");
      bans.push(s.fight.ban);
    }
    bans.forEach((ban, i) => {
      expect(ban).toBeGreaterThan(0);
      expect(ban).not.toBe(bans[i - 1]);
    });
  });

  test("Magpie takes a die until hit hard enough", () => {
    let s = lay(fight("magpie", healthy), 5, 2, 2, 3, 3);
    s = act(s, tap(0), "bank");
    expect(s.fight.stolen).not.toBe(null);
    expect(s.fight.turnDice).toHaveLength(4);
    s = lay(s, 1, 1, 1, 2);
    s = act(s, "best", "bank");
    expect(s.fight.stolen).toBe(null);
    expect(s.fight.turnDice).toHaveLength(5);
  });

  test("armour comes off every hit, and a limit caps it", () => {
    const thimble = act(lay(fight("thimble"), 1, 2, 2, 3, 3), tap(0));
    expect(preview(thimble).damage).toBe(0);
    const big = (enemy) => act(lay(fight(enemy), 1, 1, 1, 1, 1), "best");
    expect(preview(big("queen")).damage).toBe(2000);
    expect(preview(big("domino")).damage).toBe(16000);
  });

  test("the Queen heals from 6s and gets serious at half health", () => {
    let s = lay(fight("queen", healthy), 6, 6, 6, 2, 3);
    s.fight.enemy.hp = 5300;
    s = act(s, "best", "bank");
    expect(s.fight.enemy.hp).toBe(5300);
    expect(s.fight.enemy.halved).toBeFalsy();
    s = act(lay(s, 1, 1, 1, 2, 3), "best", "bank");
    expect(s.fight.enemy).toMatchObject({ hp: 4300, halved: true, str: 3 });
    expect(s.fight.enemy.shield).toBeGreaterThanOrEqual(1500);
  });
});

describe("labels", () => {
  test("add Points, Heat and block when a bank counts up", () => {
    const labels = ["aces", "allin", "earlybird"];
    const s = act(lay(fight("moth", { labels }), 1, 2, 2, 3, 3), tap(0));
    expect(preview(s)).toMatchObject({ points: 410, heat: 1, block: 11 });
  });

  test("times Heat after everything that adds to it", () => {
    const labels = ["firststrike", "snakeeyes"];
    const s = act(
      lay(fight("moth", { labels }), 1, 1, 2, 3, 3),
      tap(0),
      tap(1),
    );
    expect(preview(s)).toMatchObject({ points: 200, heat: 6 });
  });

  test("Carbon Copy does what is on its right", () => {
    const s = fight("moth", { labels: ["carbon", "carbon", "longburner"] });
    expect(s.fight.heat).toBe(4);
    expect(labelAt(s, 0).def).toBe(LABELS.longburner);
    const last = fight("moth", { labels: ["longburner", "carbon"] });
    expect(last.fight.heat).toBe(2);
    expect(stat(last, "guard")).toBe(0);
  });

  test("Phoenix saves you once", () => {
    const start = fight("moth", { labels: ["phoenix"], hp: 1 });
    const bust = (s) =>
      act({ ...s, fight: { ...s.fight, phase: "bust" } }, "bust");
    const up = bust(start);
    expect(up).toMatchObject({ phase: "fight", hp: 30, labels: [] });
    expect(bust({ ...up, hp: 1 }).phase).toBe("lost");
  });

  test("Safety Match rolls the first bust again", () => {
    const left = [];
    for (let seed = 1; seed < 200; seed++) {
      let s = fight("moth", { labels: ["safety"] });
      s.rng = seed;
      s = act(s, "roll");
      if (s.beats.some((b) => b.type === "saved")) {
        left.push(s.fight.safeties);
      }
    }
    expect(left.length).toBeGreaterThan(3);
    expect(left.every((n) => n === 0)).toBe(true);
  });

  test("health from Thick Card goes when it is sold", () => {
    const s = fight("moth", { labels: ["thickcard"] });
    expect(s).toMatchObject({ hp: 72, maxHp: 72 });
    expect(act(s, { type: "sell", i: 0 })).toMatchObject({ hp: 60, maxHp: 60 });
  });

  // Not what each one does, but that all of them can be played with.
  test.each(LABEL_IDS)("%s works in a fight", (id) => {
    let s = fight("moth", { labels: [id], ...healthy });
    for (let i = 0; i < 30 && s.phase === "fight"; i++) {
      s.fight.enemy.hp = Math.max(s.fight.enemy.hp, i < 20 ? 90000 : 0);
      const { phase } = s.fight;
      const step =
        phase === "ready" ? "roll" : phase === "bust" ? "bust" : "best";
      s = act(s, step);
      if (step === "best") s = act(s, i % 3 ? "roll" : "bank");
      expect(Number.isFinite(s.hp + s.fight.points + s.fight.heat)).toBe(true);
    }
  });
});

describe("matches", () => {
  const strike = (id, s, index) =>
    act({ ...s, matches: [id] }, { type: "match", i: 0, index });

  test.each(Object.keys(MATCHES))("%s is used up", (id) => {
    const s = lay(fight("moth"), 1, 2, 2, 3, 4);
    expect(strike(id, s, 1).matches).toEqual([]);
  });

  test("do what they say", () => {
    const s = lay({ ...fight("moth"), hp: 30 }, 1, 2, 2, 3, 3);
    expect(strike("flare", s).fight.heat).toBe(4);
    expect(strike("flash", s).fight.enemy.hp).toBe(ENEMIES.moth.hp - 600);
    expect(strike("smoke", s).fight.block).toBe(15);
    expect(strike("balm", s).hp).toBe(45);
    expect(strike("fuse", s).fight.enemy.burn).toBe(5);
    expect(strike("flint", s).fight.heat).toBe(1.5);
    expect(strike("gilt", s).coins).toBe(s.coins * 2);
    const stormy = act(strike("storm", s), tap(0), "bank");
    expect(stormy.hp).toBe(30);
    const fresh = act(strike("fresh", s), tap(0));
    expect(nextDice(fresh)).toHaveLength(5);
  });

  test("turn a die, even after a bust", () => {
    const s = lay(fight("moth"), 2, 2, 3, 4, 6);
    s.fight.phase = "bust";
    const ace = strike("ace", s, 4);
    expect(ace.fight.phase).toBe("choose");
    expect(preview(act(ace, tap(4))).points).toBe(100);
    const wild = act(strike("wildcard", s, 0), "best");
    expect(preview(wild).points).toBeGreaterThan(100);
    expect(strike("flare", s).matches).toEqual(["flare"]);
  });

  test("only some work between fights", () => {
    const s = { ...newRun({ box: "original", seed: 1 }), hp: 20 };
    expect(strike("balm", s)).toMatchObject({ hp: 35, matches: [] });
    expect(strike("chalk", s).note).toMatch(/levelled up/);
    expect(strike("flare", s).matches).toEqual(["flare"]);
  });
});
