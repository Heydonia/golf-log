import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useNavigation } from '@react-navigation/native';
import { Swipeable } from 'react-native-gesture-handler';

import { Text } from '@/components/Themed';
import { Card } from '@/src/components/ui/Card';
import { CourseSearchModal } from '@/src/components/ui/CourseSearchModal';
import { FadeIn } from '@/src/components/ui/FadeIn';
import { ListEmpty } from '@/src/components/ui/ListEmpty';
import { Screen } from '@/src/components/ui/Screen';
import type { AppTokens } from '@/src/theme';
import { appTypography, fontFamily, useAppTheme } from '@/src/theme';
import { formatDateLabel } from '@/src/utils/date';
import type { RoundListItem } from '@/src/domain/models';
import { listCourses } from '@/src/repositories/coursesRepo';
import { deleteRound, listRounds } from '@/src/repositories/roundsRepo';

type DatePreset = 'all' | 'last30' | 'thisYear';

function RoundHistoryRow(props: {
  item: RoundListItem;
  t: AppTokens;
  deletePending: boolean;
  onOpen: (id: string) => void;
  onDeletePress: (item: RoundListItem) => void;
}) {
  const swipeRef = useRef<Swipeable>(null);
  const { item, t, deletePending, onOpen, onDeletePress } = props;

  return (
    <Swipeable
      ref={swipeRef}
      friction={2}
      overshootRight={false}
      enabled={!deletePending}
      renderRightActions={() => (
        <View style={[styles.deleteStrip, { backgroundColor: t.danger }]}>
          <Pressable
            style={styles.deleteStripInner}
            onPress={() => {
              swipeRef.current?.close();
              onDeletePress(item);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Delete round at ${item.courseName}`}>
            <FontAwesome name="trash" size={20} color={t.dangerText} />
          </Pressable>
        </View>
      )}>
      <Pressable
        onPress={() => onOpen(item.id)}
        disabled={deletePending}
        style={({ pressed }) => [styles.rowPressable, { opacity: pressed ? 0.88 : 1 }]}
        accessibilityRole="button">
        <Card style={[styles.row, { borderColor: t.border, borderRadius: t.radiusMd }]}>
          <View style={{ flex: 1, backgroundColor: 'transparent' }}>
            <Text style={[styles.name, { color: t.text }]}>{item.courseName}</Text>
            <Text style={[styles.meta, { color: t.textSecondary }]}>
              {formatDateLabel(item.playedAt)} · {item.teeSetName}
            </Text>
          </View>
          <Text style={[styles.score, { color: t.text }]}>
            {item.gross}
            <Text style={[styles.par, { color: t.textSecondary }]}> / {item.parTotal}</Text>
          </Text>
        </Card>
      </Pressable>
    </Swipeable>
  );
}

export default function RoundHistoryScreen() {
  const navigation = useNavigation();
  const router = useRouter();
  const qc = useQueryClient();
  const t = useAppTheme();
  const tint = t.primary;
  const [filterCourseId, setFilterCourseId] = useState<string | undefined>(undefined);
  const [coursePickerOpen, setCoursePickerOpen] = useState(false);
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const last30FromPlayedAt = useMemo(() => Date.now() - 30 * 24 * 60 * 60 * 1000, []);
  const fromPlayedAt =
    datePreset === 'last30'
      ? last30FromPlayedAt
      : datePreset === 'thisYear'
        ? new Date(new Date().getFullYear(), 0, 1).getTime()
        : undefined;
  const toPlayedAt = undefined;

  const coursesQuery = useQuery({
    queryKey: ['courses'],
    queryFn: () => listCourses(),
  });

  const roundsQuery = useQuery({
    queryKey: ['rounds', { courseId: filterCourseId, fromPlayedAt, toPlayedAt }],
    queryFn: () => listRounds({ courseId: filterCourseId, fromPlayedAt, toPlayedAt }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteRound(id),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['rounds'] }),
        qc.invalidateQueries({ queryKey: ['stats'] }),
        qc.invalidateQueries({ queryKey: ['home', 'scoreAverages'] }),
        qc.invalidateQueries({ queryKey: ['round'] }),
        qc.invalidateQueries({ queryKey: ['roundEdit'] }),
      ]);
    },
    onError: (e: Error) => Alert.alert('Delete failed', e.message),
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

  const listRefreshing = roundsQuery.isFetching || coursesQuery.isFetching;
  const onListRefresh = () =>
    Promise.all([roundsQuery.refetch(), coursesQuery.refetch()]).then(() => undefined);

  const courseFilterLabel = useMemo(() => {
    if (!filterCourseId) return 'All courses';
    const c = (coursesQuery.data ?? []).find((x) => x.id === filterCourseId);
    return c?.name ?? 'All courses';
  }, [coursesQuery.data, filterCourseId]);

  const confirmDeleteRound = (item: RoundListItem) => {
    Alert.alert(
      'Delete this round?',
      `${item.courseName}\n${formatDateLabel(item.playedAt)}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteMut.mutate(item.id),
        },
      ],
    );
  };

  return (
    <>
      <Screen>
        <FadeIn>
          <Text style={[styles.fieldLabel, { color: t.textSecondary }]}>Course</Text>
          <Pressable
            onPress={() => setCoursePickerOpen(true)}
            style={({ pressed }) => [{ opacity: pressed ? 0.88 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel="Change course filter">
            <Card elevated style={[styles.courseRow, { borderColor: t.border, padding: t.space3 }]}>
              <Text style={[styles.courseName, { color: t.text }]} numberOfLines={2}>
                {courseFilterLabel}
              </Text>
              <FontAwesome name="chevron-down" size={16} color={t.textSecondary} />
            </Card>
          </Pressable>

          <CourseSearchModal
            visible={coursePickerOpen}
            showAllOption
            title="Filter by course"
            selectedCourseId={filterCourseId ?? null}
            onClose={() => setCoursePickerOpen(false)}
            onSelect={(id) => setFilterCourseId(id ?? undefined)}
          />

          <View style={styles.chips}>
            <Pressable
              onPress={() => setDatePreset('all')}
              style={[
                styles.chip,
                {
                  borderColor: datePreset === 'all' ? t.primary : t.border,
                  backgroundColor: datePreset === 'all' ? t.primary : t.canvasElevated,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: datePreset === 'all' }}>
              <Text
                style={
                  datePreset === 'all'
                    ? [styles.chipLabelSelected, { color: t.textInverse }]
                    : [styles.chipLabel, { color: t.text }]
                }>
                Any date
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setDatePreset('last30')}
              style={[
                styles.chip,
                {
                  borderColor: datePreset === 'last30' ? t.primary : t.border,
                  backgroundColor: datePreset === 'last30' ? t.primary : t.canvasElevated,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: datePreset === 'last30' }}>
              <Text
                style={
                  datePreset === 'last30'
                    ? [styles.chipLabelSelected, { color: t.textInverse }]
                    : [styles.chipLabel, { color: t.text }]
                }>
                Last 30 days
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setDatePreset('thisYear')}
              style={[
                styles.chip,
                {
                  borderColor: datePreset === 'thisYear' ? t.primary : t.border,
                  backgroundColor: datePreset === 'thisYear' ? t.primary : t.canvasElevated,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: datePreset === 'thisYear' }}>
              <Text
                style={
                  datePreset === 'thisYear'
                    ? [styles.chipLabelSelected, { color: t.textInverse }]
                    : [styles.chipLabel, { color: t.text }]
                }>
                This year
              </Text>
            </Pressable>
          </View>
        </FadeIn>

        <FlatList
          style={{ flex: 1, backgroundColor: t.canvas }}
          contentContainerStyle={{ paddingBottom: t.space4, gap: t.space4 }}
          data={data}
          keyExtractor={(item) => item.id}
          refreshing={listRefreshing}
          onRefresh={onListRefresh}
          ListEmptyComponent={
            roundsQuery.isLoading ? (
              <ListEmpty title="Loading…" />
            ) : (
              <ListEmpty
                title="No rounds"
                subtitle="Tap + to log your first round."
                icon={<FontAwesome name="history" size={40} color={t.textMuted} />}
              />
            )
          }
          renderItem={({ item }) => (
            <RoundHistoryRow
              item={item}
              t={t}
              deletePending={deleteMut.isPending}
              onOpen={(id) => router.push(`/rounds/${id}`)}
              onDeletePress={confirmDeleteRound}
            />
          )}
        />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  fieldLabel: { ...appTypography.meta, marginBottom: 6 },
  courseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  courseName: { ...appTypography.bodyStrong, flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 22,
    borderWidth: 1,
    maxWidth: '100%',
  },
  chipLabel: { ...appTypography.meta },
  chipLabelSelected: { ...appTypography.meta, fontFamily: fontFamily.bodyBold },
  rowPressable: { marginBottom: 0 },
  deleteStrip: {
    justifyContent: 'center',
    width: 76,
    marginBottom: 0,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  deleteStripInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 72,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
  },
  name: { ...appTypography.bodyStrong },
  meta: { ...appTypography.meta, marginTop: 3 },
  score: { ...appTypography.kpiValue, fontSize: 20 },
  par: { ...appTypography.body, fontFamily: fontFamily.bodySemiBold, fontSize: 14 },
});
