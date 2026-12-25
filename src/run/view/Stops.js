import React, { useState } from "react";
import { botById } from "../../roster";
import { ENEMIES } from "../enemies";
import { EVENTS, optionCard } from "../events";
import { LABEL_SPACES, stat } from "../labels";
import { REROLL_PRICE, cardProblem, priceOf, targetOf } from "../offers";
import { EXACT_BONUS, SKIP_BONUS, restHeal } from "../run";
import { COMBOS, COMBO_IDS, comboWorth } from "../scoring";
import { EnemyArt } from "./EnemyArt";
import { Icon } from "./Icons";
import { RunDie } from "./RunDie";
import { Card, Heading } from "./parts";
import { plural } from "./words";

// The screens between fights. `pick(card, then)` asks the player to point at
// a face or a die when the card needs one, and then calls back with it.

export const Reward = ({ run, dispatch, pick }) => {
  const { reward, phase } = run;
  const chest = phase === "chest";
  const id = run.fight && run.fight.enemy.id;
  const bot = id && ENEMIES[id].bot;
  const full = run.labels.length >= LABEL_SPACES;
  const waiting =
    (reward.labels.length > 0 && !reward.labelTaken) ||
    (reward.cards.length > 0 && !reward.cardTaken);
  const boss = reward.kind === "boss";
  return (
    <>
      <div className="stopBody">
        {chest ? (
          <Heading title="A label box">Somebody forgot it. Take one.</Heading>
        ) : (
          <div className="victory">
            <div className="portrait">
              <EnemyArt id={id} mood="sad" />
            </div>
            <div>
              <h2>{ENEMIES[id].name} is out!</h2>
              {bot && <q>{botById(bot).lines.lose[0]}</q>}
              <p className="earned">
                <Icon name="coin" /> {plural(reward.coins, "coin")} earned
                {reward.exact && <b>Exact finish! +{EXACT_BONUS} coins</b>}
              </p>
            </div>
          </div>
        )}
        {reward.labels.length > 0 && !reward.labelTaken && (
          <section>
            <h3>
              Pick a label
              {full && (
                <small>Your box is full. Tap a label above to sell it.</small>
              )}
            </h3>
            {reward.labels.map((label, i) => (
              <Card
                key={label}
                run={run}
                card={{ kind: "label", id: label }}
                disabled={full}
                onClick={() => dispatch({ type: "takeLabel", i })}
              />
            ))}
          </section>
        )}
        {reward.cards.length > 0 && !reward.cardTaken && (
          <section>
            <h3>Pick an upgrade</h3>
            {reward.cards.map((card, i) => (
              <Card
                key={i}
                run={run}
                card={card}
                disabled={!!cardProblem(run, card)}
                onClick={() =>
                  pick(card, (target) =>
                    dispatch({ type: "takeCard", i, target }),
                  )
                }
              />
            ))}
          </section>
        )}
      </div>
      <footer>
        <div className="actions">
          <button
            type="button"
            className={waiting ? "quiet" : "main"}
            onClick={() => dispatch({ type: "leaveReward" })}
          >
            {boss ? "On to the next act" : waiting ? "Leave the rest" : "Go on"}
            {!chest && !reward.cardTaken && (
              <small>+{SKIP_BONUS} coins for skipping the upgrade</small>
            )}
          </button>
        </div>
      </footer>
    </>
  );
};

export const Shop = ({ run, dispatch, pick }) => {
  const { shop } = run;
  const line = (shelf) => (item, i) => {
    const price = priceOf(run, item);
    return (
      <Card
        key={`${shelf}${i}${shop.rerolls}`}
        run={run}
        card={item}
        price={price}
        gone={item.sold}
        disabled={run.coins < price || !!cardProblem(run, item)}
        onClick={() =>
          pick(item, (target) => dispatch({ type: "buy", shelf, i, target }))
        }
      />
    );
  };
  const scrub = { kind: "scrub" };
  const reroll = REROLL_PRICE + shop.rerolls;
  return (
    <>
      <div className="stopBody">
        <Heading title="The corner shop">
          {stat(run, "discount")
            ? "Penny Off is already taken off the prices."
            : "Tap a label above to sell it."}
        </Heading>
        <section>
          <h3>
            Labels
            <button
              type="button"
              className="restock"
              disabled={run.coins < reroll}
              onClick={() => dispatch({ type: "restock" })}
            >
              Restock <Icon name="coin" />
              {reroll}
            </button>
          </h3>
          {shop.labels.map(line("labels"))}
        </section>
        <section>
          <h3>Upgrades</h3>
          {shop.cards.map(line("cards"))}
          <Card
            run={run}
            card={scrub}
            price={priceOf(run, scrub)}
            disabled={
              run.coins < priceOf(run, scrub) ||
              !run.dice.some((d) => d.faces.some((f) => f.ink))
            }
            onClick={() =>
              pick(scrub, (target) => dispatch({ type: "scrub", target }))
            }
          />
        </section>
        <section>
          <h3>Matches</h3>
          {shop.matches.map(line("matches"))}
        </section>
      </div>
      <footer>
        <div className="actions">
          <button
            type="button"
            className="main"
            onClick={() => dispatch({ type: "leave" })}
          >
            Leave the shop
          </button>
        </div>
      </footer>
    </>
  );
};

