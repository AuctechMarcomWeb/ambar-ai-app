// Dispatch Manager – Material Loading (real /trips API)
// TRIP_ASSIGNED (waiting) → start-loading (LOADING_STARTED log) → loading-complete → Accounts bill
import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, ActivityIndicator } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';

import colors from '../../../../themes/colors';
import { useNow } from '../../../../hooks/useWorkflow';
import { FLOWS, minsSince, fmtDur, fmtTime, toast } from '../../../../utils/workflow';
import { SubShell } from '../../../../components/Workflow/Shells';
import { SectionCard, SlaBar, Pill, EmptyState, Sheet, Field, ChipSelect, PrimaryButton, GhostButton, InfoNote } from '../../../../components/Workflow/WorkflowUI';
import { startTripLoading, completeTripLoading, acknowledgeTripDelay, updateDispatchDetails } from '../../../../api/trips';
import { getUnits } from '../../../../api/masters';
import { fetchTripsByStatus, tripTime } from '../../../../utils/tripDashboard';
import { getTripStatusLabel } from '../../../../utils/trip';
import {
  askForPhoto,
  uploadGatePhoto,
  tripVehicleNumber,
  tripDriverName,
  tripCompanyName,
  tripCustomerName,
} from '../../../../utils/gateTrip';

const LOAD_SLA = FLOWS.Outward.sla[1];
const DONE_STATUSES = ['LOADING_COMPLETE', 'BILL_GENERATED', 'GATE_OUT_COMPLETE'];
const TABS = [
  { key: 'waiting', label: 'Waiting', icon: 'clock-outline' },
  { key: 'loading', label: 'Loading', icon: 'progress-wrench' },
  { key: 'done', label: 'Completed', icon: 'check-circle-outline' },
];

const findLog = (trip, action) => (trip?.logs || []).find(l => l.action === action);

const toRow = trip => {
  const startLog = findLog(trip, 'LOADING_STARTED');
  const ackLog = [...(trip.logs || [])].reverse().find(l => l.action === 'ACKNOWLEDGE_DELAY');
  return {
    id: trip.id,
    trip,
    status: trip.status,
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
      ? { by: ackLog?.performer?.name || 'Manager', reason: trip.delayReason || '' }
      : null,
  };
};

