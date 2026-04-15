import { Stack } from 'expo-router';

export default function RoundsStackLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'History' }} />
      <Stack.Screen name="[roundId]" options={{ title: 'Round' }} />
      <Stack.Screen name="new" options={{ title: 'Log round', presentation: 'modal' }} />
    </Stack>
  );
}