const Option = ({ icon, title, hint, disabled, onClick }) => (
  <button type="button" className="offer" disabled={disabled} onClick={onClick}>
    {icon && (
      <span className="art">
        <span className="levelArt">
          <Icon name={icon} />
        </span>
      </span>
    )}
    <span className="about">
      <b>{title}</b>
      <span className="text">{hint}</span>
    </span>
  </button>
);

const levelText = (run, id) => {
  const worth = (levels) => {
    const { points, heat } = comboWorth(id, { levels }, 2, 1);
    return { points, heat };
  };
  const now = worth(run.levels);
  const next = worth({ ...run.levels, [id]: run.levels[id] + 1 });
  return [
    `+${next.points - now.points} points`,
    next.heat > now.heat && `+${next.heat - now.heat} Heat`,
  ]
    .filter(Boolean)
    .join(", ");
};

export const Rest = ({ run, dispatch, pick }) => {
  const [mode, setMode] = useState(null);
  const heals = Math.min(restHeal(run), run.maxHp - run.hp);
  return (
    <>
      <div className="stopBody">
        <Heading title="By the fireplace">
          {mode === "practise"
            ? "Which one do you want to practise?"
            : mode === "whittle"
              ? "Which number do you want to carve?"
              : "It's warm here, and there's time for one thing."}
        </Heading>
        {!mode && (
          <section>
            <Option
              icon="health"
              title="Sleep"
              hint={
                heals > 0
                  ? `Heal ${heals}. You have ${run.hp} of ${run.maxHp}.`
                  : "You're already at full health."
              }
              disabled={heals === 0}
              onClick={() => dispatch({ type: "rest", choice: "heal" })}
            />
            <Option
              icon="up"
              title="Practise"
              hint="Level up a combination of your choice."
              onClick={() => setMode("practise")}
            />
            <Option
              icon="dice"
              title="Whittle"
              hint="Turn any face into any number."
              onClick={() => setMode("whittle")}
            />
          </section>
        )}
        {mode === "practise" && (
          <section>
            {COMBO_IDS.map((id) => (
              <Option
                key={id}
                title={`${COMBOS[id].name}, level ${run.levels[id] + 2}`}
                hint={levelText(run, id)}
                onClick={() =>
                  dispatch({ type: "rest", choice: "practise", combo: id })
                }
              />
            ))}
          </section>
        )}
        {mode === "whittle" && (
          <div className="numbers">
            {[1, 2, 3, 4, 5, 6].map((v) => (
              <button
                key={v}
                type="button"
                aria-label={`${v}`}
                onClick={() =>
                  pick({ kind: "carve", v }, (target) =>
                    dispatch({ type: "rest", choice: "whittle", v, target }),
                  )
                }
              >
                <RunDie v={v} />
              </button>
            ))}
          </div>
        )}
      </div>
      <footer>
        <div className="actions">
          <button
            type="button"
            className="quiet"
            onClick={() => (mode ? setMode(null) : dispatch({ type: "leave" }))}
          >
            {mode ? "Back" : "Move on without resting"}
          </button>
        </div>
      </footer>
    </>
  );
};

export const Event = ({ run, dispatch, pick }) => {
  const { id, result } = run.event;
  const { name, face, text, options } = EVENTS[id];
  return (
    <>
      <div className="stopBody">
        <div className="odd">
          <div className="portrait">
            <EnemyArt id={face} mood={result ? "happy" : "calm"} />
          </div>
          <h2>{name}</h2>
          <p>{result || text}</p>
        </div>
        {!result && (
          <section>
            {options.map((option, i) => {
              const card = optionCard(run.event, option);
              const go = (target) => dispatch({ type: "choose", i, target });
              return (
                <Option
                  key={option.text}
                  title={option.text}
                  hint={option.hint}
                  disabled={option.can && !option.can(run)}
                  onClick={() =>
                    card && targetOf(card) ? pick(card, go) : go()
                  }
                />
              );
            })}
          </section>
        )}
      </div>
      {result && (
        <footer>
          <div className="actions">
            <button
              type="button"
              className="main"
              onClick={() => dispatch({ type: "eventDone" })}
            >
              Go on
            </button>
          </div>
        </footer>
      )}
    </>
  );
};
