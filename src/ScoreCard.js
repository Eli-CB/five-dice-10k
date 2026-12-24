import React from "react";
import { DieFace } from "./Die";
import { SCORES } from "./RulesSheet";

// What scores, printed on the bottom of the empty drawer.
export const ScoreCard = () => (
  <dl className="scoreCard" aria-label="What scores">
    {SCORES.map(([dice, points]) => (
      <div key={dice.join("")}>
        <dt role="img" aria-label={dice.join(", ")}>
          {dice.map((v, i) => (
            <DieFace key={i} value={v} />
          ))}
        </dt>
        <dd>{points}</dd>
      </div>
    ))}
  </dl>
);
