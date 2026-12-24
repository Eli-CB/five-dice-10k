import { playOut } from "./playOut.testutil";
import { botById } from "./roster";

test("ratings match how the bots really do against each other", () => {
  const games = 300;
  const rating = (id) => botById(id).rating;
  [
    ["pip", "dot"],
    ["lou", "sarge"],
    ["dot", "magpie"],
    ["baron", "prof"],
    ["magpie", "queen"],
  ].forEach(([low, high]) => {
    let wins = 0;
    for (let g = 0; g < games; g++) {
      if (playOut([low, high], g % 2) === high) wins++;
    }
    const expected = 1 / (1 + 10 ** ((rating(low) - rating(high)) / 400));
    // Four standard errors at 50/50, so chance alone almost never trips it.
    expect(Math.abs(wins / games - expected)).toBeLessThan(0.12);
  });
});
