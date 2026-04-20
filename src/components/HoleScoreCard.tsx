import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/Themed';
import { MAX_PUTTS, MAX_STROKES, MIN_PUTTS, MIN_STROKES } from '@/src/constants/limits';
import { Card } from '@/src/components/ui/Card';
import { SegmentedBool } from '@/src/components/ui/SegmentedBool';
import { useAppTheme, type AppTokens } from '@/src/theme';

function strokeStepStyle(t: AppTokens) {
  return {
    width: 48,
    height: 48,
    borderRadius: t.radiusMd,
    backgroundColor: t.primaryMuted,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: t.border,
  };
}

function FairwayNotApplicable() {
  const t = useAppTheme();
  return (
    <View style={styles.firBlock}>
      <Text style={[styles.firNaLabel, { color: t.textMuted }]}>FIR</Text>
      <View style={[styles.firPill, { borderColor: t.border, backgroundColor: t.surfaceMuted }]}>
        <Text style={[styles.firPillTxt, { color: t.textSecondary }]}>Par 3</Text>
      </View>
    </View>
  );
}

export type HoleScoreCardProps = {
  holeNumber: number;
  par: number;
  yards: number | null;
  strokes: string;
  gir: 0 | 1 | null;
  fir: 0 | 1 | null;
  putts: string;
  /** When true, only strokes vs par are shown (GIR/FIR/putts hidden). */
  scoresOnly?: boolean;
  onChangeStrokes: (v: string) => void;
  onIncrementStrokes: () => void;
  onDecrementStrokes: () => void;
  onGir: (v: 0 | 1) => void;
  onFir: (v: 0 | 1) => void;
  onChangePutts: (v: string) => void;
};

