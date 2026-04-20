import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';

import { Text } from '@/components/Themed';
import { Card } from '@/src/components/ui/Card';
import { CourseSearchModal } from '@/src/components/ui/CourseSearchModal';
import { FadeIn } from '@/src/components/ui/FadeIn';
import { ListEmpty } from '@/src/components/ui/ListEmpty';
import { Screen } from '@/src/components/ui/Screen';
import { SectionHeader } from '@/src/components/ui/SectionHeader';
import { appTypography, fontFamily, useAppTheme } from '@/src/theme';
import type { AppTokens } from '@/src/theme';
import type { HoleAverage } from '@/src/domain/models';
import { listCourses } from '@/src/repositories/coursesRepo';
import {
  getCourseIdWithMostRounds,
  getLastPlayedCourseId,
} from '@/src/repositories/roundsRepo';
import { getCourseSummary, getHoleAverages } from '@/src/repositories/statsRepo';

function StatRow(props: {
  label: string;
  value: string;
  hint?: string;
  showDivider: boolean;
  /** First row under a card title: no extra top padding. */
  isFirst?: boolean;
  t: AppTokens;
}) {
  const isFirst = props.isFirst ?? false;
  return (
    <View
      style={[
        {
          paddingTop: isFirst ? 0 : props.t.space3,
          paddingBottom: props.t.space3,
        },
        props.showDivider && { borderBottomWidth: 1, borderBottomColor: props.t.divider },
      ]}>
      <View style={styles.statRowMain}>
        <Text style={[styles.statLabel, { color: props.t.textSecondary }]}>{props.label}</Text>
        <Text style={[styles.statValue, { color: props.t.text }]}>{props.value}</Text>
      </View>
      {props.hint ? (
        <Text style={[styles.statHint, { color: props.t.textMuted }]}>{props.hint}</Text>
      ) : null}
    </View>
  );
}

function HoleAverageRow(props: { h: HoleAverage; t: AppTokens }) {
  const { h, t } = props;
  const gir = h.girPct != null ? `${h.girPct}%` : '—';
  const fir = h.parAtPlay === 3 ? '—' : h.firPct != null ? `${h.firPct}%` : '—';
  const putts = h.avgPutts != null ? String(h.avgPutts) : '—';

  return (
    <View
      style={[
        styles.holeCard,
        { borderColor: t.divider, backgroundColor: t.surface, borderRadius: t.radiusMd },
      ]}>
      <View style={styles.holePrimary}>
        <Text style={[styles.holePrimaryLeft, { color: t.text }]}>
          Hole {h.holeNumber}
          <Text style={{ color: t.textSecondary, fontWeight: '600' }}> · Par {h.parAtPlay}</Text>
        </Text>
        <Text style={[styles.holeStrokes, { color: t.text }]}>{h.avgStrokes}</Text>
      </View>
      <View style={styles.holeMiniRow}>
        <View style={styles.holeMiniCol}>
          <Text style={[styles.holeMiniLabel, { color: t.textMuted }]}>GIR</Text>
          <Text style={[styles.holeMiniValue, { color: t.textSecondary }]}>{gir}</Text>
        </View>
        <View style={styles.holeMiniCol}>
          <Text style={[styles.holeMiniLabel, { color: t.textMuted }]}>FIR</Text>
          <Text style={[styles.holeMiniValue, { color: t.textSecondary }]}>{fir}</Text>
        </View>
        <View style={styles.holeMiniCol}>
          <Text style={[styles.holeMiniLabel, { color: t.textMuted }]}>Putts</Text>
          <Text style={[styles.holeMiniValue, { color: t.textSecondary }]}>{putts}</Text>
        </View>
      </View>
    </View>
  );
}

