import { bestSelection, isFarkle, maxScore, scoreSelection } from './scoring';

describe('scoreSelection', () => {
  it.each([
    [[1], 100],
    [[5], 50],
    [[1, 5], 150],
    [[1, 1], 200],
    [[2, 2, 2], 200],
    [[6, 6, 6], 600],
    [[1, 1, 1], 1000],
    [[4, 4, 4, 4], 800],
    [[4, 4, 4, 4, 4], 1600],
    [[1, 1, 1, 1], 2000],
    [[1, 1, 1, 1, 1], 4000],
    [[2, 2, 2, 1], 300],
    [[3, 3, 3, 6, 6], 900],
    [[1, 1, 1, 4, 4], 1400],
    [[5, 5, 5, 1, 1], 700],
    [[2, 2, 2, 5, 5], 700],
    [[1, 2, 3, 4], 250],
    [[3, 4, 5, 6], 250],
    [[2, 3, 4, 5, 1], 500],
    [[6, 5, 4, 3, 2], 500],
    [[1, 2, 3, 4, 1], 350],
    [[2, 3, 4, 5, 5], 300],
  ])('scores %j as %d', (dice, expected) => {
    expect(scoreSelection(dice)).toBe(expected);
  });

  it.each([[[]], [[2]], [[1, 3]], [[2, 2]], [[2, 2, 2, 3]], [[1, 2, 3]]])(
    'returns 0 when %j contains a non-scoring die',
    (dice) => {
      expect(scoreSelection(dice)).toBe(0);
    },
  );
});

describe('bestSelection / maxScore', () => {
  it('matches the README example 1-3-2-2-2 = 300', () => {
    expect(maxScore([1, 3, 2, 2, 2])).toBe(300);
    expect(bestSelection([1, 3, 2, 2, 2]).sort()).toEqual([0, 2, 3, 4]);
  });

  it('finds a large straight', () => {
    expect(maxScore([4, 2, 5, 3, 6])).toBe(500);
  });

  it('detects farkles', () => {
    expect(isFarkle([2, 3, 4, 6, 6])).toBe(true);
    expect(isFarkle([2, 3, 4, 6, 5])).toBe(false);
    expect(isFarkle([])).toBe(true);
  });
});
