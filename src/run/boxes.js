// The matchboxes a run can start with, and the winds that make it harder.
import { makeDie, plainDie } from "./dice";

const five = (make) => Array.from({ length: 5 }, make);
const inked = (name, inks) =>
  five(() => makeDie(name, [1, 2, 3, 4, 5, 6], inks));

export const BOXES = [
  {
    id: "original",
    name: "The Original",
    theme: "red",
    text: "Five plain dice, a Relight and a Flare.",
    hp: 60,
    coins: 5,
    dice: () => five(plainDie),
    labels: [],
    matches: ["relight", "flare"],
    unlock: null,
  },
  {
    id: "safety",
    name: "Safety First",
    theme: "blue",
    text: "Every 5 is printed in Iron, for 3 block when kept.",
    hp: 60,
    coins: 5,
    dice: () => inked("Safety die", { 4: "iron" }),
    labels: [],
    matches: ["smoke"],
    unlock: { text: "Beat a boss", met: (r) => r.bosses >= 1 },
  },
  {
    id: "meadow",
    name: "Lucky Meadow",
    theme: "green",
    text: "Every 4 is a Clover, so it can always be kept.",
    hp: 42,
    coins: 5,
    dice: () => inked("Meadow die", { 3: "clover" }),
    labels: [],
    matches: ["ace"],
    unlock: { text: "Beat 5 bosses", met: (r) => r.bosses >= 5 },
  },
  {
    id: "royal",
    name: "Royal Sixes",
    theme: "purple",
    text: "Starts with the Six Shooter label and two High dice.",
    hp: 55,
    coins: 5,
    dice: () => [
      ...five(plainDie).slice(2),
      makeDie("High die", [4, 4, 5, 5, 6, 6]),
      makeDie("High die", [4, 4, 5, 5, 6, 6]),
    ],
    labels: ["sixshooter"],
    matches: ["flare"],
    unlock: { text: "Beat Queen Six", met: (r) => r.wins >= 1 },
  },
  {
    id: "stormproof",
    name: "Stormproof",
    theme: "charcoal",
    text: "Every 1 is a Fuse that adds Burn. Starts with a Long Fuse.",
    hp: 50,
    coins: 5,
    dice: () => inked("Storm die", { 0: "fuse" }),
    labels: [],
    matches: ["fuse"],
    unlock: { text: "Beat Queen Six twice", met: (r) => r.wins >= 2 },
  },
];

export const boxById = (id) => BOXES.find((b) => b.id === id) || BOXES[0];

// Each wind keeps all the ones before it.
export const WINDS = [
  "No wind. The usual game.",
  "Elites have 20% more health.",
  "Enemies hit 1 harder.",
  "One of your faces starts out sooty.",
  "Resting heals less.",
  "Bosses have 20% more health.",
  "Shops charge 1 coin more.",
  "Every enemy has 15% more health.",
  "Beating a boss only heals half.",
];
export const MAX_WIND = WINDS.length - 1;
