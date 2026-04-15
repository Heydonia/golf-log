import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

type Props = {
  holeNumber: number;
  par: number;
  strokes: string;
  onChangeStrokes: (v: string) => void;
  onIncrement: () => void;
  onDecrement: () => void;
};

export function ScoreEntryRow(props: Props) {
  const scheme = useColorScheme() ?? 'light';
  const border = scheme === 'dark' ? '#444' : '#ddd';
  const color = Colors[scheme].text;
  const diff =
    props.strokes === '' ? null : Number(props.strokes) - props.par;

  return (
    <View style={styles.row}>
      <View style={styles.left}>
        <Text style={styles.holeLabel}>#{props.holeNumber}</Text>
        <Text style={styles.par}>Par {props.par}</Text>
      </View>
      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease strokes hole ${props.holeNumber}`}
          onPress={props.onDecrement}
          style={({ pressed }) => [styles.step, pressed && styles.pressed]}>
          <Text style={styles.stepText}>−</Text>
        </Pressable>
        <TextInput
          keyboardType="number-pad"
          accessibilityLabel={`Strokes hole ${props.holeNumber}`}
          value={props.strokes}
          onChangeText={props.onChangeStrokes}
          style={[styles.input, { borderColor: border, color }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase strokes hole ${props.holeNumber}`}
          onPress={props.onIncrement}
          style={({ pressed }) => [styles.step, pressed && styles.pressed]}>
          <Text style={styles.stepText}>+</Text>
        </Pressable>
      </View>
      <Text style={styles.diff}>
        {diff === null || Number.isNaN(diff) ? '—' : diff > 0 ? `+${diff}` : `${diff}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#8884',
  },
  left: { width: 72 },
  holeLabel: { fontWeight: '700', fontSize: 16 },
  par: { fontSize: 12, opacity: 0.7, marginTop: 2 },
  controls: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  step: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#2d6a4f22',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  stepText: { fontSize: 22, fontWeight: '700', color: '#2d6a4f' },
  input: {
    minWidth: 52,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '600',
  },
  diff: { width: 44, textAlign: 'right', fontWeight: '600' },
});
