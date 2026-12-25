// Sound and vibration. Sounds are made on the spot, so there is nothing to
// download, and which one to play follows from what changed in the game.
import { useEffect, useRef } from "react";

const VOLUME = { off: 0, quiet: 0.25, loud: 0.8 };
const BUZZ = {
  roll: 25,
  bank: 45,
  bust: [70, 50, 70],
  win: [60, 40, 60, 40, 160],
};

const picks = (state) => state.table.map((d) => (d.picked ? 1 : 0)).join("");

// What just happened between two states: an event name, or null.
export function eventBetween(before, after) {
  if (!before || !after || before === after) return null;
  if (after.phase === "won") return before.phase === "won" ? null : "win";
  if (after.rolls > before.rolls) {
    return after.phase === "bust" ? "bust" : "roll";
  }
  if (after.rolls < before.rolls) return null; // a new game
  if (after.last !== before.last && after.last && after.last.type === "bank") {
    return "bank";
  }
  return after.phase === "choose" && picks(after) !== picks(before)
    ? "pick"
    : null;
}

let audio = null;

// Browsers only allow sound that starts from a tap, so get ready on the first.
function unlock() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    if (!audio) audio = new Audio();
    if (audio.state !== "running") audio.resume().catch(() => {});
  } catch (e) {
    audio = null; // no sound on this device
  }
}

function tone(
  out,
  { from, to = from, at = 0, length, type = "triangle", gain = 1 },
) {
  const start = audio.currentTime + at;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + length);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(amp).connect(out);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

// One die knocking on the table: a very short burst of filtered noise.
function knock(out, at, pitch) {
  const size = Math.floor(audio.sampleRate * 0.05);
  const buffer = audio.createBuffer(1, size, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / size) ** 4;
  }
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = pitch;
  filter.Q.value = 2;
  source.connect(filter).connect(out);
  source.start(audio.currentTime + at);
}

const rattle = (out) =>
  [0, 0.06, 0.11, 0.19, 0.25, 0.34, 0.42].forEach((at, i) =>
    knock(out, at, 1300 + ((i * 370) % 900)),
  );

// Each sound gets the output and, for sounds that climb, a step from 0 up.
const climb = (from, step) => from * 2 ** (Math.min(step, 24) / 12);

const SOUNDS = {
  roll: rattle,
  pick: (out) => tone(out, { from: 520, to: 700, length: 0.07, gain: 0.5 }),
  bank: (out) => {
    tone(out, { from: 660, length: 0.14, gain: 0.6 });
    tone(out, { from: 990, at: 0.1, length: 0.28, gain: 0.6 });
  },
  bust: (out) => {
    rattle(out);
    tone(out, { from: 230, to: 80, at: 0.5, length: 0.45, gain: 0.9 });
  },
  win: (out) =>
    [523, 659, 784, 1047].forEach((from, i) =>
      tone(out, { from, at: i * 0.13, length: i === 3 ? 0.7 : 0.2, gain: 0.7 }),
    ),

  // Runs
  chip: (out, step) =>
    tone(out, { from: climb(440, step), length: 0.12, gain: 0.55 }),
  label: (out, step) => {
    tone(out, { from: climb(554, step), length: 0.1, gain: 0.45 });
    tone(out, { from: climb(831, step), at: 0.05, length: 0.14, gain: 0.35 });
  },
  heat: (out, step) =>
    tone(out, {
      from: climb(200, step),
      to: climb(400, step),
      length: 0.16,
      type: "sawtooth",
      gain: 0.22,
    }),
  guard: (out) => {
    knock(out, 0, 700);
    tone(out, { from: 330, length: 0.12, type: "square", gain: 0.15 });
  },
  slam: (out) => {
    knock(out, 0, 320);
    knock(out, 0.02, 180);
    tone(out, { from: 170, to: 45, length: 0.35, gain: 1 });
  },
  hurt: (out) => {
    knock(out, 0, 420);
    tone(out, { from: 210, to: 90, length: 0.25, type: "square", gain: 0.25 });
  },
  sizzle: (out) =>
    [0, 0.03, 0.07, 0.1, 0.15, 0.2].forEach((at, i) =>
      knock(out, at, 2600 + i * 300),
    ),
  coin: (out) => {
    tone(out, { from: 988, length: 0.08, gain: 0.4 });
    tone(out, { from: 1319, at: 0.07, length: 0.25, gain: 0.4 });
  },
  heal: (out) =>
    tone(out, { from: 392, to: 784, length: 0.3, type: "sine", gain: 0.6 }),
  growl: (out) =>
    tone(out, { from: 120, to: 160, length: 0.3, type: "sawtooth", gain: 0.2 }),
  strike: (out) => {
    [0, 0.02, 0.04, 0.06, 0.08, 0.1].forEach((at) => knock(out, at, 3200));
    tone(out, { from: 300, to: 900, at: 0.1, length: 0.25, gain: 0.35 });
  },
  lose: (out) =>
    [392, 330, 262, 196].forEach((from, i) =>
      tone(out, { from, at: i * 0.2, length: i === 3 ? 0.9 : 0.25, gain: 0.6 }),
    ),
};

export function playSound(name, level, step = 0) {
  if (!VOLUME[level]) return;
  unlock();
  if (!audio) return;
  const out = audio.createGain();
  out.gain.value = VOLUME[level];
  out.connect(audio.destination);
  SOUNDS[name](out, step);
}

export const buzz = (pattern) => {
  if (navigator.vibrate) navigator.vibrate(pattern);
};

export function useSoundUnlock() {
  useEffect(() => {
    window.addEventListener("pointerup", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerup", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);
}

export function useFeedback(state, { sound, vibrate }) {
  const before = useRef(state);
  useSoundUnlock();

  useEffect(() => {
    const event = eventBetween(before.current, state);
    before.current = state;
    if (!event) return;
    playSound(event, sound);
    if (vibrate && BUZZ[event]) buzz(BUZZ[event]);
  }, [state, sound, vibrate]);
}

// Holds the screen on while `active`. The phone drops the lock whenever the
// page is hidden, so ask again each time it comes back.
export function useScreenAwake(active) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return undefined;
    let lock = null;
    let done = false;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const got = await navigator.wakeLock.request("screen");
        if (done) got.release();
        else lock = got;
      } catch (e) {
        // Refused, for example on low battery. The game works without it.
      }
    };
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      done = true;
      document.removeEventListener("visibilitychange", request);
      if (lock) lock.release();
    };
  }, [active]);
}
