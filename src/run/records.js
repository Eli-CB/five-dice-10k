// What stays after a run is over: wins, finds and the last few results. Also
// keeps the run in progress. Everything lives in the browser.
import { BOXES, MAX_WIND } from "./boxes";
import { ENEMIES } from "./enemies";
import { LABELS } from "./labels";

const RUN_KEY = "five-dice-10k:run:v1";
const RECORDS_KEY = "five-dice-10k:run-records:v1";
const HISTORY = 10;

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
    // Not saved; the run still works, it just won't survive a reload.
  }
}

const PHASES = "map fight reward shop rest event chest won lost".split(" ");

// A saved run, without the steps that were already shown.
export function loadRun() {
  const run = read(RUN_KEY);
  const ok =
    run &&
    PHASES.includes(run.phase) &&
    run.map &&
    Array.isArray(run.dice) &&
    Array.isArray(run.labels) &&
    run.labels.every((l) => LABELS[l.id]) &&
    (!run.fight || ENEMIES[run.fight.enemy.id]);
  return ok ? { ...run, beats: [] } : null;
}

export const saveRun = (run) => write(RUN_KEY, run && { ...run, beats: [] });

export const NO_RECORDS = {
  runs: 0,
  wins: 0,
  bosses: 0,
  best: 0, // hardest single hit
  far: 0, // most stops in one run
  winds: {}, // hardest wind beaten, by box
  found: [], // labels held at some point
  beaten: [], // enemies beaten
  daily: null, // { date, won, floor }, the best of the last day it was played
  history: [], // the last few runs, newest first
};

export function loadRecords() {
  const saved = read(RECORDS_KEY);
  if (!saved || typeof saved !== "object") return NO_RECORDS;
  const records = { ...NO_RECORDS };
  Object.keys(NO_RECORDS).forEach((key) => {
    const like = NO_RECORDS[key];
    const value = saved[key];
    const fits =
      key === "daily"
        ? value && typeof value === "object"
        : Array.isArray(like)
          ? Array.isArray(value)
          : value !== null && typeof value === typeof like;
    if (fits) records[key] = value;
  });
  return records;
}

export const saveRecords = (records) => write(RECORDS_KEY, records);
export const clearRunRecords = () => write(RECORDS_KEY, null);

const union = (a, b) => [...new Set([...a, ...b])];

// Things worth keeping even if the run is still going.
export function noteProgress(records, run) {
  const found = union(records.found, run.found);
  const beaten = union(records.beaten, run.beaten);
  return found.length === records.found.length &&
    beaten.length === records.beaten.length
    ? records
    : { ...records, found, beaten };
}

// Writes a run into the records. The same run can be noted again, when it goes
// on after Queen Six; it still counts as one run and at most one win.
export function noteResult(records, run) {
  const { id, stats, won, box, wind, daily, floor, phase } = run;
  const last = records.history[0];
  const before = last && last.id === id ? last : null;
  if (before && before.floor === floor && before.phase === phase) {
    return records;
  }
  const after = {
    ...noteProgress(records, run),
    runs: records.runs + (before ? 0 : 1),
    wins: records.wins + (won && !(before && before.won) ? 1 : 0),
    bosses: records.bosses + stats.bosses - (before ? before.bosses : 0),
    best: Math.max(records.best, stats.best),
    far: Math.max(records.far, floor),
    winds: won
      ? { ...records.winds, [box]: Math.max(wind, records.winds[box] ?? 0) }
      : records.winds,
  };
  if (daily) {
    const same = records.daily && records.daily.date === daily;
    after.daily = {
      date: daily,
      won: won || !!(same && records.daily.won),
      floor: Math.max(floor, same ? records.daily.floor : 0),
    };
  }
  const result = {
    id,
    box,
    wind,
    won,
    phase,
    floor,
    bosses: stats.bosses,
    best: stats.best,
    beatenBy: phase === "lost" ? run.fight.enemy.id : null,
    unlocked: BOXES.filter(
      (b) => !isUnlocked(records, b) && isUnlocked(after, b),
    ).map((b) => b.id),
  };
  const rest = before ? records.history.slice(1) : records.history;
  after.history = [result, ...rest].slice(0, HISTORY);
  return after;
}

export const isUnlocked = (records, box) =>
  !box.unlock || box.unlock.met(records);

// A wind opens once the one before it is beaten, with any box.
export const topWind = (records) =>
  Math.min(MAX_WIND, Math.max(-1, ...Object.values(records.winds)) + 1);

// The daily run: the same seed for everybody, by the local date.
export function today(now = new Date()) {
  const two = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}
