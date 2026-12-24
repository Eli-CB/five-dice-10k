// How each bot decides. They see only what a person sees and never know what
// the next roll will be. The strong ones work out what every choice is worth
// on average; the others follow a habit. Who they are lives in roster.js.
import {
  canBank,
  canRoll,
  canSteal,
  currentPlayer,
  nextRollCount,
  pickIsLegal,
  pickedPoints,
  roomLeft,
  rulesOf,
} from "./game";
import { DICE_COUNT, distinctRolls, scoringOptions } from "./rules";
import { styleOf } from "./roster";
import { TURNS_LEFT } from "./turnsLeft";

const STEP = 50; // every score is a multiple of this
// Finishing is worth more than the points alone, since it ends the game.
const WIN_BONUS = 500;

// For every distinct roll, its chance and the { points, next } choices it
// offers, where next is how many dice can be rolled afterwards.
let rollTables = null;

const buildRollTables = () =>
  [0, 1, 2, 3, 4, 5].map((count) =>
    count === 0
      ? []
      : distinctRolls(count).map(({ dice, chance }) => {
          const choices = new Map();
          scoringOptions(dice).forEach(({ indexes, points }) => {
            const next = count - indexes.length || DICE_COUNT;
            choices.set(`${points}:${next}`, { points, next });
          });
          return { chance, choices: [...choices.values()] };
        }),
  );

// What banking `points` is worth to a player who needs `room`, by goal.
// Without the exact finish, `points` past `room` are worth the same as `room`.
const GOALS = {
  // As many points as possible.
  points: (points, room) => points + (points === room ? WIN_BONUS : 0),
  // As few turns to the finish as possible, so where you stop matters too:
  // needing exactly 50 is a far worse spot than needing 500.
  finish: (points, room, exact) => {
    const left = exact ? TURNS_LEFT.exact : TURNS_LEFT.orMore;
    return left[room / STEP] - left[(room - points) / STEP];
  },
};

const bankValue = (points, room, goal, exact) =>
  GOALS[goal](Math.min(points, room), room, exact);

// values[count][points / STEP] is the average result of rolling `count` dice
// with `points` at stake, playing on as well as possible, for a player who
// needs `room` points to reach the target at the start of the turn.
export function solve(room, exact, valueOf) {
  if (!rollTables) rollTables = buildRollTables();
  const steps = room / STEP;
  const banked = Array.from({ length: steps + 1 }, (_, at) =>
    valueOf(at * STEP),
  );
  const values = Array.from(
    { length: DICE_COUNT + 1 },
    () => new Float64Array(steps + 1),
  );
  // Points only go up during a turn, so work down from the most at stake.
  for (let at = steps; at >= 0; at--) {
    for (let count = 1; count <= DICE_COUNT; count++) {
      let average = 0;
      for (const { chance, choices } of rollTables[count]) {
        let best = 0;
        for (const { points, next } of choices) {
          let then = at + points / STEP;
          if (then > steps) {
            if (exact) continue;
            then = steps;
          }
          best = Math.max(best, banked[then], values[next][then]);
        }
        average += chance * best;
      }
      values[count][at] = average;
    }
  }
  return values;
}

const valueCache = new Map();

// Average result of rolling `count` dice with `points` at stake.
export function rollValue(room, points, count, goal = "points", exact = true) {
  const key = `${goal}:${exact}:${room}`;
  if (!valueCache.has(key)) {
    valueCache.set(
      key,
      solve(room, exact, (banked) => bankValue(banked, room, goal, exact)),
    );
  }
  return valueCache.get(key)[count][Math.min(points, room) / STEP];
}

// A number from 0 to 1 that looks random but is fixed for a given position,
// so a bot that hesitates or blunders still announces what it then does.
export function whim(state, salt) {
  const text = [
    salt,
    state.rolls,
    state.current,
    state.turnPoints,
    ...state.players.map((p) => p.total),
    ...state.table.map((d) => d.value),
  ].join();
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  }
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
}

const need = (state) => rulesOf(state).target - currentPlayer(state).total;

const stealGain = (room, { points, dice }, goal, exact) =>
  rollValue(room, points, dice, goal, exact) -
  rollValue(room, 0, DICE_COUNT, goal, exact);

