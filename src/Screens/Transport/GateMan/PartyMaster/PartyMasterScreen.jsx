// Gate Man: Customer & Supplier – two tabs. See the list, search it, and add a
// customer / supplier that is not there yet (same forms as Gate-In and Dispatch).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';
import QuickAddCustomer from '../../../../components/QuickAdd/QuickAddCustomer';
import QuickAddSupplier from '../../../../components/QuickAdd/QuickAddSupplier';
import { getCustomers, getVendors } from '../../../../api/masters';

const MAX_ROWS = 200; // long lists: search narrows them

const TABS = [
  { id: 'customer', label: 'Customers', icon: 'account-tie-outline' },
  { id: 'supplier', label: 'Suppliers', icon: 'truck-delivery-outline' },
];

// "Added by Ravi (Fleet Controller)" – who added the record, for tracking
const addedBy = x => {
  const u = x?.createdByUser;
  if (!u?.name) return '';
  return `Added by ${u.name}${u.isFleetController ? ' (Fleet Controller)' : ''}`;
};

const toRow = {
  customer: c => ({
    id: c.id,
    name: c.partyName || '-',
    code: c.partyCode || '',
    mobile: c.mobileNumber || '',
    extra: c.city || '',
    addedBy: addedBy(c),
  }),
  supplier: v => ({
    id: v.id,
    name: v.vendorName || '-',
    code: v.vendorCode || '',
    mobile: v.mobileNumber || '',
    extra: v.vendorType || '',
    addedBy: addedBy(v),
  }),
};

const byName = (a, b) => String(a.name).localeCompare(String(b.name));

const PartyMasterScreen = ({ navigation, route }) => {
  const [tab, setTab] = useState(route?.params?.tab === 'supplier' ? 'supplier' : 'customer');
  const [lists, setLists] = useState({ customer: [], supplier: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState('');

  const load = useCallback(async () => {
    const [c, v] = await Promise.all([getCustomers(), getVendors()]);
    setFailed(!c.success || !v.success);
    setLists(prev => ({
      customer: c.success && Array.isArray(c.data) ? c.data.map(toRow.customer).sort(byName) : prev.customer,
      supplier: v.success && Array.isArray(v.data) ? v.data.map(toRow.supplier).sort(byName) : prev.supplier,
    }));
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  const switchTab = id => {
    if (id === tab) return;
    setTab(id);
    setAdding(false);
    setSearch('');
    setJustAdded('');
  };

  const onAdded = raw => {
    const row = toRow[tab](raw);
    setLists(prev => ({ ...prev, [tab]: [...prev[tab], row].sort(byName) }));
    setJustAdded(row.id);
    setAdding(false);
  };

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const all = lists[tab];
    return q
      ? all.filter(r => [r.name, r.code, r.mobile, r.extra].some(x => String(x).toLowerCase().includes(q)))
      : all;
  }, [lists, tab, search]);

  const isCustomer = tab === 'customer';
  const noun = isCustomer ? 'customer' : 'supplier';

  return (
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />
        <BackHeader
          navigation={navigation}
          title="Customer & Supplier"
          onBackPress={() => navigation.goBack()}
        />

        {/* Tabs */}
        <View style={styles.tabs}>
          {TABS.map(t => {
            const on = t.id === tab;
            return (
              <TouchableOpacity
                key={t.id}
                style={[styles.tab, on && styles.tabOn]}
                activeOpacity={0.85}
                onPress={() => switchTab(t.id)}
              >
                <MaterialCommunityIcons name={t.icon} size={17} color={on ? colors.white : colors.textSecondary} />
                <Text style={[styles.tabText, on && styles.tabTextOn]}>
                  {t.label} ({lists[t.id].length})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          >
            {!adding ? (
              <TouchableOpacity style={styles.addBtn} activeOpacity={0.85} onPress={() => setAdding(true)}>
                <MaterialCommunityIcons name="plus-circle-outline" size={20} color={colors.white} />
                <Text style={styles.addBtnText}>Add {noun}</Text>
              </TouchableOpacity>
            ) : isCustomer ? (
              <QuickAddCustomer onAdded={onAdded} onCancel={() => setAdding(false)} />
            ) : (
              <QuickAddSupplier onAdded={onAdded} onCancel={() => setAdding(false)} />
            )}

            <View style={styles.searchBox}>
              <MaterialCommunityIcons name="magnify" size={18} color={colors.textSecondary} />
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder={`Search ${noun} name, code or mobile`}
                placeholderTextColor={colors.placeHolderColor}
                selectionColor={colors.cursorColor}
              />
              {search ? (
                <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <MaterialCommunityIcons name="close-circle" size={17} color={colors.textSecondary} />
                </TouchableOpacity>
              ) : null}
            </View>

            {failed ? (
              <Text style={styles.warn}>Could not load the full list. Pull down to retry.</Text>
            ) : null}

            {loading ? (
              <ActivityIndicator style={styles.loader} color={colors.primary} />
            ) : !rows.length ? (
              <View style={styles.empty}>
                <MaterialCommunityIcons name="account-search-outline" size={34} color={colors.textSecondary} />
                <Text style={styles.emptyText}>
                  {search.trim() ? `No ${noun} matches "${search.trim()}".` : `No ${noun}s yet.`}
                </Text>
              </View>
            ) : (
              rows.slice(0, MAX_ROWS).map(r => (
                <View key={r.id} style={[styles.row, r.id === justAdded && styles.rowNew]}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{r.name.slice(0, 1).toUpperCase()}</Text>
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.name} numberOfLines={1}>{r.name}</Text>
                    <Text style={styles.sub} numberOfLines={1}>
                      {[r.code, r.mobile, r.extra].filter(Boolean).join(' • ')}
                    </Text>
                    {r.addedBy ? (
                      <Text style={styles.by} numberOfLines={1}>
                        {r.addedBy}
                      </Text>
                    ) : null}
                  </View>
                  {r.id === justAdded ? <Text style={styles.newTag}>New</Text> : null}
                </View>
              ))
            )}
            {rows.length > MAX_ROWS ? (
              <Text style={styles.more}>
                Showing {MAX_ROWS} of {rows.length}. Search to find others.
              </Text>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 4,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  tabOn: { backgroundColor: colors.primary },
  tabText: { fontSize: 13, fontWeight: '700', color: colors.textSecondary },
  tabTextOn: { color: colors.white },
  content: { padding: 16, paddingBottom: 32 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  addBtnText: { fontSize: 14, fontWeight: '700', color: colors.white },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    marginBottom: 10,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.textPrimary, paddingVertical: 0 },
  warn: { fontSize: 12, color: colors.danger, marginBottom: 8 },
  loader: { marginTop: 24 },
  empty: { alignItems: 'center', paddingVertical: 32, gap: 8 },
  emptyText: { fontSize: 13, color: colors.textSecondary, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    marginBottom: 8,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  rowNew: { borderColor: colors.primary, backgroundColor: colors.successBg || colors.white },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryBg || colors.cardColorLight,
  },
  avatarText: { fontSize: 14, fontWeight: '800', color: colors.primary },
  name: { fontSize: 14, fontWeight: '700', color: colors.TitleColor },
  sub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  by: { fontSize: 11, color: colors.primary, marginTop: 2, fontWeight: '600' },
  newTag: { fontSize: 11, fontWeight: '800', color: colors.primary },
  more: { fontSize: 12, color: colors.textSecondary, textAlign: 'center', marginTop: 6 },
});

export default PartyMasterScreen;
