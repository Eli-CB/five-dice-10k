import { fireEvent, render, screen } from '@testing-library/react-native';

import { Game } from './App';

describe('Game', () => {
  afterEach(() => jest.restoreAllMocks());

  it('rolls, selects a scoring die and banks it', async () => {
    // Math.random values map to dice faces 1, 2, 3, 3, 6.
    const faces = [0, 0.2, 0.4, 0.4, 0.9];
    let call = 0;
    jest.spyOn(Math, 'random').mockImplementation(() => faces[call++ % faces.length]);

    await render(<Game />);
    expect(screen.getByText(/Roll to start/)).toBeTruthy();

    await fireEvent.press(screen.getByText('Roll 5 dice'));
    expect(screen.getByText('Tap scoring dice to set them aside.')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Die showing 1, not selected'));
    expect(screen.getByText('Selection scores 100. Roll on or bank.')).toBeTruthy();

    await fireEvent.press(screen.getByText('Bank 100'));
    expect(screen.getByText('Banked! 9,900 to go.')).toBeTruthy();
  });
});
