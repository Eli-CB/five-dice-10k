import React from "react";

// The match beside the score. It is struck by the first roll and burns down
// as dice are used up: the shorter it gets, the riskier the next roll.
//   state  "new", "lit" or "out"
//   left   how much is left to burn, from 0 to 1
export const Match = ({ state, left = 1 }) => {
  const tip = 34 + left * 78;
  return (
    <svg className={`match ${state}`} viewBox="0 0 150 46" aria-hidden="true">
      {state !== "new" && (
        <path
          d={`M${tip - 2} 34 q14 1 ${Math.max(4, (112 - tip) / 2)} -3`}
          className="char"
        />
      )}
      <rect x="6" y="30" width={tip - 6} height="8" rx="1.5" className="wood" />
      {state === "new" && (
        <ellipse cx={tip + 3} cy="34" rx="11" ry="8" className="head" />
      )}
      {state === "lit" && (
        <g transform={`translate(${tip} 34)`}>
          <g className="flame">
            <path
              d="M0 6C-15 2-12-13 1-32 5-19 17-12 12 0 9 6 4 7 0 6z"
              className="outer"
            />
            <path
              d="M1 5C-6 2-5-6 2-16 4-9 9-5 7 0 5 5 3 5 1 5z"
              className="inner"
            />
          </g>
        </g>
      )}
      {state === "out" && (
        <g className="smoke">
          <path d={`M${tip} 26q-8-7 0-13t0-12`} />
          <path d={`M${tip + 11} 24q-7-5 0-10t0-9`} />
        </g>
      )}
    </svg>
  );
};
