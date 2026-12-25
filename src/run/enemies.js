// Who stands between the match and Queen Six. Health is in points, so a bank
// of 600 takes 600 off it; attacks are in the player's own, smaller, health.
//
// A move can have: dmg, times (hits), shield, heal, str (attack for the rest
// of the fight), web (dice missing next turn), damp (rolls that give no Heat
// next turn), soot (faces blackened for this fight), steal (coins), snatch
// (takes a die), and says what it is in `name`.
//
// `loop` is the order moves come in; a list inside it is a random choice.
//
// What an enemy changes about the rules:
//   trait      the rule, in words
//   armour     taken off every hit
//   maxHit     the most one hit can do, until half its health is gone
//   heatCap    Heat can't go above this
//   maxRolls   rolls allowed in a turn
//   minDice    fewest dice that may be rolled
//   bans       a random number scores nothing each turn
//   pierce     share of block that is ignored
//   noBurn     can't be set on fire
//   on         handlers (s, ctx, api) for: bank, bust, die, hit, half

export const ACTS = [
  { name: "The Kitchen Drawer", short: "Drawer" },
  { name: "The Cellar", short: "Cellar" },
  { name: "The Queen's Parlour", short: "Parlour" },
];

export const ENEMIES = {
  // Act 1
  moth: {
    name: "Moth",
    hp: 1800,
    trait:
      "Drawn to the flame: gains 1 attack when you bank with 5 Heat or more.",
    moves: {
      flutter: { name: "Flutter", dmg: 6 },
      dust: { name: "Wing dust", dmg: 4, shield: 150 },
    },
    loop: ["flutter", "flutter", "dust"],
    on: {
      bank: (s, { heat }, { strengthen }) => heat >= 5 && strengthen(1),
    },
  },
  drip: {
    name: "Drip",
    hp: 1900,
    moves: {
      drip: { name: "Drip", dmg: 7 },
      splash: { name: "Splash", dmg: 4, damp: 1 },
    },
    loop: ["drip", "splash", ["drip", "splash"]],
  },
  mouse: {
    name: "Mouse",
    hp: 1800,
    trait: "Gives back what it stole when beaten.",
    moves: {
      nibble: { name: "Nibble", dmg: 4, times: 2 },
      pilfer: { name: "Pilfer", dmg: 3, steal: 2 },
    },
    loop: ["pilfer", "nibble", "nibble"],
  },
  cork: {
    name: "Corky",
    hp: 2100,
    moves: {
      bob: { name: "Bob", dmg: 4, shield: 200 },
      fizz: { name: "Pressure builds", charge: true },
      pop: { name: "Pop", dmg: 13 },
    },
    loop: ["bob", "fizz", "pop"],
  },
  bunny: {
    name: "Dust Bunny",
    hp: 1600,
    trait: "Grows the longer you leave it.",
    moves: {
      bump: { name: "Bump", dmg: 6 },
      fluff: { name: "Fluff up", str: 2, shield: 100 },
    },
    loop: ["bump", "fluff"],
  },
  thimble: {
    name: "Thimble",
    hp: 1400,
    trait: "Hard shell: every hit does 150 less.",
    armour: 150,
    moves: {
      poke: { name: "Poke", dmg: 7 },
      clank: { name: "Clank", dmg: 5, shield: 100 },
    },
    loop: ["poke", ["poke", "clank"]],
  },
  pip: {
    bot: "pip",
    name: "Pip",
    hp: 3700,
    trait: "Beginner: makes a random move every turn.",
    moves: {
      swing: { name: "Wild swing", dmg: 10 },
      flurry: { name: "Flurry", dmg: 3, times: 3 },
      hide: { name: "Hide", shield: 300 },
      oops: { name: "Trip over", dmg: 2 },
    },
    loop: [["swing", "flurry", "hide", "oops"]],
  },
  lou: {
    bot: "lou",
    name: "Lucky Lou",
    hp: 3800,
    trait: "Doubles down: gains 2 attack every time you bust.",
    moves: {
      bet: { name: "Place a bet", dmg: 7 },
      raise: { name: "Raise", dmg: 5, str: 1 },
      allin: { name: "All in", dmg: 12 },
    },
    loop: ["bet", "raise", "allin"],
    on: { bust: (s, c, { strengthen }) => strengthen(2) },
  },
  dot: {
    bot: "dot",
    name: "Nana Dot",
    hp: 6400,
    trait: "Bedtime: no more than 4 rolls in a turn.",
    maxRolls: 4,
    moves: {
      knit: { name: "Knit a cosy", dmg: 5, shield: 400 },
      needles: { name: "Needles", dmg: 5, times: 2 },
      scold: { name: "Scold", dmg: 12 },
      tea: { name: "Cup of tea", heal: 300, str: 1 },
    },
    loop: ["needles", "knit", "scold", "tea"],
  },
  baron: {
    bot: "baron",
    name: "Baron Grab",
    hp: 6100,
    trait: "Takes his cut: every hit does 200 less.",
    armour: 200,
    moves: {
      tax: { name: "Collect tax", dmg: 7, steal: 3 },
      cane: { name: "Cane", dmg: 11 },
      count: { name: "Count coins", shield: 300, str: 2 },
    },
    loop: ["tax", "cane", "count", "cane"],
  },

  // Act 2
  spider: {
    name: "Spider",
    hp: 3900,
    moves: {
      web: { name: "Web", dmg: 6, web: 1 },
      bite: { name: "Bite", dmg: 11 },
    },
    loop: ["web", "bite", ["web", "bite"]],
  },
  puddle: {
    name: "Puddle",
    hp: 4200,
    moves: {
      soak: { name: "Soak", dmg: 7, damp: 1 },
      seep: { name: "Seep", dmg: 5, heal: 300 },
      wave: { name: "Wave", dmg: 13 },
    },
    loop: ["soak", "wave", "seep"],
  },
  rat: {
    name: "Rat",
    hp: 3800,
    trait: "Gives back what it stole when beaten.",
    moves: {
      gnaw: { name: "Gnaw", dmg: 3, times: 4 },
      filch: { name: "Filch", dmg: 7, steal: 4 },
      squeal: { name: "Squeal", dmg: 4, str: 1 },
    },
    loop: ["filch", "gnaw", "squeal"],
  },
  toadstool: {
    name: "Toadstool",
    hp: 4000,
    moves: {
      spores: { name: "Spores", dmg: 6, soot: 2 },
      slam: { name: "Slam", dmg: 12 },
    },
    loop: ["spores", "slam", "slam"],
  },
  snuffer: {
    name: "Snuffer",
    hp: 4000,
    trait: "Snuffs you out: Heat can't go above 6.",
    heatCap: 6,
    moves: {
      cap: { name: "Clap down", dmg: 11 },
      polish: { name: "Polish", dmg: 6, shield: 400 },
    },
    loop: ["cap", "polish"],
  },
  pickle: {
    name: "Pickle Jar",
    hp: 3400,
    trait: "Thick glass: every hit does 250 less.",
    armour: 250,
    moves: {
      brine: { name: "Brine", dmg: 9 },
      seal: { name: "Screw shut", shield: 400 },
      burst: { name: "Burst lid", dmg: 16 },
    },
    loop: ["brine", "seal", "burst"],
  },
  magpie: {
    bot: "magpie",
    name: "Magpie",
    hp: 6300,
    trait:
      "Takes one of your dice. Hit for 800 or more in one go to get it back.",
    moves: {
      snatch: { name: "Snatch", dmg: 5, snatch: true },
      swoop: { name: "Swoop", dmg: 12 },
      peck: { name: "Peck", dmg: 4, times: 3 },
    },
    loop: ["snatch", "swoop", "peck", "swoop"],
    on: { hit: (s, { damage }, { giveBack }) => damage >= 800 && giveBack() },
  },
  kettle: {
    name: "Old Kettle",
    hp: 7200,
    trait: "Boils over every third turn.",
    moves: {
      simmer: { name: "Simmer", dmg: 9 },
      steam: { name: "Steam", dmg: 9, shield: 400, damp: 1 },
      boil: { name: "Boil over", dmg: 26 },
    },
    loop: ["simmer", "steam", "boil"],
  },
  sarge: {
    bot: "sarge",
    name: "Sarge",
    hp: 10500,
    trait: "No half measures: you can't roll fewer than 3 dice.",
    minDice: 3,
    moves: {
      drill: { name: "Drill", dmg: 5, times: 3 },
      bark: { name: "Bark orders", dmg: 10, str: 1 },
      dig: { name: "Dig in", dmg: 6, shield: 700 },
      aim: { name: "Take aim", charge: true },
      fire: { name: "Fire", dmg: 28 },
    },
    loop: ["drill", "bark", "dig", "aim", "fire"],
  },
  prof: {
    bot: "prof",
    name: "Prof Odds",
    hp: 10500,
    trait: "Corrects the odds: one number scores nothing each turn.",
    bans: true,
    moves: {
      lecture: { name: "Lecture", dmg: 9, damp: 1 },
      chalk: { name: "Throw chalk", dmg: 7, times: 2 },
      theorem: { name: "Theorem", shield: 600, str: 2 },
      proof: { name: "Proof", dmg: 18 },
    },
    loop: ["lecture", "chalk", "theorem", "proof"],
  },

  // Act 3
  domino: {
    name: "Domino",
    hp: 6800,
    trait: "Chain reaction: hits harder every turn.",
    moves: {
      topple: { name: "Topple", dmg: 6, times: 2, str: 1 },
      stack: { name: "Stand up", dmg: 8, shield: 500, str: 1 },
    },
    loop: ["topple", "topple", "stack"],
  },
  jack: {
    name: "Jack of Clubs",
    hp: 7000,
    moves: {
      club: { name: "Club", dmg: 18 },
      cut: { name: "Cut the deck", dmg: 9, web: 1 },
      trick: { name: "Take the trick", dmg: 10, steal: 5 },
    },
    loop: ["club", "cut", "trick"],
  },
  knight: {
    name: "Knight",
    hp: 6500,
    trait: "Armoured: every hit does 400 less.",
    armour: 400,
    moves: {
      charge: { name: "Two up, one across", dmg: 9, times: 2 },
      guard: { name: "Hold the square", dmg: 7, shield: 600 },
    },
    loop: ["charge", "guard", "charge"],
  },
  clock: {
    name: "Mantel Clock",
    hp: 7600,
    trait: "Strikes twelve on every fourth turn.",
    moves: {
      tick: { name: "Tick", dmg: 11 },
      tock: { name: "Tock", dmg: 13 },
      twelve: { name: "Strike twelve", dmg: 3, times: 12 },
    },
    loop: ["tick", "tock", "tick", "twelve"],
  },
  mirror: {
    name: "Hand Mirror",
    hp: 6500,
    trait: "Cracks back: take 6 damage when you hit it for 1,500 or more.",
    moves: {
      glare: { name: "Glare", dmg: 16 },
      dazzle: { name: "Dazzle", dmg: 8, damp: 2 },
      polish: { name: "Polish", dmg: 6, heal: 500 },
    },
    loop: ["glare", "dazzle", "polish"],
    on: { hit: (s, { damage }, { hurt }) => damage >= 1500 && hurt(6) },
  },
  candelabra: {
    name: "Candelabra",
    hp: 7300,
    trait: "Already alight: can't be set on fire.",
    noBurn: true,
    moves: {
      flames: { name: "Three flames", dmg: 6, times: 3 },
      wax: { name: "Hot wax", dmg: 9, web: 1 },
      flare: { name: "Flare up", dmg: 6, str: 2 },
    },
    loop: ["flames", "wax", "flare"],
  },
  nutcracker: {
    name: "Nutcracker",
    hp: 10800,
    trait: "Cracks shells: your block counts for half.",
    pierce: 0.5,
    moves: {
      crack: { name: "Crack", dmg: 18 },
      march: { name: "March", dmg: 8, times: 2 },
      salute: { name: "Salute", dmg: 6, shield: 800, str: 2 },
    },
    loop: ["march", "crack", "salute"],
  },
  jackbox: {
    name: "Jack-in-the-Box",
    hp: 11100,
    trait: "Pops every third turn. You can hear it coming.",
    moves: {
      crank: { name: "Crank", dmg: 8, shield: 300 },
      jingle: { name: "Jingle", dmg: 9, soot: 2 },
      pop: { name: "Pop goes the weasel", dmg: 32 },
    },
    loop: ["crank", "jingle", "pop"],
  },
  queen: {
    bot: "queen",
    name: "Queen Six",
    hp: 10000,
    trait:
      "Composed: no hit does more than 2,000 until she's at half health. Every 6 you keep heals her 200.",
    maxHit: 2000,
    moves: {
      decree: { name: "Decree", dmg: 14 },
      guards: { name: "Call the guards", dmg: 8, shield: 800 },
      scraps: { name: "Leave you scraps", dmg: 10, web: 1 },
      sceptre: { name: "Raise the sceptre", dmg: 5, str: 1 },
      off: { name: "Off with your head", dmg: 26 },
    },
    loop: ["decree", "guards", "scraps", "sceptre", "off"],
    on: {
      die: (s, { face }, { heal }) => face.v === 6 && heal(200),
      half: (s, c, { shield, strengthen }) => {
        shield(1500);
        strengthen(3);
      },
    },
  },
};

export const POOLS = [
  {
    fight: ["moth", "drip", "mouse", "cork", "bunny", "thimble"],
    elite: ["pip", "lou"],
    boss: ["dot", "baron"],
  },
  {
    fight: ["spider", "puddle", "rat", "toadstool", "snuffer", "pickle"],
    elite: ["magpie", "kettle"],
    boss: ["sarge", "prof"],
  },
  {
    fight: ["domino", "jack", "knight", "clock", "mirror", "candelabra"],
    elite: ["nutcracker", "jackbox"],
    boss: ["queen"],
  },
];

// After Queen Six a run can go on: the same three acts, tougher every time.
export const actIndex = (act) => (act - 1) % ACTS.length;
export const lap = (act) => Math.floor((act - 1) / ACTS.length);
