import { Stack } from 'expo-router';

import { useAppTheme } from '@/src/theme';

export default function RoundsStackLayout() {
  const t = useAppTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: t.canvas },
        headerTintColor: t.text,
        headerTitleStyle: { fontWeight: '600', color: t.text },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: t.canvas },
      }}>
      <Stack.Screen name="index" options={{ title: 'History' }} />
      <Stack.Screen name="[roundId]" options={{ title: 'Round' }} />
      <Stack.Screen name="edit/[roundId]" options={{ title: 'Edit round' }} />
      <Stack.Screen name="new" options={{ title: 'Log round', presentation: 'modal' }} />
    </Stack>
  );
}
