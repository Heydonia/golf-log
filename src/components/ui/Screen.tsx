import { type PropsWithChildren } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { View } from '@/components/Themed';
import { useAppTheme } from '@/src/theme';

type Props = PropsWithChildren<{
  scroll?: boolean;
}>;

export function Screen(props: Props) {
  const t = useAppTheme();
  const scrollPad = {
    paddingHorizontal: t.space4,
    paddingTop: t.space2,
    paddingBottom: t.space6,
  };
  const fillPad = { flex: 1, paddingHorizontal: t.space4, paddingTop: t.space2 };

  if (props.scroll) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: t.canvas }]} edges={['left', 'right', 'bottom']}>
        <ScrollView
          style={{ backgroundColor: t.canvas }}
          contentContainerStyle={scrollPad}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag">
          {props.children}
        </ScrollView>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.canvas }]} edges={['left', 'right', 'bottom']}>
      <View style={fillPad}>{props.children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
});
