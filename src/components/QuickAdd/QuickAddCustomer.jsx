// Inline "add customer" box (customer not in the list).
// Used by Dispatch (Loading Details) and Gate (Private vehicle registration / gate-in).
// Travel time / distance are not asked here: admin sets them in the Customer master.
import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';

import colors from '../../themes/colors';
import { Field, PrimaryButton, GhostButton } from '../Workflow/WorkflowUI';
import { addCustomerQuick } from '../../api/masters';
import { toast } from '../../utils/workflow';

const EMPTY = { name: '', mobile: '', city: '', address: '' };

const QuickAddCustomer = ({ onAdded, onCancel }) => {
  const [c, setC] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setC(p => ({ ...p, [k]: v }));

  const save = async () => {
    if (busy) return;
    const name = c.name.trim();
    const mobile = c.mobile.trim();
    if (name.length < 2) return toast('Enter customer name');
    if (!/^\+?\d{10,15}$/.test(mobile)) return toast('Enter a valid mobile number');
    setBusy(true);
    const res = await addCustomerQuick({
      partyName: name,
      mobileNumber: mobile,
      ...(c.city.trim() ? { city: c.city.trim() } : {}),
      ...(c.address.trim() ? { shippingAddress: c.address.trim() } : {}),
    });
    setBusy(false);
    if (!res.success) {
      return Alert.alert('Could not add customer', res.message || 'Please try again.');
    }
    setC(EMPTY);
    toast(`${res.data.partyName} added`);
    onAdded?.(res.data);
  };

  return (
    <View style={styles.box}>
      <Text style={styles.title}>New customer</Text>
      <Field label="Customer Name" required value={c.name} onChangeText={v => set('name', v)} placeholder="e.g. Sharma Traders" maxLength={200} />
      <Field
        label="Mobile Number"
        required
        value={c.mobile}
        onChangeText={v => set('mobile', v.replace(/[^0-9+]/g, ''))}
        keyboardType="phone-pad"
        maxLength={15}
        placeholder="10 digit mobile"
      />
      <Field label="City" value={c.city} onChangeText={v => set('city', v)} placeholder="Optional" maxLength={100} />
      <Field label="Delivery Address" value={c.address} onChangeText={v => set('address', v)} placeholder="Optional" multiline maxLength={500} />
      <View style={styles.row}>
        <GhostButton label="Cancel" icon="close" onPress={onCancel} style={styles.flex} />
        <PrimaryButton small label={busy ? 'Adding…' : 'Add customer'} icon="check" onPress={save} disabled={busy} style={styles.flex} />
      </View>
    </View>
  );
};

export const quickAddStyles = StyleSheet.create({
  box: {
    marginTop: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    backgroundColor: colors.cardColorLight,
  },
  title: { fontSize: 13, fontWeight: '800', color: colors.TitleColor },
  row: { flexDirection: 'row', gap: 10, marginTop: 14, alignItems: 'center' },
  flex: { flex: 1 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10 },
  linkText: { fontSize: 12.5, fontWeight: '700', color: colors.primary },
});
const styles = quickAddStyles;

export default QuickAddCustomer;
