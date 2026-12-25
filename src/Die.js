import React from "react";
import { useSettings } from "./settings";

// Pip positions on a 3x3 grid, by face.
export const PIPS = {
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

// The drawing itself, on a 100 x 100 square, for use inside another picture.
export const DieShape = ({ value, numbers }) => (
  <>
    <rect className="edge" x="1.5" y="1.5" width="97" height="97" rx="19" />
    <rect className="top" x="1.5" y="1.5" width="97" height="88" rx="19" />
    {numbers ? (
      <text x="50" y="69" textAnchor="middle">
        {value}
      </text>
    ) : (
      PIPS[value].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={25 + x * 25} cy={21 + y * 25} r="9.5" />
      ))
    )}
  </>
);

export const DieFace = ({ value }) => {
  const { numbers } = useSettings();
  return (
    <svg className="face" viewBox="0 0 100 100" aria-hidden="true">
      <DieShape value={value} numbers={numbers} />
    </svg>
  );
};
