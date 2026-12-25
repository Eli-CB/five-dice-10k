import React from "react";
import { PIPS } from "../../Die";
import { useSettings } from "../../settings";

// A die face printed in one of the special inks. The colour says which, and so
// does the little sign at the bottom.
const SIGNS = {
  gold: (
    <circle
      cx="0"
      cy="0"
      r="7"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.5"
    />
  ),
  ember: <path d="M0 10C-8 7-7-2 1-11 5-4 9 0 7 5 5 9 3 10 0 10z" />,
  iron: <path d="M0-10l9 3v7c0 5-4 8-9 10-5-2-9-5-9-10v-7z" />,
  rose: (
    <path d="M0 10C-11 2-10-7-4-8c2 0 3 2 4 3 1-1 2-3 4-3 6 1 7 10-4 18z" />
  ),
  bold: <path d="M0-10v20M-10 0h20" stroke="currentColor" strokeWidth="6.5" />,
  fuse: (
    <path
      d="M-10 6q5-13 10-3t10-8"
      fill="none"
      stroke="currentColor"
      strokeWidth="5"
      strokeLinecap="round"
    />
  ),
  clover: (
    <g>
      <circle cx="0" cy="-5.5" r="5" />
      <circle cx="-5.5" cy="2" r="5" />
      <circle cx="5.5" cy="2" r="5" />
      <path d="M-1.5 2h3l1.5 9h-6z" />
    </g>
  ),
};

const STAR = Array.from({ length: 10 }, (_, i) => {
  const a = (Math.PI * i) / 5 - Math.PI / 2;
  const r = i % 2 ? 15 : 35;
  return `${50 + Math.cos(a) * r},${47 + Math.sin(a) * r}`;
}).join(" ");

export const RunDie = ({ v, ink }) => {
  const { numbers } = useSettings();
  return (
    <svg
      className={`face ${ink ? `ink ${ink}` : ""}`}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <rect className="edge" x="1.5" y="1.5" width="97" height="97" rx="19" />
      <rect className="top" x="1.5" y="1.5" width="97" height="88" rx="19" />
      {ink === "wild" ? (
        <polygon className="star" points={STAR} />
      ) : numbers ? (
        <text x="50" y="69" textAnchor="middle">
          {v}
        </text>
      ) : (
        PIPS[v].map(([x, y]) => (
          <circle
            key={`${x}${y}`}
            className="pip"
            cx={25 + x * 25}
            cy={21 + y * 25}
            r="9.5"
          />
        ))
      )}
      {ink === "soot" && (
        <path
          className="smudge"
          d="M14 40c4-20 22-24 34-20 14-10 36 0 36 18 8 14-4 32-18 30-10 12-32 10-38 0C14 66 8 52 14 40z"
        />
      )}
      {SIGNS[ink] && (
        <g className="sign" transform="translate(50 77)">
          {SIGNS[ink]}
        </g>
      )}
    </svg>
  );
};
