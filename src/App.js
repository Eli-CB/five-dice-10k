import React, { useCallback, useEffect, useReducer, useState } from "react";
import { reducer, rulesOf } from "./game";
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

// The look is all CSS, switched by attributes on the page itself.
function useLook({ theme, dice, motion, side }) {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.dice = dice;
    root.dataset.motion = motion ? "on" : "off";
    root.dataset.side = side;
    const color = getComputedStyle(root).getPropertyValue("--table").trim();
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && color) meta.content = color;
  }, [theme, dice, motion, side]);
}

const App = () => {
  // No game (null) means the setup screen.
  const [game, dispatch] = useReducer(reducer, null, loadGame);
  const [settings, setSettings] = useState(loadSettings);
  const [scores, setScores] = useState(loadBestScores);
  const [sheet, setSheet] = useState(null); // "rules" or "settings"
  const openRules = useCallback(() => setSheet("rules"), []);
  const openSettings = useCallback(() => setSheet("settings"), []);
  const closeSheet = useCallback(() => setSheet(null), []);

  useLook(settings);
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
      ) : (
        <Setup
          best={bestFor(scores, settings)}
          settings={settings}
          onName={(name) => setSettings({ ...settings, name })}
          onStart={(players) =>
            dispatch({ type: "new", players, rules: rulesFrom(settings) })
          }
          onRules={openRules}
          onSettings={openSettings}
        />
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
          onClearRecords={() => setScores({})}
          onClose={closeSheet}
        />
      )}
    </SettingsContext.Provider>
  );
};

export default App;
