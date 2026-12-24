// Game state and turn flow as a pure reducer. Dice values are passed in with
// the action, so every situation can be reproduced in a test.
import {
  DEFAULT_RULES,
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
//        "won"    - somebody finished
// Players are given as { name, bot }, where bot is an id from roster.js or
// false for a person.
export function newGame(players, rules = DEFAULT_RULES) {
  return {
    rules,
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
    offer: null, // { from, player, points, dice, kept } up for stealing
    stolen: null, // { player, points } when this turn began with a steal
    rolls: 0,
    lost: 0, // points lost to the latest bust
    last: null, // how the previous turn ended: { player, type, points }
  };
}

export const currentPlayer = (state) => state.players[state.current];

// Games saved before there were house rules don't have any.
export const rulesOf = (state) => state.rules || DEFAULT_RULES;

// Points still needed to finish, counting what is at stake this turn.
export const pointsToGo = (state) =>
  rulesOf(state).target - currentPlayer(state).total - state.turnPoints;

// The most a pick may be worth.
export const roomLeft = (state) =>
  rulesOf(state).exact ? pointsToGo(state) : Infinity;

export const pickedPoints = (state) =>
  scoreSelection(state.table.filter((d) => d.picked).map((d) => d.value));

// A pick is legal when every die in it scores and it does not pass 10,000.
export const pickIsLegal = (state) => {
  const points = pickedPoints(state);
  return points > 0 && points <= roomLeft(state);
};

// Dice that are part of at least one legal pick.
export function usableDice(state) {
  const usable = new Set();
  scoringOptions(
    state.table.map((d) => d.value),
    roomLeft(state),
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

const finishes = (state) => pickedPoints(state) >= pointsToGo(state);

// False while a player at 0 has not made the opening score in this turn.
export const isOpen = (state) =>
  currentPlayer(state).total > 0 ||
  finishes(state) ||
  state.turnPoints + pickedPoints(state) >= rulesOf(state).opening;

export const canBank = (state) =>
  state.phase === "choose" && pickIsLegal(state) && isOpen(state);

export const canRoll = (state) =>
  state.phase === "ready" ||
  (state.phase === "choose" &&
    pickIsLegal(state) &&
    // With enough to finish, a further roll could only lose it.
    !finishes(state));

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

// Which dice are picked after tapping one. Dice that only score together move
// together, so the pick always scores: adding takes the smallest scoring set
// that includes the tapped die, removing keeps the largest one without it.
function pickAfterTap(state, index) {
  const options = scoringOptions(
    state.table.map((d) => d.value),
    roomLeft(state),
  ).map((o) => o.indexes);
  const picked = state.table
    .map((d, i) => (d.picked ? i : -1))
    .filter((i) => i >= 0);
  const bySize = (a, b) => a.length - b.length;
  if (picked.includes(index)) {
    const smaller = options.filter(
      (o) => !o.includes(index) && o.every((i) => picked.includes(i)),
    );
    return smaller.sort(bySize).pop() || [];
  }
  const withIt = options.filter((o) => o.includes(index)).sort(bySize);
  // If it can't join the current pick (no room left), start over with it.
  return withIt.find((o) => picked.every((i) => o.includes(i))) || withIt[0];
}

const withPlayer = (state, change) =>
  state.players.map((p, i) => (i === state.current ? change(p) : p));

const passTurn = (state, offer, last) => {
  const current = (state.current + 1) % state.players.length;
  const { target, exact, steal } = rulesOf(state);
  const reachable =
    offer &&
    steal !== "off" &&
    state.players.length > 1 &&
    // Stealing means rolling at least once more, so there has to be room.
    (!exact || state.players[current].total + offer.points < target);
  return {
    ...state,
    phase: "ready",
    current,
    turnPoints: 0,
    table: [],
    kept: [],
    lost: 0,
    last: { player: state.current, ...last },
    stolen: null,
    offer: reachable ? offer : null,
  };
};

export function reducer(state, action) {
  switch (action.type) {
    case "new":
      return newGame(action.players, action.rules);

    case "leave":
      return null;

    case "tap": {
      if (state.phase !== "choose") return state;
      const indexes = pickAfterTap(state, action.index);
      return indexes ? withPicked(state, indexes) : state;
    }

    case "pickBest": {
      if (state.phase !== "choose") return state;
      const best = bestOption(
        state.table.map((d) => d.value),
        roomLeft(state),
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
        values,
      );
    }

    case "steal": {
      if (!canSteal(state)) return state;
      const { player, points, dice, kept } = state.offer;
      return land(
        {
          ...state,
          turnPoints: points,
          kept,
          offer: null,
          stolen: { player, points },
        },
        action.values.slice(0, dice),
      );
    }

    case "bank": {
      if (!canBank(state)) return state;
      const points = state.turnPoints + pickedPoints(state);
      const { target, steal } = rulesOf(state);
      const players = withPlayer(state, (p) => ({
        ...p,
        total: p.total + points,
        turns: p.turns + 1,
      }));
      if (steal === "take" && state.stolen) {
        const { player, points: taken } = state.stolen;
        const victim = players[player];
        players[player] = {
          ...victim,
          total: Math.max(0, victim.total - taken),
        };
      }
      if (players[state.current].total >= target) {
        return { ...state, players, phase: "won", turnPoints: 0 };
      }
      const picked = state.table.filter((d) => d.picked).map((d) => d.value);
      const allUsed = picked.length === state.table.length;
      return passTurn(
        { ...state, players },
        {
          from: currentPlayer(state).name,
          player: state.current,
          points,
          dice: nextRollCount(state),
          kept: allUsed ? [] : [...state.kept, ...picked],
        },
        { type: "bank", points },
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
