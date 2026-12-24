// The bot plays the odds: it works out what every choice is worth on average
// and takes the best one. It sees only what a person sees and never knows
// what the next roll will be.
import {
  canSteal,
  currentPlayer,
  nextRollCount,
  pickIsLegal,
  pickedPoints,
  roomLeft,
} from "./game";
import { DICE_COUNT, TARGET, scoringOptions } from "./rules";

const STEP = 50; // every score is a multiple of this
// Finishing is worth more than the points alone, since it ends the game.
const WIN_BONUS = 500;

// Every distinct roll of 1 to 5 dice, with its probability and the
// { points, next } choices it offers, where next is how many dice can be
// rolled afterwards.
let rollTables = null;

function buildRollTables() {
  const tables = [];
  for (let count = 1; count <= DICE_COUNT; count++) {
    const seen = new Map();
    const total = 6 ** count;
    for (let n = 0; n < total; n++) {
      const dice = [];
      for (let i = 0, rest = n; i < count; i++, rest = Math.floor(rest / 6)) {
        dice.push((rest % 6) + 1);
      }
      const key = dice.sort().join("");
      if (!seen.has(key)) seen.set(key, { dice, ways: 0 });
      seen.get(key).ways++;
    }
    tables[count] = [...seen.values()].map(({ dice, ways }) => {
      const choices = new Map();
      scoringOptions(dice).forEach(({ indexes, points }) => {
        const next = count - indexes.length || DICE_COUNT;
        choices.set(`${points}:${next}`, { points, next });
      });
      return { chance: ways / total, choices: [...choices.values()] };
    });
  }
  return tables;
}

const bankValue = (points, room) =>
  points + (points === room ? WIN_BONUS : 0);

// values[count][points / STEP] is the average result of rolling `count` dice
// with `points` at stake, playing on as well as possible, for a player who
// needs `room` points to reach the target at the start of the turn.
const valueCache = new Map();

function rollValuesFor(room) {
  if (valueCache.has(room)) return valueCache.get(room);
  if (!rollTables) rollTables = buildRollTables();
  const steps = room / STEP;
  const values = Array.from({ length: DICE_COUNT + 1 }, () =>
    new Float64Array(steps + 1)
  );
  // Points only go up during a turn, so work down from the most at stake.
  // At `room` itself every roll busts, which the zeros already say.
  for (let at = steps - 1; at >= 0; at--) {
    for (let count = 1; count <= DICE_COUNT; count++) {
      let average = 0;
      for (const { chance, choices } of rollTables[count]) {
        let best = 0;
        for (const { points, next } of choices) {
          const then = at + points / STEP;
          if (then > steps) continue;
          best = Math.max(
            best,
            bankValue(then * STEP, room),
            values[next][then]
          );
        }
        average += chance * best;
      }
      values[count][at] = average;
    }
  }
  valueCache.set(room, values);
  return values;
}

// Average result of rolling `count` dice with `points` at stake.
export const rollValue = (room, points, count) =>
  rollValuesFor(room)[count][points / STEP];

// The bot's next action, without dice values. Null once the game is over.
export function botAction(state) {
  const room = TARGET - currentPlayer(state).total;
  switch (state.phase) {
    case "ready": {
      const steal =
        canSteal(state) &&
        rollValue(room, state.offer.points, state.offer.dice) >
          rollValue(room, 0, DICE_COUNT);
      return { type: steal ? "steal" : "roll" };
    }

    case "choose": {
      if (pickIsLegal(state)) {
        const points = state.turnPoints + pickedPoints(state);
        const push = rollValue(room, points, nextRollCount(state));
        return { type: push > bankValue(points, room) ? "roll" : "bank" };
      }
      const dice = state.table.map((d) => d.value);
      let best = null;
      scoringOptions(dice, roomLeft(state)).forEach((option) => {
        const points = state.turnPoints + option.points;
        const next = dice.length - option.indexes.length || DICE_COUNT;
        const value = Math.max(
          bankValue(points, room),
          rollValue(room, points, next)
        );
        if (!best || value > best.value) {
          best = { value, indexes: option.indexes };
        }
      });
      return { type: "pick", indexes: best.indexes };
    }

    case "bust":
      return { type: "next" };

    default:
      return null;
  }
}
