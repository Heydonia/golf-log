/**
 * Learn more about Light and Dark modes:
 * https://docs.expo.io/guides/color-schemes/
 */

import { StyleSheet, Text as DefaultText, View as DefaultView, type TextStyle } from 'react-native';

import Colors from '@/constants/Colors';
import { useColorScheme } from './useColorScheme';
import { appTypography } from '@/src/theme/typography';

type ThemeProps = {
  lightColor?: string;
  darkColor?: string;
};

export type TextProps = ThemeProps & DefaultText['props'];
export type ViewProps = ThemeProps & DefaultView['props'];

export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof Colors.light & keyof typeof Colors.dark
) {
  const theme = useColorScheme() ?? 'light';
  const colorFromProps = props[theme];

  if (colorFromProps) {
    return colorFromProps;
  } else {
    return Colors[theme][colorName];
  }
}

export function Text(props: TextProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  const hasExplicitColor =
    flat != null &&
    typeof flat === 'object' &&
    'color' in flat &&
    flat.color !== undefined &&
    flat.color !== null;

  // Apply default text color only when callers did not set one (avoids dark body text
  // overriding intentional colors on tinted surfaces, e.g. home CTA on primary).
  return (
    <DefaultText
      style={[appTypography.body, style, !hasExplicitColor ? { color } : null]}
      {...otherProps}
    />
  );
}

export function View(props: ViewProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, 'background');

  return <DefaultView style={[{ backgroundColor }, style]} {...otherProps} />;
}
