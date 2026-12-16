// Accounts – Billing & Invoice (real /trips API)
// LOADING_COMPLETE (invoice pending) → record invoice → BILL_GENERATED → Gate "Vehicle Exit"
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
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';
import { useNow } from '../../../../hooks/useWorkflow';
import {
  FLOWS,
  minsSince,
  fmtDur,
  fmtTime,
  toast,
} from '../../../../utils/workflow';
import { generateTripBill, acknowledgeTripDelay } from '../../../../api/trips';
import { fetchTripsByStatus, tripTime } from '../../../../utils/tripDashboard';
import {
  askForPhoto,
  uploadGatePhoto,
  tripVehicleNumber,
  tripCompanyName,
  tripCustomerName,
  tripDriverName,
} from '../../../../utils/gateTrip';

import { useModalKeyboard } from '../../../../hooks/useKeyboardHeight';
const BILL_SLA = FLOWS.Outward.sla[2]; // 30 min
const DONE_STATUSES = ['BILL_GENERATED', 'GATE_OUT_COMPLETE'];
const TABS = [
  { key: 'pending', label: 'Invoice Pending', icon: 'file-clock-outline' },
  { key: 'done', label: 'Sent to Gate', icon: 'file-check-outline' },
];

const toRow = trip => {
  const ackLog = [...(trip.logs || [])]
    .reverse()
    .find(l => l.action === 'ACKNOWLEDGE_DELAY');
  return {
    id: trip.id,
    status: trip.status,
    no: tripVehicleNumber(trip),
    tripNumber: trip.tripNumber || '-',
    co: tripCompanyName(trip),
    cu: tripCustomerName(trip),
    driver: tripDriverName(trip),
    location: trip.deliveryLocation || '',
    material: trip.actualMaterial || trip.materialDescription || '',
    loadedQty: trip.actualQuantity ?? trip.quantity ?? '',
    unit: trip.unit || '',
    as: trip.dispatchManager?.name || '-',
    loadedAt: tripTime(trip.loadingAt),
    ts: tripTime(trip.loadingAt || trip.updatedAt),
    loadingPhoto: trip.loadingPhoto || '',
    invoice: trip.billNumber || '',
    billPhoto: trip.billPhoto || '',
    billRemark: trip.billRemark || '',
    invoiceAt: tripTime(trip.billGeneratedAt),
    billBy: trip.billGeneratedByUser?.name || '',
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
  const [tab, setTab] = useState(route?.params?.tab || 'pending');
  useEffect(() => {
    if (route?.params?.tab) setTab(route.params.tab);
  }, [route?.params?.tab]);
  const [searchText, setSearchText] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selId, setSelId] = useState(null);
  const [ackFor, setAckFor] = useState(null);
  const [ackReason, setAckReason] = useState('');
  const [form, setForm] = useState({ billNumber: '', photo: '', remark: '' });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const load = useCallback(async () => {
    const [pendingTrips, doneTrips] = await Promise.all([
      fetchTripsByStatus(['LOADING_COMPLETE']),
      fetchTripsByStatus(DONE_STATUSES),
    ]);
    setRows([...pendingTrips, ...doneTrips].map(toRow));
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
    const list = rows.filter(
      v =>
        !q ||
        [v.no, v.cu, v.material, v.invoice, v.tripNumber].some(x =>
          String(x || '')
            .toLowerCase()
            .includes(q),
        ),
    );
    return {
      pending: list
        .filter(v => v.status === 'LOADING_COMPLETE')
        .sort((a, b) => a.ts - b.ts),
      done: list
        .filter(v => DONE_STATUSES.includes(v.status))
        .sort((a, b) => b.invoiceAt - a.invoiceAt),
    };
  }, [rows, searchText]);

  const list = tab === 'pending' ? pending : done;
  const sel = selId ? rows.find(v => v.id === selId) : null;
  const isPending = sel?.status === 'LOADING_COMPLETE';

  const openModal = v => {
    setForm({ billNumber: v.invoice || '', photo: '', remark: '' });
    setSelId(v.id);
  };

  const pickPhoto = async () => {
    const uri = await askForPhoto('Invoice Photo');
    if (uri) set('photo', uri);
  };

  const saveInvoice = async () => {
    if (submitting) return;
    if (!form.billNumber.trim()) return toast('Enter invoice number');
    if (!form.photo) return toast('Invoice photo is required');

    setSubmitting(true);
    try {
      const photoUrl = await uploadGatePhoto(form.photo);
      if (!photoUrl) return toast('Photo upload failed. Try again.');

      const res = await generateTripBill({
        tripId: sel.id,
        billNumber: form.billNumber.trim(),
        billPhoto: photoUrl,
        ...(form.remark.trim() ? { billRemark: form.remark.trim() } : {}),
      });
      if (!res.success) return toast(res.message || 'Could not save invoice');

      toast(`Invoice ${form.billNumber.trim()} saved – ${sel.no} sent to Gate`);
      setSelId(null);
      await load();
      setTab('done');
    } finally {
      setSubmitting(false);
    }
  };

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
          {/* Search */}
          <View style={styles.searchSection}>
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
          </View>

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
                    ? 'Vehicles appear here after Dispatch completes loading.'
                    : 'Recorded invoices show here.'}
                </Text>
              </View>
            ) : (
              list.map(v => {
                const m = minsSince(v.ts, now);
                const late = tab === 'pending' && m > BILL_SLA;
                const exited = v.status === 'GATE_OUT_COMPLETE';
                return (
                  <TouchableOpacity
                    key={v.id}
                    activeOpacity={0.85}
                    onPress={() => openModal(v)}
                    style={styles.vehicleItem}
                  >
                    <View style={styles.vehicleLeft}>
                      <Text style={styles.vehicleNumber}>{v.no}</Text>
                      <Text style={styles.vehicleType}>
                        {v.material || 'Material'} • {v.co}
                      </Text>
                      <Text style={styles.vehicleDriver}>
                        Customer: {v.cu || '-'}
                      </Text>
                      {tab === 'pending' ? (
                        <Text
                          style={[
                            styles.vehicleMeta,
                            late && { color: colors.danger },
                          ]}
                        >
                          Loaded {v.loadedQty || '-'} {v.unit || ''} • Waiting{' '}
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

      {/* Invoice Modal */}
      <Modal
        visible={!!sel}
        animationType="slide"
        transparent
        onRequestClose={() => setSelId(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View
            style={[styles.modalContainer, { maxHeight: modalKb.maxHeight }]}
          >
            <TouchableOpacity
              onPress={() => setSelId(null)}
              style={styles.modalClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialCommunityIcons
                name="close"
                size={22}
                color={colors.textSecondary}
              />
            </TouchableOpacity>

            {sel ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.modalContent}
              >
                <MaterialCommunityIcons
                  name={
                    isPending
                      ? 'file-document-edit-outline'
                      : 'file-check-outline'
                  }
                  size={44}
                  color={colors.primary}
                  style={styles.modalIcon}
                />
                <Text style={styles.modalTitle}>
                  {isPending ? 'Record Invoice' : 'Invoice Details'}
                </Text>
                <Text style={styles.modalSubtitle}>
                  {sel.no} · {sel.tripNumber}
                </Text>

                <View style={styles.detailBox}>
                  {[
                    ['Customer', sel.cu],
                    ['Location', sel.location],
                    ['Material', sel.material],
                    ['Loaded Qty', `${sel.loadedQty || '-'} ${sel.unit || ''}`],
                    ['Dispatch Mgr', sel.as],
                    ['Loaded at', sel.loadedAt ? fmtTime(sel.loadedAt) : '-'],
                  ].map(([l, val]) => (
                    <View key={l} style={styles.detailRow}>
                      <Text style={styles.detailLabel}>{l}</Text>
                      <Text style={styles.detailValue} numberOfLines={1}>
                        {val || '-'}
                      </Text>
                    </View>
                  ))}
                </View>

                {isPending ? (
                  <View style={styles.modalForm}>
                    <Text style={styles.fieldLabel}>Invoice number *</Text>
                    <View style={styles.inputRow}>
                      <MaterialCommunityIcons
                        name="file-document-outline"
                        size={18}
                        color={colors.textSecondary}
                      />
                      <TextInput
                        style={styles.modalInput}
                        placeholder="e.g. INV-2026-0012"
                        placeholderTextColor={colors.placeHolderColor}
                        value={form.billNumber}
                        onChangeText={v => set('billNumber', v)}
                        autoCapitalize="characters"
                      />
                    </View>

                    <Text style={styles.fieldLabel}>Invoice photo *</Text>
                    <TouchableOpacity
                      style={styles.photoBtn}
                      onPress={pickPhoto}
                      activeOpacity={0.85}
                    >
                      <MaterialCommunityIcons
                        name={form.photo ? 'check-circle' : 'camera-outline'}
                        size={18}
                        color={colors.primary}
                      />
                      <Text style={styles.photoText}>
                        {form.photo
                          ? 'Photo attached (tap to change)'
                          : 'Capture / select invoice photo'}
                      </Text>
                    </TouchableOpacity>
                    {form.photo ? (
                      <Image
                        source={{ uri: form.photo }}
                        style={styles.preview}
                      />
                    ) : null}

                    <Text style={styles.fieldLabel}>Remark</Text>
                    <View style={styles.inputRow}>
                      <MaterialCommunityIcons
                        name="note-text-outline"
                        size={18}
                        color={colors.textSecondary}
                      />
                      <TextInput
                        style={styles.modalInput}
                        placeholder="Optional (e-way bill no., notes)"
                        placeholderTextColor={colors.placeHolderColor}
                        value={form.remark}
                        onChangeText={v => set('remark', v)}
                      />
                    </View>

                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={saveInvoice}
                      style={styles.confirmBtn}
                      disabled={submitting}
                    >
                      <LinearGradient
                        colors={colors.gradients.green}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.confirmGradient}
                      >
                        {submitting ? (
                          <ActivityIndicator color={colors.textInverse} />
                        ) : (
                          <MaterialCommunityIcons
                            name="file-send-outline"
                            size={20}
                            color={colors.textInverse}
                          />
                        )}
                        <Text style={styles.confirmText}>
                          {submitting
                            ? 'Submitting…'
                            : 'Save Invoice & Send to Gate'}
                        </Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.invoiceBox}>
                    <Text style={styles.invoiceAmt}>{sel.invoice || '-'}</Text>
                    {sel.billRemark ? (
                      <Text style={styles.invoiceMeta}>{sel.billRemark}</Text>
                    ) : null}
                    <Text style={styles.invoiceMeta}>
                      Recorded {sel.invoiceAt ? fmtTime(sel.invoiceAt) : '-'}
                      {sel.billBy ? ` by ${sel.billBy}` : ''} •{' '}
                      {sel.status === 'GATE_OUT_COMPLETE'
                        ? 'Vehicle exited'
                        : 'Waiting at Gate for exit'}
                    </Text>
                    {sel.billPhoto ? (
                      <Image
                        source={{ uri: sel.billPhoto }}
                        style={styles.preview}
                      />
                    ) : null}
                  </View>
                )}
              </ScrollView>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>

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
                Invoice clearance SLA ({BILL_SLA} min) exceeded. Record a reason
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
  searchSection: { marginBottom: 12, marginTop: 12 },
  searchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 54,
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
  detailBox: {
    width: '100%',
    backgroundColor: colors.cardColorLight,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  detailRow: { flexDirection: 'row', paddingVertical: 3 },
  detailLabel: {
    width: 100,
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  detailValue: {
    flex: 1,
    fontSize: 13.5,
    color: colors.textPrimary,
    fontWeight: '700',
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
    height: 46,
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
  totalBox: {
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    padding: 12,
    marginTop: 4,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  totalLbl: { fontSize: 12.5, color: colors.textSecondary, fontWeight: '600' },
  totalVal: { fontSize: 13, color: colors.textPrimary, fontWeight: '700' },
  grandRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(30,158,58,0.25)',
    marginTop: 6,
    paddingTop: 6,
  },
  grandLbl: { fontSize: 15, fontWeight: '800', color: colors.TitleColor },
  grandVal: { fontSize: 17, fontWeight: '800', color: colors.primary },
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
  invoiceBox: {
    width: '100%',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    padding: 14,
  },
  invoiceNo: { fontSize: 14, fontWeight: '800', color: colors.TitleColor },
  invoiceAmt: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.primary,
    marginVertical: 4,
  },
  invoiceMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    marginBottom: 8,
  },
  photoText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  preview: {
    width: '100%',
    height: 150,
    borderRadius: 10,
    marginTop: 6,
    marginBottom: 8,
  },
});

export default BillingInvoiceScreen;
