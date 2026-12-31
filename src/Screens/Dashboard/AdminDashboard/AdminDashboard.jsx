// Admin / Director dashboard – live data from /reports/dashboard (Admin / Director / HOD only).
import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import Colors from '../../../themes/colors';
import RoleDashboard from '../../../components/RoleDashboard/RoleDashboard';
import { getDashboardReport } from '../../../api/reports';
import { fmtDur } from '../../../utils/workflow';
import { formatTripTime } from '../../../utils/trip';

const pad = n => String(n || 0).padStart(2, '0');
const pct = (n, max) => (max ? Math.max(n / max, 0.06) : 0.06);

// TripLog action → readable line + icon
const ACTIVITY = {
  ARRIVED_AT_FACTORY: ['arrived at factory', 'factory', Colors.info, Colors.infoBg],
  GATE_IN: ['gate-in done', 'login-variant', Colors.success, Colors.successBg],
  TRIP_ASSIGNED: ['assigned to dispatch', 'account-arrow-right-outline', Colors.info, Colors.infoBg],
  ACKNOWLEDGE_DELAY: ['delay acknowledged', 'hand-okay', Colors.warning, Colors.warningBg],
  LOADING_STARTED: ['loading started', 'progress-wrench', Colors.accent, Colors.primaryBg],
  LOADING_START_REVERTED: ['loading start reverted', 'undo-variant', Colors.warning, Colors.warningBg],
  LOADING_COMPLETE: ['loading complete', 'package-variant', Colors.success, Colors.successBg],
  BILL_GENERATED: ['bill generated', 'file-check-outline', Colors.accent, Colors.primaryBg],
  GATE_OUT: ['exited factory', 'logout-variant', Colors.accent, Colors.primaryBg],
  IN_TRANSIT: ['in transit', 'truck-fast-outline', Colors.info, Colors.infoBg],
  ARRIVED_AT_CUSTOMER: ['reached customer', 'map-marker-check-outline', Colors.success, Colors.successBg],
  UNLOADING_COMPLETE: ['unloading complete', 'package-variant', Colors.success, Colors.successBg],
  RETURN_TO_FACTORY: ['returning to factory', 'sync', Colors.info, Colors.infoBg],
  TRIP_COMPLETE: ['trip completed', 'check-decagram-outline', Colors.success, Colors.successBg],
  EXPENSE_ADDED: ['expense added', 'cash-plus', Colors.warning, Colors.warningBg],
  CANCELLED: ['trip cancelled', 'close-circle-outline', Colors.danger, Colors.dangerBg],
};

// Overdue stage → screen where the action is taken
const STAGE_ROUTE = {
  ARRIVED_AT_FACTORY: 'ArrivedAtFactory',
  GATE_IN_COMPLETE: 'VehicleAssignment',
  TRIP_ASSIGNED: 'MaterialLoading',
  LOADING_COMPLETE: 'BillingInvoice',
  BILL_GENERATED: 'VehicleExit',
};

const AdminDashboard = ({ navigation }) => {
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await getDashboardReport('today');
    if (res.success && res.data) {
      setReport(res.data);
      setError('');
    } else {
      setError(res.status === 403 ? 'Reports are available to Admin / Director only.' : res.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const live = report?.live || {};
  const period = report?.period || {};
  const sla = report?.sla || { overdue: 0, items: [] };

  const tiles = [
    { id: 'outward', title: 'Outward', subtitle: `(${live.outward || 0} active · loading)`, icon: 'truck-delivery-outline', gradient: Colors.gradients.green, route: 'VehicleWorkflow', params: { cat: 'Outward', filter: 'open' } },
    { id: 'inward', title: 'Inward', subtitle: `(${live.inward || 0} active · unloading)`, icon: 'package-down', gradient: Colors.gradients.gold, route: 'VehicleWorkflow', params: { cat: 'Inward', filter: 'open' } },
    { id: 'inside', title: 'Inside Factory', value: pad(live.inside), icon: 'factory', gradient: [Colors.info, Colors.primary2], route: 'InsideFactory' },
    { id: 'trips', title: 'Live Trips', value: pad(live.onRoad), icon: 'map-marker-path', gradient: Colors.gradients.purple, route: 'LiveTrips' },
  ];

  const max = Math.max(period.gateIn || 0, period.gateOut || 0, sla.overdue || 0, 1);
  const bars = [
    { key: 'in', label: 'Gate In', count: pad(period.gateIn), heightPct: pct(period.gateIn, max), icon: 'login-variant', colors: Colors.gradients.green },
    { key: 'out', label: 'Gate Out', count: pad(period.gateOut), heightPct: pct(period.gateOut, max), icon: 'logout-variant', colors: Colors.gradients.gold },
    { key: 'late', label: 'SLA Overdue', count: pad(sla.overdue), heightPct: pct(sla.overdue, max), icon: 'clock-alert-outline', colors: [Colors.danger, '#C62828'] },
  ];

  const alerts = error
    ? [{ id: 'err', title: 'Could not load report', subtitle: error, badge: 'Retry', badgeBg: Colors.dangerBg, color: Colors.danger, icon: 'alert-circle-outline' }]
    : (sla.items || []).slice(0, 3).map(item => ({
        id: item.tripId,
        title: `${item.vehicleRegNo} – ${item.stage}`,
        subtitle: `${item.owner} • ${fmtDur(item.minutes)} (SLA ${item.limit}m)${item.acknowledged ? ' • acknowledged' : ''}`,
        badge: item.acknowledged ? 'Acked' : 'SLA',
        badgeBg: item.acknowledged ? Colors.warningBg : Colors.dangerBg,
        color: item.acknowledged ? Colors.warning : Colors.danger,
        icon: 'clock-alert-outline',
        route: STAGE_ROUTE[item.status],
      }));

  const recent = (report?.recent || []).slice(0, 4).map(log => {
    const [text, icon, iconColor, iconBg] = ACTIVITY[log.action] || [log.action, 'history', Colors.textSecondary, Colors.cardColorLight];
    return {
      id: log.id,
      title: `${log.vehicleRegNo || log.tripNumber || 'Trip'} ${text}`,
      meta: `${log.performer?.name || 'System'} • ${formatTripTime(log.performedAt)}`,
      icon,
      iconColor,
      iconBg,
    };
  });

  return (
    <RoleDashboard
      navigation={navigation}
      active="Dashboard"
      onRefresh={load}
      alertsLink={{ route: 'ReportsList', params: { tab: 'reports' } }}
      unreadCount={sla.unacknowledged || 0}
      tiles={tiles}
      barsTitle="Today's Vehicle Movement"
      barsLink={{ label: 'Reports →', route: 'Reports', params: { screen: 'ReportsList' } }}
      bars={bars}
      alertsTitle="Needs Attention"
      alerts={
        alerts.length
          ? alerts
          : [{ id: 'none', title: 'All stages within SLA', subtitle: 'No stage is overdue', badge: 'OK', badgeBg: Colors.successBg, color: Colors.success, icon: 'check-circle-outline' }]
      }
      recentTitle="Recent Activity"
      recent={
        recent.length
          ? recent
          : [{ id: 'none', title: 'No activity yet', meta: 'Trip updates will appear here', icon: 'history', iconColor: Colors.textMuted, iconBg: Colors.cardColorLight }]
      }
    />
  );
};

export default AdminDashboard;
