// Transport Manager dashboard – Gateman layout, live counts from workflow store
import React, { useMemo } from 'react';
import Colors from '../../../themes/colors';
import RoleDashboard from '../../../components/RoleDashboard/RoleDashboard';
import useWorkflow, { useNow } from '../../../hooks/useWorkflow';
import { FLOWS, isOpen, minsSince, fmtDur, fmtTime } from '../../../utils/workflow';

const pad = n => String(n).padStart(2, '0');
const pct = (n, max) => (max ? Math.max(0.06, n / max) : 0.06);

const TransportManagerDashboard = ({ navigation }) => {
  const { vehicles, trips, audit, myNotifications } = useWorkflow();
  const now = useNow();

  const d = useMemo(() => {
    const waiting = vehicles.filter(v => v.st === 0).sort((a, b) => a.ts - b.ts);
    const assigned = vehicles.filter(v => v.st > 0);
    const dispatched = vehicles.filter(v => v.cat === 'Outward' && !isOpen(v));
    const loading = vehicles.filter(v => v.cat === 'Outward' && v.st === 1);
    const max = Math.max(waiting.length + assigned.length, 1);
    return { waiting, assigned, dispatched, loading, max, onRoad: trips.filter(t => t.st >= 3 && t.st < 6).length };
  }, [vehicles, trips]);

  const tiles = [
    { id: 'assign', title: 'Vehicle Assignment', subtitle: `(${d.waiting.length} waiting)`, icon: 'clipboard-arrow-right-outline', gradient: Colors.gradients.green, route: 'VehicleAssignment' },
    { id: 'loading', title: 'Under Loading', subtitle: `(${d.loading.length} at dispatch)`, icon: 'clock-outline', gradient: Colors.gradients.gold, route: 'MaterialLoading' },
    { id: 'inward', title: 'Inward Assign', value: pad(d.waiting.filter(v => v.cat === 'Inward').length), icon: 'package-down', gradient: [Colors.info, Colors.primary2], route: 'VehicleAssignment', params: { cat: 'Inward' } },
    { id: 'trips', title: 'Trips on Road', value: pad(d.onRoad), icon: 'map-marker-path', gradient: Colors.gradients.purple, route: 'LiveTrips' },
  ];

  const bars = [
    { key: 'wait', label: 'Waiting', count: pad(d.waiting.length), heightPct: pct(d.waiting.length, d.max), icon: 'clock-alert-outline', colors: Colors.gradients.gold },
    { key: 'assigned', label: 'Assigned', count: pad(d.assigned.length), heightPct: pct(d.assigned.length, d.max), icon: 'clipboard-check-outline', colors: Colors.gradients.green },
    { key: 'dispatched', label: 'Dispatched', count: pad(d.dispatched.length), heightPct: pct(d.dispatched.length, d.max), icon: 'truck-fast-outline', colors: Colors.gradients.purple },
  ];

  const alerts = d.waiting.slice(0, 3).map(v => {
    const m = minsSince(v.ts, now);
    const late = m > FLOWS[v.cat].sla[0];
    return {
      id: v.id,
      title: `${v.no} ${v.cat === 'Outward' ? 'allocation' : 'assignment'} pending`,
      subtitle: `${v.cat} • ${fmtDur(m)} (SLA ${FLOWS[v.cat].sla[0]}m)${v.ack ? ` • ${v.ack.by}` : ''}`,
      badge: v.ack ? 'Acked' : late ? 'Late' : 'Assign',
      badgeBg: v.ack ? Colors.successBg : late ? Colors.dangerBg : Colors.warningBg,
      color: v.ack ? Colors.success : late ? Colors.danger : Colors.warning,
      icon: v.ack ? 'hand-check-outline' : late ? 'timer-alert-outline' : 'account-arrow-right-outline',
      route: 'VehicleAssignment',
      params: { cat: v.cat },
    };
  });

  const recent = audit.slice(0, 3).map((a, i) => ({
    id: `${a.at}-${i}`,
    title: `${a.rec}: ${a.pv} → ${a.nv}`,
    meta: `${a.user} • ${fmtTime(a.at)}`,
    icon: 'history',
    iconColor: [Colors.success, Colors.info, Colors.accent][i],
    iconBg: [Colors.successBg, Colors.infoBg, Colors.primaryBg][i],
  }));

  return (
    <RoleDashboard
      navigation={navigation}
      active="TransportManagerDashboard"
      unreadCount={myNotifications.length}
      tiles={tiles}
      barsTitle="Vehicle Status Today"
      bars={bars}
      alertsTitle="Pending Assignment"
      alerts={alerts.length ? alerts : [{ id: 'none', title: 'All vehicles assigned', subtitle: 'Nothing pending', badge: 'OK', badgeBg: Colors.successBg, color: Colors.success, icon: 'check-circle-outline', route: 'VehicleAssignment' }]}
      recentTitle="Recent"
      recent={recent}
    />
  );
};

export default TransportManagerDashboard;
