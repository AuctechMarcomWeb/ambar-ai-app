// Fleet Controller dashboard – view only.
// Data: GET /reports/fleet → every vehicle's live position, late list,
// drivers free / busy, today's gate-in / gate-out / completed.
// Tap a count to filter the vehicle list; tap a vehicle on a trip to open it
// in Live Trips. Pull to refresh; auto refresh every minute while open.
import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Text } from '../../../components/ScaledText/ScaledText';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';

import Colors from '../../../themes/colors';
import { DashboardShell } from '../../../components/Workflow/Shells';
import {
  TONES,
  HeroCard,
  StatGrid,
  SectionCard,
  ShareBar,
  Pill,
  InfoNote,
  EmptyState,
} from '../../../components/Workflow/WorkflowUI';
import { getFleetDashboard } from '../../../api/reports';
import { useNow } from '../../../hooks/useWorkflow';
import { fmtDur, minsSince } from '../../../utils/workflow';

const REFRESH_MS = 60 * 1000;
const MAX_ROWS = 150;

// Fleet state → label, icon, tone
const STATE = {
  AT_GATE: { label: 'At gate', icon: 'gate', tone: 'gold' },
  INSIDE: { label: 'Inside factory', icon: 'factory', tone: 'purple' },
  ON_ROAD: { label: 'On road', icon: 'truck-fast-outline', tone: 'blue' },
  RETURNING: { label: 'Returning', icon: 'backup-restore', tone: 'navy' },
  AVAILABLE: { label: 'Free', icon: 'truck-check-outline', tone: 'green' },
  MAINTENANCE: { label: 'Maintenance', icon: 'wrench-outline', tone: 'red' },
};
const FILTERS = ['ALL', 'LATE', ...Object.keys(STATE)];

