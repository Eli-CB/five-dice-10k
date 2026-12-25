import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../App";
import { SettingsContext, DEFAULTS } from "../../settings";
import { autoRun } from "../autoplay.testutil";
import { INKS } from "../dice";
import { ENEMIES } from "../enemies";
import { LABEL_IDS } from "../labels";
import { MATCHES } from "../matches";
import { NO_RECORDS } from "../records";
import { EnemyArt } from "./EnemyArt";
import { LabelArt, MatchArt } from "./LabelArt";
import { RunDie } from "./RunDie";
import { RunScreen } from "./RunScreen";

const nothing = () => {};

test("everything has a picture", () => {
  render(
    <>
      {LABEL_IDS.map((id) => (
        <LabelArt key={id} id={id} />
      ))}
      {Object.keys(MATCHES).map((id) => (
        <MatchArt key={id} id={id} />
      ))}
      {Object.keys(ENEMIES).flatMap((id) =>
        ["calm", "sad", "happy", "think"].map((mood) => (
          <EnemyArt key={id + mood} id={id} mood={mood} />
        )),
      )}
      {[...Object.keys(INKS), "soot"].map((ink) => (
        <RunDie key={ink} v={3} ink={ink} />
      ))}
    </>,
  );
});

test("every moment of a run can be shown", () => {
  const seen = new Map(); // one state for every kind of moment
  for (let seed = 1; seed <= 25; seed++) {
    autoRun({ box: "original", seed }, (s) => {
      const f = s.phase === "fight" && s.fight;
      const what = f
        ? `${f.phase} ${f.enemy.id} ${f.enemy.stun} ${f.webbed.length}`
        : `${s.phase} ${s.event ? `${s.event.id} ${!!s.event.result}` : ""}`;
      if (!seen.has(what)) seen.set(what, s);
      s.beats.forEach((b) => {
        const kind = `beat ${b.type} ${Object.keys(b.fx || {})}`;
        if (!seen.has(kind)) seen.set(kind, s);
      });
    });
  }
  expect(seen.size).toBeGreaterThan(80);
  const show = (run) => (
    <SettingsContext.Provider value={DEFAULTS}>
      <RunScreen
        run={run}
        dispatch={nothing}
        coach
        records={NO_RECORDS}
        onHome={nothing}
        onAgain={nothing}
        onAbandon={nothing}
        onSettings={nothing}
      />
    </SettingsContext.Provider>
  );
  [...seen.values()].forEach((run) => render(show(run)).unmount());
});

test("a run can be played by hand, left and picked up again", () => {
  window.localStorage.clear();
  window.localStorage.setItem(
    "five-dice-10k:settings:v1",
    JSON.stringify({ ...DEFAULTS, runSpeed: "instant" }),
  );
  const press = (name) =>
    fireEvent.click(screen.getAllByRole("button", { name })[0]);
  const { unmount } = render(<App />);
  press(/new run/i);
  press("Strike!");
  press(/^fight/i);
  press("Go");
  for (let i = 0; i < 6; i++) {
    if (!screen.queryByText("Heat")) break;
    if (screen.queryByText("Take the hit")) press("Take the hit");
    else {
      press(/^roll 5/i);
      if (screen.queryByText("Take the hit")) continue;
      press("Pick best");
      press(/^bank/i);
    }
  }
  press("Menu");
  press("Save and go home");
  unmount();
  render(<App />);
  press(/continue/i);
  expect(screen.getByRole("button", { name: "Your dice" })).toBeTruthy();
  press("Menu");
  press("Give up");
  press(/tap again/i);
  expect(screen.queryByText("Continue")).toBe(null);
  expect(screen.getByText(/last run/i)).toBeTruthy();
});
