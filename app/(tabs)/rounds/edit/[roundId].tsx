import { useNavigation, usePreventRemove } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

import { useColorScheme } from '@/components/useColorScheme';
import { Text } from '@/components/Themed';
import { HoleScoreCard } from '@/src/components/HoleScoreCard';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Screen } from '@/src/components/ui/Screen';
import { SectionHeader } from '@/src/components/ui/SectionHeader';
import { TextField } from '@/src/components/ui/TextField';
import { useToast } from '@/src/components/ui/ToastProvider';
import { useAppTheme } from '@/src/theme';
import { MAX_PUTTS, MAX_STROKES, MIN_PUTTS, MIN_STROKES } from '@/src/constants/limits';
import type { RoundHoleShotInput } from '@/src/domain/models';
import { getRound, getRoundHoles, updateRoundWithHoles } from '@/src/repositories/roundsRepo';
import { listTeeHoles } from '@/src/repositories/teeHolesRepo';
import { hapticSuccess } from '@/src/utils/haptics';

type EditBaseline = {
  playedAtMs: number;
  notes: string;
  strokes: string[];
  girs: (0 | 1 | null)[];
  firs: (0 | 1 | null)[];
  putts: string[];
  trackShotStats: boolean;
};

export default function EditRoundScreen() {
  const t = useAppTheme();
  const toast = useToast();
  const colorScheme = useColorScheme() ?? 'light';
  const router = useRouter();
  const navigation = useNavigation();
  const qc = useQueryClient();
  const { roundId } = useLocalSearchParams<{ roundId: string }>();

  const [playedAt, setPlayedAt] = useState<Date | null>(null);
  const [showDate, setShowDate] = useState(false);
  const [notes, setNotes] = useState('');
  const [strokes, setStrokes] = useState<string[]>([]);
  const [girs, setGirs] = useState<(0 | 1 | null)[]>([]);
  const [firs, setFirs] = useState<(0 | 1 | null)[]>([]);
  const [putts, setPutts] = useState<string[]>([]);
  const [trackShotStats, setTrackShotStats] = useState(true);
  const [initialized, setInitialized] = useState(false);
  const baselineRef = useRef<EditBaseline | null>(null);

  const roundQuery = useQuery({
    queryKey: ['roundEdit', roundId],
    queryFn: async () => {
      const id = roundId ?? '';
      const round = await getRound(id);
      if (!round) return null;
      const [holes, teeHoles] = await Promise.all([getRoundHoles(round.id), listTeeHoles(round.teeSetId)]);
      return { round, holes, teeHoles };
    },
    enabled: !!roundId,
  });

  useEffect(() => {
    const payload = roundQuery.data;
    if (!payload || initialized) return;
    const asSegBool = (v: number | null): 0 | 1 | null => (v === 0 || v === 1 ? v : null);
    const strokesArr = payload.holes.map((h) => String(h.strokes));
    const girsArr = payload.holes.map((h) => asSegBool(h.gir));
    const firsArr = payload.holes.map((h) => asSegBool(h.fir));
    const puttsArr = payload.holes.map((h) => (h.putts == null ? '' : String(h.putts)));
    const track =
      !(
        payload.holes.length > 0 &&
        payload.holes.every((h) => h.gir == null && h.putts == null)
      );
    setPlayedAt(new Date(payload.round.playedAt));
    setNotes(payload.round.notes ?? '');
    setStrokes(strokesArr);
    setGirs(girsArr);
    setFirs(firsArr);
    setPutts(puttsArr);
    setTrackShotStats(track);
    baselineRef.current = {
      playedAtMs: payload.round.playedAt,
      notes: payload.round.notes ?? '',
      strokes: [...strokesArr],
      girs: [...girsArr],
      firs: [...firsArr],
      putts: [...puttsArr],
      trackShotStats: track,
    };
    setInitialized(true);
  }, [roundQuery.data, initialized]);

  const dirty = useMemo(() => {
    if (!initialized || !baselineRef.current || !playedAt) return false;
    const b = baselineRef.current;
    if (playedAt.getTime() !== b.playedAtMs) return true;
    if (notes !== b.notes) return true;
    if (trackShotStats !== b.trackShotStats) return true;
    if (
      strokes.length !== b.strokes.length ||
      girs.length !== b.girs.length ||
      firs.length !== b.firs.length ||
      putts.length !== b.putts.length
    ) {
      return true;
    }
    for (let i = 0; i < strokes.length; i++) {
      if ((strokes[i] ?? '') !== (b.strokes[i] ?? '')) return true;
      if ((girs[i] ?? null) !== (b.girs[i] ?? null)) return true;
      if ((firs[i] ?? null) !== (b.firs[i] ?? null)) return true;
      if ((putts[i] ?? '') !== (b.putts[i] ?? '')) return true;
    }
    return false;
  }, [initialized, playedAt, notes, strokes, girs, firs, putts, trackShotStats]);

  const teeHoles = roundQuery.data?.teeHoles ?? [];
  const totals = useMemo(() => {
    let g = 0;
    let p = 0;
    let ok = true;
    teeHoles.forEach((h, i) => {
      p += h.par;
      const s = parseInt(strokes[i] ?? '', 10);
      if (!Number.isFinite(s)) ok = false;
      else g += s;
    });
    return { gross: g, par: p, ok: ok && teeHoles.length > 0 };
  }, [teeHoles, strokes]);

  const save = useMutation({
    mutationFn: async () => {
      if (!roundId) throw new Error('Missing round id');
      if (!playedAt) throw new Error('Missing played date');
      const scoresOnly = !trackShotStats;
      const holesPayload: RoundHoleShotInput[] = teeHoles.map((h, i) => {
        const n = parseInt(strokes[i] ?? '', 10);
        if (!Number.isFinite(n) || n < MIN_STROKES || n > MAX_STROKES) {
          throw new Error(`Invalid strokes on hole ${i + 1}`);
        }
        if (scoresOnly) {
          return { strokes: n, gir: null, fir: null, putts: null };
        }
        const g = girs[i];
        if (g !== 0 && g !== 1) {
          throw new Error(`Pick GIR (yes/no) on hole ${i + 1}`);
        }
        const f = firs[i];
        if (h.par === 3) {
          if (f != null) throw new Error(`Fairway does not apply on hole ${i + 1} (par 3)`);
        } else if (f !== 0 && f !== 1) {
          throw new Error(`Pick FIR (yes/no) on hole ${i + 1}`);
        }
        const p = parseInt(putts[i] ?? '', 10);
        if (!Number.isInteger(p) || p < MIN_PUTTS || p > MAX_PUTTS) {
          throw new Error(`Putts on hole ${i + 1} must be ${MIN_PUTTS}–${MAX_PUTTS}`);
        }
        return {
          strokes: n,
          gir: g,
          fir: h.par === 3 ? null : f,
          putts: p,
        };
      });
      await updateRoundWithHoles({
        roundId,
        playedAt: playedAt.getTime(),
        notes: notes.trim() ? notes.trim() : null,
        holes: holesPayload,
        scoresOnly,
      });
    },
    onSuccess: async () => {
      hapticSuccess();
      toast.showSuccess('Round saved');
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['rounds'] }),
        qc.invalidateQueries({ queryKey: ['stats'] }),
        qc.invalidateQueries({ queryKey: ['home', 'scoreAverages'] }),
        qc.invalidateQueries({ queryKey: ['round', roundId] }),
        qc.invalidateQueries({ queryKey: ['roundEdit', roundId] }),
      ]);
      router.replace(`/rounds/${roundId}`);
    },
    onError: (e: Error) => Alert.alert('Could not save edits', e.message),
  });

  usePreventRemove(dirty && !save.isPending, ({ data }) => {
    Alert.alert('Discard edits?', 'Your changes will be lost.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  if (!roundId) return null;

  return (
    <>
      <Stack.Screen options={{ title: 'Edit round' }} />
      <Screen scroll>
        {roundQuery.isLoading ? (
          <Text style={{ color: t.textMuted }}>Loading…</Text>
        ) : !roundQuery.data ? (
          <Text style={{ color: t.textMuted }}>Round not found.</Text>
        ) : (
          <>
            <Card style={styles.stepCard}>
              <Text style={[styles.stepTitle, { color: t.text }]}>Date and notes</Text>
              <Text style={[styles.label, { color: t.textSecondary }]}>Date played</Text>
              <Pressable
                onPress={() => setShowDate(true)}
                style={[styles.dateBtn, { borderColor: t.border, backgroundColor: t.canvasElevated }]}
                accessibilityRole="button">
                <Text style={[styles.dateTxt, { color: t.text }]}>
                  {(playedAt ?? new Date()).toLocaleDateString()}
                </Text>
              </Pressable>
              {showDate ? (
                <DateTimePicker
                  value={playedAt ?? new Date()}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(ev, d) => {
                    if (Platform.OS === 'android') setShowDate(false);
                    if (ev.type === 'dismissed' && Platform.OS === 'android') return;
                    if (d) setPlayedAt(d);
                  }}
                  {...(Platform.OS === 'ios'
                    ? {
                        textColor: t.text,
                        themeVariant: colorScheme === 'dark' ? ('dark' as const) : ('light' as const),
                      }
                    : {})}
                />
              ) : null}
              <TextField label="Notes (optional)" value={notes} onChangeText={setNotes} multiline />
            </Card>

            <View
              style={[
                styles.totalBanner,
                { backgroundColor: t.surfaceMuted, borderColor: t.border },
              ]}>
              <Text style={[styles.totalLine, { color: t.text }]}>
                Gross {totals.ok ? totals.gross : '—'} / Par {totals.par}
                {totals.ok ? (
                  <Text style={[styles.vs, { color: t.textSecondary }]}>
                    {' '}
                    ({totals.gross - totals.par > 0 ? '+' : ''}
                    {totals.gross - totals.par})
                  </Text>
                ) : null}
              </Text>
            </View>

            <Card style={[styles.stepCard, { marginBottom: t.space3 }]}>
              <View style={styles.trackRow}>
                <View style={styles.trackCopy}>
                  <Text style={[styles.trackTitle, { color: t.text }]}>Track GIR, FIR & putts</Text>
                  <Text style={[styles.trackHint, { color: t.textSecondary }]}>
                    When off, only gross score is saved for each hole.
                  </Text>
                </View>
                <Switch
                  accessibilityLabel="Track GIR, FIR and putts"
                  value={trackShotStats}
                  onValueChange={(v) => {
                    setTrackShotStats(v);
                    if (!v && teeHoles.length > 0) {
                      setGirs(teeHoles.map(() => null));
                      setFirs(teeHoles.map(() => null));
                      setPutts(teeHoles.map(() => ''));
                    }
                  }}
                />
              </View>
            </Card>

            {teeHoles.length === 18 ? (
              <SectionHeader title="Front nine" subtitle="Holes 1–9" style={{ marginTop: t.space2 }} />
            ) : null}
            {teeHoles.map((h, i) => (
              <Fragment key={h.id}>
                {i === 9 && teeHoles.length === 18 ? (
                  <SectionHeader title="Back nine" subtitle="Holes 10–18" />
                ) : null}
                <HoleScoreCard
                  holeNumber={h.holeNumber}
                  par={h.par}
                  yards={h.yards}
                  strokes={strokes[i] ?? ''}
                  gir={girs[i] ?? null}
                  fir={firs[i] ?? null}
                  putts={putts[i] ?? ''}
                  scoresOnly={!trackShotStats}
                  onChangeStrokes={(v) => {
                    const next = [...strokes];
                    next[i] = v.replace(/[^0-9]/g, '');
                    setStrokes(next);
                  }}
                  onIncrementStrokes={() => {
                    const cur = parseInt(strokes[i] || String(h.par), 10);
                    const base = Number.isFinite(cur) ? cur : h.par;
                    const n = Math.min(MAX_STROKES, base + 1);
                    const next = [...strokes];
                    next[i] = String(n);
                    setStrokes(next);
                  }}
                  onDecrementStrokes={() => {
                    const cur = parseInt(strokes[i] || String(h.par), 10);
                    const base = Number.isFinite(cur) ? cur : h.par;
                    const n = Math.max(MIN_STROKES, base - 1);
                    const next = [...strokes];
                    next[i] = String(n);
                    setStrokes(next);
                  }}
                  onGir={(v) => {
                    const next = [...girs];
                    next[i] = v;
                    setGirs(next);
                  }}
                  onFir={(v) => {
                    const next = [...firs];
                    next[i] = v;
                    setFirs(next);
                  }}
                  onChangePutts={(v) => {
                    const next = [...putts];
                    next[i] = v.replace(/[^0-9]/g, '');
                    setPutts(next);
                  }}
                />
              </Fragment>
            ))}

            <View style={{ height: t.space4 }} />
            <Button title="Save changes" loading={save.isPending} onPress={() => save.mutate()} />
          </>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  stepCard: { marginBottom: 12 },
  stepTitle: { fontSize: 16, fontWeight: '800', marginBottom: 10 },
  label: { fontWeight: '600', marginBottom: 8 },
  dateBtn: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  dateTxt: { fontSize: 16, fontWeight: '600' },
  totalBanner: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  totalLine: { fontSize: 17, fontWeight: '800' },
  vs: { fontWeight: '600' },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  trackCopy: { flex: 1 },
  trackTitle: { fontSize: 16, fontWeight: '700' },
  trackHint: { fontSize: 13, marginTop: 4, lineHeight: 18 },
});
