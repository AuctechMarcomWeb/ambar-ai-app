// Dispatch – "Recently Loaded → All": loaded trips (at Accounts) and billed trips.
// Tabs: At Accounts (LOADING_COMPLETE now) / Billed Today (bill made today, any later status).
import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import TripListView from '../../../../components/TripList/TripListView';
import { fmtTime } from '../../../../utils/workflow';
import {
  BILLED_STATUSES,
  fetchTripsByStatus,
  fetchTripsToday,
  sortByTimeDesc,
  tripTime,
} from '../../../../utils/tripDashboard';
import { tripVehicleNumber, tripCustomerName } from '../../../../utils/gateTrip';

const TABS = [
  { key: 'loaded', label: 'At Accounts' },
  { key: 'billed', label: 'Billed Today' },
];

const RecentlyLoadedScreen = ({ navigation }) => {
  const [data, setData] = useState({ loaded: [], billed: [] });
  const [tab, setTab] = useState('loaded');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [loaded, billed] = await Promise.all([
      fetchTripsByStatus(['LOADING_COMPLETE']),
      fetchTripsToday(BILLED_STATUSES, 'billGeneratedAt'),
    ]);
    setData({
      loaded: sortByTimeDesc(loaded, t => t.loadingAt || t.updatedAt),
      billed: sortByTimeDesc(billed, t => t.billGeneratedAt || t.updatedAt),
    });
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const isBilled = tab === 'billed';
  const rows = data[tab].map(trip => {
    const material = trip.actualMaterial || trip.materialDescription || 'Material';
    const qty = trip.actualQuantity || trip.quantity;
    const time = isBilled ? trip.billGeneratedAt : trip.loadingAt;
    return {
      id: trip.id,
      title: `${tripVehicleNumber(trip)} – ${material}${qty ? ` ${qty} ${trip.unit || ''}` : ''}`,
      subtitle: tripCustomerName(trip),
      meta: `${isBilled ? 'Bill cleared' : 'Loaded'} • ${fmtTime(tripTime(time || trip.updatedAt))}`,
      badge: isBilled ? 'Billed' : 'At Accounts',
      tone: isBilled ? 'green' : 'gold',
      icon: 'package-variant-closed-check',
      route: 'MaterialLoading',
    };
  });

  return (
    <TripListView
      navigation={navigation}
      title="Loaded Vehicles"
      tabs={TABS.map(t => ({ ...t, label: `${t.label} (${data[t.key].length})` }))}
      activeTab={tab}
      onTab={setTab}
      rows={rows}
      loading={loading}
      onRefresh={load}
      emptyText="No loading activity yet"
    />
  );
};

export default RecentlyLoadedScreen;
