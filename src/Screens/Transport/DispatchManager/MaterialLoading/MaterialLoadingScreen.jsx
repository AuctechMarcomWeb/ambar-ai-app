// Dispatch Manager – Material Loading
// Waiting → Start loading → Complete (actual qty) → goes to Accounts for bill
import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch } from 'react-redux';

import colors from '../../../../themes/colors';
import useWorkflow, { useNow } from '../../../../hooks/useWorkflow';
import {
  advanceVehicle,
  startLoading,
  updateVehicleDetails,
  acknowledgeDelay,
} from '../../../../redux/slice/workflowSlice';
import { FLOWS, ROLE, stageOf, minsSince, fmtDur, fmtTime, toast } from '../../../../utils/workflow';
import { SubShell } from '../../../../components/Workflow/Shells';
import { SectionCard, SlaBar, Pill, EmptyState, Sheet, Field, ChipSelect, PrimaryButton, GhostButton, InfoNote } from '../../../../components/Workflow/WorkflowUI';

const LOAD_SLA = FLOWS.Outward.sla[1];
const UNITS = ['KG', 'Ton', 'Bags', 'Pieces', 'Litres'];
const TABS = [
  { key: 'waiting', label: 'Waiting', icon: 'clock-outline' },
  { key: 'loading', label: 'Loading', icon: 'progress-wrench' },
  { key: 'done', label: 'Completed', icon: 'check-circle-outline' },
];

const MaterialLoadingScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { vehicles, userName } = useWorkflow();
  const now = useNow();
  const [tab, setTab] = useState('waiting');
  const [search, setSearch] = useState('');
  const [selId, setSelId] = useState(null);
  const [ackFor, setAckFor] = useState(null);
  const [ackReason, setAckReason] = useState('');
  const [form, setForm] = useState({ material: '', qty: '', remarks: '', photo: '' });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const [editing, setEditing] = useState(false);
  const [edit, setEdit] = useState({ material: '', qty: '', unit: 'KG', location: '', remarks: '' });
  const setE = (k, v) => setEdit(p => ({ ...p, [k]: v }));

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const out = vehicles.filter(
      v =>
        v.cat === 'Outward' &&
        v.st >= 1 &&
        (!q || [v.no, v.cu, v.material, v.as].some(x => String(x || '').toLowerCase().includes(q))),
    );
    return {
      waiting: out.filter(v => v.st === 1 && !v.loadingStartedAt).sort((a, b) => a.ts - b.ts),
      loading: out.filter(v => v.st === 1 && v.loadingStartedAt).sort((a, b) => a.ts - b.ts),
      done: out.filter(v => v.st >= 2).sort((a, b) => (b.loadedAt || 0) - (a.loadedAt || 0)),
    };
  }, [vehicles, search]);

  const sel = selId ? vehicles.find(v => v.id === selId) : null;
  const list = groups[tab];

  const open = v => {
    setForm({ material: v.loadedMaterial || v.material || '', qty: v.loadedQty || v.qty || '', remarks: '', photo: '' });
    setEditing(false);
    setSelId(v.id);
  };

  // Dispatch edits details given by Transport Manager (e.g. 500 KG → 300 KG)
  const startEdit = () => {
    setEdit({
      material: sel.material || '',
      qty: sel.qty || '',
      unit: sel.unit || 'KG',
      location: sel.location || '',
      remarks: sel.remarks || '',
    });
    setEditing(true);
  };

  const saveEdit = () => {
    if (!edit.material.trim()) return toast('Material cannot be empty');
    if (!(parseFloat(edit.qty) > 0)) return toast('Enter a valid quantity');
    dispatch(updateVehicleDetails({ id: sel.id, changes: edit, user: userName, by: 'Dispatch Manager' }));
    // keep the "actual loaded" form in sync with the new values
    setForm(p => ({ ...p, material: edit.material.trim(), qty: edit.qty.trim() }));
    setEditing(false);
    toast('Details updated – Transport Manager notified');
  };

  const onStart = () => {
    dispatch(startLoading({ id: sel.id, user: userName }));
    toast(`Loading started – ${sel.no}`);
    setTab('loading');
  };

  const openAck = v => {
    setAckReason('');
    setAckFor(v);
  };

  const saveAck = () => {
    if (!ackReason.trim()) return toast('Enter a reason for the delay');
    dispatch(
      acknowledgeDelay({
        id: ackFor.id,
        user: userName,
        role: ROLE.DM,
        reason: ackReason.trim(),
      }),
    );
    toast(`Delay acknowledged – ${ackFor.no}`);
    setAckFor(null);
  };

  const onComplete = () => {
    if (!form.material.trim()) return toast('Enter actual loaded material');
    if (!form.qty.trim()) return toast('Enter actual loaded quantity');
    dispatch(
      advanceVehicle({
        id: sel.id,
        user: userName,
        note: `${form.qty} ${sel.unit || ''} loaded`.trim(),
        extra: {
          loadedMaterial: form.material.trim(),
          loadedQty: form.qty.trim(),
          loadingRemarks: form.remarks.trim(),
          loadingPhoto: form.photo,
          loadedAt: Date.now(),
        },
      }),
    );
    toast('Loading complete – sent to Accounts');
    setSelId(null);
    setTab('done');
  };

  const pickPhoto = async () => {
    try {
      const { PermissionsAndroid } = require('react-native');
      const granted = await PermissionsAndroid.request('android.permission.CAMERA');
      if (granted !== 'granted') {
        toast('Camera permission denied');
        return;
      }

      const picker = require('react-native-image-picker');
      picker.launchCamera({ mediaType: 'photo', quality: 0.6 }, res => {
        const uri = res?.assets?.[0]?.uri;
        if (uri) set('photo', uri);
      });
    } catch (e) {
      toast('Camera not available');
    }
  };

  const shortBy = sel && form.qty && sel.qty && Number(form.qty) < Number(sel.qty);

  return (
    <SubShell navigation={navigation} title="Material Loading">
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
        {list.length ? (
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
                      {v.cu || '-'} · {v.location || v.dest}
                    </Text>
                  </View>
                  {tab === 'done' ? <Pill label={stageOf(v)} tone={v.st >= 3 ? 'green' : 'gold'} /> : <Pill label={v.as} tone="purple" />}
                </View>
                <View style={styles.matRow}>
                  <MaterialCommunityIcons name="package-variant" size={14} color={colors.textSecondary} />
                  <Text style={styles.mat} numberOfLines={1}>
                    {v.material || 'Material not set'}
                    {v.qty ? ` · ${tab === 'done' ? `${v.loadedQty || v.qty}/` : ''}${v.qty} ${v.unit || ''}` : ''}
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
      <Sheet visible={!!sel} onClose={() => setSelId(null)} title={sel?.no || ''} subtitle={sel ? `${sel.tr} · Driver ${sel.driver} · ${sel.co}` : ''}>
        {sel ? (
          <>
            {editing ? (
              <View style={styles.editBox}>
                <View style={styles.editHead}>
                  <MaterialCommunityIcons name="pencil-outline" size={16} color={colors.accent} />
                  <Text style={styles.editTitle}>Edit details (from Transport Manager)</Text>
                </View>
                <Field label="Material" required value={edit.material} onChangeText={v => setE('material', v)} />
                <Field
                  label="Quantity"
                  required
                  value={edit.qty}
                  onChangeText={v => setE('qty', v.replace(/[^0-9.]/g, ''))}
                  keyboardType="numeric"
                />
                {sel.qty && edit.qty && edit.qty !== sel.qty ? (
                  <Text style={styles.changeNote}>
                    {sel.qty} {sel.unit || ''} → {edit.qty} {edit.unit}
                  </Text>
                ) : null}
                <ChipSelect label="Unit" options={UNITS} value={edit.unit} onChange={v => setE('unit', v)} />
                <Field label="Delivery location" value={edit.location} onChangeText={v => setE('location', v)} />
                <Field label="Remarks / reason for change" value={edit.remarks} onChangeText={v => setE('remarks', v)} placeholder="e.g. Only 300 KG ready" />
                <View style={styles.editActions}>
                  <GhostButton label="Cancel" icon="close" onPress={() => setEditing(false)} style={{ flex: 1, justifyContent: 'center' }} />
                  <PrimaryButton small label="Save changes" icon="content-save-outline" onPress={saveEdit} style={{ flex: 1.4 }} />
                </View>
              </View>
            ) : (
              <>
            <View style={styles.details}>
                {[
                  ['account-outline', 'Customer', sel.cu],
                  ['map-marker-outline', 'Location', sel.location || sel.dest],
                  ['package-variant', 'Material', sel.material],
                  ['weight', 'Required', sel.qty ? `${sel.qty} ${sel.unit || ''}` : '-'],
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
                {sel.st === 1 ? (
                  <GhostButton label="Edit details" icon="pencil-outline" onPress={startEdit} style={styles.editBtn} />
                ) : null}
              </>
            )}

            {sel.st === 1 ? (
              <>
                <View style={{ height: 10 }} />
                <SlaBar elapsed={minsSince(sel.ts, now)} limit={LOAD_SLA} />
              </>
            ) : null}

            {/* Step 1: start */}
            {!editing && sel.st === 1 && !sel.loadingStartedAt ? (
              <>
                <View style={{ height: 12 }} />
                <PrimaryButton label="Start loading" icon="play-circle-outline" onPress={onStart} />
              </>
            ) : null}

            {/* Step 2: complete */}
            {!editing && sel.st === 1 && sel.loadingStartedAt ? (
              <>
                <Text style={styles.started}>
                  Loading started {fmtTime(sel.loadingStartedAt)} · {fmtDur(minsSince(sel.loadingStartedAt, now))} ago
                </Text>
                <Field label="Actual loaded material" required value={form.material} onChangeText={v => set('material', v)} />
                <Field
                  label={`Actual loaded quantity${sel.unit ? ` (${sel.unit})` : ''}`}
                  required
                  value={form.qty}
                  onChangeText={v => set('qty', v.replace(/[^0-9.]/g, ''))}
                  keyboardType="numeric"
                />
                {shortBy ? <Text style={styles.warn}>⚠ Less than required ({sel.qty}). Add a remark.</Text> : null}
                <Field label="Loading remarks" value={form.remarks} onChangeText={v => set('remarks', v)} placeholder="Optional" />
                <TouchableOpacity style={styles.photoBtn} onPress={pickPhoto}>
                  <MaterialCommunityIcons name={form.photo ? 'check-circle' : 'camera-outline'} size={18} color={colors.primary} />
                  <Text style={styles.photoText}>{form.photo ? 'Photo attached' : 'Loading photo (optional)'}</Text>
                </TouchableOpacity>
                {form.photo ? <Image source={{ uri: form.photo }} style={styles.preview} /> : null}
                <View style={{ height: 12 }} />
                <InfoNote icon="file-send-outline" tone="blue">
                  Accounts gets notified to enter bill & documents (30 min). Gate exit is allowed only after that.
                </InfoNote>
                <PrimaryButton label="Complete & send to Accounts" icon="check-circle-outline" onPress={onComplete} />
              </>
            ) : null}

            {/* Completed */}
            {sel.st >= 2 ? (
              <>
                <View style={{ height: 12 }} />
                <InfoNote icon="check-decagram-outline" tone="green">
                  Loaded {sel.loadedQty || '-'} {sel.unit || ''} {sel.loadedAt ? `at ${fmtTime(sel.loadedAt)}` : ''}. Now: {stageOf(sel)}.
                </InfoNote>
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
          Loading SLA cross ho gaya. Reason record karein taaki Transport Manager ko bhi update mil jaye.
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
        <PrimaryButton label="Acknowledge Delay" icon="check-circle-outline" onPress={saveAck} />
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
