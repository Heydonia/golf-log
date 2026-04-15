import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Stack } from 'expo-router';
import { Alert, Pressable, StyleSheet } from 'react-native';

import { Text, View } from '@/components/Themed';
import { Button } from '@/src/components/ui/Button';
import { ListEmpty } from '@/src/components/ui/ListEmpty';
import { Screen } from '@/src/components/ui/Screen';
import { formatDateLabel } from '@/src/utils/date';
import { listRounds } from '@/src/repositories/roundsRepo';
import { seedDemoData } from '@/src/repositories/seed';

export default function HomeScreen() {
  const qc = useQueryClient();
  const recent = useQuery({
    queryKey: ['rounds', { scope: 'recent' }],
    queryFn: async () => {
      const all = await listRounds();
      return all.slice(0, 5);
    },
  });

  const onSeed = async () => {
    try {
      const r = await seedDemoData();
      if (r.skipped) {
        Alert.alert('Seed', 'Demo course already exists.');
      } else {
        Alert.alert('Seed', 'Demo course and rounds added.');
      }
      await qc.invalidateQueries();
    } catch (e) {
      Alert.alert('Seed failed', String(e));
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Golf Log' }} />
      <Screen scroll>
        <Text style={styles.lead}>Log rounds on courses you define once. Stats stay private on your device.</Text>

        <Link href="/rounds/new" asChild>
          <Pressable style={styles.primaryCard} accessibilityRole="button" accessibilityLabel="Log a new round">
            <Text style={styles.primaryTitle}>Log round</Text>
            <Text style={styles.primarySub}>Pick a saved course and enter scores</Text>
          </Pressable>
        </Link>

        <View style={styles.row}>
          <Link href="/courses" asChild>
            <Pressable style={[styles.tile, styles.tileHalf]} accessibilityRole="button">
              <Text style={styles.tileTitle}>Courses</Text>
            </Pressable>
          </Link>
          <Link href="/stats" asChild>
            <Pressable style={[styles.tile, styles.tileHalf]} accessibilityRole="button">
              <Text style={styles.tileTitle}>Stats</Text>
            </Pressable>
          </Link>
        </View>

        <Text style={styles.section}>Recent rounds</Text>
        {recent.isLoading ? null : (recent.data?.length ?? 0) === 0 ? (
          <ListEmpty title="No rounds yet" subtitle="Log a round or add a course to get started." />
        ) : (
          (recent.data ?? []).map((item) => (
            <Link key={item.id} href={`/rounds/${item.id}`} asChild>
              <Pressable style={styles.roundRow} accessibilityRole="button">
                <View style={{ flex: 1 }}>
                  <Text style={styles.roundTitle}>{item.courseName}</Text>
                  <Text style={styles.roundMeta}>
                    {formatDateLabel(item.playedAt)} · {item.teeSetName}
                  </Text>
                </View>
                <Text style={styles.roundScore}>
                  {item.gross}
                  <Text style={styles.roundPar}> / {item.parTotal}</Text>
                </Text>
              </Pressable>
            </Link>
          ))
        )}

        {__DEV__ ? (
          <View style={styles.dev}>
            <Button title="Load demo data" variant="secondary" onPress={onSeed} />
          </View>
        ) : null}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  lead: { fontSize: 15, lineHeight: 22, marginBottom: 16, opacity: 0.85 },
  primaryCard: {
    backgroundColor: '#2d6a4f',
    padding: 18,
    borderRadius: 14,
    marginBottom: 14,
  },
  primaryTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  primarySub: { color: '#e8f5e9', marginTop: 6, fontSize: 14 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  tile: {
    backgroundColor: '#2d6a4f22',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileHalf: { flex: 1 },
  tileTitle: { fontSize: 16, fontWeight: '700' },
  section: { fontSize: 17, fontWeight: '700', marginBottom: 8 },
  roundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#8884',
  },
  roundTitle: { fontSize: 16, fontWeight: '600' },
  roundMeta: { fontSize: 13, opacity: 0.7, marginTop: 2 },
  roundScore: { fontSize: 18, fontWeight: '800' },
  roundPar: { fontSize: 14, fontWeight: '500', opacity: 0.75 },
  dev: { marginTop: 24 },
});
