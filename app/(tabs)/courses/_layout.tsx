import { Stack } from 'expo-router';

import { useAppTheme } from '@/src/theme';

export default function CoursesStackLayout() {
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
      <Stack.Screen name="index" options={{ title: 'Courses' }} />
      <Stack.Screen name="new" options={{ title: 'New course' }} />
      <Stack.Screen name="[courseId]" options={{ title: 'Course' }} />
      <Stack.Screen name="edit/[courseId]" options={{ title: 'Edit course' }} />
      <Stack.Screen name="tee/[teeSetId]" options={{ title: 'Tee holes' }} />
    </Stack>
  );
}
