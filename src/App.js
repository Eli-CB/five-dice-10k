import React, { useCallback, useEffect, useReducer, useState } from "react";
import { reducer, rulesOf } from "./game";
import { boxById } from "./run/boxes";
import {
  clearRunRecords,
  loadRecords,
  loadRun,
  noteProgress,
  noteResult,
  saveRecords,
  saveRun,
  today,
} from "./run/records";
import { hashSeed } from "./run/rng";
import { runReducer } from "./run/run";
import { Home } from "./run/view/Home";
import { RunScreen } from "./run/view/RunScreen";
import { RunSetup } from "./run/view/RunSetup";
import { Collection, RunRules } from "./run/view/Sheets";
import { ROSTER } from "./roster";
import { SettingsContext, rulesFrom } from "./settings";
import {
  bestFor,
  loadBeaten,
  loadBestScores,
  loadGame,
  loadSettings,
  saveBeaten,
  saveBestScores,
  saveGame,
  saveSettings,
  withBest,
} from "./storage";
import { RulesSheet } from "./RulesSheet";
import { SettingsSheet } from "./SettingsSheet";
import { Setup } from "./Setup";
import { Table } from "./Table";
import "./App.css";
import "./run/view/run.css";

// The look is all CSS, switched by attributes on the page itself.
function useLook({ theme, dice, motion, side }) {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.dice = dice;
    root.dataset.motion = motion ? "on" : "off";
    root.dataset.side = side;
    const color = getComputedStyle(root).getPropertyValue("--label").trim();
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && color) meta.content = color;
  }, [theme, dice, motion, side]);
}

// The run in progress, and what is remembered about all of them.
function useRuns() {
  const [run, dispatch] = useReducer(runReducer, null, loadRun);
  const [records, setRecords] = useState(loadRecords);
  useEffect(() => saveRun(run), [run]);
  useEffect(() => saveRecords(records), [records]);

  useEffect(() => {
    if (!run) return;
    const over = run.phase === "won" || run.phase === "lost";
    setRecords((r) => (over ? noteResult(r, run) : noteProgress(r, run)));
  }, [run]);

  // Ends the current run, if there is one, and starts another.
  const start = (options) => {
    giveUp();
    const seed = options.daily
      ? hashSeed(options.daily)
      : Math.floor(Math.random() * 2 ** 31);
    dispatch({ type: "start", ...options, seed, id: `${seed}-${Date.now()}` });
  };
  const giveUp = () => {
    if (run && run.floor > 0) setRecords((r) => noteResult(r, run));
    dispatch({ type: "end" });
  };
  return { run, dispatch, records, setRecords, start, giveUp };
}

const App = () => {
  // No game (null) means the home screen or one of the setup screens.
  const [game, dispatch] = useReducer(reducer, null, loadGame);
  const runs = useRuns();
  const { run, records } = runs;
  // "home", "run", "box" and "daily" (setting up a run) or "classic"
  const [screen, setScreen] = useState(game ? "classic" : "home");
  const [boxTheme, setBoxTheme] = useState(null); // while choosing one
  const [settings, setSettings] = useState(loadSettings);
  const [scores, setScores] = useState(loadBestScores);
  const [sheet, setSheet] = useState(null); // "rules", "howto", "settings" or "collection"
  const openRules = useCallback(() => setSheet("rules"), []);
  const openSettings = useCallback(() => setSheet("settings"), []);
  const closeSheet = useCallback(() => setSheet(null), []);

  // A run is played in the colours of its box.
  const theme =
    (!game && screen === "run" && run && boxById(run.box).theme) || boxTheme;
  useLook(theme ? { ...settings, theme } : settings);
  const goHome = useCallback(() => {
    setBoxTheme(null);
    setScreen("home");
  }, []);
  useEffect(() => saveGame(game), [game]);
  useEffect(() => saveSettings(settings), [settings]);

  // Records are settled once, when a game is won.
  useEffect(() => {
    if (!game || game.phase !== "won" || game.players[game.current].bot) return;
    if (game.players.length === 1) {
      const { turns } = game.players[0];
      const saved = loadBestScores();
      const best = bestFor(saved, rulesOf(game));
      const next =
        best && best <= turns ? saved : withBest(saved, rulesOf(game), turns);
      saveBestScores(next);
      setScores(next);
      return;
    }
    const ids = game.players.map((p) => p.bot);
    const beaten = loadBeaten();
    saveBeaten(
      ROSTER.map((b) => b.id).filter(
        (id) => ids.includes(id) || beaten.includes(id),
      ),
    );
  }, [game]);

  return (
    <SettingsContext.Provider value={settings}>
      {game ? (
        <Table
          state={game}
          best={bestFor(scores, rulesOf(game))}
          dispatch={dispatch}
          onRules={openRules}
          onSettings={openSettings}
          paused={sheet !== null}
        />
      ) : screen === "run" && run ? (
        <RunScreen
          key={run.id}
          run={run}
          dispatch={runs.dispatch}
          coach={records.beaten.length === 0}
          records={records}
          paused={sheet !== null}
          onHome={() => {
            if (run.phase === "won" || run.phase === "lost") {
              runs.dispatch({ type: "end" });
            }
            goHome();
          }}
          onAgain={() => setScreen("box")}
          onAbandon={() => {
            runs.giveUp();
            goHome();
          }}
          onSettings={openSettings}
        />
      ) : screen === "box" || screen === "daily" ? (
        <RunSetup
          key={screen}
          records={records}
          daily={screen === "daily" ? today() : null}
          ends={!!run && run.phase !== "lost" && run.phase !== "won"}
          onTheme={setBoxTheme}
          onStart={(options) => {
            runs.start(options);
            setBoxTheme(null);
            setScreen("run");
          }}
          onBack={goHome}
        />
      ) : screen === "classic" ? (
        <Setup
          best={bestFor(scores, settings)}
          settings={settings}
          onName={(name) => setSettings({ ...settings, name })}
          onStart={(players) =>
            dispatch({ type: "new", players, rules: rulesFrom(settings) })
          }
          onRules={openRules}
          onSettings={openSettings}
          onBack={goHome}
        />
      ) : (
        <Home
          run={run}
          records={records}
          onContinue={() => setScreen("run")}
          onNew={() => setScreen("box")}
          onDaily={() => setScreen("daily")}
          onClassic={() => setScreen("classic")}
          onCollection={() => setSheet("collection")}
          onSettings={openSettings}
          onRules={() => setSheet("howto")}
        />
      )}
      {sheet === "howto" && <RunRules onClose={closeSheet} />}
      {sheet === "collection" && (
        <Collection records={records} onClose={closeSheet} />
      )}
      {sheet === "rules" && (
        <RulesSheet
          rules={game ? rulesOf(game) : settings}
          onClose={closeSheet}
        />
      )}
      {sheet === "settings" && (
        <SettingsSheet
          settings={settings}
          onChange={setSettings}
          runRecords={records}
          onClearRecords={() => {
            setScores({});
            clearRunRecords();
            runs.setRecords(loadRecords());
          }}
          onClose={closeSheet}
        />
      )}
    </SettingsContext.Provider>
  );
};

export default App;
