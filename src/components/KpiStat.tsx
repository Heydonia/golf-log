import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/Themed';
import { appTypography, fontFamily, useAppTheme } from '@/src/theme';

type Props = {
  label: string;
  value: string;
  hint?: string;
  /** Tighter padding and type; allows three-across on Stats. */
  compact?: boolean;
  /** Use under compact when a single KPI should span the row (e.g. putts). */
  fullWidth?: boolean;
};

export function KpiStat(props: Props) {
  const t = useAppTheme();
  const compact = props.compact ?? false;
  const fullWidth = props.fullWidth ?? false;
  const padding = compact ? t.space3 : t.space4;

  return (
    <View
      style={[
        styles.card,
        compact && !fullWidth && styles.cardCompactCell,
        fullWidth && styles.cardFullWidth,
        {
          marginBottom: compact ? t.space2 : t.space3,
          backgroundColor: t.primaryMuted,
          borderColor: t.border,
          borderRadius: t.radiusMd,
          padding,
        },
      ]}>
      <Text
        style={[styles.label, compact && styles.labelCompact, { color: t.textMuted }]}
        numberOfLines={compact ? 2 : undefined}>
        {props.label}
      </Text>
      <Text style={[styles.value, compact && styles.valueCompact, { color: t.text }]}>{props.value}</Text>
      {props.hint ? (
        <Text
          style={[styles.hint, compact && styles.hintCompact, { color: t.textMuted }]}
          numberOfLines={compact ? 2 : undefined}>
          {props.hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '45%',
    borderWidth: 1,
  },
  cardCompactCell: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: '31%',
    minHeight: 0,
  },
  cardFullWidth: {
    alignSelf: 'stretch',
    width: '100%',
    minWidth: '100%',
    flexBasis: '100%',
    flexGrow: 0,
  },
  label: { ...appTypography.meta, marginBottom: 4 },
  labelCompact: {
    fontSize: 12,
    lineHeight: 15,
    marginBottom: 2,
    fontFamily: fontFamily.bodyMedium,
  },
  value: { ...appTypography.kpiValue },
  valueCompact: {
    fontSize: 17,
    lineHeight: 22,
    fontFamily: fontFamily.bodyExtraBold,
  },
  hint: { ...appTypography.meta, marginTop: 4, fontSize: 12 },
  hintCompact: {
    fontSize: 11,
    lineHeight: 14,
    marginTop: 2,
    fontFamily: fontFamily.bodyMedium,
  },
});
