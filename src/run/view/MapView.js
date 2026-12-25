import React, { useEffect, useRef, useState } from "react";
import { ENEMIES } from "../enemies";
import { COLUMNS, ROWS, STOPS, nodeById, reachable } from "../map";
import { actInfo } from "../run";
import { EnemyArt } from "./EnemyArt";
import { Icon } from "./Icons";

const W = 360;
const ROW = 74;
const TOP = 150; // room for the boss
const HEIGHT = TOP + ROWS * ROW;

// Stops sit a little off the grid, always the same way.
const nudge = (row, col, k) => ((row * 7 + col * 13 + k * 5) % 9) - 4;
const place = ({ row, col, type }) =>
  type === "boss"
    ? { x: W / 2, y: 74 }
    : {
        x: 42 + (col * (W - 84)) / (COLUMNS - 1) + nudge(row, col, 1) * 1.8,
        y: TOP + (ROWS - 1 - row) * ROW + 34 + nudge(row, col, 2) * 1.6,
      };

export const MapView = ({ run, onTravel, still }) => {
  const { map, path } = run;
  const open = still ? [] : reachable(run);
  const [picked, setPicked] = useState(null);
  const chosen =
    open.length === 1 ? open[0] : open.find((n) => n.id === picked);
  const here = path[path.length - 1];
  const scroller = useRef(null);
  const boss = nodeById(map, "boss");

  // Start with the next stops in view.
  useEffect(() => {
    const box = scroller.current;
    const row = here ? nodeById(map, here).row : 0;
    const y = TOP + (ROWS - 1 - row) * ROW;
    const scale = box.clientWidth / W;
    box.scrollTop = Math.max(0, y * scale - box.clientHeight * 0.62);
  }, [here, map]);

  const stops = [...path];
  return (
    <>
      <div className="mapBox" ref={scroller}>
        <div className="mapSheet">
          <svg viewBox={`0 0 ${W} ${HEIGHT}`} aria-hidden="true">
            {map.nodes.flatMap((node) =>
              node.next.map((id) => {
                const a = place(node);
                const b = place(nodeById(map, id));
                const at = stops.indexOf(node.id);
                const walked = at >= 0 && stops[at + 1] === id;
                const ahead = node.id === here && open.some((n) => n.id === id);
                return (
                  <path
                    key={`${node.id}>${id}`}
                    className={walked ? "walked" : ahead ? "ahead" : ""}
                    d={`M${a.x} ${a.y}Q${a.x} ${(a.y + b.y) / 2} ${
                      (a.x + b.x) / 2
                    } ${(a.y + b.y) / 2}T${b.x} ${
                      id === "boss" ? b.y + 52 : b.y
                    }`}
                  />
                );
              }),
            )}
          </svg>
          {map.nodes.map((node) => {
            const { x, y } = place(node);
            const can = open.includes(node);
            const been = path.includes(node.id);
            const state = `${can ? " open" : ""}${been ? " been" : ""}${
              node === chosen ? " chosen" : ""
            }${node.id === here ? " here" : ""}`;
            return (
              <button
                key={node.id}
                type="button"
                className={`stop ${node.type}${state}`}
                style={{
                  left: `${(100 * x) / W}%`,
                  top: `${(100 * y) / HEIGHT}%`,
                }}
                disabled={!can}
                aria-label={STOPS[node.type].name}
                onClick={() =>
                  node === chosen && picked
                    ? onTravel(node.id)
                    : setPicked(node.id)
                }
              >
                {node.type === "boss" ? (
                  <EnemyArt id={node.enemy} />
                ) : (
                  <Icon name={node.type} />
                )}
              </button>
            );
          })}
          <b className="bossName">{ENEMIES[boss.enemy].name}</b>
        </div>
      </div>
      {!still && (
        <footer>
          <p className="message" role="status">
            <span>
              {chosen ? (
                <>
                  <b>
                    {chosen.type === "boss"
                      ? ENEMIES[chosen.enemy].name
                      : STOPS[chosen.type].name}
                    .
                  </b>{" "}
                  {chosen.type === "boss"
                    ? ENEMIES[chosen.enemy].trait
                    : STOPS[chosen.type].text}
                </>
              ) : (
                `${actInfo(run).name}. Where to?`
              )}
            </span>
          </p>
          <div className="actions">
            <button
              type="button"
              className="main"
              disabled={!chosen}
              onClick={() => onTravel(chosen.id)}
            >
              Go
            </button>
          </div>
        </footer>
      )}
    </>
  );
};
