// Unit Master (SUPERADMIN / ADMIN) – real /units API.
// Only ACTIVE units created here appear in the TM / Dispatch unit dropdown (no defaults).
import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';

import colors from '../../../themes/colors';
import { toast } from '../../../utils/workflow';
import { SubShell } from '../../../components/Workflow/Shells';
import { SectionCard, Pill, EmptyState } from '../../../components/Workflow/WorkflowUI';
import { listUnits } from '../../../api/units';

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'INACTIVE', label: 'Inactive' },
];

const UnitMasterScreen = ({ navigation }) => {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');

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

  // Add / Edit form is a full screen
  const openAdd = () => navigation.navigate('UnitForm');
  const openEdit = unit => navigation.navigate('UnitForm', { unit });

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
});

export default UnitMasterScreen;
