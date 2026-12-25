import React, { useState } from "react";
import { DieFace } from "./Die";
import { Sheet } from "./Sheet";
import { playSound } from "./feedback";
import { ROSTER } from "./roster";
import { DEFAULTS, GROUPS, MAX_NAME } from "./settings";
import { clearRecords, loadBeaten, loadBestScores } from "./storage";

const sectionId = (title) =>
  `settings-${title.toLowerCase().replace(/ /g, "-")}`;

const Choice = ({ setting, value, onChange }) => (
  <fieldset className={`setting look-${setting.look || "plain"}`}>
    <legend>{setting.label}</legend>
    {setting.hint && <small>{setting.hint}</small>}
    <div className="options">
      {setting.options.map((option) => (
        <label
          key={option.value}
          data-theme={setting.look === "swatch" ? option.value : undefined}
          data-dice={setting.look === "die" ? option.value : undefined}
        >
          <input
            type="radio"
            name={setting.key}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span>
            {setting.look === "swatch" && <i className="color" />}
            {setting.look === "die" && <DieFace value={5} />}
            {option.label}
          </span>
        </label>
      ))}
    </div>
  </fieldset>
);

const Switch = ({ setting, value, onChange }) => (
  <label className="setting switch">
    <span>
      {setting.label}
      {setting.hint && <small>{setting.hint}</small>}
    </span>
    <input
      type="checkbox"
      role="switch"
      checked={value}
      onChange={(e) => onChange(e.target.checked)}
    />
    <i className="knob" />
  </label>
);

// A button that asks once more before doing something that can't be undone.
const CarefulButton = ({ label, sure, disabled, onConfirm }) => {
  const [asking, setAsking] = useState(false);
  return (
    <button
      type="button"
      className={asking ? "careful asking" : "careful"}
      disabled={disabled}
      onBlur={() => setAsking(false)}
      onClick={() => {
        setAsking(!asking);
        if (asking) onConfirm();
      }}
    >
      {asking ? sure : label}
    </button>
  );
};

const Records = ({ runs, onClear }) => {
  const [records, setRecords] = useState(() => ({
    beaten: loadBeaten().length,
    best: loadBestScores(),
  }));
  const best = Object.entries(records.best);
  return (
    <section>
      <h2 id={sectionId("Records")}>Records</h2>
      {runs.runs > 0 && (
        <p>
          {runs.runs} {runs.runs === 1 ? "run" : "runs"} finished, {runs.wins}{" "}
          won. Hardest hit: {runs.best.toLocaleString("en-US")}.
        </p>
      )}
      <p>
        Classic game: {records.beaten} of {ROSTER.length} bots beaten.{" "}
        {best.length === 0
          ? "No solo game finished yet."
          : `Best solo games: ${best
              .map(([, { label, turns }]) => `${turns} turns (${label})`)
              .join("; ")}.`}
      </p>
      {(records.beaten > 0 || best.length > 0 || runs.runs > 0) && (
        <CarefulButton
          label="Clear records"
          sure="Tap again to clear them for good"
          onConfirm={() => {
            clearRecords();
            setRecords({ beaten: 0, best: {} });
            onClear();
          }}
        />
      )}
    </section>
  );
};

export const SettingsSheet = ({
  settings,
  runRecords,
  onChange,
  onClearRecords,
  onClose,
}) => {
  const set = (key, value) => {
    onChange({ ...settings, [key]: value });
    if (key === "sound") playSound("bank", value);
  };
  const changed = Object.keys(DEFAULTS).some(
    (key) => key !== "name" && settings[key] !== DEFAULTS[key],
  );

  return (
    <Sheet label="Settings" onClose={onClose}>
      <nav className="jump" aria-label="Sections">
        {["You", ...GROUPS.map((g) => g.title), "Records"].map((title) => (
          <button
            key={title}
            type="button"
            onClick={() =>
              document
                .getElementById(sectionId(title))
                .scrollIntoView({ block: "start" })
            }
          >
            {title}
          </button>
        ))}
      </nav>

      <section>
        <h2 id={sectionId("You")}>You</h2>
        <label className="setting name">
          <span>
            Your name
            <small>Used when you play with others.</small>
          </span>
          <input
            id="setting-name"
            value={settings.name}
            placeholder="Player 1"
            maxLength={MAX_NAME}
            autoComplete="off"
            onChange={(e) => set("name", e.target.value)}
          />
        </label>
      </section>

      {GROUPS.map((group) => (
        <section key={group.title}>
          <h2 id={sectionId(group.title)}>{group.title}</h2>
          {group.note && <p>{group.note}</p>}
          {group.settings
            .filter((setting) => !setting.needs || setting.needs())
            .map((setting) => {
              const Control = setting.type === "switch" ? Switch : Choice;
              return (
                <Control
                  key={setting.key}
                  setting={setting}
                  value={settings[setting.key]}
                  onChange={(value) => set(setting.key, value)}
                />
              );
            })}
        </section>
      ))}

      <Records runs={runRecords} onClear={onClearRecords} />

      <CarefulButton
        label={
          changed
            ? "Restore default settings"
            : "Settings are at their defaults"
        }
        sure="Tap again to restore the defaults"
        disabled={!changed}
        onConfirm={() => onChange({ ...DEFAULTS, name: settings.name })}
      />
    </Sheet>
  );
};
