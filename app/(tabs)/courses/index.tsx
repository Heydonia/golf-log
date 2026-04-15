import { useQuery } from '@tanstack/react-query';
import { Link, Stack, useRouter } from 'expo-router';
import { useLayoutEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useNavigation } from '@react-navigation/native';

import { Text, View } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { ListEmpty } from '@/src/components/ui/ListEmpty';
import { Screen } from '@/src/components/ui/Screen';
import { listCourses } from '@/src/repositories/coursesRepo';

export default function CoursesListScreen() {
  const navigation = useNavigation();
  const router = useRouter();
  const scheme = useColorScheme() ?? 'light';
  const tint = Colors[scheme].tint;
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
          placeholderTextColor={scheme === 'dark' ? '#888' : '#999'}
          value={q}
          onChangeText={setQ}
          style={[
            styles.search,
            { borderColor: scheme === 'dark' ? '#444' : '#ccc', color: Colors[scheme].text },
          ]}
        />
        <FlatList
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
              <Pressable style={styles.row} accessibilityRole="button">
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  {item.notes ? <Text style={styles.notes} numberOfLines={1}>{item.notes}</Text> : null}
                </View>
                <FontAwesome name="chevron-right" size={14} color={tint} />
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
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#8884',
  },
  name: { fontSize: 17, fontWeight: '600' },
  notes: { marginTop: 4, fontSize: 13, opacity: 0.7 },
});
