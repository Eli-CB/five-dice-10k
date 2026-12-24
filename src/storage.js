// Saved in the browser so a locked phone or a refresh does not lose the game.
// Storage can be missing or blocked, in which case the game just isn't saved.
import { DEFAULT_RULES } from "./rules";
import { ROSTER } from "./roster";
import { cleanSettings } from "./settings";

const SETTINGS_KEY = "five-dice-10k:settings:v1";
const SEATS_KEY = "five-dice-10k:seats:v1";
const GAME_KEY = "five-dice-10k:game:v1";
const BEATEN_KEY = "five-dice-10k:beaten-bots";
const BEST_KEY = "five-dice-10k:best-solo-turns";

function read(key) {
  try {
    return JSON.parse(window.localStorage.getItem(key));
  } catch (e) {
    return null;
  }
}

function write(key, value) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    // Not saved; nothing useful to do about it.
  }
}

export const loadGame = () => {
  const game = read(GAME_KEY);
  return game && Array.isArray(game.players) && Array.isArray(game.table)
    ? game
    : null;
};
export const saveGame = (game) => write(GAME_KEY, game);

// Ids of the bots a person has beaten on this device.
export const loadBeaten = () => {
  const ids = read(BEATEN_KEY);
  return Array.isArray(ids) ? ids : [];
};
export const saveBeaten = (ids) => write(BEATEN_KEY, ids);

// Fewest turns to finish a solo game, kept apart for each set of rules that
// makes a difference when playing alone: { key: { label, turns } }.
const soloKey = ({ target, exact, opening }) =>
  [target, exact ? "exact" : "or-more", opening].join(":");

const soloLabel = ({ target, exact, opening }) =>
  [
    `${target.toLocaleString("en-US")} points`,
    !exact && "no exact finish",
    opening > 0 && `${opening.toLocaleString("en-US")} to open`,
  ]
    .filter(Boolean)
    .join(", ");

export function loadBestScores() {
  const best = read(BEST_KEY);
  // Before there were house rules this was a single number.
  if (Number.isInteger(best) && best > 0) {
    return {
      [soloKey(DEFAULT_RULES)]: {
        label: soloLabel(DEFAULT_RULES),
        turns: best,
      },
    };
  }
  return best && typeof best === "object" ? best : {};
}

export const bestFor = (scores, rules) => {
  const entry = scores[soloKey(rules)];
  return entry ? entry.turns : null;
};

export const withBest = (scores, rules, turns) => ({
  ...scores,
  [soloKey(rules)]: { label: soloLabel(rules), turns },
});

export const saveBestScores = (scores) => write(BEST_KEY, scores);

export const loadSettings = () => cleanSettings(read(SETTINGS_KEY));
export const saveSettings = (settings) => write(SETTINGS_KEY, settings);

export function clearRecords() {
  write(BEST_KEY, null);
  write(BEATEN_KEY, null);
}

// Who played last time, so the next game is one tap away.
const FIRST_SEATS = {
  count: 1,
  names: ["", "", "", ""],
  bots: [false, "dot", "lou", "magpie"],
};

export function loadSeats() {
  const saved = read(SEATS_KEY);
  const isBot = (id) => ROSTER.some((b) => b.id === id);
  const valid =
    saved &&
    [1, 2, 3, 4].includes(saved.count) &&
    Array.isArray(saved.names) &&
    saved.names.length === 4 &&
    saved.names.every((n) => typeof n === "string") &&
    Array.isArray(saved.bots) &&
    saved.bots.length === 4 &&
    saved.bots.every((id, i) => id === false || (i > 0 && isBot(id)));
  return valid ? saved : FIRST_SEATS;
}
export const saveSeats = (seats) => write(SEATS_KEY, seats);
