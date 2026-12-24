import React, { useCallback, useEffect, useReducer, useState } from "react";
import { reducer } from "./game";
import { ROSTER } from "./roster";
import {
  loadBeaten,
  loadBest,
  loadGame,
  saveBeaten,
  saveBest,
  saveGame,
} from "./storage";
import { RulesSheet } from "./RulesSheet";
import { Setup } from "./Setup";
import { Table } from "./Table";
import "./App.css";

const App = () => {
  // No game (null) means the setup screen.
  const [game, dispatch] = useReducer(reducer, null, loadGame);
  const [best, setBest] = useState(loadBest);
  const [rulesOpen, setRulesOpen] = useState(false);
  const openRules = useCallback(() => setRulesOpen(true), []);
  const closeRules = useCallback(() => setRulesOpen(false), []);

  useEffect(() => saveGame(game), [game]);

  const soloTurns =
    game && game.phase === "won" && game.players.length === 1
      ? game.players[0].turns
      : null;
  const newBest = soloTurns && (!best || soloTurns < best) ? soloTurns : best;
  useEffect(() => {
    if (newBest !== best) {
      setBest(newBest);
      saveBest(newBest);
    }
  }, [newBest, best]);

  // Every bot at the table counts as beaten when a person wins.
  useEffect(() => {
    if (!game || game.phase !== "won" || game.players[game.current].bot) return;
    const ids = game.players.map((p) => p.bot);
    const beaten = loadBeaten();
    saveBeaten(
      ROSTER.map((b) => b.id).filter(
        (id) => ids.includes(id) || beaten.includes(id)
      )
    );
  }, [game]);

  return (
    <>
      {game ? (
        <Table
          state={game}
          best={newBest}
          dispatch={dispatch}
          onRules={openRules}
          paused={rulesOpen}
        />
      ) : (
        <Setup
          best={best}
          onStart={(players) => dispatch({ type: "new", players })}
          onRules={openRules}
        />
      )}
      {rulesOpen && <RulesSheet onClose={closeRules} />}
    </>
  );
};

export default App;
