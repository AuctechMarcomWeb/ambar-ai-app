// Accounts – Billing & Invoice (real /trips API)
// OUTLOADING: LOADING_COMPLETE (invoice pending) → record invoice → BILL_GENERATED → Gate "Vehicle Exit"
// INLOADING: Dispatch marks unloading complete → BILL_GENERATED (ready for exit).
//   It shows here as pending until Accounts records the supplier invoice + photo.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../../../components/common/LinearGradient';
import { useFocusEffect } from '@react-navigation/native';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';
import { useNow } from '../../../../hooks/useWorkflow';
import {
  FLOWS,
  SLA,
  minsSince,
  fmtDur,
  fmtTime,
  toast,
} from '../../../../utils/workflow';
import { acknowledgeTripDelay } from '../../../../api/trips';
import {
  fetchTripsByStatus,
  fetchBillPendingTrips,
  isInwardInvoicePending,
  tripTime,
} from '../../../../utils/tripDashboard';
import {
  tripVehicleNumber,
  tripCompanyName,
  tripDriverName,
  tripPartyName,
} from '../../../../utils/gateTrip';

import { useModalKeyboard } from '../../../../hooks/useKeyboardHeight';

const CAT_MOVEMENT = { Outward: 'OUTLOADING', Inward: 'INLOADING' };
const DONE_STATUSES = ['BILL_GENERATED', 'GATE_OUT_COMPLETE'];
const TABS = [
  { key: 'pending', label: 'Invoice Pending', icon: 'file-clock-outline' },
  { key: 'done', label: 'Sent to Gate', icon: 'file-check-outline' },
];
const CATEGORY_TABS = [
  { key: 'Outward', label: 'Outward', icon: 'truck-delivery-outline' },
  { key: 'Inward', label: 'Inward', icon: 'package-down' },
];

const toRow = trip => {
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
    co: tripCompanyName(trip),
    cu: tripPartyName(trip), // Uses vendor for INLOADING, customer for OUTLOADING
    driver: tripDriverName(trip),
    location: trip.deliveryLocation || '',
    material: trip.actualMaterial || trip.materialDescription || '',
    loadedQty: trip.actualQuantity ?? trip.quantity ?? '',
    unit: trip.unit || '',
    as: trip.dispatchManager?.name || '-',
    loadedAt: tripTime(trip.loadingAt),
    ts: tripTime(trip.loadingAt || trip.updatedAt),
    loadingPhoto: trip.loadingPhoto || '',
    loadingPhotos: trip.loadingPhotos?.length
      ? trip.loadingPhotos
      : trip.loadingPhoto
      ? [trip.loadingPhoto]
      : [],
    invoice: trip.billNumber || '',
    invoices: trip.billNumbers?.length
      ? trip.billNumbers
      : String(trip.billNumber || '')
          .split(',')
          .map(x => x.trim())
          .filter(Boolean),
    billPhoto: trip.billPhoto || '',
    billRemark: trip.billRemark || '',
    invoiceAt: tripTime(trip.billGeneratedAt),
    billBy: trip.billGeneratedByUser?.name || '',
    // Add vendor/supplier for INLOADING trips
    vendor: trip.vendor || null,
    // Delay ack only counts once loading is complete (TM/DM acks happen earlier)
    ack:
      trip.delayAcknowledgedAt &&
      ackLog &&
      tripTime(ackLog.performedAt) >= tripTime(trip.loadingAt)
        ? {
            by: ackLog.performer?.name || 'Accounts',
            reason: trip.delayReason || '',
          }
        : null,
  };
};

