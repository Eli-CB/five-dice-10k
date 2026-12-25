import React, { useState } from "react";
import { DieFace } from "../../Die";
import { SCORES } from "../../RulesSheet";
import { Sheet } from "../../Sheet";
import { INKS, SOOT } from "../dice";
import { ENEMIES } from "../enemies";
import { ROLL_HEAT, canUseMatch, guardPerDie } from "../fight";
import { LABELS, labelAt, sellPrice } from "../labels";
import { MATCHES } from "../matches";
import { applyCard, cardText, targetOf } from "../offers";
import { COMBOS, COMBO_IDS, comboWorth } from "../scoring";
import { EnemyArt } from "./EnemyArt";
import { LabelArt, MatchArt } from "./LabelArt";
import { DieStrip, InkNotes } from "./parts";
import { RunDie } from "./RunDie";
import { fmt } from "./words";

// Pages that open over a run.

const Popup = ({ label, onClose, children, actions }) => (
  <div
    className="confirm popup"
    role="dialog"
    aria-label={label}
    onClick={(e) => e.target === e.currentTarget && onClose()}
  >
    <div>
      {children}
      <div className="actions">{actions}</div>
    </div>
  </div>
);

export const LabelPopup = ({ run, i, dispatch, onClose }) => {
  const label = run.labels[i];
  const def = LABELS[label.id];
  const act = (action) => {
    dispatch(action);
    onClose();
  };
  const copied = label.id === "carbon" && labelAt(run, i).def.name;
  return (
    <Popup
      label={def.name}
      onClose={onClose}
      actions={
        <>
          <button
            type="button"
            className="bank"
            onClick={() => act({ type: "sell", i })}
          >
            Sell for {sellPrice(label.id)}
          </button>
          <button type="button" className="main" onClick={onClose}>
            Keep
          </button>
        </>
      }
    >
      <div className="showcase">
        <LabelArt id={label.id} />
        <div>
          <small className={`type ${def.rarity}`}>{def.rarity}</small>
          <h2>{def.name}</h2>
          <p>{def.text}</p>
          {def.count && <p className="count">Now {def.count(label.n)}.</p>}
          {copied && <p className="count">Now copying {copied}.</p>}
        </div>
      </div>
      {run.labels.length > 1 && (
        <div className="shift">
          <button
            type="button"
            disabled={i === 0}
            onClick={() => act({ type: "move", i, by: -1 })}
          >
            Move left
          </button>
          <button
            type="button"
            disabled={i === run.labels.length - 1}
            onClick={() => act({ type: "move", i, by: 1 })}
          >
            Move right
          </button>
        </div>
      )}
    </Popup>
  );
};

const WHEN = {
  dice: "Needs dice on the table.",
  turn: "Use it during your turn.",
  any: "Use it whenever you like.",
};

export const MatchPopup = ({ run, i, dispatch, onStrike, onClose }) => {
  const id = run.matches[i];
  const match = MATCHES[id];
  const can = canUseMatch(run, i);
  return (
    <Popup
      label={match.name}
      onClose={onClose}
      actions={
        <>
          <button
            type="button"
            className="quiet"
            onClick={() => {
              if (can) return onClose();
              dispatch({ type: "dropMatch", i });
              return onClose();
            }}
          >
            {can ? "Save it" : "Throw away"}
          </button>
          <button
            type="button"
            className="main"
            onClick={can ? onStrike : onClose}
          >
            {can ? "Strike it" : "Save it"}
          </button>
        </>
      }
    >
      <div className="showcase">
        <MatchArt id={id} />
        <div>
          <small className="type">Match, works once</small>
          <h2>{match.name}</h2>
          <p>{match.text}</p>
          {!can && <p className="count">{WHEN[match.when]}</p>}
        </div>
      </div>
    </Popup>
  );
};

// Pointing at the face or the die a card is meant for.
export const Workbench = ({ run, card, onPick, onClose }) => {
  const [target, setTarget] = useState(null);
  const kind = targetOf(card);
  const { name, text } = cardText(run, card);
  // Shows the dice as they would be.
  const after = target && JSON.parse(JSON.stringify(run));
  if (after) applyCard(after, card, target);
  const dice = after ? after.dice : run.dice;
  const faces = dice.flatMap((d) => d.faces);
  return (
    <div className="sheet workbench" role="dialog" aria-label={name}>
      <div className="sheetBody">
        <h2>{name}</h2>
        <p>{text}</p>
        {card.kind === "die" && (
          <p className="newDie">
            <DieStrip die={card.die} />
          </p>
        )}
        <p className="ask">
          {kind === "die" ? "Which die goes?" : "Tap the face to use it on."}
        </p>
        <div className="bench">
          {dice.map((die, d) => {
            const chosen = target && target.die === d;
            return kind === "die" ? (
              <button
                key={d}
                type="button"
                className="benchDie"
                aria-pressed={!!chosen}
                onClick={() => setTarget({ die: d })}
              >
                <b>{die.name}</b>
                <DieStrip die={die} />
              </button>
            ) : (
              <div key={d} className="benchDie">
                <b>{die.name}</b>
                <span className="dieStrip">
                  {die.faces.map((face, f) => (
                    <button
                      key={f}
                      type="button"
                      aria-label={`${die.name} ${d + 1}, ${face.v}${
                        face.ink ? `, ${face.ink}` : ""
                      }`}
                      aria-pressed={!!chosen && target.face === f}
                      onClick={() => setTarget({ die: d, face: f })}
                    >
                      <RunDie {...face} />
                    </button>
                  ))}
                </span>
              </div>
            );
          })}
        </div>
        <InkNotes faces={faces} />
      </div>
      <div className="actions">
        <button type="button" className="quiet" onClick={onClose}>
          Back
        </button>
        <button
          type="button"
          className="main"
          disabled={!target}
          onClick={() => onPick(target)}
        >
          Do it
        </button>
      </div>
    </div>
  );
};

