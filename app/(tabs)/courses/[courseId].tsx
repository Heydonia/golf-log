import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useLayoutEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useNavigation } from '@react-navigation/native';

import { Text, View } from '@/components/Themed';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Screen } from '@/src/components/ui/Screen';
import { TextField } from '@/src/components/ui/TextField';
import { MAX_TEE_SET_NAME_LENGTH } from '@/src/constants/limits';
import { useAppTheme } from '@/src/theme';
import {
  countRoundsForCourse,
  deleteCourse,
  getCourse,
} from '@/src/repositories/coursesRepo';
import { createTeeSetWithDefaultHoles, listTeeSetsForCourse } from '@/src/repositories/teeSetsRepo';

export default function CourseDetailScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const router = useRouter();
  const navigation = useNavigation();
  const theme = useAppTheme();
  const tint = theme.primary;
  const qc = useQueryClient();

  const [newTeeName, setNewTeeName] = useState('');
  const [holeCount, setHoleCount] = useState<9 | 18>(9);

  const courseQuery = useQuery({
    queryKey: ['course', courseId],
    queryFn: () => getCourse(courseId!),
    enabled: !!courseId,
  });

  const teesQuery = useQuery({
    queryKey: ['teeSets', courseId],
    queryFn: () => listTeeSetsForCourse(courseId!),
    enabled: !!courseId,
  });

  useLayoutEffect(() => {
    const title = courseQuery.data?.name ?? 'Course';
    navigation.setOptions({
      title,
      headerRight: () => (
        <Pressable
          onPress={() => router.push(`/courses/edit/${courseId}`)}
          accessibilityRole="button"
          accessibilityLabel="Edit course"
          style={{ paddingHorizontal: 12 }}>
          <FontAwesome name="pencil" size={20} color={tint} />
        </Pressable>
      ),
    });
  }, [navigation, router, courseQuery.data?.name, courseId, tint]);

  const addTee = useMutation({
    mutationFn: async () => {
      const n = newTeeName.trim();
      if (!n) throw new Error('Tee set name is required');
      if (n.length > MAX_TEE_SET_NAME_LENGTH) throw new Error(`Name max ${MAX_TEE_SET_NAME_LENGTH} characters`);
      return createTeeSetWithDefaultHoles({ courseId: courseId!, name: n, holeCount });
    },
    onSuccess: async (tee) => {
      setNewTeeName('');
      await qc.invalidateQueries({ queryKey: ['teeSets', courseId] });
      router.push(`/courses/tee/${tee.id}`);
    },
    onError: (e: Error) => Alert.alert('Could not add tee set', e.message),
  });

  const removeCourse = useMutation({
    mutationFn: async () => {
      const n = await countRoundsForCourse(courseId!);
      if (n > 0) {
        throw new Error('Delete rounds for this course first.');
      }
      await deleteCourse(courseId!);
    },
    onSuccess: async () => {
      await qc.invalidateQueries();
      router.replace('/courses');
    },
    onError: (e: Error) => Alert.alert('Cannot delete', e.message),
  });

  const confirmDelete = () => {
    Alert.alert(
      'Delete course?',
      'This cannot be undone. Tee sets will be removed if no rounds reference them.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => removeCourse.mutate() },
      ],
    );
  };

  if (!courseId) return null;

  const c = courseQuery.data;

  return (
    <>
      <Stack.Screen options={{ title: c?.name ?? 'Course' }} />
      <Screen scroll>
        {!c ? (
          <Text style={{ color: theme.textMuted }}>
            {courseQuery.isLoading ? 'Loading…' : 'Course not found.'}
          </Text>
        ) : (
          <>
            {c.notes ? (
              <Card style={styles.notesCard}>
                <Text style={[styles.notes, { color: theme.textSecondary }]}>{c.notes}</Text>
              </Card>
            ) : null}

            <Text style={[styles.h2, { color: theme.text }]}>Tee sets</Text>
            {(teesQuery.data ?? []).map((tee) => (
              <Link key={tee.id} href={`/courses/tee/${tee.id}`} asChild>
                <Pressable
                  style={styles.teeRowPressable}
                  accessibilityRole="button">
                  <Card style={[styles.teeRow, { borderColor: theme.border, borderRadius: theme.radiusMd }]}>
                    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
                      <Text style={[styles.teeName, { color: theme.text }]}>{tee.name}</Text>
                      <Text style={[styles.teeMeta, { color: theme.textMuted }]}>{tee.holeCount} holes</Text>
                    </View>
                    <FontAwesome name="chevron-right" size={14} color={tint} />
                  </Card>
                </Pressable>
              </Link>
            ))}
            {teesQuery.data?.length === 0 ? (
              <Text style={[styles.hint, { color: theme.textMuted }]}>
                Add a tee set (e.g. White tees) and set par per hole.
              </Text>
            ) : null}

            <Text style={[styles.h2, { marginTop: 20, color: theme.text }]}>New tee set</Text>
            <Card style={styles.newTeeCard}>
              <TextField label="Tee name" value={newTeeName} onChangeText={setNewTeeName} placeholder="White" />
              <View style={styles.seg}>
                <Pressable
                  onPress={() => setHoleCount(9)}
                  style={[
                    styles.segBtn,
                    {
                      borderColor: holeCount === 9 ? theme.primary : theme.border,
                      backgroundColor: holeCount === 9 ? theme.primary : theme.canvasElevated,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: holeCount === 9 }}>
                  <Text
                    style={
                      holeCount === 9
                        ? { color: theme.textInverse, fontWeight: '700' as const }
                        : { color: theme.text }
                    }>
                    9 holes
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setHoleCount(18)}
                  style={[
                    styles.segBtn,
                    {
                      borderColor: holeCount === 18 ? theme.primary : theme.border,
                      backgroundColor: holeCount === 18 ? theme.primary : theme.canvasElevated,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: holeCount === 18 }}>
                  <Text
                    style={
                      holeCount === 18
                        ? { color: theme.textInverse, fontWeight: '700' as const }
                        : { color: theme.text }
                    }>
                    18 holes
                  </Text>
                </Pressable>
              </View>
              <Button title="Add tee set" loading={addTee.isPending} onPress={() => addTee.mutate()} />
            </Card>

            <View style={{ marginTop: 28 }}>
              <Button title="Delete course" variant="danger" onPress={confirmDelete} />
            </View>
          </>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  notesCard: { marginBottom: 12 },
  notes: { fontSize: 14 },
  h2: { fontSize: 17, fontWeight: '700', marginBottom: 8 },
  teeRowPressable: { marginBottom: 10 },
  teeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  teeName: { fontSize: 16, fontWeight: '600' },
  teeMeta: { fontSize: 13, marginTop: 2 },
  hint: { fontSize: 14, marginBottom: 8 },
  newTeeCard: { marginBottom: 6 },
  seg: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  segBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
});
