import React, { useState } from "react";
import { DieFace } from "./Die";
import { MAX_PLAYERS } from "./game";

export const Setup = ({ best, onStart, onRules }) => {
  const [count, setCount] = useState(1);
  const [names, setNames] = useState(Array(MAX_PLAYERS).fill(""));

  const start = (e) => {
    e.preventDefault();
    onStart(
      names.slice(0, count).map((n, i) => n.trim() || `Player ${i + 1}`)
    );
  };

  return (
    <form className="setup" onSubmit={start}>
      <div className="poster" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((v) => (
          <div key={v} className={`posterDie p${v}`}>
            <DieFace value={v} />
          </div>
        ))}
      </div>
      <h1>Five Dice 10,000</h1>
      <p>
        Set scoring dice aside, then bank your points or risk them on another
        roll. Land on exactly 10,000 to win.
      </p>

      <fieldset>
        <legend>Players</legend>
        <div className="counts">
          {Array.from({ length: MAX_PLAYERS }, (_, i) => i + 1).map((n) => (
            <label key={n}>
              <input
                type="radio"
                name="count"
                checked={count === n}
                onChange={() => setCount(n)}
              />
              <span>{n === 1 ? "Solo" : n}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {count > 1 ? (
        <div className="names">
          {names.slice(0, count).map((name, i) => (
            <input
              key={i}
              id={`player-${i + 1}`}
              aria-label={`Name of player ${i + 1}`}
              placeholder={`Player ${i + 1}`}
              value={name}
              maxLength={12}
              autoComplete="off"
              onChange={(e) =>
                setNames(names.map((n, j) => (j === i ? e.target.value : n)))
              }
            />
          ))}
        </div>
      ) : (
        <p className="note">
          Finish in as few turns as you can.
          {best ? ` Your best is ${best}.` : ""}
        </p>
      )}

      <div className="actions">
        <button type="button" className="quiet" onClick={onRules}>
          Rules
        </button>
        <button type="submit" className="main">
          Start game
        </button>
      </div>
    </form>
  );
};
