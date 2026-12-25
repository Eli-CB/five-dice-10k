import React, { useCallback, useEffect, useState } from "react";
import { useScreenAwake, useSoundUnlock, playSound } from "../../feedback";
import { botById } from "../../roster";
import { useSettings } from "../../settings";
import { BOXES } from "../boxes";
import { ENEMIES } from "../enemies";
import { canBank, preview, rollProblem } from "../fight";
import { ROWS } from "../map";
import { MATCHES } from "../matches";
import { targetOf } from "../offers";
import { actInfo } from "../run";
import { EnemyArt } from "./EnemyArt";
import { Entrance, Fight } from "./Fight";
import { Icon } from "./Icons";
import { LabelArt } from "./LabelArt";
import { MapView } from "./MapView";
import { BoxRow } from "./parts";
import {
  DiceSheet,
  LabelPopup,
  MatchPopup,
  RunRules,
  Workbench,
} from "./Sheets";
import { Event, Rest, Reward, Shop } from "./Stops";
import { usePlayback } from "./usePlayback";
import { big, plural } from "./words";

const TopBar = ({ view, beat, onOpen }) => {
  const { hp, coins, block } = beat
    ? beat.now
    : {
        hp: view.hp,
        coins: view.coins,
        block: view.fight && view.phase === "fight" ? view.fight.block : 0,
      };
  const hurt = beat && beat.type === "hurt" && beat.amount > 0;
  const low = hp <= view.maxHp * 0.3;
  return (
    <header className="topBar">
      <div
        className={`health${hurt ? " hurt" : ""}${low ? " low" : ""}`}
        role="img"
        aria-label={`${hp} of ${view.maxHp} health`}
      >
        <Icon name="health" />
        <div className="bar">
          <i style={{ width: `${(100 * hp) / view.maxHp}%` }} />
          <span>
            {hp}/{view.maxHp}
          </span>
        </div>
      </div>
      {block > 0 && (
        <span
          className="stat blockStat"
          role="img"
          aria-label={`${block} block`}
        >
          <Icon name="block" />
          {block}
        </span>
      )}
      <span className="stat" role="img" aria-label={plural(coins, "coin")}>
        <Icon name="coin" />
        {coins}
      </span>
      <button
        type="button"
        aria-label="Your dice"
        onClick={() => onOpen("dice")}
      >
        <Icon name="dice" />
      </button>
      <button type="button" aria-label="Menu" onClick={() => onOpen("menu")}>
        <Icon name="menu" />
      </button>
    </header>
  );
};

const Menu = ({ run, onOpen, onClose, onSettings, onHome, onAbandon }) => {
  const [sure, setSure] = useState(false);
  return (
    <div
      className="confirm popup"
      role="dialog"
      aria-label="Menu"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="menu">
        <h2>
          {actInfo(run).name}
          <small>
            Act {run.act}, stop {run.path.length} of {ROWS + 1}
            {run.wind > 0 && `. Wind ${run.wind}`}
            {run.daily && ". Daily run"}
          </small>
        </h2>
        <button type="button" onClick={() => onOpen("map")}>
          See the map
        </button>
        <button type="button" onClick={() => onOpen("rules")}>
          How it works
        </button>
        <button type="button" onClick={onSettings}>
          Settings
        </button>
        <button type="button" onClick={onHome}>
          Save and go home
        </button>
        <button
          type="button"
          className={sure ? "asking" : ""}
          onClick={() => (sure ? onAbandon() : setSure(true))}
        >
          {sure ? "Tap again to give up this run" : "Give up"}
        </button>
        <div className="actions">
          <button type="button" className="main" onClick={onClose}>
            Keep playing
          </button>
        </div>
      </div>
    </div>
  );
};

const Stat = ({ name, children }) => (
  <div>
    <dt>{name}</dt>
    <dd>{children}</dd>
  </div>
);

