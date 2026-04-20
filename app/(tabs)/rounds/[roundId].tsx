import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Themed';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Screen } from '@/src/components/ui/Screen';
import { appTypography, fontFamily, useAppTheme } from '@/src/theme';
import { formatDateLabel } from '@/src/utils/date';
import { hapticImpactLight } from '@/src/utils/haptics';
import { getCourse } from '@/src/repositories/coursesRepo';
import { deleteRound, getRound, getRoundHoles } from '@/src/repositories/roundsRepo';
import { getTeeSet } from '@/src/repositories/teeSetsRepo';

export default function RoundDetailScreen() {
  const t = useAppTheme();
  const { roundId } = useLocalSearchParams<{ roundId: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const roundQuery = useQuery({
    queryKey: ['round', roundId],
    queryFn: async () => {
      const r = await getRound(roundId!);
      if (!r) return null;
      const [course, tee, holes] = await Promise.all([
        getCourse(r.courseId),
        getTeeSet(r.teeSetId),
        getRoundHoles(r.id),
      ]);
      return { round: r, course, tee, holes };
    },
    enabled: !!roundId,
  });

  const del = useMutation({
    mutationFn: () => deleteRound(roundId!),
    onSuccess: async () => {
      hapticImpactLight();
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['rounds'] }),
        qc.invalidateQueries({ queryKey: ['stats'] }),
        qc.invalidateQueries({ queryKey: ['home', 'scoreAverages'] }),
        qc.invalidateQueries({ queryKey: ['round', roundId] }),
      ]);
      router.replace('/rounds');
    },
    onError: (e: Error) => Alert.alert('Delete failed', e.message),
  });

  const confirmDelete = () => {
    Alert.alert('Delete round?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => del.mutate() },
    ]);
  };

  const onBackPress = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)/rounds');
  };

  if (!roundId) return null;

  const payload = roundQuery.data;

  return (
    <>
      <Stack.Screen
        options={{
          title: payload?.course?.name ?? 'Round',
          headerLeft: () => (
            <Pressable onPress={onBackPress} style={styles.headerBack}>
              <Text style={[styles.headerBackText, { color: t.text }]}>Back</Text>
            </Pressable>
          ),
        }}
      />
      <Screen scroll>
        {!payload ? (
          <Text style={{ color: t.textMuted }}>{roundQuery.isLoading ? 'Loading…' : 'Round not found.'}</Text>
        ) : (
          <>
            {(() => {
              const gross = payload.holes.reduce((s, h) => s + h.strokes, 0);
              const par = payload.holes.reduce((s, h) => s + h.parAtPlay, 0);
              const vs = gross - par;
              return (
                <Card style={styles.summaryCard}>
                  <Text style={[styles.meta, { color: t.textMuted }]}>
                    {formatDateLabel(payload.round.playedAt)} · {payload.tee?.name ?? 'Tee'}
                  </Text>
                  {payload.round.notes ? (
                    <Text style={[styles.notes, { color: t.textSecondary }]}>{payload.round.notes}</Text>
                  ) : null}
                  <Text style={[styles.total, { color: t.text }]}>
                    Total {gross}{' '}
                    <Text style={[styles.parText, { color: t.textSecondary }]}>
                      (par {par}, {vs > 0 ? '+' : ''}
                      {vs})
                    </Text>
                  </Text>
                </Card>
              );
            })()}

            <Text style={[styles.sectionTitle, { color: t.text }]}>Hole breakdown</Text>
            {payload.holes.map((h) => {
              const pm = h.strokes - h.parAtPlay;
              const yn = (v: number | null) =>
                v == null ? '—' : v === 1 ? 'Y' : 'N';
              return (
                <Card key={h.id} style={styles.holeCard}>
                  <View style={styles.rowTop}>
                    <Text style={[styles.holeNum, { color: t.text }]}>Hole {h.holeNumber}</Text>
                    <Text style={[styles.holeScore, { color: t.text }]}>
                      {h.strokes}
                      <Text style={[styles.holeParInline, { color: t.textSecondary }]}>
                        {' '}
                        / Par {h.parAtPlay}
                      </Text>
                    </Text>
                  </View>
                  <View style={styles.metricsRow}>
                    <Text style={[styles.metric, { color: t.textSecondary }]}>GIR {yn(h.gir)}</Text>
                    <Text style={[styles.metric, { color: t.textSecondary }]}>
                      FIR {h.parAtPlay === 3 ? '—' : yn(h.fir)}
                    </Text>
                    <Text style={[styles.metric, { color: t.textSecondary }]}>
                      Putts {h.putts == null ? '—' : String(h.putts)}
                    </Text>
                    <Text style={[styles.metricPm, { color: t.text }]}>
                      {pm === 0 ? 'E' : pm > 0 ? `+${pm}` : `${pm}`}
                    </Text>
                  </View>
                </Card>
              );
            })}

            <View style={styles.actions}>
              <Button title="Edit round" variant="secondary" onPress={() => router.push(`/rounds/edit/${roundId}`)} />
            </View>
            <View style={styles.deleteWrap}>
              <Button title="Delete round" variant="danger" onPress={confirmDelete} loading={del.isPending} />
            </View>
          </>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  headerBack: { paddingVertical: 6, paddingRight: 8 },
  headerBackText: { ...appTypography.bodyStrong },
  summaryCard: { marginBottom: 12 },
  meta: { ...appTypography.meta, marginBottom: 6 },
  notes: { ...appTypography.body, marginBottom: 10, fontSize: 14 },
  total: { ...appTypography.kpiValue, fontSize: 20 },
  parText: { ...appTypography.body, fontFamily: fontFamily.bodyMedium },
  sectionTitle: { ...appTypography.sectionTitle, fontSize: 16, marginBottom: 8 },
  holeCard: { marginBottom: 10, paddingVertical: 12, paddingHorizontal: 12 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  holeNum: { ...appTypography.bodyStrong, fontSize: 15 },
  holeScore: { ...appTypography.score, fontSize: 17 },
  holeParInline: { ...appTypography.meta, fontFamily: fontFamily.bodySemiBold },
  metricsRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  metric: { ...appTypography.meta, fontFamily: fontFamily.bodySemiBold },
  metricPm: { marginLeft: 'auto', ...appTypography.bodyStrong, fontSize: 14, fontFamily: fontFamily.bodyBold },
  actions: { marginTop: 12 },
  deleteWrap: { marginTop: 18 },
});
