// Driver – one trip in detail (from My Trips).
// Shows: status, vehicle, route, material, bill, full timeline of what was done
// (who / when / note / photo) and the driver's expenses.
// Data: GET /trips/:id (backend allows a driver to open only their own trip).
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import Colors from '../../../../themes/colors';
import { SubShell } from '../../../../components/Workflow/Shells';
import { SectionCard, Pill, EmptyState } from '../../../../components/Workflow/WorkflowUI';
import { getTripById } from '../../../../api/trips';
import {
  TRIP_STATUS_LABELS,
  formatTripDate,
  formatTripTime,
  isTripFinished,
} from '../../../../utils/trip';
import {
  tripVehicleNumber,
  tripCustomerName,
  tripCompanyName,
  expenseLabel,
} from '../../../../utils/gateTrip';

// TripLog.action → text shown in the timeline
const ACTION_LABEL = {
  ARRIVED_AT_FACTORY: 'Arrived at factory',
  GATE_IN: 'Gate in done',
  TRIP_ASSIGNED: 'Trip assigned',
  ACKNOWLEDGE_DELAY: 'Delay reason recorded',
  LOADING_STARTED: 'Loading started',
  LOADING_COMPLETE: 'Loading complete',
  BILL_GENERATED: 'Bill generated',
  GATE_OUT: 'Gate out done',
  IN_TRANSIT: 'Started trip (in transit)',
  ARRIVED_AT_CUSTOMER: 'Arrived at customer',
  UNLOADING_COMPLETE: 'Unloading complete',
  RETURN_TO_FACTORY: 'Returning to factory',
  TRIP_COMPLETE: 'Trip complete',
  EXPENSE_ADDED: 'Expense added',
  CANCELLED: 'Trip cancelled',
};

