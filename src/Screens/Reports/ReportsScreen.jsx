import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';

import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../themes/colors';
import { FontFamily } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import useWorkflow, { useNow } from '../../hooks/useWorkflow';
import { fmtTime, isLate, isOpen } from '../../utils/workflow';
import { navigateTo } from '../../navigation/navigationRef';

const TABS = [
  { key: 'reports', label: 'Reports' },
  { key: 'audit', label: 'Audit Log' },
];

const ReportsScreen = ({ navigation }) => {
  const [tab, setTab] = useState('reports');
  const now = useNow(15000);
  const {
    vehicles = [],
    trips = [],
    visitors = [],
    audit = [],
    myNotifications = [],
  } = useWorkflow();

  const openVehicles = vehicles.filter(v => isOpen(v));
  const lateVehicles = openVehicles.filter(v => isLate(v, now));
  const outward = vehicles.filter(v => v.cat === 'Outward');
  const inward = vehicles.filter(v => v.cat === 'Inward');
  const exited = vehicles.filter(v => !isOpen(v));

  const activeTrips = trips.filter(t => t.st < 6);
  const gateTrips = trips.filter(t => t.st === 1);
  const completedTrips = trips.filter(t => t.st === 6);
  const insideVisitors = visitors.filter(v => !v.ex);
  const exitedVisitors = visitors.filter(v => v.ex);
  const alerts = myNotifications.filter(n => n.kind === 'bad');
  const latestAlert = alerts[0];

  const generatedOn = `Updated ${fmtTime(now)}`;

  const reports = [
    {
      id: 'vehicles',
      title: 'Vehicle Movement',
      description: 'Gate → allocation → loading → exit',
      icon: 'truck-delivery-outline',
      color: colors.primary || '#1E9E3A',
      bg: colors.primaryLight || '#E6F6E8',
      metrics: [
        { label: 'Total Vehicles', value: String(vehicles.length) },
        { label: 'Active', value: String(openVehicles.length) },
        { label: 'Exited', value: String(exited.length) },
      ],
      highlight: `${outward.length} outward · ${inward.length} inward movements recorded in the live workflow.`,
      sections: [
        {
          title: 'Movement Breakdown',
          rows: [
            { label: 'Outward vehicles', value: String(outward.length) },
            { label: 'Inward vehicles', value: String(inward.length) },
            { label: 'Completed / exited', value: String(exited.length) },
            { label: 'Currently active', value: String(openVehicles.length) },
          ],
        },
      ],
    },
    {
      id: 'trips',
      title: 'Trip Status',
      description: 'Driver trip lifecycle & deliveries',
      icon: 'map-marker-path',
      color: colors.info || '#2563EB',
      bg: colors.infoBg || 'rgba(37,99,235,0.12)',
      metrics: [
        { label: 'Active Trips', value: String(activeTrips.length) },
        { label: 'At Gate', value: String(gateTrips.length) },
        { label: 'Completed', value: String(completedTrips.length) },
      ],
      highlight: activeTrips.length
        ? `${activeTrips.length} trip(s) in progress; ${gateTrips.length} waiting at gate.`
        : 'No trips are currently in progress.',
      sections: [
        {
          title: 'Trip Breakdown',
          rows: [
            { label: 'Total trips', value: String(trips.length) },
            { label: 'In progress', value: String(activeTrips.length) },
            { label: 'Waiting at gate', value: String(gateTrips.length) },
            { label: 'Completed', value: String(completedTrips.length) },
          ],
        },
      ],
    },
    {
      id: 'gate',
      title: 'Gate Entry Register',
      description: 'Visitor & other vehicle entries',
      icon: 'gate',
      color: colors.accent || '#5B2FC9',
      bg: colors.primaryBg || 'rgba(91,47,201,0.12)',
      metrics: [
        { label: 'Total Entries', value: String(visitors.length) },
        { label: 'Inside Now', value: String(insideVisitors.length) },
        { label: 'Exited', value: String(exitedVisitors.length) },
      ],
      highlight: insideVisitors.length
        ? `${insideVisitors.length} vehicle(s) currently inside the premises.`
        : 'No visitor vehicle is currently inside.',
      sections: [
        {
          title: 'Entry Breakdown',
          rows: visitors.slice(0, 8).map(v => ({
            label: `${v.no} · ${v.nm || v.ty}`,
            value: v.ex ? `Exited ${fmtTime(v.ex)}` : `In ${fmtTime(v.en)}`,
          })),
        },
      ],
    },
    {
      id: 'sla',
      title: 'SLA & Escalations',
      description: 'Breaches and role notifications',
      icon: 'timer-alert-outline',
      color: colors.danger || '#E53935',
      bg: colors.dangerBg || 'rgba(229,57,53,0.12)',
      metrics: [
        { label: 'Open Alerts', value: String(alerts.length) },
        { label: 'SLA Breaches', value: String(lateVehicles.length) },
        { label: 'Notifications', value: String(myNotifications.length) },
      ],
      highlight: latestAlert
        ? latestAlert.text
        : 'No active escalations. All stages are within SLA.',
      sections: [
        {
          title: 'Active Alerts',
          rows: alerts.slice(0, 8).map(a => ({
            label: a.text,
            value: fmtTime(a.at),
          })),
        },
      ],
    },
    {
      id: 'audit',
      title: 'Audit Trail',
      description: 'Every workflow change with user & time',
      icon: 'history',
      color: colors.warning || '#F59E0B',
      bg: colors.warningBg || 'rgba(245,158,11,0.14)',
      metrics: [
        { label: 'Total Events', value: String(audit.length) },
        {
          label: 'Last Event',
          value: audit.length ? fmtTime(audit[0].at) : '—',
        },
      ],
      highlight: audit.length
        ? `${audit[0].user || 'System'} — ${audit[0].act} on ${audit[0].rec}`
        : 'No workflow changes recorded yet.',
      sections: [
        {
          title: 'Recent Activity',
          rows: audit.slice(0, 10).map(a => ({
            label: `${a.act} · ${a.rec}`,
            value: `${a.user || 'System'} · ${fmtTime(a.at)}`,
          })),
        },
      ],
    },
  ];

  const handleBack = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigateTo('Dashboard');
    }
  };

  const openReport = report => {
    const fullReport = {
      ...report,
      status: 'Live',
      statusColor: report.color,
      dateRange: 'Current workflow',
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
            {item.act}
          </Text>
          <Text style={styles.auditTime}>{fmtTime(item.at)}</Text>
        </View>
        <Text style={styles.auditMeta} numberOfLines={1}>
          {item.mod} · {item.rec}
        </Text>
        {item.pv !== '-' || item.nv !== '-' ? (
          <Text style={styles.auditChange} numberOfLines={1}>
            {item.pv || '-'} → {item.nv || '-'}
          </Text>
        ) : null}
        <Text style={styles.auditUser}>by {item.user || 'System'}</Text>
      </View>
    </View>
  );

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
            <Text style={styles.summaryValue}>{openVehicles.length}</Text>
            <Text style={styles.summaryLabel}>Active Vehicles</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryValue}>{activeTrips.length}</Text>
            <Text style={styles.summaryLabel}>Live Trips</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={[styles.summaryValue, { color: colors.danger }]}>
              {alerts.length}
            </Text>
            <Text style={styles.summaryLabel}>Open Alerts</Text>
          </View>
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

        <FlatList
          data={tab === 'reports' ? reports : audit}
          renderItem={tab === 'reports' ? renderReport : renderAudit}
          keyExtractor={item =>
            (item.id || `${item.at}-${item.act}`).toString()
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Icon
                  name="file-chart-outline"
                  size={32}
                  color={colors.primary}
                />
              </View>
              <Text style={styles.emptyTitle}>No data yet</Text>
              <Text style={styles.emptyText}>
                Reports are built from live workflow activity.
              </Text>
            </View>
          }
        />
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