const FleetDashboard = ({ navigation }) => {
  const now = useNow(30000);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    const res = await getFleetDashboard();
    if (res.success) {
      setData(res.data);
      setError('');
    } else {
      setError(res.status === 403 ? 'This dashboard is for the Fleet Controller.' : res.message);
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      const t = setInterval(load, REFRESH_MS);
      return () => clearInterval(t);
    }, [load]),
  );

  const sm = data?.summary || {};
  const st = sm.byState || {};
  const vehicles = useMemo(() => data?.vehicles || [], [data]);

  // Live minutes in the current stage (server time + time since load)
  const stageMins = v => (v.since ? minsSince(new Date(v.since).getTime(), now) : null);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter(
      v =>
        (filter === 'ALL' || (filter === 'LATE' ? v.late : v.state === filter)) &&
        (!q ||
          [v.vehicleNo, v.tripNumber, v.driverName, v.party, v.transporter].some(x =>
            String(x || '').toLowerCase().includes(q),
          )),
    );
  }, [vehicles, filter, search]);

  const pickFilter = f => setFilter(prev => (prev === f ? 'ALL' : f));
  const openTrip = v => v.tripId && navigation?.navigate?.('LiveTrips', { tripId: v.tripId, at: Date.now() });

  const stats = [
    { label: 'At gate', value: st.AT_GATE ?? 0, icon: STATE.AT_GATE.icon, tone: 'gold', onPress: () => pickFilter('AT_GATE') },
    { label: 'Inside factory', value: st.INSIDE ?? 0, icon: STATE.INSIDE.icon, tone: 'purple', onPress: () => pickFilter('INSIDE') },
    { label: 'On road', value: st.ON_ROAD ?? 0, icon: STATE.ON_ROAD.icon, tone: 'blue', onPress: () => pickFilter('ON_ROAD') },
    { label: 'Returning', value: st.RETURNING ?? 0, icon: STATE.RETURNING.icon, tone: 'navy', onPress: () => pickFilter('RETURNING') },
    { label: 'Free vehicles', value: st.AVAILABLE ?? 0, icon: STATE.AVAILABLE.icon, tone: 'green', onPress: () => pickFilter('AVAILABLE') },
    { label: 'Late now', value: sm.late ?? 0, icon: 'clock-alert-outline', tone: 'red', onPress: () => pickFilter('LATE') },
  ];

  const ownership = Object.entries(sm.byOwnership || {});
  const drivers = sm.drivers || { total: 0, busy: 0, free: 0 };
  const today = sm.today || {};
  const late = data?.late || [];

  return (
    <DashboardShell navigation={navigation} active="FleetDashboard" onRefresh={load}>
      <HeroCard
        title="Fleet Control"
        subtitle={`${sm.totalVehicles ?? 0} vehicles · ${
          (st.AT_GATE || 0) + (st.INSIDE || 0) + (st.ON_ROAD || 0) + (st.RETURNING || 0)
        } on a trip · view only`}
        icon="truck-cargo-container"
        chips={[
          `Today in ${today.gateIn ?? 0}`,
          `Out ${today.gateOut ?? 0}`,
          `Completed ${today.completed ?? 0}`,
        ]}
      />

      {error ? (
        <InfoNote icon="alert-circle-outline" tone="red">
          {error}
        </InfoNote>
      ) : null}

      {loading && !data ? (
        <ActivityIndicator color={Colors.primary} style={styles.loader} />
      ) : (
        <>
          <StatGrid items={stats} />

          {/* Late right now – most overdue first */}
          <SectionCard
            title={`Late now (${late.length})`}
            icon="clock-alert-outline"
            tone="red"
            actionLabel={late.length > 5 ? 'All' : undefined}
            onAction={() => pickFilter('LATE')}
          >
            {late.length ? (
              late.slice(0, 5).map(v => (
                <TouchableOpacity key={v.vehicleId} activeOpacity={0.8} onPress={() => openTrip(v)} style={styles.lateRow}>
                  <View style={styles.flex}>
                    <Text style={styles.vno}>{v.vehicleNo}</Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {v.stage} · {v.tripNumber || '-'} · {v.driverName || '-'}
                    </Text>
                    {v.acknowledged && v.delayReason ? (
                      <Text style={styles.reason} numberOfLines={1}>
                        Reason: {v.delayReason}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.right}>
                    <Text style={styles.overdue}>+{fmtDur(v.overdueMins)}</Text>
                    <Pill label={v.acknowledged ? 'Acknowledged' : 'No reason yet'} tone={v.acknowledged ? 'green' : 'red'} />
                  </View>
                </TouchableOpacity>
              ))
            ) : (
              <EmptyState icon="check-decagram-outline" text="Nothing is late right now" />
            )}
          </SectionCard>

          {/* Fleet by ownership and drivers */}
          <SectionCard title="Fleet & drivers" icon="account-group-outline" tone="blue">
            <Text style={styles.subHead}>Vehicles by ownership (on a trip / total)</Text>
            {ownership.length ? (
              ownership.map(([name, o]) => (
                <View key={name} style={styles.ownRow}>
                  <Text style={styles.ownName}>{name}</Text>
                  <View style={styles.ownTrack}>
                    <View style={[styles.ownFill, { flex: o.total ? o.busy / o.total : 0 }]} />
                    <View style={{ flex: o.total ? 1 - o.busy / o.total : 1 }} />
                  </View>
                  <Text style={styles.ownVal}>
                    {o.busy}/{o.total}
                  </Text>
                </View>
              ))
            ) : (
              <Text style={styles.meta}>No vehicles yet</Text>
            )}
            <Text style={[styles.subHead, styles.gapTop]}>Drivers ({drivers.total})</Text>
            <ShareBar
              items={[
                { label: 'On a trip', value: drivers.busy || 0, color: Colors.accent },
                { label: 'Free', value: drivers.free || 0, color: Colors.success },
              ]}
            />
          </SectionCard>

          {/* Every vehicle */}
          <SectionCard title={`Vehicles (${list.length})`} icon="truck-outline" tone="purple">
            <View style={styles.chips}>
              {FILTERS.map(f => {
                const on = filter === f;
                const label = f === 'ALL' ? 'All' : f === 'LATE' ? 'Late' : STATE[f].label;
                const n = f === 'ALL' ? vehicles.length : f === 'LATE' ? sm.late || 0 : st[f] || 0;
                return (
                  <TouchableOpacity key={f} activeOpacity={0.85} onPress={() => setFilter(f)} style={[styles.chip, on && styles.chipOn]}>
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>
                      {label} {n}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.search}>
              <MaterialCommunityIcons name="magnify" size={18} color={Colors.textSecondary} />
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder="Search vehicle, trip, driver, customer"
                placeholderTextColor={Colors.placeHolderColor}
                selectionColor={Colors.cursorColor}
              />
              {search ? (
                <TouchableOpacity onPress={() => setSearch('')} hitSlop={10}>
                  <MaterialCommunityIcons name="close-circle" size={17} color={Colors.textSecondary} />
                </TouchableOpacity>
              ) : null}
            </View>

            {list.length ? (
              list.slice(0, MAX_ROWS).map(v => {
                const s = STATE[v.state] || STATE.INSIDE;
                const mins = stageMins(v);
                return (
                  <TouchableOpacity
                    key={v.vehicleId}
                    activeOpacity={v.tripId ? 0.8 : 1}
                    onPress={() => openTrip(v)}
                    style={[styles.vRow, v.late && styles.vRowLate]}
                  >
                    <View style={[styles.vIcon, { backgroundColor: TONES[s.tone].bg }]}>
                      <MaterialCommunityIcons name={s.icon} size={18} color={TONES[s.tone].fg} />
                    </View>
                    <View style={styles.flex}>
                      <View style={styles.vTop}>
                        <Text style={styles.vno} numberOfLines={1}>
                          {v.vehicleNo}
                        </Text>
                        <Pill label={s.label} tone={s.tone} />
                      </View>
                      <Text style={styles.meta} numberOfLines={1}>
                        {[v.vehicleType, v.ownership, v.transporter].filter(Boolean).join(' · ')}
                      </Text>
                      {v.tripId ? (
                        <Text style={styles.meta} numberOfLines={1}>
                          {v.tripNumber} · {v.stage} · {v.driverName}
                          {v.party ? ` · ${v.party}` : ''}
                        </Text>
                      ) : null}
                    </View>
                    {v.tripId && mins != null ? (
                      <Text style={[styles.mins, v.late && styles.minsLate]}>{fmtDur(mins)}</Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })
            ) : (
              <EmptyState icon="truck-outline" text="No vehicle here" />
            )}
            {list.length > MAX_ROWS ? (
              <Text style={styles.more}>Showing {MAX_ROWS} of {list.length}. Search to find others.</Text>
            ) : null}
          </SectionCard>
        </>
      )}
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loader: { marginTop: 40 },
  gapTop: { marginTop: 14 },
  subHead: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, marginBottom: 8 },
  lateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.neutral.border,
  },
  right: { alignItems: 'flex-end', gap: 4 },
  overdue: { fontSize: 13, fontWeight: '800', color: Colors.danger },
  reason: { fontSize: 11.5, color: Colors.success, marginTop: 2, fontWeight: '600' },
  vno: { fontSize: 14, fontWeight: '800', color: Colors.TitleColor, flexShrink: 1 },
  meta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  ownRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  ownName: { width: 64, fontSize: 12.5, fontWeight: '700', color: Colors.TitleColor },
  ownTrack: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    flexDirection: 'row',
    backgroundColor: Colors.cardColorLight,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  ownFill: { backgroundColor: Colors.accent },
  ownVal: { width: 44, textAlign: 'right', fontSize: 12.5, fontWeight: '800', color: Colors.TitleColor },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    backgroundColor: Colors.white,
  },
  chipOn: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  chipText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  chipTextOn: { color: Colors.white },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    backgroundColor: Colors.white,
    marginBottom: 8,
  },
  searchInput: { flex: 1, fontSize: 13.5, color: Colors.textPrimary, paddingVertical: 0 },
  vRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    backgroundColor: Colors.white,
  },
  vRowLate: { borderColor: Colors.danger, borderLeftWidth: 4 },
  vIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  vTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mins: { fontSize: 12.5, fontWeight: '800', color: Colors.textSecondary },
  minsLate: { color: Colors.danger },
  more: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', marginTop: 8 },
});

export default FleetDashboard;
