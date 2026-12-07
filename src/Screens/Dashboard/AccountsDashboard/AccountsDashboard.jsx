// Accounts dashboard – Gateman layout, live data.
// Dispatch completes loading → shows here (bill pending) → Billing → Gate exit.
import React, { useMemo } from 'react';
import Colors from '../../../themes/colors';
import RoleDashboard from '../../../components/RoleDashboard/RoleDashboard';
import useWorkflow, { useNow } from '../../../hooks/useWorkflow';
import { FLOWS, minsSince, fmtDur, fmtTime } from '../../../utils/workflow';

const pad = n => String(n).padStart(2, '0');
const pct = (n, max) => (max ? Math.max(0.06, n / max) : 0.06);
const SLA = FLOWS.Outward.sla[2];
const startOfDay = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

const AccountsDashboard = ({ navigation }) => {
  const { vehicles, myNotifications } = useWorkflow();
  const now = useNow();

  const d = useMemo(() => {
    const today = startOfDay();
    const out = vehicles.filter(v => v.cat === 'Outward');
    const pending = out.filter(v => v.st === 2).sort((a, b) => a.ts - b.ts);
    const billed = out.filter(v => v.st >= 3).sort((a, b) => (b.invoiceAt || 0) - (a.invoiceAt || 0));
    const billedToday = billed.filter(v => (v.invoiceAt || 0) >= today);
    const loading = out.filter(v => v.st === 1); // coming next from Dispatch
    const amountToday = billedToday.reduce((a, v) => a + (parseFloat(v.amount) || 0), 0);
    return {
      pending,
      billed,
      billedToday,
      loading,
      atGate: billed.filter(v => v.st === 3),
      amountToday,
      late: pending.filter(v => minsSince(v.ts, now) > SLA && !v.ack).length,
      max: Math.max(pending.length, billedToday.length, loading.length, 1),
    };
  }, [vehicles, now]);

  const tiles = [
    { id: 'billing', title: 'Billing / Invoice', subtitle: `(${d.pending.length} bill pending)`, icon: 'file-document-edit-outline', gradient: Colors.gradients.green, route: 'BillingInvoice' },
    { id: 'loading', title: 'Under Loading', subtitle: `(${d.loading.length} coming next)`, icon: 'package-variant-closed', gradient: Colors.gradients.gold, route: 'BillingInvoice' },
    { id: 'pending', title: 'Loaded – Bill Pending', value: pad(d.pending.length), icon: 'clock-alert-outline', gradient: d.late ? [Colors.danger, '#C62828'] : [Colors.info, Colors.primary2], route: 'BillingInvoice' },
    { id: 'today', title: 'Billed Today', value: pad(d.billedToday.length), icon: 'check-decagram-outline', gradient: Colors.gradients.purple, route: 'BillingInvoice' },
  ];

  const bars = [
    { key: 'loading', label: 'Under Loading', count: pad(d.loading.length), heightPct: pct(d.loading.length, d.max), icon: 'package-variant-closed', colors: Colors.gradients.gold },
    { key: 'pending', label: 'Bill Pending', count: pad(d.pending.length), heightPct: pct(d.pending.length, d.max), icon: 'clock-alert-outline', colors: Colors.gradients.purple },
    { key: 'billed', label: 'Billed Today', count: pad(d.billedToday.length), heightPct: pct(d.billedToday.length, d.max), icon: 'check-decagram-outline', colors: Colors.gradients.green },
  ];

  // What Dispatch loaded – waiting for bill
  const alerts = d.pending.slice(0, 3).map(v => {
    const m = minsSince(v.ts, now);
    const late = m > SLA;
    return {
      id: v.id,
      title: `${v.no} – ${v.loadedMaterial || v.material || 'Material'} ${v.loadedQty || v.qty || ''} ${v.unit || ''}`.trim(),
      subtitle: `${v.cu || '-'} • loaded ${fmtDur(m)} ago${v.ack ? ` • ${v.ack.by}` : ''}`,
      badge: v.ack ? 'Acked' : late ? 'Late' : 'Bill',
      badgeBg: v.ack ? Colors.successBg : late ? Colors.dangerBg : Colors.warningBg,
      color: v.ack ? Colors.success : late ? Colors.danger : Colors.warning,
      icon: v.ack ? 'hand-check-outline' : late ? 'timer-alert-outline' : 'file-document-alert-outline',
      route: 'BillingInvoice',
    };
  });

  const recent = d.billed.slice(0, 3).map((v, i) => ({
    id: v.id,
    title: `${v.invoice || 'Bill'} – ${v.no}${v.amount ? ` • ₹${v.amount}` : ''}`,
    meta: `${v.st >= 4 ? 'Exited' : 'At Gate for exit'} • ${v.invoiceAt ? fmtTime(v.invoiceAt) : '-'}`,
    icon: 'file-check-outline',
    iconColor: [Colors.success, Colors.info, Colors.accent][i],
    iconBg: [Colors.successBg, Colors.infoBg, Colors.primaryBg][i],
  }));

  return (
    <RoleDashboard
      navigation={navigation}
      active="AccountsDashboard"
      unreadCount={myNotifications.length}
      tiles={tiles}
      barsTitle={`Today's Billing • ₹${Math.round(d.amountToday).toLocaleString('en-IN')}`}
      barsLink={{ label: 'Billing →', route: 'BillingInvoice' }}
      bars={bars}
      alertsTitle="Loaded by Dispatch"
      alerts={alerts.length ? alerts : [{ id: 'none', title: 'No bill pending', subtitle: 'All loaded vehicles billed', badge: 'OK', badgeBg: Colors.successBg, color: Colors.success, icon: 'check-circle-outline', route: 'BillingInvoice' }]}
      recentTitle="Recent Bills"
      recent={recent.length ? recent : [{ id: 'none', title: 'No bills yet today', meta: 'Generate from Billing', icon: 'file-outline', iconColor: Colors.textMuted, iconBg: Colors.cardColorLight }]}
    />
  );
};

export default AccountsDashboard;
