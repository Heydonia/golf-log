import { StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

type Props = {
  holeNumber: number;
  par: string;
  yards: string;
  onChangePar: (v: string) => void;
  onChangeYards: (v: string) => void;
};

export function HoleParYardsRow(props: Props) {
  const scheme = useColorScheme() ?? 'light';
  const border = scheme === 'dark' ? '#444' : '#ddd';
  const color = Colors[scheme].text;

  return (
    <View style={styles.row}>
      <Text style={styles.hole}>#{props.holeNumber}</Text>
      <TextInput
        keyboardType="number-pad"
        accessibilityLabel={`Par for hole ${props.holeNumber}`}
        value={props.par}
        onChangeText={props.onChangePar}
        style={[styles.input, { borderColor: border, color }]}
      />
      <TextInput
        keyboardType="number-pad"
        accessibilityLabel={`Yards for hole ${props.holeNumber}, optional`}
        placeholder="—"
        placeholderTextColor={scheme === 'dark' ? '#666' : '#aaa'}
        value={props.yards}
        onChangeText={props.onChangeYards}
        style={[styles.inputWide, { borderColor: border, color }]}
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
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 8,
    textAlign: 'center',
    fontSize: 16,
  },
  inputWide: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 8,
    fontSize: 16,
  },
});
