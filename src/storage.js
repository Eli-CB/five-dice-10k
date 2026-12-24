// Saved in the browser so a locked phone or a refresh does not lose the game.
// Storage can be missing or blocked, in which case the game just isn't saved.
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

export const loadBest = () => {
  const best = read(BEST_KEY);
  return Number.isInteger(best) && best > 0 ? best : null;
};
export const saveBest = (turns) => write(BEST_KEY, turns);
