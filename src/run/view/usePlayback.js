import { useCallback, useEffect, useRef, useState } from "react";
import { buzz, playSound } from "../../feedback";

// The reducer jumps straight to the result; this shows how it came about, one
// beat at a time. While beats are playing, `view` is still the state from
// before the action and `beat` holds the numbers to show on top of it.
const LENGTH = {
  part: 420,
  give: 330,
  rollon: 220,
  guard: 260,
  hit: 620,
  hurt: 420,
  enemy: 480,
  bust: 200,
  stunned: 600,
  saved: 600,
  reroll: 120,
  phoenix: 900,
  win: 900,
};
const SPEED = { normal: 1, fast: 0.45, instant: 0 };

const soundOf = ({ type, fx, burn, amount, dead }) => {
  switch (type) {
    case "part":
      return "chip";
    case "give":
      if (fx.coins) return "coin";
      if (fx.heal) return "heal";
      if (fx.block) return "guard";
      if (fx.burn) return "sizzle";
      return fx.heat || fx.times ? "heat" : "label";
    case "rollon":
      return "heat";
    case "guard":
      return "guard";
    case "hit":
      return burn && !dead ? "sizzle" : "slam";
    case "hurt":
      return amount ? "hurt" : "guard";
    case "enemy":
      return "growl";
    case "win":
      return "win";
    case "saved":
    case "phoenix":
      return "strike";
    default:
      return null;
  }
};

export function usePlayback(run, { runSpeed, sound, vibrate }) {
  const speed = SPEED[runSpeed];
  const [show, setShow] = useState({ run, base: run, at: Infinity });
  let current = show;
  if (run !== show.run) {
    // A new state came in: start on its beats, on top of the old state.
    const plays =
      run.beats.length > 0 && speed > 0 && run.moves > show.run.moves;
    current = { run, base: show.run, at: plays ? 0 : Infinity };
    setShow(current);
  }
  const { at, base } = current;
  const { beats } = run;
  const beat = beats[at] || null;

  useEffect(() => {
    if (!beat) return undefined;
    const name = soundOf(beat);
    if (name) playSound(name, sound, at);
    if (vibrate && beat.type === "hit") buzz(30);
    if (vibrate && beat.type === "hurt" && beat.amount) buzz(60);
    // Long chains pick up speed.
    const pace = Math.max(0.4, 0.93 ** at) * speed;
    const wait =
      LENGTH[beat.type] * (["part", "give"].includes(beat.type) ? pace : speed);
    const timer = setTimeout(
      () => setShow((s) => ({ ...s, at: s.at + 1 })),
      wait,
    );
    return () => clearTimeout(timer);
  }, [beat, at, speed, sound, vibrate]);

  // What the new state itself sounds like, once it is on the screen.
  const heard = useRef(run.moves);
  useEffect(() => {
    if (beat || heard.current === run.moves) return;
    heard.current = run.moves;
    const { fight } = run;
    if (run.phase === "lost") playSound("lose", sound);
    if (run.phase !== "fight" || !fight.rolls) return;
    const before = base.fight;
    const rolled =
      !before || before.turn !== fight.turn || before.rolls !== fight.rolls;
    if (fight.phase === "bust") {
      playSound("bust", sound);
      if (vibrate) buzz([70, 50, 70]);
    } else if (rolled) {
      playSound("roll", sound);
      if (vibrate) buzz(25);
    } else if (fight.phase === "choose") playSound("pick", sound);
  }, [beat, run, base, sound, vibrate]);

  const skip = useCallback(() => setShow((s) => ({ ...s, at: Infinity })), []);
  return { view: beat ? base : run, beat, at, playing: !!beat, skip };
}
