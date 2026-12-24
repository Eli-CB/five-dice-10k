import React, { useEffect, useState } from "react";
import { botAction } from "./bot";
import { BotFace } from "./BotFace";
import { DieFace } from "./Die";
import {
  canBank,
  canRoll,
  canSteal,
  currentPlayer,
  nextRollCount,
  pickIsInvalid,
  pickIsLegal,
  pickedPoints,
  rollValues,
  roomLeft,
  usableDice,
} from "./game";
import { DICE_COUNT, TARGET } from "./rules";
import { speech } from "./speech";

const fmt = (n) => n.toLocaleString("en-US");
const diceWord = (n) => `${n} ${n === 1 ? "die" : "dice"}`;

// How long a bot's step stays on screen, in milliseconds.
const BOT_PACE = { ready: 1500, choose: 1200, picked: 1700, bust: 1900 };
const BOT_FAST = 150;

// `turns` counts finished turns, so add the one still being played.
const turnNumber = ({ phase, players }) =>
  players[0].turns + (phase === "ready" || phase === "choose" ? 1 : 0);

function botMessage(state) {
  if (state.phase === "ready") {
    return canSteal(state) && botAction(state).type === "steal"
      ? `Stealing ${fmt(state.offer.points)}...`
      : "Rolling five fresh dice...";
  }
  if (!pickIsLegal(state)) return "Thinking...";
  const points = state.turnPoints + pickedPoints(state);
  return botAction(state).type === "bank"
    ? `Banking ${fmt(points)}.`
    : `Has ${fmt(points)}. Rolling ${diceWord(nextRollCount(state))}.`;
}

