import React from "react";
import { botById } from "./roster";

// Every bot is a die with a face: a coloured cube, two pip eyes, a mouth that
// follows the mood, and something to wear. Light comes from above.
const INK = "#2a0505";

const line = (d, width = 5, color = INK) => (
  <path
    d={d}
    fill="none"
    stroke={color}
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);

const LOOKS = {
  pip: {
    top: "#ffc933",
    edge: "#d18f00",
    wear: (
      <>
        <path d="M24 30a26 22 0 0 1 52 0z" fill="#1746c9" />
        <path d="M41 30a9 22 0 0 1 18 0z" fill="#fff" />
        <rect x="18" y="28" width="64" height="6" rx="3" fill="#0c2a80" />
        <path d="M50 9V3" stroke={INK} strokeWidth="3" />
        <ellipse cx="38" cy="4" rx="12" ry="3.5" fill="#e23b2e" />
        <ellipse cx="62" cy="4" rx="12" ry="3.5" fill="#e23b2e" />
      </>
    ),
    over: (
      <g fill="#e08a00">
        <circle cx="26" cy="68" r="2.5" />
        <circle cx="32" cy="72" r="2.5" />
        <circle cx="74" cy="68" r="2.5" />
        <circle cx="68" cy="72" r="2.5" />
      </g>
    ),
  },
  lou: {
    top: "#ff9248",
    edge: "#c95a12",
    wear: (
      <>
        <path d="M28 27q2-24 14-22 8 5 16 0 12-2 14 22z" fill="#7a4a22" />
        <path d="M29 20h42l1 8H28z" fill="#3b210c" />
        <path d="M2 22q14 12 48 12t48-12q-6 18-48 18T2 22z" fill="#935c2e" />
      </>
    ),
    over: line("M66 78l16 4", 3, "#fff3c9"),
  },
  dot: {
    top: "#d9bdfa",
    edge: "#a581d1",
    wear: (
      <>
        <circle cx="50" cy="11" r="11" fill="#c9ccd6" />
        <path d="M12 44q2-26 38-26t38 26q-16-14-38-14T12 44z" fill="#e4e6ee" />
      </>
    ),
    over: (
      <g fill="none" stroke="#a60b0b" strokeWidth="3.5">
        <circle cx="35" cy="57" r="12" />
        <circle cx="65" cy="57" r="12" />
        <path d="M47 57h6" />
      </g>
    ),
  },
  baron: {
    top: "#a56be0",
    edge: "#6c35a5",
    wear: (
      <>
        <rect x="28" y="0" width="44" height="28" rx="3" fill="#241433" />
        <rect x="28" y="18" width="44" height="8" fill="#ffc933" />
        <rect x="14" y="26" width="72" height="8" rx="4" fill="#241433" />
      </>
    ),
    over: (
      <>
        <circle
          cx="65"
          cy="57"
          r="12"
          fill="none"
          stroke="#ffc933"
          strokeWidth="4"
        />
        {line("M76 63l4 26", 2.5, "#ffc933")}
      </>
    ),
  },
  magpie: {
    top: "#eef2f7",
    edge: "#a9b4c4",
    wear: (
      <>
        <path d="M60 30Q62 6 84 2q0 18-14 30z" fill="#1746c9" />
        <path d="M64 30q4-14 16-24" fill="none" stroke="#fff" strokeWidth="2" />
        <path
          d="M12 46h76l10-7-3 12 5 9-12 4-14 6-24-7-24 7-14-6z"
          fill="#20242e"
        />
        <circle cx="35" cy="57" r="10" fill="#fff" />
        <circle cx="65" cy="57" r="10" fill="#fff" />
      </>
    ),
  },
  sarge: {
    top: "#a9b87a",
    edge: "#71804a",
    wear: (
      <>
        <path d="M14 22Q18 4 50 4t36 18l-6 12H20z" fill="#4c5a2c" />
        <path d="M18 28h64l4 9q-36-8-72 0z" fill="#232b12" />
        <path d="M50 9l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#ffc933" />
      </>
    ),
    over: (
      <>
        {line("M26 45l16 4M74 45l-16 4")}
        <path
          d="M30 74q10-10 20-4 10-6 20 4-10 3-20-1-10 4-20 1z"
          fill="#3d2a14"
        />
      </>
    ),
  },
  prof: {
    top: "#55c9bd",
    edge: "#1f8c82",
    wear: (
      <>
        <path d="M26 20h48v14q-24-8-48 0z" fill="#16323a" />
        <path d="M50 3l46 14-46 14L4 17z" fill="#1f4753" />
        <path d="M50 17l34 5v14" fill="none" stroke="#ffc933" strokeWidth="3" />
        <circle cx="84" cy="38" r="4" fill="#ffc933" />
      </>
    ),
    over: (
      <g fill="none" stroke={INK} strokeWidth="3.5">
        <rect x="23" y="47" width="23" height="20" rx="4" />
        <rect x="54" y="47" width="23" height="20" rx="4" />
        <path d="M46 55h8" />
      </g>
    ),
  },
  queen: {
    top: "#ff7f9f",
    edge: "#c93a63",
    wear: (
      <>
        <path d="M20 34L14 6l19 13L50 0l17 19L86 6l-6 28z" fill="#ffc933" />
        <path d="M19 27h62l-1 8H20z" fill="#d18f00" />
        <circle cx="50" cy="20" r="5" fill="#1746c9" />
        <circle cx="31" cy="24" r="3" fill="#e23b2e" />
        <circle cx="69" cy="24" r="3" fill="#e23b2e" />
      </>
    ),
    over: line("M22 51l-6-4M25 46l-4-5M78 51l6-4M75 46l4-5", 3),
  },
};

const MOUTHS = {
  calm: "M40 80q10 5 20 0",
  happy: "M34 76q16 17 32 0z",
  sad: "M37 85q13-13 26 0",
  think: "M44 82h14",
};

export const BotFace = ({ id, mood = "calm" }) => {
  const bot = botById(id);
  const look = LOOKS[bot.id];
  const eyeY = mood === "think" ? 53 : 57;
  return (
    <svg className="botFace" viewBox="0 -4 100 106" aria-hidden="true">
      <rect
        x="12"
        y="24"
        width="76"
        height="76"
        rx="18"
        fill={look.edge}
        stroke={INK}
        strokeWidth="3"
      />
      <rect
        x="12"
        y="24"
        width="76"
        height="69"
        rx="18"
        fill={look.top}
        stroke={INK}
        strokeWidth="3"
      />
      {look.wear}
      <circle cx="35" cy={eyeY} r="6.5" fill={INK} />
      <circle cx="65" cy={eyeY} r="6.5" fill={INK} />
      <circle cx="37" cy={eyeY - 2} r="2" fill="#fff" />
      <circle cx="67" cy={eyeY - 2} r="2" fill="#fff" />
      <path
        d={MOUTHS[mood]}
        fill={mood === "happy" ? INK : "none"}
        stroke={INK}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {look.over}
    </svg>
  );
};
