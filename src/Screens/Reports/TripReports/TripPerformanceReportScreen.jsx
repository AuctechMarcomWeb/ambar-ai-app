// Director – Trip Performance Report (cards): stage averages, driver-wise
// performance and every trip's stage times. API: GET /reports/trip-performance
import React, { useState } from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity, StyleSheet } from 'react-native';

import { SubShell } from '../../../components/Workflow/Shells';
import { EmptyState, Pill } from '../../../components/Workflow/WorkflowUI';
import Colors from '../../../themes/colors';
import { getTripPerformanceReport } from '../../../api/reports';
import {
  RangeChips,
  StatRow,
  KV,
  LoadMore,
  usePagedReport,
  fmtMins,
  fmtDate,
  reportStyles as rs,
} from './reportKit';

const TABS = [
  { key: 'stages', label: 'Stages' },
  { key: 'drivers', label: 'Drivers' },
  { key: 'trips', label: 'Trips' },
];

const pctTone = p => (p == null ? 'navy' : p >= 90 ? 'green' : p >= 70 ? 'gold' : 'red');

const TripPerformanceReportScreen = ({ navigation }) => {
  const [range, setRange] = useState('month');
  const [tab, setTab] = useState('stages');
  const r = usePagedReport(getTripPerformanceReport, range);
  const sm = r.body?.summary || {};
  const drivers = r.body?.drivers || [];

  return (
    <SubShell navigation={navigation} title="Trip Performance" rightIcon="refresh" onRightPress={r.reload}>
      <RangeChips value={range} onChange={setRange} />

      <StatRow
        items={[
          { label: 'Trips', value: String(sm.totalTrips ?? 0), tone: 'blue' },
          { label: 'On time', value: `${sm.onTimePct ?? 0}%`, tone: pctTone(sm.onTimePct) },
          { label: 'Avg in factory', value: fmtMins(sm.avgFactoryMins), tone: 'purple' },
          { label: 'Avg road', value: fmtMins(sm.avgTravelMins), tone: 'gold' },
        ]}
      />

      <View style={st.tabs}>
        {TABS.map(t => (
          <TouchableOpacity
            key={t.key}
            onPress={() => setTab(t.key)}
            style={[st.tab, tab === t.key && st.tabOn]}
            activeOpacity={0.85}
          >
            <Text style={[st.tabText, tab === t.key && st.tabTextOn]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {r.error ? <Text style={rs.error}>{r.error}</Text> : null}

      {r.loading ? (
        <ActivityIndicator color={Colors.primary} style={rs.loader} />
      ) : !sm.totalTrips ? (
        <EmptyState icon="chart-line" text="No trips in this period" />
      ) : tab === 'stages' ? (
        <>
          {(sm.stages || []).map(s => (
            <View key={s.key} style={rs.card}>
              <View style={rs.cardHead}>
                <View style={rs.flex}>
                  <Text style={rs.title}>{s.label}</Text>
                  <Text style={rs.sub}>{s.owner}</Text>
                </View>
                <Pill label={s.onTimePct == null ? 'No data' : `${s.onTimePct}% on time`} tone={pctTone(s.onTimePct)} />
              </View>
              <View style={rs.divider} />
              <KV label="Average time" value={fmtMins(s.avgMinutes)} danger={s.avgMinutes > s.limit} />
              <KV label="Limit" value={fmtMins(s.limit)} />
              <KV label="Max time" value={fmtMins(s.maxMinutes)} />
              <KV label="Trips / late" value={`${s.count} / ${s.late}`} danger={s.late > 0} />
            </View>
          ))}
          <View style={rs.card}>
            <View style={rs.cardHead}>
              <View style={rs.flex}>
                <Text style={rs.title}>Road travel</Text>
                <Text style={rs.sub}>Driver</Text>
              </View>
            </View>
            <View style={rs.divider} />
            <KV label="Avg planned" value={fmtMins(sm.avgPlannedMins)} />
            <KV label="Avg actual" value={fmtMins(sm.avgTravelMins)} danger={sm.avgTravelMins > sm.avgPlannedMins} />
            <KV label="Completed trips" value={String(sm.completedTrips ?? 0)} />
          </View>
        </>
      ) : tab === 'drivers' ? (
        !drivers.length ? (
          <EmptyState icon="account-off-outline" text="No driver trips in this period" />
        ) : (
          drivers.map(d => (
            <View key={d.driverId} style={rs.card}>
              <View style={rs.cardHead}>
                <Text style={[rs.title, rs.flex]}>{d.driverName}</Text>
                <Pill label={`${d.onTimePct}% on time`} tone={pctTone(d.onTimePct)} />
              </View>
              <View style={rs.divider} />
              <KV label="Trips" value={`${d.trips} (${d.onTimeTrips} on time)`} />
              <KV label="Avg road time" value={fmtMins(d.avgTravelMins)} />
              <KV label="Avg delay (late trips)" value={fmtMins(d.avgDelayMins)} danger={d.avgDelayMins > 0} />
            </View>
          ))
        )
      ) : (
        <>
          {r.rows.map(t => (
            <View key={t.tripId} style={rs.card}>
              <View style={rs.cardHead}>
                <View style={rs.flex}>
                  <Text style={rs.title}>
                    {t.vehicleNo} · {t.tripNumber}
                  </Text>
                  <Text style={rs.sub}>
                    {fmtDate(t.date)} · {t.driverName}
                  </Text>
                  <Text style={rs.sub}>{t.customerName}</Text>
                </View>
                <Pill label={t.onTime ? 'On time' : 'Late'} tone={t.onTime ? 'green' : 'red'} />
              </View>
              <View style={rs.divider} />
              {t.stages.map(s => (
                <KV key={s.key} label={s.label} value={s.minutes == null ? '-' : fmtMins(s.minutes)} danger={s.late} />
              ))}
              <KV
                label="Road (planned / actual)"
                value={`${fmtMins(t.plannedMins)} / ${t.actualMins == null ? '-' : fmtMins(t.actualMins)}`}
                danger={!!t.travelDelayMins}
              />
              <KV label="Total trip" value={fmtMins(t.totalMins)} />
            </View>
          ))}
          {r.hasMore ? <LoadMore onPress={r.loadMore} loading={r.loadingMore} /> : null}
        </>
      )}
    </SubShell>
  );
};

const st = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  tab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: Colors.cardColor,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  tabOn: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  tabText: { fontWeight: '700', color: Colors.neutral.textSecondary, fontSize: 12.5 },
  tabTextOn: { color: Colors.white },
});

export default TripPerformanceReportScreen;
