import { type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

/**
 * Subtle enter animation. Skips motion when reduce motion is enabled.
 */
export function FadeIn(props: PropsWithChildren) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) {
    return <View style={styles.stretch}>{props.children}</View>;
  }
  return (
    <Animated.View entering={FadeInDown.duration(260)} style={styles.stretch}>
      {props.children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stretch: { alignSelf: 'stretch' },
});
