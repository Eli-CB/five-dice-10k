// The way through an act: rows of stops joined by paths, with the boss at the
// end. Row 0 is where you come in.
import { randomInt, shuffle, weighted } from "./rng";

export const COLUMNS = 5;
export const ROWS = 8; // and then the boss
const WALKS = 5;
const CHEST_ROW = 4;

export const STOPS = {
  fight: { name: "Fight", text: "Coins and an upgrade." },
  elite: { name: "Tough fight", text: "Harder, but there's a label in it." },
  shop: { name: "Shop", text: "Labels, matches, dice and more." },
  event: { name: "Something odd", text: "Could be anything." },
  chest: { name: "Label box", text: "A free label." },
  rest: { name: "Fireplace", text: "Heal, or work on your dice." },
  boss: { name: "Boss", text: "The end of the act." },
};

const WEIGHTS = { fight: 44, event: 22, shop: 17, elite: 17 };

export function makeMap(s, bosses) {
  for (;;) {
    const map = tryMap(s, bosses);
    const count = (type) => map.nodes.filter((n) => n.type === type).length;
    if (count("shop") >= 2 && count("elite") >= 2 && count("event") >= 2) {
      return map;
    }
  }
}

// Up one row, to the same column or one next to it, never crossing a path.
const stepsFrom = (edges, row, col) =>
  [col - 1, col, col + 1].filter(
    (c) =>
      c >= 0 && c < COLUMNS && (c === col || !edges.has(`${row}:${c}:${col}`)),
  );

function tryMap(s, bosses) {
  const edges = new Set(); // "row:from:to"
  const starts = shuffle(s, [0, 1, 2, 3, 4]).slice(0, 3);
  for (let w = 0; w < WALKS; w++) {
    let col = w < 3 ? starts[w] : starts[randomInt(s, 3)];
    for (let row = 0; row < ROWS - 1; row++) {
      const options = stepsFrom(edges, row, col);
      const to = options[randomInt(s, options.length)];
      edges.add(`${row}:${col}:${to}`);
      col = to;
    }
  }
  const nodes = [];
  const idAt = (row, col) => `${row}-${col}`;
  const add = (row, col, type) => {
    const node = { id: idAt(row, col), row, col, type, next: [] };
    nodes.push(node);
    return node;
  };
  const list = [...edges].map((e) => e.split(":").map(Number));
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLUMNS; col++) {
      const outs = list.filter(([r, from]) => r === row && from === col);
      const ins = list.filter(([r, , to]) => r === row - 1 && to === col);
      if (outs.length === 0 && ins.length === 0) continue;
      const before = nodes.filter((n) => n.next.includes(idAt(row, col)));
      const node = add(row, col, stopType(s, row, before));
      node.next =
        row === ROWS - 1
          ? ["boss"]
          : outs.map(([, , to]) => idAt(row + 1, to)).sort();
    }
  }
  nodes.push({
    id: "boss",
    row: ROWS,
    col: (COLUMNS - 1) / 2,
    type: "boss",
    enemy: bosses[randomInt(s, bosses.length)],
    next: [],
  });
  return { nodes };
}

function stopType(s, row, before) {
  if (row === 0) return "fight";
  if (row === CHEST_ROW) return "chest";
  if (row === ROWS - 1) return "rest";
  const weights = { ...WEIGHTS };
  if (row === 1) weights.elite = 0;
  // No two shops or tough fights in a row.
  before.forEach(({ type }) => {
    if (type !== "fight") weights[type] = 0;
  });
  return weighted(s, weights);
}

export const nodeById = (map, id) => map.nodes.find((n) => n.id === id);

// Where the player can go next.
export function reachable({ map, path }) {
  if (path.length === 0) return map.nodes.filter((n) => n.row === 0);
  const here = nodeById(map, path[path.length - 1]);
  return here.next.map((id) => nodeById(map, id));
}