const LevelTable = ({ levels }) => (
  <dl className="levels">
    {COMBO_IDS.map((id) => {
      const { points, heat } = comboWorth(id, { levels }, 2, 1);
      const each = {
        triple: "for 2s",
        quad: "for 2s",
        quint: "for 2s",
        house: "for 2s and 1s",
      };
      return (
        <div key={id}>
          <dt>
            {COMBOS[id].name}
            <small>
              Level {levels[id] + 1}
              {each[id] ? `, ${each[id]}` : ""}
            </small>
          </dt>
          <dd>
            {points}
            {heat > 0 && <small>+{fmt(heat)} Heat</small>}
          </dd>
        </div>
      );
    })}
  </dl>
);

// Your dice, your levels.
export const DiceSheet = ({ run, onClose }) => (
  <Sheet label="Your dice" onClose={onClose}>
    <h2>Your dice</h2>
    <div className="bench">
      {run.dice.map((die, d) => (
        <div key={d} className="benchDie">
          <b>{die.name}</b>
          <DieStrip die={die} />
        </div>
      ))}
    </div>
    <InkNotes faces={run.dice.flatMap((d) => d.faces)} />
    <h2>What scores</h2>
    <LevelTable levels={run.levels} />
    <p>
      Dice you leave unrolled block {guardPerDie({ ...run })} each when you
      bank.
    </p>
  </Sheet>
);

export const RunRules = ({ onClose }) => (
  <Sheet label="How a run works" onClose={onClose}>
    <h2>How a run works</h2>
    <ul>
      <li>
        Work your way through three acts to Queen Six and her 10,000 health.
      </li>
      <li>
        In a fight, roll your dice and keep at least one that scores. Then bank,
        or roll the dice you have left.
      </li>
      <li>
        Banking hits for Points × Heat. Heat starts at 1, and every extra roll
        adds {ROLL_HEAT}.
      </li>
      <li>Every die you didn't roll again blocks 2 damage.</li>
      <li>
        A roll with nothing to keep is a bust: no hit, no block. The enemy still
        gets its turn.
      </li>
      <li>Score with all five and you get all five back.</li>
      <li>
        The enemy always shows its next move. Finish it with exactly the health
        it has left for {4} extra coins.
      </li>
      <li>
        Labels stay on your box and bend the rules. Matches work once. Tap
        either to read what it does.
      </li>
    </ul>
    <h2>What scores</h2>
    <dl>
      {SCORES.map(([dice, points, note]) => (
        <div key={dice.join("")}>
          <dt>
            <span className="mini" role="img" aria-label={dice.join(", ")}>
              {dice.map((v, i) => (
                <DieFace key={i} value={v} />
              ))}
            </span>
            {note && <small>{note}</small>}
          </dt>
          <dd>{points}</dd>
        </div>
      ))}
    </dl>
    <p>
      Four and five of a kind, full houses and rows also add Heat. Everything
      can be levelled up.
    </p>
    <h2>Inks</h2>
    <dl className="inks">
      {[...Object.entries(INKS), ["soot", SOOT]].map(
        ([ink, { name, text }]) => (
          <div key={ink}>
            <dt>
              <RunDie v={1} ink={ink} />
            </dt>
            <dd>
              <b>{name}</b> {text}
            </dd>
          </div>
        ),
      )}
    </dl>
    <h2>Good to know</h2>
    <ul>
      <li>
        <b>Burn</b> does 100 damage for each point at the start of the enemy's
        turn, then drops by 1. Armour and caps don't stop it.
      </li>
      <li>
        <b>Shield</b> soaks up damage before the enemy's health does.
      </li>
      <li>
        <b>Damp</b> means rolling on gives no Heat the first time.
      </li>
      <li>Your own block only lasts until your next turn.</li>
    </ul>
  </Sheet>
);

// Every label there is, and everybody who can be beaten.
export const Collection = ({ records, onClose }) => {
  const [open, setOpen] = useState(null);
  const ids = Object.keys(LABELS);
  const enemies = Object.keys(ENEMIES);
  const found = ids.filter((id) => records.found.includes(id));
  const beaten = enemies.filter((id) => records.beaten.includes(id));
  return (
    <Sheet label="Collection" onClose={onClose}>
      <h2>Labels</h2>
      <p>
        {found.length} of {ids.length} found.{" "}
        {found.length > 0 && "Tap one to read it."}
      </p>
      <div className="album">
        {ids.map((id) =>
          found.includes(id) ? (
            <button
              key={id}
              type="button"
              aria-label={LABELS[id].name}
              aria-pressed={open === id}
              onClick={() => setOpen(open === id ? null : id)}
            >
              <LabelArt id={id} />
            </button>
          ) : (
            <span key={id} className="missing">
              ?
            </span>
          ),
        )}
      </div>
      <p className="albumNote" role="status">
        {open && (
          <>
            <b>{LABELS[open].name}.</b> {LABELS[open].text}
          </>
        )}
      </p>
      <h2>Beaten</h2>
      <p>
        {beaten.length} of {enemies.length}.
      </p>
      <div className="album faces">
        {enemies.map((id) => (
          <span key={id} className={beaten.includes(id) ? "" : "missing"}>
            {beaten.includes(id) ? (
              <>
                <EnemyArt id={id} mood="sad" />
                <small>{ENEMIES[id].name}</small>
              </>
            ) : (
              "?"
            )}
          </span>
        ))}
      </div>
    </Sheet>
  );
};
