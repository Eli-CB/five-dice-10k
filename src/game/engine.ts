import { DieValue, isFarkle, scoreSelection } from './scoring';

export const TARGET_SCORE = 10000;
export const DICE_COUNT = 5;

export type Phase = 'start' | 'rolling' | 'farkled' | 'banked' | 'busted' | 'won';

export interface Die {
  value: DieValue;
  /** Set aside earlier this turn; cannot be rerolled or reselected. */
  held: boolean;
  /** Picked from the current roll to set aside. */
  selected: boolean;
}

export interface GameState {
  phase: Phase;
  dice: Die[];
  /** Points from dice already set aside this turn (excludes the current selection). */
  turnScore: number;
  totalScore: number;
  turns: number;
  rolls: number;
  /** Points lost when the last turn ended in a farkle or bust. */
  lostPoints: number;
}

export type Action =
  | { type: 'roll'; values: DieValue[] }
  | { type: 'toggle'; index: number }
  | { type: 'bank' }
  | { type: 'newGame' };

export function initialState(): GameState {
  return {
    phase: 'start',
    dice: [],
    turnScore: 0,
    totalScore: 0,
    turns: 0,
    rolls: 0,
    lostPoints: 0,
  };
}

export function selectedValues(state: GameState): DieValue[] {
  return state.dice.filter((d) => d.selected).map((d) => d.value);
}

export function selectionScore(state: GameState): number {
  return scoreSelection(selectedValues(state));
}

export function isTurnOver(state: GameState): boolean {
  return state.phase !== 'rolling';
}

export function canRoll(state: GameState): boolean {
  if (state.phase === 'won') return false;
  return isTurnOver(state) || selectionScore(state) > 0;
}

export function canBank(state: GameState): boolean {
  return state.phase === 'rolling' && selectionScore(state) > 0;
}

/** Dice that the next roll will throw. */
export function diceToRoll(state: GameState): number {
  if (isTurnOver(state)) return DICE_COUNT;
  const remaining = state.dice.filter((d) => !d.held && !d.selected).length;
  return remaining === 0 ? DICE_COUNT : remaining;
}

export function randomValues(count = DICE_COUNT, random = Math.random): DieValue[] {
  return Array.from({ length: count }, () => (Math.floor(random() * 6) + 1) as DieValue);
}

function roll(state: GameState, values: DieValue[]): GameState {
  if (!canRoll(state)) return state;

  const newTurn = isTurnOver(state);
  const turnScore = newTurn ? 0 : state.turnScore + selectionScore(state);
  let kept: Die[] = newTurn
    ? []
    : state.dice.map((d) => ({ ...d, held: d.held || d.selected, selected: false }));
  // Hot dice: every die scored, so the player rolls all five again.
  if (kept.every((d) => d.held)) kept = [];

  let next = 0;
  const dice: Die[] = Array.from({ length: DICE_COUNT }, (_, i) =>
    kept[i]?.held ? kept[i] : { value: values[next++], held: false, selected: false },
  );
  const rolled = { ...state, dice, rolls: state.rolls + 1, lostPoints: 0 };

  if (isFarkle(dice.filter((d) => !d.held).map((d) => d.value))) {
    return { ...rolled, phase: 'farkled', turnScore: 0, turns: state.turns + 1, lostPoints: turnScore };
  }
  return { ...rolled, phase: 'rolling', turnScore };
}

function bank(state: GameState): GameState {
  if (!canBank(state)) return state;
  const turnTotal = state.turnScore + selectionScore(state);
  const totalScore = state.totalScore + turnTotal;
  const dice = state.dice.map((d) => ({ ...d, held: d.held || d.selected, selected: false }));
  const turns = state.turns + 1;

  if (totalScore > TARGET_SCORE) {
    return { ...state, dice, phase: 'busted', turnScore: 0, turns, lostPoints: turnTotal };
  }
  return {
    ...state,
    dice,
    phase: totalScore === TARGET_SCORE ? 'won' : 'banked',
    turnScore: 0,
    totalScore,
    turns,
    lostPoints: 0,
  };
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'roll':
      return roll(state, action.values);
    case 'toggle': {
      const die = state.dice[action.index];
      if (state.phase !== 'rolling' || !die || die.held) return state;
      const dice = state.dice.map((d, i) => (i === action.index ? { ...d, selected: !d.selected } : d));
      return { ...state, dice };
    }
    case 'bank':
      return bank(state);
    case 'newGame':
      return initialState();
  }
}