const Ending = ({ run, records, dispatch, onAgain, onHome }) => {
  const last = records.history[0];
  const unlocked = BOXES.filter(
    (b) => last && last.id === run.id && last.unlocked.includes(b.id),
  );
  const won = run.phase === "won";
  const { stats } = run;
  const id = run.fight ? run.fight.enemy.id : "queen";
  const bot = ENEMIES[id].bot;
  const line = bot && botById(bot).lines[won ? "lose" : "win"][0];
  return (
    <>
      <div className={`ending ${won ? "won" : "lost"}`}>
        <div className="crest">
          {won && <div className="rays" />}
          <div className="portrait">
            <EnemyArt id={id} mood={won ? "sad" : "happy"} />
          </div>
          <h2>{won ? "Queen Six is beaten!" : "Burnt out"}</h2>
          <p>
            {line ? (
              <q>{line}</q>
            ) : (
              `${ENEMIES[id].name} put you out in ${actInfo(run).name.replace(
                /^The /,
                "the ",
              )}.`
            )}
          </p>
        </div>
        <dl className="tallies">
          <Stat name="Hardest hit">{big(stats.best)}</Stat>
          <Stat name="Damage done">{big(stats.damage)}</Stat>
          <Stat name="Stops">{run.floor}</Stat>
          <Stat name="Enemies beaten">{run.beaten.length}</Stat>
          <Stat name="All five scored">{stats.hot}×</Stat>
          <Stat name="Busts">{stats.busts}</Stat>
          <Stat name="Exact finishes">{stats.exact}</Stat>
          <Stat name="Turns">{stats.turns}</Stat>
        </dl>
        {run.labels.length > 0 && (
          <div className="lastBox">
            {run.labels.map((l) => (
              <LabelArt key={l.id} id={l.id} />
            ))}
          </div>
        )}
        {unlocked.map((box) => (
          <p key={box.id} className="unlocked" data-theme={box.theme}>
            <b>New box: {box.name}.</b> {box.text}
          </p>
        ))}
        {won && (
          <p className="onward">
            You can stop here as the winner, or carry the flame onwards: the
            same three acts, with much tougher enemies.
          </p>
        )}
      </div>
      <footer>
        <div className="actions">
          {won ? (
            <>
              <button type="button" className="quiet" onClick={onHome}>
                Finish
              </button>
              <button
                type="button"
                className="main"
                onClick={() => dispatch({ type: "keepGoing" })}
              >
                Keep going
              </button>
            </>
          ) : (
            <>
              <button type="button" className="quiet" onClick={onHome}>
                Home
              </button>
              <button type="button" className="main" onClick={onAgain}>
                New run
              </button>
            </>
          )}
        </div>
      </footer>
    </>
  );
};

