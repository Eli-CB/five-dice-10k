# Five Dice 10,000

A single-player dice game similar to [Farkle](https://en.wikipedia.org/wiki/Farkle) or [Dice 10,000](https://en.wikipedia.org/wiki/Dice_10000), played with 5 dice.

Built with [Expo](https://expo.dev) (React Native + TypeScript), so the same code runs on the web, iOS and Android.

## Development

Requires Node 20 or newer.

```sh
npm install
npm run web       # browser at http://localhost:8081
npm start         # Expo dev server; scan the QR code with Expo Go for iOS/Android
```

| Command | Purpose |
| --- | --- |
| `npm test` | Jest unit tests (scoring, game engine, UI) |
| `npm run lint` | ESLint (`eslint-config-expo`) |
| `npm run typecheck` | TypeScript |
| `npm run build:web` | Static web build in `dist/` (used by Vercel via `vercel.json`) |

Native store builds use [EAS Build](https://docs.expo.dev/build/introduction/) (`npx eas-cli@latest build`).

## Project layout

- `App.tsx`: game screen
- `src/components/Die.tsx`: tappable die
- `src/game/scoring.ts`: pure scoring rules
- `src/game/engine.ts`: game state reducer (roll, select, bank, farkle, bust, win)

## Rules

Reach **exactly 10,000 points** in as **few turns as possible**.

- Each roll, set aside at least one scoring die, then roll the remaining dice or bank your turn score.
- Every die you set aside must score.
- A roll with no scoring dice is a **farkle**: the turn ends and its points are lost.
- If all five dice have scored (**hot dice**), you may roll all five again.
- Banking a turn that takes you past 10,000 is a **bust**: the turn's points are lost.

### Scoring

| Combination | Points |
| --- | --- |
| Single 1 / single 5 | 100 / 50 |
| Three of a kind | face × 100 (three 1s = 1,000) |
| Four of a kind | 2 × three of a kind |
| Five of a kind | 4 × three of a kind |
| Full house (three of a kind + pair) | three of a kind + pair face × 100 |
| Small straight (4 in a row) | 250 |
| Large straight (5 in a row) | 500 |

Example: **1 - 3 - 2 - 2 - 2** is worth 300 (three 2s = 200, plus the 1 = 100; the 3 does not score).
