import { useNavigation, usePreventRemove } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import { Fragment, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, Text as RNText, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

import { useColorScheme } from '@/components/useColorScheme';
import { Text } from '@/components/Themed';
import { HoleScoreCard } from '@/src/components/HoleScoreCard';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Screen } from '@/src/components/ui/Screen';
import { SectionHeader } from '@/src/components/ui/SectionHeader';
import { TextField } from '@/src/components/ui/TextField';
import { useAppTheme } from '@/src/theme';
import {
  MAX_COURSE_NAME_LENGTH,
  MAX_PUTTS,
  MAX_STROKES,
  MAX_TEE_SET_NAME_LENGTH,
  MIN_PUTTS,
  MIN_STROKES,
} from '@/src/constants/limits';
import type { RoundHoleShotInput } from '@/src/domain/models';
import { startOfTodayMs } from '@/src/utils/date';
import { hapticSuccess } from '@/src/utils/haptics';
import { useToast } from '@/src/components/ui/ToastProvider';
import { createCourse, listCourses } from '@/src/repositories/coursesRepo';
import { createRoundWithHoles } from '@/src/repositories/roundsRepo';
import { listTeeHoles } from '@/src/repositories/teeHolesRepo';
import { createTeeSetWithDefaultHoles, listTeeSetsForCourse } from '@/src/repositories/teeSetsRepo';

type Step = 1 | 2 | 3 | 4;

