import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Themed';
import { HoleParYardsRow } from '@/src/components/HoleParYardsRow';
import { Button } from '@/src/components/ui/Button';
import { Screen } from '@/src/components/ui/Screen';
import { useAppTheme } from '@/src/theme';
import { MAX_PAR, MIN_PAR } from '@/src/constants/limits';
import { listTeeHoles, updateTeeHoles } from '@/src/repositories/teeHolesRepo';
import { getTeeSet } from '@/src/repositories/teeSetsRepo';

type RowState = { holeNumber: number; par: string; yards: string };

export default function TeeSetEditorScreen() {
  const t = useAppTheme();
  const { teeSetId } = useLocalSearchParams<{ teeSetId: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const teeQuery = useQuery({
    queryKey: ['teeSet', teeSetId],
    queryFn: () => getTeeSet(teeSetId!),
    enabled: !!teeSetId,
  });

  const holesQuery = useQuery({
    queryKey: ['teeHoles', teeSetId],
    queryFn: () => listTeeHoles(teeSetId!),
    enabled: !!teeSetId,
  });

  const [rows, setRows] = useState<RowState[]>([]);

  useEffect(() => {
    const h = holesQuery.data;
    if (!h) return;
    setRows(
      h.map((x) => ({
        holeNumber: x.holeNumber,
        par: String(x.par),
        yards: x.yards != null ? String(x.yards) : '',
      })),
    );
  }, [holesQuery.data]);

  const title = useMemo(() => teeQuery.data?.name ?? 'Tee holes', [teeQuery.data?.name]);

  const save = useMutation({
    mutationFn: async () => {
      const parsed = rows.map((r) => {
        const par = parseInt(r.par, 10);
        const yardsRaw = r.yards.trim();
        const yards = yardsRaw === '' ? null : parseInt(yardsRaw, 10);
        if (!Number.isFinite(par) || par < MIN_PAR || par > MAX_PAR) {
          throw new Error(`Invalid par on hole ${r.holeNumber}`);
        }
        if (yards != null && (!Number.isFinite(yards) || yards < 0 || yards > 900)) {
          throw new Error(`Invalid yards on hole ${r.holeNumber}`);
        }
        return { holeNumber: r.holeNumber, par, yards };
      });
      await updateTeeHoles(teeSetId!, parsed);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['teeHoles', teeSetId] });
      await qc.invalidateQueries({ queryKey: ['teeSet', teeSetId] });
      router.back();
    },
    onError: (e: Error) => Alert.alert('Could not save', e.message),
  });

  if (!teeSetId) return null;

  return (
    <>
      <Stack.Screen options={{ title }} />
      <Screen scroll>
        <Text style={[styles.sub, { color: t.textMuted }]}>
          {teeQuery.data?.holeCount ?? '—'} holes · set par (yards optional)
        </Text>
        <View style={styles.legend}>
          <Text style={[styles.legHole, { color: t.textMuted }]}>Hole</Text>
          <Text style={[styles.legPar, { color: t.textMuted }]}>Par</Text>
          <Text style={[styles.legY, { color: t.textMuted }]}>Yards</Text>
        </View>
        {rows.map((r) => (
          <HoleParYardsRow
            key={r.holeNumber}
            holeNumber={r.holeNumber}
            par={r.par}
            yards={r.yards}
            onChangePar={(v) =>
              setRows((prev) =>
                prev.map((x) => (x.holeNumber === r.holeNumber ? { ...x, par: v.replace(/[^0-9]/g, '') } : x)),
              )
            }
            onChangeYards={(v) =>
              setRows((prev) =>
                prev.map((x) => (x.holeNumber === r.holeNumber ? { ...x, yards: v.replace(/[^0-9]/g, '') } : x)),
              )
            }
          />
        ))}
        <View style={{ height: 12 }} />
        <Button title="Save tee holes" loading={save.isPending} onPress={() => save.mutate()} />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  sub: { marginBottom: 12 },
  legend: { flexDirection: 'row', marginBottom: 4, paddingLeft: 36, gap: 8 },
  legHole: { width: 36, marginLeft: -36, fontSize: 12, fontWeight: '600' },
  legPar: { width: 52, fontSize: 12, fontWeight: '600' },
  legY: { flex: 1, fontSize: 12, fontWeight: '600' },
});
