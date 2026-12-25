// Matches: used once, during a fight or whenever you like.
//   when    "dice" - needs dice on the table, "turn" - any time in your turn,
//           "any"  - outside of fights too
//   target  "die" when it is struck on one of the dice on the table
//   bust    can also be used right after a bust
import { COMBOS, COMBO_IDS } from "./scoring";
import { pickOne } from "./rng";

export const MATCH_SPACES = 3;

export const MATCHES = {
  relight: {
    name: "Relight",
    text: "Roll the dice on the table again. Works after a bust.",
    when: "dice",
    bust: true,
    weight: 10,
    use: (s, { reroll }) => reroll(),
  },
  flare: {
    name: "Flare",
    text: "3 more Heat this turn.",
    when: "turn",
    weight: 10,
    use: (s, { give }) => give({ heat: 3 }),
  },
  flash: {
    name: "Flash",
    text: "600 damage, and 600 more for every act after the first.",
    when: "turn",
    weight: 8,
    use: (s, { give }) => give({ dmg: 600 * s.act }),
  },
  smoke: {
    name: "Smoke",
    text: "15 block.",
    when: "turn",
    bust: true,
    weight: 9,
    use: (s, { give }) => give({ block: 15 }),
  },
  balm: {
    name: "Balm",
    text: "Heals 15.",
    when: "any",
    bust: true,
    weight: 8,
    use: (s, { give }) => give({ heal: 15 }),
  },
  fuse: {
    name: "Long Fuse",
    text: "5 Burn.",
    when: "turn",
    weight: 8,
    use: (s, { give }) => give({ burn: 5 }),
  },
  fresh: {
    name: "Fresh Box",
    text: "Your next roll this turn uses all your dice.",
    when: "dice",
    weight: 8,
    use: (s) => {
      s.fight.refill = true;
    },
  },
  ace: {
    name: "Ace",
    text: "Turn a die on the table to a 1.",
    when: "dice",
    target: "die",
    bust: true,
    weight: 8,
    use: (s, { turnDie }, index) => turnDie(index, { v: 1 }),
  },
  wildcard: {
    name: "Wild Card",
    text: "A die on the table counts as any number for this roll.",
    when: "dice",
    target: "die",
    bust: true,
    weight: 6,
    use: (s, { turnDie }, index) => turnDie(index, { ink: "wild" }),
  },
  storm: {
    name: "Storm",
    text: "The enemy misses its next move.",
    when: "turn",
    bust: true,
    weight: 6,
    use: (s) => {
      s.fight.enemy.stun = 1;
    },
  },
  flint: {
    name: "Flint",
    text: "×1.5 Heat.",
    when: "turn",
    weight: 6,
    use: (s, { give }) => give({ times: 1.5 }),
  },
  gilt: {
    name: "Gilt",
    text: "Doubles your coins, up to 10 more.",
    when: "any",
    weight: 6,
    use: (s, { give }) => give({ coins: Math.min(10, s.coins) }),
  },
  chalk: {
    name: "Chalk",
    text: "Levels up a random combination.",
    when: "any",
    weight: 6,
    use: (s, { note }) => {
      const id = pickOne(s, COMBO_IDS);
      s.levels[id]++;
      note(`${COMBOS[id].name} levelled up.`);
    },
  },
};

export const MATCH_WEIGHTS = Object.fromEntries(
  Object.entries(MATCHES).map(([id, { weight }]) => [id, weight]),
);
