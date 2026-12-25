// Every setting, in the order the menu shows them. The menu, the defaults and
// the check on saved values are all built from this list.
import { createContext, useContext } from "react";
import { DEFAULT_RULES } from "./rules";

const onOff = { type: "switch" };
const choice = (...options) => ({
  type: "choice",
  options: options.map(([value, label]) => ({ value, label })),
});

export const GROUPS = [
  {
    title: "House rules",
    note: "For the classic game, from the next one you start.",
    settings: [
      {
        key: "target",
        label: "Points to win",
        value: DEFAULT_RULES.target,
        ...choice([2500, "2,500"], [5000, "5,000"], [10000, "10,000"]),
      },
      {
        key: "exact",
        label: "Exact finish",
        hint: "Land on the target exactly. Off, passing it wins too.",
        value: DEFAULT_RULES.exact,
        ...onOff,
      },
      {
        key: "steal",
        label: "Stealing",
        hint: "When a steal is banked, the last player keeps or loses the stolen points.",
        value: DEFAULT_RULES.steal,
        ...choice(["off", "Off"], ["keep", "They keep"], ["take", "They lose"]),
      },
      {
        key: "opening",
        label: "Opening score",
        hint: "Points you need in one turn to get off 0.",
        value: DEFAULT_RULES.opening,
        ...choice([0, "None"], [300, "300"], [500, "500"], [1000, "1,000"]),
      },
    ],
  },
  {
    title: "Playing",
    settings: [
      {
        key: "botSpeed",
        label: "Bot speed",
        value: "normal",
        ...choice(
          ["relaxed", "Relaxed"],
          ["normal", "Normal"],
          ["fast", "Fast"],
          ["instant", "Instant"],
        ),
      },
      {
        key: "runSpeed",
        label: "Scoring speed",
        hint: "How fast points are counted up in a run.",
        value: "normal",
        ...choice(
          ["normal", "Normal"],
          ["fast", "Fast"],
          ["instant", "Instant"],
        ),
      },
      {
        key: "chat",
        label: "Bot chatter",
        hint: "Bots say what's on their mind.",
        value: true,
        ...onOff,
      },
      {
        key: "bustOdds",
        label: "Show bust chance",
        hint: "How likely the next roll is to score nothing. Runs always show it.",
        value: false,
        ...onOff,
      },
      {
        key: "dimDuds",
        label: "Dim dice that can't score",
        value: true,
        ...onOff,
      },
      {
        key: "bestPick",
        label: "Best score button",
        hint: "Picks the highest-scoring dice for you.",
        value: true,
        ...onOff,
      },
      {
        key: "autoNext",
        label: "Move on after a bust",
        hint: "Skips the tap when your roll scores nothing.",
        value: false,
        ...onOff,
      },
    ],
  },
  {
    title: "Look",
    settings: [
      {
        key: "theme",
        label: "Box",
        value: "red",
        look: "swatch",
        ...choice(
          ["red", "Red"],
          ["blue", "Blue"],
          ["green", "Green"],
          ["purple", "Purple"],
          ["charcoal", "Black"],
        ),
      },
      {
        key: "dice",
        label: "Dice",
        value: "white",
        look: "die",
        ...choice(
          ["white", "White"],
          ["ivory", "Ivory"],
          ["black", "Black"],
          ["bright", "Bright"],
        ),
      },
      {
        key: "numbers",
        label: "Numbers instead of dots",
        value: false,
        ...onOff,
      },
      {
        key: "motion",
        label: "Rolling animation",
        hint: "Always off when your phone is set to reduce motion.",
        value: true,
        ...onOff,
      },
      {
        key: "side",
        label: "Roll button",
        hint: "Put it under the thumb you play with.",
        value: "right",
        ...choice(["left", "Left"], ["right", "Right"]),
      },
    ],
  },
  {
    title: "Sound and phone",
    settings: [
      {
        key: "sound",
        label: "Sound",
        value: "quiet",
        ...choice(["off", "Off"], ["quiet", "Quiet"], ["loud", "Loud"]),
      },
      {
        key: "vibrate",
        label: "Vibration",
        value: true,
        needs: () => "vibrate" in navigator,
        ...onOff,
      },
      {
        key: "awake",
        label: "Keep the screen on",
        hint: "While a game is being played.",
        value: false,
        needs: () => "wakeLock" in navigator,
        ...onOff,
      },
    ],
  },
];

const ALL = GROUPS.flatMap((group) => group.settings);
export const MAX_NAME = 12;

export const DEFAULTS = {
  name: "",
  ...Object.fromEntries(ALL.map(({ key, value }) => [key, value])),
};

// Fills in what is missing from saved settings and drops what is not valid.
export function cleanSettings(saved) {
  const result = { ...DEFAULTS };
  if (!saved || typeof saved !== "object") return result;
  if (typeof saved.name === "string") {
    result.name = saved.name.slice(0, MAX_NAME);
  }
  ALL.forEach(({ key, type, options }) => {
    const valid =
      type === "switch"
        ? typeof saved[key] === "boolean"
        : options.some((o) => o.value === saved[key]);
    if (valid) result[key] = saved[key];
  });
  return result;
}

export const rulesFrom = ({ target, exact, steal, opening }) => ({
  target,
  exact,
  steal,
  opening,
});

const fmt = (n) => n.toLocaleString("en-US");

// The ways these rules differ from the usual ones, in words.
export function describeRules({ target, exact, steal, opening }) {
  return [
    target !== DEFAULT_RULES.target && `${fmt(target)} to win`,
    !exact && "no exact finish",
    steal === "off" && "no stealing",
    steal === "take" && "steals take points",
    opening > 0 && `${fmt(opening)} to open`,
  ].filter(Boolean);
}

export const finishText = ({ target, exact }) =>
  `${exact ? "Land on exactly" : "Reach"} ${fmt(target)}`;

export const SettingsContext = createContext(DEFAULTS);
export const useSettings = () => useContext(SettingsContext);
