// Driver – "My Trips" (sidebar): every trip of the logged-in driver.
// Backend GET /trips returns only the driver's own trips for DRIVER_TRANSPORTER.
// Tabs: Active / Completed / All. Tap → DriverMyTripDetails.
import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import TripListView from '../../../../components/TripList/TripListView';
import { getTrips } from '../../../../api/trips';
import {
  TRIP_STATUS_LABELS,
  formatTripDate,
  isTripFinished,
} from '../../../../utils/trip';
import { tripVehicleNumber, tripCustomerName } from '../../../../utils/gateTrip';

const TABS = [
  { key: 'active', label: 'Active' },
  { key: 'done', label: 'Completed' },
  { key: 'all', label: 'All' },
];

const MyTripsScreen = ({ navigation }) => {
  const [trips, setTrips] = useState([]);
  const [tab, setTab] = useState('active');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await getTrips({
      isPagination: 'false',
      sortBy: 'createdAt',
      sortOrder: 'desc',
    });
    if (res.success) {
      setTrips(Array.isArray(res.data) ? res.data : []);
      setError('');
    } else {
      setError(res.message || 'Could not load trips');
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const lists = {
    active: trips.filter(t => !isTripFinished(t.status)),
    done: trips.filter(t => isTripFinished(t.status)),
    all: trips,
  };

  const rows = lists[tab].map(trip => {
    const finished = isTripFinished(trip.status);
    const cancelled = trip.status === 'CANCELLED';
    const expenseTotal = (trip.expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0);
    return {
      id: trip.id,
      title: `${trip.tripNumber || 'Trip'} – ${tripVehicleNumber(trip)}`,
      subtitle: `${tripCustomerName(trip)}${trip.deliveryLocation ? ` • ${trip.deliveryLocation}` : ''}`,
      meta: `${formatTripDate(trip.createdAt)}${expenseTotal ? ` • Expenses ₹${expenseTotal}` : ''}`,
      badge: TRIP_STATUS_LABELS[trip.status] || trip.status,
      tone: cancelled ? 'red' : finished ? 'green' : 'blue',
      icon: finished ? 'check-decagram-outline' : 'truck-fast-outline',
      route: 'DriverMyTripDetails',
      params: { tripId: trip.id },
    };
  });

  return (
    <TripListView
      navigation={navigation}
      title="My Trips"
      tabs={TABS.map(t => ({ ...t, label: `${t.label} (${lists[t.key].length})` }))}
      activeTab={tab}
      onTab={setTab}
      summary={error}
      rows={rows}
      loading={loading}
      onRefresh={load}
      emptyText={
        tab === 'active' ? 'No active trip right now' : tab === 'done' ? 'No completed trips yet' : 'No trips yet'
      }
    />
  );
};

export default MyTripsScreen;
