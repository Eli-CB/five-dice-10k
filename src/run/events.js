// The odd things that happen between fights. Each has a face to show (a bot,
// or an enemy), something to read, and options:
//   text    what the button says
//   hint    what it does, as far as the player may know
//   card    a card to use on a face or die the player points at
//   can     whether it can be chosen
//   run     (s, api) => what happened, in words
import { INK_WEIGHTS } from "./dice";
import { LABELS, LABEL_SPACES } from "./labels";
import { MATCHES, MATCH_WEIGHTS } from "./matches";
import { addLabel, randomCard, randomLabels, removeLabel } from "./offers";
import { pickOne, random, randomInt, weighted } from "./rng";
import { COMBOS, COMBO_IDS } from "./scoring";

const heal = (s, n) => {
  s.hp = Math.min(s.maxHp, s.hp + n);
};
const pay = (n) => (s) => s.coins >= n;
const spaceForLabel = (s) => s.labels.length < LABEL_SPACES;
const spaceForMatch = (s) => s.matches.length < s.matchSpaces;

const giveLabel = (s, source) => {
  const [id] = randomLabels(s, 1, source);
  if (!id) return "nothing, because you have them all";
  addLabel(s, id);
  return `the ${LABELS[id].name} label`;
};

const giveMatch = (s) => {
  const id = weighted(s, MATCH_WEIGHTS);
  s.matches.push(id);
  return MATCHES[id].name;
};

const levelUp = (s, id = pickOne(s, COMBO_IDS)) => {
  s.levels[id]++;
  return COMBOS[id].name;
};