export const RunScreen = ({
  run,
  dispatch,
  coach,
  records,
  paused,
  onHome,
  onAgain,
  onAbandon,
  onSettings,
}) => {
  const settings = useSettings();
  const { view, beat, at, playing, skip } = usePlayback(run, settings);
  const [open, setOpen] = useState(null); // "dice", "menu", "map", "rules"
  const [label, setLabel] = useState(null); // space being looked at
  const [match, setMatch] = useState(null);
  const [aiming, setAiming] = useState(null); // match waiting for a die
  const [work, setWork] = useState(null); // { card, then }
  const [met, setMet] = useState(null); // floor whose opponent has entered
  useSoundUnlock();
  useScreenAwake(settings.awake);

  const { phase, fight } = view;
  const { sound } = settings;
  const entrance =
    phase === "fight" &&
    fight.kind !== "fight" &&
    fight.turn === 1 &&
    fight.phase === "ready" &&
    met !== view.floor &&
    !playing;
  const pre = phase === "fight" && !playing ? preview(view) : null;
  const covered =
    paused ||
    entrance ||
    !!work ||
    open !== null ||
    label !== null ||
    match !== null;

  const act = useCallback(
    (action) => {
      if (["buy", "sell", "takeCard", "takeLabel"].includes(action.type)) {
        playSound("coin", sound);
      }
      dispatch(action);
    },
    [dispatch, sound],
  );

  // On a keyboard: 1 to 5 for the dice, B to bank, R or space to roll.
  useEffect(() => {
    if (phase !== "fight" || covered) return undefined;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.target.tagName === "BUTTON" && [" ", "Enter"].includes(e.key)) {
        return;
      }
      const key = e.key.toLowerCase();
      if (playing) {
        if (key === " ") skip();
        return;
      }
      if (aiming !== null) return;
      if (/^[1-5]$/.test(key)) act({ type: "tap", index: Number(key) - 1 });
      if (key === "b" && canBank(view)) act({ type: "bank" });
      if (key === "r" || key === " ") {
        e.preventDefault();
        if (fight.phase === "bust") act({ type: "bust" });
        else if (!rollProblem(view)) act({ type: "roll" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, covered, playing, aiming, view, fight, act, skip]);

  // Asks for a face or a die first when the card needs one.
  const pick = (card, then) =>
    targetOf(card) ? setWork({ card, then }) : then();

  const strike = () => {
    const i = match;
    setMatch(null);
    if (MATCHES[run.matches[i]].target === "die") return setAiming(i);
    playSound("strike", sound);
    return act({ type: "match", i });
  };

  const aimAt = (index) => {
    if (index !== null) {
      playSound("strike", sound);
      act({ type: "match", i: aiming, index });
    }
    setAiming(null);
  };

  const over = phase === "won" || phase === "lost";
  const stop = { run: view, dispatch: act, pick };

  return (
    <div
      className={`run${over ? " over" : ""}${playing ? " playing" : ""}`}
      onClick={playing ? skip : undefined}
    >
      {!over && <TopBar view={view} beat={beat} onOpen={setOpen} />}
      {!over && (
        <BoxRow
          run={view}
          beat={beat}
          struck={aiming}
          onLabel={(i) => !playing && setLabel(i)}
          onMatch={(i) => !playing && aiming === null && setMatch(i)}
        />
      )}
      {view.note && !playing && <p className="note">{view.note}</p>}

      {phase === "map" && (
        <MapView
          key={view.act}
          run={view}
          onTravel={(id) => act({ type: "travel", id })}
        />
      )}
      {phase === "fight" && (
        <Fight
          s={view}
          beat={beat}
          at={at}
          pre={pre}
          aiming={aiming !== null}
          coach={coach}
          dispatch={act}
          onAim={aimAt}
        />
      )}
      {(phase === "reward" || phase === "chest") && <Reward {...stop} />}
      {phase === "shop" && <Shop {...stop} />}
      {phase === "rest" && <Rest {...stop} />}
      {phase === "event" && <Event {...stop} />}
      {over && (
        <Ending
          run={view}
          records={records}
          dispatch={act}
          onAgain={onAgain}
          onHome={onHome}
        />
      )}

      {entrance && <Entrance s={view} onStart={() => setMet(view.floor)} />}
      {label !== null && run.labels[label] && (
        <LabelPopup
          run={run}
          i={label}
          dispatch={act}
          onClose={() => setLabel(null)}
        />
      )}
      {match !== null && run.matches[match] && (
        <MatchPopup
          run={run}
          i={match}
          dispatch={act}
          onStrike={strike}
          onClose={() => setMatch(null)}
        />
      )}
      {work && (
        <Workbench
          run={run}
          card={work.card}
          onPick={(target) => {
            setWork(null);
            work.then(target);
          }}
          onClose={() => setWork(null)}
        />
      )}
      {open === "menu" && (
        <Menu
          run={run}
          onOpen={setOpen}
          onClose={() => setOpen(null)}
          onSettings={() => {
            setOpen(null);
            onSettings();
          }}
          onHome={onHome}
          onAbandon={onAbandon}
        />
      )}
      {open === "dice" && <DiceSheet run={run} onClose={() => setOpen(null)} />}
      {open === "rules" && <RunRules onClose={() => setOpen(null)} />}
      {open === "map" && (
        <div className="sheet mapPeek" role="dialog" aria-label="Map">
          <MapView run={run} still />
          <div className="actions">
            <button
              type="button"
              className="main"
              onClick={() => setOpen(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
