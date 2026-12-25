import { BOXES } from "./boxes";
import { hashSeed } from "./rng";
import {
  NO_RECORDS,
  isUnlocked,
  loadRecords,
  loadRun,
  noteProgress,
  noteResult,
  saveRecords,
  saveRun,
  today,
  topWind,
} from "./records";
import { newRun, runReducer } from "./run";

beforeEach(() => window.localStorage.clear());

const run = (changes = {}) => {
  const s = newRun({ box: "original", seed: 5, id: "a" });
  return { ...s, ...changes, stats: { ...s.stats, ...changes.stats } };
};
const box = (id) => BOXES.find((b) => b.id === id);
const lost = (changes) =>
  run({
    phase: "lost",
    floor: 6,
    fight: { enemy: { id: "moth" } },
    ...changes,
  });
const won = (changes) =>
  run({ phase: "won", won: true, floor: 27, stats: { bosses: 3 }, ...changes });

test("a run in progress comes back as it was", () => {
  let s = newRun({ box: "royal", wind: 3, seed: 9 });
  s = runReducer(s, {
    type: "travel",
    id: s.map.nodes.find((n) => n.row === 0).id,
  });
  s = runReducer(s, { type: "roll" });
  saveRun(s);
  expect(loadRun()).toEqual({ ...s, beats: [] });
  saveRun(null);
  expect(loadRun()).toBe(null);
});

test("a broken save is ignored", () => {
  const save = (text) =>
    window.localStorage.setItem("five-dice-10k:run:v1", text);
  save("{nonsense");
  expect(loadRun()).toBe(null);
  save("{}");
  expect(loadRun()).toBe(null);
  save(JSON.stringify({ ...run({}), labels: [{ id: "gone" }] }));
  expect(loadRun()).toBe(null);
  window.localStorage.setItem("five-dice-10k:run-records:v1", '{"runs":"x"}');
  expect(loadRecords()).toEqual(NO_RECORDS);
});

test("records survive a reload", () => {
  const records = noteResult(NO_RECORDS, lost({ daily: "2026-01-02" }));
  saveRecords(records);
  expect(loadRecords()).toEqual(records);
});

test("a run only counts once", () => {
  const once = noteResult(NO_RECORDS, lost({ stats: { best: 900 } }));
  expect(once).toMatchObject({ runs: 1, wins: 0, best: 900, far: 6 });
  expect(once.history[0].beatenBy).toBe("moth");
  expect(noteResult(once, lost())).toBe(once);
});

test("going on after a win is still one run and one win", () => {
  const first = noteResult(NO_RECORDS, won());
  expect(first).toMatchObject({ runs: 1, wins: 1, bosses: 3 });
  const later = noteResult(
    first,
    won({
      phase: "lost",
      floor: 40,
      stats: { bosses: 4 },
      fight: lost().fight,
    }),
  );
  expect(later).toMatchObject({ runs: 1, wins: 1, bosses: 4, far: 40 });
  expect(later.history).toHaveLength(1);
});

test("boxes and winds open up", () => {
  expect(isUnlocked(NO_RECORDS, box("original"))).toBe(true);
  expect(isUnlocked(NO_RECORDS, box("safety"))).toBe(false);
  expect(topWind(NO_RECORDS)).toBe(0);
  const after = noteResult(NO_RECORDS, won());
  expect(isUnlocked(after, box("safety"))).toBe(true);
  expect(isUnlocked(after, box("royal"))).toBe(true);
  expect(isUnlocked(after, box("stormproof"))).toBe(false);
  expect(after.history[0].unlocked).toEqual(["safety", "royal"]);
  expect(topWind(after)).toBe(1);
});

test("finds are kept while the run is still going", () => {
  const s = run({ found: ["aces"], beaten: ["moth", "moth"] });
  const after = noteProgress(NO_RECORDS, s);
  expect(after).toMatchObject({ runs: 0, found: ["aces"], beaten: ["moth"] });
  expect(noteProgress(after, s)).toBe(after);
});

test("the daily keeps the best try of the day", () => {
  const daily = "2026-01-02";
  let r = noteResult(NO_RECORDS, lost({ daily, floor: 9 }));
  r = noteResult(r, lost({ id: "b", daily, floor: 4 }));
  expect(r.daily).toEqual({ date: daily, won: false, floor: 9 });
  r = noteResult(r, lost({ id: "c", daily: "2026-01-03", floor: 2 }));
  expect(r.daily).toEqual({ date: "2026-01-03", won: false, floor: 2 });
  expect(today(new Date(2026, 0, 2))).toBe(daily);
  expect(hashSeed(daily)).not.toBe(hashSeed("2026-01-03"));
});