// What the next player could gain by stealing if we bank here.
function gift(state, points, next, goal) {
  const { target, exact, steal } = rulesOf(state);
  const following = (state.current + 1) % state.players.length;
  const room = target - state.players[following].total;
  if (steal === "off" || following === state.current) return 0;
  if (exact && points >= room) return 0;
  return Math.max(0, stealGain(room, { points, dice: next }, goal, exact));
}

const mostPoints = (options) =>
  options.reduce((best, o) =>
    o.points > best.points || (o.points === best.points && o.next > best.next)
      ? o
      : best,
  );

const highest = (options, value) =>
  options.reduce((best, o) => (value(o) > value(best) ? o : best));

// Each style answers three questions:
//   steal(state)        take the last player's roll?
//   pick(state, options) which option to set aside, as { indexes, points, next }
//   push(state, points, next) roll again instead of banking?
// `points` is always the total for the turn and `next` the dice left to roll.
// `spite` is how much it hurts to leave the next player a good steal.
function byTheOdds(goal, spite = 0) {
  const bank = (state, points, next) =>
    bankValue(points, need(state), goal, rulesOf(state).exact) -
    (spite && points < need(state)
      ? spite * gift(state, points, next, goal)
      : 0);
  const roll = (state, points, next) =>
    rollValue(need(state), points, next, goal, rulesOf(state).exact);
  return {
    steal: (state) =>
      stealGain(need(state), state.offer, goal, rulesOf(state).exact) > 0,
    pick: (state, options) =>
      highest(options, ({ points, next }) =>
        Math.max(bank(state, points, next), roll(state, points, next)),
      ),
    push: (state, points, next) =>
      roll(state, points, next) > bank(state, points, next),
  };
}

export const STYLES = {
  // Often grabs the wrong dice and changes their mind for no reason.
  rookie: {
    steal: (state) => whim(state, "steal") < 0.5,
    pick: (state, options) =>
      whim(state, "slip") < 0.4
        ? options[Math.floor(whim(state, "which") * options.length)]
        : mostPoints(options),
    push: (state, points) => {
      const wantsMore = points < 250;
      const losesNerve = whim(state, "nerve") < 0.2;
      return losesNerve ? !wantsMore : wantsMore;
    },
  },
  // Small, safe turns. Never steals.
  careful: {
    steal: () => false,
    pick: (state, options) => mostPoints(options),
    push: (state, points, next) => points < 200 && next >= 3,
  },
  // Will not stop below 800.
  gambler: {
    steal: () => true,
    pick: byTheOdds("points").pick,
    push: (state, points) => points < 800,
  },
  // Grabs every point on the table and stops at 500.
  hoarder: {
    steal: (state) => state.offer.points >= 500,
    pick: (state, options) => mostPoints(options),
    push: (state, points) => points < 500,
  },
  // Steals every single time.
  thief: { ...byTheOdds("points"), steal: () => true },
  // Three dice or more: roll. Fewer: bank.
  drill: {
    steal: (state) => state.offer.dice >= 3,
    pick: (state, options) => mostPoints(options),
    push: (state, points, next) => next >= 3,
  },
  odds: byTheOdds("points"),
  // Plays for the finish and hates leaving anything worth stealing.
  master: byTheOdds("finish", 0.3),
};

// The bot's next action, without dice values. Null once the game is over.
export function botAction(state, style = styleOf(currentPlayer(state).bot)) {
  const { steal, pick, push } = STYLES[style];
  switch (state.phase) {
    case "ready":
      return { type: canSteal(state) && steal(state) ? "steal" : "roll" };

    case "choose": {
      if (pickIsLegal(state)) {
        const points = state.turnPoints + pickedPoints(state);
        return {
          type:
            canRoll(state) &&
            (!canBank(state) || push(state, points, nextRollCount(state)))
              ? "roll"
              : "bank",
        };
      }
      const dice = state.table.map((d) => d.value);
      const options = scoringOptions(dice, roomLeft(state)).map((o) => ({
        indexes: o.indexes,
        points: state.turnPoints + o.points,
        next: dice.length - o.indexes.length || DICE_COUNT,
      }));
      return { type: "pick", indexes: pick(state, options).indexes };
    }

    case "bust":
      return { type: "next" };

    default:
      return null;
  }
}
