// Accounts – bills still to be made.
// Tabs:
//   pending → LOADING_COMPLETE (loaded by Dispatch, bill not made yet) + inward
//             trips without an invoice. Tap → BillingInvoice.
//   loading → TRIP_ASSIGNED (still loading, will come to Accounts next). View only.
// Opened from: "Loaded by Dispatch → All", "Loaded – Bill Pending", "Under Loading".
import React, { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import TripListView from '../../../../components/TripList/TripListView';
import { fmtDur } from '../../../../utils/workflow';
import {
  fetchTripsByStatus,
  fetchBillPendingTrips,
  minsSinceTrip,
  sortByTimeAsc,
} from '../../../../utils/tripDashboard';
import {
  tripVehicleNumber,
  tripCustomerName,
  tripPartyName,
} from '../../../../utils/gateTrip';

const LATE_MINS = 60; // same as AccountsDashboard
const TABS = [
  { key: 'pending', label: 'Bill Pending' },
  { key: 'loading', label: 'Under Loading' },
];
const loadedAt = t => t.loadingAt || t.assignedAt || t.updatedAt;
const assignedAt = t => t.assignedAt || t.gateInAt || t.createdAt;

const BillPendingScreen = ({ navigation, route }) => {
  const [data, setData] = useState({ pending: [], loading: [] });
  const [tab, setTab] = useState(route?.params?.tab || 'pending');
  const [loading, setLoading] = useState(true);

  // Re-opened from another tile with a different tab
  useEffect(() => {
    if (route?.params?.tab) setTab(route.params.tab);
  }, [route?.params?.tab]);

  const load = useCallback(async () => {
    const [pending, underLoading] = await Promise.all([
      fetchBillPendingTrips(),
      fetchTripsByStatus(['TRIP_ASSIGNED']),
    ]);
    setData({
      pending: sortByTimeAsc(pending, loadedAt),
      loading: sortByTimeAsc(underLoading, assignedAt),
    });
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const isPending = tab === 'pending';
  const rows = data[tab].map(trip => {
    const material = trip.actualMaterial || trip.materialDescription || 'Material';
    const qty = trip.actualQuantity || trip.quantity;
    const title = `${tripVehicleNumber(trip)} – ${material}${qty ? ` ${qty} ${trip.unit || ''}` : ''}`;

    if (!isPending) {
      return {
        id: trip.id,
        title,
        subtitle: `${tripCustomerName(trip)} • ${trip.tripNumber || ''}`,
        meta: `With Dispatch for ${fmtDur(minsSinceTrip(assignedAt(trip)))} • comes to you after loading`,
        badge: 'Loading',
        tone: 'blue',
        icon: 'package-variant-closed',
      };
    }

    const mins = minsSinceTrip(loadedAt(trip));
    const late = mins > LATE_MINS;
    const inward = trip.movementCategory === 'INLOADING';
    return {
      id: trip.id,
      title,
      subtitle: `${inward ? tripPartyName(trip) : tripCustomerName(trip)} • ${trip.tripNumber || ''}`,
      meta: inward
        ? `Inward • unloaded ${fmtDur(mins)} ago • tap to add invoice`
        : `Loaded ${fmtDur(mins)} ago • tap to make bill`,
      badge: inward ? 'Inward' : late ? 'Late' : 'Bill',
      tone: inward ? 'blue' : late ? 'red' : 'gold',
      icon: inward
        ? 'package-down'
        : late
        ? 'clock-alert-outline'
        : 'file-document-alert-outline',
      route: 'BillingInvoice',
      params: { cat: inward ? 'Inward' : 'Outward', tab: 'pending', at: Date.now() },
    };
  });

  const lateCount = rows.filter(r => r.badge === 'Late').length;

  return (
    <TripListView
      navigation={navigation}
      title="Bill Pending"
      tabs={TABS.map(t => ({ ...t, label: `${t.label} (${data[t.key].length})` }))}
      activeTab={tab}
      onTab={setTab}
      summary={lateCount ? `${lateCount} late (over ${LATE_MINS} min)` : ''}
      rows={rows}
      loading={loading}
      onRefresh={load}
      emptyText={
        isPending
          ? 'No bill pending. All loaded vehicles are billed.'
          : 'No vehicle under loading'
      }
    />
  );
};

export default BillPendingScreen;
