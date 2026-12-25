// One fight, turn by turn. Everything here changes the run it is given; the
// reducer in run.js hands in a copy.
//
// A turn: roll your dice, keep some that score, then either roll the rest or
// bank. Rolling on adds Heat. Banking deals Points × Heat to the enemy, and
// every die you didn't roll blocks for you. A roll that scores nothing loses
// the pile and the block. Then the enemy makes the move it announced.
//
// Every step is also written down as a "beat" in s.beats, which the screen
// plays back one after the other.
import { randomInt, pickOne, shuffle, weighted } from "./rng";
import {
  bestMask,
  bustChance,
  canScore,
  maskAfterTap,
  partName,
  waysToKeep,
} from "./scoring";
import { INKS } from "./dice";
import { labelAt, stat } from "./labels";
import { ENEMIES, lap } from "./enemies";
import { MATCHES, MATCH_WEIGHTS } from "./matches";

const BURN_DAMAGE = 100;
const GUARD = 2;
export const ROLL_HEAT = 0.5; // for every roll after the first

export const enemyOf = (s) => ENEMIES[s.fight.enemy.id];

function beat(s, type, data = {}) {
  const f = s.fight;
  s.beats.push({
    type,
    ...data,
    now: {
      hp: s.hp,
      coins: s.coins,
      points: f.points,
      heat: f.heat,
      block: f.block,
      enemyHp: f.enemy.hp,
      shield: f.enemy.shield,
      burn: f.enemy.burn,
      str: f.enemy.str,
    },
  });
}

// Reading the fight

// The rules for scoring right now: levels, labels and what the enemy bans.
export function scoringRules(s) {
  const cfg = { levels: s.levels };
  s.labels.forEach((_, i) => Object.assign(cfg, labelAt(s, i).def.cfg));
  if (s.fight && s.fight.ban) cfg.ban = [s.fight.ban];
  return cfg;
}

const faceAt = (s, { die, face, turned }) => ({
  ...s.dice[die].faces[face],
  ...(s.fight.soot.includes(`${die}:${face}`) ? { ink: "soot" } : null),
  ...turned,
});

export const tableFaces = (s) => s.fight.table.map((d) => faceAt(s, d));

// A die as it is during this fight, with any soot on it.
const dieNow = (s, die) => ({
  faces: s.dice[die].faces.map((_, face) => faceAt(s, { die, face })),
});

const pickedMask = (s) =>
  s.fight.table.reduce((m, d, i) => (d.picked ? m | (1 << i) : m), 0);

// What the picked dice are worth, or null while they don't all score.
export const pickedWay = (s) =>
  waysToKeep(tableFaces(s), scoringRules(s))[pickedMask(s)] || null;

export function usableDice(s) {
  const usable = new Set();
  waysToKeep(tableFaces(s), scoringRules(s)).forEach((way, mask) => {
    if (!way) return;
    s.fight.table.forEach((_, i) => mask & (1 << i) && usable.add(i));
  });
  return usable;
}

// Which dice the next roll would use.
export function nextDice(s) {
  const f = s.fight;
  if (f.phase === "ready") return f.turnDice;
  const left = f.table.filter((d) => !d.picked).map((d) => d.die);
  return f.refill || left.length === 0 ? f.turnDice : left;
}

export const nextBustChance = (s) =>
  bustChance(
    nextDice(s).map((die) => dieNow(s, die)),
    scoringRules(s),
  );

export const guardPerDie = (s) => GUARD + stat(s, "guard");

// Why the player can't roll on, or null when they can.
export function rollProblem(s) {
  const f = s.fight;
  const { maxRolls, minDice } = enemyOf(s);
  if (f.phase === "ready") return null;
  if (f.phase !== "choose" || !pickedWay(s)) return "pick";
  if (maxRolls && f.rolls >= maxRolls) return `Only ${maxRolls} rolls a turn.`;
  if (minDice && nextDice(s).length < Math.min(minDice, f.turnDice.length)) {
    return `You can't roll fewer than ${minDice} dice.`;
  }
  return null;
}

export const canBank = (s) => s.fight.phase === "choose" && !!pickedWay(s);

// Damage of one hit of an enemy's move, before block.
export const hitOf = (s, move) =>
  move.dmg + s.fight.enemy.str + (s.wind >= 2 ? 1 : 0) + lap(s.act) * 6;

export const enemyMove = (s) => enemyOf(s).moves[s.fight.enemy.move];

// Handing out effects

const round2 = (n) => Math.round(n * 100) / 100;

