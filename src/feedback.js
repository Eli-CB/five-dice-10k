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
};

export function playSound(name, level) {
  if (!VOLUME[level]) return;
  unlock();
  if (!audio) return;
  const out = audio.createGain();
  out.gain.value = VOLUME[level];
  out.connect(audio.destination);
  SOUNDS[name](out);
}

export function useFeedback(state, { sound, vibrate }) {
  const before = useRef(state);

  useEffect(() => {
    window.addEventListener("pointerup", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerup", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    const event = eventBetween(before.current, state);
    before.current = state;
    if (!event) return;
    playSound(event, sound);
    if (vibrate && BUZZ[event] && navigator.vibrate) {
      navigator.vibrate(BUZZ[event]);
    }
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
