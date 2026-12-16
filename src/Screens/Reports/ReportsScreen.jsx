import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../themes/colors';
import { FontFamily } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import { fmtDur, homeRouteFor } from '../../utils/workflow';
import { useSelector } from 'react-redux';
import { formatTripTime, formatTripDate, TRIP_STATUS_LABELS } from '../../utils/trip';
import { getDashboardReport } from '../../api/reports';
import { navigateTo } from '../../navigation/navigationRef';

// Reports – live /reports/dashboard API (SUPERADMIN / ADMIN / DIRECTOR / HOD only)
const TABS = [
  { key: 'reports', label: 'Reports' },
  { key: 'audit', label: 'Audit Log' },
];

const RANGES = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 Days' },
  { key: '30d', label: '30 Days' },
];

const ACTION_LABEL = {
  ARRIVED_AT_FACTORY: 'Arrived at factory',
  GATE_IN: 'Gate-In',
  TRIP_ASSIGNED: 'Assigned to dispatch',
  ACKNOWLEDGE_DELAY: 'Delay acknowledged',
  LOADING_STARTED: 'Loading started',
  LOADING_COMPLETE: 'Loading complete',
  BILL_GENERATED: 'Bill generated',
  GATE_OUT: 'Gate-Out',
  IN_TRANSIT: 'In transit',
  ARRIVED_AT_CUSTOMER: 'Reached customer',
  UNLOADING_COMPLETE: 'Unloading complete',
  RETURN_TO_FACTORY: 'Returning to factory',
  TRIP_COMPLETE: 'Trip complete',
  EXPENSE_ADDED: 'Expense added',
  CANCELLED: 'Cancelled',
};

