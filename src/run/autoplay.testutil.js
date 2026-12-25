// A sensible but not brilliant player, for tests and for tuning the balance.
import { EVENTS, optionCard } from "./events";
import {
  canUseMatch,
  enemyMove,
  ROLL_HEAT,
  guardPerDie,
  hitOf,
  nextBustChance,
  preview,
  rollProblem,
  scoringRules,
  tableFaces,
} from "./fight";
import { LABELS, LABEL_SPACES } from "./labels";
import { reachable } from "./map";
import { cardProblem, priceOf, targetOf } from "./offers";
import { newRun, runReducer } from "./run";
import { waysToKeep } from "./scoring";

const RARITY = { common: 1, uncommon: 2, rare: 3 };

const incoming = (s) => {
  const move = enemyMove(s);
  return move.dmg ? hitOf(s, move) * (move.times || 1) : 0;
};

// Rough gain in points from one more roll of n dice.
const GAIN = [0, 45, 70, 140, 230, 330];

function fightAction(s) {
  const f = s.fight;
  if (f.phase === "bust") {
    const i = s.matches.indexOf("relight");
    return i >= 0 && f.lost > 300 ? { type: "match", i } : { type: "bust" };
  }
  if (f.phase === "ready") {
    const big = f.kind !== "fight";
    const i = s.matches.findIndex((id, at) => {
      if (!canUseMatch(s, at)) return false;
      if (id === "balm") return s.hp < s.maxHp - 20;
      if (id === "smoke") return incoming(s) >= 14;
      if (id === "storm") return incoming(s) >= 14;
      return big && ["flare", "fuse", "flash"].includes(id);
    });
    return i >= 0 ? { type: "match", i } : { type: "roll" };
  }
  const { enemy } = f;
  const need = enemy.hp + enemy.shield;
  const threat = Math.max(0, incoming(s) - f.block);
  const perHealth = 45 * s.act * (s.hp < s.maxHp * 0.4 ? 1.8 : 1);
  const ways = waysToKeep(tableFaces(s), scoringRules(s));
  let best = null;
  const n = f.table.length;
  ways.forEach((way, mask) => {
    if (!way) return;
    const table = f.table.map((d, i) => ({
      ...d,
      picked: !!(mask & (1 << i)),
    }));
    const t = { ...s, fight: { ...f, table } };
    const kept = table.filter((d) => d.picked).length;
    const left = n - kept || f.turnDice.length;
    const seen =
      way.points > 0 && (kept <= 2 || kept === n || way.parts.length < 3);
    const points = f.points + way.points;
    const heat = f.heat + way.heat;
    const sure = seen ? preview(t) : null;
    const dmg = sure ? sure.damage : points * heat;
    const block = sure ? sure.block - f.block : left * guardPerDie(s);
    const bankValue =
      Math.min(dmg, need) +
      (dmg >= need ? 100000 : Math.min(block, threat) * perHealth);
    if (!best || bankValue > best.value) {
      best = { value: bankValue, mask, type: "bank" };
    }
    if (rollProblem(t)) return;
    const risk = nextBustChance(t);
    const next = (points + GAIN[left]) * (heat + ROLL_HEAT);
    const scale = dmg / Math.max(1, points * heat);
    const rollValue =
      (1 - risk) *
        (Math.min(next * scale, need) +
          Math.min(Math.max(0, left - 1.4) * guardPerDie(s), threat) *
            perHealth) +
      0;
    if (rollValue > best.value) best = { value: rollValue, mask, type: "roll" };
  });
  const now = f.table.reduce((m, d, i) => (d.picked ? m | (1 << i) : m), 0);
  return now === best.mask
    ? { type: best.type }
    : { type: "set", mask: best.mask };
}

// Where to put a face card: on the most useful number that has no ink yet.
function aim(s, card) {
  const kind = targetOf(card);
  if (!kind) return undefined;
  const worth = ({ v, ink }) =>
    (ink === "soot" ? -5 : ink ? 3 : 0) + (v === 1 ? 4 : v === 5 ? 3 : 0);
  if (kind === "die") {
    const total = (d) => d.faces.reduce((n, f) => n + worth(f), 0);
    const at = s.dice.reduce(
      (a, d, i) => (total(d) < total(s.dice[a]) ? i : a),
      0,
    );
    return { die: at };
  }
  let best = null;
  s.dice.forEach((d, die) =>
    d.faces.forEach((f, face) => {
      const w =
        card.kind === "ink" && !["clover", "wild"].includes(card.ink)
          ? f.ink
            ? -9
            : worth(f)
          : -worth(f);
      if (!best || w > best.w) best = { die, face, w };
    }),
  );
  return { die: best.die, face: best.face };
}

