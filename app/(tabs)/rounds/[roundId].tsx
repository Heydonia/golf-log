import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Themed';
import { Button } from '@/src/components/ui/Button';
import { Screen } from '@/src/components/ui/Screen';
import { formatDateLabel } from '@/src/utils/date';
import { getCourse } from '@/src/repositories/coursesRepo';
import { deleteRound, getRound, getRoundHoles } from '@/src/repositories/roundsRepo';
import { getTeeSet } from '@/src/repositories/teeSetsRepo';

export default function RoundDetailScreen() {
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
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['rounds'] }),
        qc.invalidateQueries({ queryKey: ['stats'] }),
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

  if (!roundId) return null;

  const payload = roundQuery.data;

  return (
    <>
      <Stack.Screen options={{ title: payload?.course?.name ?? 'Round' }} />
      <Screen scroll>
        {!payload ? (
          <Text>{roundQuery.isLoading ? 'Loading…' : 'Round not found.'}</Text>
        ) : (
          <>
            <Text style={styles.meta}>
              {formatDateLabel(payload.round.playedAt)} · {payload.tee?.name ?? 'Tee'}
            </Text>
            {payload.round.notes ? <Text style={styles.notes}>{payload.round.notes}</Text> : null}

            {(() => {
              const gross = payload.holes.reduce((s, h) => s + h.strokes, 0);
              const par = payload.holes.reduce((s, h) => s + h.parAtPlay, 0);
              const vs = gross - par;
              return (
                <Text style={styles.total}>
                  Total {gross} <Text style={styles.parText}>(par {par}, {vs > 0 ? '+' : ''}{vs})</Text>
                </Text>
              );
            })()}

            <View style={styles.tableHead}>
              <Text style={[styles.cell, styles.hole]}>#</Text>
              <Text style={[styles.cell, styles.par]}>Par</Text>
              <Text style={[styles.cell, styles.str]}>Strokes</Text>
              <Text style={[styles.cell, styles.pm]}>+/-</Text>
            </View>
            {payload.holes.map((h) => {
              const pm = h.strokes - h.parAtPlay;
              return (
                <View key={h.id} style={styles.row}>
                  <Text style={[styles.cell, styles.hole]}>{h.holeNumber}</Text>
                  <Text style={[styles.cell, styles.par]}>{h.parAtPlay}</Text>
                  <Text style={[styles.cell, styles.str]}>{h.strokes}</Text>
                  <Text style={[styles.cell, styles.pm]}>
                    {pm === 0 ? 'E' : pm > 0 ? `+${pm}` : `${pm}`}
                  </Text>
                </View>
              );
            })}

            <View style={{ marginTop: 24 }}>
              <Button title="Delete round" variant="danger" onPress={confirmDelete} loading={del.isPending} />
            </View>
          </>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  meta: { fontSize: 14, opacity: 0.8, marginBottom: 6 },
  notes: { fontSize: 15, marginBottom: 12 },
  total: { fontSize: 20, fontWeight: '800', marginBottom: 14 },
  parText: { fontSize: 16, fontWeight: '500', opacity: 0.8 },
  tableHead: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#8886', paddingBottom: 8 },
  row: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#8884' },
  cell: { fontSize: 15 },
  hole: { width: 36, fontWeight: '700' },
  par: { width: 44 },
  str: { flex: 1, fontWeight: '600' },
  pm: { width: 48, textAlign: 'right', fontWeight: '600' },
});
