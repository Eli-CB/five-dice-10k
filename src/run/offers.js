// Things to win and to buy. A card is { kind, ... }:
//   ink    print one face in a special ink
//   carve  change the number on one face
//   die    swap one of your dice
//   level  level up a combination
//   match  a match for the box
//   label  a label for the box
//   scrub  clean the soot off a face, or make an inked one plain
//   mirror copy a face onto the one opposite
import { DICE, INKS, INK_WEIGHTS } from "./dice";
import { LABELS, LABEL_IDS, LABEL_PRICE, LABEL_SPACES, stat } from "./labels";
import { MATCHES, MATCH_WEIGHTS } from "./matches";
import { pickOne, randomInt, shuffle, weighted } from "./rng";
import { COMBOS, COMBO_IDS } from "./scoring";

const CARD_WEIGHTS = { ink: 40, level: 26, carve: 13, die: 11, match: 10 };
const CARVE_WEIGHTS = { 1: 6, 5: 5, 6: 3, 4: 2, 3: 2, 2: 2 };

export function randomCard(s, kind = weighted(s, CARD_WEIGHTS)) {
  switch (kind) {
    case "ink":
      return { kind, ink: weighted(s, INK_WEIGHTS) };
    case "carve":
      return { kind, v: Number(weighted(s, CARVE_WEIGHTS)) };
    case "die":
      return { kind, die: DICE[pickOne(s, Object.keys(DICE))]() };
    case "level":
      return { kind, combo: pickOne(s, COMBO_IDS) };
    default:
      return { kind, id: weighted(s, MATCH_WEIGHTS) };
  }
}

const sameCard = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function randomCards(s, count) {
  const cards = [];
  while (cards.length < count) {
    const card = randomCard(s);
    if (!cards.some((c) => sameCard(c, card))) cards.push(card);
  }
  return cards;
}

const RARITY_WEIGHTS = {
  shop: { common: 60, uncommon: 32, rare: 8 },
  chest: { common: 45, uncommon: 42, rare: 13 },
  elite: { common: 30, uncommon: 50, rare: 20 },
  boss: { common: 0, uncommon: 45, rare: 55 },
};

// Labels the player doesn't have yet, all different.
export function randomLabels(s, count, source) {
  const out = [];
  const free = LABEL_IDS.filter((id) => !s.labels.some((l) => l.id === id));
  while (out.length < count && out.length < free.length) {
    const rarity = weighted(s, RARITY_WEIGHTS[source]);
    const pool = free.filter(
      (id) => LABELS[id].rarity === rarity && !out.includes(id),
    );
    if (pool.length) out.push(pickOne(s, pool));
  }
  return out;
}

const PRICES = { ink: 4, carve: 4, die: 6, level: 4, match: 3, scrub: 2 };

export const priceOf = (s, item) => {
  const base =
    item.kind === "label"
      ? LABEL_PRICE[LABELS[item.id].rarity]
      : PRICES[item.kind];
  return Math.max(1, base + (s.wind >= 6 ? 1 : 0) - stat(s, "discount"));
};

export const REROLL_PRICE = 2;

export function stockShop(s) {
  return {
    labels: stockLabels(s),
    cards: [
      randomCard(s, "ink"),
      randomCard(s, "level"),
      randomCard(s, randomInt(s, 2) ? "carve" : "die"),
    ],
    matches: shuffle(s, Object.keys(MATCH_WEIGHTS))
      .slice(0, 2)
      .map((id) => ({ kind: "match", id })),
    rerolls: 0,
  };
}

export const stockLabels = (s) =>
  randomLabels(s, 3, "shop").map((id) => ({ kind: "label", id }));

// What to point at before the card can be used: a face, a die, or nothing.
export const targetOf = ({ kind }) =>
  ({ ink: "face", carve: "face", scrub: "face", mirror: "face", die: "die" })[
    kind
  ] || null;

// Why a card can't be taken right now, or null.
export function cardProblem(s, card) {
  if (card.kind === "match" && s.matches.length >= s.matchSpaces) {
    return "No room for another match.";
  }
  if (card.kind === "label" && s.labels.length >= LABEL_SPACES) {
    return "No room on your box. Sell a label first.";
  }
  return null;
}

// Puts a card to use. False when it can't be.
export function applyCard(s, card, target) {
  if (cardProblem(s, card)) return false;
  const kind = targetOf(card);
  const die = kind && target ? s.dice[target.die] : null;
  if (kind && !die) return false;
  const face = kind === "face" ? die.faces[target.face] : null;
  if (kind === "face" && !face) return false;
  switch (card.kind) {
    case "ink":
      face.ink = card.ink;
      return true;
    case "carve":
      face.v = card.v;
      if (face.ink === "soot") face.ink = null;
      return true;
    case "scrub":
      face.ink = null;
      return true;
    case "mirror":
      die.faces[die.faces.length - 1 - target.face] = { ...face };
      return true;
    case "die":
      s.dice[target.die] = JSON.parse(JSON.stringify(card.die));
      return true;
    case "level":
      s.levels[card.combo]++;
      return true;
    case "match":
      s.matches.push(card.id);
      return true;
    case "label":
      addLabel(s, card.id);
      return true;
    default:
      return false;
  }
}

export function addLabel(s, id) {
  s.labels.push({ id, n: 0 });
  if (LABELS[id].gain) LABELS[id].gain(s);
  if (!s.found.includes(id)) s.found.push(id);
}

export function removeLabel(s, i) {
  const [{ id }] = s.labels.splice(i, 1);
  if (LABELS[id].lose) LABELS[id].lose(s);
}

const gainText = ({ points, heat }) =>
  [points && `+${points} points`, heat && `+${heat} Heat`]
    .filter(Boolean)
    .join(", ");

// The name and description of a card.
export function cardText(s, card) {
  switch (card.kind) {
    case "ink":
      return {
        type: "Ink",
        name: INKS[card.ink].name,
        text: `Print one face in this ink. ${INKS[card.ink].text}`,
      };
    case "carve":
      return {
        type: "Carving",
        name: `Carve a ${card.v}`,
        text: `Turn one face into a ${card.v}. Its ink stays.`,
      };
    case "scrub":
      return {
        type: "Cleaning",
        name: "Scrub a face",
        text: "Takes the ink or soot off one face. Soot never scores.",
      };
    case "mirror":
      return {
        type: "Mirror",
        name: "Copy a face",
        text: "The face on the opposite side becomes a copy of it.",
      };
    case "die":
      return {
        type: "Die",
        name: card.die.name,
        text: "Swap it for one of yours.",
      };
    case "level": {
      const { name, up } = COMBOS[card.combo];
      const level = s.levels[card.combo] + 1;
      return {
        type: `Level ${level + 1}`,
        name,
        text: `${gainText(up)}${
          ["one", "five"].includes(card.combo) ? " each" : ""
        }, for the rest of the run.`,
      };
    }
    case "match":
      return {
        type: "Match",
        name: MATCHES[card.id].name,
        text: MATCHES[card.id].text,
      };
    default:
      return {
        type: LABELS[card.id].rarity,
        name: LABELS[card.id].name,
        text: LABELS[card.id].text,
      };
  }
}
