import React, { useState } from "react";
import { BotFace } from "./BotFace";
import { Sheet } from "./Sheet";
import { LEVELS, ROSTER } from "./roster";
import { loadBeaten } from "./storage";

// Pick who sits in a seat: a person, or one of the bots not already playing.
export const OpponentSheet = ({ current, taken, onPick, onClose }) => {
  const [beaten] = useState(loadBeaten);

  return (
    <Sheet label="Choose an opponent" onClose={onClose}>
      <h2>Choose an opponent</h2>
      <button
        type="button"
        className="card person"
        aria-pressed={!current}
        onClick={() => onPick(false)}
      >
        <span>
          <b>A person</b>
          <small>Someone sharing this phone</small>
        </span>
      </button>
      {LEVELS.map((level) => (
        <section key={level}>
          <h3>{level}</h3>
          {ROSTER.filter((bot) => bot.level === level).map((bot) => (
            <button
              key={bot.id}
              type="button"
              className="card"
              aria-pressed={current === bot.id}
              disabled={taken.includes(bot.id)}
              onClick={() => onPick(bot.id)}
            >
              <BotFace id={bot.id} />
              <span>
                <b>{bot.name}</b> <em>{bot.rating}</em>
                {beaten.includes(bot.id) && <i>Beaten</i>}
                <small>
                  {taken.includes(bot.id)
                    ? "Already playing"
                    : `${bot.title}. ${bot.bio}`}
                </small>
              </span>
            </button>
          ))}
        </section>
      ))}
      <p>
        Ratings come from the bots playing thousands of games against each
        other. Dice are dice, though: anyone can win on a good day.
      </p>
    </Sheet>
  );
};
