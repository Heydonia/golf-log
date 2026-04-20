import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import { Text } from '@/components/Themed';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Screen } from '@/src/components/ui/Screen';
import { SectionHeader } from '@/src/components/ui/SectionHeader';
import {
  buildBackupPayload,
  deleteAllUserData,
  getBackupPreview,
  getLastBackupAt,
  mergeDataFromBackup,
  replaceAllDataFromBackup,
  setLastBackupAt,
} from '@/src/repositories/backupRepo';
import { deleteDemoData, seedDemoData } from '@/src/repositories/seed';
import type { ColorSchemePreference } from '@/src/theme/ColorSchemeProvider';
import { useColorSchemePreference } from '@/src/theme/ColorSchemeProvider';
import { appTypography, fontFamily, useAppTheme } from '@/src/theme';
import { hapticImpactLight } from '@/src/utils/haptics';
import { useState } from 'react';

export default function SettingsScreen() {
  const t = useAppTheme();
  const { preference, setPreference } = useColorSchemePreference();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const backupStampQuery = useQuery({
    queryKey: ['settings', 'lastBackupAt'],
    queryFn: () => getLastBackupAt(),
  });

  const onSeed = async () => {
    try {
      const r = await seedDemoData();
      if (r.skipped) {
        Alert.alert(
          'Seed',
          'Demo data is already installed, or an older demo course is still present. Delete demo data first to re-seed.',
        );
      } else {
        Alert.alert(
          'Seed',
          'Added 6 demo courses (18 holes each), 40 rounds with GIR, FIR, and putts (including 10 in the current year), and a full 14-club bag with carry yardages.',
        );
      }
      await qc.invalidateQueries();
    } catch (e) {
      Alert.alert('Seed failed', String(e));
    }
  };

  const onDeleteDemoData = () => {
    Alert.alert(
      'Delete demo data?',
      'This removes all seeded demo courses, their rounds, and demo bag clubs. Your other data is kept.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete demo data',
          style: 'destructive',
          onPress: () => void runDeleteDemoData(),
        },
      ],
    );
  };

  const runDeleteDemoData = async () => {
    try {
      setBusy(true);
      const result = await deleteDemoData();
      await qc.invalidateQueries();
      if (!result.deleted) {
        Alert.alert('Delete demo data', 'No seeded demo data was found.');
      } else {
        Alert.alert(
          'Delete demo data',
          result.roundsDeleted > 0
            ? `Removed demo courses (${result.roundsDeleted} rounds) and demo bag clubs.`
            : 'Removed demo bag clubs (no demo courses were on this device).',
        );
      }
    } catch (e) {
      Alert.alert('Delete failed', String(e));
    } finally {
      setBusy(false);
    }
  };

  const onExport = async () => {
    try {
      setBusy(true);
      const payload = await buildBackupPayload();
      const json = JSON.stringify(payload, null, 2);
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const baseDir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
      if (!baseDir) {
        throw new Error('No writable directory available on this device.');
      }
      const path = `${baseDir}golf-log-backup-${stamp}.json`;
      await FileSystem.writeAsStringAsync(path, json, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(path, {
          dialogTitle: 'Export Golf Log data',
          mimeType: 'application/json',
          UTI: 'public.json',
        });
      } else {
        Alert.alert('Exported', `Backup saved to:\n${path}`);
      }
      await setLastBackupAt(payload.exportedAt);
      await qc.invalidateQueries({ queryKey: ['settings', 'lastBackupAt'] });
    } catch (e) {
      Alert.alert('Export failed', String(e));
    } finally {
      setBusy(false);
    }
  };

  const runImportReplaceAll = async (parsed: unknown) => {
    try {
      setBusy(true);
      await replaceAllDataFromBackup(parsed);
      await qc.invalidateQueries();
      Alert.alert(
        'Import complete',
        'Backup imported successfully. Existing local golf data (including bag clubs) was replaced.',
      );
    } catch (e) {
      Alert.alert('Import failed', String(e));
    } finally {
      setBusy(false);
    }
  };

  const runImportMerge = async (parsed: unknown) => {
    try {
      setBusy(true);
      await mergeDataFromBackup(parsed);
      await qc.invalidateQueries();
      Alert.alert('Merge complete', 'Backup rows were merged into your local data.');
    } catch (e) {
      Alert.alert('Merge failed', String(e));
    } finally {
      setBusy(false);
    }
  };

  const backupPreviewSummary = (preview: ReturnType<typeof getBackupPreview>) =>
    [
      `Backup format: v${preview.formatVersion}`,
      `Exported: ${new Date(preview.exportedAt).toLocaleString()}`,
      `Courses: ${preview.counts.courses}`,
      `Tee sets: ${preview.counts.teeSets}`,
      `Tee holes: ${preview.counts.teeHoles}`,
      `Rounds: ${preview.counts.rounds}`,
      `Round holes: ${preview.counts.roundHoles}`,
      `Bag clubs: ${preview.counts.bagClubs}`,
    ].join('\n');

  const onImportReplaceAll = () => {
    void (async () => {
      try {
        setBusy(true);
        const pick = await DocumentPicker.getDocumentAsync({
          type: 'application/json',
          copyToCacheDirectory: true,
          multiple: false,
        });
        if (pick.canceled) return;
        const asset = pick.assets?.[0];
        if (!asset?.uri) {
          throw new Error('No backup file selected.');
        }
        const raw = await FileSystem.readAsStringAsync(asset.uri, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        const parsed = JSON.parse(raw) as unknown;
        const preview = getBackupPreview(parsed);
        const summary = backupPreviewSummary(preview);
        Alert.alert(
          'Replace all local data?',
          `${summary}\n\nThis deletes all golf data on this device (courses, tees, rounds, bag clubs, and pending sync jobs) and replaces it with this file. v1 backups have no bag clubs.`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Replace all', style: 'destructive', onPress: () => void runImportReplaceAll(parsed) },
          ],
        );
      } catch (e) {
        Alert.alert('Import failed', String(e));
      } finally {
        setBusy(false);
      }
    })();
  };

  const onImportMerge = () => {
    void (async () => {
      try {
        setBusy(true);
        const pick = await DocumentPicker.getDocumentAsync({
          type: 'application/json',
          copyToCacheDirectory: true,
          multiple: false,
        });
        if (pick.canceled) return;
        const asset = pick.assets?.[0];
        if (!asset?.uri) {
          throw new Error('No backup file selected.');
        }
        const raw = await FileSystem.readAsStringAsync(asset.uri, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        const parsed = JSON.parse(raw) as unknown;
        const preview = getBackupPreview(parsed);
        const summary = backupPreviewSummary(preview);
        Alert.alert(
          'Merge backup into local data?',
          `${summary}\n\nRows with the same id or natural key (for example a tee set’s course + name, or a hole line for a round) are overwritten by the backup. Other rows are kept. v1 backups merge courses and rounds only (no bag clubs in file).`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Merge', onPress: () => void runImportMerge(parsed) },
          ],
        );
      } catch (e) {
        Alert.alert('Merge failed', String(e));
      } finally {
        setBusy(false);
      }
    })();
  };

  const runDeleteAllUserData = async () => {
    try {
      setBusy(true);
      await deleteAllUserData();
      await qc.invalidateQueries();
      Alert.alert('Data deleted', 'All golf data on this device has been removed.');
    } catch (e) {
      Alert.alert('Delete failed', String(e));
    } finally {
      setBusy(false);
    }
  };

  const onDeleteAllUserData = () => {
    Alert.alert(
      'Delete all golf data?',
      'This permanently removes all courses, tee sets, rounds, bag clubs, and local backup/sync metadata from this device. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Confirm delete',
              'Tap Delete everything to erase all golf data. You cannot recover it.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete everything',
                  style: 'destructive',
                  onPress: () => void runDeleteAllUserData(),
                },
              ],
            );
          },
        },
      ],
    );
  };

  const lastExportedLabel =
    backupStampQuery.data != null ? new Date(backupStampQuery.data).toLocaleString() : 'Never';

  return (
    <>
      <Stack.Screen options={{ title: 'Settings' }} />
      <Screen scroll>
        <SectionHeader
          title="Appearance"
          subtitle="Light, dark, or follow the system."
          style={{ marginTop: t.space2 }}
        />
        <Card elevated style={{ marginBottom: t.space2 }}>
          <View style={[styles.chips, { gap: t.space2, marginBottom: 0 }]}>
            {(
              [
                ['light', 'Light'] as const,
                ['dark', 'Dark'] as const,
                ['system', 'System'] as const,
              ] satisfies readonly (readonly [ColorSchemePreference, string])[]
            ).map(([key, label]) => {
              const selected = preference === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => {
                    hapticImpactLight();
                    void setPreference(key);
                  }}
                  style={[
                    styles.chip,
                    {
                      borderColor: selected ? t.primary : t.border,
                      backgroundColor: selected ? t.primary : t.canvasElevated,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Appearance ${label}`}>
                  <Text
                    style={
                      selected
                        ? [styles.chipLabelSelected, { color: t.textInverse }]
                        : [styles.chipLabel, { color: t.text }]
                    }>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <SectionHeader
          title="Backup & import"
          subtitle="Export v2 JSON (includes bag clubs), or import from a backup file."
        />
        <Card>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: t.space3,
              marginBottom: t.space4,
            }}>
            <Text style={[styles.meta, { color: t.textMuted }]}>Last exported</Text>
            <Text
              style={[styles.meta, styles.metaValue, { color: t.textSecondary }]}
              numberOfLines={2}>
              {lastExportedLabel}
            </Text>
          </View>

          <Button
            title="Export data"
            variant="secondary"
            onPress={() => void onExport()}
            loading={busy}
            disabled={busy}
          />

          <View
            style={{
              height: StyleSheet.hairlineWidth,
              backgroundColor: t.divider,
              marginVertical: t.space3,
            }}
          />

          <Text style={[styles.meta, { color: t.textMuted, marginBottom: t.space3 }]}>
            Import a JSON backup file
          </Text>
          <View style={{ gap: t.space3 }}>
            <Button
              title="Import data (merge)"
              variant="secondary"
              onPress={onImportMerge}
              loading={busy}
              disabled={busy}
            />
            <Button
              title="Import data (replace all)"
              variant="danger"
              onPress={onImportReplaceAll}
              loading={busy}
              disabled={busy}
            />
          </View>
        </Card>

        {__DEV__ ? (
          <>
            <SectionHeader
              title="Developer"
              subtitle="Tools for local testing builds."
            />
            <Card>
              <View style={{ gap: t.space3 }}>
                <Button title="Load demo data" variant="secondary" onPress={onSeed} disabled={busy} />
                <Button
                  title="Delete demo data"
                  variant="danger"
                  onPress={onDeleteDemoData}
                  disabled={busy}
                />
              </View>
            </Card>
          </>
        ) : null}

        <Card
          style={{
            marginTop: t.space5,
            borderColor: t.danger,
            borderWidth: 1,
          }}>
          <Button
            title="Delete all golf data"
            variant="danger"
            onPress={onDeleteAllUserData}
            loading={busy}
            disabled={busy}
          />
        </Card>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 22,
    borderWidth: 1,
    maxWidth: '100%',
  },
  chipLabel: { ...appTypography.meta },
  chipLabelSelected: { ...appTypography.meta, fontFamily: fontFamily.bodyBold },
  meta: { ...appTypography.meta, flexShrink: 0 },
  metaValue: { flex: 1, textAlign: 'right' },
});
