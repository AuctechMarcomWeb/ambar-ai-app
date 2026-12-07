// Dispatch Manager dashboard – Gateman layout, live counts from workflow store
import React, { useMemo } from 'react';
import Colors from '../../../themes/colors';
import RoleDashboard from '../../../components/RoleDashboard/RoleDashboard';
import useWorkflow, { useNow } from '../../../hooks/useWorkflow';
import { FLOWS, minsSince, fmtDur, fmtTime } from '../../../utils/workflow';

const pad = n => String(n).padStart(2, '0');
const pct = (n, max) => (max ? Math.max(0.06, n / max) : 0.06);
const SLA = FLOWS.Outward.sla[1];

const DispatchManagerDashboard = ({ navigation }) => {
  const { vehicles, myNotifications } = useWorkflow();
  const now = useNow();

  const d = useMemo(() => {
    const out = vehicles.filter(v => v.cat === 'Outward');
    const waiting = out.filter(v => v.st === 1 && !v.loadingStartedAt);
    const loading = out.filter(v => v.st === 1 && v.loadingStartedAt);
    const loaded = out.filter(v => v.st >= 2).sort((a, b) => (b.loadedAt || 0) - (a.loadedAt || 0));
    return { waiting, loading, loaded, max: Math.max(waiting.length, loading.length, loaded.length, 1) };
  }, [vehicles]);

  const tiles = [
    { id: 'start', title: 'Material Loading', subtitle: '(Start / Complete)', icon: 'package-variant-closed', gradient: Colors.gradients.green, route: 'MaterialLoading' },
    { id: 'accounts', title: 'At Accounts', subtitle: `(${d.loaded.filter(v => v.st === 2).length} bills pending)`, icon: 'file-send-outline', gradient: Colors.gradients.gold, route: 'MaterialLoading' },
    { id: 'waiting', title: 'Waiting to Load', value: pad(d.waiting.length), icon: 'truck-check-outline', gradient: [Colors.info, Colors.primary2], route: 'MaterialLoading' },
    { id: 'progress', title: 'Loading Now', value: pad(d.loading.length), icon: 'progress-wrench', gradient: Colors.gradients.purple, route: 'MaterialLoading' },
  ];

  const bars = [
    { key: 'waiting', label: 'Waiting', count: pad(d.waiting.length), heightPct: pct(d.waiting.length, d.max), icon: 'clock-outline', colors: Colors.gradients.gold },
    { key: 'loading', label: 'Loading', count: pad(d.loading.length), heightPct: pct(d.loading.length, d.max), icon: 'progress-wrench', colors: Colors.gradients.purple },
    { key: 'loaded', label: 'Loaded', count: pad(d.loaded.length), heightPct: pct(d.loaded.length, d.max), icon: 'package-variant-closed-check', colors: Colors.gradients.green },
  ];

  const alerts = [...d.loading, ...d.waiting]
    .sort((a, b) => a.ts - b.ts)
    .slice(0, 3)
    .map(v => {
      const m = minsSince(v.ts, now);
      const late = m > SLA;
      const soon = !late && m >= SLA * 0.8;
      return {
        id: v.id,
        title: `${v.no} ${v.loadingStartedAt ? `loading ${fmtDur(m)}` : 'waiting to load'}`,
        subtitle: `${v.cu || '-'} • ${v.material || 'Material'} ${v.qty || ''}${v.ack ? ` • ${v.ack.by}` : ''}`,
        badge: v.ack ? 'Acked' : late ? 'Late' : soon ? 'Soon' : v.loadingStartedAt ? 'Loading' : 'Start',
        badgeBg: v.ack ? Colors.successBg : late ? Colors.dangerBg : soon ? Colors.warningBg : Colors.infoBg,
        color: v.ack ? Colors.success : late ? Colors.danger : soon ? Colors.warning : Colors.info,
        icon: v.ack ? 'hand-check-outline' : v.loadingStartedAt ? 'timer-sand' : 'play-circle-outline',
        route: 'MaterialLoading',
      };
    });

  const recent = d.loaded.slice(0, 3).map((v, i) => ({
    id: v.id,
    title: `${v.no} loaded – ${v.cu || '-'}`,
    meta: `${v.st >= 3 ? 'Bill cleared' : 'At Accounts'} • ${v.loadedAt ? fmtTime(v.loadedAt) : '-'}`,
    icon: 'package-variant-closed-check',
    iconColor: [Colors.success, Colors.info, Colors.accent][i],
    iconBg: [Colors.successBg, Colors.infoBg, Colors.primaryBg][i],
  }));

  return (
    <RoleDashboard
      navigation={navigation}
      active="DispatchManagerDashboard"
      unreadCount={myNotifications.length}
      tiles={tiles}
      barsTitle="Today's Loading Activity"
      bars={bars}
      alertsTitle="Loading Checks"
      alerts={alerts.length ? alerts : [{ id: 'none', title: 'No vehicle to load', subtitle: 'All clear', badge: 'OK', badgeBg: Colors.successBg, color: Colors.success, icon: 'check-circle-outline', route: 'MaterialLoading' }]}
      recentTitle="Recently Loaded"
      recent={recent}
    />
  );
};

export default DispatchManagerDashboard;