function setHeat(s, heat) {
  const { heatCap } = enemyOf(s);
  s.fight.heat = round2(heatCap ? Math.min(heatCap, heat) : heat);
}

const isOver = (s) => s.fight.phase === "over";

// `by` says where the effect came from, for the screen: { label } or { die }.
function give(s, fx, by = {}) {
  const f = s.fight;
  if (isOver(s) && !fx.coins && !fx.heal) return;
  if (fx.points) f.points += fx.points;
  if (fx.heat) setHeat(s, f.heat + fx.heat);
  if (fx.times) setHeat(s, f.heat * fx.times);
  if (fx.block) f.block += fx.block;
  if (fx.coins) s.coins += fx.coins;
  if (fx.heal) s.hp = Math.min(s.maxHp, s.hp + fx.heal);
  if (fx.burn && !enemyOf(s).noBurn) f.enemy.burn += fx.burn;
  if (fx.match) {
    if (s.matches.length >= s.matchSpaces) return;
    s.matches.push(weighted(s, MATCH_WEIGHTS));
  }
  beat(s, "give", { fx, by });
  if (fx.dmg) hurtEnemy(s, fx.dmg);
}

// Lets every label react to a moment. The moments are:
//   fight, turn    a fight or a turn starts
//   keep           dice are kept: { faces, way }
//   part           a combination is kept: { part }
//   die            a die is kept: { face, part }
//   allfive        every die has scored
//   hot            ... and they are all about to be rolled again
//   rollon         rolling on: { count } dice
//   bank, times    banking: { left }; `times` comes after all the adding
//   blocked        block stopped damage: { amount }
//   bust, match, win
function fire(s, moment, ctx = {}) {
  s.labels.slice().forEach((own, i) => {
    const { def, label } = labelAt(s, i);
    const handler = def.on && def.on[moment];
    if (!handler) return;
    handler(s, { ...ctx, label, copy: label !== own }, (fx) =>
      give(s, fx, { label: i }),
    );
  });
}

// The same for the enemy's own rules.
function enemyReacts(s, moment, ctx = {}) {
  const { on } = enemyOf(s);
  const { enemy } = s.fight;
  if (!on || !on[moment] || enemy.hp <= 0) return;
  on[moment](s, ctx, {
    strengthen: (n) => {
      enemy.str += n;
      beat(s, "enemy", { fx: { str: n } });
    },
    heal: (n) => {
      enemy.hp = Math.min(enemy.max, enemy.hp + n);
      beat(s, "enemy", { fx: { heal: n } });
    },
    shield: (n) => {
      enemy.shield += n;
      beat(s, "enemy", { fx: { shield: n } });
    },
    hurt: (n) => hurtPlayer(s, n),
    giveBack: () => {
      if (s.fight.stolen === null) return;
      s.fight.stolen = null;
      beat(s, "enemy", { fx: { returned: true } });
    },
  });
}

// What gets past the enemy's own rules, before any shield.
function afterDefences(s, amount) {
  const { armour = 0, maxHit = Infinity } = enemyOf(s);
  const most = s.fight.enemy.halved ? Infinity : maxHit * (1 + lap(s.act));
  return Math.min(most, Math.max(0, amount - armour));
}

function hurtEnemy(s, amount, { bank = false, burn = false } = {}) {
  const { enemy } = s.fight;
  if (enemy.hp <= 0) return;
  const hit = burn ? amount : afterDefences(s, amount);
  const shielded = Math.min(enemy.shield, hit);
  enemy.shield -= shielded;
  const through = hit - shielded;
  const over = through - enemy.hp;
  enemy.hp = Math.max(0, enemy.hp - through);
  s.stats.damage += through;
  s.stats.best = Math.max(s.stats.best, hit);
  beat(s, "hit", { amount: hit, shielded, bank, burn, dead: enemy.hp === 0 });
  if (enemy.hp === 0) {
    win(s, bank && over <= stat(s, "leeway"));
    return;
  }
  if (!burn) enemyReacts(s, "hit", { damage: hit });
  if (!enemy.halved && enemy.hp <= enemy.max / 2) {
    enemy.halved = true;
    enemyReacts(s, "half");
  }
}

function hurtPlayer(s, amount) {
  s.hp = Math.max(0, s.hp - amount);
  s.stats.hurt += amount;
  beat(s, "hurt", { amount, blocked: 0 });
  checkBeaten(s);
}

