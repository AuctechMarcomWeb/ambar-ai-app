// Fleet Controller dashboard.
// Data: GET /reports/fleet → work waiting at each desk (Gate, Transport
// Manager, Dispatch, Billing), the steps this user did, every vehicle's live
// position, late list, drivers free / busy, today's gate-in / gate-out.
// Tap a desk to open that role's dashboard and do its work: every step is
// logged under the Fleet Controller's own name (see "Done by you").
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
import { ACTION_TEXT, fmtWhen } from '../../../utils/tripTeamStatus';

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
const MY_ROWS = 8;

// Desks the Fleet Controller can work at: stats from `roles`, opens that role's dashboard
const DESKS = [
  {
    key: 'GATE',
    title: 'Gate Man',
    icon: 'gate',
    tone: 'gold',
    route: 'GateDashboard',
    main: r => ({ value: (r.waitingGateIn || 0) + (r.readyForExit || 0), text: 'at gate / exit' }),
    lines: r => [`Gate-in ${r.waitingGateIn || 0} · Exit ${r.readyForExit || 0}`, `Today in ${r.gateInToday || 0} · out ${r.gateOutToday || 0}`],
  },
  {
    key: 'TRANSPORT_MANAGER',
    title: 'Transport Manager',
    icon: 'clipboard-account-outline',
    tone: 'blue',
    route: 'TransportManagerDashboard',
    main: r => ({ value: r.count || 0, text: 'to assign' }),
    lines: () => ['Allocate vehicle to Dispatch'],
  },
  {
    key: 'DISPATCH',
    title: 'Dispatch',
    icon: 'package-variant-closed',
    tone: 'purple',
    route: 'DispatchManagerDashboard',
    main: r => ({ value: r.count || 0, text: 'to load' }),
    lines: r => [`Loaded today ${r.loadedToday || 0}`],
  },
  {
    key: 'ACCOUNT',
    title: 'Billing',
    icon: 'file-document-outline',
    tone: 'green',
    route: 'AccountsDashboard',
    main: r => ({ value: r.count || 0, text: 'bill pending' }),
    lines: r => [`Billed today ${r.billedToday || 0}`],
  },
];

