// Transport Manager – assign gate-reported vehicles
// Outward → customer + Dispatch Manager + material | Inward → Unloading Manager + material
import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch } from 'react-redux';

import colors from '../../../../themes/colors';
import useWorkflow, { useNow } from '../../../../hooks/useWorkflow';
import {
  advanceVehicle,
  acknowledgeDelay,
} from '../../../../redux/slice/workflowSlice';
import { ROLE, CUSTOMERS, STAFF, FLOWS, stageOf, isOpen, minsSince, fmtTime, toast } from '../../../../utils/workflow';
import { SubShell } from '../../../../components/Workflow/Shells';
import { SectionCard, SlaBar, Pill, EmptyState, Sheet, Field, ChipSelect, PrimaryButton, InfoNote } from '../../../../components/Workflow/WorkflowUI';

const UNITS = ['KG', 'Ton', 'Bags', 'Pieces', 'Litres'];
const emptyForm = cat => ({
  customer: CUSTOMERS[0],
  location: '',
  manager: STAFF[cat === 'Outward' ? ROLE.DM : ROLE.UM][0],
  material: '',
  qty: '',
  unit: 'KG',
  remarks: '',
});

const VehicleAssignmentScreen = ({ navigation, route }) => {
  const dispatch = useDispatch();
  const { vehicles, userName } = useWorkflow();
  const now = useNow();
  const [cat, setCat] = useState(route?.params?.cat || 'Outward');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [ackFor, setAckFor] = useState(null);
  const [ackReason, setAckReason] = useState('');
  const [form, setForm] = useState(emptyForm('Outward'));
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter(
      v =>
        v.cat === cat &&
        (!q || [v.no, v.driver, v.tr, v.cu, v.dest].some(x => String(x || '').toLowerCase().includes(q))),
    );
  }, [vehicles, cat, search]);

  const waiting = list.filter(v => v.st === 0).sort((a, b) => a.ts - b.ts);
  const assigned = list.filter(v => v.st > 0).sort((a, b) => b.history[1]?.[1] - a.history[1]?.[1]);
  const lateCount = waiting.filter(v => minsSince(v.ts, now) > FLOWS[cat].sla[0] && !v.ack).length;

  const openAssign = v => {
    setForm({ ...emptyForm(v.cat), location: v.cat === 'Outward' && v.dest !== '-' ? v.dest : '' });
    setSelected(v);
  };

  const save = () => {
    if (cat === 'Outward' && !form.customer) return toast('Select customer');
    if (!form.material.trim()) return toast('Enter material name');
    if (!form.qty.trim()) return toast('Enter quantity');
    dispatch(
      advanceVehicle({
        id: selected.id,
        customer: form.customer,
        assignee: form.manager,
        user: userName,
        note: `${form.material.trim()} ${form.qty} ${form.unit}`,
        extra: {
          location: form.location.trim(),
          material: form.material.trim(),
          qty: form.qty.trim(),
          unit: form.unit,
          remarks: form.remarks.trim(),
        },
      }),
    );
    toast(`${selected.no} sent to ${form.manager}`);
    setSelected(null);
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
        role: ROLE.TM,
        reason: ackReason.trim(),
      }),
    );
    toast(`Delay acknowledged – ${ackFor.no}`);
    setAckFor(null);
  };

  return (
    <SubShell navigation={navigation} title="Vehicle Assignment">
      {/* Outward / Inward */}
      <View style={styles.seg}>
        {['Outward', 'Inward'].map(k => {
          const on = k === cat;
          const n = vehicles.filter(v => v.cat === k && v.st === 0).length;
          return (
            <TouchableOpacity key={k} activeOpacity={0.85} onPress={() => setCat(k)} style={[styles.segItem, on && styles.segOn]}>
              <MaterialCommunityIcons name={FLOWS[k].icon} size={17} color={on ? colors.white : colors.textSecondary} />
              <Text style={[styles.segText, on && { color: colors.white }]}>{k}</Text>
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
      <View style={styles.search}>
        <MaterialCommunityIcons name="magnify" size={20} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search vehicle, driver, transporter…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <MaterialCommunityIcons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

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
      <SectionCard title="Waiting for assignment" icon="clock-alert-outline" tone="gold">
        <Text style={styles.hint}>Assign within {FLOWS[cat].sla[0]} min of gate entry.</Text>
        {waiting.length ? (
          waiting.map(v => {
            const late = minsSince(v.ts, now) > FLOWS[cat].sla[0];
            return (
              <TouchableOpacity key={v.id} activeOpacity={0.85} onPress={() => openAssign(v)} style={styles.row}>
                <View style={styles.rowTop}>
                  <View style={[styles.icon, { backgroundColor: cat === 'Outward' ? colors.successBg : colors.infoBg }]}>
                    <MaterialCommunityIcons name={FLOWS[cat].icon} size={20} color={FLOWS[cat].color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.no}>{v.no}</Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {v.tr} · {v.co} · Driver {v.driver}
                    </Text>
                    <Text style={styles.meta}>
                      Gate entry {fmtTime(v.history[0][1])} · {cat === 'Outward' ? 'To' : 'From'} {v.dest}
                    </Text>
                  </View>
                </View>
                <SlaBar elapsed={minsSince(v.ts, now)} limit={FLOWS[cat].sla[0]} />
                {v.ack ? (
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
                <View style={styles.cta}>
                  <MaterialCommunityIcons name="account-arrow-right-outline" size={16} color={colors.white} />
                  <Text style={styles.ctaText}>{cat === 'Outward' ? 'Assign to Dispatch' : 'Assign Unloading Mgr'}</Text>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <EmptyState icon="truck-check-outline" text="All vehicles assigned 🎉" />
        )}
      </SectionCard>

      {/* Assigned */}
      <SectionCard title="Assigned" icon="clipboard-check-outline" tone="green">
        {assigned.length ? (
          assigned.map(v => (
            <View key={v.id} style={styles.assRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.no}>{v.no}</Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {v.cat === 'Outward' ? `${v.cu || '-'} · ` : ''}
                  {v.as}
                  {v.material ? ` · ${v.material} ${v.qty} ${v.unit}` : ''}
                </Text>
                <Text style={styles.meta}>Assigned {v.history[1] ? fmtTime(v.history[1][1]) : '-'}</Text>
              </View>
              <Pill label={stageOf(v)} tone={isOpen(v) ? 'blue' : 'green'} />
            </View>
          ))
        ) : (
          <EmptyState icon="clipboard-outline" text="No assignments yet" />
        )}
      </SectionCard>

      {/* Assign form */}
      <Sheet
        visible={!!selected}
        onClose={() => setSelected(null)}
        title={cat === 'Outward' ? 'Assign to Dispatch Manager' : 'Assign Unloading Manager'}
        subtitle={selected ? `${selected.no} · ${selected.tr} · Driver ${selected.driver}` : ''}
      >
        {cat === 'Outward' ? (
          <>
            <ChipSelect label="Customer" required options={CUSTOMERS} value={form.customer} onChange={v => set('customer', v)} />
            <Field label="Delivery location" value={form.location} onChangeText={v => set('location', v)} placeholder="Customer site / city" />
          </>
        ) : null}
        <ChipSelect
          label={cat === 'Outward' ? 'Dispatch Manager' : 'Unloading Manager'}
          required
          options={STAFF[cat === 'Outward' ? ROLE.DM : ROLE.UM]}
          value={form.manager}
          onChange={v => set('manager', v)}
        />
        <Field label={cat === 'Outward' ? 'Material to load' : 'Material to unload'} required value={form.material} onChangeText={v => set('material', v)} placeholder="e.g. Printed cartons" />
        <Field label="Quantity" required value={form.qty} onChangeText={v => set('qty', v.replace(/[^0-9.]/g, ''))} keyboardType="numeric" placeholder="0" />
        <ChipSelect label="Unit" options={UNITS} value={form.unit} onChange={v => set('unit', v)} />
        <Field label="Remarks" value={form.remarks} onChangeText={v => set('remarks', v)} placeholder="Optional instructions" />
        <View style={{ height: 12 }} />
        <InfoNote icon="bell-ring-outline" tone="blue">
          {form.manager} gets notified and a {FLOWS[cat].sla[1] / 60}-hour {cat === 'Outward' ? 'loading' : 'unloading'} timer starts.
        </InfoNote>
        <PrimaryButton label={cat === 'Outward' ? 'Send to Dispatch Manager' : 'Send to Unloading Manager'} icon="send" onPress={save} />
      </Sheet>

      {/* Shared delay acknowledgement – also used by Dispatch Manager */}
      <Sheet
        visible={!!ackFor}
        onClose={() => setAckFor(null)}
        title="Acknowledge Delay"
        subtitle={ackFor ? `${ackFor.no} · Gate ${fmtTime(ackFor.ts)}` : ''}
      >
        <InfoNote icon="timer-alert-outline" tone="blue">
          Client / customer discussion ne SLA cross kar diya. Reason record karein taaki dono roles ko pata chale.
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
        <PrimaryButton label="Acknowledge Delay" icon="check-circle-outline" onPress={saveAck} />
      </Sheet>
    </SubShell>
  );
};

const shadow = { elevation: 2, shadowColor: colors.black, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 };

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', backgroundColor: colors.cardColor, borderRadius: 14, padding: 4, marginBottom: 12, borderWidth: 1, borderColor: colors.neutral.border },
  segItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 11 },
  segOn: { backgroundColor: colors.accent },
  segText: { fontSize: 13.5, fontWeight: '800', color: colors.textSecondary },
  dot: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' },
  dotText: { fontSize: 10, fontWeight: '800', color: colors.white },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.cardColor, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 12, paddingHorizontal: 12, height: 50, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.textPrimary, paddingVertical: 0 },
  stats: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  stat: { flex: 1, backgroundColor: colors.cardColor, borderRadius: 14, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: colors.neutral.border, ...shadow },
  statVal: { fontSize: 22, fontWeight: '800' },
  statLbl: { fontSize: 11.5, fontWeight: '600', color: colors.textSecondary },
  hint: { fontSize: 12, color: colors.textSecondary, marginBottom: 10 },
  row: { backgroundColor: colors.cardColorLight, borderRadius: 14, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: colors.neutral.border },
  rowTop: { flexDirection: 'row', gap: 10, marginBottom: 9 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  no: { fontSize: 15, fontWeight: '800', color: colors.TitleColor },
  meta: { fontSize: 11.5, color: colors.textSecondary, marginTop: 1 },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.primary, borderRadius: 10, paddingVertical: 9, marginTop: 10 },
  ctaText: { fontSize: 12.5, fontWeight: '800', color: colors.white },
  ackBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.warning, borderRadius: 10, paddingVertical: 9, marginTop: 8 },
  ackBtnText: { fontSize: 12.5, fontWeight: '800', color: colors.white },
  ackDone: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  ackDoneText: { flex: 1, fontSize: 11.5, fontWeight: '700', color: colors.success },
  assRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.neutral.border },
});

export default VehicleAssignmentScreen;
