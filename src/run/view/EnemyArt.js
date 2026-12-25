import React from "react";
import { BotFace } from "../../BotFace";
import { ENEMIES } from "../enemies";

// Drawn like the bots: flat colours, a thick ink outline, light from above.
const INK = "#2a0505";
const O = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" };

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

const MOUTHS = {
  calm: "M-8 14q8 4 16 0",
  happy: "M-11 11q11 14 22 0z",
  sad: "M-9 18q9-10 18 0",
  think: "M-5 15h11",
};

// Two eyes and a mouth around the point (x, y).
const Face = ({ x = 50, y = 50, gap = 13, r = 5, mood, color = INK }) => {
  const up = mood === "think" ? -3 : 0;
  return (
    <g transform={`translate(${x} ${y})`}>
      {[-gap, gap].map((at) => (
        <g key={at}>
          <circle cx={at} cy={up} r={r} fill={color} />
          <circle
            cx={at + r * 0.3}
            cy={up - r * 0.35}
            r={r * 0.32}
            fill="#fff"
          />
        </g>
      ))}
      <path
        d={MOUTHS[mood]}
        fill={mood === "happy" ? color : "none"}
        stroke={color}
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
};

const Flame = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path
      d="M0 6C-13 2-10-11 1-26 4-15 14-10 10 0 7 6 4 7 0 6z"
      fill="#f07b16"
      {...O}
    />
    <path d="M1 4C-5 1-4-5 2-13 4-7 7-4 6 0 4 4 3 4 1 4z" fill="#ffe27a" />
  </g>
);

