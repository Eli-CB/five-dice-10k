// Game state and turn flow as a pure reducer. Dice values are passed in with
// the action, so every situation can be reproduced in a test.
import {
  TARGET,
  DICE_COUNT,
  bestOption,
  scoreSelection,
  scoringOptions,
} from "./rules";

export const MAX_PLAYERS = 4;

export const rollValues = (count) =>
  Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1);

// phase: "ready"  - waiting for the first roll of a turn
//        "choose" - dice are on the table, player sets scoring ones aside
//        "bust"   - the roll scored nothing, turn points are lost
//        "won"    - somebody landed on exactly 10,000
// Players are given as { name, bot }, where bot is an id from roster.js or
// false for a person.
export function newGame(players) {
  return {
    phase: "ready",
    players: players.map(({ name, bot = false }) => ({
      name,
      bot,
      total: 0,
      turns: 0,
    })),
    current: 0,
    turnPoints: 0, // set aside on earlier rolls this turn, not yet banked
    table: [], // dice just rolled: { value, picked }
    kept: [], // values set aside since the last fresh five
    offer: null, // { from, points, dice } the next player may steal
    rolls: 0,
    lost: 0, // points lost to the latest bust
    last: null, // how the previous turn ended: { player, type, points }
  };
}

export const currentPlayer = (state) => state.players[state.current];

export const roomLeft = (state) =>
  TARGET - currentPlayer(state).total - state.turnPoints;

export const pickedPoints = (state) =>
  scoreSelection(state.table.filter((d) => d.picked).map((d) => d.value));

const hasPick = (state) => state.table.some((d) => d.picked);

// A pick is legal when every die in it scores and it does not pass 10,000.
export const pickIsLegal = (state) => {
  const points = pickedPoints(state);
  return points > 0 && points <= roomLeft(state);
};

export const pickIsInvalid = (state) => hasPick(state) && !pickIsLegal(state);

// Dice that are part of at least one legal pick.
export function usableDice(state) {
  const usable = new Set();
  scoringOptions(
    state.table.map((d) => d.value),
    roomLeft(state)
  ).forEach((option) => option.indexes.forEach((i) => usable.add(i)));
  return usable;
}

// How many dice the next roll uses. Five again once all of them have scored.
export function nextRollCount(state) {
  if (state.phase === "ready") return DICE_COUNT;
  const left = state.table.filter((d) => !d.picked).length;
  return left === 0 ? DICE_COUNT : left;
}

export const canSteal = (state) => state.phase === "ready" && !!state.offer;

export const canBank = (state) =>
  state.phase === "choose" && pickIsLegal(state);

export const canRoll = (state) =>
  state.phase === "ready" ||
  (state.phase === "choose" &&
    pickIsLegal(state) &&
    // At exactly 10,000 any further roll could only bust.
    pickedPoints(state) < roomLeft(state));

function land(state, values) {
  const next = {
    ...state,
    table: values.map((value) => ({ value, picked: false })),
    rolls: state.rolls + 1,
  };
  if (bestOption(values, roomLeft(next))) return { ...next, phase: "choose" };
  return {
    ...next,
    phase: "bust",
    lost: next.turnPoints,
    turnPoints: 0,
    players: withPlayer(next, (p) => ({ ...p, turns: p.turns + 1 })),
  };
}

const withPicked = (state, indexes) => ({
  ...state,
  table: state.table.map((d, i) => ({ ...d, picked: indexes.includes(i) })),
});

const withPlayer = (state, change) =>
  state.players.map((p, i) => (i === state.current ? change(p) : p));

const passTurn = (state, offer, last) => {
  const current = (state.current + 1) % state.players.length;
  const reachable =
    offer &&
    state.players.length > 1 &&
    // Stealing means rolling at least once more, so there has to be room.
    state.players[current].total + offer.points < TARGET;
  return {
    ...state,
    phase: "ready",
    current,
    turnPoints: 0,
    table: [],
    kept: [],
    lost: 0,
    last: { player: state.current, ...last },
    offer: reachable ? offer : null,
  };
};

export function reducer(state, action) {
  switch (action.type) {
    case "new":
      return newGame(action.players);

    case "leave":
      return null;

    case "toggle":
      if (state.phase !== "choose" || !usableDice(state).has(action.index)) {
        return state;
      }
      return {
        ...state,
        table: state.table.map((d, i) =>
          i === action.index ? { ...d, picked: !d.picked } : d
        ),
      };

    case "pickBest": {
      if (state.phase !== "choose") return state;
      const best = bestOption(
        state.table.map((d) => d.value),
        roomLeft(state)
      );
      return withPicked(state, best.indexes);
    }

    case "pick": {
      if (state.phase !== "choose") return state;
      const next = withPicked(state, action.indexes);
      return pickIsLegal(next) ? next : state;
    }

    // action.values always holds five numbers; only as many as needed are used.
    case "roll": {
      if (!canRoll(state)) return state;
      const values = action.values.slice(0, nextRollCount(state));
      if (state.phase === "ready") {
        return land({ ...state, offer: null, kept: [] }, values);
      }
      const picked = state.table.filter((d) => d.picked).map((d) => d.value);
      const allUsed = picked.length === state.table.length;
      return land(
        {
          ...state,
          turnPoints: state.turnPoints + pickedPoints(state),
          kept: allUsed ? [] : [...state.kept, ...picked],
        },
        values
      );
    }

    case "steal": {
      if (!canSteal(state)) return state;
      const { points, dice, kept } = state.offer;
      return land(
        { ...state, turnPoints: points, kept, offer: null },
        action.values.slice(0, dice)
      );
    }

    case "bank": {
      if (!canBank(state)) return state;
      const points = state.turnPoints + pickedPoints(state);
      const players = withPlayer(state, (p) => ({
        ...p,
        total: p.total + points,
        turns: p.turns + 1,
      }));
      if (players[state.current].total === TARGET) {
        return { ...state, players, phase: "won", turnPoints: 0 };
      }
      const picked = state.table.filter((d) => d.picked).map((d) => d.value);
      const allUsed = picked.length === state.table.length;
      return passTurn(
        { ...state, players },
        {
          from: currentPlayer(state).name,
          points,
          dice: nextRollCount(state),
          kept: allUsed ? [] : [...state.kept, ...picked],
        },
        { type: "bank", points }
      );
    }

    case "next":
      return state.phase === "bust"
        ? passTurn(state, null, { type: "bust", points: state.lost })
        : state;

    default:
      return state;
  }
}
