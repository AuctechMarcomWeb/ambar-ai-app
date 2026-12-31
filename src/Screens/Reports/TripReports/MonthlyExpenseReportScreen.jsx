// Director – Monthly Expense Report (cards): month total by expense type, then
// one card per day with each type's amount (Diesel, Toll, ...).
// API: GET /reports/expenses/monthly
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';

import { SubShell } from '../../../components/Workflow/Shells';
import { EmptyState, SectionCard } from '../../../components/Workflow/WorkflowUI';
import Colors from '../../../themes/colors';
import { getMonthlyExpenseReport } from '../../../api/reports';
import { MonthStepper, StatRow, KV, rupee, ym, reportStyles as rs } from './reportKit';
import ReportFilters from './ReportFilters';

const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayLabel = d => {
  const [y, m, dd] = d.split('-').map(Number);
  return { date: `${String(dd).padStart(2, '0')} ${MON[m - 1]}`, day: DAY[new Date(y, m - 1, dd).getDay()] };
};

const MonthlyExpenseReportScreen = ({ navigation }) => {
  const [month, setMonth] = useState(ym(new Date()));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({});
  const filterKey = JSON.stringify(filters);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await getMonthlyExpenseReport(month, JSON.parse(filterKey));
    if (res.success) {
      setData(res.data);
      setError('');
    } else {
      setError(res.status === 403 ? 'Only Director / Admin can see this report.' : res.message);
    }
    setLoading(false);
  }, [month, filterKey]);

  useEffect(() => {
    load();
  }, [load]);

  const types = data?.types || [];
  const totals = data?.totals || {};
  // Latest day first, only days that have expenses
  const days = (data?.rows || []).filter(r => r.total > 0).reverse();
  const byType = [...types]
    .map(t => ({ t, amt: totals.byType?.[t] || 0 }))
    .sort((a, b) => b.amt - a.amt);

  return (
    <SubShell navigation={navigation} title="Monthly Expense Report" rightIcon="refresh" onRightPress={load}>
      <MonthStepper month={month} onChange={setMonth} />
      <ReportFilters show={['company', 'driver', 'vehicle', 'type']} value={filters} onChange={setFilters} />

      <StatRow
        items={[
          { label: 'Month total', value: rupee(totals.grandTotal), tone: 'purple' },
          { label: 'Entries', value: String(totals.count ?? 0), tone: 'blue' },
          { label: 'Days', value: String(days.length), tone: 'gold' },
        ]}
      />
      <StatRow
        items={[
          { label: 'Onward trip', value: rupee(totals.onwardAmount), tone: 'blue' },
          { label: `Return trip (${totals.returnCount ?? 0})`, value: rupee(totals.returnAmount), tone: 'gold' },
        ]}
      />

      {error ? <Text style={rs.error}>{error}</Text> : null}

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={rs.loader} />
      ) : !days.length ? (
        <EmptyState icon="calendar-blank-outline" text={Object.keys(filters).length ? 'No expenses this month for these filters' : 'No expenses this month'} />
      ) : (
        <>
          <SectionCard title="Month total by type" icon="chart-donut" tone="purple">
            {byType.map(({ t, amt }) => (
              <KV key={t} label={t} value={amt ? rupee(amt) : '–'} />
            ))}
            <View style={rs.divider} />
            <KV label="Onward trip" value={rupee(totals.onwardAmount)} />
            <KV label="Return trip" value={rupee(totals.returnAmount)} />
            <View style={rs.divider} />
            <View style={st.totalRow}>
              <Text style={st.totalLabel}>Total</Text>
              <Text style={rs.amount}>{rupee(totals.grandTotal)}</Text>
            </View>
          </SectionCard>

          {days.map(r => {
            const d = dayLabel(r.date);
            const used = types.filter(t => r.amounts[t]);
            return (
              <View key={r.date} style={rs.card}>
                <View style={rs.cardHead}>
                  <View style={rs.flex}>
                    <Text style={rs.title}>{d.date}</Text>
                    <Text style={rs.sub}>{d.day}</Text>
                  </View>
                  <Text style={rs.amount}>{rupee(r.total)}</Text>
                </View>
                <View style={rs.divider} />
                {used.map(t => (
                  <KV key={t} label={t} value={rupee(r.amounts[t])} />
                ))}
                {r.returnAmount > 0 ? (
                  <>
                    <View style={rs.divider} />
                    <KV label="Onward trip" value={rupee(r.onwardAmount)} />
                    <KV label={`Return trip (${r.returnCount})`} value={rupee(r.returnAmount)} />
                  </>
                ) : null}
              </View>
            );
          })}
        </>
      )}
    </SubShell>
  );
};

const st = StyleSheet.create({
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 14, fontWeight: '800', color: Colors.TitleColor },
});

export default MonthlyExpenseReportScreen;
