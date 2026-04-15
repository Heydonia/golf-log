import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Themed';
import { KpiStat } from '@/src/components/KpiStat';
import { ListEmpty } from '@/src/components/ui/ListEmpty';
import { Screen } from '@/src/components/ui/Screen';
import { SectionHeader } from '@/src/components/ui/SectionHeader';
import { useAppTheme } from '@/src/theme';
import { listCourses } from '@/src/repositories/coursesRepo';
import { getCourseSummary, getHoleAverages } from '@/src/repositories/statsRepo';

export default function StatsScreen() {
  const t = useAppTheme();
  const coursesQuery = useQuery({
    queryKey: ['courses'],
    queryFn: () => listCourses(),
  });

  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const list = coursesQuery.data;
    if (!list?.length) {
      setSelectedId(null);
      return;
    }
    setSelectedId((prev) => (prev && list.some((c) => c.id === prev) ? prev : list[0].id));
  }, [coursesQuery.data]);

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

  return (
    <Screen scroll>
      <SectionHeader title="Pick a course" subtitle="Choose a course to view performance trends." />
      {coursesQuery.isLoading ? (
        <ListEmpty title="Loading…" />
      ) : (coursesQuery.data ?? []).length === 0 ? (
        <ListEmpty title="No courses" subtitle="Add a course to see stats." />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
          {(coursesQuery.data ?? []).map((item) => (
            <Pressable
              key={item.id}
              onPress={() => setSelectedId(item.id)}
              style={[
                styles.chip,
                {
                  borderColor: selectedId === item.id ? t.primary : t.border,
                  backgroundColor: selectedId === item.id ? t.primary : t.canvasElevated,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedId === item.id }}>
              <Text
                style={
                  selectedId === item.id
                    ? { color: t.textInverse, fontWeight: '700' as const }
                    : { color: t.text }
                }
                numberOfLines={1}>
                {item.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {!selectedId || !s ? null : s.roundsPlayed === 0 ? (
        <ListEmpty title="No rounds on this course" subtitle="Log a round to populate stats." />
      ) : (
        <>
          <View style={styles.kpiRow}>
            <KpiStat label="Rounds" value={String(s.roundsPlayed)} />
            <KpiStat
              label="Avg gross"
              value={s.avgGross != null ? String(s.avgGross) : '—'}
              hint="Per 18/9 as played"
            />
          </View>
          <View style={styles.kpiRow}>
            <KpiStat label="Best gross" value={s.bestGross != null ? String(s.bestGross) : '—'} />
          </View>
          <View style={styles.kpiRow}>
            <KpiStat
              label="GIR"
              value={s.girPct != null ? `${s.girPct}%` : '—'}
              hint="Holes with GIR logged"
            />
            <KpiStat
              label="FIR"
              value={s.firPct != null ? `${s.firPct}%` : '—'}
              hint="Par 4/5, fairway tracked"
            />
          </View>
          <View style={styles.kpiRow}>
            <KpiStat
              label="Avg putts / hole"
              value={s.avgPuttsPerHole != null ? String(s.avgPuttsPerHole) : '—'}
              hint="Holes with putts logged"
            />
          </View>
          {(s.avgFront9 != null || s.avgBack9 != null) && (
            <View style={styles.kpiRow}>
              <KpiStat
                label="Avg front 9"
                value={s.avgFront9 != null ? String(s.avgFront9) : '—'}
                hint="18-hole rounds only"
              />
              <KpiStat
                label="Avg back 9"
                value={s.avgBack9 != null ? String(s.avgBack9) : '—'}
                hint="18-hole rounds only"
              />
            </View>
          )}

          <SectionHeader
            title="Per-hole average"
            subtitle="Par shown from most recent round on each hole."
            style={styles.perHoleHeader}
          />
          {(holesQuery.data ?? []).map((h) => (
            <View
              key={`${h.holeNumber}-${h.parAtPlay}`}
              style={[
                styles.holeRow,
                { borderColor: t.divider, backgroundColor: t.surface, borderRadius: t.radiusMd },
              ]}>
              <Text style={[styles.holeNum, { color: t.text }]}>#{h.holeNumber}</Text>
              <Text style={[styles.holePar, { color: t.textSecondary }]}>Par {h.parAtPlay}</Text>
              <Text style={[styles.holeAvg, { color: t.text }]}>{h.avgStrokes}</Text>
              <Text style={[styles.holeN, { color: t.textMuted }]}>(n={h.roundsCount})</Text>
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipScroll: { flexDirection: 'row', gap: 10, paddingBottom: 10 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 22,
    borderWidth: 1,
    maxWidth: 220,
  },
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  perHoleHeader: { marginTop: 6 },
  holeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginBottom: 10,
    borderWidth: 1,
  },
  holeNum: { width: 40, fontWeight: '700' },
  holePar: { width: 64 },
  holeAvg: { flex: 1, fontSize: 17, fontWeight: '700' },
  holeN: { fontSize: 13 },
});
