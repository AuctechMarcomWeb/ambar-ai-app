// Dispatch Manager dashboard – real counts from the /trips API.
import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import Colors from '../../../themes/colors';
import RoleDashboard from '../../../components/RoleDashboard/RoleDashboard';
import { fmtDur, fmtTime } from '../../../utils/workflow';
import {
  BILLED_STATUSES,
  LOADED_STATUSES,
  fetchTripsByStatus,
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

const DispatchManagerDashboard = ({ navigation }) => {
  // assigned = waiting to load · loaded = at Accounts now ·
  // loadedToday / billed = loaded / billed today (any later status too)
  const [data, setData] = useState({ assigned: [], loaded: [], loadedToday: [], billed: [] });

  const load = useCallback(async () => {
    const [assigned, loaded, loadedToday, billed] = await Promise.all([
      fetchTripsByStatus(['TRIP_ASSIGNED']),
      fetchTripsByStatus(['LOADING_COMPLETE']),
      fetchTripsToday(LOADED_STATUSES, 'loadingAt'),
      fetchTripsToday(BILLED_STATUSES, 'billGeneratedAt'),
    ]);

    setData({ assigned, loaded, loadedToday, billed });
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const { loadedToday } = data;
  const max = Math.max(
    data.assigned.length,
    data.loaded.length,
    data.billed.length,
    1,
  );

  const tiles = [
    {
      id: 'start',
      title: 'Material Loading',
      subtitle: `(${data.assigned.length} waiting to load)`,
      icon: 'package-variant-closed',
      gradient: Colors.gradients.green,
      route: 'MaterialLoading',
    },
    {
      id: 'accounts',
      title: 'At Accounts',
      subtitle: `(${data.loaded.length} bills pending)`,
      icon: 'file-send-outline',
      gradient: Colors.gradients.gold,
      route: 'MaterialLoading',
    },
    {
      id: 'waiting',
      title: 'Waiting to Load',
      value: pad(data.assigned.length),
      icon: 'truck-check-outline',
      gradient: [Colors.info, Colors.primary2],
      route: 'MaterialLoading',
    },
    {
      id: 'progress',
      title: 'Loaded Today',
      value: pad(loadedToday.length),
      icon: 'progress-wrench',
      gradient: Colors.gradients.purple,
      route: 'MaterialLoading',
    },
  ];

  const bars = [
    {
      key: 'waiting',
      label: 'Waiting',
      count: pad(data.assigned.length),
      heightPct: pct(data.assigned.length, max),
      icon: 'clock-outline',
      colors: Colors.gradients.gold,
      route: 'MaterialLoading',
    },
    {
      key: 'loaded',
      label: 'Loaded',
      count: pad(data.loaded.length),
      heightPct: pct(data.loaded.length, max),
      icon: 'package-variant-closed-check',
      colors: Colors.gradients.green,
      route: 'MaterialLoading',
    },
    {
      key: 'billed',
      label: 'Billed Today',
      count: pad(data.billed.length),
      heightPct: pct(data.billed.length, max),
      icon: 'file-check-outline',
      colors: Colors.gradients.purple,
      route: 'MaterialLoading',
    },
  ];

  const alerts = sortByTimeAsc(
    data.assigned,
    t => t.assignedAt || t.gateInAt || t.createdAt,
  )
    .slice(0, 3)
    .map(trip => {
      const mins = minsSinceTrip(
        trip.assignedAt || trip.gateInAt || trip.createdAt,
      );
      const late = mins > 60;
      return {
        id: trip.id,
        title: `${tripVehicleNumber(trip)} waiting to load`,
        subtitle: `${customerOf(trip)} • waiting ${fmtDur(mins)}`,
        badge: late ? 'Late' : 'Start',
        badgeBg: late ? Colors.dangerBg : Colors.warningBg,
        color: late ? Colors.danger : Colors.warning,
        icon: late ? 'timer-alert-outline' : 'play-circle-outline',
        route: 'MaterialLoading',
      };
    });

  const recent = [...data.loaded, ...data.billed]
    .sort((a, b) => tripTime(b.updatedAt) - tripTime(a.updatedAt))
    .slice(0, 3)
    .map((trip, i) => ({
      id: trip.id,
      title: `${tripVehicleNumber(trip)} – ${materialOf(trip)}`,
      meta: `${
        trip.status === 'BILL_GENERATED' ? 'Bill cleared' : 'At Accounts'
      } • ${fmtTime(tripTime(trip.billGeneratedAt || trip.loadingAt || trip.updatedAt))}`,
      icon: 'package-variant-closed-check',
      iconColor: [Colors.success, Colors.info, Colors.accent][i],
      iconBg: [Colors.successBg, Colors.infoBg, Colors.primaryBg][i],
      route: 'MaterialLoading',
    }));

  return (
    <RoleDashboard
      navigation={navigation}
      onRefresh={load}
      alertsLink={{ route: 'DMLoadingChecks' }}
      recentLink={{ route: 'DMRecentlyLoaded' }}
      barsLink={{ label: 'Workflow →', route: 'VehicleWorkflow' }}
      active="DispatchManagerDashboard"
      unreadCount={0}
      tiles={tiles}
      barsTitle="Today's Loading Activity"
      bars={bars}
      alertsTitle="Loading Checks"
      alerts={
        alerts.length
          ? alerts
          : [
              {
                id: 'none',
                title: 'No vehicle to load',
                subtitle: 'All assigned vehicles are handled',
                badge: 'OK',
                badgeBg: Colors.successBg,
                color: Colors.success,
                icon: 'check-circle-outline',
                route: 'MaterialLoading',
              },
            ]
      }
      recentTitle="Recently Loaded"
      recent={
        recent.length
          ? recent
          : [
              {
                id: 'none',
                title: 'No loading activity yet',
                meta: 'Completed loads will appear here',
                icon: 'package-variant-closed',
                iconColor: Colors.textMuted,
                iconBg: Colors.cardColorLight,
              },
            ]
      }
    />
  );
};

export default DispatchManagerDashboard;
