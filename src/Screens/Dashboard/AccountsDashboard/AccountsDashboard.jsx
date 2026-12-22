// Accounts dashboard – real counts from the /trips API.
// Dispatch completes loading → shows here (bill pending) → Billing → Gate exit.
import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import Colors from '../../../themes/colors';
import RoleDashboard from '../../../components/RoleDashboard/RoleDashboard';
import { fmtDur, fmtTime } from '../../../utils/workflow';
import {
  BILLED_STATUSES,
  fetchTripsByStatus,
  fetchBillPendingTrips,
  fetchTripsToday,
  minsSinceTrip,
  sortByTimeAsc,
  tripTime,
} from '../../../utils/tripDashboard';
import { tripVehicleNumber } from '../../../utils/gateTrip';

const pad = n => String(n).padStart(2, '0');
const pct = (n, max) => (max ? Math.max(n / max, 0.06) : 0.06);
const customerOf = trip => trip?.customer?.partyName || '-';
const materialOf = trip =>
  trip?.actualMaterial || trip?.materialDescription || 'Material';

const AccountsDashboard = ({ navigation }) => {
  // pending = loaded, waiting for bill · loading = coming next ·
  // billedToday = bill made today (any later status: exited / on road / complete)
  const [data, setData] = useState({
    pending: [],
    loading: [],
    billedToday: [],
  });

  const load = useCallback(async () => {
    const [pending, loading, billedToday] = await Promise.all([
      fetchBillPendingTrips(),
      fetchTripsByStatus(['TRIP_ASSIGNED']),
      fetchTripsToday(BILLED_STATUSES, 'billGeneratedAt'),
    ]);

    setData({ pending, loading, billedToday });
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const { billedToday } = data;
  const max = Math.max(
    data.pending.length,
    data.loading.length,
    billedToday.length,
    1,
  );

  const tiles = [
    {
      id: 'billing',
      title: 'Billing / Invoice',
      subtitle: `(${data.pending.length} bill pending)`,
      icon: 'file-document-edit-outline',
      gradient: Colors.gradients.green,
      route: 'BillingInvoice',
    },
    {
      id: 'loading',
      title: 'Under Loading',
      subtitle: `(${data.loading.length} coming next)`,
      icon: 'package-variant-closed',
      gradient: Colors.gradients.gold,
      route: 'AccountsBillPending',
      params: { tab: 'loading' },
    },
    {
      id: 'pending',
      title: 'Loaded – Bill Pending',
      value: pad(data.pending.length),
      icon: 'clock-alert-outline',
      gradient: [Colors.info, Colors.primary2],
      route: 'AccountsBillPending',
      params: { tab: 'pending' },
    },
    {
      id: 'today',
      title: 'Billed Today',
      value: pad(billedToday.length),
      icon: 'check-decagram-outline',
      gradient: Colors.gradients.purple,
      route: 'AccountsBillHistory',
      params: { tab: 'today' },
    },
  ];

  const bars = [
    {
      key: 'loading',
      label: 'Under Loading',
      count: pad(data.loading.length),
      heightPct: pct(data.loading.length, max),
      icon: 'package-variant-closed',
      colors: Colors.gradients.gold,
      route: 'AccountsBillPending',
      params: { tab: 'loading' },
    },
    {
      key: 'pending',
      label: 'Bill Pending',
      count: pad(data.pending.length),
      heightPct: pct(data.pending.length, max),
      icon: 'clock-alert-outline',
      colors: Colors.gradients.purple,
      route: 'AccountsBillPending',
      params: { tab: 'pending' },
    },
    {
      key: 'billed',
      label: 'Billed Today',
      count: pad(billedToday.length),
      heightPct: pct(billedToday.length, max),
      icon: 'check-decagram-outline',
      colors: Colors.gradients.green,
      route: 'AccountsBillHistory',
      params: { tab: 'today' },
    },
  ];

  const alerts = sortByTimeAsc(
    data.pending,
    t => t.loadingAt || t.assignedAt || t.updatedAt,
  )
    .slice(0, 3)
    .map(trip => {
      const mins = minsSinceTrip(
        trip.loadingAt || trip.assignedAt || trip.updatedAt,
      );
      const late = mins > 60;
      return {
        id: trip.id,
        title: `${tripVehicleNumber(trip)} – ${materialOf(trip)}${
          trip.actualQuantity ? ` ${trip.actualQuantity}` : ''
        }`,
        subtitle: `${customerOf(trip)} • loaded ${fmtDur(mins)} ago`,
        badge: late ? 'Late' : 'Bill',
        badgeBg: late ? Colors.dangerBg : Colors.warningBg,
        color: late ? Colors.danger : Colors.warning,
        icon: late ? 'clock-alert-outline' : 'file-document-alert-outline',
        route: 'BillingInvoice',
      };
    });

  const recent = [...billedToday]
    .sort((a, b) => tripTime(b.billGeneratedAt) - tripTime(a.billGeneratedAt))
    .slice(0, 3)
    .map((trip, i) => ({
      id: trip.id,
      title: `${
        trip.billNumber || trip.tripNumber || 'Bill'
      } – ${tripVehicleNumber(trip)}`,
      meta: `${trip.gateOutAt ? 'Exited' : 'At gate for exit'} • ${fmtTime(
        tripTime(trip.billGeneratedAt),
      )}`,
      icon: 'file-check-outline',
      iconColor: [Colors.success, Colors.info, Colors.accent][i],
      iconBg: [Colors.successBg, Colors.infoBg, Colors.primaryBg][i],
      route: 'AccountsBillHistory',
      params: { tab: 'today' },
    }));

  return (
    <RoleDashboard
      navigation={navigation}
      onRefresh={load}
      alertsLink={{ route: 'AccountsBillPending', params: { tab: 'pending' } }}
      recentLink={{ route: 'AccountsBillHistory', params: { tab: 'today' } }}
      active="AccountsDashboard"
      unreadCount={0}
      tiles={tiles}
      barsTitle="Today's Billing"
      barsLink={{
        label: 'Billing →',
        route: 'AccountsBillHistory',
        params: { tab: 'today' },
      }}
      bars={bars}
      alertsTitle="Loaded by Dispatch"
      alerts={
        alerts.length
          ? alerts
          : [
              {
                id: 'none',
                title: 'No bill pending',
                subtitle: 'All loaded vehicles are billed',
                badge: 'OK',
                badgeBg: Colors.successBg,
                color: Colors.success,
                icon: 'check-circle-outline',
              },
            ]
      }
      recentTitle="Recent Bills"
      recent={
        recent.length
          ? recent
          : [
              {
                id: 'none',
                title: 'No bills yet today',
                meta: 'Bills made today will appear here',
                icon: 'file-outline',
                iconColor: Colors.textMuted,
                iconBg: Colors.cardColorLight,
              },
            ]
      }
    />
  );
};

export default AccountsDashboard;
