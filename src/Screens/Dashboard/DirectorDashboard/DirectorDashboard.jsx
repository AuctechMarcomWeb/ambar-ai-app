// Director dashboard – one screen to watch everything.
// Data:
//   /reports/dashboard → live position, period flow, SLA overdue now, trend
//   /reports/director  → team / stage performance, top customers, people activity,
//                        delay reasons, expenses, masters
// Range tabs: Today / 7 Days / 30 Days. Pull to refresh. Every block links to its screen.
import React, { useCallback, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { Text } from '../../../components/ScaledText/ScaledText';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';

import Colors from '../../../themes/colors';
import { DashboardShell } from '../../../components/Workflow/Shells';
import {
  SectionCard,
  TONES,
  MiniBars,
  ShareBar,
  Pill,
  InfoNote,
  EmptyState,
} from '../../../components/Workflow/WorkflowUI';
import {
  getDashboardReport,
  getDirectorReport,
  getDelayedTripsReport,
  getTripPerformanceReport,
} from '../../../api/reports';
import AiFab from '../../../components/DirectorAI/AiFab';
import { fmtDur, ROLE_LABEL } from '../../../utils/workflow';
import { formatTripDate } from '../../../utils/trip';

const RANGES = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 Days' },
  { key: '30d', label: '30 Days' },
];

// Overdue owner → screen where that team acts
// (Gate has two stages – entry and exit – so it opens the late workflow list)
const OWNER_ROUTE = {
  'Transport Manager': 'VehicleAssignment',
  'Dispatch Manager': 'MaterialLoading',
  Accounts: 'BillingInvoice',
};

const toneForPct = p => (p === null ? 'navy' : p >= 90 ? 'green' : p >= 70 ? 'gold' : 'red');
const barColor = { green: Colors.success, gold: Colors.warning, red: Colors.danger, navy: Colors.textMuted };
const rupee = n => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;

