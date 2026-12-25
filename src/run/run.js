// A whole run as a pure reducer: from picking a box, along the map, to Queen
// Six. All chance comes from the seed inside the run.
//
// phase: "map"    - choosing where to go
//        "fight"  - see fight.js
//        "reward" - after a fight
//        "shop", "rest", "event", "chest" - at one of those stops
//        "won"    - Queen Six is beaten; the run may go on
//        "lost"   - out of health
import { boxById } from "./boxes";
import { ACTS, POOLS, actIndex } from "./enemies";
import { EVENTS, EVENT_IDS, eventExtras, optionCard } from "./events";
import {
  acceptBust,
  bank,
  pickBest,
  roll,
  startFight,
  strikeMatch,
  tap,
} from "./fight";
import { sellPrice } from "./labels";
import { makeMap, reachable } from "./map";
import { MATCH_SPACES } from "./matches";
import {
  REROLL_PRICE,
  addLabel,
  applyCard,
  cardProblem,
  priceOf,
  randomCards,
  randomLabels,
  removeLabel,
  stockLabels,
  stockShop,
} from "./offers";
import { pickOne, randomInt, shuffle } from "./rng";
import { COMBO_IDS } from "./scoring";

export function newRun({ box: boxId, wind = 0, seed, daily = null, id }) {
  const box = boxById(boxId);
  const s = {
    id: id || `${seed}`,
    seed,
    rng: seed | 0,
    box: box.id,
    wind,
    daily,
    phase: "map",
    act: 1,
    map: null,
    path: [], // stops visited in this act
    floor: 0, // stops visited in the whole run
    queues: {}, // who and what is still to come, shuffled
    hp: box.hp,
    maxHp: box.hp,
    coins: box.coins,
    dice: box.dice(),
    labels: [],
    matches: [...box.matches],
    matchSpaces: MATCH_SPACES,
    levels: Object.fromEntries(COMBO_IDS.map((id) => [id, 0])),
    fight: null,
    reward: null,
    shop: null,
    event: null,
    won: false,
    note: null, // something to tell the player
    found: [], // labels held at some point
    beaten: [], // everyone beaten, in order
    stats: {
      turns: 0,
      banks: 0,
      busts: 0,
      hot: 0,
      damage: 0,
      best: 0,
      hurt: 0,
      exact: 0,
      matches: 0,
      elites: 0,
      bosses: 0,
    },
    moves: 0, // actions so far, so the screen can tell states apart
    beats: [],
  };
  box.labels.forEach((id) => addLabel(s, id));
  if (wind >= 3) pickOne(s, pickOne(s, s.dice).faces).ink = "soot";
  startAct(s);
  return s;
}

const pool = (s) => POOLS[actIndex(s.act)];

export const actInfo = (s) => ACTS[actIndex(s.act)];

function startAct(s) {
  s.path = [];
  s.queues.fight = [];
  s.queues.elite = [];
  s.map = makeMap(s, pool(s).boss);
  s.phase = "map";
}

// Takes the next one from a shuffled pile, so nothing repeats too soon.
function draw(s, name, list) {
  if (!s.queues[name] || s.queues[name].length === 0) {
    s.queues[name] = shuffle(s, list);
  }
  return s.queues[name].pop();
}

function travel(s, { id }) {
  if (s.phase !== "map") return false;
  const node = reachable(s).find((n) => n.id === id);
  if (!node) return false;
  s.path.push(node.id);
  s.floor++;
  switch (node.type) {
    case "fight":
    case "elite":
      s.phase = "fight";
      startFight(
        s,
        draw(s, node.type, pool(s)[node.type]),
        node.type,
        0.85 + node.row * 0.05,
      );
      return true;
    case "boss":
      s.phase = "fight";
      startFight(s, node.enemy, "boss");
      return true;
    case "shop":
      s.phase = "shop";
      s.shop = stockShop(s);
      return true;
    case "event": {
      const event = draw(s, "event", EVENT_IDS);
      s.phase = "event";
      s.event = { id: event, result: null, ...eventExtras(s, event) };
      return true;
    }
    case "chest":
      s.phase = "chest";
      s.reward = {
        coins: 0,
        cards: [],
        labels: randomLabels(s, 2, "chest"),
        labelTaken: false,
      };
      return true;
    default:
      s.phase = "rest";
      return true;
  }
}

const PURSE = { fight: 5, elite: 9, boss: 14 };
export const EXACT_BONUS = 4;
export const SKIP_BONUS = 2;

// Moves on once a fight is over.
function afterFight(s) {
  const { fight } = s;
  if (fight.phase !== "over") return;
  if (fight.beaten) {
    s.phase = "lost";
    return;
  }
  s.beaten.push(fight.enemy.id);
  if (fight.kind === "elite") s.stats.elites++;
  if (fight.kind === "boss") s.stats.bosses++;
  const coins =
    PURSE[fight.kind] + randomInt(s, 3) + (fight.exact ? EXACT_BONUS : 0);
  s.coins += coins;
  s.reward = {
    kind: fight.kind,
    coins,
    exact: fight.exact,
    cards: randomCards(s, 3),
    cardTaken: false,
    labels:
      fight.kind === "boss"
        ? randomLabels(s, 3, "boss")
        : fight.kind === "elite"
          ? randomLabels(s, 2, "elite")
          : [],
    labelTaken: false,
  };
  s.phase = "reward";
  if (fight.kind === "boss" && actIndex(s.act) === ACTS.length - 1) {
    s.won = true;
    s.phase = "won";
  }
}

