// Vehicle Workflow – live pipeline from the real /trips API (no mock data).
// Tap a vehicle → opens the screen where the responsible role acts on it.
import React, { useCallback, useMemo, useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';
import { useSelector } from 'react-redux';

import Colors from '../../../themes/colors';
import { useNow } from '../../../hooks/useWorkflow';
import { FLOWS, ROLE, ROLE_LABEL, SLA, isElevated, minsSince, fmtDur, normalizeRole } from '../../../utils/workflow';
import { getPrimaryRole } from '../../../config/roles';
import { DashboardShell } from '../../../components/Workflow/Shells';
import { SectionCard, InfoNote, EmptyState, Pill, SlaBar } from '../../../components/Workflow/WorkflowUI';
import { getTrips } from '../../../api/trips';
import { getTripStatusLabel } from '../../../utils/trip';
import { tripTime, startOfDayMs } from '../../../utils/tripDashboard';
import { tripVehicleNumber, tripDriverName, tripCustomerName } from '../../../utils/gateTrip';

const CAT_MOVEMENT = { Inward: 'INLOADING', Outward: 'OUTLOADING' };

// Factory stages (status → owner, SLA, timer start, action screen)
// sla = Acknowledgement Time master (live, see utils/workflow SLA)
const STAGES = [
  { status: 'ARRIVED_AT_FACTORY', label: 'At gate', owner: ROLE.GATE, get sla() { return SLA.gate; }, since: 'arrivedAtFactoryAt', route: 'ArrivedAtFactory' },
  { status: 'GATE_IN_COMPLETE', label: 'Allocation', owner: ROLE.TM, get sla() { return SLA.assign; }, since: 'gateInAt', route: 'VehicleAssignment' },
  { status: 'TRIP_ASSIGNED', label: 'Loading', owner: ROLE.DM, get sla() { return SLA.loading; }, since: 'assignedAt', route: 'MaterialLoading' },
  { status: 'LOADING_COMPLETE', label: 'Accounts', owner: ROLE.AC, get sla() { return SLA.billing; }, since: 'loadingAt', route: 'BillingInvoice' },
  { status: 'BILL_GENERATED', label: 'Exit', owner: ROLE.GATE, get sla() { return SLA.exit; }, since: 'billGeneratedAt', route: 'VehicleExit' },
];
const STAGE_BY_STATUS = Object.fromEntries(STAGES.map(s => [s.status, s]));
const FACTORY_STATUSES = STAGES.map(s => s.status);
const EXITED_STATUSES = ['GATE_OUT_COMPLETE', 'IN_TRANSIT', 'ARRIVED_AT_CUSTOMER', 'UNLOADING_COMPLETE', 'RETURN_TO_FACTORY', 'TRIP_COMPLETE'];

const FILTERS = [
  { key: 'mine', label: 'My action' },
  { key: 'open', label: 'Active' },
  { key: 'late', label: 'Overdue' },
  { key: 'closed', label: 'Exited today' },
];

const toRow = (trip, now) => {
  const stage = STAGE_BY_STATUS[trip.status] || null;
  const since = stage ? tripTime(trip[stage.since] || trip.createdAt) : 0;
  const mins = since ? minsSince(since, now) : 0;
  return {
    id: trip.id,
    trip,
    status: trip.status,
    stage,
    no: tripVehicleNumber(trip),
    tripNumber: trip.tripNumber || '-',
    driver: tripDriverName(trip),
    customer: tripCustomerName(trip),
    movement: trip.movementCategory || '',
    mins,
    late: Boolean(stage && mins > stage.sla),
    acked: Boolean(trip.delayAcknowledgedAt && tripTime(trip.delayAcknowledgedAt) >= since),
    gateOutAt: tripTime(trip.gateOutAt),
  };
};

const VehicleWorkflowScreen = ({ navigation, route }) => {
  const me = useSelector(s => normalizeRole(getPrimaryRole(s.user?.user || s.user?.profile)));
  const now = useNow();
  const elevated = isElevated(me);
  const [cat, setCat] = useState(route?.params?.cat || 'Inward');
  // Opened again from a dashboard tile with another category
  useEffect(() => {
    if (route?.params?.cat) setCat(route.params.cat);
  }, [route?.params?.cat]);
  const [filter, setFilter] = useState(route?.params?.filter || (elevated || me === ROLE.GATE ? 'open' : 'mine'));
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [openRes, exitedRes] = await Promise.all([
      getTrips({ isPagination: 'false', status: FACTORY_STATUSES.join(',') }),
      getTrips({ isPagination: 'false', status: EXITED_STATUSES.join(','), startDate: new Date(startOfDayMs()).toISOString() }),
    ]);
    const rows = r => (r.success && Array.isArray(r.data) ? r.data : []);
    const byId = new Map();
    [...rows(openRes), ...rows(exitedRes)].forEach(t => byId.set(t.id, t));
    setTrips([...byId.values()]);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const all = useMemo(() => trips.map(t => toRow(t, now)), [trips, now]);

  // Trips without movement category (gate-in pending) show in both tabs
  const inCat = useCallback(r => !r.movement || r.movement === CAT_MOVEMENT[cat], [cat]);

  const list = useMemo(() => {
    const vs = all.filter(inCat);
    const open = vs.filter(r => r.stage);
    switch (filter) {
      case 'mine':
        return open.filter(r => elevated || r.stage.owner === me);
      case 'late':
        return open.filter(r => r.late);
      case 'closed':
        return vs.filter(r => !r.stage && r.gateOutAt).sort((a, b) => b.gateOutAt - a.gateOutAt);
      default:
        return open.sort((a, b) => b.mins - a.mins);
    }
  }, [all, inCat, filter, elevated, me]);

  const counts = useMemo(
    () => ({
      Outward: all.filter(r => r.stage && (!r.movement || r.movement === 'OUTLOADING')).length,
      Inward: all.filter(r => r.stage && (!r.movement || r.movement === 'INLOADING')).length,
    }),
    [all],
  );

  const pipeline = STAGES.map(s => {
    const rows = all.filter(r => inCat(r) && r.status === s.status);
    return { ...s, count: rows.length, late: rows.filter(r => r.late).length };
  });

  const openRow = r => {
    if (r.stage?.route) navigation?.navigate?.(r.stage.route);
    else navigation?.navigate?.('LiveTrips');
  };

  return (
    <DashboardShell navigation={navigation} active="VehicleWorkflow" onRefresh={load}>
      <View style={styles.titleRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Vehicle Workflow</Text>
          <Text style={styles.sub}>{ROLE_LABEL[me] || 'User'} · tap a vehicle to open its action screen</Text>
        </View>
      </View>

      {/* Category tabs */}
      <View style={styles.seg}>
        {Object.keys(CAT_MOVEMENT).map(k => {
          const on = k === cat;
          return (
            <TouchableOpacity key={k} activeOpacity={0.85} onPress={() => setCat(k)} style={[styles.segItem, on && styles.segOn]}>
              <MaterialCommunityIcons name={FLOWS[k].icon} size={17} color={on ? Colors.white : Colors.textSecondary} />
              <Text style={[styles.segText, on && { color: Colors.white }]}>{k}</Text>
              <View style={[styles.segBadge, on && { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
                <Text style={[styles.segBadgeText, on && { color: Colors.white }]}>{counts[k]}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <InfoNote tone={cat === 'Outward' ? 'green' : 'blue'} icon={FLOWS[cat].icon}>
        <Text style={{ fontWeight: '800' }}>{cat.toUpperCase()}</Text> – {FLOWS[cat].help}
      </InfoNote>

      {/* Stage pipeline (live counts) */}
      <SectionCard title="Stage pipeline" icon="transit-connection-variant" tone="navy">
        <View style={styles.pipe}>
          {pipeline.map(p => (
            <TouchableOpacity key={p.status} activeOpacity={0.8} onPress={() => navigation?.navigate?.(p.route)} style={styles.pipeItem}>
              <Text style={[styles.pipeCount, p.late ? { color: Colors.danger } : null]}>{p.count}</Text>
              <Text style={styles.pipeLabel} numberOfLines={1}>{p.label}</Text>
              {p.late ? <Text style={styles.pipeLate}>{p.late} late</Text> : null}
            </TouchableOpacity>
          ))}
        </View>
      </SectionCard>

      {/* Filters */}
      <View style={styles.filters}>
        {FILTERS.map(f => {
          const on = f.key === filter;
          return (
            <TouchableOpacity key={f.key} onPress={() => setFilter(f.key)} style={[styles.filter, on && styles.filterOn]}>
              <Text style={[styles.filterText, on && { color: Colors.white }]}>{f.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <SectionCard title={`${list.length} vehicle${list.length === 1 ? '' : 's'}`} icon="truck-outline" tone="purple">
        {loading ? (
          <ActivityIndicator color={Colors.primary} style={{ paddingVertical: 24 }} />
        ) : list.length ? (
          list.map(r => (
            <TouchableOpacity key={r.id} activeOpacity={0.85} onPress={() => openRow(r)} style={styles.row}>
              <View style={styles.rowTop}>
                <View style={styles.icon}>
                  <MaterialCommunityIcons name="truck-outline" size={20} color={Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.no}>{r.no}</Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {r.tripNumber} · {r.driver} · {r.customer}
                  </Text>
                </View>
                <Pill
                  label={r.stage ? r.stage.label : getTripStatusLabel(r.status)}
                  tone={!r.stage ? 'green' : r.late ? (r.acked ? 'gold' : 'red') : 'purple'}
                />
              </View>
              {r.stage ? (
                <>
                  <Text style={styles.owner}>
                    With {ROLE_LABEL[r.stage.owner] || r.stage.owner} · {fmtDur(r.mins)}
                    {r.late ? (r.acked ? ' · delay acknowledged' : ' · overdue') : ''}
                  </Text>
                  <SlaBar elapsed={r.mins} limit={r.stage.sla} />
                </>
              ) : (
                <Text style={styles.owner}>{getTripStatusLabel(r.status)}</Text>
              )}
            </TouchableOpacity>
          ))
        ) : (
          <EmptyState text={filter === 'mine' ? 'Nothing pending with you 🎉' : 'No vehicles here'} />
        )}
      </SectionCard>
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 20, fontWeight: '800', color: Colors.TitleColor },
  sub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  seg: { flexDirection: 'row', backgroundColor: Colors.cardColor, borderRadius: 14, padding: 4, marginBottom: 12, borderWidth: 1, borderColor: Colors.neutral.border },
  segItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 11 },
  segOn: { backgroundColor: Colors.accent },
  segText: { fontSize: 13.5, fontWeight: '800', color: Colors.textSecondary },
  segBadge: { minWidth: 20, paddingHorizontal: 5, height: 20, borderRadius: 10, backgroundColor: Colors.cardColorLight, alignItems: 'center', justifyContent: 'center' },
  segBadgeText: { fontSize: 11, fontWeight: '800', color: Colors.textSecondary },
  pipe: { flexDirection: 'row', gap: 6 },
  pipeItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10, backgroundColor: Colors.cardColorLight, borderWidth: 1, borderColor: Colors.neutral.border },
  pipeCount: { fontSize: 18, fontWeight: '800', color: Colors.TitleColor },
  pipeLabel: { fontSize: 10.5, fontWeight: '700', color: Colors.textSecondary, marginTop: 2 },
  pipeLate: { fontSize: 9.5, fontWeight: '800', color: Colors.danger, marginTop: 2 },
  filters: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  filter: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999, backgroundColor: Colors.cardColor, borderWidth: 1, borderColor: Colors.neutral.border },
  filterOn: { backgroundColor: Colors.primary2, borderColor: Colors.primary2 },
  filterText: { fontSize: 12, fontWeight: '700', color: Colors.SecondTitleColor },
  row: { backgroundColor: Colors.cardColorLight, borderRadius: 14, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: Colors.neutral.border },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: Colors.successBg, alignItems: 'center', justifyContent: 'center' },
  no: { fontSize: 15, fontWeight: '800', color: Colors.TitleColor },
  meta: { fontSize: 11.5, color: Colors.textSecondary, marginTop: 1 },
  owner: { fontSize: 12, fontWeight: '700', color: Colors.SecondTitleColor, marginBottom: 6 },
});

export default VehicleWorkflowScreen;
