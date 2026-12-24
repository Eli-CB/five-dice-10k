// What a bot says about the current position, and how it looks saying it.
import { botAction, whim } from "./bot";
import { currentPlayer, pickIsLegal } from "./game";
import { botById } from "./roster";

const BIG_TURN = 750;

const MOODS = {
  think: "think",
  bust: "sad",
  lose: "sad",
  theyBank: "sad",
  steal: "happy",
  bank: "happy",
  theyBust: "happy",
  win: "happy",
};

function say(state, player, topic) {
  const bot = botById(state.players[player].bot);
  const lines = bot.lines[topic];
  return {
    bot,
    seat: player,
    mood: MOODS[topic] || "calm",
    line: lines[Math.floor(whim(state, topic) * lines.length)],
  };
}

function ownTurnTopic(state) {
  switch (state.phase) {
    case "ready": {
      if (botAction(state).type === "steal") return "steal";
      if (currentPlayer(state).turns === 0) return "hello";
      const { last } = state;
      if (last && !state.players[last.player].bot) {
        if (last.type === "bust") return "theyBust";
        if (last.points >= BIG_TURN) return "theyBank";
      }
      return "start";
    }
    case "choose":
      if (!pickIsLegal(state)) return "think";
      return botAction(state).type === "bank" ? "bank" : "push";
    default:
      return "bust";
  }
}

// Returns { bot, seat, mood, line }, or null when nobody has anything to say.
export function speech(state) {
  const { players, current, phase, last } = state;
  if (phase === "won") {
    if (players[current].bot) return say(state, current, "win");
    const loser = players.findIndex((p) => p.bot);
    return loser === -1 ? null : say(state, loser, "lose");
  }
  if (players[current].bot) return say(state, current, ownTurnTopic(state));

  // A person's turn: the next bot at the table comments.
  const next = players
    .map((_, i) => (current + 1 + i) % players.length)
    .find((i) => players[i].bot);
  if (next === undefined) return null;
  if (phase === "bust") return say(state, next, "theyBust");
  if (phase !== "ready") return null;
  if (last && players[last.player].bot)
    return say(state, last.player, last.type);
  return state.rolls === 0 ? say(state, next, "hello") : null;
}
