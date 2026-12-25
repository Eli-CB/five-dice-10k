import React from "react";
import { DieShape } from "../../Die";
import { LABELS } from "../labels";

// The pictures on the labels: two or three flat inks each, like the real ones.
const INK = "#26130c";
const CREAM = "#fff9e6";
const RED = "#c9281c";
const BLUE = "#1f5a9c";
const GREEN = "#2c7a4b";
const GOLD = "#f5b829";
const PLUM = "#6c3a8a";
const TEAL = "#2f9a92";
const ORANGE = "#f07b16";
const PINK = "#f39aa8";
const BROWN = "#8a5a34";
const GREY = "#c3cad3";
const COAL = "#35302f";

const O = { stroke: INK, strokeWidth: 2, strokeLinejoin: "round" };
const line = (d, width = 3, color = INK) => (
  <path
    d={d}
    fill="none"
    stroke={color}
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);

const die = (v, x, y, size = 24, turn = 0) => (
  <g
    key={`${v}${x}${y}`}
    className="labelDie"
    transform={`translate(${x} ${y}) rotate(${turn}) scale(${size / 100}) translate(-50 -50)`}
  >
    <DieShape value={v} />
  </g>
);

const flame = (x, y, s = 1, color = ORANGE) => (
  <g key={`f${x}${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
    <path
      d="M0 6C-13 2-10-11 1-26 4-15 14-10 10 0 7 6 4 7 0 6z"
      fill={color}
      {...O}
    />
    <path d="M1 4C-5 1-4-5 2-13 4-7 7-4 6 0 4 4 3 4 1 4z" fill="#ffe27a" />
  </g>
);

const stick = (x, y, turn, { head = RED, len = 34 } = {}) => (
  <g
    key={`s${x}${y}${turn}`}
    transform={`translate(${x} ${y}) rotate(${turn})`}
  >
    <rect
      x="-2"
      y={-len / 2}
      width="4.5"
      height={len}
      fill="#f6dfae"
      {...O}
      strokeWidth="1.6"
    />
    <ellipse
      cx="0.2"
      cy={-len / 2}
      rx="4.3"
      ry="5.5"
      fill={head}
      {...O}
      strokeWidth="1.6"
    />
  </g>
);

const big = (text, { x = 30, y = 42, size = 32, fill = CREAM } = {}) => (
  <text
    x={x}
    y={y}
    textAnchor="middle"
    fontFamily="Shrikhand, Impact, sans-serif"
    fontSize={size}
    fill={fill}
    stroke={INK}
    strokeWidth="2.5"
    paintOrder="stroke"
    strokeLinejoin="round"
  >
    {text}
  </text>
);

const starPoints = (x, y, r) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI * i) / 5 - Math.PI / 2;
    const d = i % 2 ? r * 0.45 : r;
    return `${(x + Math.cos(a) * d).toFixed(1)},${(y + Math.sin(a) * d).toFixed(1)}`;
  }).join(" ");
const star = (x, y, r, fill = GOLD) => (
  <polygon
    key={`*${x}${y}`}
    points={starPoints(x, y, r)}
    fill={fill}
    {...O}
    strokeWidth="1.6"
  />
);

const coin = (x, y, r = 7) => (
  <g key={`c${x}${y}`}>
    <circle cx={x} cy={y} r={r} fill={GOLD} {...O} />
    <circle
      cx={x}
      cy={y}
      r={r * 0.55}
      fill="none"
      stroke="#a86f0c"
      strokeWidth="1.5"
    />
  </g>
);

const heart = (x, y, s = 1, fill = RED) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M0 12C-14 2-13-9-6-10c4 0 5 3 6 5 1-2 2-5 6-5 7 1 8 12-6 22z"
    fill={fill}
    {...O}
  />
);

const house = (x, y, s = 1, wall = CREAM, roof = RED) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-13" y="-4" width="26" height="19" fill={wall} {...O} />
    <path d="M-18-3L0-18 18-3z" fill={roof} {...O} />
    <rect x="-4" y="4" width="8" height="11" fill={INK} />
  </g>
);

// ground colour, and what is printed on it
const LABEL_ART = {
  redtips: [
    GOLD,
    <>
      {stick(20, 38, -14)}
      {stick(30, 35, 0)}
      {stick(40, 38, 14)}
    </>,
  ],
  aces: [RED, <>{die(1, 30, 34, 32, -8)}</>],
  highfive: [BLUE, <>{die(5, 30, 34, 32, 8)}</>],
  sixshooter: [
    BROWN,
    <>
      <circle cx="30" cy="34" r="17" fill={GREY} {...O} />
      <g fill={INK}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle
            key={i}
            cx={30 + Math.cos((i * Math.PI) / 3) * 10.5}
            cy={34 + Math.sin((i * Math.PI) / 3) * 10.5}
            r="3.6"
          />
        ))}
      </g>
      <circle cx="30" cy="34" r="2" fill={INK} />
    </>,
  ],
  tinsoldier: [
    TEAL,
    <>
      <path d="M20 14h20v14H20z" fill={INK} />
      <path d="M22 28h16v10q-8 7-16 0z" fill="#f4cfa6" {...O} />
      <path d="M17 41q13-7 26 0l2 13H15z" fill={RED} {...O} />
      {line("M22 42l16 12M38 42L22 54", 2.5, CREAM)}
      {line("M19 28h22", 3, GOLD)}
      <circle cx="27" cy="32" r="1.6" fill={INK} />
      <circle cx="34" cy="32" r="1.6" fill={INK} />
    </>,
  ],
  piggybank: [
    GREEN,
    <>
      {coin(30, 16, 6)}
      <path
        d="M12 38c0-9 9-13 18-13 8 0 15 4 17 9l4 1v8l-5 2-3 7h-6l-1-3H24l-1 3h-6l-1-5c-3-2-4-5-4-9z"
        fill={PINK}
        {...O}
      />
      {line("M25 28h9", 2.5)}
      <circle cx="41" cy="36" r="1.9" fill={INK} />
    </>,
  ],
  slowburn: [
    COAL,
    <>
      {line("M10 46q8-10 14 0t12-2", 3.5, "#d8b27c")}
      {flame(41, 38, 0.9)}
    </>,
  ],
  company: [
    PLUM,
    <>
      {die(3, 30, 22, 17)}
      {die(3, 19, 42, 17, -8)}
      {die(3, 41, 42, 17, 8)}
    </>,
  ],
  oddfellows: [
    ORANGE,
    <>
      {line("M15 24h30M15 24l0 0", 1)}
      {[17, 30, 43].map((x, i) => (
        <g key={x}>
          <circle
            cx={x}
            cy={28 + (i === 1 ? -5 : 0)}
            r="7"
            fill="#f4cfa6"
            {...O}
          />
          <path
            d={`M${x - 8} ${54}v-9q8-8 16 0v9z`}
            fill={[RED, BLUE, GREEN][i]}
            {...O}
          />
        </g>
      ))}
      <path d="M23 18h14v-7h-14z" fill={INK} />
    </>,
  ],
  evensteven: [
    TEAL,
    <>
      {line("M30 14v36M16 22h28", 3, CREAM)}
      <path d="M9 36h14q-7 8-14 0zM37 36h14q-7 8-14 0z" fill={GOLD} {...O} />
      {line("M16 22l-6 14M16 22l6 14M44 22l-6 14M44 22l6 14", 1.5)}
      <path d="M22 53h16l-3-5H25z" fill={GOLD} {...O} />
    </>,
  ],
  thermos: [
    RED,
    <>
      <rect x="21" y="22" width="18" height="33" rx="3" fill={BLUE} {...O} />
      <path d="M23 13h14v9H23z" fill={CREAM} {...O} />
      <path d="M21 32h18v9H21z" fill={GOLD} />
      {line("M39 28q8 2 6 10-1 6-6 6", 3)}
    </>,
  ],
  coupon: [
    CREAM,
    <>
      <path d="M9 22h42v7q-5 3 0 7v9H9v-9q5-4 0-7z" fill={GOLD} {...O} />
      {big("-1", { y: 41, size: 19, fill: RED })}
    </>,
  ],
  insurance: [
    BLUE,
    <>
      <path
        d="M30 12l17 6v14c0 12-8 18-17 22-9-4-17-10-17-22V18z"
        fill={CREAM}
        {...O}
      />
      {flame(29, 40, 0.85)}
    </>,
  ],
  soreloser: [
    ORANGE,
    <>
      <circle cx="30" cy="34" r="17" fill={RED} {...O} />
      {line("M20 26l7 4M40 26l-7 4", 3)}
      <circle cx="24" cy="33" r="2.3" fill={INK} />
      <circle cx="36" cy="33" r="2.3" fill={INK} />
      {line("M22 44q8-8 16 0", 3)}
    </>,
  ],
  earlybird: [
    "#8cc9e6",
    <>
      <circle cx="44" cy="20" r="8" fill={GOLD} {...O} />
      <path
        d="M10 40q8-16 22-14 4-8 12-4l6 3-6 4q0 18-18 20-12 1-16-9z"
        fill={RED}
        {...O}
      />
      <path d="M18 38q8-8 15 0-6 8-15 0z" fill={CREAM} {...O} />
      <circle cx="41" cy="26" r="1.8" fill={INK} />
      {line("M26 49v6M31 48v6", 2)}
    </>,
  ],
  matchgirl: [
    PLUM,
    <>
      <path d="M18 54q0-20 12-20t12 20z" fill={GREEN} {...O} />
      <circle cx="28" cy="26" r="9" fill="#f4cfa6" {...O} />
      <path
        d="M18 28q-2-14 10-14t11 12q-8-6-13-4-4 1-8 6z"
        fill={BROWN}
        {...O}
      />
      {stick(45, 38, 6, { len: 18 })}
      {flame(45, 26, 0.5)}
    </>,
  ],
  firecracker: [
    BLUE,
    <>
      <g transform="rotate(16 30 38)">
        <rect x="22" y="24" width="16" height="30" rx="2" fill={RED} {...O} />
        <path d="M22 31h16M22 46h16" stroke={GOLD} strokeWidth="3" />
      </g>
      {line("M35 24q2-8 9-8", 2)}
      {star(46, 16, 7)}
    </>,
  ],
  thickcard: [
    GREEN,
    <>
      {[8, 4, 0]
        .map((d) => (
          <rect
            key={d}
            x={15 + d}
            y={16 + d}
            width="24"
            height="30"
            rx="2"
            fill={d ? "#d8b27c" : CREAM}
            {...O}
          />
        ))
        .reverse()}
      {heart(31, 34, 0.7)}
    </>,
  ],
  paperweight: [
    GOLD,
    <>
      <path d="M12 46a18 20 0 0 1 36 0z" fill={TEAL} {...O} />
      <path d="M9 46h42v7H9z" fill={BROWN} {...O} />
      {line("M19 40q2-9 9-11", 3, CREAM)}
      {star(34, 39, 6)}
    </>,
  ],
  longburner: [
    RED,
    <>
      <rect x="25" y="26" width="10" height="28" fill={CREAM} {...O} />
      <path d="M14 54h32v3H14z" fill={GOLD} {...O} />
      {line("M30 26v-4", 2)}
      {flame(29.5, 18, 0.6)}
      {line("M27 32q3 3 0 8", 2, "#d8b27c")}
    </>,
  ],
  straightedge: [
    GOLD,
    <g transform="rotate(-35 30 34)">
      <rect x="4" y="27" width="52" height="14" fill={CREAM} {...O} />
      {line("M10 27v6M17 27v4M24 27v6M31 27v4M38 27v6M45 27v4M51 27v6", 1.8)}
    </g>,
  ],
  lodge: [GREEN, <>{house(30, 38, 1.2)}</>],
  matchmaker: [
    PINK,
    <>
      {stick(23, 36, 18)}
      {stick(37, 36, -18, { head: BLUE })}
      {heart(30, 17, 0.55)}
    </>,
  ],
  pairs: [
    TEAL,
    <>
      {die(4, 22, 28, 22, -10)}
      {die(4, 38, 41, 22, 8)}
    </>,
  ],
  shortcut: [
    ORANGE,
    <>
      {die(2, 15, 44, 15)}
      {die(3, 30, 33, 15)}
      {die(4, 45, 22, 15)}
      {line("M12 54h36", 2)}
    </>,
  ],
  laststraw: [
    BLUE,
    <>
      <path d="M14 52l4-26h16l4 26z" fill={CREAM} {...O} opacity="0.95" />
      <path d="M16 40h20l2 12H14z" fill={ORANGE} />
      {line("M27 46L36 12l10-2", 5)}
      {line("M27 46L36 12l10-2", 2.4, RED)}
      <path d="M14 52l4-26h16l4 26z" fill="none" {...O} />
    </>,
  ],
  allin: [
    RED,
    <>
      <path d="M10 40h40l-6 13H16z" fill={BROWN} {...O} />
      <path d="M30 12v26H14z" fill={CREAM} {...O} />
      <path d="M33 16v22h14z" fill={GOLD} {...O} />
      {line("M7 56q6-4 12 0t12 0 12 0 10 0", 2.5, CREAM)}
    </>,
  ],
  firststrike: [
    COAL,
    <>
      <path d="M34 10L16 36h12l-4 20 20-28H31z" fill={GOLD} {...O} />
    </>,
  ],
  moneybags: [
    GREEN,
    <>
      <path
        d="M24 14h12l-3 7c9 4 14 12 14 20 0 9-6 12-17 12s-17-3-17-12c0-8 5-16 14-20z"
        fill="#d8b27c"
        {...O}
      />
      {line("M24 22h12", 3, RED)}
      {coin(30, 39, 7)}
    </>,
  ],
  leftovers: [
    CREAM,
    <>
      <path d="M10 38h40q-2 14-14 14H24q-12 0-14-14z" fill={BLUE} {...O} />
      <path d="M13 38q2-12 10-9 4-9 12-4 9-2 12 13z" fill={GOLD} {...O} />
      {line("M24 20q-3-3 0-7M34 18q-3-3 0-7", 2)}
    </>,
  ],
  hedgehog: [
    GOLD,
    <>
      <path
        d="M8 48l2-9-3-3 6-3-1-6 7 0 1-7 6 3 4-6 4 6 7-3 0 7 7 1-2 6 4 4-3 10z"
        fill={BROWN}
        {...O}
      />
      <path d="M8 48q-2-12 8-13 10 1 10 13z" fill="#f4cfa6" {...O} />
      <circle cx="16" cy="41" r="1.8" fill={INK} />
      <circle cx="8" cy="46" r="2.2" fill={INK} />
    </>,
  ],
  bothends: [
    PLUM,
    <g transform="rotate(-25 30 34)">
      <rect x="14" y="30" width="32" height="9" fill={CREAM} {...O} />
      <g transform="rotate(90 50 34)">{flame(50, 36, 0.55)}</g>
      <g transform="rotate(-90 10 34)">{flame(10, 36, 0.55)}</g>
    </g>,
  ],
  lastlight: [
    COAL,
    <>
      <path d="M20 24h20v24H20z" fill="#ffe27a" {...O} />
      <path d="M17 48h26v6H17zM20 24l10-9 10 9z" fill={RED} {...O} />
      {line("M25 15q5-7 10 0", 2.5, CREAM)}
      {flame(29.5, 42, 0.5)}
    </>,
  ],
  snakeeyes: [
    GREEN,
    <>
      {die(1, 20, 23, 19, -8)}
      {die(1, 41, 23, 19, 8)}
      {line("M14 46q6-8 12 0t12 0 9-3", 7)}
      {line("M14 46q6-8 12 0t12 0 9-3", 3.5, GOLD)}
      <circle cx="47" cy="42" r="1.3" fill={INK} />
    </>,
  ],
  tally: [
    CREAM,
    <>
      {line("M16 20v28M24 20v28M32 20v28M40 20v28", 3.5)}
      {line("M10 44L47 24", 3.5, RED)}
    </>,
  ],
  rollingstone: [
    "#8cc9e6",
    <>
      <path d="M4 56L56 32v24z" fill={GREEN} {...O} />
      <circle cx="28" cy="29" r="13" fill={GREY} {...O} />
      {line("M22 24l5 3M33 34l3-4", 2)}
      {line("M8 28h5M6 22h6M9 34h4", 2)}
    </>,
  ],
  perfectionist: [
    CREAM,
    <>
      <circle cx="30" cy="34" r="18" fill={RED} {...O} />
      <circle cx="30" cy="34" r="12" fill={CREAM} {...O} />
      <circle cx="30" cy="34" r="6" fill={RED} {...O} />
      {line("M30 34L47 15", 2.5)}
      <path d="M44 12l3 4 5 0-5 6-5-4z" fill={GOLD} {...O} strokeWidth="1.5" />
    </>,
  ],
  safety: [
    BLUE,
    <>
      {stick(30, 36, 0, { len: 36 })}
      <circle
        cx="30"
        cy="34"
        r="18"
        fill="none"
        stroke={CREAM}
        strokeWidth="4"
      />
      {line("M17.5 21.5l25 25", 4, CREAM)}
    </>,
  ],
  loadedq: [
    PLUM,
    <>
      {die(1, 30, 40, 24, 0)}
      {big("?", { y: 27, size: 22, fill: GOLD })}
    </>,
  ],
  elbowroom: [
    GOLD,
    <>
      <rect
        x="13"
        y="18"
        width="34"
        height="32"
        fill="none"
        stroke={INK}
        strokeWidth="2.5"
        strokeDasharray="5 4"
      />
      {line("M30 25v18M21 34h18", 4)}
    </>,
  ],
  fanflames: [
    TEAL,
    <>
      {flame(30, 28, 0.8)}
      <path d="M30 56L10 38q20-14 40 0z" fill={RED} {...O} />
      {line("M30 56L20 34M30 56V32M30 56l10-22", 1.8, CREAM)}
    </>,
  ],
  giltedge: [
    COAL,
    <>
      <rect x="14" y="18" width="32" height="32" rx="6" fill={GOLD} {...O} />
      <circle cx="30" cy="34" r="5" fill={INK} />
      {star(45, 18, 6, CREAM)}
    </>,
  ],
  steadyhand: [
    ORANGE,
    <>
      <path
        d="M18 54V34l-4-9 5-1 5 8V13h5v15-17h5v17-14h5v16-10h5v18q0 12-9 16z"
        fill="#f4cfa6"
        {...O}
      />
    </>,
  ],
  slowcooker: [
    RED,
    <>
      {flame(29, 32, 0.85, GOLD)}
      <path d="M14 40h32l-4 14H18z" fill={COAL} {...O} />
      {line("M11 40h38", 4)}
    </>,
  ],
  phoenix: [
    GOLD,
    <>
      <path
        d="M30 22C16 6 6 18 8 34c8-6 12 0 16 4l-8 16 14-9 14 9-8-16c4-4 8-10 16-4C54 18 44 6 30 22z"
        fill={RED}
        {...O}
      />
      <circle cx="30" cy="19" r="6" fill={ORANGE} {...O} />
      <path d="M27 12l3-7 3 7z" fill={GOLD} {...O} strokeWidth="1.5" />
      <circle cx="30" cy="18" r="1.5" fill={INK} />
    </>,
  ],
  blaze: [
    COAL,
    <>
      {flame(17, 44, 0.75)}
      {flame(43, 44, 0.75)}
      {flame(29, 46, 1.25)}
    </>,
  ],
  carbon: [
    CREAM,
    <>
      <rect x="13" y="14" width="24" height="30" fill={BLUE} {...O} />
      <rect x="23" y="24" width="24" height="30" fill="#8cc9e6" {...O} />
      {star(35, 39, 8)}
    </>,
  ],
  colourplate: [
    CREAM,
    <>
      <path
        d="M30 14c14 0 22 9 22 19 0 8-7 9-12 8-5 0-5 4-3 7 2 4-2 6-7 6C16 54 8 45 8 34s8-20 22-20z"
        fill="#d8b27c"
        {...O}
      />
      {[
        [19, 27, RED],
        [31, 22, BLUE],
        [42, 28, GREEN],
        [17, 39, GOLD],
        [27, 46, PLUM],
      ].map(([x, y, c]) => (
        <circle key={x} cx={x} cy={y} r="4" fill={c} {...O} strokeWidth="1.5" />
      ))}
    </>,
  ],
  sixappeal: [
    PLUM,
    <>
      <path d="M14 24l-3-13 11 7 8-10 8 10 11-7-3 13z" fill={GOLD} {...O} />
      {die(6, 30, 40, 27)}
    </>,
  ],
  foursquare: [
    RED,
    <>
      {die(4, 20, 24, 17)}
      {die(4, 40, 24, 17)}
      {die(4, 20, 44, 17)}
      {die(4, 40, 44, 17)}
    </>,
  ],
  packedhouse: [
    ORANGE,
    <>
      {house(30, 40, 1, GOLD, PLUM)}
      {die(6, 17, 19, 13, -12)}
      {die(6, 43, 19, 13, 12)}
    </>,
  ],
  longroad: [
    GREEN,
    <>
      <path d="M8 56L26 22h8l18 34z" fill={COAL} {...O} />
      {line("M30 27v3M30 35v5M30 46v7", 2.5, GOLD)}
      <path d="M4 22h52" stroke={INK} strokeWidth="2" />
      <circle cx="42" cy="15" r="6" fill={GOLD} {...O} />
    </>,
  ],
  bonfire: [
    BLUE,
    <>
      {flame(29, 40, 1.25)}
      {line("M12 54l36-8M12 46l36 8", 6)}
      {line("M12 54l36-8M12 46l36 8", 3, "#c98a4a")}
    </>,
  ],
};

const RARITY_STARS = { common: 1, uncommon: 2, rare: 3 };

export const LabelArt = ({ id }) => {
  const [ground, picture] = LABEL_ART[id];
  const { rarity } = LABELS[id];
  const stars = RARITY_STARS[rarity];
  return (
    <svg
      className={`labelArt ${rarity}`}
      viewBox="0 0 60 72"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="58"
        height="70"
        rx="3"
        fill={CREAM}
        stroke={INK}
        strokeWidth="2"
      />
      <rect
        x="4"
        y="4"
        width="52"
        height="54"
        fill={ground}
        stroke={INK}
        strokeWidth="1.5"
      />
      {picture}
      <rect
        x="4"
        y="58"
        width="52"
        height="10"
        fill={rarity === "rare" ? INK : rarity === "uncommon" ? RED : "#d8b27c"}
        stroke={INK}
        strokeWidth="1.5"
      />
      {Array.from({ length: stars }, (_, i) => (
        <polygon
          key={i}
          points={starPoints(30 + (i - (stars - 1) / 2) * 11, 63.3, 4)}
          fill={rarity === "common" ? INK : GOLD}
        />
      ))}
    </svg>
  );
};

// Matches: the head's colour and a sign on a paper tag.
const MATCH_ART = {
  relight: [RED, "M-6-3a7 7 0 1 1 0 6M-8-7v5h5"],
  flare: [ORANGE, "M0 7C-6 4-5-3 0-8 5-3 6 4 0 7z"],
  flash: [GOLD, "M2-8L-5 1h4l-2 7 7-9H0z"],
  smoke: [GREY, "M-7 5h12a4 4 0 0 0 0-8 5 5 0 0 0-9-1 4 4 0 0 0-3 9z"],
  balm: [GREEN, "M0-7V7M-7 0H7"],
  fuse: [COAL, "M-8 5q4-8 8 0t8-6"],
  fresh: [BLUE, "M-6-6h12V6H-6zM-6-2H6"],
  ace: [RED, "M-7-7H7V7H-7zM0-1.5V1.5"],
  wildcard: [PLUM, "M0-8L2-2 8-2 3 2 5 8 0 4-5 8-3 2-8-2-2-2z"],
  storm: [TEAL, "M-8-4H4q4 0 3-3M-8 0H7q3 4-1 6M-8 4H1"],
  flint: [ORANGE, "M-6-6L6 6M6-6L-6 6"],
  gilt: [GOLD, "M0-7a7 7 0 1 0 .1 0M0-3v6"],
  chalk: [CREAM, "M0 7V-7M-5-2l5-5 5 5"],
};

export const MatchArt = ({ id }) => {
  const [head, sign] = MATCH_ART[id];
  return (
    <svg className="matchArt" viewBox="0 0 44 60" aria-hidden="true">
      <g transform="rotate(14 22 30)">
        <rect
          x="19"
          y="12"
          width="6.5"
          height="44"
          rx="1"
          fill="#f6dfae"
          {...O}
        />
        <ellipse cx="22.2" cy="11" rx="7" ry="9" fill={head} {...O} />
        <ellipse cx="20" cy="8" rx="1.8" ry="3" fill="#fff" opacity="0.6" />
      </g>
      <circle cx="22" cy="38" r="13.5" fill={CREAM} {...O} />
      <path
        transform="translate(22 38)"
        d={sign}
        fill="none"
        stroke={INK}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