// Ends the fight when the player is out of health.
function checkBeaten(s) {
  if (s.hp > 0 || rises(s)) return;
  s.fight.phase = "over";
  s.fight.beaten = true;
}

function win(s, exact) {
  const f = s.fight;
  f.phase = "over";
  f.exact = exact;
  if (f.loot) s.coins += f.loot;
  if (exact) s.stats.exact++;
  beat(s, "win", { exact });
  fire(s, "win", { exact });
}

// Turns

// `size` scales the enemy's health: they get tougher further into an act.
export function startFight(s, id, kind, size = 1) {
  const def = ENEMIES[id];
  let hp = def.hp * size * (1 + lap(s.act) * 1.5);
  if (kind === "elite" && s.wind >= 1) hp *= 1.2;
  if (kind === "boss" && s.wind >= 5) hp *= 1.2;
  if (s.wind >= 7) hp *= 1.15;
  hp = Math.round(hp / 50) * 50;
  s.fight = {
    kind,
    phase: "ready",
    enemy: { id, hp, max: hp, shield: 0, str: 0, burn: 0, stun: 0, step: 0 },
    turn: 0,
    turnDice: [],
    table: [], // dice just rolled: { die, face, picked, turned }
    kept: [], // faces kept since the last full hand
    points: 0,
    heat: 1,
    block: 0,
    rolls: 0,
    lost: 0,
    damp: 0, // rolls left that give no Heat
    ban: 0, // number that scores nothing this turn
    refill: false,
    stolen: null,
    soot: [], // faces blackened for this fight, as "die:face"
    loot: 0, // coins to get back at the end
    safeties: stat(s, "safety"),
    next: { heat: 0, web: 0, damp: 0 },
  };
  chooseMove(s);
  fire(s, "fight");
  startTurn(s);
}

function chooseMove(s) {
  const { enemy } = s.fight;
  const { loop } = enemyOf(s);
  const step = loop[enemy.step % loop.length];
  enemy.move = Array.isArray(step) ? pickOne(s, step) : step;
  enemy.step++;
}

function startTurn(s) {
  const f = s.fight;
  f.turn++;
  f.phase = "ready";
  f.points = 0;
  f.heat = 1;
  f.table = [];
  f.kept = [];
  f.rolls = 0;
  f.refill = false;
  if (!stat(s, "keepBlock")) f.block = 0;
  f.damp = f.next.damp;
  const hand = s.dice.map((_, i) => i).filter((i) => i !== f.stolen);
  const caught = shuffle(s, hand).slice(
    0,
    Math.min(f.next.web, hand.length - 2),
  );
  f.webbed = caught;
  f.turnDice = hand.filter((i) => !caught.includes(i));
  const extra = f.next.heat;
  f.next = { heat: 0, web: 0, damp: 0 };
  if (enemyOf(s).bans) {
    let ban = f.ban;
    while (ban === f.ban) ban = 1 + randomInt(s, 6);
    f.ban = ban;
  }
  s.stats.turns++;
  if (extra) give(s, { heat: extra });
  fire(s, "turn");
}

function rollDice(s, dice) {
  const f = s.fight;
  f.rolls++;
  f.refill = false;
  f.table = dice.map((die) => ({ die, face: randomInt(s, 6), picked: false }));
  if (f.rolls === 1 && stat(s, "openOne")) {
    const plainOne = (d) => {
      const { v, ink } = faceAt(s, d);
      return v === 1 && ink !== "soot";
    };
    const able = f.table.flatMap((d, at) =>
      s.dice[d.die].faces
        .map((_, face) => ({ at, face }))
        .filter(({ face }) => plainOne({ die: d.die, face })),
    );
    if (!f.table.some(plainOne) && able.length) {
      const { at, face } = pickOne(s, able);
      f.table[at].face = face;
    }
  }
  landed(s);
}

// Dice are on the table: is there anything to keep?
function landed(s) {
  const f = s.fight;
  if (canScore(tableFaces(s), scoringRules(s))) {
    f.phase = "choose";
    return;
  }
  if (f.safeties > 0) {
    f.safeties--;
    beat(s, "saved");
    rerollTable(s);
    return;
  }
  f.phase = "bust";
  f.lost = damageOf(f);
}

function rerollTable(s) {
  s.fight.table = s.fight.table.map(({ die }) => ({
    die,
    face: randomInt(s, 6),
    picked: false,
  }));
  landed(s);
}

// Whole tens, so that an exact finish is always within reach.
const damageOf = ({ points, heat }) => Math.round((points * heat) / 10) * 10;

