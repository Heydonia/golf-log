import { Stack } from 'expo-router';

export default function StatsStackLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Stats' }} />
    </Stack>
  );
}
