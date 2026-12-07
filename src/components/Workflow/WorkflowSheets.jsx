// Bottom-sheet forms for the vehicle workflow
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch } from 'react-redux';

import Colors from '../../themes/colors';
import useWorkflow from '../../hooks/useWorkflow';
import {
  advanceVehicle,
  registerVehicle,
  registerVisitor,
  dismissNotification,
  clearNotifications,
} from '../../redux/slice/workflowSlice';
import {
  FLOWS,
  ROLE,
  ROLE_LABEL,
  COMPANIES,
  CUSTOMERS,
  STAFF,
  VISITOR_TYPES,
  isOpen,
  fmtTime,
  toast,
} from '../../utils/workflow';
import { Sheet, Field, ChipSelect, PrimaryButton, InfoNote, Timeline, EmptyState } from './WorkflowUI';

// ---------- Advance a stage ----------
export const VehicleActionSheet = ({ vehicle, onClose }) => {
  const dispatch = useDispatch();
  const { userName } = useWorkflow();
  const [customer, setCustomer] = useState(CUSTOMERS[0]);
  const [assignee, setAssignee] = useState('');
  const [note, setNote] = useState('');
  const [invoice, setInvoice] = useState('');

  useEffect(() => {
    if (!vehicle) return;
    setCustomer(vehicle.cu || CUSTOMERS[0]);
    setAssignee(STAFF[vehicle.cat === 'Outward' ? ROLE.DM : ROLE.UM][0]);
    setNote('');
    setInvoice('');
  }, [vehicle]);

  if (!vehicle) return null;
  const f = FLOWS[vehicle.cat];
  const st = vehicle.st;
  const next = f.owners[st + 1];
  const isAlloc = st === 0;
  const isBill = vehicle.cat === 'Outward' && st === 2;

  const confirm = () => {
    if (isBill && !invoice.trim()) {
      toast('Enter invoice / bill number');
      return;
    }
    dispatch(
      advanceVehicle({
        id: vehicle.id,
        customer,
        assignee,
        invoice: invoice.trim(),
        note: note.trim(),
        user: userName,
      }),
    );
    toast(next ? `Done – ${ROLE_LABEL[next]} notified` : `${vehicle.no} exited`);
    onClose();
  };

  return (
    <Sheet visible={!!vehicle} onClose={onClose} title={f.actions[st]} subtitle={`${vehicle.no} · ${vehicle.tr} · ${vehicle.cat}`}>
      {isAlloc && vehicle.cat === 'Outward' ? (
        <>
          <ChipSelect label="Customer" required options={CUSTOMERS} value={customer} onChange={setCustomer} />
          <ChipSelect label="Dispatch Manager" required options={STAFF[ROLE.DM]} value={assignee} onChange={setAssignee} />
          <Field label="Material / loading instructions" value={note} onChangeText={setNote} placeholder="e.g. 200 cartons, fragile" />
        </>
      ) : null}
      {isAlloc && vehicle.cat === 'Inward' ? (
        <>
          <ChipSelect label="Unloading Manager" required options={STAFF[ROLE.UM]} value={assignee} onChange={setAssignee} />
          <Field label="Material to unload" value={note} onChangeText={setNote} placeholder="e.g. 12 paper rolls" />
        </>
      ) : null}
      {isBill ? (
        <Field label="Invoice / bill number" required value={invoice} onChangeText={setInvoice} placeholder="INV-0000" autoCapitalize="characters" />
      ) : null}
      {!isAlloc && !isBill ? (
        <Field label="Remarks (optional)" value={note} onChangeText={setNote} placeholder="Any note for the record" />
      ) : null}

      <View style={{ height: 12 }} />
      <InfoNote icon={next ? 'bell-ring-outline' : 'flag-checkered'} tone={next ? 'blue' : 'green'}>
        {next
          ? `Next: ${ROLE_LABEL[next]} is notified and a ${f.sla[st + 1]}-min timer starts.`
          : vehicle.cat === 'Outward'
          ? 'Vehicle exits – total turnaround is recorded and the customer journey starts.'
          : 'Vehicle exits – inward movement closes and turnaround is recorded.'}
      </InfoNote>
      <PrimaryButton label="Confirm" icon="check-circle-outline" onPress={confirm} />
    </Sheet>
  );
};