function message(state, best) {
  const { name, bot, total, turns } = currentPlayer(state);
  if (bot && (state.phase === "ready" || state.phase === "choose")) {
    return botMessage(state);
  }
  const solo = state.players.length === 1;
  switch (state.phase) {
    case "won":
      if (!solo) return `${name} wins in ${turns} turns!`;
      return best === turns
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
          dice
        )}, or start fresh.`;
      }
      return total > 0 ? `${fmt(TARGET - total)} to go.` : "Roll to start.";
    default:
      if (pickIsInvalid(state)) {
        return pickedPoints(state) > roomLeft(state)
          ? "That would take you past 10,000."
          : "Those dice don't all score together.";
      }
      if (!pickIsLegal(state)) return "Tap the dice you want to keep.";
      if (pickedPoints(state) === roomLeft(state)) {
        return "Bank now to land on exactly 10,000!";
      }
      return nextRollCount(state) === DICE_COUNT
        ? "All five score! You get all five back."
        : "Bank it, or risk it on another roll.";
  }
}

const Players = ({ state }) => (
  <ol className={`players n${state.players.length}`}>
    {state.players.map((p, i) => (
      <li key={i} aria-current={i === state.current ? "true" : undefined}>
        {p.bot && <BotFace id={p.bot} />}
        <span className="who">
          {state.players.length === 1 ? `Turn ${turnNumber(state)}` : p.name}
        </span>
        <strong>{fmt(p.total)}</strong>
        <span className="track" aria-hidden="true">
          <span style={{ width: `${(p.total / TARGET) * 100}%` }} />
        </span>
      </li>
    ))}
  </ol>
);

const Bubble = ({ bot, mood, line }) => (
  <p className="bubble">
    <BotFace id={bot.id} mood={mood} />
    <q>{line}</q>
  </p>
);

export const Table = ({ state, best, dispatch, onRules, paused }) => {
  const [leaving, setLeaving] = useState(false);
  const [fast, setFast] = useState(false);
  const { phase } = state;
  const botTurn = currentPlayer(state).bot && phase !== "won";
  const usable = phase === "choose" ? usableDice(state) : new Set();
  const picked = phase === "choose" ? pickedPoints(state) : 0;
  const turnPoints = state.turnPoints + (pickIsLegal(state) ? picked : 0);
  const solo = state.players.length === 1;
  const said = speech(state);
  const shown = phase === "won" ? TARGET : turnPoints;

  const roll = () => dispatch({ type: "roll", values: rollValues(DICE_COUNT) });
  const steal = () =>
    dispatch({ type: "steal", values: rollValues(DICE_COUNT) });

  // Bots play one step at a time, and wait while a dialog is open.
  useEffect(() => {
    if (!botTurn || paused || leaving) return undefined;
    const step = phase === "choose" && pickIsLegal(state) ? "picked" : phase;
    const timer = setTimeout(
      () => dispatch({ ...botAction(state), values: rollValues(DICE_COUNT) }),
      fast ? BOT_FAST : BOT_PACE[step]
    );
    return () => clearTimeout(timer);
  }, [state, phase, botTurn, paused, leaving, fast, dispatch]);

  // Back to normal pace once a person has had their turn.
  useEffect(() => {
    if (!botTurn) setFast(false);
  }, [botTurn]);

  return (
    <div className="game">
      <header>
        <button
          className="link"
          onClick={() =>
            phase === "won" ? dispatch({ type: "leave" }) : setLeaving(true)
          }
        >
          New game
        </button>
        <button className="link" onClick={onRules}>
          Rules
        </button>
      </header>

      <Players state={state} />

      <main className={`tray ${phase}`}>
        <div className="points">
          <strong>{fmt(shown)}</strong>
          <span>{phase === "won" ? "points" : "this turn"}</span>
        </div>

        <div className="dice" key={state.rolls}>
          {phase === "ready"
            ? Array.from({ length: DICE_COUNT }, (_, i) => (
                <span key={i} className="slot" />
              ))
            : state.table.map((d, i) => (
                <button
                  key={i}
                  className={`die d${i}${
                    phase === "choose" && !usable.has(i) ? " dud" : ""
                  }`}
                  aria-label={`${d.value}`}
                  aria-pressed={d.picked}
                  disabled={botTurn || !usable.has(i)}
                  onClick={() => dispatch({ type: "toggle", index: i })}
                >
                  <DieFace value={d.value} />
                </button>
              ))}
        </div>

        <div className="kept">
          {state.kept.length > 0 && (
            <>
              <span>Set aside</span>
              <span
                className="mini"
                role="img"
                aria-label={state.kept.join(", ")}
              >
                {state.kept.map((v, i) => (
                  <DieFace key={i} value={v} />
                ))}
              </span>
            </>
          )}
        </div>
      </main>

      <footer>
        <p className="message" role="status">
          <span>
            {!solo && phase !== "won" && <b>{currentPlayer(state).name}: </b>}
            {message(state, best)}
          </span>
        </p>

        {said && <Bubble {...said} />}

        {botTurn && (
          <button
            className="link best"
            disabled={fast}
            onClick={() => setFast(true)}
          >
            {fast ? "Speeding up" : "Speed up"}
          </button>
        )}

        {phase === "choose" && !botTurn && (
          <>
            <button
              className="link best"
              onClick={() => dispatch({ type: "pickBest" })}
            >
              Pick the best score for me
            </button>
            <div className="actions">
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
            </div>
          </>
        )}

        {phase === "ready" && !botTurn && (
          <div className="actions">
            {canSteal(state) && (
              <button className="bank" onClick={steal}>
                Steal {fmt(state.offer.points)}
              </button>
            )}
            <button className="main" onClick={roll}>
              {canSteal(state) ? "Start fresh" : `Roll ${DICE_COUNT} dice`}
            </button>
          </div>
        )}

        {phase === "bust" && !botTurn && (
          <div className="actions">
            <button className="main" onClick={() => dispatch({ type: "next" })}>
              {solo ? "Next turn" : "Next player"}
            </button>
          </div>
        )}

        {phase === "won" && (
          <div className="actions">
            <button
              className="main"
              onClick={() =>
                dispatch({
                  type: "new",
                  players: state.players,
                })
              }
            >
              Play again
            </button>
          </div>
        )}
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
