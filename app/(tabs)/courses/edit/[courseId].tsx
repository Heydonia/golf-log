import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { Text } from '@/components/Themed';
import { Button } from '@/src/components/ui/Button';
import { Screen } from '@/src/components/ui/Screen';
import { TextField } from '@/src/components/ui/TextField';
import { useAppTheme } from '@/src/theme';
import { MAX_COURSE_NAME_LENGTH } from '@/src/constants/limits';
import { getCourse, updateCourse } from '@/src/repositories/coursesRepo';

export default function EditCourseScreen() {
  const t = useAppTheme();
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');

  const courseQuery = useQuery({
    queryKey: ['course', courseId],
    queryFn: () => getCourse(courseId!),
    enabled: !!courseId,
  });

  useEffect(() => {
    const c = courseQuery.data;
    if (c) {
      setName(c.name);
      setNotes(c.notes ?? '');
    }
  }, [courseQuery.data]);

  const save = useMutation({
    mutationFn: async () => {
      const n = name.trim();
      if (!n) throw new Error('Course name is required');
      if (n.length > MAX_COURSE_NAME_LENGTH) throw new Error(`Name max ${MAX_COURSE_NAME_LENGTH} characters`);
      await updateCourse(courseId!, { name: n, notes: notes.trim() ? notes.trim() : null });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['courses'] });
      await qc.invalidateQueries({ queryKey: ['course', courseId] });
      router.back();
    },
    onError: (e: Error) => Alert.alert('Could not save', e.message),
  });

  if (!courseId) {
    return null;
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Edit course' }} />
      <Screen scroll>
        {courseQuery.isLoading ? (
          <Text style={{ color: t.textMuted }}>Loading…</Text>
        ) : !courseQuery.data ? (
          <Text style={{ color: t.textMuted }}>Course not found.</Text>
        ) : (
          <>
            <TextField label="Course name" value={name} onChangeText={setName} />
            <TextField label="Notes (optional)" value={notes} onChangeText={setNotes} multiline />
            <Button title="Save changes" loading={save.isPending} onPress={() => save.mutate()} />
          </>
        )}
      </Screen>
    </>
  );
}

