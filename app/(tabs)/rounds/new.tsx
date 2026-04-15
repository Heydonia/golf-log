import { useNavigation, usePreventRemove } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

import { Text } from '@/components/Themed';
import { HoleScoreCard } from '@/src/components/HoleScoreCard';
import { Button } from '@/src/components/ui/Button';
import { Screen } from '@/src/components/ui/Screen';
import { SectionHeader } from '@/src/components/ui/SectionHeader';
import { TextField } from '@/src/components/ui/TextField';
import { useAppTheme } from '@/src/theme';
import { MAX_PUTTS, MAX_STROKES, MIN_PUTTS, MIN_STROKES } from '@/src/constants/limits';
import type { RoundHoleShotInput } from '@/src/domain/models';
import { startOfTodayMs } from '@/src/utils/date';
import { listCourses } from '@/src/repositories/coursesRepo';
import { createRoundWithHoles } from '@/src/repositories/roundsRepo';
import { listTeeHoles } from '@/src/repositories/teeHolesRepo';
import { listTeeSetsForCourse } from '@/src/repositories/teeSetsRepo';

type Step = 1 | 2 | 3 | 4;

export default function LogRoundScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const navigation = useNavigation();
  const qc = useQueryClient();
  const [step, setStep] = useState<Step>(1);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [teeSetId, setTeeSetId] = useState<string | null>(null);
  const [playedAt, setPlayedAt] = useState(() => new Date(startOfTodayMs()));
  const [showDate, setShowDate] = useState(false);
  const [notes, setNotes] = useState('');
  const [strokes, setStrokes] = useState<string[]>([]);
  const [girs, setGirs] = useState<(0 | 1 | null)[]>([]);
  const [firs, setFirs] = useState<(0 | 1 | null)[]>([]);
  const [putts, setPutts] = useState<string[]>([]);

  const dirty =
    step > 1 ||
    notes.trim().length > 0 ||
    strokes.some((x) => x.trim().length > 0) ||
    girs.some((g) => g !== null) ||
    firs.some((f) => f !== null) ||
    putts.some((x) => x.trim().length > 0);

  const coursesQuery = useQuery({
    queryKey: ['courses'],
    queryFn: () => listCourses(),
  });

  const teesQuery = useQuery({
    queryKey: ['teeSets', courseId],
    queryFn: () => listTeeSetsForCourse(courseId!),
    enabled: !!courseId && step >= 2,
  });

  const teeHolesQuery = useQuery({
    queryKey: ['teeHoles', teeSetId],
    queryFn: () => listTeeHoles(teeSetId!),
    enabled: !!teeSetId && step >= 4,
  });

  const teeHoles = teeHolesQuery.data ?? [];

  useEffect(() => {
    if (step !== 4) return;
    const holes = teeHolesQuery.data;
    if (!holes?.length) return;
    setStrokes((prev) => {
      if (prev.length === holes.length) return prev;
      return holes.map(() => '');
    });
    setGirs((prev) => {
      if (prev.length === holes.length) return prev;
      return holes.map(() => null);
    });
    setFirs((prev) => {
      if (prev.length === holes.length) return prev;
      return holes.map(() => null);
    });
    setPutts((prev) => {
      if (prev.length === holes.length) return prev;
      return holes.map(() => '');
    });
  }, [step, teeHolesQuery.data]);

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
      if (!courseId || !teeSetId) throw new Error('Missing course or tee');
      const holesPayload: RoundHoleShotInput[] = teeHoles.map((h, i) => {
        const n = parseInt(strokes[i] ?? '', 10);
        if (!Number.isFinite(n) || n < MIN_STROKES || n > MAX_STROKES) {
          throw new Error(`Invalid strokes on hole ${i + 1}`);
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
      return createRoundWithHoles({
        courseId,
        teeSetId,
        playedAt: playedAt.getTime(),
        notes: notes.trim() ? notes.trim() : null,
        holes: holesPayload,
      });
    },
    onSuccess: async (r) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['rounds'] }),
        qc.invalidateQueries({ queryKey: ['stats'] }),
      ]);
      router.replace(`/rounds/${r.roundId}`);
    },
    onError: (e: Error) => Alert.alert('Could not save round', e.message),
  });

  usePreventRemove(dirty && !save.isPending, ({ data }) => {
    Alert.alert('Discard round?', 'Your progress will be lost.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const goScores = () => {
    if (!teeSetId) return;
    setStep(4);
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Log round' }} />
      <Screen scroll>
        <Text style={[styles.step, { color: t.textMuted }]}>
          Step {step} of 4 —{' '}
          {step === 1 ? 'Course' : step === 2 ? 'Tee set' : step === 3 ? 'Date & notes' : 'Scores'}
        </Text>

        {step === 1 && (
          <>
            {(coursesQuery.data ?? []).length === 0 ? (
              <Text>No courses. Add one from the Courses tab.</Text>
            ) : (
              (coursesQuery.data ?? []).map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setCourseId(item.id);
                    setTeeSetId(null);
                    setStep(2);
                  }}
                  style={[
                    styles.pickRow,
                    {
                      borderColor: courseId === item.id ? t.primary : t.border,
                      backgroundColor: courseId === item.id ? t.primaryMuted : t.surface,
                    },
                  ]}
                  accessibilityRole="button">
                  <Text style={styles.pickTitle}>{item.name}</Text>
                </Pressable>
              ))
            )}
          </>
        )}

        {step === 2 && (
          <>
            <Button title="Back" variant="secondary" onPress={() => setStep(1)} />
            {(teesQuery.data ?? []).length === 0 ? (
              <>
                <Text>No tee sets for this course. Add one from the course screen.</Text>
                <View style={{ height: 10 }} />
                <Button
                  title="Open selected course"
                  variant="secondary"
                  onPress={() => {
                    if (!courseId) return;
                    router.push(`/courses/${courseId}`);
                  }}
                />
              </>
            ) : (
              (teesQuery.data ?? []).map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setTeeSetId(item.id);
                    setStrokes([]);
                    setGirs([]);
                    setFirs([]);
                    setPutts([]);
                    setStep(3);
                  }}
                  style={[
                    styles.pickRow,
                    {
                      borderColor: teeSetId === item.id ? t.primary : t.border,
                      backgroundColor: teeSetId === item.id ? t.primaryMuted : t.surface,
                    },
                  ]}
                  accessibilityRole="button">
                  <Text style={styles.pickTitle}>{item.name}</Text>
                  <Text style={styles.pickSub}>{item.holeCount} holes</Text>
                </Pressable>
              ))
            )}
          </>
        )}

        {step === 3 && (
          <>
            <Button title="Back" variant="secondary" onPress={() => setStep(2)} />
            <Text style={[styles.label, { color: t.textSecondary }]}>Date played</Text>
            <Pressable
              onPress={() => setShowDate(true)}
              style={[styles.dateBtn, { borderColor: t.border, backgroundColor: t.surface }]}
              accessibilityRole="button">
              <Text style={[styles.dateTxt, { color: t.text }]}>{playedAt.toLocaleDateString()}</Text>
            </Pressable>
            {showDate && (
              <DateTimePicker
                value={playedAt}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(ev, d) => {
                  if (Platform.OS === 'android') setShowDate(false);
                  if (ev.type === 'dismissed' && Platform.OS === 'android') return;
                  if (d) setPlayedAt(d);
                }}
              />
            )}
            <TextField label="Notes (optional)" value={notes} onChangeText={setNotes} multiline />
            <Button title="Enter scores" onPress={goScores} />
          </>
        )}

        {step === 4 && (
          <>
            <Button title="Back" variant="secondary" onPress={() => setStep(3)} />
            {teeHolesQuery.isLoading ? (
              <Text>Loading tee…</Text>
            ) : (
              <>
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
                <Button title="Save round" loading={save.isPending} onPress={() => save.mutate()} />
              </>
            )}
          </>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  step: { fontSize: 14, marginBottom: 12 },
  pickRow: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  pickTitle: { fontSize: 17, fontWeight: '600' },
  pickSub: { marginTop: 4, fontSize: 13, opacity: 0.75 },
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
});