// Counts the picked dice towards the pile.
function keepPicked(s) {
  const f = s.fight;
  const faces = tableFaces(s);
  const way = pickedWay(s);
  const mask = pickedMask(s);
  way.parts.forEach((part) => {
    f.points += part.points;
    setHeat(s, f.heat + part.heat);
    beat(s, "part", {
      name: partName(part),
      dice: part.dice,
      fx: { points: part.points, heat: part.heat },
    });
    part.dice.forEach((i) => {
      const face = faces[i];
      const ink = INKS[face.ink];
      if (ink && ink.fx) give(s, ink.fx, { die: i });
      fire(s, "die", { face, part });
      enemyReacts(s, "die", { face });
    });
    fire(s, "part", { part });
  });
  const picked = faces.filter((_, i) => mask & (1 << i));
  fire(s, "keep", { faces: picked, way });
  f.kept.push(...picked);
  if (picked.length === faces.length) {
    s.stats.hot++;
    fire(s, "allfive");
  }
  return faces.length - picked.length;
}

export function roll(s) {
  const f = s.fight;
  if (rollProblem(s)) return false;
  if (f.phase === "ready") {
    rollDice(s, f.turnDice);
    return true;
  }
  const dice = nextDice(s);
  const left = keepPicked(s);
  if (left === 0 || f.refill) f.kept = [];
  if (f.damp > 0) f.damp--;
  else setHeat(s, f.heat + ROLL_HEAT);
  beat(s, "rollon");
  if (left === 0) {
    fire(s, "hot");
    if (isOver(s)) return true;
  }
  fire(s, "rollon", { count: dice.length });
  rollDice(s, dice);
  return true;
}

// Banking, up to the moment it lands. Also used to show what it would do.
function bankPile(s) {
  const f = s.fight;
  const left = keepPicked(s);
  fire(s, "bank", { left });
  fire(s, "times", { left });
  // With every die scored the whole hand is free again to block.
  const block = (left || f.turnDice.length) * guardPerDie(s);
  f.block += block;
  beat(s, "guard", { amount: block });
  return damageOf(f);
}

export function bank(s) {
  if (!canBank(s)) return false;
  const f = s.fight;
  const damage = bankPile(s);
  f.table = [];
  s.stats.banks++;
  hurtEnemy(s, damage, { bank: true });
  if (isOver(s)) return true;
  enemyReacts(s, "bank", { heat: f.heat });
  enemyTurn(s);
  return true;
}

const copyOf = (s) => ({
  ...JSON.parse(JSON.stringify({ ...s, map: null, beats: null })),
  beats: [],
});

// What banking the picked dice would do: { points, heat, damage, block }.
export function preview(s) {
  if (!canBank(s)) return null;
  const copy = copyOf(s);
  const damage = bankPile(copy);
  const { points, heat, block } = copy.fight;
  return {
    points,
    heat,
    block,
    damage: afterDefences(s, damage),
    gainsHp: copy.hp - s.hp,
  };
}

// After a bust: the pile is gone and the enemy moves.
export function acceptBust(s) {
  const f = s.fight;
  if (f.phase !== "bust") return false;
  s.stats.busts++;
  f.points = 0;
  f.heat = 1;
  beat(s, "bust", { lost: f.lost });
  fire(s, "bust");
  enemyReacts(s, "bust");
  if (isOver(s)) return true;
  enemyTurn(s);
  return true;
}

function enemyTurn(s) {
  const f = s.fight;
  const { enemy } = f;
  if (enemy.burn > 0) {
    hurtEnemy(s, enemy.burn * BURN_DAMAGE, { burn: true });
    if (isOver(s)) return;
    if (!stat(s, "keepBurn")) enemy.burn--;
  }
  if (enemy.stun > 0) {
    enemy.stun = 0;
    beat(s, "stunned");
  } else {
    doMove(s, enemyMove(s));
  }
  if (!isOver(s)) checkBeaten(s);
  if (isOver(s)) return;
  chooseMove(s);
  startTurn(s);
}

function rises(s) {
  const at = s.labels.findIndex((l) => l.id === "phoenix");
  if (at === -1) return false;
  s.hp = Math.ceil(s.maxHp / 2);
  beat(s, "phoenix", { by: { label: at } });
  s.labels.splice(at, 1);
  return true;
}

