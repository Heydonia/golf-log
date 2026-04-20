import { type ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { Text, View } from '@/components/Themed';
import { appTypography, useAppTheme } from '@/src/theme';

type Props = {
  title: string;
  subtitle?: string;
  /** Optional icon above the title (keep muted / outline style at call site). */
  icon?: ReactNode;
};

export function ListEmpty(props: Props) {
  const t = useAppTheme();
  return (
    <View style={[styles.box, { paddingVertical: t.space6, paddingHorizontal: t.space4 }]}>
      {props.icon ? <View style={{ marginBottom: t.space3 }}>{props.icon}</View> : null}
      <Text style={[appTypography.titleMd, { color: t.text, textAlign: 'center' }]}>{props.title}</Text>
      {props.subtitle ? (
        <Text
          style={[
            appTypography.body,
            { color: t.textMuted, textAlign: 'center', marginTop: t.space3, lineHeight: 22 },
          ]}>
          {props.subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center' },
});
