import { Stack } from 'expo-router';

import { useAppTheme } from '@/src/theme';

export default function StatsStackLayout() {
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
      <Stack.Screen name="index" options={{ title: 'Stats' }} />
    </Stack>
  );
}
