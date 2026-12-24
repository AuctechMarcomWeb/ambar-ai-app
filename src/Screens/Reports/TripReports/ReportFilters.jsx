// Filters for the trip reports: Driver / Vehicle / Expense type / Company.
// A row of chips; tap one → bottom sheet with search + list. Lists come from
// GET /reports/filters (loaded once, then cached).
//
// const [filters, setFilters] = useState({})        // { driverId, vehicleId, expenseType, companyId }
// <ReportFilters show={['driver', 'vehicle', 'type']} value={filters} onChange={setFilters} />
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '../../../themes/colors';
import { Text } from '../../../components/ScaledText/ScaledText';
import { getReportFilters } from '../../../api/reports';
import useKeyboardHeight from '../../../hooks/useKeyboardHeight';

const KINDS = {
  driver: { param: 'driverId', list: 'drivers', label: 'Driver', all: 'All drivers', icon: 'account-outline', search: 'Search driver' },
  vehicle: { param: 'vehicleId', list: 'vehicles', label: 'Vehicle', all: 'All vehicles', icon: 'truck-outline', search: 'Search vehicle number' },
  type: { param: 'expenseType', list: 'expenseTypes', label: 'Expense type', all: 'All expense types', icon: 'tag-outline', search: 'Search expense type' },
  company: { param: 'companyId', list: 'companies', label: 'Company', all: 'All companies', icon: 'domain', search: 'Search company' },
};

// One load for all report screens
let cache = null;
let pending = null;
const loadOptions = async (force = false) => {
  if (cache && !force) return cache;
  if (!pending) {
    pending = getReportFilters().then(res => {
      pending = null;
      if (res.success && res.data) cache = res.data;
      return cache || { drivers: [], vehicles: [], expenseTypes: [], companies: [] };
    });
  }
  return pending;
};

const Sheet = ({ kind, options, loading, selected, onPick, onClose }) => {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardHeight();
  const [q, setQ] = useState('');
  const k = KINDS[kind];
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle
      ? options.filter(o => `${o.label} ${o.sub || ''}`.toLowerCase().includes(needle))
      : options;
  }, [options, q]);

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={s.backdrop} onPress={onClose} />
      <View style={[s.sheet, { paddingBottom: (kb || insets.bottom) + 10 }]}>
        <View style={s.handle} />
        <View style={s.sheetHead}>
          <Text style={s.sheetTitle}>Select {k.label.toLowerCase()}</Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <MaterialCommunityIcons name="close" size={22} color={Colors.TitleColor} />
          </Pressable>
        </View>
        {options.length > 6 ? (
          <View style={s.search}>
            <MaterialCommunityIcons name="magnify" size={20} color={Colors.textMuted} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder={k.search}
              placeholderTextColor={Colors.textMuted}
              style={s.searchInput}
              maxFontSizeMultiplier={1.2}
              autoCorrect={false}
            />
          </View>
        ) : null}
        {loading ? (
          <ActivityIndicator color={Colors.primary} style={s.loader} />
        ) : (
          <FlatList
            data={[{ value: null, label: k.all }, ...list]}
            keyExtractor={o => String(o.value)}
            keyboardShouldPersistTaps="handled"
            style={s.list}
            renderItem={({ item }) => {
              const on = (selected || null) === item.value;
              return (
                <Pressable onPress={() => onPick(item.value)} style={({ pressed }) => [s.option, on && s.optionOn, pressed && s.pressed]}>
                  <View style={s.flex}>
                    <Text style={[s.optionText, on && s.optionTextOn]} numberOfLines={1}>
                      {item.label}
                    </Text>
                    {item.sub ? <Text style={s.optionSub}>{item.sub}</Text> : null}
                  </View>
                  {on ? <MaterialCommunityIcons name="check" size={20} color={Colors.primary} /> : null}
                </Pressable>
              );
            }}
            ListEmptyComponent={<Text style={s.empty}>No match found</Text>}
          />
        )}
      </View>
    </Modal>
  );
};

