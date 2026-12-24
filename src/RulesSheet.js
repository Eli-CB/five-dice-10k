import React, { useEffect, useRef } from "react";
import { DieFace } from "./Die";

const SCORES = [
  [[1], "100"],
  [[5], "50"],
  [[1, 1, 1], "1,000"],
  [[4, 4, 4], "400", "Three of a kind: 100 × the number"],
  [[4, 4, 4, 4], "800", "Four of a kind: double that"],
  [[4, 4, 4, 4, 4], "1,600", "Five of a kind: double again"],
  [[3, 3, 3, 6, 6], "900", "Full house: the three, plus 100 × the pair"],
  [[2, 3, 4, 5], "250", "Any four in a row"],
  [[2, 3, 4, 5, 6], "500", "Five in a row"],
];

export const RulesSheet = ({ onClose }) => {
  const closeButton = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    closeButton.current.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (opener) opener.focus();
    };
  }, [onClose]);

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="Rules">
      <div className="sheetBody">
        <h2>How to play</h2>
        <ul>
          <li>Roll, then set aside at least one scoring die or set.</li>
          <li>Bank your points, or roll the dice you have left.</li>
          <li>A roll that scores nothing loses the whole turn.</li>
          <li>Score with all five and you get all five back.</li>
          <li>
            You need exactly 10,000. Dice that would take you past it don't
            count.
          </li>
          <li>
            With 2 or more players, you can steal: start from the points the
            last player banked and roll the dice they left. They keep their
            points.
          </li>
          <li>
            Bots roll the same fair dice as you and follow the same rules.
          </li>
        </ul>
        <h2>What scores</h2>
        <dl>
          {SCORES.map(([dice, points, note]) => (
            <div key={dice.join("")}>
              <dt>
                <span
                  className="mini"
                  role="img"
                  aria-label={dice.join(", ")}
                >
                  {dice.map((v, i) => (
                    <DieFace key={i} value={v} />
                  ))}
                </span>
                {note && <small>{note}</small>}
              </dt>
              <dd>{points}</dd>
            </div>
          ))}
        </dl>
        <p>Sets only count when they come from a single roll.</p>
      </div>
      <div className="actions">
        <button ref={closeButton} className="main" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
};
