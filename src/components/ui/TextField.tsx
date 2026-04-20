import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Text } from '@/components/Themed';
import { appTypography, fontFamily, useAppTheme } from '@/src/theme';

type Props = TextInputProps & {
  label: string;
  error?: string | null;
};

export function TextField(props: Props) {
  const { label, error, style, ...rest } = props;
  const t = useAppTheme();

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: t.textSecondary }]}>{label}</Text>
      <TextInput
        placeholderTextColor={t.textMuted}
        style={[
          styles.input,
          {
            borderColor: t.border,
            color: t.text,
            backgroundColor: t.canvasElevated,
            borderRadius: t.radiusMd,
          },
          style,
        ]}
        {...rest}
      />
      {error ? <Text style={[styles.error, { color: t.danger }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 12 },
  label: { ...appTypography.meta, marginBottom: 6 },
  input: {
    fontFamily: fontFamily.body,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 16,
  },
  error: { ...appTypography.meta, marginTop: 6 },
});
