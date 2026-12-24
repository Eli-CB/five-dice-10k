import React, { useEffect, useState } from "react";
import { botAction } from "./bot";
import { BotFace } from "./BotFace";
import { DieFace } from "./Die";
import {
  canBank,
  canRoll,
  canSteal,
  currentPlayer,
  isOpen,
  nextRollCount,
  pickIsLegal,
  pickedPoints,
  pointsToGo,
  rollValues,
  roomLeft,
  rulesOf,
  usableDice,
} from "./game";
import { useFeedback, useScreenAwake } from "./feedback";
import { Match } from "./Match";
import { DICE_COUNT, bustChance, explain } from "./rules";
import { ScoreCard } from "./ScoreCard";
import { Initial, Seats } from "./Seats";
import { rulesFrom, useSettings } from "./settings";
import { speech } from "./speech";

// How long a bot's step stays on screen, in milliseconds.
const BOT_PACE = { ready: 1500, choose: 1200, picked: 1700, bust: 1900 };
const BOT_FAST = 150;
const SPEEDS = { relaxed: 1.6, normal: 1, fast: 0.45, instant: 0 };

const fmt = (n) => n.toLocaleString("en-US");
const diceWord = (n) => `${n} ${n === 1 ? "die" : "dice"}`;
const capital = (text) => text[0].toUpperCase() + text.slice(1);

const pickedValues = (state) =>
  state.table.filter((d) => d.picked).map((d) => d.value);

function botMessage(state) {
  if (state.phase === "ready") {
    return botAction(state).type === "steal"
      ? `Stealing ${fmt(state.offer.points)}...`
      : "Rolling five fresh dice...";
  }
  if (!pickIsLegal(state)) return "Thinking...";
  const points = state.turnPoints + pickedPoints(state);
  const what = capital(explain(pickedValues(state)));
  return botAction(state).type === "bank"
    ? `${what}. Banking ${fmt(points)}.`
    : `${what}. Rolling ${diceWord(nextRollCount(state))}.`;
}

function message(state, best) {
  const { target, opening } = rulesOf(state);
  const { name, bot, total, turns } = currentPlayer(state);
  if (bot && (state.phase === "ready" || state.phase === "choose")) {
    return botMessage(state);
  }
  switch (state.phase) {
    case "won":
      if (state.players.length > 1) return `${name} wins in ${turns} turns!`;
      return !best || turns <= best
        ? `Done in ${turns} turns. That's your best!`
        : `Done in ${turns} turns. Your best is ${best}.`;
    case "bust":
      return state.lost > 0
        ? `Nothing scores. ${fmt(state.lost)} points lost.`
        : "Nothing scores. No points this turn.";
    case "ready":
      if (canSteal(state)) {
        const { from, points, dice } = state.offer;
        return `${from} banked ${fmt(points)}. Steal it and roll ${diceWord(
          dice,
        )}, or start fresh.`;
      }
      if (total > 0) return `${fmt(target - total)} to go.`;
      return opening > 0
        ? `You need ${fmt(opening)} in one turn to open.`
        : "Strike to start.";
    default: {
      if (!pickIsLegal(state)) return "Tap the dice you want to keep.";
      const what = capital(explain(pickedValues(state)));
      if (pickedPoints(state) >= pointsToGo(state)) {
        return `${what}. Bank now to win!`;
      }
      if (!isOpen(state)) return `${what}. You need ${fmt(opening)} to open.`;
      return nextRollCount(state) === DICE_COUNT
        ? `${what}. You get all five dice back!`
        : `${what}. Bank it, or roll on?`;
    }
  }
}

