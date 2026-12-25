# Five Dice 10,000 
[Demo Link](https://five-dice-10k.vercel.app/ "Five Dice 10,000 Demo")

A push-your-luck dice game in a matchbox. There are two ways to play:

- **A run** is a roguelike: carry five dice through three acts, fight your way past 21 creatures and eight rival dice, stick labels on your box that bend the rules, and try to put out Queen Six and her 10,000 health.
- **The classic game** has similar rules to [Farkle](https://en.wikipedia.org/wiki/Farkle "Farkle Wikipedia")
 or [Dice 10,000](https://en.wikipedia.org/wiki/Dice_10000 "Dice 10,000 Wikipedia"), only played with 5 dice and a steal roll rule. Play solo, or with up to 4 players: each opponent can be one of eight bots or a person sharing the same phone.

The run and the game in progress and all your records are saved in the browser.

## Running the Application

In order to run the application locally, please follow the following instructions:

1. `git clone` the repository
2. `cd` into the `five-dice-10k` directory
3. run `npm install`
4. run `npm start`
5. wait for your browser to open or nagivate to `localhost:3000`

Run the tests with `npm test`.

# A Run
### Fighting:
Roll your dice and keep at least one that scores. Then bank, or roll the dice you have left.

- Banking hits the enemy for **Points × Heat**. Points come from the usual combinations (see *Scoring* below), Heat starts at 1 and goes up by 0.5 every time you roll on. Four or five of a kind, a full house and dice in a row add more Heat.
- Every die you didn't roll again **blocks 2 damage**, so stopping early is safer.
- A roll with nothing to keep is a **bust**: no hit and no block.
- The enemy always shows its next move, and most have a rule of their own.
- Finish an enemy with **exactly** the health it has left for extra coins.

### Getting Stronger:
| | |
| --- | --- |
| **Ink and carving** | Change single faces of your dice: Gold pays coins, Ember adds Heat, Iron blocks, Wild counts as any number, and so on |
| **Dice** | Swap one of yours for a special one, such as the Odd die (1-1-3-3-5-5) |
| **Levels** | Make a combination worth more for the rest of the run |
| **Labels** | Up to five, each with a rule that always works. There are 53 |
| **Matches** | Up to three, used once each |

You choose your way along a map with fights, tough fights (the bots and their friends, who guard labels), shops, fireplaces, label boxes and odd events, and a boss at the end of each act. After Queen Six you can keep going against tougher enemies for as long as you last.

There are five boxes to start with, four of which have to be unlocked, and eight strengths of wind that make a run harder. The daily run gives everybody the same dice, map and box.

On a keyboard: 1 to 5 pick dice, B banks, and R or space rolls.

### How It Is Built:
Everything is in `src/run`. The rules are plain functions without React, and all chance comes from a seed stored in the run, so a run can be replayed exactly.

| File | What is in it |
| --- | --- |
| `run.js` | The reducer for a whole run |
| `fight.js`, `scoring.js` | Turns, and what dice are worth |
| `labels.js`, `matches.js`, `dice.js`, `enemies.js`, `events.js`, `boxes.js` | The contents. Add to these to add to the game; pictures are in `view/LabelArt.js` and `view/EnemyArt.js` |
| `map.js`, `offers.js`, `records.js` | Maps, shops and rewards, and what is saved |
| `autoplay.testutil.js` | A player for tests and for tuning. It wins roughly 25% to 40% of runs without wind, depending on the box |
| `view/` | The screens. Each step of a fight is written down as a "beat", which `usePlayback.js` plays back one after the other |

# The Classic Game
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
