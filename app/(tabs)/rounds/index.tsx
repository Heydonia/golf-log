import { useQuery } from '@tanstack/react-query';
import { Link, Stack, useRouter } from 'expo-router';
import { useLayoutEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useNavigation } from '@react-navigation/native';

import { Text, View } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { ListEmpty } from '@/src/components/ui/ListEmpty';
import { Screen } from '@/src/components/ui/Screen';
import { formatDateLabel } from '@/src/utils/date';
import { listCourses } from '@/src/repositories/coursesRepo';
import { listRounds } from '@/src/repositories/roundsRepo';

export default function RoundHistoryScreen() {
  const navigation = useNavigation();
  const router = useRouter();
  const scheme = useColorScheme() ?? 'light';
  const tint = Colors[scheme].tint;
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
            style={[styles.chip, !filterCourseId && styles.chipOn]}
            accessibilityRole="button"
            accessibilityState={{ selected: !filterCourseId }}>
            <Text style={!filterCourseId ? styles.chipOnText : undefined}>All</Text>
          </Pressable>
          {(coursesQuery.data ?? []).map((c) => (
            <Pressable
              key={c.id}
              onPress={() => setFilterCourseId(c.id)}
              style={[styles.chip, filterCourseId === c.id && styles.chipOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: filterCourseId === c.id }}>
              <Text style={filterCourseId === c.id ? styles.chipOnText : undefined} numberOfLines={1}>
                {c.name}
              </Text>
            </Pressable>
          ))}
        </View>

        <FlatList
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
              <Pressable style={styles.row} accessibilityRole="button">
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.courseName}</Text>
                  <Text style={styles.meta}>
                    {formatDateLabel(item.playedAt)} · {item.teeSetName}
                  </Text>
                </View>
                <Text style={styles.score}>
                  {item.gross}
                  <Text style={styles.par}> / {item.parTotal}</Text>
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
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#8885',
    maxWidth: '100%',
  },
  chipOn: { backgroundColor: '#2d6a4f', borderColor: '#2d6a4f' },
  chipOnText: { color: '#fff', fontWeight: '700' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#8884',
  },
  name: { fontSize: 16, fontWeight: '600' },
  meta: { fontSize: 13, opacity: 0.7, marginTop: 2 },
  score: { fontSize: 18, fontWeight: '800' },
  par: { fontSize: 14, fontWeight: '500', opacity: 0.75 },
});
