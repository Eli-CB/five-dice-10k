import React from "react";
import { useSettings } from "./settings";

// Pip positions on a 3x3 grid, by face.
const PIPS = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [2, 0],
    [0, 2],
    [2, 2],
  ],
  5: [
    [0, 0],
    [2, 0],
    [1, 1],
    [0, 2],
    [2, 2],
  ],
  6: [
    [0, 0],
    [2, 0],
    [0, 1],
    [2, 1],
    [0, 2],
    [2, 2],
  ],
};

export const DieFace = ({ value }) => {
  const { numbers } = useSettings();
  return (
    <svg className="face" viewBox="0 0 100 100" aria-hidden="true">
      <rect className="edge" width="100" height="100" rx="20" />
      <rect className="top" x="4" y="3" width="92" height="88" rx="17" />
      {numbers ? (
        <text x="50" y="70" textAnchor="middle">
          {value}
        </text>
      ) : (
        PIPS[value].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={25 + x * 25} cy={22 + y * 25} r="9.5" />
        ))
      )}
    </svg>
  );
};
