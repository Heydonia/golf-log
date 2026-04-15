import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { Text, View } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

type Props = TextInputProps & {
  label: string;
  error?: string | null;
};

export function TextField(props: Props) {
  const { label, error, style, ...rest } = props;
  const scheme = useColorScheme() ?? 'light';
  const border = scheme === 'dark' ? '#444' : '#ccc';
  const color = Colors[scheme].text;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={scheme === 'dark' ? '#888' : '#999'}
        style={[styles.input, { borderColor: border, color }, style]}
        {...rest}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  label: { marginBottom: 6, fontSize: 14, fontWeight: '600', opacity: 0.85 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
  },
  error: { marginTop: 6, color: '#c1121f', fontSize: 13 },
});
