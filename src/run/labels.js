// Matchbox labels: the collectables that make each run different. Up to five
// are stuck on the box at once, and each one bends a rule.
//
//   on     what happens at certain moments of a fight. Every handler gets
//          (s, ctx, give), where give({ points, heat, times, block, coins,
//          heal, burn, dmg }) hands out an effect. The moments are listed in
//          fight.js, next to `fire`.
//   stats  numbers added up over all labels: guard, start, discount ...
//   cfg    new ways to score, passed on to scoring.js
//   gain   once, when the label is stuck on
//   count  what the label's own counter means, for labels that grow

export const LABEL_SPACES = 5;

const isOdd = ({ v, ink }) => ink !== "wild" && v % 2 === 1;
const isEven = ({ v, ink }) => ink !== "wild" && v % 2 === 0;
const is = (face, { v, ink }) => ink !== "wild" && v === face;

export const LABELS = {
  // Common
  redtips: {
    name: "Red Tips",
    rarity: "common",
    text: "Every turn starts with 100 points.",
    on: { turn: (s, c, give) => give({ points: 100 }) },
  },
  aces: {
    name: "Ace High",
    rarity: "common",
    text: "Every 1 you keep is worth 60 more points.",
    on: { die: (s, { face }, give) => is(1, face) && give({ points: 60 }) },
  },
  highfive: {
    name: "High Five",
    rarity: "common",
    text: "Every 5 you keep is worth 60 more points.",
    on: { die: (s, { face }, give) => is(5, face) && give({ points: 60 }) },
  },
  sixshooter: {
    name: "Six Shooter",
    rarity: "common",
    text: "A single 6 scores 60 points.",
    cfg: { sixes: true },
  },
  tinsoldier: {
    name: "Tin Soldier",
    rarity: "common",
    text: "Dice you leave unrolled block 1 more each.",
    stats: { guard: 1 },
  },
  piggybank: {
    name: "Piggy Bank",
    rarity: "common",
    text: "After a fight, earn 1 coin for every 5 you have, up to 5.",
    on: {
      win: (s, c, give) =>
        s.coins >= 5 && give({ coins: Math.min(5, Math.floor(s.coins / 5)) }),
    },
  },
  slowburn: {
    name: "Slow Burn",
    rarity: "common",
    text: "Banking adds 1 Burn.",
    on: { bank: (s, c, give) => give({ burn: 1 }) },
  },
  company: {
    name: "Three's Company",
    rarity: "common",
    text: "Three of a kind gives 1 more Heat.",
    on: {
      part: (s, { part }, give) => part.type === "triple" && give({ heat: 1 }),
    },
  },
  oddfellows: {
    name: "Odd Fellows",
    rarity: "common",
    text: "Every odd die you keep is worth 40 more points.",
    on: { die: (s, { face }, give) => isOdd(face) && give({ points: 40 }) },
  },
  evensteven: {
    name: "Even Steven",
    rarity: "common",
    text: "Every even die you keep is worth 80 more points.",
    on: { die: (s, { face }, give) => isEven(face) && give({ points: 80 }) },
  },
  thermos: {
    name: "Tea Flask",
    rarity: "common",
    text: "Heal 4 after every fight.",
    on: { win: (s, c, give) => give({ heal: 4 }) },
  },
  coupon: {
    name: "Penny Off",
    rarity: "common",
    text: "Everything in shops costs 1 coin less.",
    stats: { discount: 1 },
  },
  insurance: {
    name: "Fire Insurance",
    rarity: "common",
    text: "Gain 7 block when you bust.",
    on: { bust: (s, c, give) => give({ block: 7 }) },
  },
  soreloser: {
    name: "Sore Loser",
    rarity: "common",
    text: "After a bust, your next turn starts with 3 more Heat.",
    on: {
      bust: (s) => {
        s.fight.next.heat += 3;
      },
    },
  },
  earlybird: {
    name: "Early Bird",
    rarity: "common",
    text: "Bank after a single roll for 250 more points and 3 block.",
    on: {
      bank: (s, c, give) =>
        s.fight.rolls === 1 && give({ points: 250, block: 3 }),
    },
  },
  matchgirl: {
    name: "Match Girl",
    rarity: "common",
    text: "Using a match heals 4.",
    on: { match: (s, c, give) => give({ heal: 4 }) },
  },
  firecracker: {
    name: "Firecracker",
    rarity: "common",
    text: "Score all five dice and roll again for 500 damage on the spot.",
    on: { hot: (s, c, give) => give({ dmg: 500 }) },
  },
  thickcard: {
    name: "Thick Card",
    rarity: "common",
    text: "12 more health for as long as you hold it.",
    gain: (s) => {
      s.maxHp += 12;
      s.hp += 12;
    },
    lose: (s) => {
      s.maxHp -= 12;
      s.hp = Math.min(s.hp, s.maxHp);
    },
  },
  paperweight: {
    name: "Paperweight",
    rarity: "common",
    text: "Start every fight with 10 block.",
    on: {
      turn: (s, c, give) => s.fight.turn === 1 && give({ block: 10 }),
    },
  },

  // Uncommon
  longburner: {
    name: "Long Burner",
    rarity: "uncommon",
    text: "Every turn starts with 1 more Heat.",
    on: { turn: (s, c, give) => give({ heat: 1 }) },
  },
  straightedge: {
    name: "Straight Edge",
    rarity: "uncommon",
    text: "Four or five in a row gives 200 more points and 2 more Heat.",
    on: {
      part: (s, { part }, give) =>
        ["short", "long"].includes(part.type) && give({ points: 200, heat: 2 }),
    },
  },
  lodge: {
    name: "The Lodge",
    rarity: "uncommon",
    text: "A full house heals 5 and gives 300 more points.",
    on: {
      part: (s, { part }, give) =>
        part.type === "house" && give({ heal: 5, points: 300 }),
    },
  },
  matchmaker: {
    name: "Matchmaker",
    rarity: "uncommon",
    text: "Find a random match at the start of every fight, if there's room.",
    on: { fight: (s, c, give) => give({ match: true }) },
  },
  pairs: {
    name: "Pairs Welcome",
    rarity: "uncommon",
    text: "A pair scores 20 times its number.",
    cfg: { pairs: true },
  },
  shortcut: {
    name: "The Short Cut",
    rarity: "uncommon",
    text: "Three in a row scores 120 points.",
    cfg: { runs: true },
  },
  laststraw: {
    name: "Last Straw",
    rarity: "uncommon",
    text: "Rolling your last die adds 3 more Heat.",
    on: {
      rollon: (s, { count }, give) => count === 1 && give({ heat: 3 }),
    },
  },
  allin: {
    name: "All Aboard",
    rarity: "uncommon",
    text: "Bank with all five dice scored for ×1.5 Heat.",
    on: { times: (s, { left }, give) => left === 0 && give({ times: 1.5 }) },
  },
  firststrike: {
    name: "First Strike",
    rarity: "uncommon",
    text: "×1.5 Heat when you bank on the first turn of a fight.",
    on: {
      times: (s, c, give) => s.fight.turn === 1 && give({ times: 1.5 }),
    },
  },
  moneybags: {
    name: "Moneybags",
    rarity: "uncommon",
    text: "Banking adds 10 points for every coin you have, up to 300.",
    on: {
      bank: (s, c, give) =>
        s.coins > 0 && give({ points: Math.min(300, s.coins * 10) }),
    },
  },
  leftovers: {
    name: "Leftovers",
    rarity: "uncommon",
    text: "Block you don't use stays for the next turn.",
    stats: { keepBlock: 1 },
  },
  hedgehog: {
    name: "Hedgehog",
    rarity: "uncommon",
    text: "Every point of damage you block deals 40 back.",
    on: { blocked: (s, { amount }, give) => give({ dmg: amount * 40 }) },
  },
  bothends: {
    name: "Both Ends",
    rarity: "uncommon",
    text: "Lose 1 health every turn, and start it with 2 more Heat.",
    on: {
      turn: (s, c, give) => {
        s.hp = Math.max(1, s.hp - 1);
        give({ heat: 2 });
      },
    },
  },
  lastlight: {
    name: "Last Light",
    rarity: "uncommon",
    text: "×1.5 Heat when you bank at half health or less.",
    on: {
      times: (s, c, give) => s.hp <= s.maxHp / 2 && give({ times: 1.5 }),
    },
  },
  snakeeyes: {
    name: "Snake Eyes",
    rarity: "uncommon",
    text: "Keep exactly two 1s together for 3 more Heat.",
    on: {
      keep: (s, { faces }, give) =>
        faces.filter((f) => is(1, f)).length === 2 && give({ heat: 3 }),
    },
  },
  tally: {
    name: "Tally Marks",
    rarity: "uncommon",
    text: "Banking adds 30 points for every fight won while you hold this.",
    count: (n) => `${n * 30} points`,
    on: {
      win: (s, { label, copy }) => {
        if (!copy) label.n++;
      },
      bank: (s, { label }, give) => label.n && give({ points: label.n * 30 }),
    },
  },
  rollingstone: {
    name: "Rolling Stone",
    rarity: "uncommon",
    text: "Banking adds 40 points for every time you scored all five dice while holding this.",
    count: (n) => `${n * 40} points`,
    on: {
      allfive: (s, { label, copy }) => {
        if (!copy) label.n++;
      },
      bank: (s, { label }, give) => label.n && give({ points: label.n * 40 }),
    },
  },
  perfectionist: {
    name: "Perfectionist",
    rarity: "uncommon",
    text: "Finishing within 100 counts as exact, and an exact finish gives 3 max health.",
    stats: { leeway: 100 },
    on: {
      win: (s, { exact }, give) => {
        if (!exact) return;
        s.maxHp += 3;
        give({ heal: 3 });
      },
    },
  },
  safety: {
    name: "Safety Match",
    rarity: "uncommon",
    text: "The first bust of every fight is rolled again.",
    stats: { safety: 1 },
  },
  loadedq: {
    name: "Loaded Question",
    rarity: "uncommon",
    text: "The first roll of every turn has at least one 1, if your dice have any.",
    stats: { openOne: 1 },
  },
  elbowroom: {
    name: "Elbow Room",
    rarity: "uncommon",
    text: "Every turn starts with 1 more Heat for each empty space on your box.",
    on: {
      turn: (s, c, give) => {
        const empty = LABEL_SPACES - s.labels.length;
        return empty > 0 && give({ heat: empty });
      },
    },
  },
  fanflames: {
    name: "Fan the Flames",
    rarity: "uncommon",
    text: "×1.5 Heat when you bank against a burning enemy.",
    on: {
      times: (s, c, give) => s.fight.enemy.burn > 0 && give({ times: 1.5 }),
    },
  },
  giltedge: {
    name: "Gilt Edge",
    rarity: "uncommon",
    text: "Gold faces also give 150 points.",
    on: {
      die: (s, { face }, give) => face.ink === "gold" && give({ points: 150 }),
    },
  },
  steadyhand: {
    name: "Steady Hand",
    rarity: "uncommon",
    text: "From your third roll in a turn, rolling on adds 1 more Heat.",
    on: {
      rollon: (s, c, give) => s.fight.rolls >= 2 && give({ heat: 1 }),
    },
  },

  // Rare
  slowcooker: {
    name: "Old Flame",
    rarity: "rare",
    text: "Burn never fades.",
    stats: { keepBurn: 1 },
  },
  phoenix: {
    name: "Phoenix",
    rarity: "rare",
    text: "When you would lose, come back with half your health. Burns up.",
    stats: { phoenix: 1 },
  },
  blaze: {
    name: "Blaze of Glory",
    rarity: "rare",
    text: "×1.5 Heat every time you score all five dice and roll again.",
    on: { hot: (s, c, give) => give({ times: 1.5 }) },
  },
  carbon: {
    name: "Carbon Copy",
    rarity: "rare",
    text: "Does whatever the label to its right does.",
  },
  colourplate: {
    name: "Colour Plate",
    rarity: "rare",
    text: "Every face with special ink gives 1 more Heat when kept.",
    on: {
      die: (s, { face }, give) =>
        face.ink && face.ink !== "soot" && give({ heat: 1 }),
    },
  },
  sixappeal: {
    name: "Six Appeal",
    rarity: "rare",
    text: "A single 6 scores 60 points, and every 6 you keep gives 1 Heat.",
    cfg: { sixes: true },
    on: { die: (s, { face }, give) => is(6, face) && give({ heat: 1 }) },
  },
  foursquare: {
    name: "Four Square",
    rarity: "rare",
    text: "×2 Heat for four or five of a kind.",
    on: {
      part: (s, { part }, give) =>
        ["quad", "quint"].includes(part.type) && give({ times: 2 }),
    },
  },
  packedhouse: {
    name: "Packed House",
    rarity: "rare",
    text: "×2 Heat for a full house.",
    on: {
      part: (s, { part }, give) => part.type === "house" && give({ times: 2 }),
    },
  },
  longroad: {
    name: "The Long Road",
    rarity: "rare",
    text: "×1.5 Heat for four or five in a row.",
    on: {
      part: (s, { part }, give) =>
        ["short", "long"].includes(part.type) && give({ times: 1.5 }),
    },
  },
  bonfire: {
    name: "Bonfire",
    rarity: "rare",
    text: "×1.5 Heat when you bank after four rolls or more.",
    on: {
      times: (s, c, give) => s.fight.rolls >= 4 && give({ times: 1.5 }),
    },
  },
};

export const LABEL_IDS = Object.keys(LABELS);
export const RARITIES = ["common", "uncommon", "rare"];
export const LABEL_PRICE = { common: 5, uncommon: 7, rare: 10 };

// What the label in space i does. Carbon Copy looks to its right, past any
// other Carbon Copy.
export function labelAt(s, i) {
  let at = i;
  while (s.labels[at] && s.labels[at].id === "carbon") at++;
  const label = s.labels[at];
  return label ? { def: LABELS[label.id], label } : { def: {}, label: null };
}

// A number added up over all the labels.
export const stat = (s, key) =>
  s.labels.reduce((sum, _, i) => {
    const { stats } = labelAt(s, i).def;
    return sum + ((stats && stats[key]) || 0);
  }, 0);

export const sellPrice = (id) => Math.floor(LABEL_PRICE[LABELS[id].rarity] / 2);
