// Transport Manager – "Recent Movement → All": assigned, loaded and on-road trips.
// Tabs: Assigned / Loaded / On Road. Newest first.
import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import TripListView from '../../../../components/TripList/TripListView';
import { fmtTime } from '../../../../utils/workflow';
import {
  fetchTripsByStatus,
  sortByTimeDesc,
  tripTime,
} from '../../../../utils/tripDashboard';
import { tripVehicleNumber, tripCustomerName } from '../../../../utils/gateTrip';

const ON_ROAD = [
  'GATE_OUT_COMPLETE',
  'IN_TRANSIT',
  'ARRIVED_AT_CUSTOMER',
  'UNLOADING_COMPLETE',
  'RETURN_TO_FACTORY',
];
const TABS = [
  { key: 'assigned', label: 'Assigned' },
  { key: 'loaded', label: 'Loaded' },
  { key: 'road', label: 'On Road' },
];
// Per tab: statuses, time field, row look, where a tap goes
const TAB_CONFIG = {
  assigned: { statuses: ['TRIP_ASSIGNED'], time: t => t.assignedAt, label: 'Assigned', icon: 'clipboard-check-outline', tone: 'blue', route: 'VehicleAssignment' },
  loaded: { statuses: ['LOADING_COMPLETE'], time: t => t.loadingAt, label: 'Loaded', icon: 'package-variant-closed-check', tone: 'green', route: 'VehicleWorkflow' },
  road: { statuses: ON_ROAD, time: t => t.gateOutAt, label: 'Exited', icon: 'truck-fast-outline', tone: 'purple', route: 'LiveTrips' },
};

const RecentMovementScreen = ({ navigation }) => {
  const [data, setData] = useState({ assigned: [], loaded: [], road: [] });
  const [tab, setTab] = useState('assigned');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const keys = Object.keys(TAB_CONFIG);
    const lists = await Promise.all(
      keys.map(k => fetchTripsByStatus(TAB_CONFIG[k].statuses)),
    );
    const next = {};
    keys.forEach((k, i) => {
      next[k] = sortByTimeDesc(lists[i], t => TAB_CONFIG[k].time(t) || t.updatedAt);
    });
    setData(next);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const cfg = TAB_CONFIG[tab];
  const rows = data[tab].map(trip => ({
    id: trip.id,
    title: `${tripVehicleNumber(trip)} – ${tripCustomerName(trip)}`,
    subtitle: trip.deliveryLocation || trip.tripNumber || '',
    meta: `${cfg.label} • ${fmtTime(tripTime(cfg.time(trip) || trip.updatedAt))}`,
    badge: tab === 'road' ? trip.status.replace(/_/g, ' ') : cfg.label,
    tone: cfg.tone,
    icon: cfg.icon,
    route: cfg.route,
  }));

  return (
    <TripListView
      navigation={navigation}
      title="Vehicle Movement"
      tabs={TABS.map(t => ({ ...t, label: `${t.label} (${data[t.key].length})` }))}
      activeTab={tab}
      onTab={setTab}
      rows={rows}
      loading={loading}
      onRefresh={load}
      emptyText="No vehicles here"
    />
  );
};

export default RecentMovementScreen;
