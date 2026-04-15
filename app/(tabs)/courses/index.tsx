import { useQuery } from '@tanstack/react-query';
import { Link, useRouter } from 'expo-router';
import { useLayoutEffect, useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, StyleSheet, TextInput } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useNavigation } from '@react-navigation/native';

import { Text, View } from '@/components/Themed';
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
        <TextInput
          placeholder="Search courses"
          placeholderTextColor={t.textMuted}
          value={q}
          onChangeText={setQ}
          style={[
            styles.search,
            {
              borderColor: t.borderStrong,
              color: t.text,
              backgroundColor: t.canvasElevated,
              borderRadius: t.radiusMd,
            },
          ]}
        />
        <FlatList
          style={{ flex: 1, backgroundColor: t.canvas }}
          contentContainerStyle={{ paddingBottom: t.space4 }}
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
                  <Text style={[styles.name, { color: t.text }]}>{item.name}</Text>
                  {item.notes ? (
                    <Text style={[styles.notes, { color: t.textSecondary }]} numberOfLines={1}>
                      {item.notes}
                    </Text>
                  ) : null}
                </View>
                <FontAwesome name="chevron-right" size={16} color={t.textSecondary} />
              </Pressable>
            </Link>
          )}
        />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  search: {
    borderWidth: 2,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 12,
    fontSize: 16,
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
  notes: { marginTop: 5, fontSize: 14, fontWeight: '500' },
});