export const EVENTS = {
  candle: {
    name: "A candle left burning",
    face: "candelabra",
    text: "Nobody is using it. The flame leans towards you, as if it wants to come along.",
    options: [
      {
        text: "Hold a die to the flame",
        hint: "Lose 6 health. Print a face in Ember.",
        card: { kind: "ink", ink: "ember" },
        can: (s) => s.hp > 6,
        run: (s) => {
          s.hp -= 6;
          return "It hurts, but the mark glows nicely.";
        },
      },
      {
        text: "Warm your hands",
        hint: "Heal 12.",
        run: (s) => {
          heal(s, 12);
          return "You feel a lot better.";
        },
      },
    ],
  },
  biscuits: {
    name: "Nana's biscuit tin",
    face: "dot",
    text: "Nana Dot isn't home, but her biscuit tin is. It says ONE EACH on the lid.",
    options: [
      {
        text: "Take one",
        hint: "Heal 15.",
        run: (s) => {
          heal(s, 15);
          return "Ginger. Very good.";
        },
      },
      {
        text: "Take the whole tin",
        hint: "10 more max health, but your conscience costs you 8 health.",
        can: (s) => s.hp > 8,
        run: (s) => {
          s.maxHp += 10;
          s.hp -= 8;
          return "You will think of her face for days.";
        },
      },
    ],
  },
  wager: {
    name: "Lou has a proposition",
    face: "lou",
    text: '"One die, partner. Four or more and I pay you triple. How lucky do you feel?"',
    options: [
      {
        text: "Bet 3 coins",
        hint: "Half the time you win 9.",
        can: pay(3),
        run: (s) => bet(s, 3),
      },
      {
        text: "Bet 8 coins",
        hint: "Half the time you win 24.",
        can: pay(8),
        run: (s) => bet(s, 8),
      },
      {
        text: "Walk on",
        hint: "Keep your coins.",
        run: () => '"Suit yourself."',
      },
    ],
  },
  quiz: {
    name: "Pop quiz",
    face: "prof",
    text: 'Prof Odds blocks the way. "Five plain dice. How often do they score nothing at all?"',
    options: [
      {
        text: "About 1 in 13",
        hint: "Is it?",
        run: (s) =>
          spaceForLabel(s)
            ? `"Correct." The Prof hands you ${giveLabel(s, "elite")}.`
            : `"Correct." You have no room for a label, so ${levelUp(
                s,
              )} levels up instead.`,
      },
      {
        text: "About 1 in 5",
        hint: "Is it?",
        run: (s) => {
          heal(s, 5);
          return '"Wrong. It is about 1 in 13." You nap through the explanation and heal 5.';
        },
      },
      {
        text: "About 1 in 40",
        hint: "Is it?",
        run: (s) => {
          heal(s, 5);
          return '"Wrong. It is about 1 in 13." You nap through the explanation and heal 5.';
        },
      },
    ],
  },
  drill: {
    name: "Morning drill",
    face: "sarge",
    text: '"You call that a wrist? Drop and give me twenty rolls!"',
    options: [
      {
        text: "Do the drill",
        hint: "Lose 7 health. Two random combinations level up.",
        can: (s) => s.hp > 7,
        run: (s) => {
          s.hp -= 7;
          return `Levelled up: ${levelUp(s)} and ${levelUp(s)}.`;
        },
      },
      {
        text: "Pretend you didn't hear",
        hint: "One random combination has a chance to level up.",
        run: (s) =>
          random(s) < 0.35
            ? `You practise on your own. ${levelUp(s)} levels up.`
            : "You sneak past. Nothing gained, nothing lost.",
      },
    ],
  },
  collector: {
    name: "The collector",
    face: "baron",
    text: 'Baron Grab is sorting his labels. "I might swap. Mine is much rarer than yours, of course."',
    options: [
      {
        text: "Swap a label",
        hint: "Give up a random label for a better one.",
        can: (s) => s.labels.length > 0,
        run: (s) => {
          const at = randomInt(s, s.labels.length);
          const { name } = LABELS[s.labels[at].id];
          removeLabel(s, at);
          return `You hand over ${name} and get ${giveLabel(s, "boss")}.`;
        },
      },
      {
        text: "Buy one",
        hint: "Pay 6 coins for a random label.",
        can: (s) => s.coins >= 6 && spaceForLabel(s),
        run: (s) => {
          s.coins -= 6;
          return `You get ${giveLabel(s, "chest")}.`;
        },
      },
      {
        text: "Leave him to it",
        hint: "Nothing happens.",
        run: () => "He doesn't notice.",
      },
    ],
  },
  hole: {
    name: "A hole in the skirting board",
    face: "mouse",
    text: "Something in there glitters. Something in there also breathes.",
    options: [
      {
        text: "Reach in",
        hint: "A 65% chance of a label. If not, lose 9 health.",
        can: spaceForLabel,
        run: (s) => {
          if (random(s) < 0.65) return `You pull out ${giveLabel(s, "chest")}.`;
          s.hp = Math.max(1, s.hp - 9);
          return "It bites. There is no label.";
        },
      },
      {
        text: "Leave a crumb",
        hint: "Find 5 coins.",
        run: (s) => {
          s.coins += 5;
          return "The mouse pushes out 5 coins. Fair trade.";
        },
      },
    ],
  },
  inkspill: {
    name: "Spilled ink",
    face: "drip",
    text: "The printer's shelf has fallen over. There is ink everywhere, and your dice roll straight for it.",
    options: [
      {
        text: "Let them roll",
        hint: "Three random faces get a random ink. One gets soot.",
        run: (s) => {
          for (let i = 0; i < 4; i++) {
            const face = pickOne(s, pickOne(s, s.dice).faces);
            face.ink = i < 3 ? weighted(s, INK_WEIGHTS) : "soot";
          }
          return "What a mess. Some of it looks good, though.";
        },
      },
      {
        text: "Dip one face",
        hint: "Print a face in Bold.",
        card: { kind: "ink", ink: "bold" },
        run: () => "Neatly done.",
      },
    ],
  },
  looking: {
    name: "The looking glass",
    face: "mirror",
    text: "Your dice look better in the mirror. The mirror seems to agree.",
    options: [
      {
        text: "Touch the glass",
        hint: "Pick a face. The one opposite becomes a copy of it.",
        card: { kind: "mirror" },
        run: () => "Now both sides look the same.",
      },
      {
        text: "Fix your hair",
        hint: "Heal 8.",
        run: (s) => {
          heal(s, 8);
          return "Dashing.";
        },
      },
    ],
  },
  nest: {
    name: "The nest",
    face: "magpie",
    text: "Magpie is out. Her nest is full of other people's things.",
    options: [
      {
        text: "Take the coins",
        hint: "Find 9 coins.",
        run: (s) => {
          s.coins += 9;
          return "You leave a button in their place.";
        },
      },
      {
        text: "Take the matches",
        hint: "Fill your box with random matches.",
        can: spaceForMatch,
        run: (s) => {
          const got = [];
          while (spaceForMatch(s)) got.push(giveMatch(s));
          return `You find ${got.join(", ")}.`;
        },
      },
    ],
  },
  whittler: {
    name: "The whittler",
    face: "cork",
    text: 'An old cork with a very sharp knife. "I can make that a 1 for you. Or a 6, if you like it round."',
    options: [
      {
        text: "Ask for a 1",
        hint: "Pay 4 coins. Turn a face into a 1.",
        card: { kind: "carve", v: 1 },
        can: pay(4),
        run: (s) => {
          s.coins -= 4;
          return "One hole, right in the middle.";
        },
      },
      {
        text: "Ask for a 6",
        hint: "Free. Turn a face into a 6.",
        card: { kind: "carve", v: 6 },
        run: () => "He does enjoy a 6.",
      },
      {
        text: "Keep walking",
        hint: "Nothing happens.",
        run: () => "He shrugs and goes on carving.",
      },
    ],
  },
  hearth: {
    name: "The big fire",
    face: "kettle",
    text: "It is a proper fire, and it's hungry. Paper would do nicely.",
    options: [
      {
        text: "Feed it a label",
        hint: "Lose a random label. Three random combinations level up.",
        can: (s) => s.labels.length > 0,
        run: (s) => {
          const at = randomInt(s, s.labels.length);
          const { name } = LABELS[s.labels[at].id];
          removeLabel(s, at);
          return `${name} goes up in smoke. Levelled up: ${levelUp(s)}, ${levelUp(
            s,
          )} and ${levelUp(s)}.`;
        },
      },
      {
        text: "Light a match",
        hint: "Get a random match.",
        can: spaceForMatch,
        run: (s) => `You now have ${giveMatch(s)}.`,
      },
      {
        text: "Sit for a while",
        hint: "Heal 8.",
        run: (s) => {
          heal(s, 8);
          return "The kettle hums along.";
        },
      },
    ],
  },
  rookie: {
    name: "Pip found a die",
    face: "pip",
    text: '"Look what I found! Is it a good one? You can have it if you want!"',
    options: [
      {
        text: "Swap dice",
        hint: "Swap one of your dice for the one Pip found.",
        dynamic: "die",
        run: () => "Pip is delighted with yours.",
      },
      {
        text: "Teach Pip to count",
        hint: "Ones level up.",
        run: (s) => `${levelUp(s, "one")} level up. "One! Two! Um."`,
      },
    ],
  },
  tribute: {
    name: "A letter from the Queen",
    face: "queen",
    text: '"We hear you are making progress. We would prefer it if you didn\'t." There is a purse attached.',
    options: [
      {
        text: "Keep the purse",
        hint: "Find 14 coins, but one of your faces gets soot.",
        run: (s) => {
          s.coins += 14;
          pickOne(s, pickOne(s, s.dice).faces).ink = "soot";
          return "The coins are covered in soot. Now so are you.";
        },
      },
      {
        text: "Send it back",
        hint: "6 more max health.",
        run: (s) => {
          s.maxHp += 6;
          s.hp += 6;
          return "You feel ten feet tall.";
        },
      },
    ],
  },
};

function bet(s, coins) {
  s.coins -= coins;
  const rolled = 1 + randomInt(s, 6);
  if (rolled < 4) return `It's a ${rolled}. Lou pockets your ${coins} coins.`;
  s.coins += coins * 3;
  return `It's a ${rolled}! Lou counts out ${coins * 3} coins.`;
}

export const EVENT_IDS = Object.keys(EVENTS);

// Some events come with something made up on the spot.
export const eventExtras = (s, id) =>
  id === "rookie" ? { card: randomCard(s, "die") } : {};

export const optionCard = (event, option) =>
  option.dynamic ? event.card : option.card || null;