const BillingInvoiceScreen = ({ navigation, route }) => {
  // Modals: scroll inside + stay above the keyboard
  const modalKb = useModalKeyboard(0.86);
  const now = useNow();
  const [cat, setCat] = useState(route?.params?.cat || 'Outward');
  const [tab, setTab] = useState(route?.params?.tab || 'pending');
  // Tab can be set by Record Invoice on return (`at` re-triggers same tab)
  useEffect(() => {
    if (route?.params?.tab) setTab(route.params.tab);
    if (route?.params?.cat) setCat(route.params.cat);
  }, [route?.params?.tab, route?.params?.cat, route?.params?.at]);
  const [searchText, setSearchText] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [ackFor, setAckFor] = useState(null);
  const [ackReason, setAckReason] = useState('');

  const load = useCallback(async () => {
    // Pending = outward LOADING_COMPLETE + inward trips without an invoice
    const [pendingTrips, doneTrips] = await Promise.all([
      fetchBillPendingTrips(),
      fetchTripsByStatus(DONE_STATUSES),
    ]);
    const allTrips = [...pendingTrips, ...doneTrips];
    // Deduplicate by id
    const uniqueTrips = Array.from(
      new Map(allTrips.map(t => [t.id, t])).values()
    );
    setRows(uniqueTrips.map(toRow));
    setLoading(false);
  }, []);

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

  const { pending, done } = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const list = rows
      .filter(
        v =>
          v.movementCategory === CAT_MOVEMENT[cat] &&
          (!q ||
            [v.no, v.cu, v.material, v.invoice, v.tripNumber].some(x =>
              String(x || '')
                .toLowerCase()
                .includes(q),
            )),
      );
    return {
      pending: list
        .filter(
          v => v.status === 'LOADING_COMPLETE' || isInwardInvoicePending(v.trip),
        )
        .sort((a, b) => a.ts - b.ts),
      done: list
        .filter(
          v => DONE_STATUSES.includes(v.status) && !isInwardInvoicePending(v.trip),
        )
        .sort((a, b) => b.invoiceAt - a.invoiceAt),
    };
  }, [rows, searchText, cat]);

  const list = tab === 'pending' ? pending : done;
  // Invoice form / details is a full screen
  const openInvoice = v => navigation.navigate('RecordInvoice', { row: v });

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
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />
        <BackHeader navigation={navigation} title="Billing & Invoice" />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
            />
          }
        >
          {/* Category tabs – Outward / Inward */}
          <View style={styles.categoryTabsRow}>
            {CATEGORY_TABS.map(k => {
              const on = k.key === cat;
              // Badge = invoices still pending in that category (both tabs always)
              const n = rows.filter(
                v =>
                  v.movementCategory === CAT_MOVEMENT[k.key] &&
                  (v.status === 'LOADING_COMPLETE' ||
                    isInwardInvoicePending(v.trip)),
              ).length;
              return (
                <TouchableOpacity
                  key={k.key}
                  activeOpacity={0.85}
                  onPress={() => {
                    setCat(k.key);
                    setTab('pending');
                  }}
                  style={[styles.categoryTabBtn, on && styles.categoryTabOn]}
                >
                  <MaterialCommunityIcons
                    name={FLOWS[k.key].icon}
                    size={17}
                    color={on ? colors.white : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.categoryTabText,
                      on && { color: colors.white },
                    ]}
                  >
                    {k.label}
                  </Text>
                  {n ? (
                    <View style={styles.badgeDot}>
                      <Text style={styles.badgeDotText}>{n}</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Search */}
          {/* <View style={styles.searchSection}>
            <View style={styles.searchCard}>
              <MaterialCommunityIcons
                name="magnify"
                size={20}
                color={colors.textMuted}
                style={styles.searchIcon}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search vehicle, customer or invoice..."
                placeholderTextColor={colors.placeHolderColor}
                selectionColor={colors.cursorColor}
                value={searchText}
                onChangeText={setSearchText}
                autoCapitalize="characters"
              />
              {searchText.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchText('')}
                  style={styles.clearBtn}
                >
                  <MaterialCommunityIcons
                    name="close-circle"
                    size={18}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View> */}

          {/* Tabs */}
          <View style={styles.tabsSection}>
            {TABS.map(t => {
              const active = tab === t.key;
              const count = t.key === 'pending' ? pending.length : done.length;
              return (
                <TouchableOpacity
                  key={t.key}
                  activeOpacity={0.85}
                  onPress={() => setTab(t.key)}
                  style={styles.tabBtn}
                >
                  {active ? (
                    <LinearGradient
                      colors={colors.gradients.purple}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.tabInner}
                    >
                      <MaterialCommunityIcons
                        name={t.icon}
                        size={18}
                        color={colors.textInverse}
                      />
                      <Text style={styles.tabTextActive}>
                        {t.label} ({count})
                      </Text>
                    </LinearGradient>
                  ) : (
                    <View style={styles.tabInner}>
                      <MaterialCommunityIcons
                        name={t.icon}
                        size={18}
                        color={colors.textSecondary}
                      />
                      <Text style={styles.tabText}>
                        {t.label} ({count})
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* List */}
          <View style={styles.listSection}>
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>
                {tab === 'pending'
                  ? 'Loaded – Invoice Pending'
                  : 'Sent to Gate'}
              </Text>
              <Text style={styles.listSubtitle}>{list.length} vehicle(s)</Text>
            </View>

            {loading ? (
              <ActivityIndicator
                color={colors.primary}
                style={{ paddingVertical: 40 }}
              />
            ) : list.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialCommunityIcons
                  name={
                    tab === 'pending'
                      ? 'file-document-outline'
                      : 'file-check-outline'
                  }
                  size={48}
                  color={colors.textMuted}
                  style={styles.emptyIcon}
                />
                <Text style={styles.emptyTitle}>
                  {tab === 'pending'
                    ? 'No pending invoices'
                    : 'No invoices recorded yet'}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {tab === 'pending'
                    ? cat === 'Inward'
                      ? 'Inward vehicles appear here after unloading, to add the invoice.'
                      : 'Vehicles appear here after Dispatch completes loading.'
                    : 'Recorded invoices show here.'}
                </Text>
              </View>
            ) : (
              list.map(v => {
                const m = minsSince(v.ts, now);
                const late = tab === 'pending' && m > SLA.billing;
                const exited = v.status === 'GATE_OUT_COMPLETE';
                return (
                  <TouchableOpacity
                    key={v.id}
                    activeOpacity={0.85}
                    onPress={() => openInvoice(v)}
                    style={styles.vehicleItem}
                  >
                    <View style={styles.vehicleLeft}>
                      <Text style={styles.vehicleNumber}>{v.no}</Text>
                      <Text style={styles.vehicleType}>
                        {v.material || 'Material'} • {v.co}
                      </Text>
                      <Text style={styles.vehicleDriver}>
                        {v.movementCategory === 'INLOADING' ? 'Supplier' : 'Customer'}:{' '}
                        {v.cu || '-'}
                      </Text>
                      {tab === 'pending' ? (
                        <Text
                          style={[
                            styles.vehicleMeta,
                            late && { color: colors.danger },
                          ]}
                        >
                          {v.movementCategory === 'INLOADING' ? 'Unloaded' : 'Loaded'}{' '}
                          {v.loadedQty || '-'} {v.unit || ''} • Waiting{' '}
                          {fmtDur(m)}
                        </Text>
                      ) : (
                        <Text style={styles.vehicleMeta}>
                          {v.invoice || '-'} •{' '}
                          {v.invoiceAt ? fmtTime(v.invoiceAt) : '-'}
                        </Text>
                      )}
                      {v.ack && tab === 'pending' ? (
                        <Text style={styles.ackDone} numberOfLines={1}>
                          Delay acknowledged by {v.ack.by}
                        </Text>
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
                            size={14}
                            color={colors.white}
                          />
                          <Text style={styles.ackBtnText}>
                            Acknowledge Delay
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    <View style={styles.vehicleRight}>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor:
                              tab === 'done'
                                ? exited
                                  ? colors.success
                                  : colors.info
                                : v.ack
                                ? colors.success
                                : late
                                ? colors.danger
                                : colors.warning,
                          },
                        ]}
                      >
                        <Text style={styles.statusText}>
                          {tab === 'done'
                            ? exited
                              ? 'Exited'
                              : 'At Gate'
                            : v.ack
                            ? 'Acked'
                            : late
                            ? 'Late'
                            : 'Pending'}
                        </Text>
                      </View>
                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={20}
                        color={colors.textMuted}
                        style={styles.rightIcon}
                      />
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </ScrollView>
      </View>

      {/* Shared delay acknowledgement – same action as TM & DM */}
      <Modal
        visible={!!ackFor}
        animationType="slide"
        transparent
        onRequestClose={() => setAckFor(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View
            style={[styles.modalContainer, { maxHeight: modalKb.maxHeight }]}
          >
            <TouchableOpacity
              onPress={() => setAckFor(null)}
              style={styles.modalClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialCommunityIcons
                name="close"
                size={22}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalContent}
            >
              <MaterialCommunityIcons
                name="clock-alert-outline"
                size={42}
                color={colors.warning}
                style={styles.modalIcon}
              />
              <Text style={styles.modalTitle}>Acknowledge Delay</Text>
              <Text style={styles.modalSubtitle}>{ackFor?.no}</Text>
              <Text style={styles.ackNote}>
                Invoice clearance SLA ({SLA.billing} min) exceeded. Record a reason
                so the Transport Manager is updated too.
              </Text>
              <View style={styles.modalForm}>
                <Text style={styles.fieldLabel}>Reason / billing update *</Text>
                <View style={styles.inputRow}>
                  <MaterialCommunityIcons
                    name="note-text-outline"
                    size={18}
                    color={colors.textSecondary}
                  />
                  <TextInput
                    style={styles.modalInput}
                    value={ackReason}
                    onChangeText={setAckReason}
                    placeholder="e.g. Pending document from customer"
                    placeholderTextColor={colors.placeHolderColor}
                    multiline
                  />
                </View>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={saveAck}
                  style={styles.confirmBtn}
                  disabled={submitting}
                >
                  <LinearGradient
                    colors={colors.gradients.green}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.confirmGradient}
                  >
                    <MaterialCommunityIcons
                      name="check-circle-outline"
                      size={20}
                      color={colors.textInverse}
                    />
                    <Text style={styles.confirmText}>
                      {submitting ? 'Please wait…' : 'Acknowledge Delay'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 28 },
  categoryTabsRow: {
    flexDirection: 'row',
    backgroundColor: colors.cardColor,
    borderRadius: 14,
    padding: 4,
    marginBottom: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  categoryTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
  },
  categoryTabOn: { backgroundColor: colors.accent },
  categoryTabText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: colors.textSecondary,
  },
  badgeDot: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDotText: { fontSize: 10, fontWeight: '800', color: colors.white },
  searchSection: { marginBottom: 12 },
  searchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  searchIcon: { marginRight: 10 },
  searchInput: {
    flex: 1,
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  clearBtn: { padding: 4, marginLeft: 6 },
  tabsSection: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  tabBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  tabInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  tabText: {
    fontSize: 12.5,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tabTextActive: {
    fontSize: 12.5,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '700',
    color: colors.textInverse,
  },
  listSection: { marginBottom: 16 },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  listTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold,
    fontWeight: '800',
    color: colors.TitleColor,
  },
  listSubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.primary,
  },
  vehicleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  vehicleLeft: { flex: 1, marginRight: 12 },
  vehicleNumber: {
    fontSize: FontSize?.md || 16,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  vehicleType: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
    marginTop: 2,
  },
  vehicleDriver: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
    marginTop: 2,
  },
  vehicleMeta: {
    fontSize: 11.5,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.SecondTitleColor,
    marginTop: 3,
  },
  vehicleRight: { alignItems: 'flex-end' },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignItems: 'center',
  },
  statusText: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.textInverse,
  },
  rightIcon: { marginTop: 6 },
  ackDone: {
    fontSize: 11.5,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '700',
    color: colors.success,
    marginTop: 4,
  },
  ackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: colors.warning,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
    marginTop: 7,
  },
  ackBtnText: {
    fontSize: 11.5,
    fontFamily: FontFamily?.bold,
    fontWeight: '800',
    color: colors.white,
  },
  ackNote: {
    fontSize: 12.5,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 8,
    marginBottom: 12,
  },
  emptyState: { alignItems: 'center', paddingVertical: 56 },
  emptyIcon: { marginBottom: 12 },
  emptyTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.TitleColor,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 32,
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '88%',
    backgroundColor: colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 10,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  modalClose: { position: 'absolute', top: 12, right: 12, zIndex: 10 },
  modalContent: { padding: 20, alignItems: 'center' },
  modalIcon: { marginBottom: 8 },
  modalTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold,
    fontWeight: '800',
    color: colors.TitleColor,
    marginBottom: 2,
  },
  modalSubtitle: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 14,
  },
  modalForm: { width: '100%' },
  fieldLabel: {
    fontSize: 12,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '700',
    color: colors.SecondTitleColor,
    marginBottom: 6,
    marginTop: 4,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColorLight,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 48,
    gap: 8,
    marginBottom: 8,
  },
  modalInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  confirmBtn: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 14,
  },
  confirmGradient: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  confirmText: {
    fontSize: 15,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.textInverse,
  },
});

export default BillingInvoiceScreen;
