// Dispatch – "Loading Checks → All": every TRIP_ASSIGNED trip waiting to load.
// Oldest first. Tap → MaterialLoading.
import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import TripListView from '../../../../components/TripList/TripListView';
import { fmtDur } from '../../../../utils/workflow';
import {
  fetchTripsByStatus,
  minsSinceTrip,
  sortByTimeAsc,
} from '../../../../utils/tripDashboard';
import { tripVehicleNumber, tripCustomerName } from '../../../../utils/gateTrip';

const LATE_MINS = 60; // same as DispatchManagerDashboard
const assignedAt = t => t.assignedAt || t.gateInAt || t.createdAt;

const LoadingChecksScreen = ({ navigation }) => {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const rows = await fetchTripsByStatus(['TRIP_ASSIGNED']);
    setTrips(sortByTimeAsc(rows, assignedAt));
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const rows = trips.map(trip => {
    const mins = minsSinceTrip(assignedAt(trip));
    const late = mins > LATE_MINS;
    const material = trip.materialDescription || 'Material';
    const qty = trip.quantity ? ` ${trip.quantity} ${trip.unit || ''}` : '';
    return {
      id: trip.id,
      title: `${tripVehicleNumber(trip)} – ${material}${qty}`,
      subtitle: tripCustomerName(trip),
      meta: `Waiting ${fmtDur(mins)}`,
      badge: late ? 'Late' : 'Load',
      tone: late ? 'red' : 'gold',
      icon: late ? 'clock-alert-outline' : 'play-circle-outline',
      route: 'MaterialLoading',
    };
  });

  const lateCount = rows.filter(r => r.badge === 'Late').length;

  return (
    <TripListView
      navigation={navigation}
      title="Waiting to Load"
      summary={`${rows.length} waiting${lateCount ? ` • ${lateCount} late` : ''}`}
      rows={rows}
      loading={loading}
      onRefresh={load}
      emptyText="No vehicle to load"
    />
  );
};

export default LoadingChecksScreen;
