// Gate – "Gate Checks → All": vehicles that need the gate right now.
// Tabs: Exit Pending (BILL_GENERATED) / Gate-In Pending (ARRIVED_AT_FACTORY).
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

const TABS = [
  { key: 'exit', label: 'Exit Pending' },
  { key: 'arrived', label: 'Gate-In Pending' },
];

const GateChecksScreen = ({ navigation }) => {
  const [data, setData] = useState({ exit: [], arrived: [] });
  const [tab, setTab] = useState('exit');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [exit, arrived] = await Promise.all([
      fetchTripsByStatus(['BILL_GENERATED']),
      fetchTripsByStatus(['ARRIVED_AT_FACTORY']),
    ]);
    setData({
      exit: sortByTimeAsc(exit, t => t.billGeneratedAt || t.updatedAt),
      arrived: sortByTimeAsc(arrived, t => t.arrivedAtFactoryAt || t.createdAt),
    });
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const isExit = tab === 'exit';
  const rows = data[tab].map(trip => {
    const since = isExit
      ? trip.billGeneratedAt || trip.updatedAt
      : trip.arrivedAtFactoryAt || trip.createdAt;
    return {
      id: trip.id,
      title: `${tripVehicleNumber(trip)} ${isExit ? 'exit pending' : 'waiting at gate'}`,
      subtitle: isExit
        ? `${tripCustomerName(trip)} • Bill ${trip.billNumber || '-'}`
        : `Driver: ${tripDriverName(trip)}`,
      meta: `${isExit ? 'Billed' : 'Arrived'} ${fmtDur(minsSinceTrip(since))} ago`,
      badge: isExit ? 'Gate Out' : 'Gate In',
      tone: isExit ? 'gold' : 'red',
      icon: isExit ? 'logout-variant' : 'alert-circle-outline',
      route: isExit ? 'VehicleExit' : 'ArrivedAtFactory',
    };
  });

  return (
    <TripListView
      navigation={navigation}
      title="Gate Checks"
      tabs={TABS.map(t => ({ ...t, label: `${t.label} (${data[t.key].length})` }))}
      activeTab={tab}
      onTab={setTab}
      rows={rows}
      loading={loading}
      onRefresh={load}
      emptyText="No pending gate check"
    />
  );
};

export default GateChecksScreen;