// The match, and what it stands for: how many dice the next roll has.
const Risk = ({ state, showOdds }) => {
  const { phase } = state;
  if (phase === "won") return null;
  if (phase === "bust") {
    return (
      <div className="risk">
        <Match state="out" left={state.table.length / DICE_COUNT} />
        <span>Burnt out</span>
      </div>
    );
  }
  const stealing = canSteal(state);
  const legal = phase === "choose" && pickIsLegal(state);
  const count =
    phase === "ready"
      ? DICE_COUNT
      : legal
        ? nextRollCount(state)
        : state.table.length;
  const chance = bustChance(
    count,
    roomLeft(state) - (legal ? pickedPoints(state) : 0),
  );
  return (
    <div className="risk">
      <Match
        state={phase === "ready" ? "new" : "lit"}
        left={count / DICE_COUNT}
      />
      <span>
        {phase === "ready"
          ? stealing
            ? "Steal or strike"
            : "Five fresh dice"
          : legal
            ? `${diceWord(count)} next`
            : `${diceWord(count)} rolled`}
        {showOdds && legal && canRoll(state) && (
          <b> {Math.round(chance * 100)}% bust</b>
        )}
      </span>
    </div>
  );
};

const Winner = ({ player, solo }) => (
  <div className="winner" aria-hidden="true">
    <div className="rays" />
    {player.bot ? (
      <BotFace id={player.bot} mood="happy" />
    ) : (
      <Initial name={solo ? "★" : player.name} />
    )}
    <strong>{solo ? "Finished!" : `${player.name} wins!`}</strong>
  </div>
);

