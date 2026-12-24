import { newGame } from "./game";
import { speech } from "./speech";

const table = (...bots) =>
  newGame(bots.map((bot, i) => ({ name: `P${i}`, bot })));

test("nobody talks when no bot is playing", () => {
  expect(speech(table(false))).toBeNull();
  expect(speech(table(false, false))).toBeNull();
});

test("the bot greets, gloats, and comments on the last turn", () => {
  const s = table(false, "dot");
  expect(speech(s)).toMatchObject({ bot: { id: "dot" }, mood: "calm" });
  expect(speech({ ...s, phase: "bust" }).mood).toBe("happy");
  const after = (last) => speech({ ...s, rolls: 9, last });
  expect(after({ player: 1, type: "bust", points: 100 }).mood).toBe("sad");
  expect(after({ player: 1, type: "bank", points: 100 }).mood).toBe("happy");
});

test("the winner decides the final word", () => {
  const won = { ...table(false, "lou"), phase: "won" };
  expect(speech(won)).toMatchObject({ bot: { id: "lou" }, mood: "sad" });
  expect(speech({ ...won, current: 1 }).mood).toBe("happy");
});

test("a line stays put while the position does", () => {
  const s = { ...table(false, "sarge"), current: 1 };
  expect(speech(s)).toEqual(speech({ ...s }));
});
