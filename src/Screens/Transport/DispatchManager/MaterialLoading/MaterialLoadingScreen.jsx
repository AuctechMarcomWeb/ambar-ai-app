// Dispatch Manager – Material Loading/Unloading (real /trips API)
// OUTLOADING: TRIP_ASSIGNED (waiting) → start-loading (LOADING_STARTED log) → loading-complete → Accounts bill
// INLOADING: TRIP_ASSIGNED (waiting) → start-unloading (LOADING_STARTED log) → unloading-complete → gate exit
// (both movements share the same endpoints; only the labels differ)
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';
import { useSelector } from 'react-redux';

import colors from '../../../../themes/colors';
import { useNow } from '../../../../hooks/useWorkflow';
import { FLOWS, SLA, minsSince, fmtTime, toast } from '../../../../utils/workflow';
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
import { fetchTripsByStatus, tripTime } from '../../../../utils/tripDashboard';
import { getTripStatusLabel } from '../../../../utils/trip';
import { hasRole, ROLE } from '../../../../config/roles';
import {
  tripVehicleNumber,
  tripDriverName,
  tripCompanyName,
  tripCustomerName,
} from '../../../../utils/gateTrip';

const CAT_MOVEMENT = { Outward: 'OUTLOADING', Inward: 'INLOADING' };
const DONE_STATUSES = [
  'LOADING_COMPLETE',
  'BILL_GENERATED',
  'GATE_OUT_COMPLETE',
  'UNLOADING_COMPLETE',
];
const TABS = [
  { key: 'waiting', label: 'Waiting', icon: 'clock-outline' },
  { key: 'loading', label: 'Loading', icon: 'progress-wrench' },
  { key: 'done', label: 'Completed', icon: 'check-circle-outline' },
];

const findLog = (trip, action) =>
  (trip?.logs || []).find(l => l.action === action);

const toRow = trip => {
  // One log for both movements: loading (outward) = unloading (inward)
  const startLog = findLog(trip, 'LOADING_STARTED');
  const ackLog = [...(trip.logs || [])]
    .reverse()
    .find(l => l.action === 'ACKNOWLEDGE_DELAY');
  return {
    id: trip.id,
    trip,
    status: trip.status,
    movementCategory: trip.movementCategory || 'OUTLOADING',
    no: tripVehicleNumber(trip),
    tripNumber: trip.tripNumber || '-',
    driver: tripDriverName(trip),
    co: tripCompanyName(trip),
    cu: tripCustomerName(trip),
    location: trip.deliveryLocation || '',
    material: trip.materialDescription || '',
    qty: trip.quantity ?? '',
    unit: trip.unit || '',
    remarks: trip.assignRemark || '',
    as: trip.dispatchManager?.name || '-',
    ts: tripTime(trip.assignedAt || trip.gateInAt || trip.createdAt),
    loadingStartedAt: startLog ? tripTime(startLog.performedAt) : 0,
    loadedMaterial: trip.actualMaterial || '',
    loadedQty: trip.actualQuantity ?? '',
    loadedAt: tripTime(trip.loadingAt),
    loadingPhoto: trip.loadingPhoto || '',
    ack: trip.delayAcknowledgedAt
      ? {
          by: ackLog?.performer?.name || 'Manager',
          reason: trip.delayReason || '',
        }
      : null,
  };
};

