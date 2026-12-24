import React, { useCallback, useState } from "react";
import { BotFace } from "./BotFace";
import { DieFace } from "./Die";
import { OpponentSheet } from "./OpponentSheet";
import { MAX_PLAYERS } from "./game";
import { botById } from "./roster";
import { MAX_NAME, describeRules, finishText } from "./settings";

export const Setup = ({
  best,
  settings,
  onName,
  onStart,
  onRules,
  onSettings,
}) => {
  const [count, setCount] = useState(1);
  const [names, setNames] = useState(Array(MAX_PLAYERS).fill(""));
  const house = describeRules(settings);
  const nameOf = (i) => (i === 0 ? settings.name : names[i]);
  // The first player is always a person; opponents start out as bots.
  const [bots, setBots] = useState([false, "dot", "lou", "magpie"]);
  const [choosing, setChoosing] = useState(null); // seat being changed
  const closeSheet = useCallback(() => setChoosing(null), []);

  const replaceAt = (list, i, value) =>
    list.map((old, j) => (j === i ? value : old));

  const start = (e) => {
    e.preventDefault();
    onStart(
      names.slice(0, count).map((_, i) => ({
        name: bots[i]
          ? botById(bots[i]).name
          : nameOf(i).trim() || `Player ${i + 1}`,
        bot: bots[i],
      })),
    );
  };

  return (
    <>
      <form className={count > 1 ? "setup compact" : "setup"} onSubmit={start}>
        <header>
          <button type="button" className="link" onClick={onSettings}>
            Settings
          </button>
          <button type="button" className="link" onClick={onRules}>
            Rules
          </button>
        </header>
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
          roll. {finishText(settings)} to win.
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
            {names.slice(0, count).map((_, i) => (
              <div key={i} className="row">
                {bots[i] ? (
                  <button
                    type="button"
                    className="seat"
                    aria-label={`Change player ${i + 1}, ${
                      botById(bots[i]).name
                    }`}
                    onClick={() => setChoosing(i)}
                  >
                    <BotFace id={bots[i]} />
                    <span>
                      <b>{botById(bots[i]).name}</b>
                      <small>
                        {botById(bots[i]).title}, {botById(bots[i]).rating}
                      </small>
                    </span>
                    <u>Change</u>
                  </button>
                ) : (
                  <>
                    <input
                      id={`player-${i + 1}`}
                      aria-label={`Name of player ${i + 1}`}
                      placeholder={`Player ${i + 1}`}
                      value={nameOf(i)}
                      maxLength={MAX_NAME}
                      autoComplete="off"
                      onChange={(e) =>
                        i === 0
                          ? onName(e.target.value)
                          : setNames(replaceAt(names, i, e.target.value))
                      }
                    />
                    {i > 0 && (
                      <button
                        type="button"
                        className="link"
                        aria-label={`Change player ${i + 1}`}
                        onClick={() => setChoosing(i)}
                      >
                        Change
                      </button>
                    )}
                  </>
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

        {house.length > 0 && (
          <p className="note">House rules: {house.join(", ")}.</p>
        )}

        <div className="actions">
          <button type="submit" className="main">
            Start game
          </button>
        </div>
      </form>

      {choosing !== null && (
        <OpponentSheet
          current={bots[choosing]}
          taken={bots.slice(0, count).filter((id, i) => id && i !== choosing)}
          onPick={(id) => {
            // A bot waiting in an unused seat swaps places.
            setBots(
              bots.map((old, i) =>
                i === choosing ? id : old && old === id ? bots[choosing] : old,
              ),
            );
            closeSheet();
          }}
          onClose={closeSheet}
        />
      )}
    </>
  );
};
