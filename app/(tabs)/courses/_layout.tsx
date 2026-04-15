import { Stack } from 'expo-router';

export default function CoursesStackLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Courses' }} />
      <Stack.Screen name="new" options={{ title: 'New course' }} />
      <Stack.Screen name="[courseId]" options={{ title: 'Course' }} />
      <Stack.Screen name="edit/[courseId]" options={{ title: 'Edit course' }} />
      <Stack.Screen name="tee/[teeSetId]" options={{ title: 'Tee holes' }} />
    </Stack>
  );
}