function doMove(s, move) {
  const f = s.fight;
  const { enemy } = f;
  const { pierce = 0 } = enemyOf(s);
  const fx = {};
  ["shield", "heal", "str"].forEach((key) => {
    if (move[key]) fx[key] = move[key];
  });
  if (move.dmg) {
    const hit = hitOf(s, move);
    let blocked = 0;
    for (let i = 0; i < (move.times || 1); i++) {
      const useful = Math.floor(f.block * (1 - pierce));
      const stopped = Math.min(useful, hit);
      f.block -= pierce
        ? Math.min(f.block, Math.ceil(stopped / (1 - pierce)))
        : stopped;
      blocked += stopped;
      const amount = hit - stopped;
      s.hp = Math.max(0, s.hp - amount);
      s.stats.hurt += amount;
      beat(s, "hurt", { amount, blocked: stopped, nth: i });
    }
    if (s.hp <= 0) return;
    if (blocked > 0) fire(s, "blocked", { amount: blocked });
    if (isOver(s)) return;
  }
  if (move.shield) enemy.shield += move.shield;
  if (move.heal) enemy.hp = Math.min(enemy.max, enemy.hp + move.heal);
  if (move.str) enemy.str += move.str;
  if (move.web) f.next.web += move.web;
  if (move.damp) f.next.damp += move.damp;
  if (move.steal && s.coins > 0) {
    const taken = Math.min(s.coins, move.steal);
    s.coins -= taken;
    f.loot += taken;
    fx.steal = taken;
  }
  if (move.snatch && f.stolen === null) {
    f.stolen = bestDie(s);
    fx.snatch = true;
  }
  if (move.soot) {
    const clean = s.dice.flatMap((d, die) =>
      d.faces
        .map((_, face) => `${die}:${face}`)
        .filter((id) => !f.soot.includes(id)),
    );
    f.soot.push(...shuffle(s, clean).slice(0, move.soot));
    fx.soot = move.soot;
  }
  if (move.web) fx.web = move.web;
  if (move.damp) fx.damp = move.damp;
  if (move.charge) fx.charge = true;
  if (Object.keys(fx).length) beat(s, "enemy", { fx });
}

// The die Magpie has her eye on: most ink, then most 1s.
function bestDie(s) {
  const shine = (die) =>
    die.faces.reduce(
      (n, { v, ink }) =>
        n + (ink && ink !== "soot" ? 2 : 0) + (v === 1 ? 1 : 0),
      0,
    );
  return s.dice.reduce((best, d, i) => {
    return shine(d) > shine(s.dice[best]) ? i : best;
  }, 0);
}

// Picking dice

export function tap(s, index) {
  const f = s.fight;
  if (f.phase !== "choose" || !f.table[index]) return false;
  setPicked(
    s,
    maskAfterTap(tableFaces(s), scoringRules(s), pickedMask(s), index),
  );
  return true;
}

export function pickBest(s) {
  if (s.fight.phase !== "choose") return false;
  setPicked(s, bestMask(tableFaces(s), scoringRules(s)));
  return true;
}

export const setPicked = (s, mask) =>
  s.fight.table.forEach((d, i) => {
    d.picked = !!(mask & (1 << i));
  });

// Matches

export function canUseMatch(s, i) {
  const match = MATCHES[s.matches[i]];
  if (!match) return false;
  const inFight = s.phase === "fight" && s.fight.phase !== "over";
  if (!inFight) return match.when === "any" && s.phase !== "lost";
  switch (s.fight.phase) {
    case "ready":
      return match.when !== "dice";
    case "choose":
      return true;
    default:
      return !!match.bust;
  }
}

export function strikeMatch(s, i, index) {
  if (!canUseMatch(s, i)) return false;
  const match = MATCHES[s.matches[i]];
  const inFight = s.phase === "fight";
  if (match.target === "die" && !s.fight.table[index]) return false;
  s.matches.splice(i, 1);
  s.stats.matches++;
  match.use(
    s,
    {
      give: inFight
        ? (fx) => give(s, fx, { match: true })
        : ({ heal = 0, coins = 0 }) => {
            s.hp = Math.min(s.maxHp, s.hp + heal);
            s.coins += coins;
          },
      reroll: () => {
        beat(s, "reroll");
        rerollTable(s);
      },
      turnDie: (at, turned) => {
        const d = s.fight.table[at];
        d.turned = { ink: null, ...d.turned, ...turned };
        if (turned.ink === undefined) d.turned.ink = null;
        setPicked(s, 0);
        landed(s);
      },
      note: (text) => {
        s.note = text;
      },
    },
    index,
  );
  if (inFight && !isOver(s)) fire(s, "match");
  return true;
}
