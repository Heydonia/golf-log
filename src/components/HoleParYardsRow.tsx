import { StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/Themed';
import { useAppTheme } from '@/src/theme';

type Props = {
  holeNumber: number;
  par: string;
  yards: string;
  onChangePar: (v: string) => void;
  onChangeYards: (v: string) => void;
};

export function HoleParYardsRow(props: Props) {
  const t = useAppTheme();

  return (
    <View style={styles.row}>
      <Text style={[styles.hole, { color: t.text }]}>#{props.holeNumber}</Text>
      <TextInput
        keyboardType="number-pad"
        accessibilityLabel={`Par for hole ${props.holeNumber}`}
        value={props.par}
        onChangeText={props.onChangePar}
        style={[
          styles.input,
          {
            borderColor: t.border,
            color: t.text,
            backgroundColor: t.surface,
            borderRadius: t.radiusSm,
          },
        ]}
      />
      <TextInput
        keyboardType="number-pad"
        accessibilityLabel={`Yards for hole ${props.holeNumber}, optional`}
        placeholder="—"
        placeholderTextColor={t.textMuted}
        value={props.yards}
        onChangeText={props.onChangeYards}
        style={[
          styles.inputWide,
          {
            borderColor: t.border,
            color: t.text,
            backgroundColor: t.surface,
            borderRadius: t.radiusSm,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8 },
  hole: { width: 36, fontWeight: '700' },
  input: {
    width: 52,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    textAlign: 'center',
    fontSize: 16,
  },
  inputWide: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    fontSize: 16,
  },
});
