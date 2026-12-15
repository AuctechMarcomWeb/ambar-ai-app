// Unit Master (SUPERADMIN / ADMIN) – real /units API.
// Only ACTIVE units created here appear in the TM / Dispatch unit dropdown (no defaults).
import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';

import colors from '../../../themes/colors';
import { toast } from '../../../utils/workflow';
import { SubShell } from '../../../components/Workflow/Shells';
import { SectionCard, Pill, EmptyState, Sheet, Field, ChipSelect, PrimaryButton, GhostButton, InfoNote } from '../../../components/Workflow/WorkflowUI';
import { listUnits, createUnit, updateUnit, updateUnitStatus, deleteUnit } from '../../../api/units';

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'INACTIVE', label: 'Inactive' },
];

// Same categories as the existing DB / web admin units
const CATEGORIES = ['Weight', 'Volume', 'Count', 'Length'];
const emptyForm = () => ({ unitSymbol: '', unitName: '', unitCategory: '', description: '' });

const UnitMasterScreen = ({ navigation }) => {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [sheet, setSheet] = useState(null); // null | { mode: 'add' } | { mode: 'edit', unit }
  const [form, setForm] = useState(emptyForm());
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const load = useCallback(async () => {
    const res = await listUnits();
    if (res.success && Array.isArray(res.data)) {
      setUnits(res.data);
    } else if (!res.success) {
      toast(res.message || 'Could not load units');
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return units.filter(
      u =>
        (filter === 'ALL' || u.status === filter) &&
        (!q || [u.unitSymbol, u.unitName, u.unitId].some(x => String(x || '').toLowerCase().includes(q))),
    );
  }, [units, search, filter]);

  const activeCount = units.filter(u => u.status === 'ACTIVE').length;
  const editing = sheet?.mode === 'edit' ? sheet.unit : null;

  const openAdd = () => {
    setForm(emptyForm());
    setSheet({ mode: 'add' });
  };

  const openEdit = unit => {
    setForm({
      unitSymbol: unit.unitSymbol || '',
      unitName: unit.unitName || '',
      unitCategory: unit.unitCategory || '',
      description: unit.description || '',
    });
    setSheet({ mode: 'edit', unit });
  };

  const close = () => {
    if (!submitting) setSheet(null);
  };

  const run = async (fn, successMsg) => {
    if (submitting) return;
    setSubmitting(true);
    const res = await fn();
    setSubmitting(false);
    if (!res.success) {
      toast(res.message || 'Request failed');
      return;
    }
    toast(successMsg);
    setSheet(null);
    load();
  };

  const onSave = () => {
    const unitSymbol = form.unitSymbol.trim().toUpperCase();
    const unitName = form.unitName.trim();
    const description = form.description.trim();
    const unitCategory = form.unitCategory;
    if (!unitSymbol) return toast('Enter unit symbol (e.g. KG)');
    if (!unitName) return toast('Enter unit name (e.g. Kilogram)');

    if (!editing) {
      return run(
        () =>
          createUnit({
            unitSymbol,
            unitName,
            ...(unitCategory ? { unitCategory } : {}),
            ...(description ? { description } : {}),
          }),
        `Unit ${unitSymbol} created`,
      );
    }

    const changes = {};
    if (unitSymbol !== editing.unitSymbol) changes.unitSymbol = unitSymbol;
    if (unitName !== editing.unitName) changes.unitName = unitName;
    if (unitCategory !== (editing.unitCategory || '')) changes.unitCategory = unitCategory || null;
    if (description !== (editing.description || '')) changes.description = description || null;
    if (!Object.keys(changes).length) {
      setSheet(null);
      return toast('No changes');
    }
    return run(() => updateUnit(editing.id, changes), `Unit ${unitSymbol} updated`);
  };

  const onToggleStatus = () => {
    const next = editing.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    run(() => updateUnitStatus(editing.id, next), `${editing.unitSymbol} ${next === 'ACTIVE' ? 'activated' : 'deactivated'}`);
  };

  const onDelete = () => {
    Alert.alert('Delete Unit', `Delete ${editing.unitSymbol} – ${editing.unitName}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => run(() => deleteUnit(editing.id), `${editing.unitSymbol} deleted`) },
    ]);
  };

  return (
    <SubShell navigation={navigation} title="Unit Master" rightIcon="plus" onRightPress={openAdd}>
      <View style={styles.search}>
        <MaterialCommunityIcons name="magnify" size={20} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search code or name…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCapitalize="characters"
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <MaterialCommunityIcons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.filters}>
        {FILTERS.map(f => {
          const on = f.key === filter;
          return (
            <TouchableOpacity key={f.key} activeOpacity={0.85} onPress={() => setFilter(f.key)} style={[styles.filter, on && styles.filterOn]}>
              <Text style={[styles.filterText, on && { color: colors.white }]}>{f.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <SectionCard title={`Units (${activeCount} active)`} icon="scale-balance" tone="green">
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ paddingVertical: 24 }} />
        ) : list.length ? (
          list.map(u => (
            <TouchableOpacity key={u.id} activeOpacity={0.85} onPress={() => openEdit(u)} style={styles.row}>
              <View style={styles.code}>
                <Text style={styles.codeText} numberOfLines={1}>{u.unitSymbol}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{u.unitName}</Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {u.unitId}
                  {u.unitCategory ? ` · ${u.unitCategory}` : ''}
                  {u.description ? ` · ${u.description}` : ''}
                </Text>
              </View>
              <Pill label={u.status === 'ACTIVE' ? 'Active' : 'Inactive'} tone={u.status === 'ACTIVE' ? 'green' : 'gold'} />
            </TouchableOpacity>
          ))
        ) : (
          <EmptyState icon="scale-balance" text={units.length ? 'No unit matches your search' : 'No units yet – tap + to add (e.g. KG, TON)'} />
        )}
      </SectionCard>

      <Sheet
        visible={!!sheet}
        onClose={close}
        title={editing ? `Edit ${editing.unitSymbol}` : 'Add Unit'}
        subtitle={editing ? editing.unitId : 'New unit for trip & material dropdowns'}
      >
        <Field
          label="Unit symbol"
          required
          value={form.unitSymbol}
          onChangeText={v => set('unitSymbol', v.toUpperCase())}
          placeholder="e.g. KG"
          autoCapitalize="characters"
          maxLength={20}
        />
        <Field label="Unit name" required value={form.unitName} onChangeText={v => set('unitName', v)} placeholder="e.g. Kilogram" maxLength={100} />
        <ChipSelect
          label="Category"
          options={CATEGORIES}
          value={form.unitCategory}
          // Tap the selected chip again to clear it
          onChange={v => set('unitCategory', v === form.unitCategory ? '' : v)}
        />
        <Field label="Description" value={form.description} onChangeText={v => set('description', v)} placeholder="Optional" maxLength={500} />
        <View style={{ height: 14 }} />
        <PrimaryButton
          label={submitting ? 'Saving…' : editing ? 'Save changes' : 'Create unit'}
          icon="content-save-outline"
          onPress={onSave}
          disabled={submitting}
        />

        {editing ? (
          <>
            <View style={{ height: 12 }} />
            {editing.status === 'INACTIVE' ? (
              <InfoNote icon="eye-off-outline" tone="gold">
                Inactive units will not appear in the Transport Manager / Dispatch dropdown.
              </InfoNote>
            ) : null}
            <View style={styles.actions}>
              <GhostButton
                label={editing.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                icon={editing.status === 'ACTIVE' ? 'toggle-switch-off-outline' : 'toggle-switch-outline'}
                onPress={onToggleStatus}
                style={{ flex: 1, justifyContent: 'center' }}
              />
              <TouchableOpacity activeOpacity={0.85} onPress={onDelete} style={styles.deleteBtn} disabled={submitting}>
                <MaterialCommunityIcons name="delete-outline" size={18} color={colors.danger} />
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : null}
      </Sheet>
    </SubShell>
  );
};

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.cardColor, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 12, paddingHorizontal: 12, height: 50, marginBottom: 10 },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.textPrimary, paddingVertical: 0 },
  filters: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  filter: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.cardColor, borderWidth: 1, borderColor: colors.neutral.border },
  filterOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  filterText: { fontSize: 12.5, fontWeight: '700', color: colors.textSecondary },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.cardColorLight, borderRadius: 14, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: colors.neutral.border },
  code: { minWidth: 52, height: 40, paddingHorizontal: 8, borderRadius: 12, backgroundColor: colors.successBg, alignItems: 'center', justifyContent: 'center' },
  codeText: { fontSize: 13, fontWeight: '800', color: colors.primary },
  name: { fontSize: 14.5, fontWeight: '800', color: colors.TitleColor },
  meta: { fontSize: 11.5, color: colors.textSecondary, marginTop: 1 },
  actions: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 10 },
  deleteBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11, borderRadius: 12, borderWidth: 1, borderColor: colors.danger, backgroundColor: colors.dangerBg },
  deleteText: { fontSize: 13, fontWeight: '800', color: colors.danger },
});

export default UnitMasterScreen;