const ReportFilters = ({ show = ['driver', 'vehicle'], value = {}, onChange }) => {
  const [options, setOptions] = useState(cache);
  const [loading, setLoading] = useState(!cache);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    let alive = true;
    loadOptions().then(o => {
      if (!alive) return;
      setOptions(o);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const labelOf = kind => {
    const k = KINDS[kind];
    const v = value[k.param];
    if (!v) return null;
    return (options?.[k.list] || []).find(o => o.value === v)?.label || v;
  };
  const set = (kind, v) => {
    const next = { ...value };
    if (v) next[KINDS[kind].param] = v;
    else delete next[KINDS[kind].param];
    onChange(next);
  };
  const activeCount = show.filter(kind => value[KINDS[kind].param]).length;

  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row} keyboardShouldPersistTaps="handled">
        <View style={[s.lead, activeCount && s.leadOn]}>
          <MaterialCommunityIcons name="filter-variant" size={16} color={activeCount ? Colors.white : Colors.textSecondary} />
          {activeCount ? <Text style={s.leadText}>{activeCount}</Text> : null}
        </View>
        {show.map(kind => {
          const k = KINDS[kind];
          const picked = labelOf(kind);
          return (
            <Pressable
              key={kind}
              onPress={() => setOpen(kind)}
              style={({ pressed }) => [s.chip, picked && s.chipOn, pressed && s.pressed]}
              accessibilityLabel={`${k.label} filter`}
            >
              <MaterialCommunityIcons name={k.icon} size={15} color={picked ? Colors.primary : Colors.textSecondary} />
              <Text style={[s.chipText, picked && s.chipTextOn]} numberOfLines={1}>
                {picked || k.label}
              </Text>
              {picked ? (
                <Pressable onPress={() => set(kind, null)} hitSlop={10} accessibilityLabel={`Clear ${k.label}`}>
                  <MaterialCommunityIcons name="close-circle" size={16} color={Colors.primary} />
                </Pressable>
              ) : (
                <MaterialCommunityIcons name="chevron-down" size={16} color={Colors.textSecondary} />
              )}
            </Pressable>
          );
        })}
        {activeCount > 1 ? (
          <Pressable onPress={() => onChange({})} style={s.clearAll} hitSlop={6}>
            <Text style={s.clearText}>Clear all</Text>
          </Pressable>
        ) : null}
      </ScrollView>

      {open ? (
        <Sheet
          kind={open}
          options={options?.[KINDS[open].list] || []}
          loading={loading}
          selected={value[KINDS[open].param]}
          onPick={v => {
            set(open, v);
            setOpen(null);
          }}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.7 },
  row: { gap: 8, paddingBottom: 12, alignItems: 'center' },
  lead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 18,
    backgroundColor: Colors.cardColor,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  leadOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  leadText: { color: Colors.white, fontWeight: '800', fontSize: 12 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: Colors.cardColor,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    maxWidth: 220,
  },
  chipOn: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary, flexShrink: 1 },
  chipTextOn: { color: Colors.primary, fontWeight: '700' },
  clearAll: { paddingHorizontal: 6, height: 36, justifyContent: 'center' },
  clearText: { color: Colors.danger, fontWeight: '700', fontSize: 12.5 },

  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 8,
    maxHeight: '75%',
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.neutral.border, marginBottom: 8 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: Colors.TitleColor },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 8,
  },
  searchInput: { flex: 1, fontSize: 14.5, color: Colors.TitleColor, paddingVertical: 0 },
  list: { flexGrow: 0 },
  loader: { marginVertical: 30 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, paddingHorizontal: 12, borderRadius: 12 },
  optionOn: { backgroundColor: Colors.primaryLight },
  optionText: { fontSize: 15, color: Colors.TitleColor },
  optionTextOn: { color: Colors.primary, fontWeight: '700' },
  optionSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 1 },
  empty: { textAlign: 'center', color: Colors.textSecondary, paddingVertical: 24 },
});

export default ReportFilters;
