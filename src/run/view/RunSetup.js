import React, { useEffect, useState } from "react";
import { BOXES, WINDS } from "../boxes";
import { LABELS } from "../labels";
import { isUnlocked, topWind } from "../records";
import { hashSeed } from "../rng";
import { Icon } from "./Icons";
import { LabelArt, MatchArt } from "./LabelArt";
import { InkNotes } from "./parts";
import { RunDie } from "./RunDie";

// Choosing a matchbox, and how hard the wind blows.
export const RunSetup = ({
  records,
  daily,
  ends,
  onTheme,
  onStart,
  onBack,
}) => {
  const last = records.history[0];
  const [id, setId] = useState(() => {
    // The box of the day is open to everybody.
    if (daily) return BOXES[Math.abs(hashSeed(`box ${daily}`)) % 5].id;
    const again = BOXES.find((b) => last && b.id === last.box);
    return again && isUnlocked(records, again) ? again.id : BOXES[0].id;
  });
  const highest = daily ? 0 : topWind(records);
  const [wind, setWind] = useState(highest);
  const box = BOXES.find((b) => b.id === id);
  const open = !!daily || isUnlocked(records, box);
  const dice = box.dice();
  const beaten = records.winds[box.id];
  useEffect(() => onTheme(box.theme), [onTheme, box]);

  return (
    <div className="runSetup">
      <header>
        <button type="button" className="tab" onClick={onBack}>
          Back
        </button>
      </header>
      <h1>{daily ? "Daily run" : "Choose your box"}</h1>
      {daily && (
        <p className="intro">
          Everybody gets this box, these dice and this map today. Come back
          tomorrow for another.
        </p>
      )}
      <div className="boxes" role="radiogroup" aria-label="Box">
        {BOXES.filter((b) => !daily || b === box).map((b) => {
          const can = !!daily || isUnlocked(records, b);
          return (
            <button
              key={b.id}
              type="button"
              role="radio"
              aria-checked={b.id === id}
              aria-label={b.name}
              data-theme={b.theme}
              className={can ? "matchbox" : "matchbox locked"}
              onClick={() => setId(b.id)}
            >
              {can ? <RunDie v={5} /> : <Icon name="lock" />}
            </button>
          );
        })}
      </div>
      <div className="boxAbout">
        <h2>{box.name}</h2>
        {!open && (
          <p className="lockNote">
            <Icon name="lock" /> {box.unlock.text} to open this box.
          </p>
        )}
        <p>{box.text}</p>
        <div className="contents">
          {dice.map((die, i) => {
            const face = die.faces.find((f) => f.ink) || die.faces[i];
            return <RunDie key={i} {...face} />;
          })}
          {box.labels.map((label) => (
            <LabelArt key={label} id={label} />
          ))}
          {box.matches.map((match, i) => (
            <MatchArt key={i} id={match} />
          ))}
        </div>
        <InkNotes faces={dice.flatMap((d) => d.faces)} />
        {box.labels.map((label) => (
          <small key={label} className="inkNote">
            {LABELS[label].name}: {LABELS[label].text}
          </small>
        ))}
        <p className="boxStats">
          <Icon name="health" /> {box.hp} health
          <Icon name="coin" /> {box.coins} coins
          {beaten !== undefined && (
            <b>{beaten > 0 ? `Won at wind ${beaten}` : "Won"}</b>
          )}
        </p>
      </div>
      {highest > 0 && (
        <div className="wind">
          <button
            type="button"
            aria-label="Less wind"
            disabled={wind === 0}
            onClick={() => setWind(wind - 1)}
          >
            −
          </button>
          <div>
            <b>Wind {wind}</b>
            <small>
              {WINDS[wind]}
              {wind > 1 && " And everything before it."}
            </small>
          </div>
          <button
            type="button"
            aria-label="More wind"
            disabled={wind === highest}
            onClick={() => setWind(wind + 1)}
          >
            +
          </button>
        </div>
      )}
      {ends && <p className="note">This ends the run you have going.</p>}
      <div className="actions">
        <button
          type="button"
          className="main"
          disabled={!open}
          onClick={() => onStart({ box: box.id, wind, daily })}
        >
          Strike!
        </button>
      </div>
    </div>
  );
};