// Compact 2-column tiles that fit inside a SectionCard.
// Number tiles use a big value; text tiles (Trip Reports) a smaller title.
// On narrow phones (< 360 dp) tiles go one per row.
const KpiGrid = ({ items }) => {
  const { width } = useWindowDimensions();
  const oneCol = width < 360;
  const small = width < 400;
  return (
  <View style={styles.kpiGrid}>
    {items.map(k => {
      const t = TONES[k.tone] || TONES.purple;
      const alert = k.tone === 'red' && Number(k.value) > 0;
      const isText = typeof k.value === 'string' && k.value !== '–' && Number.isNaN(Number(k.value));
      return (
        <TouchableOpacity
          key={k.label}
          activeOpacity={k.onPress ? 0.8 : 1}
          disabled={!k.onPress}
          onPress={k.onPress}
          style={[styles.kpi, oneCol && styles.kpiFull, { backgroundColor: t.bg }]}
        >
          <View style={styles.kpiIcon}>
            <MaterialCommunityIcons name={k.icon} size={18} color={t.fg} />
          </View>
          <View style={styles.kpiBody}>
            <Text
              style={[
                styles.kpiValue,
                isText ? styles.kpiTitle : small && styles.kpiValueSmall,
                alert && { color: Colors.danger },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {k.value}
            </Text>
            <Text style={styles.kpiLabel} numberOfLines={1}>
              {k.label}
            </Text>
          </View>
          {k.onPress ? <MaterialCommunityIcons name="chevron-right" size={16} color={t.fg} /> : null}
        </TouchableOpacity>
      );
    })}
  </View>
  );
};

// Dashboard range → YYYY-MM-DD dates for the trip reports (same days as /reports/dashboard)
const RANGE_DAYS = { today: 0, '7d': 6, '30d': 29 };
const ymdLocal = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const rangeDates = key => {
  const end = new Date();
  const start = new Date(end.getTime() - (RANGE_DAYS[key] ?? 0) * 86400000);
  return { startDate: ymdLocal(start), endDate: ymdLocal(end) };
};
const mins = m => (m ? fmtDur(m) : '–');

const DirectorDashboard = ({ navigation }) => {
  const [range, setRange] = useState('today');
  const [report, setReport] = useState(null);
  const [director, setDirector] = useState(null);
  const [returns, setReturns] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async (key = range) => {
    const dates = { ...rangeDates(key), page: 1, limit: 1 };
    const [r, d, perf, del] = await Promise.all([
      getDashboardReport(key, { slaLimit: 100 }),
      getDirectorReport(key),
      getTripPerformanceReport(dates),
      getDelayedTripsReport(dates),
    ]);
    if (r.success) setReport(r.data);
    if (d.success) setDirector(d.data);
    // Return journeys: optional, never blocks the dashboard
    setReturns({
      perf: perf.success ? perf.summary || {} : null,
      delayed: del.success ? del.summary || {} : null,
    });
    const failed = !r.success ? r : !d.success ? d : null;
    setError(
      failed ? (failed.status === 403 ? 'This dashboard is for the Director only.' : failed.message) : '',
    );
  }, [range]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // load depends on range → useFocusEffect reloads automatically
  const changeRange = key => setRange(key);

  const go = (route, params) => navigation?.navigate?.(route, params);
  const live = report?.live || {};
  const period = report?.period || {};
  const sla = report?.sla || { items: [] };
  const stages = director?.stages || [];
  const masters = director?.masters || { usersByRole: {} };
  const statusCounts = live.statusCounts || {};
  const returningNow = (statusCounts.UNLOADING_COMPLETE || 0) + (statusCounts.RETURN_TO_FACTORY || 0);
  const notStartedReturn = statusCounts.UNLOADING_COMPLETE || 0;
  const perfSm = returns?.perf || {};
  const delSm = returns?.delayed || {};

  // SLA overdue right now, grouped by team
  const byOwner = (sla.items || []).reduce((acc, i) => {
    const o = (acc[i.owner] = acc[i.owner] || { owner: i.owner, count: 0, notAcked: 0, worst: 0 });
    o.count += 1;
    if (!i.acknowledged) o.notAcked += 1;
    o.worst = Math.max(o.worst, i.minutes - i.limit);
    return acc;
  }, {});
  const owners = Object.values(byOwner).sort((a, b) => b.count - a.count);

  return (
    <DashboardShell
      navigation={navigation}
      active="DirectorDashboard"
      onRefresh={() => load()}
      overlay={<AiFab onPress={() => navigation.navigate('DirectorAI')} />}
    >
      <Text style={styles.heading}>Director Overview</Text>


      <View style={styles.ranges}>
        {RANGES.map(r => (
          <TouchableOpacity
            key={r.key}
            onPress={() => changeRange(r.key)}
            style={[styles.range, range === r.key && styles.rangeOn]}
          >
            <Text
              style={[styles.rangeText, range === r.key && styles.rangeTextOn]}
              numberOfLines={1}
            >
              {r.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {error ? (
        <InfoNote icon="alert-circle-outline" tone="red">
          {error}
        </InfoNote>
      ) : null}

      {/* 1. Live now (not affected by range) */}
      <SectionCard title="Live Now" icon="radar" tone="blue" actionLabel="Workflow" onAction={() => go('VehicleWorkflow', { filter: 'open' })}>
        <KpiGrid
          items={[
            { label: 'At Gate', value: live.atGate ?? '–', icon: 'truck-outline', tone: 'gold', onPress: () => go('ArrivedAtFactory') },
            { label: 'Inside Factory', value: live.inside ?? '–', icon: 'factory', tone: 'blue', onPress: () => go('InsideFactory') },
            { label: 'On Road', value: live.onRoad ?? '–', icon: 'truck-fast-outline', tone: 'purple', onPress: () => go('LiveTrips') },
            { label: 'SLA Overdue', value: sla.overdue ?? '–', icon: 'clock-alert-outline', tone: 'red', onPress: () => go('VehicleWorkflow', { filter: 'late' }) },
          ]}
        />
        <View style={{ height: 10 }} />
        <ShareBar
          items={[
            { label: 'Outward', value: live.outward || 0, color: Colors.success },
            { label: 'Inward', value: live.inward || 0, color: Colors.warning },
          ]}
        />
      </SectionCard>

      {/* 1b. Return journeys: unloading done → back at the factory gate */}
      <SectionCard
        title="Return Journeys"
        icon="keyboard-return"
        tone="green"
        actionLabel="Delays"
        onAction={() => go('DelayedTripsReport')}
      >
        <KpiGrid
          items={[
            { label: 'Returning Now', value: returningNow, icon: 'truck-fast-outline', tone: 'green', onPress: () => go('TripPerformanceReport') },
            { label: 'Returned', value: returns?.perf ? perfSm.returnedTrips ?? 0 : '–', icon: 'home-import-outline', tone: 'blue', onPress: () => go('TripPerformanceReport') },
            { label: 'Late Returns', value: returns?.delayed ? delSm.returnDelayed ?? 0 : '–', icon: 'clock-alert-outline', tone: 'red', onPress: () => go('DelayedTripsReport') },
            { label: 'Avg Return', value: mins(perfSm.avgReturnMins), icon: 'timer-outline', tone: 'gold', onPress: () => go('TripPerformanceReport') },
          ]}
        />
        <Text style={[styles.rowMeta, styles.returnNote]}>
          {notStartedReturn ? `${notStartedReturn} unloaded, return not started · ` : ''}
          {delSm.returningLate ? `${delSm.returningLate} late & still on the way · ` : ''}
          {delSm.returnDelayed ? `Avg return delay ${mins(delSm.avgReturnDelayMins)} · ` : ''}
          Expected return = planned road time + 15 min
        </Text>
      </SectionCard>

      {/* 2. Flow in range */}
      <SectionCard title="Trip Reports" icon="file-chart-outline" tone="purple">
        <KpiGrid
          items={[
            { label: 'Driver-wise', value: 'Expenses', icon: 'cash-multiple', tone: 'purple', onPress: () => go('ExpenseReport') },
            { label: 'Day × type', value: 'Monthly', icon: 'calendar-month-outline', tone: 'green', onPress: () => go('MonthlyExpenseReport') },
            { label: 'Late trips', value: 'Delays', icon: 'clock-alert-outline', tone: 'red', onPress: () => go('DelayedTripsReport') },
            { label: 'Stages & drivers', value: 'Performance', icon: 'speedometer', tone: 'blue', onPress: () => go('TripPerformanceReport') },
          ]}
        />
      </SectionCard>

      <SectionCard title="Vehicle Flow" icon="chart-bar" tone="green" actionLabel="Reports" onAction={() => go('ReportsList', { tab: 'reports' })}>
        <MiniBars
          data={[period.arrived, period.gateIn, period.assigned, period.loaded, period.billed, period.gateOut, period.completed].map(n => n || 0)}
          labels={['Arrived', 'Gate In', 'Assigned', 'Loaded', 'Billed', 'Gate Out', 'Done']}
          color={Colors.accent}
        />
      </SectionCard>

      {/* 3. Team performance per stage */}
      <SectionCard title="Team Performance" icon="account-group-outline" tone="purple">
        {stages.some(s => s.count) ? (
          stages.map(s => {
            const tone = toneForPct(s.onTimePct);
            return (
              <View key={s.key} style={styles.stageRow}>
                <View style={styles.stageHead}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{s.stage}</Text>
                    <Text style={styles.rowMeta}>
                      {s.owner} • {s.count} done • avg {fmtDur(s.avgMinutes)}
                      {s.limit ? ` (SLA ${s.limit}m)` : ''}
                    </Text>
                  </View>
                  <Pill
                    label={s.onTimePct === null ? (s.count ? 'No SLA' : 'No data') : `${s.onTimePct}% on time`}
                    tone={tone}
                  />
                </View>
                {s.onTimePct !== null ? (
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${s.onTimePct}%`, backgroundColor: barColor[tone] }]} />
                  </View>
                ) : null}
              </View>
            );
          })
        ) : (
          <EmptyState icon="account-clock-outline" text="No stage completed in this period" />
        )}
      </SectionCard>

      {/* 4. Overdue now by team */}
      <SectionCard title={`Overdue Now (${sla.overdue || 0})`} icon="alert-octagon-outline" tone="red" actionLabel="All" onAction={() => go('VehicleWorkflow', { filter: 'late' })}>
        {owners.length ? (
          owners.map(o => (
            <TouchableOpacity key={o.owner} activeOpacity={0.75} style={styles.listRow} onPress={() => go(OWNER_ROUTE[o.owner] || 'VehicleWorkflow', OWNER_ROUTE[o.owner] ? undefined : { filter: 'late' })}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{o.owner}</Text>
                <Text style={styles.rowMeta}>
                  Worst {fmtDur(o.worst)} over • {o.notAcked} without reason
                </Text>
              </View>
              <Pill label={`${o.count} late`} tone="red" />
            </TouchableOpacity>
          ))
        ) : (
          <EmptyState text="All teams are within SLA" />
        )}
      </SectionCard>

      {/* 5. Top customers */}
      <SectionCard title="Top Customers (dispatched)" icon="account-star-outline" tone="gold">
        {director?.customers?.length ? (
          director.customers.map((c, i) => (
            <View key={c.customerId} style={styles.listRow}>
              <Text style={styles.rank}>{i + 1}</Text>
              <Text style={[styles.rowTitle, { flex: 1 }]} numberOfLines={1}>{c.name}</Text>
              <Pill label={`${c.dispatched} vehicles`} tone="gold" />
            </View>
          ))
        ) : (
          <EmptyState icon="account-outline" text="No dispatch in this period" />
        )}
      </SectionCard>

      {/* 6. People activity */}
      <SectionCard title="Most Active People" icon="account-check-outline" tone="blue">
        {director?.team?.length ? (
          director.team.map(u => (
            <View key={u.userId} style={styles.listRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>{u.name}</Text>
                <Text style={styles.rowMeta}>{(u.roles || []).map(r => ROLE_LABEL[r] || r).join(', ')}</Text>
              </View>
              <Pill label={`${u.actions} actions`} tone="blue" />
            </View>
          ))
        ) : (
          <EmptyState icon="account-outline" text="No activity in this period" />
        )}
      </SectionCard>

      {/* 7. Delay reasons */}
      <SectionCard title="Delay Reasons" icon="comment-alert-outline" tone="red">
        {director?.delays?.length ? (
          director.delays.map(d => (
            <View key={d.id} style={styles.listRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>{d.tripNumber} – {d.vehicleRegNo}</Text>
                <Text style={styles.rowMeta} numberOfLines={2}>{d.delayReason}</Text>
              </View>
              <Text style={styles.rowMeta}>{formatTripDate(d.delayAcknowledgedAt)}</Text>
            </View>
          ))
        ) : (
          <EmptyState text="No delay recorded in this period" />
        )}
      </SectionCard>

      {/* 8. Expenses */}
      <SectionCard title={`Trip Expenses • ${rupee(period.expenseTotal)}`} icon="cash-multiple" tone="gold">
        <Text style={styles.rowMeta}>{period.expenseCount || 0} expense entries by drivers</Text>
        {/* Split by trip leg: before unloading vs on the way back to the factory */}
        <View style={styles.listRow}>
          <Text style={[styles.rowTitle, { flex: 1 }]} numberOfLines={1}>
            Onward trip ({period.onwardExpenseCount || 0})
          </Text>
          <Text style={styles.amount}>{rupee(period.onwardExpenseTotal)}</Text>
        </View>
        <TouchableOpacity activeOpacity={0.7} style={styles.listRow} onPress={() => go('ExpenseReport')}>
          <Text style={[styles.rowTitle, { flex: 1 }]} numberOfLines={1}>
            Return trip ({period.returnExpenseCount || 0})
          </Text>
          <Text style={styles.amount}>{rupee(period.returnExpenseTotal)}</Text>
        </TouchableOpacity>
        {(director?.expenses || []).length ? <Text style={[styles.rowMeta, { marginTop: 8 }]}>Top expenses</Text> : null}
        {(director?.expenses || []).map(e => (
          <View key={e.description} style={styles.listRow}>
            <Text style={[styles.rowTitle, { flex: 1 }]} numberOfLines={1}>{e.description}</Text>
            <Text style={styles.amount}>{rupee(e.total)}</Text>
          </View>
        ))}
      </SectionCard>

      {/* 9. Masters */}
      <SectionCard title="Company Setup" icon="domain" tone="navy">
        <KpiGrid
          items={[
            { label: 'Active Users', value: masters.activeUsers ?? '–', icon: 'account-multiple-outline', tone: 'purple' },
            { label: 'Vehicles', value: masters.vehicles ?? '–', icon: 'truck-outline', tone: 'blue' },
            { label: 'Customers', value: masters.customers ?? '–', icon: 'account-tie-outline', tone: 'gold' },
            { label: 'Total Trips', value: live.totalTrips ?? '–', icon: 'map-marker-distance', tone: 'green', onPress: () => go('LiveTrips') },
          ]}
        />
        <View style={styles.roleWrap}>
          {Object.entries(masters.usersByRole || {}).map(([r, n]) => (
            <Pill key={r} label={`${ROLE_LABEL[r] || r}: ${n}`} tone="navy" style={{ marginRight: 6, marginTop: 6 }} />
          ))}
        </View>
      </SectionCard>

      <TouchableOpacity activeOpacity={0.8} style={styles.fullBtn} onPress={() => go('ReportsList', { tab: 'reports' })}>
        <Text style={styles.fullBtnText}>Open Full Reports →</Text>
      </TouchableOpacity>
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  returnNote: { marginTop: 10 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  kpi: {
    width: '48.5%',
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 14,
    marginBottom: 8,
  },
  kpiIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiFull: { width: '100%' },
  kpiBody: { flex: 1, minWidth: 0 },
  kpiValue: { fontSize: 20, fontWeight: '800', color: Colors.TitleColor },
  kpiValueSmall: { fontSize: 18 },
  kpiTitle: { fontSize: 14.5 },
  kpiLabel: { fontSize: 11, fontWeight: '600', color: Colors.SecondTitleColor },
  heading: { fontSize: 18, fontWeight: '800', color: Colors.TitleColor, marginBottom: 10 },
  ranges: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  range: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.cardColor,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  rangeOn: { backgroundColor: Colors.primary2, borderColor: Colors.primary2 },
  rangeText: { fontSize: 12, fontWeight: '700', color: Colors.SecondTitleColor },
  rangeTextOn: { color: Colors.white },
  stageRow: { paddingVertical: 8 },
  stageHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { height: 6, borderRadius: 3, backgroundColor: Colors.cardColorLight, marginTop: 6, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  rowTitle: { fontSize: 13, fontWeight: '700', color: Colors.TitleColor },
  rowMeta: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  rank: { width: 20, fontSize: 13, fontWeight: '800', color: Colors.warning },
  amount: { fontSize: 13, fontWeight: '800', color: Colors.TitleColor },
  roleWrap: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  fullBtn: { alignItems: 'center', paddingVertical: 14, marginTop: 4, marginBottom: 20 },
  fullBtnText: { fontSize: 14, fontWeight: '800', color: Colors.accent },
});

export default DirectorDashboard;