export default function LogRoundScreen() {
  const t = useAppTheme();
  const toast = useToast();
  const colorScheme = useColorScheme() ?? 'light';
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
  /** When false, round is saved with null GIR/FIR/putts (strokes only). */
  const [trackShotStats, setTrackShotStats] = useState(true);
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseNotes, setNewCourseNotes] = useState('');
  const [newTeeName, setNewTeeName] = useState('');
  const [newTeeHoleCount, setNewTeeHoleCount] = useState<9 | 18>(18);
  const [showAddTee, setShowAddTee] = useState(false);

  const dirty =
    step > 1 ||
    notes.trim().length > 0 ||
    strokes.some((x) => x.trim().length > 0) ||
    girs.some((g) => g !== null) ||
    firs.some((f) => f !== null) ||
    putts.some((x) => x.trim().length > 0) ||
    newCourseName.trim().length > 0 ||
    newCourseNotes.trim().length > 0 ||
    newTeeName.trim().length > 0;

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
      return holes.map((h) => String(h.par));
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

  useEffect(() => {
    if (step !== 2) {
      setShowAddTee(false);
      setNewTeeName('');
      setNewTeeHoleCount(18);
    }
  }, [step]);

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

  const createCourseMut = useMutation({
    mutationFn: async () => {
      const n = newCourseName.trim();
      if (!n) throw new Error('Course name is required');
      if (n.length > MAX_COURSE_NAME_LENGTH) {
        throw new Error(`Course name must be ${MAX_COURSE_NAME_LENGTH} characters or fewer`);
      }
      return createCourse({
        name: n,
        notes: newCourseNotes.trim() ? newCourseNotes.trim() : null,
      });
    },
    onSuccess: async (created) => {
      await qc.invalidateQueries({ queryKey: ['courses'] });
      setNewCourseName('');
      setNewCourseNotes('');
      setShowAddCourse(false);
      setCourseId(created.id);
      setTeeSetId(null);
      setStep(2);
    },
    onError: (e: Error) => Alert.alert('Could not save course', e.message),
  });

  const createTeeMut = useMutation({
    mutationFn: async () => {
      if (!courseId) throw new Error('Missing course');
      const n = newTeeName.trim();
      if (!n) throw new Error('Tee set name is required');
      if (n.length > MAX_TEE_SET_NAME_LENGTH) {
        throw new Error(`Tee set name must be ${MAX_TEE_SET_NAME_LENGTH} characters or fewer`);
      }
      return createTeeSetWithDefaultHoles({
        courseId,
        name: n,
        holeCount: newTeeHoleCount,
      });
    },
    onSuccess: async (tee) => {
      await qc.invalidateQueries({ queryKey: ['teeSets', tee.courseId] });
      setNewTeeName('');
      setNewTeeHoleCount(18);
      setShowAddTee(false);
      setTeeSetId(tee.id);
      setStrokes([]);
      setGirs([]);
      setFirs([]);
      setPutts([]);
      setTrackShotStats(true);
      setStep(3);
    },
    onError: (e: Error) => Alert.alert('Could not add tee set', e.message),
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!courseId || !teeSetId) throw new Error('Missing course or tee');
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
      return createRoundWithHoles({
        courseId,
        teeSetId,
        playedAt: playedAt.getTime(),
        notes: notes.trim() ? notes.trim() : null,
        holes: holesPayload,
        scoresOnly,
      });
    },
    onSuccess: async (r) => {
      hapticSuccess();
      toast.showSuccess('Round saved');
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['rounds'] }),
        qc.invalidateQueries({ queryKey: ['stats'] }),
        qc.invalidateQueries({ queryKey: ['home', 'scoreAverages'] }),
      ]);
      router.replace(`/rounds/${r.roundId}`);
    },
    onError: (e: Error) => Alert.alert('Could not save round', e.message),
  });

  usePreventRemove(dirty && !save.isPending && !createCourseMut.isPending && !createTeeMut.isPending, ({ data }) => {
    Alert.alert('Discard round?', 'Your progress will be lost.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  useLayoutEffect(() => {
    if (step === 1) {
      navigation.setOptions({
        headerLeft: () => (
          <Pressable
            onPress={() => {
              // Always replace to rounds root so the modal is removed from the stack.
              // router.back() can pop to another tab (e.g. Home) while /rounds/new stays mounted,
              // so returning to History still showed step 1.
              router.replace('/(tabs)/rounds');
            }}
            style={{ paddingVertical: 8, paddingHorizontal: 16 }}
            accessibilityRole="button"
            accessibilityLabel="Cancel logging round">
            <RNText style={{ fontSize: 17, fontWeight: '600', color: t.text }}>Cancel</RNText>
          </Pressable>
        ),
      });
    } else {
      navigation.setOptions({ headerLeft: undefined });
    }
    return () => {
      navigation.setOptions({ headerLeft: undefined });
    };
  }, [navigation, router, step, t.text]);

  const goScores = () => {
    if (!teeSetId) return;
    setStep(4);
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Log round' }} />
      <Screen scroll>
        <View
          style={[
            styles.stepChip,
            {
              marginBottom: t.space3,
              borderColor: t.border,
              backgroundColor: t.surfaceMuted,
              borderRadius: t.radiusMd,
            },
          ]}>
          <Text style={[styles.step, { color: t.textMuted }]}>
            Step {step} of 4 -{' '}
            {step === 1 ? 'Course' : step === 2 ? 'Tee set' : step === 3 ? 'Date & notes' : 'Scores'}
          </Text>
        </View>

        {step === 1 && (
          <>
            <Card style={[styles.stepCard, { marginBottom: t.space3 }]}>
              <Text style={[styles.stepTitle, { color: t.text, marginBottom: t.space2 }]}>Choose a course</Text>
              {(coursesQuery.data ?? []).length === 0 ? (
                <Text style={[styles.emptyHint, { color: t.textSecondary }]}>
                  No courses yet. Tap Add new course below, or add courses from the Courses tab.
                </Text>
              ) : (
                (coursesQuery.data ?? []).map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      setCourseId(item.id);
                      setTeeSetId(null);
                      setStep(2);
                    }}
                    style={({ pressed }) => [
                      styles.pickRow,
                      {
                        opacity: pressed ? 0.88 : 1,
                        borderColor: courseId === item.id ? t.primary : t.border,
                        backgroundColor: courseId === item.id ? t.primaryMuted : t.canvasElevated,
                        borderRadius: t.radiusMd,
                        marginBottom: t.space2,
                        padding: t.space3,
                      },
                    ]}
                    accessibilityRole="button">
                    <Text style={styles.pickTitle}>{item.name}</Text>
                  </Pressable>
                ))
              )}
            </Card>
            <Button
              title={showAddCourse ? 'Hide new course' : 'Add new course'}
              variant="secondary"
              onPress={() => {
                setShowAddCourse((v) => {
                  if (v) {
                    setNewCourseName('');
                    setNewCourseNotes('');
                  }
                  return !v;
                });
              }}
            />
            {showAddCourse ? (
              <Card style={[styles.stepCard, { marginBottom: t.space3 }]}>
                <Text style={[styles.stepTitle, { color: t.text, marginBottom: t.space2 }]}>New course</Text>
                <TextField
                  label="Course name"
                  value={newCourseName}
                  onChangeText={setNewCourseName}
                  placeholder="Course name"
                />
                <TextField
                  label="Notes (optional)"
                  value={newCourseNotes}
                  onChangeText={setNewCourseNotes}
                  multiline
                  numberOfLines={3}
                />
                <View style={[styles.addCourseActions, { gap: t.space2, marginTop: t.space2 }]}>
                  <Button
                    title="Cancel"
                    variant="secondary"
                    onPress={() => {
                      setShowAddCourse(false);
                      setNewCourseName('');
                      setNewCourseNotes('');
                    }}
                  />
                  <Button
                    title="Save course"
                    loading={createCourseMut.isPending}
                    onPress={() => createCourseMut.mutate()}
                  />
                </View>
              </Card>
            ) : null}
          </>
        )}

        {step === 2 && (
          <>
            <View style={[styles.stepStack, { gap: t.space3 }]}>
              <View style={styles.backWrap}>
                <Button title="Back" variant="secondary" onPress={() => setStep(1)} />
              </View>
              <Card style={[styles.stepCard, { marginBottom: t.space1 }]}>
                <Text style={[styles.stepTitle, { color: t.text, marginBottom: t.space2 }]}>Choose a tee set</Text>
                {(teesQuery.data ?? []).length === 0 ? (
                  <Text style={[styles.emptyHint, { color: t.textSecondary }]}>
                    No tee sets yet. Add one below (default par per hole), or open the course to customize
                    yards and par first.
                  </Text>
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
                        setTrackShotStats(true);
                        setStep(3);
                      }}
                      style={({ pressed }) => [
                        styles.pickRow,
                        {
                          opacity: pressed ? 0.88 : 1,
                          borderColor: teeSetId === item.id ? t.primary : t.border,
                          backgroundColor: teeSetId === item.id ? t.primaryMuted : t.canvasElevated,
                          borderRadius: t.radiusMd,
                          marginBottom: t.space2,
                          padding: t.space3,
                        },
                      ]}
                      accessibilityRole="button">
                      <Text style={styles.pickTitle}>{item.name}</Text>
                      <Text style={styles.pickSub}>{item.holeCount} holes</Text>
                    </Pressable>
                  ))
                )}
              </Card>
              {(teesQuery.data ?? []).length > 0 ? (
                <Button
                  title={showAddTee ? 'Hide new tee set' : 'Add new tee set'}
                  variant="secondary"
                  onPress={() => {
                    setShowAddTee((v) => {
                      if (v) setNewTeeName('');
                      return !v;
                    });
                  }}
                />
              ) : null}
              {(teesQuery.data ?? []).length === 0 || showAddTee ? (
                <Card style={styles.stepCard}>
                  <Text style={[styles.stepTitle, { color: t.text, marginBottom: t.space2 }]}>New tee set</Text>
                  <TextField
                    label="Tee name"
                    value={newTeeName}
                    onChangeText={setNewTeeName}
                    placeholder="White"
                  />
                  <View style={[styles.seg, { gap: t.space2, marginBottom: t.space3 }]}>
                    <Pressable
                      onPress={() => setNewTeeHoleCount(9)}
                      style={({ pressed }) => [
                        styles.segBtn,
                        {
                          opacity: pressed ? 0.9 : 1,
                          borderColor: newTeeHoleCount === 9 ? t.primary : t.border,
                          backgroundColor: newTeeHoleCount === 9 ? t.primary : t.canvasElevated,
                          borderRadius: t.radiusMd,
                          paddingVertical: t.space3,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: newTeeHoleCount === 9 }}>
                      <Text
                        style={
                          newTeeHoleCount === 9
                            ? { color: t.textInverse, fontWeight: '700' as const }
                            : { color: t.text }
                        }>
                        9 holes
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setNewTeeHoleCount(18)}
                      style={({ pressed }) => [
                        styles.segBtn,
                        {
                          opacity: pressed ? 0.9 : 1,
                          borderColor: newTeeHoleCount === 18 ? t.primary : t.border,
                          backgroundColor: newTeeHoleCount === 18 ? t.primary : t.canvasElevated,
                          borderRadius: t.radiusMd,
                          paddingVertical: t.space3,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: newTeeHoleCount === 18 }}>
                      <Text
                        style={
                          newTeeHoleCount === 18
                            ? { color: t.textInverse, fontWeight: '700' as const }
                            : { color: t.text }
                        }>
                        18 holes
                      </Text>
                    </Pressable>
                  </View>
                  <View style={[styles.addTeeActions, { gap: t.space2, marginTop: t.space2 }]}>
                    {(teesQuery.data ?? []).length > 0 ? (
                      <Button
                        title="Cancel"
                        variant="secondary"
                        onPress={() => {
                          setShowAddTee(false);
                          setNewTeeName('');
                        }}
                      />
                    ) : null}
                    <Button
                      title="Add tee set"
                      loading={createTeeMut.isPending}
                      onPress={() => createTeeMut.mutate()}
                    />
                  </View>
                </Card>
              ) : null}
              <Button
                title="Open selected course"
                variant="secondary"
                onPress={() => {
                  if (!courseId) return;
                  router.push(`/courses/${courseId}`);
                }}
              />
            </View>
          </>
        )}

        {step === 3 && (
          <>
            <View style={[styles.stepStack, { gap: t.space3 }]}>
              <View style={styles.backWrap}>
                <Button title="Back" variant="secondary" onPress={() => setStep(2)} />
              </View>
              <Card style={styles.stepCard}>
                <Text style={[styles.stepTitle, { color: t.text, marginBottom: t.space2 }]}>Date and notes</Text>
                <Text style={[styles.label, { color: t.textSecondary }]}>Date played</Text>
                <Pressable
                  onPress={() => setShowDate(true)}
                  style={({ pressed }) => [
                    styles.dateBtn,
                    {
                      opacity: pressed ? 0.9 : 1,
                      borderColor: t.border,
                      backgroundColor: t.canvasElevated,
                      borderRadius: t.radiusMd,
                      padding: t.space3,
                      marginBottom: t.space3,
                    },
                  ]}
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
                    {...(Platform.OS === 'ios'
                      ? {
                          textColor: t.text,
                          themeVariant: colorScheme === 'dark' ? ('dark' as const) : ('light' as const),
                        }
                      : {})}
                  />
                )}
                <TextField label="Notes (optional)" value={notes} onChangeText={setNotes} multiline />
              </Card>
              <Button title="Enter scores" onPress={goScores} />
            </View>
          </>
        )}

        {step === 4 && (
          <>
            <View style={styles.backWrap}>
              <Button title="Back" variant="secondary" onPress={() => setStep(3)} />
            </View>
            {teeHolesQuery.isLoading ? (
              <Text>Loading tee…</Text>
            ) : (
              <>
                <View
                  style={[
                    styles.totalBanner,
                    {
                      backgroundColor: t.surfaceMuted,
                      borderColor: t.border,
                      borderRadius: t.radiusMd,
                      paddingVertical: t.space3,
                      paddingHorizontal: t.space3,
                      marginTop: t.space2,
                      marginBottom: t.space3,
                    },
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
                  <SectionHeader title="Front nine" subtitle="Holes 1–9" style={{ marginTop: t.space3 }} />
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
                <Card
                  style={[
                    styles.saveWrapCard,
                    {
                      marginTop: t.space3,
                      marginBottom: t.space2,
                      borderColor: t.border,
                      backgroundColor: t.surface,
                      borderRadius: t.radiusMd,
                    },
                  ]}>
                  <Text style={[styles.saveWrapTitle, { color: t.text }]}>Ready to save?</Text>
                  <Text style={[styles.saveWrapHint, { color: t.textMuted }]}>
                    Review hole entries above, then save your round.
                  </Text>
                  <Button title="Save round" loading={save.isPending} onPress={() => save.mutate()} />
                </Card>
              </>
            )}
          </>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  stepChip: {
    borderWidth: 1,
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  step: { fontSize: 14, fontWeight: '600' },
  stepCard: {},
  stepStack: {},
  backWrap: { marginBottom: 2 },
  emptyHint: { fontSize: 14, lineHeight: 20 },
  addCourseActions: { flexDirection: 'row' },
  addTeeActions: { flexDirection: 'row' },
  seg: { flexDirection: 'row' },
  segBtn: {
    flex: 1,
    borderWidth: 1,
    alignItems: 'center',
  },
  stepTitle: { fontSize: 16, fontWeight: '800' },
  pickRow: {
    borderWidth: 1,
  },
  pickTitle: { fontSize: 17, fontWeight: '600' },
  pickSub: { marginTop: 4, fontSize: 13, opacity: 0.75 },
  label: { fontWeight: '600', marginBottom: 8 },
  dateBtn: {
    borderWidth: 1,
  },
  dateTxt: { fontSize: 16, fontWeight: '600' },
  totalBanner: {
    borderWidth: 1,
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
  saveWrapCard: { borderWidth: 1 },
  saveWrapTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  saveWrapHint: { fontSize: 13, lineHeight: 18, marginBottom: 10 },
});
