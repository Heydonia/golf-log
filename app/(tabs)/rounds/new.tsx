import { useNavigation, usePreventRemove } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

import { Text } from '@/components/Themed';
import { ScoreEntryRow } from '@/src/components/ScoreEntryRow';
import { Button } from '@/src/components/ui/Button';
import { Screen } from '@/src/components/ui/Screen';
import { TextField } from '@/src/components/ui/TextField';
import { MAX_STROKES, MIN_STROKES } from '@/src/constants/limits';
import { startOfTodayMs } from '@/src/utils/date';
import { listCourses } from '@/src/repositories/coursesRepo';
import { createRoundWithHoles } from '@/src/repositories/roundsRepo';
import { listTeeHoles } from '@/src/repositories/teeHolesRepo';
import { listTeeSetsForCourse } from '@/src/repositories/teeSetsRepo';

type Step = 1 | 2 | 3 | 4;

export default function LogRoundScreen() {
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

  const dirty =
    step > 1 ||
    notes.trim().length > 0 ||
    strokes.some((x) => x.trim().length > 0);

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
      const nums = strokes.map((x, i) => {
        const n = parseInt(x, 10);
        if (!Number.isFinite(n) || n < MIN_STROKES || n > MAX_STROKES) {
          throw new Error(`Invalid strokes on hole ${i + 1}`);
        }
        return n;
      });
      if (nums.length !== teeHoles.length) throw new Error('Enter all hole scores');
      return createRoundWithHoles({
        courseId,
        teeSetId,
        playedAt: playedAt.getTime(),
        notes: notes.trim() ? notes.trim() : null,
        strokesByHole: nums,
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
        <Text style={styles.step}>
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
                  style={[styles.pickRow, courseId === item.id && styles.pickOn]}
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
                    setStep(3);
                  }}
                  style={[styles.pickRow, teeSetId === item.id && styles.pickOn]}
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
            <Text style={styles.label}>Date played</Text>
            <Pressable onPress={() => setShowDate(true)} style={styles.dateBtn} accessibilityRole="button">
              <Text style={styles.dateTxt}>{playedAt.toLocaleDateString()}</Text>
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
                <Text style={styles.totalLine}>
                  Gross {totals.ok ? totals.gross : '—'} / Par {totals.par}
                  {totals.ok ? (
                    <Text style={styles.vs}>
                      {' '}
                      ({totals.gross - totals.par > 0 ? '+' : ''}
                      {totals.gross - totals.par})
                    </Text>
                  ) : null}
                </Text>
                {teeHoles.map((h, i) => (
                  <ScoreEntryRow
                    key={h.id}
                    holeNumber={h.holeNumber}
                    par={h.par}
                    strokes={strokes[i] ?? ''}
                    onChangeStrokes={(v) => {
                      const next = [...strokes];
                      next[i] = v.replace(/[^0-9]/g, '');
                      setStrokes(next);
                    }}
                    onIncrement={() => {
                      const cur = parseInt(strokes[i] || String(h.par), 10);
                      const base = Number.isFinite(cur) ? cur : h.par;
                      const n = Math.min(MAX_STROKES, base + 1);
                      const next = [...strokes];
                      next[i] = String(n);
                      setStrokes(next);
                    }}
                    onDecrement={() => {
                      const cur = parseInt(strokes[i] || String(h.par), 10);
                      const base = Number.isFinite(cur) ? cur : h.par;
                      const n = Math.max(MIN_STROKES, base - 1);
                      const next = [...strokes];
                      next[i] = String(n);
                      setStrokes(next);
                    }}
                  />
                ))}
                <View style={{ height: 16 }} />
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
  step: { fontSize: 14, opacity: 0.8, marginBottom: 12 },
  pickRow: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#8885',
    marginBottom: 10,
  },
  pickOn: { borderColor: '#2d6a4f', backgroundColor: '#2d6a4f18' },
  pickTitle: { fontSize: 17, fontWeight: '600' },
  pickSub: { marginTop: 4, fontSize: 13, opacity: 0.75 },
  label: { fontWeight: '600', marginBottom: 8 },
  dateBtn: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#8885',
    marginBottom: 12,
  },
  dateTxt: { fontSize: 16, fontWeight: '600' },
  totalLine: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  vs: { fontWeight: '600', opacity: 0.85 },
});
