import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { Text, View } from '@/components/Themed';
import { useAppTheme } from '@/src/theme';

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
            backgroundColor: t.surface,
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
  wrap: { marginBottom: 14 },
  label: { marginBottom: 6, fontSize: 14, fontWeight: '600' },
  input: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
  },
  error: { marginTop: 6, fontSize: 13 },
});
