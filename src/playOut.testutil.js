import { botAction } from "./bot";
import { newGame, reducer, rollValues } from "./game";

// Plays a full game; throws when a bot tries something illegal.
export function playOut(ids, first = 0, onStep = () => {}, rules) {
  let s = newGame(
    ids.map((bot) => ({ name: bot, bot })),
    rules,
  );
  s.current = first;
  let steps = 0;
  while (s.phase !== "won") {
    if (++steps > 50000) throw new Error("game never ended");
    onStep(s);
    const next = reducer(s, { ...botAction(s), values: rollValues(5) });
    if (next === s) throw new Error(`${ids[s.current]} got stuck`);
    s = next;
  }
  onStep(s);
  return ids[s.current];
}
