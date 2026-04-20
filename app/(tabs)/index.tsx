import { useQuery } from '@tanstack/react-query';
import { Link, Stack, useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Pressable, StyleSheet, Text as RNText, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import { Text } from '@/components/Themed';
import { Card } from '@/src/components/ui/Card';
import { FadeIn } from '@/src/components/ui/FadeIn';
import { KpiStat } from '@/src/components/KpiStat';
import { ListEmpty } from '@/src/components/ui/ListEmpty';
import { Screen } from '@/src/components/ui/Screen';
import { SectionHeader } from '@/src/components/ui/SectionHeader';
import { appTypography, fontFamily, useAppTheme } from '@/src/theme';
import { formatDateLabel } from '@/src/utils/date';
import { listRounds } from '@/src/repositories/roundsRepo';
import { getHomeScoreAverages } from '@/src/repositories/statsRepo';
import { hapticImpactLight } from '@/src/utils/haptics';

export default function HomeScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const recent = useQuery({
    queryKey: ['rounds', { scope: 'recent' }],
    queryFn: async () => {
      const all = await listRounds();
      return all.slice(0, 5);
    },
  });

  const scoreAverages = useQuery({
    queryKey: ['home', 'scoreAverages'],
    queryFn: () => getHomeScoreAverages(),
  });

  const homeRefreshing = recent.isFetching || scoreAverages.isFetching;
  const onHomeRefresh = () =>
    Promise.all([recent.refetch(), scoreAverages.refetch()]).then(() => undefined);

  const ctaBg = colorScheme === 'dark' ? t.accent : t.primary;
  const ctaBorder = colorScheme === 'dark' ? t.text : t.borderStrong;
  const ctaFg = t.textInverse;

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Golf Log',
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/bag')}
              style={{ paddingHorizontal: t.space3 }}
              accessibilityRole="button"
              accessibilityLabel="My bag carry yardages">
              <FontAwesome name="briefcase" size={22} color={t.primary} />
            </Pressable>
          ),
        }}
      />
      <Screen scroll refreshing={homeRefreshing} onRefresh={onHomeRefresh}>
        <FadeIn>
          <Card
            elevated
            style={[
              {
                marginBottom: t.space3,
                paddingVertical: t.space3,
                paddingHorizontal: t.space3,
                borderColor: t.border,
                borderRadius: t.radiusMd,
              },
            ]}>
            <Text style={[styles.heroTitle, { color: t.text, marginBottom: t.space1 }]}>Ready to log a round?</Text>
            <Text style={[styles.lead, { color: t.textSecondary, marginBottom: t.space3 }]}>
              Log rounds on courses you define once. Stats stay private on your device.
            </Text>

            <Pressable
              onPress={() => {
                hapticImpactLight();
                router.push('/rounds/new');
              }}
              style={({ pressed }) => [
                styles.primaryCard,
                {
                  opacity: pressed ? 0.88 : 1,
                  backgroundColor: ctaBg,
                  borderRadius: t.radiusMd,
                  borderWidth: 1,
                  borderColor: ctaBorder,
                  paddingVertical: t.space3,
                  paddingHorizontal: t.space4,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Log a new round">
              <View style={styles.primaryTopRow}>
                <RNText style={[styles.primaryTitle, { color: ctaFg }]}>Log round</RNText>
                <FontAwesome name="plus-circle" size={22} color={ctaFg} />
              </View>
            </Pressable>
          </Card>
        </FadeIn>

        <SectionHeader
          title="Your average"
          subtitle="18-hole rounds, all courses. This year uses your device’s calendar."
        />
        <View style={[styles.kpiRow, { gap: t.space3 }]}>
          <KpiStat
            label="Avg gross (all)"
            value={
              scoreAverages.isPending
                ? '—'
                : scoreAverages.data?.avg18All != null
                  ? String(scoreAverages.data.avg18All)
                  : '—'
            }
          />
          <KpiStat
            label={`Avg gross (${new Date().getFullYear()})`}
            value={
              scoreAverages.isPending
                ? '—'
                : scoreAverages.data?.avg18ThisYear != null
                  ? String(scoreAverages.data.avg18ThisYear)
                  : '—'
            }
          />
        </View>

        <SectionHeader title="Recent rounds" />
        {recent.isLoading ? null : (recent.data?.length ?? 0) === 0 ? (
          <ListEmpty
            title="No rounds yet"
            subtitle="Log a round or add a course to get started."
            icon={<FontAwesome name="circle-o" size={40} color={t.textMuted} />}
          />
        ) : (
          <View style={[styles.roundsGrid, { gap: t.space3 }]}>
            {(recent.data ?? []).map((item) => (
              <Link
                key={item.id}
                href={{ pathname: '/(tabs)/rounds/[roundId]', params: { roundId: item.id } }}
                replace
                asChild>
                <Pressable
                  style={({ pressed }) => [styles.roundRowPressable, { opacity: pressed ? 0.88 : 1 }]}
                  accessibilityRole="button">
                  <Card
                    style={[
                      styles.roundRow,
                      {
                        borderColor: t.border,
                        borderRadius: t.radiusMd,
                        paddingVertical: t.space3,
                        paddingHorizontal: t.space3,
                      },
                    ]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.roundTitle, { color: t.text }]}>{item.courseName}</Text>
                      <Text style={[styles.roundMeta, { color: t.textMuted, marginTop: t.space1 }]}>
                        {formatDateLabel(item.playedAt)} · {item.teeSetName}
                      </Text>
                    </View>
                    <Text style={[styles.roundScore, { color: t.text }]}>
                      {item.gross}
                      <Text style={[styles.roundPar, { color: t.textSecondary }]}> / {item.parTotal}</Text>
                    </Text>
                  </Card>
                </Pressable>
              </Link>
            ))}
          </View>
        )}

      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  heroTitle: { ...appTypography.titleMd },
  lead: { ...appTypography.body, lineHeight: 21 },
  primaryCard: {
    minHeight: 56,
    justifyContent: 'center',
  },
  primaryTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  primaryTitle: { ...appTypography.titleLg },
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  roundsGrid: {},
  roundRowPressable: { marginBottom: 0 },
  roundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 0,
  },
  roundTitle: { ...appTypography.bodyStrong },
  roundMeta: { ...appTypography.meta },
  roundScore: { ...appTypography.score },
  roundPar: { ...appTypography.body, fontFamily: fontFamily.bodyMedium, fontSize: 14 },
});