const leaveStop = (s) => {
  s.reward = null;
  s.shop = null;
  s.event = null;
  s.fight = null;
  s.phase = "map";
};

export const restHeal = (s) => Math.ceil(s.maxHp * (s.wind >= 4 ? 0.25 : 0.35));

const buyLine = (s, { shelf, i }) =>
  s.shop && s.shop[shelf] && s.shop[shelf][i];

// Each returns false when the action isn't allowed right now.
const ACTIONS = {
  travel,

  roll: (s) => s.phase === "fight" && roll(s),
  tap: (s, { index }) => s.phase === "fight" && tap(s, index),
  best: (s) => s.phase === "fight" && pickBest(s),
  bank: (s) => s.phase === "fight" && bank(s),
  bust: (s) => s.phase === "fight" && acceptBust(s),
  match: (s, { i, index }) => strikeMatch(s, i, index),

  // Labels can be sold and moved at any time.
  sell: (s, { i }) => {
    if (!s.labels[i] || s.phase === "lost") return false;
    s.coins += sellPrice(s.labels[i].id);
    removeLabel(s, i);
    return true;
  },
  move: (s, { i, by }) => {
    const to = i + by;
    if (!s.labels[i] || !s.labels[to]) return false;
    [s.labels[i], s.labels[to]] = [s.labels[to], s.labels[i]];
    return true;
  },
  dropMatch: (s, { i }) => s.matches.splice(i, 1).length > 0,

  // Rewards and label boxes
  takeCard: (s, { i, target }) => {
    const { reward } = s;
    if (!reward || reward.cardTaken || !reward.cards[i]) return false;
    if (!applyCard(s, reward.cards[i], target)) return false;
    reward.cardTaken = true;
    return true;
  },
  takeLabel: (s, { i }) => {
    const { reward } = s;
    if (!reward || reward.labelTaken || !reward.labels[i]) return false;
    if (!applyCard(s, { kind: "label", id: reward.labels[i] })) return false;
    reward.labelTaken = true;
    return true;
  },
  leaveReward: (s) => {
    if (s.phase === "chest") {
      leaveStop(s);
      return true;
    }
    if (s.phase !== "reward") return false;
    const { kind, cardTaken } = s.reward;
    if (!cardTaken) s.coins += SKIP_BONUS;
    leaveStop(s);
    if (kind === "boss") {
      const missing = s.maxHp - s.hp;
      s.hp += s.wind >= 8 ? Math.ceil(missing / 2) : missing;
      s.act++;
      startAct(s);
    }
    return true;
  },

  // Shops
  buy: (s, { shelf, i, target }) => {
    const item = buyLine(s, { shelf, i });
    if (s.phase !== "shop" || !item || item.sold) return false;
    const price = priceOf(s, item);
    if (s.coins < price || cardProblem(s, item)) return false;
    if (!applyCard(s, item, target)) return false;
    s.coins -= price;
    item.sold = true;
    return true;
  },
  scrub: (s, { target }) => {
    const price = priceOf(s, { kind: "scrub" });
    if (s.phase !== "shop" || s.coins < price) return false;
    if (!applyCard(s, { kind: "scrub" }, target)) return false;
    s.coins -= price;
    return true;
  },
  restock: (s) => {
    if (s.phase !== "shop") return false;
    const price = REROLL_PRICE + s.shop.rerolls;
    if (s.coins < price) return false;
    s.coins -= price;
    s.shop.rerolls++;
    s.shop.labels = stockLabels(s);
    return true;
  },
  leave: (s) => {
    if (!["shop", "rest"].includes(s.phase)) return false;
    leaveStop(s);
    return true;
  },

  // Fireplaces: heal, level up a combination of choice, or carve any number.
  rest: (s, { choice, combo, v, target }) => {
    if (s.phase !== "rest") return false;
    if (choice === "heal") {
      s.hp = Math.min(s.maxHp, s.hp + restHeal(s));
    } else if (choice === "practise") {
      if (!COMBO_IDS.includes(combo)) return false;
      s.levels[combo]++;
    } else if (choice === "whittle") {
      if (![1, 2, 3, 4, 5, 6].includes(v)) return false;
      if (!applyCard(s, { kind: "carve", v }, target)) return false;
    } else {
      return false;
    }
    leaveStop(s);
    return true;
  },

  // Events
  choose: (s, { i, target }) => {
    if (s.phase !== "event" || s.event.result) return false;
    const option = EVENTS[s.event.id].options[i];
    if (!option || (option.can && !option.can(s))) return false;
    const card = optionCard(s.event, option);
    if (card && !applyCard(s, card, target)) return false;
    s.event.result = option.run(s);
    return true;
  },
  eventDone: (s) => {
    if (s.phase !== "event" || !s.event.result) return false;
    leaveStop(s);
    return true;
  },

  // Past Queen Six, for as long as it lasts.
  keepGoing: (s) => {
    if (s.phase !== "won") return false;
    s.phase = "reward";
    return true;
  },
};

export function runReducer(state, action) {
  if (action.type === "start") return newRun(action);
  if (action.type === "end") return null;
  if (!state || !ACTIONS[action.type]) return state;
  const s = JSON.parse(JSON.stringify({ ...state, beats: [] }));
  s.note = null;
  if (ACTIONS[action.type](s, action) === false) return state;
  if (s.phase === "fight") afterFight(s);
  s.moves++;
  return s;
}
