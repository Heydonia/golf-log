import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/Themed';

type Props = {
  label: string;
  value: string;
  hint?: string;
};

export function KpiStat(props: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{props.label}</Text>
      <Text style={styles.value}>{props.value}</Text>
      {props.hint ? <Text style={styles.hint}>{props.hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '45%',
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#2d6a4f14',
    marginBottom: 10,
  },
  label: { fontSize: 13, opacity: 0.75, marginBottom: 4 },
  value: { fontSize: 22, fontWeight: '800' },
  hint: { marginTop: 4, fontSize: 12, opacity: 0.65 },
});
