import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/Themed';
import { listCourses } from '@/src/repositories/coursesRepo';
import { appTypography, fontFamily, useAppTheme } from '@/src/theme';

type CourseRow = { id: string; name: string };

type Props = {
  visible: boolean;
  selectedCourseId: string | null;
  onClose: () => void;
  onSelect: (courseId: string | null) => void;
  /** When true, show "All courses" row that calls onSelect(null). */
  showAllOption?: boolean;
  /** Modal title; defaults to "Choose course". */
  title?: string;
};

export function CourseSearchModal(props: Props) {
  const t = useAppTheme();
  const insets = useSafeAreaInsets();
  const title = props.title ?? 'Choose course';
  const showAll = props.showAllOption === true;
  const [rawSearch, setRawSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    if (!props.visible) return;
    setRawSearch('');
    setDebouncedSearch('');
  }, [props.visible]);

  useEffect(() => {
    if (!props.visible) return;
    const id = setTimeout(() => setDebouncedSearch(rawSearch.trim()), 280);
    return () => clearTimeout(id);
  }, [rawSearch, props.visible]);

  const coursesQuery = useQuery({
    queryKey: ['courses', 'picker', debouncedSearch],
    queryFn: () => listCourses(debouncedSearch || undefined),
    enabled: props.visible,
  });

  const data = (coursesQuery.data ?? []) as CourseRow[];

  const allSelected = showAll && props.selectedCourseId == null;

  const listHeader = showAll ? (
    <Pressable
      onPress={() => {
        props.onSelect(null);
        props.onClose();
      }}
      style={[
        styles.row,
        {
          borderColor: allSelected ? t.primary : t.border,
          backgroundColor: allSelected ? t.primaryMuted : t.surface,
        },
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected: allSelected }}
      accessibilityLabel="Show all courses">
      <Text style={[styles.rowName, { color: t.text }]}>All courses</Text>
    </Pressable>
  ) : null;

  return (
    <Modal visible={props.visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={props.onClose}>
      <View style={[styles.sheet, { paddingTop: insets.top + 8, backgroundColor: t.canvas }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: t.text }]}>{title}</Text>
          <Pressable
            onPress={props.onClose}
            accessibilityRole="button"
            accessibilityLabel="Close course picker"
            hitSlop={12}>
            <Text style={[styles.cancel, { color: t.primary }]}>Cancel</Text>
          </Pressable>
        </View>
        <TextInput
          placeholder="Search courses"
          placeholderTextColor={t.textMuted}
          value={rawSearch}
          onChangeText={setRawSearch}
          autoCorrect={false}
          autoCapitalize="none"
          clearButtonMode="while-editing"
          style={[
            styles.search,
            {
              borderColor: t.border,
              color: t.text,
              backgroundColor: t.canvasElevated,
              borderRadius: t.radiusMd,
            },
          ]}
        />
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            listHeader ? <View style={styles.listHeaderWrap}>{listHeader}</View> : null
          }
          ListEmptyComponent={
            coursesQuery.isLoading ? (
              <Text style={[styles.empty, { color: t.textMuted }]}>Loading…</Text>
            ) : (
              <Text style={[styles.empty, { color: t.textMuted }]}>No courses match.</Text>
            )
          }
          renderItem={({ item }) => {
            const selected = item.id === props.selectedCourseId;
            return (
              <Pressable
                onPress={() => {
                  props.onSelect(item.id);
                  props.onClose();
                }}
                style={[
                  styles.row,
                  {
                    borderColor: selected ? t.primary : t.border,
                    backgroundColor: selected ? t.primaryMuted : t.surface,
                  },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`Select ${item.name}`}>
                <Text style={[styles.rowName, { color: t.text }]} numberOfLines={2}>
                  {item.name}
                </Text>
              </Pressable>
            );
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, paddingHorizontal: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: { ...appTypography.sectionTitle },
  cancel: { ...appTypography.bodyStrong, fontSize: 16 },
  search: {
    ...appTypography.body,
    fontFamily: fontFamily.body,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: 12,
    fontSize: 16,
  },
  listHeaderWrap: { marginBottom: 8 },
  listContent: { paddingBottom: 24, gap: 8 },
  row: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  rowName: { ...appTypography.bodyStrong },
  empty: { ...appTypography.meta, textAlign: 'center', marginTop: 24 },
});