const MaterialLoadingScreen = ({ navigation }) => {
  const now = useNow();
  const [tab, setTab] = useState('waiting');
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState([]);
  const [units, setUnits] = useState([]); // Unit master se – no default
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selId, setSelId] = useState(null);
  const [ackFor, setAckFor] = useState(null);
  const [ackReason, setAckReason] = useState('');
  const [form, setForm] = useState({ material: '', qty: '', unit: '', remarks: '', photo: '' });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const [editing, setEditing] = useState(false);
  const [edit, setEdit] = useState({ material: '', qty: '', unit: '', remarks: '' });
  const setE = (k, v) => setEdit(p => ({ ...p, [k]: v }));

  const load = useCallback(async () => {
    const [assigned, done, unitRes] = await Promise.all([
      fetchTripsByStatus(['TRIP_ASSIGNED']),
      fetchTripsByStatus(DONE_STATUSES),
      getUnits(),
    ]);
    setRows([...assigned, ...done].map(toRow));
    if (unitRes.success && Array.isArray(unitRes.data)) {
      setUnits(unitRes.data);
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rows.filter(
      v => !q || [v.no, v.cu, v.material, v.tripNumber, v.driver].some(x => String(x || '').toLowerCase().includes(q)),
    );
    const assigned = list.filter(v => v.status === 'TRIP_ASSIGNED');
    return {
      waiting: assigned.filter(v => !v.loadingStartedAt).sort((a, b) => a.ts - b.ts),
      loading: assigned.filter(v => v.loadingStartedAt).sort((a, b) => a.ts - b.ts),
      done: list.filter(v => DONE_STATUSES.includes(v.status)).sort((a, b) => b.loadedAt - a.loadedAt),
    };
  }, [rows, search]);

  const sel = selId ? rows.find(v => v.id === selId) : null;
  const list = groups[tab];

  const open = v => {
    setForm({
      material: v.loadedMaterial || v.material || '',
      qty: String(v.loadedQty || v.qty || ''),
      unit: v.unit || '',
      remarks: '',
      photo: '',
    });
    setEditing(false);
    setSelId(v.id);
  };

  // Dispatch edits details given by TM (e.g. 500 KG → 300 KG). Customer & location are locked.
  const startEdit = () => {
    setEdit({ material: sel.material || '', qty: String(sel.qty ?? ''), unit: sel.unit || '', remarks: '' });
    setEditing(true);
  };

  const saveEdit = async () => {
    if (submitting) return;
    const qty = parseFloat(edit.qty);
    if (!edit.material.trim()) return toast('Material cannot be empty');
    if (!(qty > 0)) return toast('Enter a valid quantity');
    if (!edit.unit) return toast('Select unit');

    const payload = { tripId: sel.id };
    if (edit.material.trim() !== (sel.material || '')) payload.materialDescription = edit.material.trim();
    if (qty !== Number(sel.qty)) payload.quantity = qty;
    if (edit.unit !== sel.unit) payload.unit = edit.unit;
    if (Object.keys(payload).length === 1) {
      setEditing(false);
      return toast('No changes');
    }
    if (edit.remarks.trim()) payload.remark = edit.remarks.trim();

    setSubmitting(true);
    const res = await updateDispatchDetails(payload);
    setSubmitting(false);
    if (!res.success) return toast(res.message || 'Could not update details');

    // keep the "actual loaded" form in sync with the new values
    setForm(p => ({ ...p, material: edit.material.trim(), qty: String(qty), unit: edit.unit }));
    setEditing(false);
    toast('Details updated – Transport Manager notified');
    load();
  };

  const onStart = async () => {
    if (submitting) return;
    setSubmitting(true);
    const res = await startTripLoading({ tripId: sel.id });
    setSubmitting(false);
    if (!res.success) return toast(res.message || 'Could not start loading');
    toast(`Loading started – ${sel.no}`);
    await load();
    setTab('loading');
  };

  const openAck = v => {
    setAckReason('');
    setAckFor(v);
  };

  const saveAck = async () => {
    if (ackReason.trim().length < 5) return toast('Enter a reason (min 5 characters)');
    if (submitting) return;
    setSubmitting(true);
    const res = await acknowledgeTripDelay({ tripId: ackFor.id, delayReason: ackReason.trim() });
    setSubmitting(false);
    if (!res.success) return toast(res.message || 'Could not acknowledge delay');
    toast(`Delay acknowledged – ${ackFor.no}`);
    setAckFor(null);
    load();
  };

  const onComplete = async () => {
    if (submitting) return;
    const qty = parseFloat(form.qty);
    if (!form.material.trim()) return toast('Enter actual loaded material');
    if (!(qty > 0)) return toast('Enter actual loaded quantity');
    if (!form.unit) return toast('Select unit');

    setSubmitting(true);
    try {
      // Photo is optional – upload only if attached
      let photoUrl = null;
      if (form.photo) {
        photoUrl = await uploadGatePhoto(form.photo);
        if (!photoUrl) return toast('Photo upload failed. Try again or remove photo.');
      }

      const res = await completeTripLoading({
        tripId: sel.id,
        actualMaterial: form.material.trim(),
        actualQuantity: qty,
        unit: form.unit,
        ...(photoUrl ? { loadingPhoto: photoUrl } : {}),
        ...(form.remarks.trim() ? { loadingRemark: form.remarks.trim() } : {}),
      });
      if (!res.success) return toast(res.message || 'Could not complete loading');

      toast('Loading complete – sent to Accounts');
      setSelId(null);
      await load();
      setTab('done');
    } finally {
      setSubmitting(false);
    }
  };

  const pickPhoto = async () => {
    const uri = await askForPhoto('Loading Photo');
    if (uri) set('photo', uri);
  };

  const unitOptions = sel?.unit && !units.includes(sel.unit) ? [sel.unit, ...units] : units;
  const shortBy = sel && form.qty && sel.qty && Number(form.qty) < Number(sel.qty);
  const changed =
    sel &&
    (form.material.trim() !== (sel.material || '') ||
      String(form.qty) !== String(sel.qty) ||
      form.unit !== sel.unit);

  return (
    <SubShell navigation={navigation} title="Material Loading" rightIcon="refresh" onRightPress={load}>
      {/* Tabs with counts */}
      <View style={styles.tabs}>
        {TABS.map(t => {
          const on = t.key === tab;
          return (
            <TouchableOpacity key={t.key} activeOpacity={0.85} onPress={() => setTab(t.key)} style={[styles.tab, on && styles.tabOn]}>
              <Text style={[styles.tabCount, on && { color: colors.white }]}>{groups[t.key].length}</Text>
              <View style={styles.tabLblRow}>
                <MaterialCommunityIcons name={t.icon} size={13} color={on ? colors.white : colors.textSecondary} />
                <Text style={[styles.tabText, on && { color: colors.white }]}>{t.label}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.search}>
        <MaterialCommunityIcons name="magnify" size={20} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search vehicle, customer, material…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <SectionCard
        title={tab === 'waiting' ? 'Waiting for loading' : tab === 'loading' ? 'Loading in progress' : 'Loading completed'}
        icon={TABS.find(t => t.key === tab).icon}
        tone={tab === 'done' ? 'green' : tab === 'loading' ? 'purple' : 'gold'}
      >
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ paddingVertical: 24 }} />
        ) : list.length ? (
          list.map(v => {
            const late = tab !== 'done' && minsSince(v.ts, now) > LOAD_SLA;
            return (
              <TouchableOpacity key={v.id} activeOpacity={0.85} onPress={() => open(v)} style={styles.row}>
                <View style={styles.rowTop}>
                  <View style={styles.icon}>
                    <MaterialCommunityIcons name="truck-outline" size={20} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.no}>{v.no}</Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {v.cu || '-'} · {v.location || '-'}
                    </Text>
                  </View>
                  {tab === 'done' ? (
                    <Pill label={getTripStatusLabel(v.status)} tone={v.status === 'LOADING_COMPLETE' ? 'gold' : 'green'} />
                  ) : (
                    <Pill label={v.tripNumber} tone="purple" />
                  )}
                </View>
                <View style={styles.matRow}>
                  <MaterialCommunityIcons name="package-variant" size={14} color={colors.textSecondary} />
                  <Text style={styles.mat} numberOfLines={1}>
                    {(tab === 'done' && v.loadedMaterial) || v.material || 'Material not set'}
                    {v.qty !== '' ? ` · ${tab === 'done' ? `${v.loadedQty}/` : ''}${v.qty} ${v.unit || ''}` : ''}
                  </Text>
                </View>
                {tab === 'done' ? (
                  <Text style={styles.meta}>Loaded {v.loadedAt ? fmtTime(v.loadedAt) : '-'}</Text>
                ) : (
                  <SlaBar elapsed={minsSince(v.ts, now)} limit={LOAD_SLA} />
                )}
                {v.ack && tab !== 'done' ? (
                  <View style={styles.ackDone}>
                    <MaterialCommunityIcons name="check-circle-outline" size={14} color={colors.success} />
                    <Text style={styles.ackDoneText} numberOfLines={1}>
                      Delay acknowledged by {v.ack.by}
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
                    <MaterialCommunityIcons name="hand-check-outline" size={15} color={colors.white} />
                    <Text style={styles.ackBtnText}>Acknowledge Delay</Text>
                  </TouchableOpacity>
                ) : null}
              </TouchableOpacity>
            );
          })
        ) : (
          <EmptyState
            icon={tab === 'done' ? 'package-variant' : 'truck-check-outline'}
            text={tab === 'waiting' ? 'No vehicle waiting for loading' : tab === 'loading' ? 'No active loading' : 'Nothing completed yet'}
          />
        )}
      </SectionCard>

      {/* Detail / action sheet */}
      <Sheet visible={!!sel} onClose={() => setSelId(null)} title={sel?.no || ''} subtitle={sel ? `${sel.tripNumber} · Driver ${sel.driver} · ${sel.co}` : ''}>
        {sel ? (
          <>
            {editing ? (
              <View style={styles.editBox}>
                <View style={styles.editHead}>
                  <MaterialCommunityIcons name="pencil-outline" size={16} color={colors.accent} />
                  <Text style={styles.editTitle}>Edit details (from Transport Manager)</Text>
                </View>
                {/* Locked fields */}
                {[
                  ['account-outline', 'Customer', sel.cu],
                  ['map-marker-outline', 'Location', sel.location],
                ].map(([ic, l, val]) => (
                  <View key={l} style={styles.lockRow}>
                    <MaterialCommunityIcons name={ic} size={15} color={colors.textMuted} />
                    <Text style={styles.dLbl}>{l}</Text>
                    <Text style={[styles.dVal, { color: colors.textSecondary }]} numberOfLines={1}>
                      {val || '-'}
                    </Text>
                    <MaterialCommunityIcons name="lock-outline" size={14} color={colors.textMuted} />
                  </View>
                ))}
                <Field label="Material" required value={edit.material} onChangeText={v => setE('material', v)} />
                <Field
                  label="Quantity"
                  required
                  value={edit.qty}
                  onChangeText={v => setE('qty', v.replace(/[^0-9.]/g, ''))}
                  keyboardType="numeric"
                />
                {sel.qty !== '' && edit.qty && Number(edit.qty) !== Number(sel.qty) ? (
                  <Text style={styles.changeNote}>
                    {sel.qty} {sel.unit || ''} → {edit.qty} {edit.unit}
                  </Text>
                ) : null}
                <ChipSelect label="Unit" required options={unitOptions} value={edit.unit} onChange={v => setE('unit', v)} />
                <Field label="Remarks / reason for change" value={edit.remarks} onChangeText={v => setE('remarks', v)} placeholder="e.g. Only 300 KG ready" />
                <View style={styles.editActions}>
                  <GhostButton label="Cancel" icon="close" onPress={() => setEditing(false)} style={{ flex: 1, justifyContent: 'center' }} />
                  <PrimaryButton
                    small
                    label={submitting ? 'Saving…' : 'Save changes'}
                    icon="content-save-outline"
                    onPress={saveEdit}
                    disabled={submitting}
                    style={{ flex: 1.4 }}
                  />
                </View>
              </View>
            ) : (
            <View style={styles.details}>
              {[
                ['account-outline', 'Customer', sel.cu],
                ['map-marker-outline', 'Location', sel.location],
                ['package-variant', 'Material', sel.material],
                ['weight', 'Required', sel.qty !== '' ? `${sel.qty} ${sel.unit || ''}` : '-'],
                ['account-tie-outline', 'Dispatch Mgr', sel.as],
                ['note-text-outline', 'Remarks', sel.remarks],
              ].map(([ic, l, val]) => (
                <View key={l} style={styles.dRow}>
                  <MaterialCommunityIcons name={ic} size={15} color={colors.textSecondary} />
                  <Text style={styles.dLbl}>{l}</Text>
                  <Text style={styles.dVal} numberOfLines={2}>
                    {val || '-'}
                  </Text>
                </View>
              ))}
            </View>
            )}

            {!editing && sel.status === 'TRIP_ASSIGNED' ? (
              <GhostButton label="Edit details" icon="pencil-outline" onPress={startEdit} style={styles.editBtn} />
            ) : null}

            {sel.status === 'TRIP_ASSIGNED' ? (
              <>
                <View style={{ height: 10 }} />
                <SlaBar elapsed={minsSince(sel.ts, now)} limit={LOAD_SLA} />
              </>
            ) : null}

            {/* Step 1: start */}
            {!editing && sel.status === 'TRIP_ASSIGNED' && !sel.loadingStartedAt ? (
              <>
                <View style={{ height: 12 }} />
                <PrimaryButton
                  label={submitting ? 'Please wait…' : 'Start loading'}
                  icon="play-circle-outline"
                  onPress={onStart}
                  disabled={submitting}
                />
              </>
            ) : null}

            {/* Step 2: complete (actual material / qty / unit can differ from TM's) */}
            {!editing && sel.status === 'TRIP_ASSIGNED' && sel.loadingStartedAt ? (
              <>
                <Text style={styles.started}>
                  Loading started {fmtTime(sel.loadingStartedAt)} · {fmtDur(minsSince(sel.loadingStartedAt, now))} ago
                </Text>
                <Field label="Actual loaded material" required value={form.material} onChangeText={v => set('material', v)} />
                <Field
                  label="Actual loaded quantity"
                  required
                  value={form.qty}
                  onChangeText={v => set('qty', v.replace(/[^0-9.]/g, ''))}
                  keyboardType="numeric"
                />
                <ChipSelect label="Unit" required options={unitOptions} value={form.unit} onChange={v => set('unit', v)} />
                {changed ? (
                  <Text style={styles.changeNote}>
                    TM: {sel.material || '-'} · {sel.qty} {sel.unit} → Actual: {form.material || '-'} · {form.qty || 0} {form.unit}
                  </Text>
                ) : null}
                {shortBy ? <Text style={styles.warn}>⚠ Less than required ({sel.qty}). Add a remark.</Text> : null}
                <Field label="Loading remarks" value={form.remarks} onChangeText={v => set('remarks', v)} placeholder="Optional" />
                <TouchableOpacity style={styles.photoBtn} onPress={pickPhoto}>
                  <MaterialCommunityIcons name={form.photo ? 'check-circle' : 'camera-outline'} size={18} color={colors.primary} />
                  <Text style={styles.photoText}>{form.photo ? 'Photo attached (tap to change)' : 'Loading photo (optional)'}</Text>
                </TouchableOpacity>
                {form.photo ? <Image source={{ uri: form.photo }} style={styles.preview} /> : null}
                <View style={{ height: 12 }} />
                <InfoNote icon="file-send-outline" tone="blue">
                  Accounts gets notified to enter bill & documents (30 min). Gate exit is allowed only after that.
                </InfoNote>
                <PrimaryButton
                  label={submitting ? 'Submitting…' : 'Complete & send to Accounts'}
                  icon="check-circle-outline"
                  onPress={onComplete}
                  disabled={submitting}
                />
              </>
            ) : null}

            {/* Completed */}
            {DONE_STATUSES.includes(sel.status) ? (
              <>
                <View style={{ height: 12 }} />
                <InfoNote icon="check-decagram-outline" tone="green">
                  Loaded {sel.loadedMaterial || '-'} · {sel.loadedQty || '-'} {sel.unit || ''} {sel.loadedAt ? `at ${fmtTime(sel.loadedAt)}` : ''}. Now: {getTripStatusLabel(sel.status)}.
                </InfoNote>
                {sel.loadingPhoto ? <Image source={{ uri: sel.loadingPhoto }} style={styles.preview} /> : null}
              </>
            ) : null}
          </>
        ) : null}
      </Sheet>

      {/* Shared delay acknowledgement – same action as Transport Manager */}
      <Sheet
        visible={!!ackFor}
        onClose={() => setAckFor(null)}
        title="Acknowledge Delay"
        subtitle={ackFor ? `${ackFor.no} · ${ackFor.cu || 'Loading'}` : ''}
      >
        <InfoNote icon="timer-alert-outline" tone="blue">
          Loading SLA exceeded. Record a reason so the Transport Manager is updated too.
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
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tab: { flex: 1, backgroundColor: colors.cardColor, borderRadius: 14, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: colors.neutral.border },
  tabOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  tabCount: { fontSize: 20, fontWeight: '800', color: colors.TitleColor },
  tabLblRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tabText: { fontSize: 11.5, fontWeight: '700', color: colors.textSecondary },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.cardColor, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 12, paddingHorizontal: 12, height: 50, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.textPrimary, paddingVertical: 0 },
  row: { backgroundColor: colors.cardColorLight, borderRadius: 14, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: colors.neutral.border },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.successBg, alignItems: 'center', justifyContent: 'center' },
  no: { fontSize: 15, fontWeight: '800', color: colors.TitleColor },
  meta: { fontSize: 11.5, color: colors.textSecondary, marginTop: 1 },
  matRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 8 },
  mat: { flex: 1, fontSize: 12.5, fontWeight: '700', color: colors.SecondTitleColor },
  details: { backgroundColor: colors.cardColorLight, borderRadius: 14, padding: 12, marginTop: 8, borderWidth: 1, borderColor: colors.neutral.border },
  dRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 },
  dLbl: { width: 92, fontSize: 12, color: colors.textSecondary },
  dVal: { flex: 1, fontSize: 13, fontWeight: '700', color: colors.TitleColor },
  editBtn: { alignSelf: 'flex-end', marginTop: 8 },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5, opacity: 0.8 },
  editBox: { backgroundColor: colors.primaryBg, borderRadius: 14, padding: 12, marginTop: 8 },
  editHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  editTitle: { fontSize: 13, fontWeight: '800', color: colors.accent },
  changeNote: { fontSize: 12, fontWeight: '800', color: colors.warning, marginTop: 6 },
  editActions: { flexDirection: 'row', gap: 8, marginTop: 14, alignItems: 'center' },
  started: { fontSize: 12, fontWeight: '700', color: colors.accent, marginTop: 10 },
  warn: { fontSize: 12, fontWeight: '700', color: colors.warning, marginTop: 6 },
  photoBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: colors.primaryLight },
  photoText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  ackDone: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  ackDoneText: { flex: 1, fontSize: 11.5, fontWeight: '700', color: colors.success },
  ackBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.warning, borderRadius: 10, paddingVertical: 9, marginTop: 8 },
  ackBtnText: { fontSize: 12.5, fontWeight: '800', color: colors.white },
  preview: { width: '100%', height: 140, borderRadius: 12, marginTop: 10 },
});

export default MaterialLoadingScreen;
