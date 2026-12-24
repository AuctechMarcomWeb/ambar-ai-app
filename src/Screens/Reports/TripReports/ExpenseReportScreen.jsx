// Director – Expense Report (cards): every driver expense with trip distance,
// planned and actual time. API: GET /reports/expenses
import React, { useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';

import { SubShell } from '../../../components/Workflow/Shells';
import { EmptyState, Pill } from '../../../components/Workflow/WorkflowUI';
import Colors from '../../../themes/colors';
import { getExpenseReport } from '../../../api/reports';
import {
  RangeChips,
  StatRow,
  KV,
  LoadMore,
  usePagedReport,
  rupee,
  fmtMins,
  fmtKm,
  fmtDate,
  reportStyles as rs,
} from './reportKit';
import ReportFilters from './ReportFilters';

const ExpenseReportScreen = ({ navigation }) => {
  const [range, setRange] = useState('month');
  const [filters, setFilters] = useState({});
  const r = usePagedReport(getExpenseReport, range, filters);
  const filtered = Object.keys(filters).length > 0;
  const summary = r.body?.summary || {};
  const top = (summary.byType || []).slice(0, 2);

  return (
    <SubShell navigation={navigation} title="Expense Report" rightIcon="refresh" onRightPress={r.reload}>
      <RangeChips value={range} onChange={setRange} />
      <ReportFilters show={['driver', 'vehicle', 'type']} value={filters} onChange={setFilters} />

      <StatRow
        items={[
          { label: 'Total', value: rupee(summary.totalAmount), tone: 'purple' },
          { label: 'Entries', value: String(summary.count ?? 0), tone: 'blue' },
          ...top.map(t => ({ label: t.expenseType, value: rupee(t.amount), tone: 'gold' })),
        ].slice(0, 4)}
      />

      {r.error ? <Text style={rs.error}>{r.error}</Text> : null}

      {r.loading ? (
        <ActivityIndicator color={Colors.primary} style={rs.loader} />
      ) : !r.rows.length ? (
        <EmptyState icon="cash-remove" text={filtered ? 'No expenses for these filters' : 'No expenses in this period'} />
      ) : (
        r.rows.map(e => {
          const late = e.plannedMins != null && e.actualMins != null && e.actualMins > e.plannedMins;
          return (
            <View key={e.id} style={rs.card}>
              <View style={rs.cardHead}>
                <View style={rs.flex}>
                  <Text style={rs.title}>{e.driverName}</Text>
                  <Text style={rs.sub}>
                    {fmtDate(e.date)} · {e.vehicleNo} · {e.tripNumber}
                  </Text>
                </View>
                <Text style={rs.amount}>{rupee(e.amount)}</Text>
              </View>
              <View style={rs.tags}>
                <Pill label={e.expenseType} tone="purple" icon="tag-outline" />
              </View>
              <View style={rs.divider} />
              <KV label="Customer" value={e.customerName} />
              <KV label="Distance" value={fmtKm(e.distance)} />
              <KV label="Planned time" value={fmtMins(e.plannedMins)} />
              <KV
                label="Actual time taken"
                value={e.actualMins == null ? 'Not reached yet' : fmtMins(e.actualMins)}
                danger={late}
              />
              {e.description && e.description !== e.expenseType ? <KV label="Note" value={e.description} /> : null}
            </View>
          );
        })
      )}

      {r.hasMore && !r.loading ? <LoadMore onPress={r.loadMore} loading={r.loadingMore} /> : null}
    </SubShell>
  );
};

export default ExpenseReportScreen;
