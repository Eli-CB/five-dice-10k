// Seeded randomness. The generator's state lives in the run itself, so a run
// replays the same way from its seed and a reload can't change a roll.
export function random(s) {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const randomInt = (s, n) => Math.floor(random(s) * n);
export const pickOne = (s, list) => list[randomInt(s, list.length)];

export function shuffle(s, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(s, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Picks a key from { key: weight }.
export function weighted(s, weights) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  let at = random(s) * entries.reduce((sum, [, w]) => sum + w, 0);
  for (const [key, w] of entries) {
    at -= w;
    if (at < 0) return key;
  }
  return entries[entries.length - 1][0];
}

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  }
  return h | 0;
}