export function HoleScoreCard(props: HoleScoreCardProps) {
  const t = useAppTheme();
  const diff =
    props.strokes === '' ? null : Number.parseInt(props.strokes, 10) - props.par;

  const puttNum = Number.parseInt(props.putts, 10);
  const puttBase = Number.isInteger(puttNum) ? puttNum : 0;

  const bumpPutts = (delta: number) => {
    const next = Math.min(MAX_PUTTS, Math.max(MIN_PUTTS, puttBase + delta));
    props.onChangePutts(String(next));
  };

  return (
    <Card elevated style={{ marginBottom: t.space3 }}>
      <View style={[styles.headRow, { marginBottom: t.space3, gap: t.space2 }]}>
        <Text style={[styles.holeTitle, { color: t.text }]}>Hole {props.holeNumber}</Text>
        <Text style={[styles.headMeta, { color: t.textSecondary }]}>Par {props.par}</Text>
        <Text style={[styles.headMeta, { color: t.textMuted }]}>
          {props.yards != null ? `${props.yards} yds` : '—'}
        </Text>
      </View>

      <View style={[styles.scoreRow, { gap: t.space3 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease strokes hole ${props.holeNumber}`}
          onPress={props.onDecrementStrokes}
          style={({ pressed }) => [strokeStepStyle(t), pressed && { opacity: 0.82 }]}>
          <Text style={[styles.stepSym, { color: t.primary }]}>−</Text>
        </Pressable>
        <TextInput
          keyboardType="number-pad"
          accessibilityLabel={`Strokes hole ${props.holeNumber}`}
          value={props.strokes}
          onChangeText={props.onChangeStrokes}
          style={[
            styles.strokeInput,
            {
              borderColor: t.border,
              color: t.text,
              backgroundColor: t.canvasElevated,
              borderRadius: t.radiusMd,
              paddingVertical: t.space3,
            },
          ]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase strokes hole ${props.holeNumber}`}
          onPress={props.onIncrementStrokes}
          style={({ pressed }) => [strokeStepStyle(t), pressed && { opacity: 0.82 }]}>
          <Text style={[styles.stepSym, { color: t.primary }]}>+</Text>
        </Pressable>
      </View>
      <Text style={[styles.diffLine, { color: t.textSecondary, marginTop: t.space2 }]}>
        vs par:{' '}
        <Text style={{ fontWeight: '700', color: t.text }}>
          {diff === null || Number.isNaN(diff) ? '—' : diff > 0 ? `+${diff}` : `${diff}`}
        </Text>
      </Text>

      {props.scoresOnly ? null : (
      <View style={[styles.statsCol, { marginTop: t.space3, gap: t.space3 }]}>
        <View style={styles.statBlock}>
          <SegmentedBool
            fullWidth
            label="GIR"
            value={props.gir}
            onChange={props.onGir}
            falseLabel="Miss"
            trueLabel="Hit"
            accessibilityHole={props.holeNumber}
            accessibilitySuffix="green in regulation"
          />
        </View>
        <View style={styles.statBlock}>
          {props.par === 3 ? (
            <FairwayNotApplicable />
          ) : (
            <SegmentedBool
              fullWidth
              label="FIR"
              value={props.fir}
              onChange={props.onFir}
              falseLabel="Miss"
              trueLabel="Hit"
              accessibilityHole={props.holeNumber}
              accessibilitySuffix="fairway in regulation"
            />
          )}
        </View>
        <View style={styles.statBlock}>
          <Text style={[styles.puttsLabel, { color: t.textMuted, marginBottom: t.space2 }]}>PUTTS</Text>
          <View style={[styles.puttsControls, { gap: t.space2 }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Decrease putts hole ${props.holeNumber}`}
              onPress={() => bumpPutts(-1)}
              style={({ pressed }) => [
                styles.puttBtn,
                {
                  borderColor: t.border,
                  backgroundColor: t.primaryMuted,
                  opacity: puttBase <= MIN_PUTTS ? 0.35 : pressed ? 0.82 : 1,
                },
              ]}
              disabled={puttBase <= MIN_PUTTS}>
              <Text style={[styles.puttBtnTxt, { color: t.primary }]}>−</Text>
            </Pressable>
            <TextInput
              keyboardType="number-pad"
              accessibilityLabel={`Putts hole ${props.holeNumber}`}
              value={props.putts}
              onChangeText={props.onChangePutts}
              style={[
                styles.puttsInput,
                {
                  borderColor: t.border,
                  color: t.text,
                  backgroundColor: t.canvasElevated,
                  borderRadius: t.radiusSm,
                  paddingVertical: t.space3,
                },
              ]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Increase putts hole ${props.holeNumber}`}
              onPress={() => bumpPutts(1)}
              style={({ pressed }) => [
                styles.puttBtn,
                {
                  borderColor: t.border,
                  backgroundColor: t.primaryMuted,
                  opacity: puttBase >= MAX_PUTTS ? 0.35 : pressed ? 0.82 : 1,
                },
              ]}
              disabled={puttBase >= MAX_PUTTS}>
              <Text style={[styles.puttBtnTxt, { color: t.primary }]}>+</Text>
            </Pressable>
          </View>
        </View>
      </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  headRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  holeTitle: { fontSize: 20, fontWeight: '800', flex: 1 },
  headMeta: { fontSize: 14, fontWeight: '600' },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  strokeInput: {
    minWidth: 64,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '800',
  },
  diffLine: { fontSize: 14 },
  statsCol: { width: '100%' },
  statBlock: { width: '100%' },
  firBlock: { width: '100%' },
  firNaLabel: { fontSize: 11, fontWeight: '700', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  firPill: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  firPillTxt: { fontSize: 13, fontWeight: '600' },
  puttsLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  puttsControls: { flexDirection: 'row', alignItems: 'center', flexWrap: 'nowrap' },
  puttBtn: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  puttBtnTxt: { fontSize: 22, fontWeight: '700' },
  puttsInput: {
    flex: 1,
    minWidth: 56,
    maxWidth: 120,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
  },
  stepSym: { fontSize: 24, fontWeight: '700' },
});