const money = n =>
  `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const str = n => String(n ?? 0);

const buildReports = data => {
  const live = data.live || {};
  const period = data.period || {};
  const sla = data.sla || { items: [] };
  const statusCounts = live.statusCounts || {};
  const recent = data.recent || [];

  return [
    {
      id: 'vehicles',
      title: 'Vehicle Movement',
      description: 'Gate-in → loading → bill → gate-out',
      icon: 'truck-delivery-outline',
      color: colors.primary || '#1E9E3A',
      bg: colors.primaryLight || '#E6F6E8',
      metrics: [
        { label: 'Gate In', value: str(period.gateIn) },
        { label: 'Gate Out', value: str(period.gateOut) },
        { label: 'Inside Now', value: str(live.inside) },
      ],
      highlight: `${period.outward || 0} outward · ${period.inward || 0} inward gate-ins in this period.`,
      sections: [
        {
          title: 'Stage Throughput',
          rows: [
            { label: 'Arrived at factory', value: str(period.arrived) },
            { label: 'Gate-In complete', value: str(period.gateIn) },
            { label: 'Assigned to dispatch', value: str(period.assigned) },
            { label: 'Loading complete', value: str(period.loaded) },
            { label: 'Bill generated', value: str(period.billed) },
            { label: 'Gate-Out complete', value: str(period.gateOut) },
          ],
        },
        {
          title: 'Movement Split (gate-in)',
          rows: [
            { label: 'Outward (Outloading)', value: str(period.outward) },
            { label: 'Inward (Inloading)', value: str(period.inward) },
          ],
        },
      ],
    },
    {
      id: 'trips',
      title: 'Trip Status',
      description: 'Live trip lifecycle & deliveries',
      icon: 'map-marker-path',
      color: colors.info || '#2563EB',
      bg: colors.infoBg || 'rgba(37,99,235,0.12)',
      metrics: [
        { label: 'Open Trips', value: str(live.open) },
        { label: 'On Road', value: str(live.onRoad) },
        { label: 'Completed', value: str(period.completed) },
      ],
      highlight: live.open
        ? `${live.open} trip(s) open; ${live.atGate || 0} waiting at gate, ${live.onRoad || 0} on road.`
        : 'No trips are currently in progress.',
      sections: [
        {
          title: 'Current Status (all trips)',
          rows: Object.keys(TRIP_STATUS_LABELS)
            .filter(k => statusCounts[k])
            .map(k => ({ label: TRIP_STATUS_LABELS[k], value: str(statusCounts[k]) })),
        },
        {
          title: 'Day-wise (arrived / completed)',
          rows: (data.trend || [])
            .slice()
            .reverse()
            .filter(d => d.arrived || d.completed)
            .slice(0, 15)
            .map(d => ({ label: formatTripDate(d.date), value: `${d.arrived} / ${d.completed}` })),
        },
      ],
    },
    {
      id: 'expenses',
      title: 'Trip Expenses',
      description: 'Driver expenses (toll, diesel …)',
      icon: 'cash-multiple',
      color: colors.accent || '#5B2FC9',
      bg: colors.primaryBg || 'rgba(91,47,201,0.12)',
      metrics: [
        { label: 'Total', value: money(period.expenseTotal) },
        { label: 'Entries', value: str(period.expenseCount) },
      ],
      highlight: period.expenseCount
        ? `${period.expenseCount} expense(s) worth ${money(period.expenseTotal)} in this period.`
        : 'No expenses recorded in this period.',
      sections: [
        {
          title: 'Summary',
          rows: [
            { label: 'Total amount', value: money(period.expenseTotal) },
            { label: 'Number of entries', value: str(period.expenseCount) },
            {
              label: 'Avg per trip completed',
              value: period.completed ? money(period.expenseTotal / period.completed) : '—',
            },
          ],
        },
      ],
    },
    {
      id: 'sla',
      title: 'SLA & Escalations',
      description: 'Stages running over time limit',
      icon: 'clock-alert-outline',
      color: colors.danger || '#E53935',
      bg: colors.dangerBg || 'rgba(229,57,53,0.12)',
      metrics: [
        { label: 'Overdue', value: str(sla.overdue) },
        { label: 'Not Acked', value: str(sla.unacknowledged) },
      ],
      highlight: sla.items?.length
        ? `${sla.items[0].vehicleRegNo} – ${sla.items[0].stage} (${sla.items[0].owner}) ${fmtDur(sla.items[0].minutes)}`
        : 'No active escalations. All stages are within SLA.',
      sections: [
        {
          title: 'Overdue Stages',
          rows: (sla.items || []).map(i => ({
            label: `${i.vehicleRegNo} · ${i.stage} · ${i.owner}`,
            value: `${fmtDur(i.minutes)}${i.acknowledged ? ' ✓' : ''}`,
          })),
        },
      ],
    },
    {
      id: 'audit',
      title: 'Audit Trail',
      description: 'Every trip change with user & time',
      icon: 'history',
      color: colors.warning || '#F59E0B',
      bg: colors.warningBg || 'rgba(245,158,11,0.14)',
      metrics: [
        { label: 'Recent Events', value: str(recent.length) },
        { label: 'Last Event', value: recent.length ? formatTripTime(recent[0].performedAt) : '—' },
      ],
      highlight: recent.length
        ? `${recent[0].performer?.name || 'System'} — ${ACTION_LABEL[recent[0].action] || recent[0].action} on ${recent[0].vehicleRegNo || recent[0].tripNumber}`
        : 'No trip changes recorded yet.',
      sections: [
        {
          title: 'Recent Activity',
          rows: recent.map(a => ({
            label: `${ACTION_LABEL[a.action] || a.action} · ${a.vehicleRegNo || a.tripNumber || '-'}`,
            value: `${a.performer?.name || 'System'} · ${formatTripTime(a.performedAt)}`,
          })),
        },
      ],
    },
  ];
};

const ReportsScreen = ({ navigation, route }) => {
  const homeUser = useSelector(state => state.user?.user || state.user?.profile);
  const [tab, setTab] = useState(route?.params?.tab || 'reports');
  const [range, setRange] = useState('today');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (rangeKey = range) => {
    const res = await getDashboardReport(rangeKey);
    if (res.success && res.data) {
      setData(res.data);
      setError('');
    } else {
      setError(
        res.status === 403
          ? 'Reports are available to Admin / Director only.'
          : res.message || 'Could not load report.',
      );
    }
    setLoading(false);
    setRefreshing(false);
  }, [range]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const changeRange = key => {
    if (key === range) return;
    setLoading(true);
    setRange(key);
  };

  const reports = data ? buildReports(data) : [];
  const audit = data?.recent || [];
  const rangeLabel = RANGES.find(r => r.key === range)?.label || 'Today';
  const generatedOn = data?.generatedAt
    ? `Updated ${formatTripTime(data.generatedAt)}`
    : 'Updated —';

  const handleBack = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigateTo(homeRouteFor(homeUser));
    }
  };

  const openReport = report => {
    const fullReport = {
      ...report,
      status: 'Live',
      statusColor: report.color,
      dateRange: rangeLabel,
      generatedOn,
    };
    navigation?.navigate?.('ReportDetails', { report: fullReport });
  };

  const renderReport = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.75}
      onPress={() => openReport(item)}
    >
      <View style={styles.cardHeader}>
        <View style={[styles.iconBadge, { backgroundColor: item.bg }]}>
          <Icon name={item.icon} size={22} color={item.color} />
        </View>
        <View style={styles.cardTitleWrap}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.cardSub} numberOfLines={1}>
            {item.description}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: item.bg }]}>
          <Text style={[styles.statusText, { color: item.color }]}>Live</Text>
        </View>
      </View>

      <View style={styles.metricsRow}>
        {item.metrics.map(metric => (
          <View key={metric.label} style={styles.metricBox}>
            <Text style={styles.metricLabel} numberOfLines={1}>
              {metric.label}
            </Text>
            <Text style={styles.metricValue} numberOfLines={1}>
              {metric.value}
            </Text>
          </View>
        ))}
      </View>

      {!!item.highlight && (
        <Text style={styles.highlight} numberOfLines={2}>
          {item.highlight}
        </Text>
      )}

      <View style={styles.cardFooter}>
        <Icon name="clock-outline" size={14} color={colors.textMuted} />
        <Text style={styles.footerText}>{generatedOn}</Text>
        <View style={styles.footerSpacer} />
        <Text style={[styles.footerText, styles.viewText]}>View report</Text>
        <Icon name="chevron-right" size={17} color={colors.primary} />
      </View>
    </TouchableOpacity>
  );

  const renderAudit = ({ item }) => (
    <View style={styles.auditCard}>
      <View style={styles.auditIcon}>
        <Icon name="history" size={18} color={colors.accent} />
      </View>
      <View style={styles.auditBody}>
        <View style={styles.auditTop}>
          <Text style={styles.auditAction} numberOfLines={1}>
            {ACTION_LABEL[item.action] || item.action}
          </Text>
          <Text style={styles.auditTime}>{formatTripTime(item.performedAt)}</Text>
        </View>
        <Text style={styles.auditMeta} numberOfLines={1}>
          {item.tripNumber || '-'} · {item.vehicleRegNo || '-'}
        </Text>
        {item.note ? (
          <Text style={styles.auditChange} numberOfLines={1}>
            {item.note}
          </Text>
        ) : null}
        <Text style={styles.auditUser}>by {item.performer?.name || 'System'}</Text>
      </View>
    </View>
  );

  const live = data?.live || {};

  return (
    <AppLayout statusBarColor={colors.primary2 || '#0B1F5C'}>
      <View style={styles.screen}>
        <StatusBar
          barStyle="light-content"
          backgroundColor={colors.primary2 || '#0B1F5C'}
        />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={handleBack}
            activeOpacity={0.75}
          >
            <Icon name="arrow-left" size={22} color={colors.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Reports</Text>
          <View style={styles.headerPlaceholder} />
        </View>

        {/* Live summary */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryValue}>{live.inside ?? '–'}</Text>
            <Text style={styles.summaryLabel}>Inside Factory</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryValue}>{live.onRoad ?? '–'}</Text>
            <Text style={styles.summaryLabel}>Live Trips</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={[styles.summaryValue, { color: colors.danger }]}>
              {data?.sla?.overdue ?? '–'}
            </Text>
            <Text style={styles.summaryLabel}>SLA Overdue</Text>
          </View>
        </View>

        {/* Period */}
        <View style={styles.tabs}>
          {RANGES.map(r => {
            const active = range === r.key;
            return (
              <TouchableOpacity
                key={r.key}
                style={[styles.tab, active && styles.tabActive]}
                activeOpacity={0.75}
                onPress={() => changeRange(r.key)}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {r.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          {TABS.map(t => {
            const active = tab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                style={[styles.tab, active && styles.tabActive]}
                activeOpacity={0.75}
                onPress={() => setTab(t.key)}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {loading && !refreshing ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={error ? [] : tab === 'reports' ? reports : audit}
            renderItem={tab === 'reports' ? renderReport : renderAudit}
            keyExtractor={item => String(item.id)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[colors.primary]}
                tintColor={colors.primary}
              />
            }
            ListEmptyComponent={
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Icon
                    name={error ? 'lock-outline' : 'file-chart-outline'}
                    size={32}
                    color={colors.primary}
                  />
                </View>
                <Text style={styles.emptyTitle}>
                  {error ? 'Report unavailable' : 'No data yet'}
                </Text>
                <Text style={styles.emptyText}>
                  {error || 'Reports are built from live trip activity.'}
                </Text>
              </View>
            }
          />
        )}
      </View>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    backgroundColor: colors.primary2 || '#0B1F5C',
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.glass || 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerPlaceholder: {
    width: 36,
    height: 36,
  },

  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: FontFamily?.semiBold || undefined,
    color: colors.white,
  },

  summaryRow: {
    flexDirection: 'row',
    margin: 16,
    marginBottom: 10,
    gap: 10,
  },

  summaryBox: {
    flex: 1,
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.neutral?.border || '#E2E8F0',
    paddingVertical: 12,
    alignItems: 'center',
  },

  summaryValue: {
    fontSize: 19,
    fontWeight: '700',
    color: colors.primary || '#1E9E3A',
  },

  summaryLabel: {
    fontSize: 10,
    color: colors.textSecondary || '#64748B',
    marginTop: 4,
  },

  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 4,
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.neutral?.border || '#E2E8F0',
    padding: 4,
  },

  tab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 7,
    alignItems: 'center',
  },

  tabActive: {
    backgroundColor: colors.primary || '#1E9E3A',
  },

  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary || '#64748B',
  },

  tabTextActive: {
    color: colors.white,
    fontWeight: '700',
  },

  list: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },

  card: {
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.neutral?.border || '#E2E8F0',
    padding: 14,
    marginBottom: 12,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  cardTitleWrap: {
    flex: 1,
  },

  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    fontFamily: FontFamily?.semiBold || undefined,
    color: colors.TitleColor || '#111A3A',
  },

  cardSub: {
    fontSize: 11,
    color: colors.textSecondary || '#64748B',
    marginTop: 3,
  },

  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },

  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 13,
  },

  metricBox: {
    flex: 1,
    backgroundColor: colors.cardColorLight || '#F8FAFC',
    borderRadius: 9,
    paddingVertical: 8,
    paddingHorizontal: 9,
  },

  metricLabel: {
    fontSize: 10,
    color: colors.textSecondary || '#64748B',
  },

  metricValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.TitleColor || '#111A3A',
    marginTop: 3,
  },

  highlight: {
    fontSize: 11,
    color: colors.textSecondary || '#64748B',
    marginTop: 11,
    lineHeight: 17,
  },

  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 11,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.neutral?.border || '#E2E8F0',
    gap: 5,
  },

  footerText: {
    fontSize: 10,
    color: colors.textMuted || '#94A3B8',
  },

  footerSpacer: {
    flex: 1,
  },

  viewText: {
    color: colors.primary || '#1E9E3A',
    fontWeight: '700',
  },

  // Audit log
  auditCard: {
    flexDirection: 'row',
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.neutral?.border || '#E2E8F0',
    padding: 12,
    marginBottom: 10,
  },

  auditIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: colors.primaryBg || 'rgba(91,47,201,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  auditBody: {
    flex: 1,
  },

  auditTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  auditAction: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.TitleColor || '#111A3A',
  },

  auditTime: {
    fontSize: 10,
    color: colors.textMuted || '#94A3B8',
    marginLeft: 8,
  },

  auditMeta: {
    fontSize: 11,
    color: colors.textSecondary || '#64748B',
    marginTop: 3,
  },

  auditChange: {
    fontSize: 11,
    color: colors.primary || '#1E9E3A',
    marginTop: 3,
  },

  auditUser: {
    fontSize: 10,
    color: colors.textMuted || '#94A3B8',
    marginTop: 4,
  },

  empty: {
    alignItems: 'center',
    paddingVertical: 70,
  },

  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.primaryLight || '#E6F6E8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.TitleColor || '#111A3A',
    marginTop: 12,
  },

  emptyText: {
    fontSize: 11,
    color: colors.textSecondary || '#64748B',
    marginTop: 5,
    textAlign: 'center',
  },
});

export default ReportsScreen;
