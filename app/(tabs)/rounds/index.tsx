import { useQuery } from '@tanstack/react-query';
import { Link, Stack, useRouter } from 'expo-router';
import { useLayoutEffect, useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, StyleSheet } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useNavigation } from '@react-navigation/native';

import { Text, View } from '@/components/Themed';
import { ListEmpty } from '@/src/components/ui/ListEmpty';
import { Screen } from '@/src/components/ui/Screen';
import { useAppTheme } from '@/src/theme';
import { formatDateLabel } from '@/src/utils/date';
import { listCourses } from '@/src/repositories/coursesRepo';
import { listRounds } from '@/src/repositories/roundsRepo';

export default function RoundHistoryScreen() {
  const navigation = useNavigation();
  const router = useRouter();
  const t = useAppTheme();
  const tint = t.primary;
  const [filterCourseId, setFilterCourseId] = useState<string | undefined>(undefined);

  const coursesQuery = useQuery({
    queryKey: ['courses'],
    queryFn: () => listCourses(),
  });

  const roundsQuery = useQuery({
    queryKey: ['rounds', { courseId: filterCourseId }],
    queryFn: () => listRounds({ courseId: filterCourseId }),
  });

  useLayoutEffect(() => {
    if (!filterCourseId) return;
    const courses = coursesQuery.data ?? [];
    if (!courses.some((course) => course.id === filterCourseId)) {
      setFilterCourseId(undefined);
    }
  }, [coursesQuery.data, filterCourseId]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={() => router.push('/rounds/new')}
          accessibilityRole="button"
          accessibilityLabel="Log new round"
          style={{ paddingHorizontal: 14 }}>
          <FontAwesome name="plus" size={22} color={tint} />
        </Pressable>
      ),
    });
  }, [navigation, router, tint]);

  const data = useMemo(() => roundsQuery.data ?? [], [roundsQuery.data]);

  return (
    <>
      <Screen>
        <View style={styles.chips}>
          <Pressable
            onPress={() => setFilterCourseId(undefined)}
            style={[
              styles.chip,
              {
                borderColor: !filterCourseId ? t.primary : t.borderStrong,
                backgroundColor: !filterCourseId ? t.primary : t.canvasElevated,
              },
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: !filterCourseId }}>
            <Text style={!filterCourseId ? { color: t.textInverse, fontWeight: '700' } : { color: t.text }}>
              All
            </Text>
          </Pressable>
          {(coursesQuery.data ?? []).map((c) => (
            <Pressable
              key={c.id}
              onPress={() => setFilterCourseId(c.id)}
              style={[
                styles.chip,
                {
                  borderColor: filterCourseId === c.id ? t.primary : t.borderStrong,
                  backgroundColor: filterCourseId === c.id ? t.primary : t.canvasElevated,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: filterCourseId === c.id }}>
              <Text
                style={
                  filterCourseId === c.id
                    ? { color: t.textInverse, fontWeight: '700' }
                    : { color: t.text }
                }
                numberOfLines={1}>
                {c.name}
              </Text>
            </Pressable>
          ))}
        </View>

        <FlatList
          style={{ flex: 1, backgroundColor: t.canvas }}
          contentContainerStyle={{ paddingBottom: t.space4 }}
          data={data}
          keyExtractor={(item) => item.id}
          refreshing={roundsQuery.isFetching}
          onRefresh={() => roundsQuery.refetch()}
          ListEmptyComponent={
            roundsQuery.isLoading ? (
              <ListEmpty title="Loading…" />
            ) : (
              <ListEmpty title="No rounds" subtitle="Tap + to log your first round." />
            )
          }
          renderItem={({ item }) => (
            <Link href={`/rounds/${item.id}`} asChild>
              <Pressable
                style={[
                  styles.row,
                  {
                    borderColor: t.borderStrong,
                    backgroundColor: t.canvasElevated,
                    ...Platform.select({
                      ios: {
                        shadowColor: t.shadowColor,
                        shadowOffset: { width: 0, height: 3 },
                        shadowOpacity: 1,
                        shadowRadius: 7,
                      },
                      android: { elevation: 3 },
                      default: {},
                    }),
                  },
                ]}
                accessibilityRole="button">
                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, { color: t.text }]}>{item.courseName}</Text>
                  <Text style={[styles.meta, { color: t.textSecondary }]}>
                    {formatDateLabel(item.playedAt)} · {item.teeSetName}
                  </Text>
                </View>
                <Text style={[styles.score, { color: t.text }]}>
                  {item.gross}
                  <Text style={[styles.par, { color: t.textSecondary }]}> / {item.parTotal}</Text>
                </Text>
              </Pressable>
            </Link>
          )}
        />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: 2,
    maxWidth: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
    marginBottom: 14,
    borderWidth: 2,
    borderRadius: 14,
  },
  name: { fontSize: 18, fontWeight: '700' },
  meta: { fontSize: 14, marginTop: 4, fontWeight: '500' },
  score: { fontSize: 22, fontWeight: '800' },
  par: { fontSize: 16, fontWeight: '600' },
});
