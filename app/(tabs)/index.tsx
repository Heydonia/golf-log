import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Stack } from 'expo-router';
import { Alert, Platform, Pressable, StyleSheet, Text as RNText } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import { Text, View } from '@/components/Themed';
import { Button } from '@/src/components/ui/Button';
import { ListEmpty } from '@/src/components/ui/ListEmpty';
import { Screen } from '@/src/components/ui/Screen';
import { SectionHeader } from '@/src/components/ui/SectionHeader';
import { useAppTheme } from '@/src/theme';
import { formatDateLabel } from '@/src/utils/date';
import { listRounds } from '@/src/repositories/roundsRepo';
import { seedDemoData } from '@/src/repositories/seed';

export default function HomeScreen() {
  const t = useAppTheme();
  const colorScheme = useColorScheme();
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

  const ctaTitleColor = colorScheme === 'dark' ? '#0F1612' : '#FAF8F3';
  const ctaSubtitleColor = colorScheme === 'dark' ? '#1A1F1C' : '#FAF8F3';

  return (
    <>
      <Stack.Screen options={{ title: 'Golf Log' }} />
      <Screen scroll>
        <Text style={[styles.lead, { color: t.textSecondary }]}>
          Log rounds on courses you define once. Stats stay private on your device.
        </Text>

        <Link href="/rounds/new" asChild>
          <Pressable
            style={[
              styles.primaryCard,
              {
                backgroundColor: t.primary,
                borderRadius: t.radiusLg,
                borderWidth: 2,
                borderColor: t.borderStrong,
                ...Platform.select({
                  ios: {
                    shadowColor: t.shadowColor,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 1,
                    shadowRadius: 10,
                  },
                  android: { elevation: 6 },
                  default: {},
                }),
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Log a new round">
            <RNText style={[styles.primaryTitle, { color: ctaTitleColor }]}>Log round</RNText>
            <RNText style={[styles.primarySub, { color: ctaSubtitleColor }]}>
              Quick add a new round score
            </RNText>
          </Pressable>
        </Link>

        <View style={styles.row}>
          <Link href="/courses" asChild>
            <Pressable
              style={[
                styles.tile,
                styles.tileHalf,
                {
                  backgroundColor: t.canvasElevated,
                  borderRadius: t.radiusLg,
                  borderWidth: 1,
                  borderColor: t.divider,
                },
              ]}
              accessibilityRole="button">
              <Text style={[styles.tileTitle, { color: t.text }]}>Courses</Text>
            </Pressable>
          </Link>
          <Link href="/stats" asChild>
            <Pressable
              style={[
                styles.tile,
                styles.tileHalf,
                {
                  backgroundColor: t.canvasElevated,
                  borderRadius: t.radiusLg,
                  borderWidth: 1,
                  borderColor: t.divider,
                },
              ]}
              accessibilityRole="button">
              <Text style={[styles.tileTitle, { color: t.text }]}>Stats</Text>
            </Pressable>
          </Link>
        </View>

        <SectionHeader title="Recent rounds" />
        {recent.isLoading ? null : (recent.data?.length ?? 0) === 0 ? (
          <ListEmpty title="No rounds yet" subtitle="Log a round or add a course to get started." />
        ) : (
          (recent.data ?? []).map((item) => (
            <Link key={item.id} href={`/rounds/${item.id}`} asChild>
              <Pressable
                style={[
                  styles.roundRow,
                  { borderColor: t.divider, backgroundColor: t.surface, borderRadius: t.radiusMd },
                ]}
                accessibilityRole="button">
                <View style={{ flex: 1 }}>
                  <Text style={[styles.roundTitle, { color: t.text }]}>{item.courseName}</Text>
                  <Text style={[styles.roundMeta, { color: t.textMuted }]}>
                    {formatDateLabel(item.playedAt)} · {item.teeSetName}
                  </Text>
                </View>
                <Text style={[styles.roundScore, { color: t.text }]}>
                  {item.gross}
                  <Text style={[styles.roundPar, { color: t.textSecondary }]}> / {item.parTotal}</Text>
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
  lead: { fontSize: 15, lineHeight: 22, marginBottom: 12 },
  primaryCard: {
    minHeight: 58,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginBottom: 12,
    justifyContent: 'center',
  },
  primaryTitle: { fontSize: 22, fontWeight: '900' },
  primarySub: { marginTop: 3, fontSize: 14, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  tile: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileHalf: { flex: 1 },
  tileTitle: { fontSize: 15, fontWeight: '700' },
  roundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 14,
    marginBottom: 10,
    borderWidth: 1,
  },
  roundTitle: { fontSize: 16, fontWeight: '600' },
  roundMeta: { fontSize: 13, marginTop: 2 },
  roundScore: { fontSize: 18, fontWeight: '800' },
  roundPar: { fontSize: 14, fontWeight: '500' },
  dev: { marginTop: 24 },
});