const MaterialLoadingScreen = ({ navigation, route }) => {
  const now = useNow();
  const [cat, setCat] = useState(route?.params?.cat || 'Outward');
  const [tab, setTab] = useState(route?.params?.tab || 'waiting');
  // Loading Details sends the user back to a tab (`at` re-triggers same tab)
  useEffect(() => {
    if (route?.params?.tab) setTab(route.params.tab);
    if (route?.params?.cat) setCat(route.params.cat);
  }, [route?.params?.tab, route?.params?.cat, route?.params?.at]);
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [ackFor, setAckFor] = useState(null);
  const [ackReason, setAckReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [assigned, done] = await Promise.all([
        fetchTripsByStatus(['TRIP_ASSIGNED']),
        fetchTripsByStatus(DONE_STATUSES),
      ]);
      // Keep both categories: the Outward / Inward badges need both counts
      setRows([...assigned, ...done].map(toRow));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rows.filter(
      v =>
        v.movementCategory === CAT_MOVEMENT[cat] &&
        (!q ||
          [v.no, v.cu, v.material, v.tripNumber, v.driver].some(x =>
            String(x || '')
              .toLowerCase()
              .includes(q),
          )),
    );
    const assigned = list.filter(v => v.status === 'TRIP_ASSIGNED');
    return {
      waiting: assigned
        .filter(v => !v.loadingStartedAt)
        .sort((a, b) => a.ts - b.ts),
      loading: assigned
        .filter(v => v.loadingStartedAt)
        .sort((a, b) => a.ts - b.ts),
      done: list
        .filter(v => DONE_STATUSES.includes(v.status))
        .sort((a, b) => b.loadedAt - a.loadedAt),
    };
  }, [rows, search, cat]);

  const list = groups[tab] || [];
  // Inward: the factory step is unloading, not loading
  const isInwardCat = cat === 'Inward';

  // Dispatch: details / start / complete loading (full screen).
  // Transport Manager & others: separate view-only screen.
  const isDispatch = useSelector(s =>
    hasRole(s.user?.user || s.user?.profile, [ROLE.DISPATCH]),
  );
  const open = v =>
    navigation.navigate(isDispatch ? 'LoadingDetails' : 'TMLoadingView', {
      row: v,
    });

  const openAck = v => {
    setAckReason('');
    setAckFor(v);
  };

  const saveAck = async () => {
    if (ackReason.trim().length < 5)
      return toast('Enter a reason (min 5 characters)');
    if (submitting) return;
    setSubmitting(true);
    const res = await acknowledgeTripDelay({
      tripId: ackFor.id,
      delayReason: ackReason.trim(),
    });
    setSubmitting(false);
    if (!res.success)
      return toast(res.message || 'Could not acknowledge delay');
    toast(`Delay acknowledged – ${ackFor.no}`);
    setAckFor(null);
    load();
  };

  return (
    <SubShell
      navigation={navigation}
      title={cat === 'Outward' ? 'Material Loading' : 'Material Unloading'}
      rightIcon="refresh"
      onRightPress={load}
    >
      {/* Outward / Inward tabs – Outward first */}
      <View style={styles.seg}>
        {['Outward', 'Inward'].map(k => {
          const on = k === cat;
          const n = rows.filter(
            v =>
              v.movementCategory === CAT_MOVEMENT[k] &&
              v.status === 'TRIP_ASSIGNED',
          ).length;
          return (
            <TouchableOpacity
              key={k}
              activeOpacity={0.85}
              onPress={() => {
                setCat(k);
                setTab('waiting');
              }}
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

      {/* Tabs with counts */}
      <View style={styles.tabs}>
        {TABS.map(t => {
          const on = t.key === tab;
          return (
            <TouchableOpacity
              key={t.key}
              activeOpacity={0.85}
              onPress={() => setTab(t.key)}
              style={[styles.tab, on && styles.tabOn]}
            >
              <Text style={[styles.tabCount, on && { color: colors.white }]}>
                {groups[t.key].length}
              </Text>
              <View style={styles.tabLblRow}>
                <MaterialCommunityIcons
                  name={t.icon}
                  size={13}
                  color={on ? colors.white : colors.textSecondary}
                />
                <Text style={[styles.tabText, on && { color: colors.white }]}>
                  {isInwardCat && t.key === 'loading' ? 'Unloading' : t.label}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* <View style={styles.search}>
        <MaterialCommunityIcons
          name="magnify"
          size={20}
          color={colors.textMuted}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search vehicle, customer, material…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View> */}

      <SectionCard
        title={
          tab === 'waiting'
            ? cat === 'Outward'
              ? 'Waiting for loading'
              : 'Waiting for unloading'
            : tab === 'loading'
            ? cat === 'Outward'
              ? 'Loading in progress'
              : 'Unloading in progress'
            : 'Completed'
        }
        icon={
          tab === 'done'
            ? 'check-circle-outline'
            : tab === 'loading'
            ? 'progress-wrench'
            : 'clock-outline'
        }
        tone={tab === 'done' ? 'green' : tab === 'loading' ? 'purple' : 'gold'}
      >
        {loading ? (
          <ActivityIndicator
            color={colors.primary}
            style={{ paddingVertical: 24 }}
          />
        ) : list.length ? (
          list.map(v => {
            const late = tab !== 'done' && minsSince(v.ts, now) > SLA.loading;
            return (
              <View key={v.id} style={styles.row}>
                <TouchableOpacity activeOpacity={0.85} onPress={() => open(v)}>
                  <View style={styles.rowTop}>
                    <View style={styles.icon}>
                      <MaterialCommunityIcons
                        name="truck-outline"
                        size={20}
                        color={colors.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.no}>{v.no}</Text>
                      <Text style={styles.meta} numberOfLines={1}>
                        {v.cu || '-'} · {v.location || '-'}
                      </Text>
                    </View>
                    {tab === 'done' ? (
                      <Pill
                        label={getTripStatusLabel(v.status)}
                        tone={
                          v.status === 'LOADING_COMPLETE' ? 'gold' : 'green'
                        }
                      />
                    ) : (
                      <Pill label={v.tripNumber} tone="purple" />
                    )}
                  </View>
                  <View style={styles.matRow}>
                    <MaterialCommunityIcons
                      name="package-variant"
                      size={14}
                      color={colors.textSecondary}
                    />
                    <View style={styles.matContent}>
                      <Text style={styles.mat} numberOfLines={1}>
                        {(tab === 'done' && v.loadedMaterial) ||
                          v.material ||
                          'Material not set'}
                      </Text>
                      {v.qty !== '' ? (
                        <Text style={styles.qty} numberOfLines={1}>
                          {tab === 'done' ? `${v.loadedQty}/` : ''}
                          {v.qty} {v.unit || ''}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                  {tab === 'done' ? (
                    <Text style={styles.meta}>
                      {isInwardCat ? 'Unloaded' : 'Loaded'}{' '}
                      {v.loadedAt ? fmtTime(v.loadedAt) : '-'}
                    </Text>
                  ) : (
                    <SlaBar elapsed={minsSince(v.ts, now)} limit={SLA.loading} />
                  )}
                  {v.ack && tab !== 'done' ? (
                    <View style={styles.ackDone}>
                      <MaterialCommunityIcons
                        name="check-circle-outline"
                        size={14}
                        color={colors.success}
                      />
                      <Text style={styles.ackDoneText} numberOfLines={1}>
                        Delay acknowledged by {v.ack.by}
                      </Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
                {/* Outside the row button so tapping it never opens the trip */}
                {late && !v.ack ? (
                  <TouchableOpacity
                    style={styles.ackBtn}
                    activeOpacity={0.8}
                    onPress={() => openAck(v)}
                  >
                    <MaterialCommunityIcons
                      name="hand-okay"
                      size={15}
                      color={colors.white}
                    />
                    <Text style={styles.ackBtnText}>Acknowledge Delay</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            );
          })
        ) : (
          <EmptyState
            icon={tab === 'done' ? 'package-variant' : 'truck-check-outline'}
            text={
              tab === 'waiting'
                ? `No vehicle waiting for ${
                    isInwardCat ? 'unloading' : 'loading'
                  }`
                : tab === 'loading'
                ? `No active ${isInwardCat ? 'unloading' : 'loading'}`
                : 'Nothing completed yet'
            }
          />
        )}
      </SectionCard>

      {/* Shared delay acknowledgement – same action as Transport Manager */}
      <Sheet
        visible={!!ackFor}
        onClose={() => setAckFor(null)}
        title="Acknowledge Delay"
        subtitle={ackFor ? `${ackFor.no} · ${ackFor.cu || 'Loading'}` : ''}
      >
        <InfoNote icon="clock-alert-outline" tone="blue">
          Loading SLA exceeded. Record a reason so the Transport Manager is
          updated too.
        </InfoNote>
        <View style={{ height: 10 }} />
        <Field
          label="Reason / loading update"
          required
          value={ackReason}
          onChangeText={setAckReason}
          placeholder="e.g. Material short, waiting from supplier"
          multiline
        />
        <View style={{ height: 12 }} />
        <PrimaryButton
          label={submitting ? 'Please wait…' : 'Acknowledge Delay'}
          icon="check-circle-outline"
          onPress={saveAck}
          disabled={submitting}
        />
      </Sheet>
    </SubShell>
  );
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
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tab: {
    flex: 1,
    backgroundColor: colors.cardColor,
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  tabOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  tabCount: { fontSize: 20, fontWeight: '800', color: colors.TitleColor },
  tabLblRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tabText: { fontSize: 11.5, fontWeight: '700', color: colors.textSecondary },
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
  row: {
    backgroundColor: colors.cardColorLight,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  no: { fontSize: 15, fontWeight: '800', color: colors.TitleColor },
  meta: { fontSize: 11.5, color: colors.textSecondary, marginTop: 1 },
  matRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
    marginBottom: 8,
  },
  matContent: {
    flex: 1,
  },
  mat: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.SecondTitleColor,
  },
  qty: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.accent,
    marginTop: 2,
  },
  ackDone: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  ackDoneText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.success,
  },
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
});

export default MaterialLoadingScreen;