// ---------- Timeline ----------
export const TimelineSheet = ({ vehicle, onClose }) => (
  <Sheet visible={!!vehicle} onClose={onClose} title={vehicle ? `${vehicle.no} – Timeline` : ''} subtitle={vehicle ? `${vehicle.id} · ${vehicle.cat} · ${vehicle.co}` : ''}>
    {vehicle ? (
      <>
        <View style={{ height: 8 }} />
        <Timeline items={vehicle.history} />
        {vehicle.invoice ? <Text style={styles.meta}>Invoice: {vehicle.invoice}</Text> : null}
        {vehicle.driver && vehicle.driver !== '-' ? (
          <Text style={styles.meta}>
            Driver: {vehicle.driver}
            {vehicle.mobile ? ` · ${vehicle.mobile}` : ''}
          </Text>
        ) : null}
      </>
    ) : null}
  </Sheet>
);

// ---------- Gate entry: Outward / Inward ----------
export const RegisterVehicleSheet = ({ category, onClose, onDone }) => {
  const dispatch = useDispatch();
  const { vehicles, trips, userName } = useWorkflow();
  const empty = { co: COMPANIES[0], no: '', tr: '', driver: '', mobile: '', dest: '', employee: '' };
  const [form, setForm] = useState(empty);
  const set = (k, val) => setForm(p => ({ ...p, [k]: val }));

  useEffect(() => {
    if (category) setForm(empty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  // Known vehicles (previous entries + driver trips) for auto-fill – no master screen needed.
  const known = useMemo(() => {
    const map = {};
    vehicles.forEach(v => (map[v.no] = { tr: v.tr, driver: v.driver !== '-' ? v.driver : '', mobile: v.mobile }));
    trips.forEach(t => (map[t.no] = map[t.no] || { tr: t.tr, driver: t.drv, mobile: t.mob }));
    return map;
  }, [vehicles, trips]);

  const q = form.no.trim().toUpperCase();
  const suggestions = q.length >= 2 ? Object.keys(known).filter(n => n.includes(q) && n !== q).slice(0, 4) : [];

  const pick = no => {
    const k = known[no];
    setForm(p => ({ ...p, no, tr: k.tr || p.tr, driver: k.driver || p.driver, mobile: k.mobile || p.mobile }));
    toast('Existing vehicle – details auto-filled');
  };

  const submit = () => {
    if (!q || !form.tr.trim() || !form.driver.trim()) {
      toast('Vehicle no, transporter and driver are required');
      return;
    }
    if (vehicles.some(v => v.no === q && isOpen(v))) {
      toast('Duplicate active entry blocked – vehicle already inside');
      return;
    }
    dispatch(registerVehicle({ ...form, no: q, cat: category, user: userName }));
    toast(`${q} reported – Transport Manager notified`);
    onClose();
    onDone?.(category);
  };

  if (!category) return null;
  return (
    <Sheet visible={!!category} onClose={onClose} title={`Gate Entry – ${category}`} subtitle="Gate time is recorded automatically as Zero Time">
      <ChipSelect label="Company" options={COMPANIES} value={form.co} onChange={v => set('co', v)} />
      <Field label="Vehicle number" required value={form.no} onChangeText={v => set('no', v)} placeholder="UP32 XX 0000" autoCapitalize="characters" />
      {suggestions.length ? (
        <View style={styles.suggest}>
          {suggestions.map(s => (
            <TouchableOpacity key={s} style={styles.suggestRow} onPress={() => pick(s)}>
              <MaterialCommunityIcons name="history" size={15} color={Colors.accent} />
              <Text style={styles.suggestText}>{s}</Text>
              <Text style={styles.suggestMeta}>{known[s].tr}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
      <Field label="Transporter" required value={form.tr} onChangeText={v => set('tr', v)} placeholder="Transporter name" />
      <Field label="Driver name" required value={form.driver} onChangeText={v => set('driver', v)} placeholder="Driver name" />
      <Field label="Driver mobile" value={form.mobile} onChangeText={v => set('mobile', v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={10} placeholder="10-digit mobile" />
      <Field label={category === 'Outward' ? 'Destination' : 'Source / material'} value={form.dest} onChangeText={v => set('dest', v)} placeholder={category === 'Outward' ? 'City' : 'e.g. Kanpur (paper rolls)'} />
      <Field label="Concerned company employee" value={form.employee} onChangeText={v => set('employee', v)} placeholder="Optional" />
      <View style={{ height: 14 }} />
      <PrimaryButton label="Confirm gate reporting" icon="gate-arrow-right" onPress={submit} />
    </Sheet>
  );
};

// ---------- Gate entry: Others / visitor ----------
export const RegisterVisitorSheet = ({ visible, onClose, onDone }) => {
  const dispatch = useDispatch();
  const { userName } = useWorkflow();
  const [form, setForm] = useState({ co: COMPANIES[0], ty: VISITOR_TYPES[0], no: '', nm: '', meet: '' });
  const set = (k, val) => setForm(p => ({ ...p, [k]: val }));

  useEffect(() => {
    if (visible) setForm({ co: COMPANIES[0], ty: VISITOR_TYPES[0], no: '', nm: '', meet: '' });
  }, [visible]);

  const submit = () => {
    if (!form.no.trim() || !form.nm.trim()) {
      toast('Vehicle number and visitor name required');
      return;
    }
    dispatch(registerVisitor({ ...form, user: userName }));
    toast('Entry recorded');
    onClose();
    onDone?.();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Gate Entry – Other / Visitor" subtitle="Only entry & exit time – no SLA workflow">
      <ChipSelect label="Company" options={COMPANIES} value={form.co} onChange={v => set('co', v)} />
      <ChipSelect label="Vehicle type" options={VISITOR_TYPES} value={form.ty} onChange={v => set('ty', v)} />
      <Field label="Vehicle number" required value={form.no} onChangeText={v => set('no', v)} autoCapitalize="characters" placeholder="UP32 XX 0000" />
      <Field label="Visitor name" required value={form.nm} onChangeText={v => set('nm', v)} placeholder="Visitor name" />
      <Field label="Person to meet" value={form.meet} onChangeText={v => set('meet', v)} placeholder="Optional" />
      <View style={{ height: 14 }} />
      <PrimaryButton label="Confirm entry" icon="account-check-outline" tone="purple" onPress={submit} />
    </Sheet>
  );
};

// ---------- Notifications ----------
const KIND = {
  bad: { color: Colors.danger, icon: 'alert-circle-outline' },
  ok: { color: Colors.success, icon: 'check-circle-outline' },
  info: { color: Colors.info, icon: 'information-outline' },
};

export const NotificationSheet = ({ visible, onClose }) => {
  const dispatch = useDispatch();
  const { myNotifications, me } = useWorkflow();
  return (
    <Sheet visible={visible} onClose={onClose} title="Notifications" subtitle={`${myNotifications.length} for ${ROLE_LABEL[me]}`}>
      {myNotifications.length ? (
        <>
          <TouchableOpacity onPress={() => dispatch(clearNotifications(me))} style={{ alignSelf: 'flex-end', marginBottom: 6 }}>
            <Text style={styles.clear}>Clear all</Text>
          </TouchableOpacity>
          {myNotifications.map(n => {
            const k = KIND[n.kind] || KIND.info;
            return (
              <View key={n.id} style={[styles.nt, { borderLeftColor: k.color }]}>
                <MaterialCommunityIcons name={k.icon} size={18} color={k.color} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.ntText}>{n.text}</Text>
                  <Text style={styles.ntTime}>{fmtTime(n.at)}</Text>
                </View>
                <TouchableOpacity onPress={() => dispatch(dismissNotification(n.id))} hitSlop={8}>
                  <MaterialCommunityIcons name="close" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
            );
          })}
        </>
      ) : (
        <EmptyState icon="bell-check-outline" text="No notifications" />
      )}
    </Sheet>
  );
};

const styles = StyleSheet.create({
  meta: { fontSize: 12, color: Colors.textSecondary, marginTop: 4 },
  suggest: { marginTop: 6, borderRadius: 12, borderWidth: 1, borderColor: Colors.neutral.border, overflow: 'hidden' },
  suggestRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, backgroundColor: Colors.cardColorLight, borderBottomWidth: 1, borderBottomColor: Colors.neutral.border },
  suggestText: { fontSize: 13, fontWeight: '800', color: Colors.TitleColor },
  suggestMeta: { flex: 1, textAlign: 'right', fontSize: 11, color: Colors.textSecondary },
  clear: { fontSize: 12, fontWeight: '800', color: Colors.accent },
  nt: { flexDirection: 'row', gap: 10, padding: 11, borderRadius: 12, borderWidth: 1, borderColor: Colors.neutral.border, borderLeftWidth: 4, marginBottom: 8, backgroundColor: Colors.cardColorLight },
  ntText: { fontSize: 13, color: Colors.TitleColor, fontWeight: '600' },
  ntTime: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
});
