import React from "react";
import { BotFace } from "./BotFace";
import { rulesOf } from "./game";

const fmt = (n) => n.toLocaleString("en-US");

// A person's marker: the first letter of their name, or the number of a player
// who didn't give one.
export const Initial = ({ name }) => {
  const number = name.match(/^Player (\d)$/);
  return (
    <span className="initial" aria-hidden="true">
      {number ? number[1] : [...name][0].toUpperCase()}
    </span>
  );
};

// How the current player compares with the best of the others.
function standing(players, current) {
  const { total } = players[current];
  const rival = players
    .filter((_, i) => i !== current)
    .reduce((a, b) => (b.total > a.total ? b : a));
  if (total === rival.total) return `Level with ${rival.name}`;
  return total > rival.total
    ? `${fmt(total - rival.total)} ahead of ${rival.name}`
    : `${fmt(rival.total - total)} behind ${rival.name}`;
}

// Everyone at the table with their score. A bot's words hang below its seat.
export const Seats = ({ state, best, said, showSpeech }) => {
  const { players, current, phase } = state;
  const { target } = rulesOf(state);
  const solo = players.length === 1;
  const speaker = said ? said.seat : current;

  return (
    <>
      <ol className={`players n${players.length}`}>
        {players.map((p, i) => (
          <li key={i} aria-current={i === current ? "true" : undefined}>
            {p.bot ? (
              <BotFace
                id={p.bot}
                mood={said && i === speaker ? said.mood : "calm"}
              />
            ) : (
              !solo && <Initial name={p.name} />
            )}
            <span className="who">
              {solo
                ? // `turns` counts finished turns; add the one being played.
                  `Turn ${p.turns + (phase === "ready" || phase === "choose" ? 1 : 0)}${
                    best ? `, best is ${best}` : ""
                  }`
                : p.name}
            </span>
            <strong>{fmt(p.total)}</strong>
            <span className="track" aria-hidden="true">
              <span
                style={{ width: `${Math.min(100, (p.total / target) * 100)}%` }}
              />
            </span>
          </li>
        ))}
      </ol>
      {showSpeech && (
        <p
          className="bubble"
          style={{ "--from": `${((speaker + 0.5) / players.length) * 100}%` }}
        >
          {said ? (
            <q
              key={said.line}
              aria-label={`${players[speaker].name}: ${said.line}`}
            >
              {said.line}
            </q>
          ) : (
            <span className="standing">{standing(players, current)}</span>
          )}
        </p>
      )}
    </>
  );
};
