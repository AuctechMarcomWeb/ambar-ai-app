// Inline "add supplier" box (supplier not in the list) – Gate, inward gate-in.
import React, { useState } from 'react';
import { View, Text, Alert } from 'react-native';

import { Field, PrimaryButton, GhostButton } from '../Workflow/WorkflowUI';
import { SelectField } from '../FormScreen';
import { addVendorQuick } from '../../api/masters';
import { toast } from '../../utils/workflow';
import { quickAddStyles as styles } from './QuickAddCustomer';

// Same list as the admin Vendor master
const VENDOR_TYPES = [
  'Machine Repair', 'Maintenance Service', 'Spare Parts Supplier', 'Civil Contractor',
  'Electrical Service', 'IT Service', 'Housekeeping', 'Logistics', 'Other',
].map(t => ({ id: t, label: t }));

const EMPTY = { name: '', mobile: '', type: 'Other', contact: '', address: '' };

const QuickAddSupplier = ({ onAdded, onCancel }) => {
  const [v, setV] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const set = (k, val) => setV(p => ({ ...p, [k]: val }));

  const save = async () => {
    if (busy) return;
    const name = v.name.trim();
    const mobile = v.mobile.trim();
    if (name.length < 2) return toast('Enter supplier name');
    if (!/^\+?\d{10,15}$/.test(mobile)) return toast('Enter a valid mobile number');
    setBusy(true);
    const res = await addVendorQuick({
      vendorName: name,
      mobileNumber: mobile,
      vendorType: v.type,
      ...(v.contact.trim() ? { contactPerson: v.contact.trim() } : {}),
      ...(v.address.trim() ? { address: v.address.trim() } : {}),
    });
    setBusy(false);
    if (!res.success) {
      return Alert.alert('Could not add supplier', res.message || 'Please try again.');
    }
    setV(EMPTY);
    toast(`${res.data.vendorName} added`);
    onAdded?.(res.data);
  };

  return (
    <View style={styles.box}>
      <Text style={styles.title}>New supplier</Text>
      <Field label="Supplier Name" required value={v.name} onChangeText={x => set('name', x)} placeholder="e.g. Gupta Steels" maxLength={200} />
      <Field
        label="Mobile Number"
        required
        value={v.mobile}
        onChangeText={x => set('mobile', x.replace(/[^0-9+]/g, ''))}
        keyboardType="phone-pad"
        maxLength={15}
        placeholder="10 digit mobile"
      />
      <SelectField label="Supplier Type" icon="tag-outline" value={v.type} options={VENDOR_TYPES} onSelect={o => set('type', o.id)} />
      <Field label="Contact Person" value={v.contact} onChangeText={x => set('contact', x)} placeholder="Optional" maxLength={100} />
      <Field label="Address" value={v.address} onChangeText={x => set('address', x)} placeholder="Optional" multiline maxLength={500} />
      <View style={styles.row}>
        <GhostButton label="Cancel" icon="close" onPress={onCancel} style={styles.flex} />
        <PrimaryButton small label={busy ? 'Adding…' : 'Add supplier'} icon="check" onPress={save} disabled={busy} style={styles.flex} />
      </View>
    </View>
  );
};

export default QuickAddSupplier;