const parseMeta = raw => {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const logLabel = log =>
  parseMeta(log.metadata)?.type === 'DISPATCH_EDIT'
    ? 'Trip details edited by Dispatch'
    : ACTION_LABEL[log.action] || log.action;

const InfoRow = ({ label, value }) =>
  value ? (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  ) : null;

const MyTripDetailsScreen = ({ navigation, route }) => {
  const tripId = route?.params?.tripId;
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!tripId) {
      setError('Trip not found');
      setLoading(false);
      return;
    }
    const res = await getTripById(tripId);
    if (res.success && res.data) {
      setTrip(res.data);
      setError('');
    } else {
      setError(res.message || 'Could not load trip');
    }
    setLoading(false);
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const title = trip?.tripNumber || 'Trip Details';

  if (loading) {
    return (
      <SubShell navigation={navigation} title={title} scroll={false}>
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} />
      </SubShell>
    );
  }

  if (!trip) {
    return (
      <SubShell navigation={navigation} title={title}>
        <EmptyState icon="alert-circle-outline" text={error || 'Trip not found'} />
      </SubShell>
    );
  }

  const finished = isTripFinished(trip.status);
  const logs = trip.logs || [];
  const expenses = trip.expenses || [];
  const expenseTotal = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const material = trip.actualMaterial || trip.materialDescription;
  const qty = trip.actualQuantity || trip.quantity;

  return (
    <SubShell navigation={navigation} title={title} scroll={false}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
      >
        {/* Summary */}
        <SectionCard>
          <View style={styles.headRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.vehicle}>{tripVehicleNumber(trip)}</Text>
              <Text style={styles.sub}>
                {trip.tripNumber} • {formatTripDate(trip.createdAt)}
              </Text>
            </View>
            <Pill
              label={TRIP_STATUS_LABELS[trip.status] || trip.status}
              tone={trip.status === 'CANCELLED' ? 'red' : finished ? 'green' : 'blue'}
            />
          </View>
        </SectionCard>

        {/* Trip info */}
        <SectionCard title="Trip Info" icon="map-marker-path" tone="blue">
          <InfoRow label="From" value={tripCompanyName(trip) !== '-' ? tripCompanyName(trip) : null} />
          <InfoRow label="Customer" value={tripCustomerName(trip) !== '-' ? tripCustomerName(trip) : null} />
          <InfoRow label="Delivery to" value={trip.deliveryLocation} />
          <InfoRow label="Material" value={material} />
          <InfoRow label="Quantity" value={qty ? `${qty} ${trip.unit || ''}` : null} />
          <InfoRow label="Bill No." value={trip.billNumber} />
          <InfoRow label="Dispatch" value={trip.dispatchManager?.name} />
        </SectionCard>

        {/* Timeline */}
        <SectionCard title={`Timeline (${logs.length})`} icon="timeline-clock-outline" tone="purple">
          {logs.length ? (
            logs.map((log, i) => (
              <View key={log.id || i} style={styles.tlRow}>
                <View style={styles.tlCol}>
                  <View style={[styles.tlDot, i === logs.length - 1 && styles.tlDotLast]} />
                  {i !== logs.length - 1 ? <View style={styles.tlLine} /> : null}
                </View>
                <View style={styles.tlBody}>
                  <Text style={styles.tlTitle}>{logLabel(log)}</Text>
                  <Text style={styles.tlMeta}>
                    {formatTripDate(log.performedAt)} {formatTripTime(log.performedAt)}
                    {log.performer?.name ? ` • ${log.performer.name}` : ''}
                  </Text>
                  {log.note ? <Text style={styles.tlNote}>{log.note}</Text> : null}
                  {log.photoUrl ? (
                    <Image source={{ uri: log.photoUrl }} style={styles.photo} resizeMode="cover" />
                  ) : null}
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.empty}>No updates yet</Text>
          )}
        </SectionCard>

        {/* Expenses */}
        <SectionCard title={`Expenses${expenseTotal ? ` • ₹${expenseTotal}` : ''}`} icon="cash-multiple" tone="gold">
          {expenses.length ? (
            expenses.map(e => (
              <View key={e.id} style={styles.expRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.expTitle}>{expenseLabel(e)}</Text>
                  <Text style={styles.tlMeta}>{formatTripDate(e.expenseDate)}</Text>
                </View>
                <Text style={styles.expAmount}>₹{e.amount}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.empty}>No expenses added</Text>
          )}
        </SectionCard>
      </ScrollView>
    </SubShell>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  vehicle: { fontSize: 18, fontWeight: '800', color: Colors.TitleColor },
  sub: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  infoRow: { flexDirection: 'row', paddingVertical: 5, gap: 10 },
  infoLabel: { width: 90, fontSize: 12, color: Colors.textMuted },
  infoValue: { flex: 1, fontSize: 13, fontWeight: '600', color: Colors.SecondTitleColor },
  tlRow: { flexDirection: 'row' },
  tlCol: { width: 18, alignItems: 'center' },
  tlDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.accent, marginTop: 4 },
  tlDotLast: { backgroundColor: Colors.primary },
  tlLine: { flex: 1, width: 2, backgroundColor: Colors.neutral.border, marginTop: 2 },
  tlBody: { flex: 1, paddingLeft: 8, paddingBottom: 14 },
  tlTitle: { fontSize: 13, fontWeight: '700', color: Colors.TitleColor },
  tlMeta: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  tlNote: { fontSize: 12, color: Colors.SecondTitleColor, marginTop: 4 },
  photo: { width: 120, height: 90, borderRadius: 8, marginTop: 6, backgroundColor: Colors.cardColorLight },
  expRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  expTitle: { fontSize: 13, fontWeight: '600', color: Colors.SecondTitleColor },
  expAmount: { fontSize: 14, fontWeight: '800', color: Colors.TitleColor },
  empty: { fontSize: 12, color: Colors.textMuted, paddingVertical: 6 },
});

export default MyTripDetailsScreen;
