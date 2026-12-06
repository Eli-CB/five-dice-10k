import { StatusBar } from 'expo-status-bar';
import { useReducer, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Die } from './src/components/Die';
import {
  canBank,
  canRoll,
  DICE_COUNT,
  diceToRoll,
  GameState,
  initialState,
  randomValues,
  reducer,
  selectionScore,
  TARGET_SCORE,
} from './src/game/engine';
import { bestSelection } from './src/game/scoring';

const fmt = (n: number) => n.toLocaleString('en-US');

function statusMessage(state: GameState): string {
  const selected = selectionScore(state);
  switch (state.phase) {
    case 'start':
      return `Roll to start. Reach exactly ${fmt(TARGET_SCORE)} in as few turns as possible.`;
    case 'rolling':
      if (state.dice.every((d) => d.held || d.selected) && selected > 0) {
        return 'Hot dice! Roll all five again or bank.';
      }
      if (selected > 0) return `Selection scores ${fmt(selected)}. Roll on or bank.`;
      if (state.dice.some((d) => d.selected)) return 'Every selected die must score.';
      return 'Tap scoring dice to set them aside.';
    case 'farkled':
      return state.lostPoints > 0
        ? `Farkle! No scoring dice, ${fmt(state.lostPoints)} points lost.`
        : 'Farkle! No scoring dice.';
    case 'banked':
      return `Banked! ${fmt(TARGET_SCORE - state.totalScore)} to go.`;
    case 'busted':
      return `Bust! ${fmt(state.lostPoints)} would take you past ${fmt(TARGET_SCORE)}.`;
    case 'won':
      return `You hit ${fmt(TARGET_SCORE)} in ${state.turns} ${state.turns === 1 ? 'turn' : 'turns'}!`;
  }
}

function Button({
  label,
  onPress,
  disabled,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'secondary' && styles.buttonSecondary,
        disabled && styles.buttonDisabled,
        pressed && styles.buttonPressed,
      ]}
    >
      <Text style={[styles.buttonText, variant === 'secondary' && styles.buttonTextSecondary]}>
        {label}
      </Text>
    </Pressable>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Rules() {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.rules}>
      <Pressable accessibilityRole="button" onPress={() => setOpen(!open)}>
        <Text style={styles.rulesToggle}>{open ? 'Hide rules ▴' : 'How to play ▾'}</Text>
      </Pressable>
      {open && (
        <Text style={styles.rulesText}>
          {`Reach exactly ${fmt(TARGET_SCORE)} points in as few turns as possible.

Each roll, set aside at least one scoring die, then roll the rest or bank your turn score. If a roll has no scoring dice (a farkle), the turn ends and its points are lost. Score with all five dice and you can roll all five again. Banking past ${fmt(TARGET_SCORE)} is a bust: the turn's points are lost.

Scoring
• 1 = 100, 5 = 50
• Three of a kind = face × 100 (three 1s = 1,000)
• Four of a kind = double three of a kind; five = double again
• Full house = three of a kind + pair face × 100
• Small straight (4 in a row) = 250
• Large straight (5 in a row) = 500`}
        </Text>
      )}
    </View>
  );
}

export function Game() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const selected = selectionScore(state);
  const turnTotal = state.turnScore + selected;
  const progress = Math.min(state.totalScore / TARGET_SCORE, 1);

  const pickBest = () => {
    const free = state.dice.map((d, i) => ({ d, i })).filter(({ d }) => !d.held);
    const best = new Set(bestSelection(free.map(({ d }) => d.value)).map((j) => free[j].i));
    state.dice.forEach((d, i) => {
      if (!d.held && d.selected !== best.has(i)) dispatch({ type: 'toggle', index: i });
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title} accessibilityRole="header">
        Five Dice 10,000
      </Text>

      <View style={styles.stats}>
        <Stat label="Total" value={fmt(state.totalScore)} />
        <Stat label="This turn" value={fmt(turnTotal)} />
        <Stat label="Turns" value={String(state.turns)} />
        <Stat label="Rolls" value={String(state.rolls)} />
      </View>
      <View
        style={styles.progressTrack}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={TARGET_SCORE}
        aria-valuenow={state.totalScore}
      >
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      <View style={styles.table}>
        {state.dice.length === 0 ? (
          Array.from({ length: DICE_COUNT }, (_, i) => <View key={i} style={styles.blankDie} />)
        ) : (
          state.dice.map((die, i) => (
            <Die
              key={i}
              {...die}
              disabled={state.phase !== 'rolling'}
              onPress={() => dispatch({ type: 'toggle', index: i })}
            />
          ))
        )}
      </View>

      <Text style={[styles.status, styles[`status_${state.phase}`]]} accessibilityLiveRegion="polite">
        {statusMessage(state)}
      </Text>

      <View style={styles.actions}>
        {state.phase === 'won' ? (
          <Button label="Play again" onPress={() => dispatch({ type: 'newGame' })} />
        ) : (
          <>
            <Button
              label={`Roll ${diceToRoll(state)} ${diceToRoll(state) === 1 ? 'die' : 'dice'}`}
              disabled={!canRoll(state)}
              onPress={() => dispatch({ type: 'roll', values: randomValues(diceToRoll(state)) })}
            />
            <Button
              label={canBank(state) ? `Bank ${fmt(turnTotal)}` : 'Bank'}
              disabled={!canBank(state)}
              onPress={() => dispatch({ type: 'bank' })}
            />
          </>
        )}
      </View>
      <View style={styles.actions}>
        <Button
          label="Pick best"
          variant="secondary"
          disabled={state.phase !== 'rolling'}
          onPress={pickBest}
        />
        <Button label="New game" variant="secondary" onPress={() => dispatch({ type: 'newGame' })} />
      </View>

      <Rules />
    </ScrollView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="light" />
        <Game />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0f3d2e' },
  content: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    padding: 20,
    gap: 16,
  },
  title: { color: '#fdfaf3', fontSize: 30, fontWeight: '800', textAlign: 'center' },
  stats: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { alignItems: 'center', flex: 1 },
  statValue: { color: '#fdfaf3', fontSize: 22, fontWeight: '700' },
  statLabel: { color: '#a8c7b8', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: '#0a2b20', overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#f5c542' },
  table: {
    minHeight: 110,
    borderRadius: 16,
    backgroundColor: '#14523d',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    padding: 16,
  },
  blankDie: { width: 58, height: 58, borderRadius: 12, backgroundColor: '#fdfaf3', opacity: 0.15 },
  status: { color: '#fdfaf3', fontSize: 16, textAlign: 'center', minHeight: 44 },
  status_start: {},
  status_rolling: {},
  status_banked: { color: '#8ee6b0' },
  status_farkled: { color: '#ff8a80' },
  status_busted: { color: '#ff8a80' },
  status_won: { color: '#f5c542', fontWeight: '800', fontSize: 20 },
  actions: { flexDirection: 'row', gap: 12 },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f5c542',
    alignItems: 'center',
  },
  buttonSecondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#a8c7b8' },
  buttonDisabled: { opacity: 0.4 },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: '#1d1d1f', fontSize: 17, fontWeight: '700' },
  buttonTextSecondary: { color: '#fdfaf3' },
  rules: { marginTop: 8, gap: 8 },
  rulesToggle: { color: '#a8c7b8', fontSize: 15, textAlign: 'center' },
  rulesText: { color: '#d7e6de', fontSize: 14, lineHeight: 21 },
});
