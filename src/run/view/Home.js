import React from "react";
import { Label } from "../../Label";
import { ENEMIES } from "../enemies";
import { today } from "../records";
import { actInfo } from "../run";
import { big } from "./words";

const lastLine = ({ won, floor, beatenBy }) =>
  won
    ? "Last run: you beat Queen Six!"
    : beatenBy
      ? `Last run: ${floor} stops, until ${ENEMIES[beatenBy].name}.`
      : `Last run: ${floor} stops.`;

// The front of the box.
export const Home = ({
  run,
  records,
  onContinue,
  onNew,
  onDaily,
  onClassic,
  onCollection,
  onSettings,
  onRules,
}) => {
  const { daily } = records;
  const playedToday = daily && daily.date === today();
  const going = run && run.phase !== "lost";
  return (
    <div className="home">
      <header>
        <button type="button" className="tab" onClick={onSettings}>
          Settings
        </button>
        <button type="button" className="tab" onClick={onRules}>
          How to play
        </button>
      </header>
      <div className="label">
        <Label />
        <h1>
          Five Dice <span>10,000</span>
        </h1>
      </div>
      <p className="tagline">
        {records.history.length === 0
          ? "Roll, bank, push your luck. Queen Six has 10,000 health, and you have five dice."
          : `${lastLine(records.history[0])} Hardest hit ever: ${big(
              records.best,
            )}.`}
      </p>
      <div className="homeActions">
        {going && (
          <button type="button" className="main" onClick={onContinue}>
            Continue
            <small>
              {actInfo(run).name}, {run.hp} health
            </small>
          </button>
        )}
        <button
          type="button"
          className={going ? "bank" : "main"}
          onClick={onNew}
        >
          New run
          {records.wins > 0 && !going && (
            <small>
              {records.wins} won out of {records.runs}
            </small>
          )}
        </button>
        <div className="pair">
          <button type="button" className="quiet" onClick={onDaily}>
            Daily run
            <small>
              {playedToday
                ? daily.won
                  ? "Won today"
                  : `${daily.floor} stops today`
                : "Same dice for everybody"}
            </small>
          </button>
          <button type="button" className="quiet" onClick={onCollection}>
            Collection
            <small>{records.found.length} labels found</small>
          </button>
        </div>
        <button type="button" className="tab" onClick={onClassic}>
          Play the classic game, alone or with others
        </button>
      </div>
    </div>
  );
};
