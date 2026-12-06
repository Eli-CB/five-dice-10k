import {
  canBank,
  canRoll,
  diceToRoll,
  GameState,
  initialState,
  reducer,
  selectionScore,
  TARGET_SCORE,
} from './engine';
import { DieValue } from './scoring';

const roll = (state: GameState, values: DieValue[]) => reducer(state, { type: 'roll', values });
const toggle = (state: GameState, ...indices: number[]) =>
  indices.reduce((s, index) => reducer(s, { type: 'toggle', index }), state);
const bank = (state: GameState) => reducer(state, { type: 'bank' });

describe('game engine', () => {
  it('starts a turn by rolling five dice', () => {
    const state = roll(initialState(), [1, 2, 3, 3, 6]);
    expect(state.phase).toBe('rolling');
    expect(state.dice.map((d) => d.value)).toEqual([1, 2, 3, 3, 6]);
    expect(state.rolls).toBe(1);
    expect(canBank(state)).toBe(false);
  });

  it('only allows rolling again after selecting scoring dice', () => {
    let state = roll(initialState(), [1, 2, 3, 3, 6]);
    expect(canRoll(state)).toBe(false);
    state = toggle(state, 1);
    expect(selectionScore(state)).toBe(0);
    expect(canRoll(state)).toBe(false);
    state = toggle(state, 1, 0);
    expect(selectionScore(state)).toBe(100);
    expect(diceToRoll(state)).toBe(4);
  });

  it('keeps set-aside dice and rolls only the rest', () => {
    let state = toggle(roll(initialState(), [1, 2, 3, 3, 6]), 0);
    state = roll(state, [5, 4, 4, 2]);
    expect(state.dice.map((d) => d.value)).toEqual([1, 5, 4, 4, 2]);
    expect(state.dice[0].held).toBe(true);
    expect(state.turnScore).toBe(100);
    expect(reducer(state, { type: 'toggle', index: 0 })).toBe(state);
  });

  it('banks the turn score into the total', () => {
    let state = toggle(roll(initialState(), [1, 2, 3, 3, 6]), 0);
    state = toggle(roll(state, [5, 4, 4, 2]), 1);
    state = bank(state);
    expect(state.phase).toBe('banked');
    expect(state.totalScore).toBe(150);
    expect(state.turns).toBe(1);
    expect(diceToRoll(state)).toBe(5);
  });

  it('loses the turn score on a farkle', () => {
    let state = toggle(roll(initialState(), [1, 2, 3, 3, 6]), 0);
    state = roll(state, [2, 3, 4, 6]);
    expect(state.phase).toBe('farkled');
    expect(state.turnScore).toBe(0);
    expect(state.lostPoints).toBe(100);
    expect(state.turns).toBe(1);
    expect(roll(state, [5, 2, 2, 3, 4]).phase).toBe('rolling');
  });

  it('rerolls all five dice after hot dice', () => {
    let state = toggle(roll(initialState(), [2, 3, 4, 5, 6]), 0, 1, 2, 3, 4);
    expect(diceToRoll(state)).toBe(5);
    state = roll(state, [1, 2, 2, 3, 4]);
    expect(state.turnScore).toBe(500);
    expect(state.dice.every((d) => !d.held)).toBe(true);
  });

  it('wins at exactly the target score', () => {
    let state: GameState = { ...initialState(), totalScore: TARGET_SCORE - 100, phase: 'banked' };
    state = bank(toggle(roll(state, [1, 2, 3, 3, 6]), 0));
    expect(state.phase).toBe('won');
    expect(state.totalScore).toBe(TARGET_SCORE);
    expect(canRoll(state)).toBe(false);
  });

  it('busts when going over the target score', () => {
    let state: GameState = { ...initialState(), totalScore: TARGET_SCORE - 50, phase: 'banked' };
    state = bank(toggle(roll(state, [1, 2, 3, 3, 6]), 0));
    expect(state.phase).toBe('busted');
    expect(state.totalScore).toBe(TARGET_SCORE - 50);
    expect(state.lostPoints).toBe(100);
  });

  it('resets on new game', () => {
    const state = reducer(roll(initialState(), [1, 1, 1, 2, 3]), { type: 'newGame' });
    expect(state).toEqual(initialState());
  });
});
