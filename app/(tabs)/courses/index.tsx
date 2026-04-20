import { useQuery } from '@tanstack/react-query';
import { Link, useRouter } from 'expo-router';
import { useLayoutEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useNavigation } from '@react-navigation/native';

import { Text, View } from '@/components/Themed';
import { Card } from '@/src/components/ui/Card';
import { ListEmpty } from '@/src/components/ui/ListEmpty';
import { Screen } from '@/src/components/ui/Screen';
import { useAppTheme } from '@/src/theme';
import { listCourses } from '@/src/repositories/coursesRepo';

export default function CoursesListScreen() {
  const navigation = useNavigation();
  const router = useRouter();
  const t = useAppTheme();
  const tint = t.primary;
  const [q, setQ] = useState('');

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={() => router.push('/courses/new')}
          accessibilityRole="button"
          accessibilityLabel="Add new course"
          style={{ paddingHorizontal: 14, paddingVertical: 6 }}>
          <FontAwesome name="plus" size={22} color={tint} />
        </Pressable>
      ),
    });
  }, [navigation, router, tint]);

  const query = useQuery({
    queryKey: ['courses', { q }],
    queryFn: () => listCourses(q.trim() || undefined),
  });

  const data = useMemo(() => query.data ?? [], [query.data]);

  return (
    <>
      <Screen>
        <Card style={styles.searchCard}>
          <TextInput
            placeholder="Search courses"
            placeholderTextColor={t.textMuted}
            value={q}
            onChangeText={setQ}
            style={[
              styles.search,
              {
                borderColor: t.border,
                color: t.text,
                backgroundColor: t.canvasElevated,
                borderRadius: t.radiusMd,
              },
            ]}
          />
        </Card>
        <FlatList
          style={{ flex: 1, backgroundColor: t.canvas }}
          contentContainerStyle={{ paddingBottom: t.space4, gap: 14 }}
          data={data}
          keyExtractor={(item) => item.id}
          refreshing={query.isFetching}
          onRefresh={() => query.refetch()}
          ListEmptyComponent={
            query.isLoading ? (
              <ListEmpty title="Loading…" />
            ) : (
              <ListEmpty
                title="No courses yet"
                subtitle="Add a course once, then reuse it every round."
              />
            )
          }
          renderItem={({ item }) => (
            <Link href={`/courses/${item.id}`} asChild>
              <Pressable style={styles.rowPressable} accessibilityRole="button">
                <Card style={[styles.row, { borderColor: t.border, borderRadius: t.radiusMd }]}>
                  <View style={{ flex: 1, backgroundColor: 'transparent' }}>
                    <Text style={[styles.name, { color: t.text }]}>{item.name}</Text>
                    {item.notes ? (
                      <Text style={[styles.notes, { color: t.textSecondary }]} numberOfLines={1}>
                        {item.notes}
                      </Text>
                    ) : null}
                  </View>
                  <FontAwesome name="chevron-right" size={16} color={t.textSecondary} />
                </Card>
              </Pressable>
            </Link>
          )}
        />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  searchCard: { marginBottom: 12, padding: 10 },
  search: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 16,
  },
  rowPressable: { marginBottom: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    gap: 10,
  },
  name: { fontSize: 16, fontWeight: '700' },
  notes: { marginTop: 4, fontSize: 13, fontWeight: '500' },
});
