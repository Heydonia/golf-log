import { StyleSheet, View, type ViewProps } from 'react-native';

import { Text } from '@/components/Themed';
import { appTypography, useAppTheme } from '@/src/theme';

type Props = ViewProps & {
  title: string;
  subtitle?: string;
};

export function SectionHeader(props: Props) {
  const { title, subtitle, style, ...rest } = props;
  const t = useAppTheme();

  return (
    <View style={[{ marginTop: t.space5, marginBottom: t.space3 }, style]} {...rest}>
      <Text style={[styles.title, { color: t.text }]}>{title}</Text>
      {subtitle ? (
        <Text style={[styles.sub, { color: t.textMuted }]}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { ...appTypography.sectionTitle },
  sub: { ...appTypography.meta, marginTop: 5, lineHeight: 18 },
});
