import React, { useState } from "react";
import { DieFace } from "./Die";
import { MAX_PLAYERS } from "./game";

const BOT_NAMES = ["", "Bot Pip", "Bot Dot", "Bot Ace"];

export const Setup = ({ best, onStart, onRules }) => {
  const [count, setCount] = useState(1);
  const [names, setNames] = useState(Array(MAX_PLAYERS).fill(""));
  // The first player is always a person; opponents start out as bots.
  const [bots, setBots] = useState([false, true, true, true]);

  const defaultName = (i) => (bots[i] ? BOT_NAMES[i] : `Player ${i + 1}`);
  const replaceAt = (list, i, value) =>
    list.map((old, j) => (j === i ? value : old));

  const start = (e) => {
    e.preventDefault();
    onStart(
      names.slice(0, count).map((name, i) => ({
        name: name.trim() || defaultName(i),
        bot: bots[i],
      }))
    );
  };

  return (
    <form className={count > 1 ? "setup compact" : "setup"} onSubmit={start}>
      <div className="poster" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((v) => (
          <div key={v} className={`posterDie p${v}`}>
            <DieFace value={v} />
          </div>
        ))}
      </div>
      <h1>Five Dice 10,000</h1>
      <p className="intro">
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
            <div key={i} className="row">
              <input
                id={`player-${i + 1}`}
                aria-label={`Name of player ${i + 1}`}
                placeholder={defaultName(i)}
                value={name}
                maxLength={12}
                autoComplete="off"
                onChange={(e) =>
                  setNames(replaceAt(names, i, e.target.value))
                }
              />
              {i > 0 && (
                <div
                  className="counts kind"
                  role="radiogroup"
                  aria-label={`Who plays as player ${i + 1}`}
                >
                  {[true, false].map((bot) => (
                    <label key={String(bot)}>
                      <input
                        type="radio"
                        name={`kind-${i + 1}`}
                        checked={bots[i] === bot}
                        onChange={() => setBots(replaceAt(bots, i, bot))}
                      />
                      <span>{bot ? "Bot" : "Person"}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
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