// "Gate-In done", "Loading complete" … (undo / edit logged as CANCELLED + metadata)
const actionText = a => {
  if (a.kind === 'ADDED') return `${a.step} added`;
  if (a.action === 'CANCELLED' && a.kind === 'UNDO') {
    return a.step === 'LOADING_START' ? 'Loading start reverted' : `${String(a.step || 'Step').replace(/_/g, ' ').toLowerCase()} undone`;
  }
  if (a.kind === 'EDIT') return `${String(a.step || 'Step').replace(/_/g, ' ').toLowerCase()} edited`;
  return ACTION_TEXT[a.action]?.[0] || String(a.action || '').replace(/_/g, ' ').toLowerCase();
};
const ADDED_ICON = { Vehicle: 'truck-plus-outline', Driver: 'account-plus-outline', User: 'account-plus-outline', Customer: 'account-tie-outline', Supplier: 'storefront-outline', Transporter: 'truck-cargo-container' };
const actionIcon = a =>
  a.kind === 'ADDED'
    ? ADDED_ICON[a.step] || 'plus-circle-outline'
    : a.kind === 'EDIT' ? 'pencil-outline' : a.action === 'CANCELLED' ? 'undo-variant' : ACTION_TEXT[a.action]?.[2] || 'history';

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
  const myActions = data?.myActions || [];

  return (
    <DashboardShell navigation={navigation} active="FleetDashboard" onRefresh={load}>
      {/* <HeroCard
        title="Fleet Control"
        subtitle={`${sm.totalVehicles ?? 0} vehicles · ${
          (st.AT_GATE || 0) + (st.INSIDE || 0) + (st.ON_ROAD || 0) + (st.RETURNING || 0)
        } on a trip · ${data?.myActionsToday ?? 0} steps by you today`}
        icon="truck-cargo-container"
        chips={[
          `Today in ${today.gateIn ?? 0}`,
          `Out ${today.gateOut ?? 0}`,
          `Completed ${today.completed ?? 0}`,
        ]}
      /> */}

      {error ? (
        <InfoNote icon="alert-circle-outline" tone="red">
          {error}
        </InfoNote>
      ) : null}

      {loading && !data ? (
        <ActivityIndicator color={Colors.primary} style={styles.loader} />
      ) : (
        <>
          {/* Desks: work waiting at each role – tap to open and do it */}
          <SectionCard title="Work desks" icon="account-hard-hat-outline" tone="navy">
            <Text style={styles.deskHint}>Tap a desk to work as that role. Every step is saved under your name.</Text>
            <View style={styles.deskGrid}>
              {DESKS.map(d => {
                const r = data?.roles?.[d.key] || {};
                const m = d.main(r);
                const t = TONES[d.tone];
                return (
                  <TouchableOpacity
                    key={d.key}
                    activeOpacity={0.85}
                    onPress={() => navigation?.navigate?.(d.route)}
                    style={[styles.desk, { borderColor: t.bg }]}
                  >
                    <View style={styles.deskTop}>
                      <View style={[styles.deskIcon, { backgroundColor: t.bg }]}>
                        <MaterialCommunityIcons name={d.icon} size={18} color={t.fg} />
                      </View>
                      {r.late ? <Pill label={`${r.late} late`} tone="red" /> : null}
                    </View>
                    <Text style={styles.deskTitle} numberOfLines={1}>
                      {d.title}
                    </Text>
                    <View style={styles.deskMain}>
                      <Text style={[styles.deskValue, { color: t.fg }]}>{m.value}</Text>
                      <Text style={styles.deskText}>{m.text}</Text>
                    </View>
                    {d.lines(r).map(line => (
                      <Text key={line} style={styles.deskLine} numberOfLines={1}>
                        {line}
                      </Text>
                    ))}
                    <View style={styles.deskOpen}>
                      <Text style={[styles.deskOpenText, { color: t.fg }]}>Open</Text>
                      <MaterialCommunityIcons name="chevron-right" size={16} color={t.fg} />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </SectionCard>

          {/* Steps this Fleet Controller did – for tracking */}
          <SectionCard title={`Done by you (${data?.myActionsToday ?? 0} today)`} icon="account-check-outline" tone="green">
            {myActions.length ? (
              myActions.slice(0, MY_ROWS).map(a => (
                <TouchableOpacity
                  key={a.id}
                  activeOpacity={0.8}
                  onPress={() => a.tripId && navigation?.navigate?.('LiveTrips', { tripId: a.tripId, at: Date.now() })}
                  style={styles.myRow}
                >
                  <View style={styles.myIcon}>
                    <MaterialCommunityIcons name={actionIcon(a)} size={16} color={Colors.success} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.myTitle} numberOfLines={1}>
                      {actionText(a)}
                    </Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {a.kind === 'ADDED' ? a.name || '-' : [a.vehicleNo, a.tripNumber].filter(Boolean).join(' · ') || 'Trip'}
                      {a.note ? ` · ${a.note}` : ''}
                    </Text>
                  </View>
                  <Text style={styles.myAt}>{fmtWhen(a.at)}</Text>
                </TouchableOpacity>
              ))
            ) : (
              <EmptyState icon="history" text="Steps you do at any desk show here" />
            )}
          </SectionCard>

          {/* <StatGrid items={stats} /> */}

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
  deskHint: { fontSize: 12, color: Colors.textSecondary, marginBottom: 10 },
  deskGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  desk: {
    width: '48.5%',
    padding: 11,
    borderRadius: 14,
    borderWidth: 1.5,
    backgroundColor: Colors.white,
  },
  deskTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  deskIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  deskTitle: { fontSize: 13.5, fontWeight: '800', color: Colors.TitleColor },
  deskMain: { flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 4 },
  deskValue: { fontSize: 22, fontWeight: '900' },
  deskText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  deskLine: { fontSize: 11.5, color: Colors.textSecondary, marginTop: 2 },
  deskOpen: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  deskOpenText: { fontSize: 12.5, fontWeight: '800' },
  myRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: Colors.neutral.border,
  },
  myIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.successBg,
  },
  myTitle: { fontSize: 13, fontWeight: '700', color: Colors.TitleColor },
  myAt: { fontSize: 11, color: Colors.textSecondary, textAlign: 'right', maxWidth: 90 },
  more: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', marginTop: 8 },
});

export default FleetDashboard;
