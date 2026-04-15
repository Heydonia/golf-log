import { type PropsWithChildren } from 'react';
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';

import { useAppTheme } from '@/src/theme';

type Props = PropsWithChildren<
  ViewProps & {
    elevated?: boolean;
  }
>;

export function Card(props: Props) {
  const { elevated, style, children, ...rest } = props;
  const t = useAppTheme();

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: t.surface,
          borderColor: t.border,
          borderRadius: t.radiusMd,
          padding: t.space4,
        },
        elevated &&
          Platform.select({
            ios: {
              shadowColor: t.shadowColor,
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 1,
              shadowRadius: 8,
            },
            android: { elevation: 4 },
            default: {},
          }),
        style,
      ]}
      {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
  },
});
