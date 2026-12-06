import { Pressable, StyleSheet, View } from 'react-native';

import { DieValue } from '../game/scoring';

const PIPS: Record<DieValue, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

interface Props {
  value: DieValue;
  held: boolean;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}

export function Die({ value, held, selected, disabled, onPress }: Props) {
  const state = held ? 'set aside' : selected ? 'selected' : 'not selected';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Die showing ${value}, ${state}`}
      accessibilityState={{ selected, disabled: disabled || held }}
      disabled={disabled || held}
      onPress={onPress}
      style={({ pressed }) => [
        styles.die,
        selected && styles.selected,
        held && styles.held,
        pressed && styles.pressed,
      ]}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <View key={i} style={styles.cell}>
          {PIPS[value].includes(i) && <View style={[styles.pip, held && styles.heldPip]} />}
        </View>
      ))}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  die: {
    width: 58,
    height: 58,
    padding: 6,
    borderRadius: 12,
    backgroundColor: '#fdfaf3',
    borderWidth: 3,
    borderColor: 'transparent',
    flexDirection: 'row',
    flexWrap: 'wrap',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  selected: {
    borderColor: '#f5c542',
    transform: [{ translateY: -6 }],
  },
  held: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.8,
  },
  cell: {
    width: '33.33%',
    height: '33.33%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pip: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#1d1d1f',
  },
  heldPip: {
    backgroundColor: '#555',
  },
});
