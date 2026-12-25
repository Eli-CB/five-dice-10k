import React, { useCallback, useState } from "react";
import { BotFace } from "./BotFace";
import { Label } from "./Label";
import { OpponentSheet } from "./OpponentSheet";
import { MAX_PLAYERS } from "./game";
import { botById } from "./roster";
import { MAX_NAME, describeRules, finishText } from "./settings";
import { loadSeats, saveSeats } from "./storage";

export const Setup = ({
  best,
  settings,
  onName,
  onStart,
  onRules,
  onSettings,
  onBack,
}) => {
  // Starts out as the last table did.
  const [last] = useState(loadSeats);
  const [count, setCount] = useState(last.count);
  const [names, setNames] = useState(last.names);
  const house = describeRules(settings);
  const nameOf = (i) => (i === 0 ? settings.name : names[i]);
  // The first player is always a person; the others are bots or people.
  const [bots, setBots] = useState(last.bots);
  const [choosing, setChoosing] = useState(null); // seat being changed
  const closeSheet = useCallback(() => setChoosing(null), []);

  const replaceAt = (list, i, value) =>
    list.map((old, j) => (j === i ? value : old));

  const start = (e) => {
    e.preventDefault();
    saveSeats({ count, names, bots });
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
          <button type="button" className="tab" onClick={onBack}>
            Back
          </button>
          <button type="button" className="tab" onClick={onSettings}>
            Settings
          </button>
          <button type="button" className="tab" onClick={onRules}>
            Rules
          </button>
        </header>
        <div className="label">
          <Label />
          <h1>
            Five Dice <span>10,000</span>
          </h1>
        </div>
        <p className="intro">
          Keep the dice that score, then bank your points or push your luck.{" "}
          {finishText(settings)} to win.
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
                        className="tab"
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
