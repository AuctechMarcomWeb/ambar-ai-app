// Transport Manager dashboard – real counts from the /trips API.
import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import Colors from '../../../themes/colors';
import RoleDashboard from '../../../components/RoleDashboard/RoleDashboard';
import { fmtDur, fmtTime } from '../../../utils/workflow';
import {
  fetchTripsByStatus,
  minsSinceTrip,
  sortByTimeAsc,
  tripTime,
} from '../../../utils/tripDashboard';
import { tripVehicleNumber } from '../../../utils/gateTrip';

const pad = n => String(n).padStart(2, '0');
const pct = (n, max) => (max ? Math.max(n / max, 0.06) : 0.06);
const customerOf = trip => trip?.customer?.partyName || '-';

const TransportManagerDashboard = ({ navigation }) => {
  const [data, setData] = useState({
    waiting: [],
    assigned: [],
    loaded: [],
    onRoad: [],
  });

  const load = useCallback(async () => {
    const [waiting, assigned, loaded, onRoad] = await Promise.all([
      fetchTripsByStatus(['GATE_IN_COMPLETE']),
      fetchTripsByStatus(['TRIP_ASSIGNED']),
      fetchTripsByStatus(['LOADING_COMPLETE']),
      fetchTripsByStatus([
        'GATE_OUT_COMPLETE',
        'IN_TRANSIT',
        'ARRIVED_AT_CUSTOMER',
        'UNLOADING_COMPLETE',
        'RETURN_TO_FACTORY',
      ]),
    ]);

    setData({ waiting, assigned, loaded, onRoad });
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const max = Math.max(
    data.waiting.length,
    data.assigned.length,
    data.loaded.length,
    1,
  );

  const tiles = [
    {
      id: 'assign',
      title: 'Vehicle Assignment',
      subtitle: `(${data.waiting.length} waiting)`,
      icon: 'clipboard-arrow-right-outline',
      gradient: Colors.gradients.green,
      route: 'VehicleAssignment',
    },
    {
      id: 'loading',
      title: 'Under Loading',
      subtitle: `(${data.assigned.length} at dispatch)`,
      icon: 'clock-outline',
      gradient: Colors.gradients.gold,
      route: 'MaterialLoading',
    },
    {
      id: 'inward',
      title: 'Inward Assign',
      value: pad(
        data.waiting.filter(t => t.movementCategory === 'INLOADING').length,
      ),
      icon: 'package-down',
      gradient: [Colors.info, Colors.primary2],
      route: 'VehicleAssignment',
      params: { cat: 'Inward' },
    },
    {
      id: 'trips',
      title: 'Trips on Road',
      value: pad(data.onRoad.length),
      icon: 'map-marker-path',
      gradient: Colors.gradients.purple,
      route: 'LiveTrips',
    },
  ];

  const bars = [
    {
      key: 'wait',
      label: 'Waiting',
      count: pad(data.waiting.length),
      heightPct: pct(data.waiting.length, max),
      icon: 'clock-alert-outline',
      colors: Colors.gradients.gold,
      route: 'VehicleAssignment',
    },
    {
      key: 'assigned',
      label: 'Assigned',
      count: pad(data.assigned.length),
      heightPct: pct(data.assigned.length, max),
      icon: 'clipboard-check-outline',
      colors: Colors.gradients.green,
      route: 'VehicleAssignment',
    },
    {
      key: 'dispatched',
      label: 'Loaded',
      count: pad(data.loaded.length),
      heightPct: pct(data.loaded.length, max),
      icon: 'truck-fast-outline',
      colors: Colors.gradients.purple,
      route: 'VehicleWorkflow',
      params: { filter: 'open' },
    },
  ];

  const alerts = sortByTimeAsc(
    data.waiting,
    t => t.gateInAt || t.arrivedAtFactoryAt || t.createdAt,
  )
    .slice(0, 3)
    .map(trip => {
      const mins = minsSinceTrip(
        trip.gateInAt || trip.arrivedAtFactoryAt || trip.createdAt,
      );
      const late = mins > 30;
      return {
        id: trip.id,
        title: `${tripVehicleNumber(trip)} assignment pending`,
        subtitle: `${customerOf(trip)} • waiting ${fmtDur(mins)}`,
        badge: late ? 'Late' : 'Assign',
        badgeBg: late ? Colors.dangerBg : Colors.warningBg,
        color: late ? Colors.danger : Colors.warning,
        icon: late ? 'timer-alert-outline' : 'account-arrow-right-outline',
        route: 'VehicleAssignment',
      };
    });

  const recent = [...data.loaded, ...data.assigned]
    .sort(
      (a, b) =>
        tripTime(b.loadingAt || b.assignedAt || b.updatedAt) -
        tripTime(a.loadingAt || a.assignedAt || a.updatedAt),
    )
    .slice(0, 3)
    .map((trip, i) => ({
      id: trip.id,
      title: `${tripVehicleNumber(trip)} – ${customerOf(trip)}`,
      meta: `${
        trip.status === 'LOADING_COMPLETE' ? 'Loaded' : 'Assigned'
      } • ${fmtTime(tripTime(trip.loadingAt || trip.assignedAt || trip.updatedAt))}`,
      icon:
        trip.status === 'LOADING_COMPLETE'
          ? 'package-variant-closed-check'
          : 'clipboard-check-outline',
      iconColor: [Colors.success, Colors.info, Colors.accent][i],
      iconBg: [Colors.successBg, Colors.infoBg, Colors.primaryBg][i],
      route: trip.status === 'LOADING_COMPLETE' ? 'VehicleWorkflow' : 'VehicleAssignment',
    }));

  return (
    <RoleDashboard
      navigation={navigation}
      onRefresh={load}
      alertsLink={{ route: 'TMPendingAssignment' }}
      recentLink={{ route: 'TMRecentMovement' }}
      barsLink={{ label: 'Workflow →', route: 'VehicleWorkflow' }}
      active="TransportManagerDashboard"
      unreadCount={0}
      tiles={tiles}
      barsTitle="Vehicle Status Now"
      bars={bars}
      alertsTitle="Pending Assignment"
      alerts={
        alerts.length
          ? alerts
          : [
              {
                id: 'none',
                title: 'No vehicle waiting for assignment',
                subtitle: 'All gate-in vehicles are assigned',
                badge: 'OK',
                badgeBg: Colors.successBg,
                color: Colors.success,
                icon: 'check-circle-outline',
                route: 'VehicleAssignment',
              },
            ]
      }
      recentTitle="Recent Movement"
      recent={
        recent.length
          ? recent
          : [
              {
                id: 'none',
                title: 'No recent movement',
                meta: 'Live trips will appear here',
                icon: 'history',
                iconColor: Colors.textMuted,
                iconBg: Colors.cardColorLight,
              },
            ]
      }
    />
  );
};

export default TransportManagerDashboard;
