// Live trips – real-time trip list and detail from the backend /trips API
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import Colors from '../../../themes/colors';
import { useNow } from '../../../hooks/useWorkflow';
import { getTripById, getTrips } from '../../../api/trips';
import {
  TRIP_STATUS_LABELS,
  formatTripDate,
  formatTripTime,
  getDriverStepIndex,
  isTripFinished,
} from '../../../utils/trip';
import { DashboardShell } from '../../../components/Workflow/Shells';
import {
  EmptyState,
  InfoNote,
  Pill,
  SectionCard,
  Sheet,
  Timeline,
} from '../../../components/Workflow/WorkflowUI';

const toTime = value => {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
};

const toMinutes = value => Math.max(0, Math.round(value));
const fmtMinutes = minutes =>
  `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;

export const TripRow = ({ t, now, onPress }) => {
  const finished = isTripFinished(t.status);
  const stepIndex = getDriverStepIndex(t.status);
  const customer = t.customer?.partyName || '—';
  const destination = t.deliveryLocation || customer;
  const detentionStart = toTime(t.arrivedAtCustomerAt);
  const detentionEnd = toTime(t.unloadingAt) || (detentionStart ? now : null);
  const detentionMinutes =
    detentionStart && detentionEnd
      ? toMinutes((detentionEnd - detentionStart) / 60000)
      : null;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => onPress?.(t)}
      style={styles.trip}
    >
      <View style={styles.top}>
        <View
          style={[
            styles.icon,
            {
              backgroundColor: finished ? Colors.successBg : Colors.infoBg,
            },
          ]}
        >
          <MaterialCommunityIcons
            name={finished ? 'flag-checkered' : 'truck-fast-outline'}
            size={19}
            color={finished ? Colors.success : Colors.info}
          />
        </View>

        <View style={styles.tripInfo}>
          <Text style={styles.no}>
            {t.vehicle?.registrationNumber || t.vehicleRegNo || '—'}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {t.tripNumber || t.id} · {t.driver?.name || 'Driver'} ·{' '}
            {t.movementCategory || '—'}
          </Text>
          <Text style={styles.destination} numberOfLines={1}>
            {destination}
          </Text>
        </View>

        <Pill
          label={TRIP_STATUS_LABELS[t.status] || t.status || '—'}
          tone={
            finished
              ? 'green'
              : t.status === 'ARRIVED_AT_FACTORY'
              ? 'red'
              : 'blue'
          }
        />
      </View>

      <View style={styles.progress}>
        <View
          style={[
            styles.progressFill,
            { width: `${(Math.min(stepIndex, 11) / 11) * 100}%` },
          ]}
        />
      </View>

      <View style={styles.facts}>
        <Text style={styles.fact}>
          Arrived: {formatTripTime(t.arrivedAtFactoryAt)}
        </Text>
        <Text style={styles.fact}>
          Unloaded: {formatTripTime(t.unloadingAt)}
        </Text>
        {detentionMinutes !== null ? (
          <Pill
            label={`Detention ${fmtMinutes(detentionMinutes)}`}
            tone={detentionMinutes > 60 ? 'red' : 'green'}
          />
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

const DetailRow = ({ icon, label, value }) => (
  <View style={styles.detailRow}>
    <MaterialCommunityIcons name={icon} size={16} color={Colors.textSecondary} />
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue} numberOfLines={2}>
      {value || '—'}
    </Text>
  </View>
);

const LiveTripsScreen = ({ navigation, route }) => {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const now = useNow();

  const loadTrips = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);

    const result = await getTrips({
      isPagination: 'false',
      sortBy: 'createdAt',
      sortOrder: 'desc',
    });

    if (result.success) {
      setTrips(result.data || []);
    } else if (!silent) {
      Alert.alert('Could not load trips', result.message);
    }

    if (!silent) setLoading(false);
  }, []);

  useEffect(() => {
    loadTrips();
  }, [loadTrips]);

  const refresh = useCallback(() => loadTrips({ silent: true }), [loadTrips]);

  const openTrip = async trip => {
    setSel(trip);
    setDetailLoading(true);

    const result = await getTripById(trip.id);

    if (result.success) {
      setSel(result.data);
    } else {
      Alert.alert('Could not load trip', result.message);
    }

    setDetailLoading(false);
  };

  // Opened with { tripId } (e.g. from Bills) → show that trip's detail directly
  const openTripId = route?.params?.tripId;
  useEffect(() => {
    if (openTripId) openTrip({ id: openTripId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openTripId]);

  const active = trips.filter(trip => !isTripFinished(trip.status));
  const done = trips.filter(trip => isTripFinished(trip.status));

  return (
    <DashboardShell
      navigation={navigation}
      active="LiveTrips"
      onRefresh={refresh}
    >
      <Text style={styles.title}>Live Trips</Text>
      <Text style={styles.sub}>
        {active.length} on road · {done.length} completed
      </Text>

      <InfoNote icon="map-marker-path" tone="blue">
        Trip list is live from the backend. Opening a trip also
        fetches its logs.
      </InfoNote>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : null}

      <SectionCard title="Active trips" icon="truck-fast-outline" tone="blue">
        {active.length ? (
          active.map(trip => (
            <TripRow
              key={trip.id}
              t={trip}
              now={now}
              onPress={openTrip}
            />
          ))
        ) : (
          <EmptyState text={loading ? 'Loading trips...' : 'No active trips'} />
        )}
      </SectionCard>

      {done.length ? (
        <SectionCard title="Completed" icon="flag-checkered" tone="green">
          {done.map(trip => (
            <TripRow key={trip.id} t={trip} now={now} onPress={openTrip} />
          ))}
        </SectionCard>
      ) : null}

      <Sheet
        visible={!!sel}
        onClose={() => setSel(null)}
        title={sel ? sel.tripNumber || 'Trip details' : ''}
        subtitle={
          sel
            ? `${sel.vehicle?.registrationNumber || sel.vehicleRegNo || '—'} · ${
                sel.driver?.name || 'Driver'
              }`
            : ''
        }
      >
        {detailLoading ? (
          <ActivityIndicator
            size="small"
            color={Colors.primary}
            style={styles.detailLoader}
          />
        ) : sel ? (
          <>
            <View style={styles.detailCard}>
              <DetailRow
                icon="account"
                label="Driver"
                value={sel.driver?.name}
              />
              <DetailRow
                icon="map-marker"
                label="Destination"
                value={sel.deliveryLocation}
              />
              <DetailRow
                icon="package-variant"
                label="Material"
                value={sel.actualMaterial || sel.materialDescription}
              />
              <DetailRow
                icon="weight"
                label="Quantity"
                value={
                  sel.actualQuantity ?? sel.quantity
                    ? `${sel.actualQuantity ?? sel.quantity} ${
                        sel.unit || ''
                      }`
                    : null
                }
              />
              <DetailRow
                icon="swap-horizontal"
                label="Movement"
                value={sel.movementCategory}
              />
              <DetailRow
                icon="information-outline"
                label="Status"
                value={TRIP_STATUS_LABELS[sel.status] || sel.status}
              />
              <DetailRow
                icon="calendar"
                label="Started"
                value={`${formatTripDate(sel.createdAt)} · ${formatTripTime(
                  sel.createdAt,
                )}`}
              />
              <DetailRow
                icon="cash-multiple"
                label="Expenses"
                value={`₹ ${(sel.expenses || [])
                  .reduce(
                    (sum, expense) => sum + Number(expense.amount || 0),
                    0,
                  )
                  .toFixed(2)}`}
              />
            </View>

            <Text style={styles.timelineTitle}>Trip Log</Text>
            <Timeline
              items={(sel.logs || []).map(log => [
                `${String(log.action || '').replace(/_/g, ' ')}${
                  log.note ? ` – ${log.note}` : ''
                }`,
                toTime(log.performedAt) || Date.now(),
              ])}
            />
          </>
        ) : null}
      </Sheet>
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '800', color: Colors.TitleColor },
  sub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    marginBottom: 12,
  },
  loadingBox: {
    backgroundColor: Colors.cardColor,
    borderRadius: 16,
    paddingVertical: 24,
    alignItems: 'center',
    marginBottom: 12,
  },
  trip: {
    backgroundColor: Colors.cardColorLight,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tripInfo: { flex: 1, marginRight: 4 },
  no: { fontSize: 14.5, fontWeight: '800', color: Colors.TitleColor },
  meta: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  destination: { fontSize: 11, color: Colors.info, marginTop: 2 },
  progress: {
    height: 6,
    borderRadius: 99,
    backgroundColor: Colors.neutral.border,
    overflow: 'hidden',
    marginTop: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 99,
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  fact: {
    fontSize: 11.5,
    color: Colors.SecondTitleColor,
    fontWeight: '600',
  },
  detailLoader: { marginVertical: 20 },
  detailCard: {
    backgroundColor: Colors.cardColorLight,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    paddingHorizontal: 12,
    marginTop: 8,
    marginBottom: 14,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral.border,
  },
  detailLabel: {
    width: 82,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  detailValue: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.TitleColor,
    textAlign: 'right',
  },
  timelineTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.TitleColor,
    marginBottom: 4,
  },
});

export default LiveTripsScreen;