const ART = {
  moth: ({ mood }) => (
    <>
      <path
        d="M46 46C30 14 4 12 4 34c0 16 16 24 38 22z"
        fill="#c9a46c"
        {...O}
      />
      <path
        d="M54 46C70 14 96 12 96 34c0 16-16 24-38 22z"
        fill="#c9a46c"
        {...O}
      />
      <path
        d="M44 56C22 56 12 72 20 84c10 8 24-6 28-22z"
        fill="#a97f4b"
        {...O}
      />
      <path
        d="M56 56c22 0 32 16 24 28-10 8-24-6-28-22z"
        fill="#a97f4b"
        {...O}
      />
      <circle cx="21" cy="33" r="7" fill="#fdf0c8" {...O} />
      <circle cx="79" cy="33" r="7" fill="#fdf0c8" {...O} />
      {line("M44 26Q38 12 28 8M56 26Q62 12 72 8")}
      <ellipse cx="50" cy="56" rx="19" ry="33" fill="#8a5a34" {...O} />
      {line("M34 72q16 8 32 0M37 81q13 6 26 0", 3, "#5d3829")}
      <Face y={44} gap={8} r={5} mood={mood} />
    </>
  ),
  drip: ({ mood }) => (
    <>
      <path
        d="M50 4C62 26 86 44 86 66a36 32 0 0 1-72 0C14 44 38 26 50 4z"
        fill="#5fb4de"
        {...O}
      />
      <path d="M20 74a36 32 0 0 0 60 6 40 40 0 0 1-60-6z" fill="#2f86b4" />
      {line("M28 58Q32 44 42 34", 5, "#d8f1fb")}
      <Face y={62} gap={14} r={6} mood={mood} />
    </>
  ),
  mouse: ({ mood }) => (
    <>
      <circle cx="21" cy="30" r="19" fill="#a89c94" {...O} />
      <circle cx="79" cy="30" r="19" fill="#a89c94" {...O} />
      <circle cx="21" cy="31" r="10" fill="#f0b5ae" />
      <circle cx="79" cy="31" r="10" fill="#f0b5ae" />
      <path
        d="M50 24c26 0 38 18 34 38-3 18-20 34-34 34S19 80 16 62c-4-20 8-38 34-38z"
        fill="#c4b8ae"
        {...O}
      />
      {line("M22 74L4 70M23 80L6 84M78 74l18-4M77 80l17 4", 2.5)}
      <Face y={54} gap={16} r={6} mood={mood} />
      <ellipse
        cx="50"
        cy="63"
        rx="6"
        ry="4.5"
        fill="#e2685c"
        {...O}
        strokeWidth="2.5"
      />
    </>
  ),
  cork: ({ mood }) => (
    <>
      <path d="M28 40h44l6 48q-28 12-56 0z" fill="#d8a765" {...O} />
      <path
        d="M16 38C14 12 32 4 50 4s36 8 34 34q-34 14-68 0z"
        fill="#efc687"
        {...O}
      />
      <g fill="#a97f4b">
        <circle cx="34" cy="20" r="3" />
        <circle cx="60" cy="14" r="2.5" />
        <circle cx="70" cy="27" r="3" />
        <circle cx="47" cy="28" r="2" />
        <circle cx="33" cy="84" r="2.5" />
        <circle cx="66" cy="84" r="2.5" />
      </g>
      {line("M27 47q23 8 46 0", 3, "#8c7a5a")}
      <Face y={62} gap={12} mood={mood} />
    </>
  ),
  bunny: ({ mood }) => (
    <>
      <path
        d="M34 40C20 22 20 2 30 2s16 18 14 36zM66 40C80 22 80 2 70 2S54 20 56 38z"
        fill="#b9b3b3"
        {...O}
      />
      <path
        d="M50 30c8-6 18-2 20 5 9-1 16 6 14 14 8 4 9 14 3 20 3 9-4 17-13 16-4 8-14 10-20 5-7 6-18 4-21-4-9 2-17-5-15-14-8-4-9-15-2-20-3-9 4-17 13-16 3-8 14-11 21-6z"
        fill="#d6d0cf"
        {...O}
      />
      {line("M26 78q5 5 11 3M72 80q6-1 8-6M22 54q2-6 7-8", 2.5, "#8f8886")}
      <Face y={56} gap={14} r={6} mood={mood} />
    </>
  ),
  thimble: ({ mood }) => (
    <>
      <path d="M26 26Q50 2 74 26l10 58q-34 16-68 0z" fill="#c3cad3" {...O} />
      <path
        d="M16 78l-3 12q37 16 74 0l-3-12q-34 14-68 0z"
        fill="#8d97a5"
        {...O}
      />
      <g fill="#7a8492">
        {[34, 45, 56, 67].map((x, i) => (
          <circle
            key={x}
            cx={x - 1}
            cy={24 - (i === 1 || i === 2 ? 4 : 0)}
            r="2.8"
          />
        ))}
        {[29, 40, 61, 72].map((x) => (
          <circle key={x} cx={x} cy="35" r="2.8" />
        ))}
      </g>
      {line("M28 42l-4 28", 4, "#eef2f7")}
      <Face y={55} gap={13} r={5.5} mood={mood} />
    </>
  ),
  spider: ({ mood }) => (
    <>
      {line("M50 0v26", 2)}
      {line(
        "M30 46Q14 34 8 14M28 56Q10 52 2 38M28 66Q12 72 6 90M34 76Q26 88 28 98",
        4,
      )}
      {line(
        "M70 46Q86 34 92 14M72 56Q90 52 98 38M72 66Q88 72 94 90M66 76Q74 88 72 98",
        4,
      )}
      <circle cx="50" cy="58" r="28" fill="#4a3a52" {...O} />
      <path
        d="M34 40q16-12 32 0"
        fill="none"
        stroke="#7d6790"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="38" cy="54" r="8" fill="#fff" />
      <circle cx="62" cy="54" r="8" fill="#fff" />
      <circle cx="50" cy="45" r="4" fill="#fff" />
      <circle cx="29" cy="47" r="3" fill="#fff" />
      <circle cx="71" cy="47" r="3" fill="#fff" />
      <circle cx="50" cy="45" r="1.8" fill={INK} />
      <Face y={55} gap={11} r={4} mood={mood === "calm" ? "happy" : mood} />
    </>
  ),
  puddle: ({ mood }) => (
    <>
      <path
        d="M20 26q8 10 0 17-8-7 0-17zM82 18q7 9 0 15-7-6 0-15z"
        fill="#9fd6ea"
        {...O}
      />
      <path
        d="M14 74c-14-2-14-18 2-20 2-16 18-20 28-14 10-10 32-6 34 8 16-2 24 14 12 22 6 10-6 18-18 16-10 8-24 8-32 2-14 6-30 0-26-14z"
        fill="#4b9cb8"
        {...O}
      />
      <path
        d="M22 76c10 8 22 6 30 4 12 6 30 4 36-4 2 8-8 11-16 10-10 8-24 8-32 2-8 4-20 0-18-12z"
        fill="#2c718c"
      />
      {line("M27 56q4-8 12-8", 4, "#d8f1fb")}
      <Face y={59} gap={15} r={6} mood={mood} />
    </>
  ),
  rat: ({ mood }) => (
    <>
      <path d="M22 40Q4 30 10 12q16-4 24 14z" fill="#8a6a58" {...O} />
      <path
        d="M78 40q18-10 12-28l-8 6-4-6q-10 4-12 14z"
        fill="#8a6a58"
        {...O}
      />
      <path
        d="M50 20c22 0 36 14 34 32-2 14-14 20-18 30-2 8-8 14-16 14s-14-6-16-14c-4-10-16-16-18-30-2-18 12-32 34-32z"
        fill="#a5826c"
        {...O}
      />
      {line("M30 38l12 6M70 38l-12 6", 4)}
      <circle cx="36" cy="50" r="5" fill={INK} />
      <circle cx="64" cy="50" r="5" fill={INK} />
      <circle cx="37.5" cy="48.5" r="1.7" fill="#ffe27a" />
      <circle cx="65.5" cy="48.5" r="1.7" fill="#ffe27a" />
      {line("M32 72L10 66M33 78L14 84M68 72l22-6M67 78l19 6", 2.5)}
      <ellipse cx="50" cy="71" rx="7" ry="5" fill="#3d2a24" />
      {mood === "sad" ? (
        line("M42 86q8-7 16 0", 3.5)
      ) : (
        <>
          <path d="M44 80h12v10h-12z" fill="#fff" {...O} strokeWidth="2.5" />
          {line("M50 80v10", 2)}
        </>
      )}
    </>
  ),
  toadstool: ({ mood }) => (
    <>
      <path
        d="M32 48h36q2 28 8 40-26 12-52 0 6-12 8-40z"
        fill="#f3e2c2"
        {...O}
      />
      <path
        d="M4 50C4 20 26 4 50 4s46 16 46 46q-46 16-92 0z"
        fill="#c9342a"
        {...O}
      />
      <g fill="#fff6dc" {...O} strokeWidth="2.5">
        <circle cx="50" cy="20" r="8" />
        <circle cx="25" cy="34" r="6.5" />
        <circle cx="75" cy="34" r="6.5" />
        <ellipse cx="50" cy="43" rx="7" ry="5" />
      </g>
      <Face y={68} gap={10} mood={mood} />
    </>
  ),
  snuffer: ({ mood }) => (
    <>
      {line("M66 26Q92 10 92 40q0 12-10 12", 7)}
      {line("M66 26Q92 10 92 40q0 12-10 12", 3, "#e4b548")}
      <circle cx="50" cy="13" r="8" fill="#e4b548" {...O} />
      <path d="M50 14L84 84q-34 14-68 0z" fill="#d3a03a" {...O} />
      <path d="M50 20L30 82q-8-1-12-3z" fill="#f2d07a" />
      <path d="M16 82q34 14 68 0l2 8q-36 14-72 0z" fill="#a4771f" {...O} />
      {line("M35 50l10 5M65 50l-10 5", 3.6)}
      <Face y={61} gap={11} mood={mood === "calm" ? "sad" : mood} />
    </>
  ),
  pickle: ({ mood }) => (
    <>
      <rect
        x="18"
        y="20"
        width="64"
        height="76"
        rx="14"
        fill="#cfe8c4"
        {...O}
      />
      <path d="M22 40h56v42q0 10-10 10H32q-10 0-10-10z" fill="#9fc65a" />
      <path
        d="M30 88q-6-22 3-38 9 4 8 38zM60 88q-2-28 8-36 9 12 3 36z"
        fill="#5f8f2c"
        {...O}
        strokeWidth="2.5"
      />
      <rect x="14" y="6" width="72" height="18" rx="5" fill="#c9342a" {...O} />
      {line("M26 9v12M38 9v12M50 9v12M62 9v12M74 9v12", 2)}
      <rect x="28" y="48" width="44" height="34" rx="4" fill="#fdf0c8" {...O} />
      {line("M25 32v18", 4, "#fff")}
      <Face y={59} gap={10} r={4.5} mood={mood} />
    </>
  ),
  kettle: ({ mood }) => (
    <>
      {line("M26 34Q26 6 50 6t24 28", 9)}
      {line("M26 34Q26 6 50 6t24 28", 4, "#7a4a22")}
      <path d="M78 56l16-14 5 6-13 26z" fill="#8d97a5" {...O} />
      <path
        d="M50 28c28 0 38 20 38 38 0 14-6 24-12 28H24c-6-4-12-14-12-28 0-18 10-38 38-38z"
        fill="#6f7c8d"
        {...O}
      />
      <path d="M32 33q18-12 36 0-18 8-36 0z" fill="#9aa6b5" {...O} />
      <circle cx="50" cy="24" r="5" fill="#c9342a" {...O} />
      {line("M22 62q2-14 12-20", 4, "#c3cad3")}
      <path d="M22 84h56l-3 10H25z" fill="#4d5866" />
      <Face y={62} gap={14} r={6} mood={mood} />
    </>
  ),
  domino: ({ mood }) => (
    <>
      <g transform="rotate(-7 50 50)">
        <rect
          x="24"
          y="2"
          width="54"
          height="96"
          rx="9"
          fill="#1d1718"
          {...O}
        />
        <rect
          x="22"
          y="2"
          width="52"
          height="92"
          rx="9"
          fill="#3a3032"
          {...O}
        />
        {line("M28 48h40", 3, "#fff6dc")}
        <g fill="#fff6dc">
          <circle cx="34" cy="60" r="4.5" />
          <circle cx="62" cy="60" r="4.5" />
          <circle cx="48" cy="71" r="4.5" />
          <circle cx="34" cy="82" r="4.5" />
          <circle cx="62" cy="82" r="4.5" />
        </g>
        <g>
          <circle cx="37" cy="21" r="6" fill="#fff6dc" />
          <circle cx="59" cy="21" r="6" fill="#fff6dc" />
          <circle cx="38" cy="22" r="2.6" fill={INK} />
          <circle cx="60" cy="22" r="2.6" fill={INK} />
          <g transform="translate(48 20)">
            <path
              d={MOUTHS[mood]}
              fill={mood === "happy" ? "#fff6dc" : "none"}
              stroke="#fff6dc"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
          </g>
        </g>
      </g>
    </>
  ),
  jack: ({ mood }) => (
    <>
      <rect x="16" y="3" width="68" height="94" rx="8" fill="#fff9e6" {...O} />
      <text
        x="23"
        y="24"
        fontSize="19"
        fontWeight="700"
        fill={INK}
        fontFamily="Rubik, sans-serif"
      >
        J
      </text>
      <g fill={INK}>
        <circle cx="29" cy="32" r="3.4" />
        <circle cx="25.5" cy="37" r="3.4" />
        <circle cx="32.5" cy="37" r="3.4" />
        <path d="M27.5 44l1.5-8 1.5 8z" />
      </g>
      <path d="M30 95q0-20 20-20t20 20z" fill="#1746c9" {...O} />
      <path
        d="M44 77l6 9 6-9 3 18H41z"
        fill="#ffc933"
        {...O}
        strokeWidth="2.5"
      />
      <path d="M32 40q-3 26 18 34 21-8 18-34z" fill="#f4cfa6" {...O} />
      <path
        d="M30 60q-6-18 2-26h36q8 8 2 26-4-14-6-16H36q-2 2-6 16z"
        fill="#c98a2b"
        {...O}
      />
      <path d="M28 34q0-16 22-16t22 16q-22 6-44 0z" fill="#c9342a" {...O} />
      <path
        d="M66 22Q80 8 78 26q-4 4-10 4z"
        fill="#ffc933"
        {...O}
        strokeWidth="2.5"
      />
      <Face y={51} gap={8} r={3.8} mood={mood} />
    </>
  ),
  knight: ({ mood }) => (
    <>
      <path d="M20 84h60l6 13H14z" fill="#4a3429" {...O} />
      <path
        d="M30 84c2-18 14-22 12-34-8 6-14 12-22 8-8-3-10-10-4-16 8-8 14-22 30-28l2-10 10 9c20 8 26 32 20 71z"
        fill="#7a5a48"
        {...O}
      />
      <path
        d="M58 13c18 8 26 32 20 71H64c8-24 6-52-6-71z"
        fill="#4a3429"
        {...O}
      />
      <circle cx="44" cy="33" r="6" fill="#fff" />
      <circle cx="43" cy={mood === "sad" ? 35 : 33} r="3.4" fill={INK} />
      {line(mood === "sad" ? "M35 25l14-3" : "M36 22l14 6", 3.6)}
      <circle cx="20" cy="48" r="2.4" fill={INK} />
      {line(mood === "happy" ? "M24 58q8 0 10-7" : "M24 57q6-1 9-4", 3)}
      {line("M34 92h32", 3, "#c9a46c")}
    </>
  ),
  clock: ({ mood }) => (
    <>
      <path d="M8 88h84v9H8z" fill="#4a2a18" {...O} />
      <path d="M16 88V46a34 38 0 0 1 68 0v42z" fill="#8a4a24" {...O} />
      <circle
        cx="50"
        cy="48"
        r="28"
        fill="#fdf0c8"
        stroke="#e4b548"
        strokeWidth="6"
      />
      <circle cx="50" cy="48" r="31" fill="none" {...O} />
      {line("M50 24v5M74 48h-5M50 72v-5M26 48h5", 3)}
      {line(mood === "happy" ? "M50 48V29" : "M50 48l-9-12", 3.4, "#c9342a")}
      {line("M50 48V32", 3.4)}
      <Face y={49} gap={11} r={4.4} mood={mood} />
      <circle cx="50" cy="83" r="4" fill="#e4b548" {...O} strokeWidth="2.5" />
    </>
  ),
  mirror: ({ mood }) => (
    <>
      <path d="M44 72h12l3 22q-9 7-18 0z" fill="#b98524" {...O} />
      <ellipse cx="50" cy="40" rx="37" ry="38" fill="#e4b548" {...O} />
      <ellipse cx="50" cy="40" rx="28" ry="29" fill="#cfe6ee" {...O} />
      <path d="M32 24L52 12l-26 38z" fill="#fff" opacity="0.85" />
      <path d="M44 66L74 26l1 12-22 30z" fill="#fff" opacity="0.6" />
      <circle cx="50" cy="1" r="4" fill="#c9342a" {...O} strokeWidth="2.5" />
      <Face y={39} gap={12} r={5.5} mood={mood} />
    </>
  ),
  candelabra: ({ mood }) => (
    <>
      <Flame x={18} y={17} s={0.6} />
      <Flame x={50} y={9} s={0.6} />
      <Flame x={82} y={17} s={0.6} />
      <rect x="12" y="22" width="12" height="22" rx="2" fill="#fff9e6" {...O} />
      <rect x="44" y="14" width="12" height="26" rx="2" fill="#fff9e6" {...O} />
      <rect x="76" y="22" width="12" height="22" rx="2" fill="#fff9e6" {...O} />
      {line("M18 46q0 18 32 18t32-18", 9)}
      {line("M18 46q0 18 32 18t32-18", 4, "#e4b548")}
      <path d="M8 42h20l-4 7H12zM72 42h20l-4 7H76z" fill="#e4b548" {...O} />
      <path d="M32 40h36l4 34q-22 10-44 0z" fill="#e4b548" {...O} />
      <path d="M44 74h12l4 14H40z" fill="#b98524" {...O} />
      <path d="M24 97q2-12 26-12t26 12z" fill="#e4b548" {...O} />
      <Face y={52} gap={10} r={4.6} mood={mood} />
    </>
  ),
  nutcracker: ({ mood }) => (
    <>
      <path d="M26 2h48l3 32H23z" fill="#1d1718" {...O} />
      <path
        d="M40 8l10 6 10-6-2 14-8 5-8-5z"
        fill="#ffc933"
        {...O}
        strokeWidth="2.5"
      />
      <rect x="18" y="31" width="64" height="9" rx="4" fill="#ffc933" {...O} />
      <path d="M22 40h56v42q-28 22-56 0z" fill="#f4cfa6" {...O} />
      <path
        d="M17 42h10v32q-10 4-10-8zM83 42H73v32q10 4 10-8z"
        fill="#fff"
        {...O}
      />
      {line("M30 46l13 4M70 46l-13 4", 4.5, "#fff")}
      {line("M30 45l13 4M70 45l-13 4", 2)}
      <circle cx="37" cy="55" r="5" fill={INK} />
      <circle cx="63" cy="55" r="5" fill={INK} />
      <circle cx="38.5" cy="53" r="1.7" fill="#fff" />
      <circle cx="64.5" cy="53" r="1.7" fill="#fff" />
      <g transform={mood === "happy" ? "translate(0 4)" : undefined}>
        <rect x="35" y="72" width="30" height="13" fill="#fff" {...O} />
        {line("M42.5 72v13M50 72v13M57.5 72v13", 2)}
      </g>
      <path
        d="M50 64q12-6 22 4-10 6-22 1-12 5-22-1 10-10 22-4z"
        fill="#1d1718"
      />
      <path d="M36 87h28l-14 12z" fill="#fff" {...O} />
    </>
  ),
  jackbox: ({ mood }) => (
    <>
      {line("M40 66l20-5-20-5 20-5-20-5", 5)}
      {line("M40 66l20-5-20-5 20-5-20-5", 2, "#c3cad3")}
      <path
        d="M30 24Q10 22 10 4q20-2 26 12zM70 24Q90 22 90 4 70 2 64 16z"
        fill="#6c35a5"
        {...O}
      />
      <circle cx="10" cy="5" r="4" fill="#ffc933" {...O} strokeWidth="2.5" />
      <circle cx="90" cy="5" r="4" fill="#ffc933" {...O} strokeWidth="2.5" />
      <path d="M28 26q2-20 22-20t22 20z" fill="#ffc933" {...O} />
      <path d="M28 26q0 26 22 26t22-26q-22-8-44 0z" fill="#fff9e6" {...O} />
      <circle cx="50" cy="33" r="4" fill="#c9342a" />
      <Face y={29} gap={10} r={4} mood={mood === "calm" ? "happy" : mood} />
      <rect x="16" y="64" width="68" height="34" rx="4" fill="#c9342a" {...O} />
      <path
        d="M50 68l9 13-9 13-9-13z"
        fill="#ffc933"
        {...O}
        strokeWidth="2.5"
      />
      <path d="M12 60h76v8H12z" fill="#8c130b" {...O} />
      {line("M84 82h9v-8", 4)}
      <circle cx="93" cy="72" r="4" fill="#ffc933" {...O} strokeWidth="2.5" />
    </>
  ),
};

// Any enemy, by its id. The bots have faces of their own.
export const EnemyArt = ({ id, mood = "calm" }) => {
  const { bot } = ENEMIES[id] || {};
  if (bot) return <BotFace id={bot} mood={mood} />;
  const Art = ART[id];
  return (
    <svg className="enemyArt" viewBox="-3 -8 106 110" aria-hidden="true">
      <Art mood={mood} />
    </svg>
  );
};