const CARD_ORDER = ["ink", "carve", "level", "die", "match"];

function chooseCard(s, cards) {
  let best = -1;
  cards.forEach((c, i) => {
    if (c.sold || cardProblem(s, c)) return;
    if (
      best < 0 ||
      CARD_ORDER.indexOf(c.kind) < CARD_ORDER.indexOf(cards[best].kind)
    )
      best = i;
  });
  return best;
}

const labelWorth = (id) => RARITY[LABELS[id].rarity];

function takeLabel(s) {
  const { labels } = s.reward;
  let at = 0;
  labels.forEach((id, i) => {
    if (labelWorth(id) > labelWorth(labels[at])) at = i;
  });
  if (s.labels.length < LABEL_SPACES) return { type: "takeLabel", i: at };
  const worst = s.labels.reduce(
    (a, l, i) => (labelWorth(l.id) < labelWorth(s.labels[a].id) ? i : a),
    0,
  );
  return labelWorth(s.labels[worst].id) < labelWorth(labels[at])
    ? { type: "sell", i: worst }
    : null;
}

const STOP_ORDER = ["chest", "boss", "rest", "shop", "elite", "event", "fight"];

export function autoAction(s) {
  switch (s.phase) {
    case "map": {
      const options = reachable(s);
      const rank = ({ type }) =>
        type === "elite" && s.hp < s.maxHp * 0.6 ? 9 : STOP_ORDER.indexOf(type);
      return {
        type: "travel",
        id: options.reduce((a, b) => (rank(b) < rank(a) ? b : a)).id,
      };
    }
    case "fight":
      return fightAction(s);
    case "chest":
    case "reward": {
      const { reward } = s;
      if (reward.labels.length && !reward.labelTaken) {
        const action = takeLabel(s);
        if (action) return action;
      }
      if (reward.cards.length && !reward.cardTaken) {
        const i = chooseCard(s, reward.cards);
        if (i >= 0) {
          return { type: "takeCard", i, target: aim(s, reward.cards[i]) };
        }
      }
      return { type: "leaveReward" };
    }
    case "shop": {
      const { shop } = s;
      for (const shelf of ["labels", "cards", "matches"]) {
        for (let i = 0; i < shop[shelf].length; i++) {
          const item = shop[shelf][i];
          if (item.sold || cardProblem(s, item)) continue;
          if (priceOf(s, item) > s.coins) continue;
          return { type: "buy", shelf, i, target: aim(s, item) };
        }
      }
      return { type: "leave" };
    }
    case "rest":
      return s.hp < s.maxHp * 0.7
        ? { type: "rest", choice: "heal" }
        : {
            type: "rest",
            choice: "whittle",
            v: 1,
            target: aim(s, { kind: "carve", v: 1 }),
          };
    case "event": {
      if (s.event.result) return { type: "eventDone" };
      const { options } = EVENTS[s.event.id];
      const i = options.findIndex((o) => !o.can || o.can(s));
      const card = optionCard(s.event, options[i]);
      return { type: "choose", i, target: card ? aim(s, card) : undefined };
    }
    default:
      return null;
  }
}

// Plays until the run ends. `onStep` sees every state on the way.
export function autoRun(options, onStep = () => {}, act = autoAction) {
  let s = newRun(options);
  for (let steps = 0; ; steps++) {
    if (steps > 20000) throw new Error(`stuck in ${s.phase}`);
    onStep(s);
    const action = act(s);
    if (!action) return s;
    let next;
    if (action.type === "set") {
      // Straight to a pick, without tapping one die at a time.
      next = {
        ...s,
        fight: {
          ...s.fight,
          table: s.fight.table.map((d, i) => ({
            ...d,
            picked: !!(action.mask & (1 << i)),
          })),
        },
      };
    } else next = runReducer(s, action);
    if (next === s) {
      throw new Error(`refused in ${s.phase}: ${JSON.stringify(action)}`);
    }
    s = next;
  }
}
