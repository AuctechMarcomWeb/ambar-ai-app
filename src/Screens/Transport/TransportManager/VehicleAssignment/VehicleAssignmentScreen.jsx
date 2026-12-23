// Transport Manager – assign gate-in vehicles to Dispatch Manager (real /trips API).
// Waiting: GATE_IN_COMPLETE trips · Assigned: TRIP_ASSIGNED trips.
import React, { useCallback, useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';

import colors from '../../../../themes/colors';
import { useNow } from '../../../../hooks/useWorkflow';
import {
  FLOWS,
  GATE_WAIT_LIMIT,
  fmtTime,
  minsSince,
  toast,
} from '../../../../utils/workflow';
import { SubShell } from '../../../../components/Workflow/Shells';
import {
  SectionCard,
  SlaBar,
  Pill,
  EmptyState,
  Sheet,
  Field,
  PrimaryButton,
  InfoNote,
} from '../../../../components/Workflow/WorkflowUI';
import { acknowledgeTripDelay } from '../../../../api/trips';
import { correctionState } from '../../../../utils/tripCorrection';
import { fetchTripsByStatus, tripTime } from '../../../../utils/tripDashboard';
import {
  tripVehicleNumber,
  tripDriverName,
  tripCompanyName,
  tripCustomerName,
  tripVendorName,
  tripPartyName,
} from '../../../../utils/gateTrip';

const CAT_MOVEMENT = { Outward: 'OUTLOADING', Inward: 'INLOADING' };

const ackByOf = trip => {
  if (!trip?.delayAcknowledgedAt) return null;
  const log = (trip.logs || []).find(l => l.action === 'ACKNOWLEDGE_DELAY');
  return {
    by: log?.performer?.name || 'Transport Manager',
    reason: trip.delayReason || '',
  };
};

const toRow = trip => ({
  id: trip.id,
  trip,
  no: tripVehicleNumber(trip),
  tripNumber: trip.tripNumber || '-',
  driver: tripDriverName(trip),
  company: tripCompanyName(trip),
  customer: tripCustomerName(trip),
  vendor: tripVendorName(trip),
  party: tripPartyName(trip),  // Shows vendor for INLOADING, customer for OUTLOADING
  customerId: trip.customerId || trip.customer?.id || '',
  vendorId: trip.vendorId || trip.vendor?.id || '',
  movementCategory: trip.movementCategory || '',
  gateInAt: trip.gateInAt || trip.arrivedAtFactoryAt || trip.createdAt,
  ts: tripTime(trip.gateInAt || trip.arrivedAtFactoryAt || trip.createdAt),
  ack: ackByOf(trip),
  dispatchName: trip.dispatchManager?.name || '-',
  material: trip.materialDescription || '',
  qty: trip.quantity ?? '',
  unit: trip.unit || '',
  assignedAt: trip.assignedAt || '',
  status: trip.status,
});

const VehicleAssignmentScreen = ({ navigation, route }) => {
  const now = useNow();
  const [cat, setCat] = useState(route?.params?.cat || 'Outward');
  // Opened again from a dashboard tile with another category
  useEffect(() => {
    if (route?.params?.cat) setCat(route.params.cat);
  }, [route?.params?.cat]);
  const [search, setSearch] = useState('');
  const [ackFor, setAckFor] = useState(null);
  const [ackReason, setAckReason] = useState('');

  const [waitingTrips, setWaitingTrips] = useState([]);
  const [assignedTrips, setAssignedTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const [waiting, assigned] = await Promise.all([
      fetchTripsByStatus(['GATE_IN_COMPLETE']),
      fetchTripsByStatus(['TRIP_ASSIGNED']),
    ]);

    setWaitingTrips((waiting || []).reduce((acc, t) => [...acc, toRow(t)], []));
    setAssignedTrips(
      (assigned || []).reduce((acc, t) => [...acc, toRow(t)], []),
    );
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const vehicles = useMemo(
    () => [...waitingTrips, ...assignedTrips],
    [waitingTrips, assignedTrips],
  );

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter(v => {
      const matchesCat = v.movementCategory === CAT_MOVEMENT[cat];
      const matchesSearch =
        !q ||
        [v.no, v.driver, v.tripNumber, v.company, v.customer].some(x =>
          String(x || '')
            .toLowerCase()
            .includes(q),
        );
      return matchesCat && matchesSearch;
    });
  }, [vehicles, cat, search]);

  const waiting = list
    .filter(v => v.status === 'GATE_IN_COMPLETE')
    .sort((a, b) => a.ts - b.ts);
  const assigned = list
    .filter(v => v.status === 'TRIP_ASSIGNED')
    .sort((a, b) => tripTime(b.assignedAt) - tripTime(a.assignedAt));
  const slaLimit = FLOWS[cat].sla[0] || GATE_WAIT_LIMIT;
  const lateCount = waiting.filter(
    v => minsSince(v.ts, now) > slaLimit && !v.ack,
  ).length;

  // Assign form is a full screen
  const openAssign = v =>
    navigation.navigate('AssignDispatch', { row: v, cat });

  const openAck = v => {
    setAckReason('');
    setAckFor(v);
  };

  const saveAck = async () => {
    if (!ackFor || submitting) return;
    if (ackReason.trim().length < 5) {
      return toast('Enter a reason for the delay (min 5 characters)');
    }

    setSubmitting(true);
    const result = await acknowledgeTripDelay({
      tripId: ackFor.id,
      delayReason: ackReason.trim(),
    });
    setSubmitting(false);

    if (!result.success) {
      return Alert.alert('Failed', result.message || 'Please try again.');
    }

    toast(`Delay acknowledged – ${ackFor.no}`);
    setAckFor(null);
    load();
  };

  return (
    <SubShell navigation={navigation} title="Vehicle Assignment">
      {/* Outward / Inward tabs – Outward first */}
      <View style={styles.seg}>
        {['Outward', 'Inward'].map(k => {
          const on = k === cat;
          const n = vehicles.filter(
            v =>
              v.movementCategory === CAT_MOVEMENT[k] &&
              v.status === 'GATE_IN_COMPLETE',
          ).length;
          return (
            <TouchableOpacity
              key={k}
              activeOpacity={0.85}
              onPress={() => setCat(k)}
              style={[styles.segItem, on && styles.segOn]}
            >
              <MaterialCommunityIcons
                name={FLOWS[k].icon}
                size={17}
                color={on ? colors.white : colors.textSecondary}
              />
              <Text style={[styles.segText, on && { color: colors.white }]}>
                {k}
              </Text>
              {n ? (
                <View style={styles.dot}>
                  <Text style={styles.dotText}>{n}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Search */}
      {/* <View style={styles.search}>
        <MaterialCommunityIcons
          name="magnify"
          size={20}
          color={colors.textMuted}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search vehicle, driver, company…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <MaterialCommunityIcons
              name="close-circle"
              size={18}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        ) : null}
      </View> */}

      {/* Stats */}
      <View style={styles.stats}>
        {[
          ['Waiting', waiting.length, colors.warning],
          ['Overdue', lateCount, colors.danger],
          ['Assigned', assigned.length, colors.success],
        ].map(([l, val, c]) => (
          <View key={l} style={styles.stat}>
            <Text style={[styles.statVal, { color: c }]}>{val}</Text>
            <Text style={styles.statLbl}>{l}</Text>
          </View>
        ))}
      </View>

      {/* Waiting */}
      <SectionCard
        title="Waiting for assignment"
        icon="clock-alert-outline"
        tone="gold"
      >
        <Text style={styles.hint}>
          Assign within {slaLimit} min of gate entry.
        </Text>
        {loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.meta}>Loading vehicles...</Text>
          </View>
        ) : waiting.length ? (
          waiting.map(v => {
            const late = minsSince(v.ts, now) > slaLimit;
            return (
              <TouchableOpacity
                key={v.id}
                activeOpacity={0.85}
                onPress={() => openAssign(v)}
                style={styles.row}
              >
                <View style={styles.rowTop}>
                  <View
                    style={[
                      styles.icon,
                      {
                        backgroundColor:
                          cat === 'Outward' ? colors.successBg : colors.infoBg,
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={v.movementCategory === 'OUTLOADING' ? 'truck-delivery-outline' : 'package-down'}
                      size={20}
                      color={cat === 'Outward' ? colors.primary : colors.info}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.no}>{v.no}</Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {v.company} · {v.customer} · Driver {v.driver}
                    </Text>
                    <Text style={styles.meta}>
                      Gate entry {fmtTime(v.ts)} ·{' '}
                      {cat === 'Outward' ? 'To' : 'From'} {v.customer}
                    </Text>
                  </View>
                </View>
                <SlaBar elapsed={minsSince(v.ts, now)} limit={slaLimit} />
                {v.ack ? (
                  <View style={styles.ackDone}>
                    <MaterialCommunityIcons
                      name="check-circle-outline"
                      size={14}
                      color={colors.success}
                    />
                    <Text style={styles.ackDoneText} numberOfLines={1}>
                      Delay acknowledged by {v.ack.by}
                      {v.ack.reason ? ` – ${v.ack.reason}` : ''}
                    </Text>
                  </View>
                ) : null}
                {late && !v.ack ? (
                  <TouchableOpacity
                    style={styles.ackBtn}
                    activeOpacity={0.8}
                    onPress={e => {
                      e?.stopPropagation?.();
                      openAck(v);
                    }}
                  >
                    <MaterialCommunityIcons
                      name="hand-okay"
                      size={15}
                      color={colors.white}
                    />
                    <Text style={styles.ackBtnText}>Acknowledge Delay</Text>
                  </TouchableOpacity>
                ) : null}
                <View style={styles.cta}>
                  <MaterialCommunityIcons
                    name="account-arrow-right-outline"
                    size={16}
                    color={colors.white}
                  />
                  <Text style={styles.ctaText}>Assign to Dispatch</Text>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <EmptyState
            icon="truck-check-outline"
            text="All vehicles assigned 🎉"
          />
        )}
      </SectionCard>

      {/* Assigned */}
      <SectionCard title="Assigned" icon="clipboard-check-outline" tone="green">
        {assigned.length ? (
          assigned.map(v => (
            // Tap → edit / cancel the assignment (until loading starts)
            <TouchableOpacity
              key={v.id}
              activeOpacity={0.8}
              style={styles.assRow}
              onPress={() =>
                navigation.navigate('AssignDispatch', {
                  row: v,
                  cat,
                  mode: 'edit',
                })
              }
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.no}>{v.no}</Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {v.customer !== '-' ? `${v.customer} · ` : ''}
                  {v.dispatchName}
                  {v.material ? ` · ${v.material} ${v.qty} ${v.unit}` : ''}
                </Text>
                <Text style={styles.meta}>
                  Assigned{' '}
                  {v.assignedAt ? fmtTime(tripTime(v.assignedAt)) : '-'}
                </Text>
              </View>
              {correctionState(v.trip, 'ASSIGN') === 'open' ? (
                <Pill label="Edit ✎" tone="blue" />
              ) : (
                <Pill label="Loading 🔒" tone="gold" />
              )}
            </TouchableOpacity>
          ))
        ) : (
          <EmptyState icon="clipboard-outline" text="No assignments yet" />
        )}
      </SectionCard>

      {/* Delay acknowledgement */}
      <Sheet
        visible={!!ackFor}
        onClose={() => !submitting && setAckFor(null)}
        title="Acknowledge Delay"
        subtitle={ackFor ? `${ackFor.no} · Gate ${fmtTime(ackFor.ts)}` : ''}
      >
        <InfoNote icon="clock-alert-outline" tone="blue">
          The assignment SLA was crossed. Record a reason so both roles can see
          the update.
        </InfoNote>
        <View style={{ height: 10 }} />
        <Field
          label="Reason / client update"
          required
          value={ackReason}
          onChangeText={setAckReason}
          placeholder="e.g. Client call in progress, ETA 20 min"
          multiline
        />
        <View style={{ height: 12 }} />
        <PrimaryButton
          label={submitting ? 'Saving...' : 'Acknowledge Delay'}
          icon="check-circle-outline"
          disabled={submitting}
          onPress={saveAck}
        />
      </Sheet>
    </SubShell>
  );
};

const shadow = {
  elevation: 2,
  shadowColor: colors.black,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.05,
  shadowRadius: 4,
};

const styles = StyleSheet.create({
  seg: {
    flexDirection: 'row',
    backgroundColor: colors.cardColor,
    borderRadius: 14,
    padding: 4,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  segItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
  },
  segOn: { backgroundColor: colors.accent },
  segText: { fontSize: 13.5, fontWeight: '800', color: colors.textSecondary },
  dot: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: { fontSize: 10, fontWeight: '800', color: colors.white },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  stats: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  stat: {
    flex: 1,
    backgroundColor: colors.cardColor,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.neutral.border,
    ...shadow,
  },
  statVal: { fontSize: 22, fontWeight: '800' },
  statLbl: { fontSize: 11.5, fontWeight: '600', color: colors.textSecondary },
  hint: { fontSize: 12, color: colors.textSecondary, marginBottom: 10 },
  row: {
    backgroundColor: colors.cardColorLight,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  rowTop: { flexDirection: 'row', gap: 10, marginBottom: 9 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  no: { fontSize: 15, fontWeight: '800', color: colors.TitleColor },
  meta: { fontSize: 11.5, color: colors.textSecondary, marginTop: 1 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 9,
    marginTop: 10,
  },
  ctaText: { fontSize: 12.5, fontWeight: '800', color: colors.white },
  ackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.warning,
    borderRadius: 10,
    paddingVertical: 9,
    marginTop: 8,
  },
  ackBtnText: { fontSize: 12.5, fontWeight: '800', color: colors.white },
  ackDone: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  ackDoneText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.success,
  },
  assRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
});

export default VehicleAssignmentScreen;
