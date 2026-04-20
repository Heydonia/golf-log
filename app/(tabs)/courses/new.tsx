import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';

import { Text } from '@/components/Themed';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Screen } from '@/src/components/ui/Screen';
import { TextField } from '@/src/components/ui/TextField';
import { useAppTheme } from '@/src/theme';
import { MAX_COURSE_NAME_LENGTH } from '@/src/constants/limits';
import { createCourse } from '@/src/repositories/coursesRepo';

export default function NewCourseScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const n = name.trim();
      if (!n) throw new Error('Course name is required');
      if (n.length > MAX_COURSE_NAME_LENGTH) throw new Error(`Name max ${MAX_COURSE_NAME_LENGTH} characters`);
      return createCourse({ name: n, notes: notes.trim() ? notes.trim() : null });
    },
    onSuccess: async (c) => {
      await qc.invalidateQueries({ queryKey: ['courses'] });
      router.replace(`/courses/${c.id}`);
    },
    onError: (e: Error) => {
      setError(e.message);
      Alert.alert('Could not save', e.message);
    },
  });

  return (
    <>
      <Stack.Screen options={{ title: 'New course' }} />
      <Screen scroll>
        <Card style={styles.formCard}>
          <TextField label="Course name" value={name} onChangeText={setName} autoFocus />
          <TextField
            label="Notes (optional)"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />
          {error ? <Text style={[styles.err, { color: t.danger }]}>{error}</Text> : null}
        </Card>
        <Button title="Save" loading={save.isPending} onPress={() => save.mutate()} />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  formCard: { marginBottom: 12 },
  err: { marginBottom: 12, fontSize: 14 },
});
