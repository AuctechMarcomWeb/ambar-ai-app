// Accounts – bills already made.
// Tabs: Today (billGeneratedAt today) / All. Includes trips that have moved on
// after the bill (exited, on road, complete). Newest bill first.
// Opened from: "Billing →", "Recent Bills → All", "Billed Today".
import React, { useCallback, useEffect, useState } from 'react';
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
import { formatGateDate, tripVehicleNumber, tripCustomerName } from '../../../../utils/gateTrip';

const TABS = [
  { key: 'today', label: 'Today' },
  { key: 'all', label: 'All' },
];

const statusLook = trip => {
  if (trip.status === 'BILL_GENERATED') return { badge: 'At Gate', tone: 'gold' };
  if (trip.status === 'TRIP_COMPLETE') return { badge: 'Completed', tone: 'navy' };
  return { badge: 'Exited', tone: 'green' };
};

const BillHistoryScreen = ({ navigation, route }) => {
  const [data, setData] = useState({ today: [], all: [] });
  const [tab, setTab] = useState(route?.params?.tab || 'today');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (route?.params?.tab) setTab(route.params.tab);
  }, [route?.params?.tab]);

  const load = useCallback(async () => {
    const [today, all] = await Promise.all([
      fetchTripsToday(BILLED_STATUSES, 'billGeneratedAt'),
      fetchTripsByStatus(BILLED_STATUSES),
    ]);
    const byBill = t => t.billGeneratedAt;
    setData({ today: sortByTimeDesc(today, byBill), all: sortByTimeDesc(all, byBill) });
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const rows = data[tab].map(trip => {
    const look = statusLook(trip);
    const when = tab === 'today'
      ? fmtTime(tripTime(trip.billGeneratedAt))
      : `${formatGateDate(trip.billGeneratedAt)} ${fmtTime(tripTime(trip.billGeneratedAt))}`;
    return {
      id: trip.id,
      title: `Bill ${trip.billNumber || '-'} – ${tripVehicleNumber(trip)}`,
      subtitle: `${tripCustomerName(trip)} • ${trip.tripNumber || ''}`,
      meta: `Billed ${when}${trip.gateOutAt ? ` • Exited ${fmtTime(tripTime(trip.gateOutAt))}` : ''}`,
      ...look,
      icon: 'file-check-outline',
      // Still at gate → Billing "Sent to Gate" tab. Moved on → live trip detail.
      route: trip.status === 'BILL_GENERATED' ? 'BillingInvoice' : 'LiveTrips',
      params: trip.status === 'BILL_GENERATED' ? { tab: 'done' } : { tripId: trip.id },
    };
  });

  return (
    <TripListView
      navigation={navigation}
      title="Bills"
      tabs={TABS.map(t => ({ ...t, label: `${t.label} (${data[t.key].length})` }))}
      activeTab={tab}
      onTab={setTab}
      rows={rows}
      loading={loading}
      onRefresh={load}
      emptyText={tab === 'today' ? 'No bills made today' : 'No bills yet'}
    />
  );
};

export default BillHistoryScreen;
