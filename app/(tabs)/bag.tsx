import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  View,
} from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DraggableFlatList, { type RenderItemParams } from 'react-native-draggable-flatlist';

import { Text } from '@/components/Themed';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { ListEmpty } from '@/src/components/ui/ListEmpty';
import { Screen } from '@/src/components/ui/Screen';
import { SectionHeader } from '@/src/components/ui/SectionHeader';
import { TextField } from '@/src/components/ui/TextField';
import { MAX_BAG_CARRY_YARDS, MIN_BAG_CARRY_YARDS } from '@/src/constants/limits';
import type { BagClub } from '@/src/domain/models';
import { useAppTheme } from '@/src/theme';
import {
  createBagClub,
  listBagClubs,
  reorderBagClubs,
  softDeleteBagClub,
  updateBagClub,
} from '@/src/repositories/bagRepo';

type ModalMode = 'closed' | 'add' | 'edit';

function CompactClubRow({
  club,
  onEdit,
  drag,
  isActive,
  reorderDisabled,
}: {
  club: BagClub;
  onEdit: (c: BagClub) => void;
  drag: () => void;
  isActive: boolean;
  reorderDisabled: boolean;
}) {
  const t = useAppTheme();
  return (
    <Card
      style={[
        styles.compactRow,
        {
          borderColor: t.border,
          borderRadius: t.radiusMd,
          paddingVertical: t.space3,
          paddingHorizontal: t.space4,
          backgroundColor: isActive ? t.primaryMuted : t.surface,
        },
      ]}>
      <Pressable
        style={styles.compactMain}
        onPress={() => onEdit(club)}
        onLongPress={drag}
        disabled={reorderDisabled}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${club.label}. Long press and drag to reorder.`}>
        <Text style={[styles.compactLabel, { color: t.text }]} numberOfLines={1}>
          {club.label}
        </Text>
        <Text style={[styles.compactYards, { color: t.textSecondary }]}>{club.carryYards} yd</Text>
      </Pressable>
      <View style={styles.compactReorder}>
        <Pressable
          onPressIn={drag}
          disabled={reorderDisabled}
          style={({ pressed }) => [
            styles.compactIconBtn,
            { opacity: reorderDisabled ? 0.35 : pressed ? 0.7 : 1 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Drag to reorder club">
          <FontAwesome name="bars" size={16} color={t.primary} />
        </Pressable>
      </View>
    </Card>
  );
}

export default function BagScreen() {
  const t = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const qc = useQueryClient();
  const [modalMode, setModalMode] = useState<ModalMode>('closed');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState('');
  const [draftCarry, setDraftCarry] = useState('');
  const [clubs, setClubs] = useState<BagClub[]>([]);

  const listQuery = useQuery({
    queryKey: ['bagClubs'],
    queryFn: () => listBagClubs(),
  });

  const closeModal = useCallback(() => {
    setModalMode('closed');
    setEditingId(null);
    setDraftLabel('');
    setDraftCarry('');
  }, []);

  const openAdd = useCallback(() => {
    setModalMode('add');
    setEditingId(null);
    setDraftLabel('');
    setDraftCarry('');
  }, []);

  const openEdit = useCallback((club: BagClub) => {
    setModalMode('edit');
    setEditingId(club.id);
    setDraftLabel(club.label);
    setDraftCarry(String(club.carryYards));
  }, []);

  const reorderMut = useMutation({
    mutationFn: (orderedIds: string[]) => reorderBagClubs(orderedIds),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bagClubs'] }),
    onError: async (e: Error) => {
      Alert.alert('Could not reorder', e.message);
      await qc.invalidateQueries({ queryKey: ['bagClubs'] });
    },
  });

  const saveMut = useMutation({
    mutationFn: async (payload: { mode: ModalMode; id: string | null; label: string; carry: string }) => {
      const name = payload.label.trim();
      if (!name) throw new Error('Club name is required');
      const y = parseInt(payload.carry, 10);
      if (!Number.isFinite(y)) throw new Error('Enter carry distance in yards.');
      if (payload.mode === 'add') {
        return createBagClub({ label: name, carryYards: y });
      }
      if (payload.mode === 'edit' && payload.id) {
        await updateBagClub(payload.id, { label: name, carryYards: y });
        return;
      }
      throw new Error('Invalid state');
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['bagClubs'] });
      closeModal();
    },
    onError: (e: Error) => Alert.alert('Could not save', e.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => softDeleteBagClub(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['bagClubs'] });
      closeModal();
    },
    onError: (e: Error) => Alert.alert('Could not delete', e.message),
  });

  const confirmDelete = () => {
    const id = editingId;
    const label = draftLabel.trim() || 'this club';
    if (!id) return;
    Alert.alert('Remove club?', `"${label}" will be removed from your bag.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => deleteMut.mutate(id) },
    ]);
  };

  const onSavePress = () => {
    if (!draftLabel.trim()) {
      Alert.alert('Club', 'Enter a club name.');
      return;
    }
    const y = parseInt(draftCarry, 10);
    if (!Number.isFinite(y)) {
      Alert.alert('Carry', 'Enter carry distance in yards.');
      return;
    }
    saveMut.mutate({ mode: modalMode, id: editingId, label: draftLabel, carry: draftCarry });
  };

  useEffect(() => {
    setClubs(listQuery.data ?? []);
  }, [listQuery.data]);

  const modalOpen = modalMode !== 'closed';

  return (
    <>
      <Stack.Screen
        options={{
          title: 'My bag',
          headerLeft: () => (
            <Pressable
              onPress={() => {
                if (router.canGoBack()) router.back();
                else router.replace('/');
              }}
              style={{ paddingVertical: 8, paddingHorizontal: 16 }}
              accessibilityRole="button"
              accessibilityLabel="Back to Golf Log">
              <RNText style={{ fontSize: 17, fontWeight: '600', color: t.text }}>Back</RNText>
            </Pressable>
          ),
          headerRight: () => (
            <Pressable
              onPress={openAdd}
              style={{ paddingHorizontal: 14 }}
              accessibilityRole="button"
              accessibilityLabel="Add club">
              <FontAwesome name="plus" size={22} color={t.primary} />
            </Pressable>
          ),
        }}
      />
      <Screen>
        <SectionHeader
          title="Carry yardages"
          subtitle="Tap a row to edit. Long press and drag to reorder."
        />

        {listQuery.isLoading ? (
          <ListEmpty title="Loading…" />
        ) : clubs.length === 0 ? (
          <ListEmpty title="No clubs yet" subtitle="Tap + above to add your first club." />
        ) : (
          <DraggableFlatList
            data={clubs}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: t.space4 }}
            refreshing={listQuery.isFetching}
            onRefresh={() => {
              void listQuery.refetch();
            }}
            ItemSeparatorComponent={() => <View style={{ height: t.space2 }} />}
            onDragEnd={({ data, from, to }) => {
              setClubs(data);
              if (from === to) return;
              reorderMut.mutate(data.map((x) => x.id));
            }}
            renderItem={({ item, drag, isActive }: RenderItemParams<BagClub>) => (
              <CompactClubRow
                club={item}
                onEdit={openEdit}
                drag={drag}
                isActive={isActive}
                reorderDisabled={reorderMut.isPending || saveMut.isPending || deleteMut.isPending}
              />
            )}
          />
        )}
      </Screen>

      <Modal
        visible={modalOpen}
        animationType="slide"
        transparent
        onRequestClose={closeModal}>
        <KeyboardAvoidingView
          style={styles.modalRoot}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={0}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={closeModal}
            accessibilityRole="button"
            accessibilityLabel="Dismiss"
          />
          <View
            style={[
              styles.modalSheetWrap,
              { paddingBottom: 28 + insets.bottom },
            ]}
            pointerEvents="box-none">
            <Card
              style={[
                styles.modalCard,
                { borderColor: t.border, backgroundColor: t.canvasElevated },
              ]}>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
                contentContainerStyle={styles.modalScrollContent}>
                <Text style={[styles.modalTitle, { color: t.text }]}>
                  {modalMode === 'add' ? 'Add club' : 'Edit club'}
                </Text>
                <TextField label="Club" value={draftLabel} onChangeText={setDraftLabel} placeholder="Driver" />
                <TextField
                  label="Carry (yards)"
                  value={draftCarry}
                  onChangeText={(v) => setDraftCarry(v.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  placeholder={`${MIN_BAG_CARRY_YARDS}–${MAX_BAG_CARRY_YARDS}`}
                />
                <View style={styles.modalActions}>
                  <Button title="Cancel" variant="secondary" onPress={closeModal} disabled={saveMut.isPending} />
                  {modalMode === 'edit' ? (
                    <Button
                      title="Remove"
                      variant="danger"
                      loading={deleteMut.isPending}
                      disabled={saveMut.isPending}
                      onPress={confirmDelete}
                    />
                  ) : null}
                  <Button title="Save" loading={saveMut.isPending} onPress={onSavePress} />
                </View>
              </ScrollView>
            </Card>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  compactMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
    paddingRight: 10,
    gap: 12,
  },
  compactLabel: { flex: 1, fontSize: 16, fontWeight: '700' },
  compactYards: { fontSize: 15, fontWeight: '700', minWidth: 56, textAlign: 'right' },
  compactReorder: { flexDirection: 'column', justifyContent: 'center' },
  compactIconBtn: { paddingVertical: 8, paddingHorizontal: 8 },
  modalRoot: { flex: 1 },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  modalSheetWrap: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
  },
  modalCard: {
    padding: 0,
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  modalScrollContent: {
    padding: 16,
    paddingBottom: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 12 },
  modalActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
    justifyContent: 'flex-end',
  },
});
