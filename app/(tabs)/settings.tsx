import { Stack } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Themed';
import { Screen } from '@/src/components/ui/Screen';
import { SectionHeader } from '@/src/components/ui/SectionHeader';
import { useAppTheme } from '@/src/theme';
import { type ColorSchemePreference, useColorSchemePreference } from '@/src/theme/ColorSchemeProvider';

const OPTIONS: { id: ColorSchemePreference; label: string; hint: string }[] = [
  { id: 'system', label: 'System', hint: 'Match iPhone appearance' },
  { id: 'light', label: 'Light', hint: 'Always light theme' },
  { id: 'dark', label: 'Dark', hint: 'Always dark theme' },
];

export default function SettingsScreen() {
  const t = useAppTheme();
  const { preference, setPreference } = useColorSchemePreference();

  return (
    <>
      <Stack.Screen options={{ title: 'Settings' }} />
      <Screen scroll>
        <SectionHeader
          title="Appearance"
          subtitle="Choose how Golf Log looks. System follows your iPhone light or dark setting."
          style={styles.header}
        />
        <View style={styles.row}>
          {OPTIONS.map((opt) => {
            const on = preference === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => void setPreference(opt.id)}
                style={[
                  styles.chip,
                  {
                    borderColor: on ? t.primary : t.border,
                    backgroundColor: on ? t.primary : t.canvasElevated,
                    ...Platform.select({
                      ios: {
                        shadowColor: t.shadowColor,
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 1,
                        shadowRadius: 6,
                      },
                      android: { elevation: 2 },
                      default: {},
                    }),
                  },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}>
                <Text
                  style={
                    on
                      ? { color: t.textInverse, fontWeight: '700' as const, fontSize: 15 }
                      : { color: t.text, fontWeight: '600' as const, fontSize: 15 }
                  }>
                  {opt.label}
                </Text>
                <Text
                  style={
                    on
                      ? { color: t.textInverse, opacity: 0.85, fontSize: 11, marginTop: 4 }
                      : { color: t.textMuted, fontSize: 11, marginTop: 4 }
                  }>
                  {opt.hint}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: 0 },
  row: { gap: 10 },
  chip: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
});
