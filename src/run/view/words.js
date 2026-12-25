// Everything the run says about itself in words.
import { ENEMIES } from "../enemies";
import {
  ROLL_HEAT,
  enemyMove,
  enemyOf,
  guardPerDie,
  hitOf,
  pickedWay,
  rollProblem,
} from "../fight";
import { partName } from "../scoring";

export const fmt = (n) => Math.round(n * 100) / 100 + "";
export const big = (n) => Math.round(n).toLocaleString("en-US");
export const plural = (n, word, many = `${word}s`) =>
  `${n} ${n === 1 ? word : many}`;
export const diceWord = (n) => plural(n, "die", "dice");

// Effects a label, an ink or a match hands out.
export function fxText(fx) {
  return [
    fx.points && `+${big(fx.points)}`,
    fx.heat && `+${fmt(fx.heat)} Heat`,
    fx.times && `×${fx.times} Heat`,
    fx.block && `+${fx.block} block`,
    fx.coins && `+${plural(fx.coins, "coin")}`,
    fx.heal && `+${fx.heal} health`,
    fx.burn && `+${fx.burn} Burn`,
    fx.dmg && `${big(fx.dmg)} damage`,
    fx.match && "A match!",
  ]
    .filter(Boolean)
    .join(", ");
}

// What an enemy's move comes down to, as [icon, text, long text].
export function moveSigns(s, move) {
  const signs = [];
  const add = (...sign) => signs.push(sign);
  if (move.charge)
    add("charge", "Getting ready", "getting ready for a big hit");
  if (move.dmg) {
    const hit = hitOf(s, move);
    add(
      "attack",
      move.times ? `${hit}×${move.times}` : `${hit}`,
      move.times ? `hits for ${hit}, ${move.times} times` : `hits for ${hit}`,
    );
  }
  if (move.shield)
    add("block", big(move.shield), `shields itself for ${big(move.shield)}`);
  if (move.heal) add("heal", big(move.heal), `heals ${big(move.heal)}`);
  if (move.str)
    add("up", `+${move.str}`, `hits ${move.str} harder from now on`);
  if (move.steal)
    add("steal", `${move.steal}`, `steals ${plural(move.steal, "coin")}`);
  if (move.snatch) add("snatch", "1 die", "takes one of your dice");
  if (move.web)
    add("web", diceWord(move.web), `ties up ${diceWord(move.web)} next turn`);
  if (move.damp) add("damp", "Damp", "dampens your next turn");
  if (move.soot)
    add(
      "soot",
      `${move.soot}`,
      `blackens ${plural(move.soot, "face")} for this fight`,
    );
  return signs;
}

export const moveText = (s, move) =>
  moveSigns(s, move)
    .map(([, , text]) => text)
    .join(", ");

export const incoming = (s) => {
  const move = enemyMove(s);
  return move.dmg && !s.fight.enemy.stun
    ? hitOf(s, move) * (move.times || 1)
    : 0;
};

const lower = (text) => text[0].toLowerCase() + text.slice(1);
const capital = (text) => text[0].toUpperCase() + text.slice(1);

// "Three 2s and a 1"
export const wayName = (way) =>
  capital(
    way.parts
      .map(partName)
      .map((name, i) => (i ? lower(name) : name))
      .join(way.parts.length > 2 ? ", " : " and "),
  );

// The line under the dice while something is being counted.
export function beatText(beat, s, labelName) {
  const { type, fx } = beat;
  const { name } = ENEMIES[s.fight.enemy.id];
  switch (type) {
    case "part":
      return `${beat.name}: ${fxText(fx)}`;
    case "give":
      return beat.by.label !== undefined
        ? `${labelName(beat.by.label)}: ${fxText(fx)}`
        : fxText(fx);
    case "rollon":
      return "Rolling on...";
    case "guard":
      return `Your dice block ${beat.amount}.`;
    case "hit":
      return beat.burn
        ? `${name} burns for ${big(beat.amount)}.`
        : beat.amount === 0
          ? "Not a scratch."
          : `${big(beat.amount)} damage!`;
    case "hurt":
      return beat.amount === 0
        ? "Blocked!"
        : beat.blocked
          ? `${name} hits you for ${beat.amount}. ${beat.blocked} blocked.`
          : `${name} hits you for ${beat.amount}.`;
    case "enemy":
      return `${name} ${enemyFx(fx)}.`;
    case "bust":
      return "Burnt out.";
    case "stunned":
      return `${name} is caught in the storm.`;
    case "saved":
      return "Safety Match! Those dice roll again.";
    case "phoenix":
      return "The Phoenix brings you back!";
    case "win":
      return beat.exact ? "An exact finish!" : `${name} is out!`;
    default:
      return "";
  }
}

const enemyFx = (fx) =>
  [
    fx.charge && "gets ready",
    fx.str && `hits ${fx.str} harder now`,
    fx.shield && `gains a shield of ${big(fx.shield)}`,
    fx.heal && `heals ${big(fx.heal)}`,
    fx.steal && `steals ${plural(fx.steal, "coin")}`,
    fx.snatch && "takes one of your dice",
    fx.returned && "drops your die",
    fx.soot && `blackens ${plural(fx.soot, "face")}`,
    fx.web && `ties up ${diceWord(fx.web)}`,
    fx.damp && "makes everything damp",
  ]
    .filter(Boolean)
    .join(", ");

// The line under the dice while it's the player's move.
export function fightText(s, pre) {
  const f = s.fight;
  if (f.phase === "bust") {
    return f.lost > 0
      ? `Nothing scores. ${big(f.lost)} damage goes up in smoke.`
      : "Nothing scores.";
  }
  if (f.phase === "ready") {
    const notes = [
      f.ban && `${f.ban}s score nothing this turn.`,
      f.webbed.length > 0 && `${diceWord(f.webbed.length)} tied up.`,
      f.stolen !== null && `${enemyOf(s).name} has one of your dice.`,
      f.damp > 0 && "It's damp: rolling on gives no Heat at first.",
    ].filter(Boolean);
    return notes.join(" ") || "Your turn. Roll when you're ready.";
  }
  if (!pre) return "Tap the dice you want to keep.";
  const what = wayName(pickedWay(s));
  const need = f.enemy.hp + f.enemy.shield;
  if (pre.damage === need) return `${what}. Bank for an exact finish!`;
  if (pre.damage > need) return `${what}. Bank to finish it!`;
  const problem = rollProblem(s);
  if (problem) return `${what}. ${problem}`;
  const hit = incoming(s);
  if (!hit) return `${what}. Bank it, or roll on?`;
  return `${what}. Banking blocks ${Math.min(pre.block, hit)} of ${hit}.`;
}

// Hints for somebody's very first fight.
export function coachText(s, pre) {
  const f = s.fight;
  if (f.phase === "ready") {
    return f.turn === 1
      ? "Beat the enemy before your health runs out. Roll!"
      : `Every die you leave unrolled blocks ${guardPerDie(s)} damage.`;
  }
  if (f.phase !== "choose") return null;
  if (!pre) {
    return "Tap dice that score: 1s and 5s do on their own, others need three alike.";
  }
  if (f.turn <= 2 && f.rolls === 1) {
    return `Bank to hit for Points × Heat, or roll the rest for ${ROLL_HEAT} more Heat.`;
  }
  return null;
}
