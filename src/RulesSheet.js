import React from "react";
import { DieFace } from "./Die";
import { Sheet } from "./Sheet";

export const SCORES = [
  [[1], "100"],
  [[5], "50"],
  [[1, 1, 1], "1,000"],
  [[4, 4, 4], "400", "Three of a kind: 100 × the number"],
  [[4, 4, 4, 4], "800", "Four of a kind: double that"],
  [[4, 4, 4, 4, 4], "1,600", "Five of a kind: double again"],
  [[3, 3, 3, 6, 6], "900", "Full house: the three, plus 100 × the pair"],
  [[2, 3, 4, 5], "250", "Any four in a row"],
  [[2, 3, 4, 5, 6], "500", "Five in a row"],
];

const fmt = (n) => n.toLocaleString("en-US");

// Describes the rules of the game being played, or of the next one.
export const RulesSheet = ({ rules, onClose }) => (
  <Sheet label="Rules" onClose={onClose}>
    <h2>How to play</h2>
    <ul>
      <li>Roll, then keep at least one scoring die or set.</li>
      <li>
        Tap a die to keep it. Dice that only score together move together.
      </li>
      <li>
        Bank your points, or roll the dice you have left. The match burns
        shorter as you run out of dice.
      </li>
      <li>A roll that scores nothing loses the whole turn.</li>
      <li>Score with all five and you get all five back.</li>
      {rules.exact ? (
        <li>
          You need exactly {fmt(rules.target)}. Dice that would take you past it
          don't count.
        </li>
      ) : (
        <li>The first to reach or pass {fmt(rules.target)} wins.</li>
      )}
      {rules.opening > 0 && (
        <li>
          While your score is 0, you need {fmt(rules.opening)} in one turn
          before you can bank.
        </li>
      )}
      {rules.steal !== "off" && (
        <li>
          With 2 or more players, you can steal: start from the points the last
          player banked and roll the dice they left.{" "}
          {rules.steal === "keep"
            ? "They keep their points."
            : "If you bank it, they lose those points."}
        </li>
      )}
      <li>Bots roll the same fair dice as you and follow the same rules.</li>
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
    <p>Sets only count when they come from a single roll.</p>
  </Sheet>
);
