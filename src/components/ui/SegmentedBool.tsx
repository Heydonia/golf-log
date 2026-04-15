import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Themed';
import { useAppTheme } from '@/src/theme';

type Props = {
  label: string;
  value: 0 | 1 | null;
  onChange: (v: 0 | 1) => void;
  falseLabel?: string;
  trueLabel?: string;
  accessibilityHole?: number;
  accessibilitySuffix?: string;
  /** Use on narrow cards so GIR/FIR spans full width instead of competing with siblings. */
  fullWidth?: boolean;
};

export function SegmentedBool(props: Props) {
  const t = useAppTheme();
  const full = props.fullWidth === true;
  const falseL = props.falseLabel ?? 'No';
  const trueL = props.trueLabel ?? 'Yes';
  const hole = props.accessibilityHole;
  const suffix = props.accessibilitySuffix ?? '';

  const segment = (picked: boolean) => ({
    paddingVertical: t.space3,
    paddingHorizontal: full ? t.space4 : t.space3,
    borderRadius: t.radiusSm,
    borderWidth: 1,
    borderColor: picked ? t.accent : t.border,
    backgroundColor: picked ? t.primaryMuted : 'transparent',
    minWidth: full ? 72 : 52,
    flex: full ? 1 : undefined,
    alignItems: 'center' as const,
  });

  return (
    <View style={full ? styles.wrapFull : styles.wrap}>
      <Text style={[styles.label, { color: t.textMuted }]}>{props.label}</Text>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            hole != null ? `${props.label} ${falseL} hole ${hole} ${suffix}`.trim() : `${props.label} ${falseL}`
          }
          onPress={() => props.onChange(0)}
          style={({ pressed }) => [segment(props.value === 0), pressed && { opacity: 0.85 }]}>
          <Text style={[styles.segTxt, { color: t.text }]} numberOfLines={1}>
            {falseL}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            hole != null ? `${props.label} ${trueL} hole ${hole} ${suffix}`.trim() : `${props.label} ${trueL}`
          }
          onPress={() => props.onChange(1)}
          style={({ pressed }) => [segment(props.value === 1), pressed && { opacity: 0.85 }]}>
          <Text style={[styles.segTxt, { color: t.text }]} numberOfLines={1}>
            {trueL}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minWidth: 0 },
  wrapFull: { width: '100%', alignSelf: 'stretch' },
  label: { fontSize: 11, fontWeight: '700', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  row: { flexDirection: 'row', gap: 8, width: '100%' },
  segTxt: { fontSize: 14, fontWeight: '600' },
});