export default function StatsScreen() {
  const t = useAppTheme();
  const coursesQuery = useQuery({
    queryKey: ['courses'],
    queryFn: () => listCourses(),
  });

  const lastPlayedQuery = useQuery({
    queryKey: ['statsDefault', 'lastPlayed'],
    queryFn: () => getLastPlayedCourseId(),
    enabled: (coursesQuery.data?.length ?? 0) > 0,
  });

  const mostRoundsQuery = useQuery({
    queryKey: ['statsDefault', 'mostRounds'],
    queryFn: () => getCourseIdWithMostRounds(),
    enabled: (coursesQuery.data?.length ?? 0) > 0,
  });

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const resolvedDefaultId = useMemo(() => {
    const list = coursesQuery.data ?? [];
    if (!list.length) return null;
    if (lastPlayedQuery.isPending || mostRoundsQuery.isPending) return null;

    const last = lastPlayedQuery.data;
    if (last && list.some((c) => c.id === last)) return last;

    const most = mostRoundsQuery.data;
    if (most && list.some((c) => c.id === most)) return most;

    return list[0].id;
  }, [
    coursesQuery.data,
    lastPlayedQuery.data,
    lastPlayedQuery.isPending,
    mostRoundsQuery.data,
    mostRoundsQuery.isPending,
  ]);

  useEffect(() => {
    const list = coursesQuery.data;
    if (!list?.length) {
      setSelectedId(null);
      return;
    }
    setSelectedId((prev) => {
      if (prev && list.some((c) => c.id === prev)) return prev;
      if (resolvedDefaultId == null) return prev;
      return resolvedDefaultId;
    });
  }, [coursesQuery.data, resolvedDefaultId]);

  const selectedCourseName = useMemo(() => {
    const list = coursesQuery.data ?? [];
    const c = list.find((x) => x.id === selectedId);
    return c?.name ?? '—';
  }, [coursesQuery.data, selectedId]);

  const summaryQuery = useQuery({
    queryKey: ['stats', selectedId],
    queryFn: () => getCourseSummary(selectedId!),
    enabled: !!selectedId,
  });

  const holesQuery = useQuery({
    queryKey: ['stats', selectedId, 'holes'],
    queryFn: () => getHoleAverages(selectedId!),
    enabled: !!selectedId,
  });

  const s = summaryQuery.data;

  const statsRefreshing =
    coursesQuery.isFetching ||
    lastPlayedQuery.isFetching ||
    mostRoundsQuery.isFetching ||
    summaryQuery.isFetching ||
    holesQuery.isFetching;

  const onStatsRefresh = () =>
    Promise.all([
      coursesQuery.refetch(),
      lastPlayedQuery.refetch(),
      mostRoundsQuery.refetch(),
      summaryQuery.refetch(),
      holesQuery.refetch(),
    ]).then(() => undefined);

  return (
    <Screen scroll refreshing={statsRefreshing} onRefresh={onStatsRefresh}>
      <SectionHeader
        title="Pick a course"
        subtitle="Choose a course to view performance trends."
        style={{ marginTop: 0 }}
      />
      {coursesQuery.isLoading ? (
        <ListEmpty title="Loading…" />
      ) : (coursesQuery.data ?? []).length === 0 ? (
        <ListEmpty
          title="No courses"
          subtitle="Add a course to see stats."
          icon={<FontAwesome name="map-o" size={40} color={t.textMuted} />}
        />
      ) : (
        <>
          <Text style={[styles.fieldLabel, { color: t.textSecondary }]}>Course</Text>
          <Pressable
            onPress={() => setPickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Change course for stats">
            <Card elevated style={[styles.courseRow, { borderColor: t.border, padding: 12 }]}>
              <Text style={[styles.courseName, { color: t.text }]} numberOfLines={2}>
                {selectedCourseName}
              </Text>
              <FontAwesome name="chevron-down" size={16} color={t.textSecondary} />
            </Card>
          </Pressable>
        </>
      )}

      <CourseSearchModal
        visible={pickerOpen}
        selectedCourseId={selectedId}
        onClose={() => setPickerOpen(false)}
        onSelect={(id) => {
          if (id) setSelectedId(id);
        }}
      />

      {!selectedId || !s ? null : s.roundsPlayed === 0 ? (
        <ListEmpty
          title="No rounds on this course"
          subtitle="Log a round to populate stats."
          icon={<FontAwesome name="bar-chart" size={40} color={t.textMuted} />}
        />
      ) : (
        <FadeIn>
          <Card style={{ borderColor: t.border, marginBottom: t.space3 }}>
            <Text style={[styles.cardTitle, { color: t.text, marginBottom: t.space2 }]}>Scoring</Text>
            <StatRow
              t={t}
              isFirst
              showDivider
              label="Rounds"
              value={String(s.roundsPlayed)}
            />
            <StatRow
              t={t}
              showDivider
              label="Avg gross"
              value={s.avgGross != null ? String(s.avgGross) : '—'}
              hint="Per 18/9 as played"
            />
            <StatRow
              t={t}
              showDivider={s.avgFront9 != null || s.avgBack9 != null}
              label="Course record"
              value={s.bestGross != null ? String(s.bestGross) : '—'}
            />
            {(s.avgFront9 != null || s.avgBack9 != null) && (
              <>
                <StatRow
                  t={t}
                  showDivider
                  label="Avg front 9"
                  value={s.avgFront9 != null ? String(s.avgFront9) : '—'}
                  hint="18-hole rounds only"
                />
                <StatRow
                  t={t}
                  showDivider={false}
                  label="Avg back 9"
                  value={s.avgBack9 != null ? String(s.avgBack9) : '—'}
                  hint="18-hole rounds only"
                />
              </>
            )}
          </Card>

          <Card style={{ borderColor: t.border, marginBottom: t.space3 }}>
            <Text style={[styles.cardTitle, { color: t.text, marginBottom: t.space2 }]}>
              Ball striking
            </Text>
            <StatRow
              t={t}
              isFirst
              showDivider
              label="GIR"
              value={s.girPct != null ? `${s.girPct}%` : '—'}
              hint="Holes with GIR logged"
            />
            <StatRow
              t={t}
              showDivider
              label="FIR"
              value={s.firPct != null ? `${s.firPct}%` : '—'}
              hint="Par 4/5, fairway tracked"
            />
            <StatRow
              t={t}
              showDivider={false}
              label="Avg putts / hole"
              value={s.avgPuttsPerHole != null ? String(s.avgPuttsPerHole) : '—'}
              hint="Holes with putts logged"
            />
          </Card>

          <SectionHeader
            title="Per hole"
            subtitle="Avg strokes plus GIR, FIR, and putts when logged. Par from your most recent round on each hole. Scores-only rounds count toward strokes only."
            style={{ marginTop: t.space3 }}
          />
          {(holesQuery.data ?? []).map((h) => (
            <HoleAverageRow key={`${h.holeNumber}-${h.parAtPlay}`} h={h} t={t} />
          ))}
        </FadeIn>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fieldLabel: { ...appTypography.meta, marginBottom: 6 },
  courseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  courseName: { ...appTypography.bodyStrong, flex: 1 },
  cardTitle: { ...appTypography.sectionTitle },
  statRowMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  statLabel: {
    ...appTypography.meta,
    flex: 1,
    paddingRight: 8,
  },
  statValue: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 17,
    lineHeight: 22,
    textAlign: 'right',
    flexShrink: 0,
  },
  statHint: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 6,
  },
  holeCard: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
    borderWidth: 1,
  },
  holePrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 8,
  },
  holePrimaryLeft: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 15,
    lineHeight: 20,
    flex: 1,
  },
  holeStrokes: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 18,
    lineHeight: 22,
  },
  holeMiniRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  holeMiniCol: {
    flex: 1,
    minWidth: 0,
  },
  holeMiniLabel: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    lineHeight: 14,
    marginBottom: 2,
    letterSpacing: 0.3,
  },
  holeMiniValue: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 14,
    lineHeight: 18,
  },
});
