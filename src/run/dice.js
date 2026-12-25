// The five dice of a run. A die is { name, faces }, and a face is { v, ink }:
// the number it shows and the special ink it is printed in, if any.

export const FACES = 6;

export const INKS = {
  gold: { name: "Gold", text: "2 coins when kept.", fx: { coins: 2 } },
  ember: { name: "Ember", text: "+1 Heat when kept.", fx: { heat: 1 } },
  iron: { name: "Iron", text: "3 block when kept.", fx: { block: 3 } },
  rose: { name: "Rose", text: "Heals 1 when kept.", fx: { heal: 1 } },
  bold: { name: "Bold", text: "+100 points when kept.", fx: { points: 100 } },
  fuse: { name: "Fuse", text: "1 Burn when kept.", fx: { burn: 1 } },
  clover: {
    name: "Clover",
    text: "Can always be kept, even on its own for 25 points.",
  },
  wild: { name: "Wild", text: "Counts as any number." },
};

// Not something anybody would choose.
export const SOOT = {
  name: "Soot",
  text: "Too dirty to read. It never scores.",
};

export const inkInfo = (ink) => (ink === "soot" ? SOOT : INKS[ink]);

export const INK_WEIGHTS = {
  gold: 9,
  ember: 10,
  iron: 12,
  rose: 9,
  bold: 12,
  fuse: 10,
  clover: 10,
  wild: 4,
};

export const makeDie = (name, values, inks = {}) => ({
  name,
  faces: values.map((v, i) => ({ v, ink: inks[i] || null })),
});

export const plainDie = () => makeDie("Plain die", [1, 2, 3, 4, 5, 6]);

// Dice to be found on the way. Inks are given by face index.
export const DICE = {
  loaded: () => makeDie("Loaded die", [1, 1, 2, 3, 4, 5]),
  fives: () => makeDie("Nickel die", [5, 5, 5, 1, 2, 3]),
  odd: () => makeDie("Odd die", [1, 1, 3, 3, 5, 5]),
  even: () => makeDie("Even die", [2, 2, 4, 4, 6, 6], { 0: "bold", 2: "bold" }),
  low: () => makeDie("Low die", [1, 1, 2, 2, 3, 3]),
  high: () => makeDie("High die", [4, 4, 5, 5, 6, 6]),
  twoface: () => makeDie("Two-faced die", [1, 1, 1, 6, 6, 6]),
  runner: () => makeDie("Runner's die", [2, 3, 3, 4, 4, 5]),
  tin: () => makeDie("Tin die", [1, 2, 3, 4, 5, 6], { 0: "iron", 4: "iron" }),
  coal: () => makeDie("Coal die", [1, 2, 3, 4, 5, 6], { 0: "fuse", 4: "fuse" }),
  torch: () =>
    makeDie("Torch die", [1, 2, 3, 4, 5, 6], { 0: "ember", 5: "ember" }),
  lucky: () =>
    makeDie("Lucky die", [1, 2, 3, 4, 5, 6], { 1: "clover", 3: "clover" }),
  joker: () => makeDie("Joker die", [1, 2, 3, 4, 5, 6], { 5: "wild" }),
};
