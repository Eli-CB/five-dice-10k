import React from "react";
import { Match } from "../../Match";
import { BotFace } from "../../BotFace";
import { botById } from "../../roster";
import { useSettings } from "../../settings";
import {
  canBank,
  enemyMove,
  enemyOf,
  nextBustChance,
  nextDice,
  rollProblem,
  tableFaces,
  usableDice,
} from "../fight";
import { LABELS } from "../labels";
import { EnemyArt } from "./EnemyArt";
import { Icon } from "./Icons";
import { RunDie } from "./RunDie";
import {
  beatText,
  big,
  coachText,
  diceWord,
  fightText,
  fmt,
  fxText,
  moveSigns,
  moveText,
} from "./words";

const percent = (n) => `${Math.round(n * 100)}%`;

// How the enemy looks while a beat is playing.
function moodOf(beat, f) {
  if (!beat) return f.phase === "bust" ? "happy" : "calm";
  if (["hit", "win", "stunned"].includes(beat.type)) return "sad";
  if (["hurt", "bust"].includes(beat.type)) return "happy";
  return "think";
}

const Enemy = ({ s, beat, now, at }) => {
  const { enemy, ban } = s.fight;
  const def = enemyOf(s);
  const move = enemyMove(s);
  const hurts = beat && beat.type === "hit";
  const acts = beat && ["hurt", "enemy"].includes(beat.type);
  const dead = now.enemyHp <= 0;
  const share = beat && hurts ? Math.min(1, beat.amount / enemy.max) : 0;
  return (
    <section className="enemy" aria-label={def.name}>
      <div
        key={hurts || acts ? at : "still"}
        className={`portrait${hurts ? " hit" : ""}${acts ? " acts" : ""}${
          dead ? " out" : ""
        }`}
        style={{ "--force": 0.5 + share * 1.5 }}
      >
        <EnemyArt id={enemy.id} mood={moodOf(beat, s.fight)} />
        {hurts && (
          <b
            className={`pop damage${beat.burn ? " burn" : ""}`}
            style={{ fontSize: `${26 + Math.min(1, share * 1.6) * 26}px` }}
          >
            {big(beat.amount)}
          </b>
        )}
      </div>
      <div className="facts">
        <h2>{def.name}</h2>
        <div
          className="bar"
          role="img"
          aria-label={`${now.enemyHp} of ${enemy.max} health`}
        >
          <i style={{ width: `${(100 * now.enemyHp) / enemy.max}%` }} />
          <span>{big(now.enemyHp)}</span>
        </div>
        <div className="intent" role="img" aria-label={moveText(s, move)}>
          <small>{enemy.stun ? "Misses its turn" : `Next: ${move.name}`}</small>
          {!enemy.stun &&
            moveSigns(s, move).map(([icon, text]) => (
              <span key={icon} className={`sign-${icon}`}>
                <Icon name={icon} />
                {text}
              </span>
            ))}
        </div>
        {(now.shield > 0 || now.burn > 0 || now.str > 0 || ban > 0) && (
          <ul className="chips">
            {ban > 0 && <li className="ban">{ban}s don't score</li>}
            {now.shield > 0 && (
              <li className="shield">Shield {big(now.shield)}</li>
            )}
            {now.burn > 0 && <li className="burning">Burn {now.burn}</li>}
            {now.str > 0 && (
              <li aria-label={`+${now.str} attack`}>
                <Icon name="attack" /> +{now.str}
              </li>
            )}
          </ul>
        )}
      </div>
      {def.trait && <p className="trait">{def.trait}</p>}
    </section>
  );
};

// Points × Heat, the way they stand or would stand after banking.
const Score = ({ points, heat, beat }) => {
  const type = beat && beat.fx;
  const flames = Math.min(5, Math.floor(heat));
  return (
    <div className="score" style={{ "--heat": Math.min(heat, 8) }}>
      <span className={type && type.points ? "points bump" : "points"}>
        <small>Points</small>
        <b key={points}>{big(points)}</b>
      </span>
      <i aria-hidden="true">×</i>
      <span
        className={type && (type.heat || type.times) ? "heat bump" : "heat"}
      >
        <small>Heat</small>
        <b key={heat}>{fmt(heat)}</b>
        <span className="flames" aria-hidden="true">
          {Array.from({ length: flames }, (_, i) => (
            <Icon key={i} name="heat" />
          ))}
        </span>
      </span>
    </div>
  );
};

export const Fight = ({ s, beat, at, pre, aiming, coach, dispatch, onAim }) => {
  const { dimDuds, bestPick } = useSettings();
  const f = s.fight;
  const { phase } = f;
  const busy = !!beat;
  const now = beat
    ? beat.now
    : {
        points: pre ? pre.points : f.points,
        heat: pre ? pre.heat : f.heat,
        enemyHp: f.enemy.hp,
        shield: f.enemy.shield,
        burn: f.enemy.burn,
        str: f.enemy.str,
      };
  const choosing = phase === "choose" && !busy;
  const usable = phase === "choose" ? usableDice(s) : new Set();
  const faces = tableFaces(s);
  const legal = canBank(s);
  const problem = rollProblem(s);
  const next = phase === "ready" || legal ? nextDice(s).length : f.table.length;
  const risk = !problem ? nextBustChance(s) : null;
  const popping = beat && beat.type === "part" ? beat.dice : [];
  const popped =
    beat && beat.by && beat.by.die !== undefined ? beat.by.die : -1;
  const labelName = (i) => LABELS[s.labels[i].id].name;
  const text = aiming
    ? "Tap the die to use it on."
    : beat
      ? beatText(beat, s, labelName)
      : (coach && coachText(s, pre)) || fightText(s, pre);
  const total = Math.round((now.points * now.heat) / 10) * 10;

  return (
    <>
      <Enemy s={s} beat={beat} now={now} at={at} />
      <div
        className={`tray ${phase}${beat && beat.type === "hurt" && beat.amount ? " shaken" : ""}`}
        data-hot={now.heat >= 6 ? "high" : now.heat >= 3 ? "mid" : "low"}
      >
        <div className="meter">
          <Score points={now.points} heat={now.heat} beat={beat} />
          <div className="risk">
            <Match
              state={
                phase === "bust" ? "out" : phase === "ready" ? "new" : "lit"
              }
              left={next / 5}
            />
            <span>
              {phase === "bust" ? (
                "Burnt out"
              ) : phase === "ready" ? (
                `${diceWord(next)} to roll`
              ) : legal ? (
                <>
                  {diceWord(next)} next
                  {risk !== null && <b>{percent(risk)} bust</b>}
                </>
              ) : (
                `${diceWord(next)} rolled`
              )}
            </span>
          </div>
        </div>

        {phase === "ready" ? (
          <div className="hand" aria-hidden="true">
            {s.dice.map((die, i) => (
              <span
                key={i}
                className={
                  f.stolen === i ? "gone" : f.webbed.includes(i) ? "webbed" : ""
                }
              >
                <RunDie {...die.faces[(i + f.turn) % 6]} />
                {f.webbed.includes(i) && <Icon name="web" />}
                {f.stolen === i && <Icon name="snatch" />}
              </span>
            ))}
          </div>
        ) : (
          <div
            className="dice"
            key={`${f.turn}-${f.rolls}-${s.matches.length}`}
          >
            {f.table.map((d, i) => {
              const scores = popping.includes(i) || popped === i;
              return (
                <button
                  key={i}
                  type="button"
                  className={`die d${i}${
                    dimDuds && choosing && !usable.has(i) && !aiming
                      ? " dud"
                      : ""
                  }${scores ? " scores" : ""}${aiming ? " target" : ""}`}
                  aria-label={`${faces[i].v}${
                    faces[i].ink ? `, ${faces[i].ink}` : ""
                  }`}
                  aria-pressed={d.picked}
                  disabled={busy || (!aiming && !usable.has(i))}
                  onClick={() =>
                    aiming ? onAim(i) : dispatch({ type: "tap", index: i })
                  }
                >
                  <RunDie {...faces[i]} />
                  {popped === i && <em className="pop">{fxText(beat.fx)}</em>}
                  {popping[0] === i && (
                    <em className="pop">{fxText(beat.fx)}</em>
                  )}
                </button>
              );
            })}
            {phase === "bust" && !busy && !aiming && (
              <b className="stamp">Burnt!</b>
            )}
          </div>
        )}

        <div className="rail">
          {f.kept.length > 0 && (
            <span className="kept">
              Kept
              <span className="mini">
                {f.kept.map((face, i) => (
                  <RunDie key={i} {...face} />
                ))}
              </span>
            </span>
          )}
          {choosing && bestPick && !aiming && (
            <button
              type="button"
              className="tab"
              onClick={() => dispatch({ type: "best" })}
            >
              Pick best
            </button>
          )}
        </div>
      </div>

      <footer>
        <p className="message" role="status">
          <span key={beat ? at : "text"}>{text}</span>
        </p>
        <div className="actions">
          {aiming ? (
            <button type="button" className="quiet" onClick={() => onAim(null)}>
              Never mind
            </button>
          ) : phase === "ready" ? (
            <button
              type="button"
              className="main"
              disabled={busy}
              onClick={() => dispatch({ type: "roll" })}
            >
              Roll {diceWord(next)}
            </button>
          ) : phase === "bust" ? (
            <button
              type="button"
              className="main"
              disabled={busy}
              onClick={() => dispatch({ type: "bust" })}
            >
              Take the hit
            </button>
          ) : (
            <>
              <button
                type="button"
                className="bank"
                disabled={busy || !legal}
                onClick={() => dispatch({ type: "bank" })}
              >
                Bank{busy ? ` ${big(total)}` : pre ? ` ${big(pre.damage)}` : ""}
                {pre && !busy && <small>and block {pre.block}</small>}
              </button>
              <button
                type="button"
                className="main"
                disabled={busy || !!problem}
                onClick={() => dispatch({ type: "roll" })}
              >
                Roll{!busy && !problem ? ` ${diceWord(next)}` : ""}
                {risk !== null && !busy && <small>{percent(risk)} bust</small>}
              </button>
            </>
          )}
        </div>
      </footer>
    </>
  );
};

// A tough opponent makes an entrance.
export const Entrance = ({ s, onStart }) => {
  const def = enemyOf(s);
  const bot = def.bot && botById(def.bot);
  return (
    <div className="entrance">
      <small>{s.fight.kind === "boss" ? "Boss" : "Tough fight"}</small>
      <div className="portrait">
        {bot ? (
          <BotFace id={def.bot} mood="happy" />
        ) : (
          <EnemyArt id={s.fight.enemy.id} mood="happy" />
        )}
      </div>
      <h2>{def.name}</h2>
      <strong>{big(s.fight.enemy.max)} health</strong>
      {bot && <q>{bot.lines.hello[0]}</q>}
      <p>{def.trait}</p>
      <div className="actions">
        <button type="button" className="main" onClick={onStart}>
          Fight
        </button>
      </div>
    </div>
  );
};
