# Five Dice 10,000 
[Demo Link](https://five-dice-10k.vercel.app/ "Five Dice 10,000 Demo")

A game with similar rules to [Farkle](https://en.wikipedia.org/wiki/Farkle "Farkle Wikipedia")
 or [Dice 10,000](https://en.wikipedia.org/wiki/Dice_10000 "Dice 10,000 Wikipedia"), only played with 5 dice and a steal roll rule. Play solo, or with up to 4 players: each opponent can be one of eight bots or a person sharing the same phone. The game in progress and your best solo result are saved in the browser. A more detailed rules list can be found under *Rules and Scoring* below.

## Running the Application

In order to run the application locally, please follow the following instructions:

1. `git clone` the repository
2. `cd` into the `five-dice-10k` directory
3. run `npm install`
4. run `npm start`
5. wait for your browser to open or nagivate to `localhost:3000`

Run the tests with `npm test`.

# Rules and Scoring
### A Turn:
Roll all five dice, then set aside at least one scoring die or set. Now either bank your points to end the turn, or roll the dice you have left to add more. If all five dice have scored, you may roll all five again.

A roll with nothing to score ends your turn and loses the points you had not banked.

### Winning:
Reach **exactly 10,000 points**. Dice that would take you past 10,000 can't be set aside, and a roll that has nothing else to offer counts as a bust. Solo, try to do it in as **few turns as possible**. With more players, the first to get there wins.

### Stealing (2 to 4 players):
When a player banks, the next player can steal the roll: they start their turn with the points that were just banked and roll the dice that were left over. The player who banked keeps their points. If the steal busts, the stealing player gains nothing. The alternative is to start fresh with five dice.

A steal is not offered after a bust, or when it would leave the next player no room to score below 10,000.

### Bots:
Bots follow the same rules and roll the same fair dice as everyone else. Each has its own playstyle:

| Bot | Rating | Playstyle |
| --- | --- | --- |
| Pip, the rookie | 900 | Sometimes grabs the wrong dice or loses their nerve |
| Lucky Lou, the gambler | 960 | Never stops below 800 |
| Nana Dot, the careful one | 1060 | Banks early and never steals |
| Baron Grab, the hoarder | 1100 | Takes every point on the table and banks at 500 |
| Magpie, the thief | 1310 | Steals every chance there is |
| Sarge, the drill sergeant | 1370 | Rolls with three dice or more, banks with fewer |
| Prof Odds, the mathematician | 1440 | Takes the best average result every time |
| Queen Six, the champion | 1460 | Plays for the quickest finish and avoids leaving good steals |

Ratings are Elo ratings measured by letting the bots play each other. Characters are defined in `src/roster.js`, their decisions in `src/bot.js` and their faces in `src/BotFace.js`.

### House Rules:
The settings menu can change these for the next game:

- **Points to win:** 2,500, 5,000 or 10,000.
- **Exact finish:** on, you must land on the target exactly. Off, the first to reach or pass it wins.
- **Stealing:** off, the banker keeps the stolen points, or the banker loses them once the steal is banked.
- **Opening score:** the points needed in one turn while your score is still 0.

Bots follow whichever rules are chosen. Their ratings were measured with the usual rules. The best solo result is kept separately for each set of rules.

### The Look:
The game is dressed as a vintage matchbox. The start screen is the printed label, the dice sit in the cardboard drawer, and Roll is the striker strip. The match beside the score is as long as the number of dice you would roll next, so a short match means a risky roll. Colors live in `src/index.css`, everything else in `src/App.css`.

### Other Settings:
The menu also covers bot speed and chatter, showing the chance to bust, table colors, dice styles, numbers instead of dots, sound, vibration and more. All settings are defined in `src/settings.js`, which the menu is built from, and are saved in the browser.

### Scoring:
- 1's and 5's are worth 100 and 50 respectively.
- Any three-of-a-kind is worth 100 multiplied by the number (ie. three 6's is worth 600), except three 1's, which are worth 1,000.
- Any four-of-a-kind is worth double the three-of-a-kind, and five-of-a-kind is worth double that again.
- A full house (three-of-a-kind plus a pair) is worth the three-of-a-kind value plus the pair's number times 100. A pair of 1's counts as two single 1's (200), since that is worth more.
- A small straight comprising 4 dice is worth 250, a large straight comprising all 5 is worth 500.
- Sets only count within a single roll.

This roll:
**1 - 3 - 2 - 2 - 2** would be worth 300 points. Three-of-a-kind 2's is 200 plus the 1 worth 100 makes 300. In this case the 3 is not worth any points.
