// Transport Manager – "Pending Assignment → All": every GATE_IN_COMPLETE trip
// waiting to be assigned. Oldest first. Tap → VehicleAssignment.
import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import TripListView from '../../../../components/TripList/TripListView';
import { fmtDur } from '../../../../utils/workflow';
import {
  fetchTripsByStatus,
  minsSinceTrip,
  sortByTimeAsc,
} from '../../../../utils/tripDashboard';
import {
  tripVehicleNumber,
  tripCustomerName,
  tripDriverName,
} from '../../../../utils/gateTrip';

const LATE_MINS = 30; // same as TransportManagerDashboard
const gateInAt = t => t.gateInAt || t.arrivedAtFactoryAt || t.createdAt;

const PendingAssignmentScreen = ({ navigation }) => {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const rows = await fetchTripsByStatus(['GATE_IN_COMPLETE']);
    setTrips(sortByTimeAsc(rows, gateInAt));
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const rows = trips.map(trip => {
    const mins = minsSinceTrip(gateInAt(trip));
    const late = mins > LATE_MINS;
    return {
      id: trip.id,
      title: `${tripVehicleNumber(trip)} assignment pending`,
      subtitle: `${tripCustomerName(trip)} • Driver: ${tripDriverName(trip)}`,
      meta: `Waiting ${fmtDur(mins)}`,
      badge: late ? 'Late' : 'Assign',
      tone: late ? 'red' : 'gold',
      icon: late ? 'timer-alert-outline' : 'account-arrow-right-outline',
      route: 'VehicleAssignment',
    };
  });

  const lateCount = rows.filter(r => r.badge === 'Late').length;

  return (
    <TripListView
      navigation={navigation}
      title="Pending Assignment"
      summary={`${rows.length} waiting${lateCount ? ` • ${lateCount} late` : ''}`}
      rows={rows}
      loading={loading}
      onRefresh={load}
      emptyText="No vehicle waiting for assignment"
    />
  );
};

export default PendingAssignmentScreen;
