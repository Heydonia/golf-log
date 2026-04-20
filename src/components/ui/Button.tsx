import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/Themed';
import { appTypography, useAppTheme } from '@/src/theme';

type Props = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
};

export function Button(props: Props) {
  const t = useAppTheme();
  const bg =
    props.variant === 'danger'
      ? t.danger
      : props.variant === 'secondary'
        ? t.surfaceMuted
        : t.primary;
  const color =
    props.variant === 'secondary'
      ? t.text
      : props.variant === 'danger'
        ? t.dangerText
        : t.textInverse;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel ?? props.title}
      disabled={props.disabled || props.loading}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bg,
          borderRadius: t.radiusMd,
          opacity: pressed ? 0.88 : 1,
          borderWidth: props.variant === 'secondary' ? 1 : 0,
          borderColor: props.variant === 'secondary' ? t.border : 'transparent',
        },
        (props.disabled || props.loading) && styles.disabled,
      ]}>
      {props.loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <Text style={[styles.label, { color }]}>{props.title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  label: { ...appTypography.buttonLabel },
  disabled: { opacity: 0.45 },
});
