import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/Themed';
import { useAppTheme } from '@/src/theme';

type Props = {
  label: string;
  value: string;
  hint?: string;
};

export function KpiStat(props: Props) {
  const t = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: t.primaryMuted,
          borderColor: t.border,
          borderRadius: t.radiusMd,
          padding: t.space4,
        },
      ]}>
      <Text style={[styles.label, { color: t.textMuted }]}>{props.label}</Text>
      <Text style={[styles.value, { color: t.text }]}>{props.value}</Text>
      {props.hint ? <Text style={[styles.hint, { color: t.textMuted }]}>{props.hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '45%',
    borderWidth: 1,
    marginBottom: 10,
  },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 4 },
  value: { fontSize: 22, fontWeight: '800' },
  hint: { marginTop: 4, fontSize: 12 },
});