export const Table = ({
  state,
  best,
  dispatch,
  onRules,
  onSettings,
  paused,
}) => {
  const [leaving, setLeaving] = useState(false);
  const [fast, setFast] = useState(false);
  const { phase } = state;
  const settings = useSettings();
  const { botSpeed, autoNext } = settings;
  useFeedback(state, settings);
  useScreenAwake(settings.awake && phase !== "won");
  const player = currentPlayer(state);
  const botTurn = player.bot && phase !== "won";
  const usable = phase === "choose" ? usableDice(state) : new Set();
  const legal = phase === "choose" && pickIsLegal(state);
  const turnPoints = state.turnPoints + (legal ? pickedPoints(state) : 0);
  const solo = state.players.length === 1;
  const shown =
    phase === "won" ? player.total : phase === "bust" ? state.lost : turnPoints;

  const roll = () => dispatch({ type: "roll", values: rollValues(DICE_COUNT) });
  const steal = () =>
    dispatch({ type: "steal", values: rollValues(DICE_COUNT) });

  // Bots play one step at a time, and wait while a dialog is open.
  useEffect(() => {
    if (!botTurn || paused || leaving) return undefined;
    const step = phase === "choose" && pickIsLegal(state) ? "picked" : phase;
    const timer = setTimeout(
      () => dispatch({ ...botAction(state), values: rollValues(DICE_COUNT) }),
      fast ? BOT_FAST : Math.max(40, BOT_PACE[step] * SPEEDS[botSpeed]),
    );
    return () => clearTimeout(timer);
  }, [state, phase, botTurn, paused, leaving, fast, botSpeed, dispatch]);

  // Optionally, a person's bust clears itself.
  useEffect(() => {
    if (!autoNext || botTurn || phase !== "bust" || paused || leaving) {
      return undefined;
    }
    const timer = setTimeout(() => dispatch({ type: "next" }), BOT_PACE.bust);
    return () => clearTimeout(timer);
  }, [autoNext, botTurn, phase, paused, leaving, dispatch]);

  // Back to normal pace once a person has had their turn.
  useEffect(() => {
    if (!botTurn) setFast(false);
  }, [botTurn]);

  return (
    <div className="game">
      <header>
        <button
          className="tab"
          onClick={() =>
            phase === "won" ? dispatch({ type: "leave" }) : setLeaving(true)
          }
        >
          New game
        </button>
        <button className="tab" onClick={onSettings}>
          Settings
        </button>
        <button className="tab" onClick={onRules}>
          Rules
        </button>
      </header>

      <Seats
        state={state}
        best={best}
        said={settings.chat ? speech(state) : null}
        showSpeech={settings.chat && state.players.some((p) => p.bot)}
      />

      <main className={`tray ${phase}`}>
        <div className="meter">
          <div className="points">
            <strong>{fmt(shown)}</strong>
            <span>
              {phase === "won"
                ? "points"
                : phase === "bust"
                  ? "lost"
                  : "this turn"}
            </span>
          </div>
          <Risk state={state} showOdds={settings.bustOdds} />
        </div>

        {phase === "won" && <Winner player={player} solo={solo} />}
        {phase === "ready" && <ScoreCard />}
        {(phase === "choose" || phase === "bust") && (
          <div className="dice" key={state.rolls}>
            {state.table.map((d, i) => (
              <button
                key={i}
                className={`die d${i}${
                  settings.dimDuds && phase === "choose" && !usable.has(i)
                    ? " dud"
                    : ""
                }`}
                aria-label={`${d.value}`}
                aria-pressed={d.picked}
                disabled={botTurn || !usable.has(i)}
                onClick={() => dispatch({ type: "tap", index: i })}
              >
                <DieFace value={d.value} />
              </button>
            ))}
            {phase === "bust" && <b className="stamp">Burnt!</b>}
          </div>
        )}

        {phase !== "won" && (
          <div className="rail">
            {state.kept.length > 0 && (
              <span className="kept">
                Kept
                <span
                  className="mini"
                  role="img"
                  aria-label={state.kept.join(", ")}
                >
                  {state.kept.map((v, i) => (
                    <DieFace key={i} value={v} />
                  ))}
                </span>
              </span>
            )}
            {botTurn && botSpeed !== "instant" && (
              <button
                className="tab"
                disabled={fast}
                onClick={() => setFast(true)}
              >
                {fast ? "Speeding up" : "Speed up"}
              </button>
            )}
            {phase === "choose" && !botTurn && settings.bestPick && (
              <button
                className="tab"
                onClick={() => dispatch({ type: "pickBest" })}
              >
                Pick best
              </button>
            )}
          </div>
        )}
      </main>

      <footer>
        <p className="message" role="status">
          <span>
            {!solo && phase !== "won" && <b>{player.name}: </b>}
            {message(state, best)}
          </span>
        </p>

        <div className="actions">
          {botTurn && (
            <button className="main" disabled>
              {player.name} is playing
            </button>
          )}
          {phase === "choose" && !botTurn && (
            <>
              <button
                className="bank"
                disabled={!canBank(state)}
                onClick={() => dispatch({ type: "bank" })}
              >
                Bank{canBank(state) ? ` ${fmt(turnPoints)}` : ""}
              </button>
              <button
                className="main"
                disabled={!canRoll(state)}
                onClick={roll}
              >
                Roll{canRoll(state) ? ` ${diceWord(nextRollCount(state))}` : ""}
              </button>
            </>
          )}
          {phase === "ready" && !botTurn && (
            <>
              {canSteal(state) && (
                <button className="bank" onClick={steal}>
                  Steal {fmt(state.offer.points)}
                </button>
              )}
              <button className="main" onClick={roll}>
                {canSteal(state) ? "Start fresh" : `Roll ${DICE_COUNT} dice`}
              </button>
            </>
          )}
          {phase === "bust" && !botTurn && (
            <button className="main" onClick={() => dispatch({ type: "next" })}>
              {solo ? "Next turn" : "Next player"}
            </button>
          )}
          {phase === "won" && (
            <button
              className="main"
              onClick={() =>
                dispatch({
                  type: "new",
                  players: state.players,
                  rules: rulesFrom(settings),
                })
              }
            >
              Play again
            </button>
          )}
        </div>
      </footer>

      {leaving && (
        <div className="confirm" role="alertdialog" aria-label="New game">
          <div>
            <p>Leave this game? The scores will be lost.</p>
            <div className="actions">
              <button className="quiet" onClick={() => setLeaving(false)}>
                Keep playing
              </button>
              <button
                className="main"
                onClick={() => dispatch({ type: "leave" })}
              >
                New game
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
