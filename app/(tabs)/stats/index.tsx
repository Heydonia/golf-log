import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Themed';
import { KpiStat } from '@/src/components/KpiStat';
import { ListEmpty } from '@/src/components/ui/ListEmpty';
import { Screen } from '@/src/components/ui/Screen';
import { listCourses } from '@/src/repositories/coursesRepo';
import { getCourseSummary, getHoleAverages } from '@/src/repositories/statsRepo';

export default function StatsScreen() {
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
      <Text style={styles.h1}>Pick a course</Text>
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
              style={[styles.chip, selectedId === item.id && styles.chipOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedId === item.id }}>
              <Text style={selectedId === item.id ? styles.chipOnText : undefined} numberOfLines={1}>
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
            <KpiStat
              label="By par (avg)"
              value={
                [
                  s.avgPar3 != null ? `3: ${s.avgPar3}` : null,
                  s.avgPar4 != null ? `4: ${s.avgPar4}` : null,
                  s.avgPar5 != null ? `5: ${s.avgPar5}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ') || '—'
              }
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

          <Text style={styles.h2}>Per-hole average</Text>
          <Text style={styles.hint}>Par shown from most recent round on each hole.</Text>
          {(holesQuery.data ?? []).map((h) => (
            <View key={`${h.holeNumber}-${h.parAtPlay}`} style={styles.holeRow}>
              <Text style={styles.holeNum}>#{h.holeNumber}</Text>
              <Text style={styles.holePar}>Par {h.parAtPlay}</Text>
              <Text style={styles.holeAvg}>{h.avgStrokes}</Text>
              <Text style={styles.holeN}>(n={h.roundsCount})</Text>
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  chipScroll: { flexDirection: 'row', gap: 8, paddingBottom: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#8885',
    maxWidth: 220,
  },
  chipOn: { backgroundColor: '#2d6a4f', borderColor: '#2d6a4f' },
  chipOnText: { color: '#fff', fontWeight: '700' },
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  h2: { fontSize: 17, fontWeight: '700', marginTop: 16, marginBottom: 8 },
  hint: { fontSize: 12, opacity: 0.7, marginBottom: 4 },
  holeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#8884',
  },
  holeNum: { width: 40, fontWeight: '700' },
  holePar: { width: 64, opacity: 0.8 },
  holeAvg: { flex: 1, fontSize: 17, fontWeight: '700' },
  holeN: { fontSize: 13, opacity: 0.65 },
});
