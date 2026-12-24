// Director – Delay Trip Report (cards): trips late at a stage, late on the
// road, or with a delay reason. API: GET /reports/delayed-trips
import React, { useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';

import { SubShell } from '../../../components/Workflow/Shells';
import { EmptyState, Pill } from '../../../components/Workflow/WorkflowUI';
import Colors from '../../../themes/colors';
import { getDelayedTripsReport } from '../../../api/reports';
import {
  RangeChips,
  StatRow,
  KV,
  LoadMore,
  usePagedReport,
  fmtMins,
  fmtKm,
  fmtDate,
  reportStyles as rs,
} from './reportKit';
import ReportFilters from './ReportFilters';

const DelayedTripsReportScreen = ({ navigation }) => {
  const [range, setRange] = useState('month');
  const [filters, setFilters] = useState({});
  const r = usePagedReport(getDelayedTripsReport, range, filters);
  const sm = r.body?.summary || {};
  const worst = Object.entries(sm.lateByStage || {}).sort((a, b) => b[1] - a[1])[0];

  return (
    <SubShell navigation={navigation} title="Delay Trip Report" rightIcon="refresh" onRightPress={r.reload}>
      <RangeChips value={range} onChange={setRange} />
      <ReportFilters show={['driver']} value={filters} onChange={setFilters} />

      <StatRow
        items={[
          { label: 'Delayed', value: `${sm.delayedTrips ?? 0}/${sm.totalTrips ?? 0}`, tone: 'red' },
          { label: 'Delayed %', value: `${sm.delayedPct ?? 0}%`, tone: 'gold' },
          { label: 'Avg road delay', value: fmtMins(sm.avgTravelDelayMins), tone: 'purple' },
        ]}
      />
      {worst && worst[1] ? (
        <Text style={rs.note}>
          Most late stage: {worst[0]} ({worst[1]} trips)
        </Text>
      ) : null}

      {r.error ? <Text style={rs.error}>{r.error}</Text> : null}

      {r.loading ? (
        <ActivityIndicator color={Colors.primary} style={rs.loader} />
      ) : !r.rows.length ? (
        <EmptyState icon="check-decagram-outline" text="No delayed trips in this period" />
      ) : (
        r.rows.map(t => (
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
            </View>
            <View style={rs.tags}>
              {t.travelDelayMins ? (
                <Pill label={`Road +${fmtMins(t.travelDelayMins)}`} tone="red" icon="truck-fast-outline" />
              ) : null}
              {t.stages
                .filter(s => s.late)
                .map(s => (
                  <Pill key={s.key} label={`${s.label} +${fmtMins(s.lateBy)}`} tone="gold" icon="clock-alert-outline" />
                ))}
            </View>
            <View style={rs.divider} />
            <KV label="Distance" value={fmtKm(t.distance)} />
            <KV label="Planned travel" value={fmtMins(t.plannedMins)} />
            <KV
              label="Actual travel"
              value={t.actualMins == null ? 'Not reached yet' : fmtMins(t.actualMins)}
              danger={!!t.travelDelayMins}
            />
            <KV label="Time inside factory" value={fmtMins(t.factoryMins)} />
            {t.delayReason ? <Text style={rs.reason}>Reason: {t.delayReason}</Text> : null}
          </View>
        ))
      )}

      {r.hasMore && !r.loading ? <LoadMore onPress={r.loadMore} loading={r.loadingMore} /> : null}
    </SubShell>
  );
};

export default DelayedTripsReportScreen;
