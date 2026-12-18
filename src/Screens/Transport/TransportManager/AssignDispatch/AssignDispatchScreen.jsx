// Transport Manager – Assign to Dispatch Manager (full screen form).
// Opened from Vehicle Assignment for a GATE_IN_COMPLETE trip → TRIP_ASSIGNED.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../../../themes/colors';
import { FormScreen, SelectField } from '../../../../components/FormScreen';
import {
  SectionCard,
  Field,
  PrimaryButton,
  InfoNote,
} from '../../../../components/Workflow/WorkflowUI';
import { assignTripToDispatch } from '../../../../api/trips';
import {
  getDispatchManagers,
  getCustomers,
  getUnits,
} from '../../../../api/masters';
import { FLOWS, fmtTime, toast } from '../../../../utils/workflow';

const customerAddress = c =>
  c?.shippingAddress ||
  c?.billingAddress ||
  [c?.city, c?.state].filter(Boolean).join(', ') ||
  '';

const AssignDispatchScreen = ({ navigation, route }) => {
  const row = route?.params?.row || {};
  const cat = route?.params?.cat || 'Inward';

  const [managers, setManagers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [units, setUnits] = useState([]); // Unit master se – no default
  const [mastersLoading, setMastersLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    customerId: row.customerId || '',
    customerName: row.customer && row.customer !== '-' ? row.customer : '',
    location: '',
    managerId: '',
    material: '',
    qty: '',
    unit: '',
    remarks: '',
  });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  useEffect(() => {
    (async () => {
      const [managerRes, customerRes, unitRes] = await Promise.all([
        getDispatchManagers(),
        getCustomers(),
        getUnits(),
      ]);
      const mgrs =
        managerRes.success && Array.isArray(managerRes.data)
          ? managerRes.data
          : [];
      const custs =
        customerRes.success && Array.isArray(customerRes.data)
          ? customerRes.data
          : [];
      setManagers(mgrs);
      setCustomers(custs);
      if (unitRes.success && Array.isArray(unitRes.data)) {
        setUnits(unitRes.data);
      }
      // Defaults: first dispatch manager + trip customer's shipping address
      const tripCustomer = custs.find(c => c.id === row.customerId);
      setForm(p => ({
        ...p,
        managerId: p.managerId || mgrs[0]?.id || '',
        location: p.location || customerAddress(tripCustomer),
      }));
      setMastersLoading(false);
    })();
  }, [row.customerId]);

  const customerOptions = useMemo(() => {
    const list = customers.map(c => ({
      id: c.id,
      label: c.partyName,
      sublabel: c.partyCode || c.mobileNumber || '',
      address: customerAddress(c),
    }));
    // Keep the trip's existing customer as an option even if not in the list
    if (row.customerId && !list.some(o => o.id === row.customerId)) {
      list.unshift({
        id: row.customerId,
        label: row.customer,
        sublabel: 'Current customer',
      });
    }
    return list;
  }, [customers, row.customerId, row.customer]);

  const managerOptions = useMemo(
    () =>
      managers.map(m => ({
        id: m.id,
        label: m.name,
        sublabel: m.userId || '',
      })),
    [managers],
  );
  const unitOptions = useMemo(
    () => units.map(u => ({ id: u, label: u })),
    [units],
  );
  const managerName = managers.find(m => m.id === form.managerId)?.name || '';

  const goBack = useCallback(() => {
    if (!submitting) navigation.goBack();
  }, [navigation, submitting]);

  const save = async () => {
    if (submitting) return;
    if (!form.location.trim()) return toast('Enter delivery location');
    if (!form.material.trim()) return toast('Enter material name');
    if (!form.qty.trim() || Number(form.qty) <= 0) {
      return toast('Enter valid quantity');
    }
    const manager =
      managers.find(m => m.id === form.managerId) || managers[0] || null;
    if (!manager) {
      return Alert.alert(
        'Dispatch Manager Missing',
        'No active dispatch manager found. Please contact admin.',
      );
    }
    if (!form.unit) return toast('Select a unit');

    setSubmitting(true);
    const result = await assignTripToDispatch({
      tripId: row.id,
      ...(form.customerId ? { customerId: form.customerId } : {}),
      deliveryLocation: form.location.trim(),
      dispatchManagerId: manager.id,
      materialDescription: form.material.trim(),
      quantity: Number(form.qty),
      unit: form.unit,
      ...(form.remarks.trim() ? { assignRemark: form.remarks.trim() } : {}),
    });
    setSubmitting(false);

    if (!result.success) {
      return Alert.alert(
        'Assignment Failed',
        result.message || 'Please try again.',
      );
    }
    toast(`${row.no} sent to ${manager.name}`);
    navigation.goBack(); // list reloads on focus
  };

  return (
    <FormScreen
      navigation={navigation}
      title="Assign to Dispatch"
      onBack={goBack}
      footer={
        <PrimaryButton
          label={submitting ? 'Assigning...' : 'Send to Dispatch Manager'}
          icon="send"
          disabled={submitting || mastersLoading}
          onPress={save}
        />
      }
    >
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <MaterialCommunityIcons
            name={FLOWS[cat]?.icon || 'truck-outline'}
            size={26}
            color={FLOWS[cat]?.color || colors.primary}
          />
        </View>
        <View style={styles.flex}>
          <Text style={styles.heroNo}>{row.no || '-'}</Text>
          <Text style={styles.heroMeta} numberOfLines={1}>
            {row.tripNumber} · Driver {row.driver}
          </Text>
          <Text style={styles.heroMeta} numberOfLines={1}>
            {row.company} · Gate entry {row.ts ? fmtTime(row.ts) : '-'}
          </Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{cat}</Text>
        </View>
      </View>

      <SectionCard title="Customer & Delivery" icon="map-marker-outline">
        {mastersLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : null}
        <SelectField
          label="Customer"
          icon="account-tie-outline"
          value={form.customerId}
          displayValue={form.customerName}
          placeholder="Select customer"
          options={customerOptions}
          onSelect={o => {
            set('customerId', o.id);
            set('customerName', o.label);
            // Shipping address auto-fill (user can edit it)
            if (o.address) set('location', o.address);
          }}
        />
        <Field
          label="Delivery location"
          required
          value={form.location}
          onChangeText={v => set('location', v)}
          placeholder="Customer site / city"
          multiline
        />
        <SelectField
          label="Dispatch Manager"
          required
          icon="account-hard-hat-outline"
          value={form.managerId}
          placeholder="Select dispatch manager"
          options={managerOptions}
          emptyText="No active dispatch manager found."
          onSelect={o => set('managerId', o.id)}
        />
      </SectionCard>

      <SectionCard title="Material" icon="package-variant" tone="gold">
        <Field
          label={cat === 'Outward' ? 'Material description' : 'Material description'}
          required
          value={form.material}
          onChangeText={v => set('material', v)}
          placeholder="e.g. Printed cartons"
        />
        <View style={styles.qtyRow}>
          <View style={styles.flex}>
            <Field
              label="Quantity"
              required
              value={form.qty}
              onChangeText={v => set('qty', v.replace(/[^0-9.]/g, ''))}
              keyboardType="numeric"
              placeholder="0"
            />
          </View>
          <View style={styles.flex}>
            <SelectField
              label="Unit"
              required
              value={form.unit}
              placeholder="Select unit"
              options={unitOptions}
              emptyText="No active unit. Add units in Unit Master."
              onSelect={o => set('unit', o.id)}
            />
          </View>
        </View>
        <Field
          label="Remarks"
          value={form.remarks}
          onChangeText={v => set('remarks', v)}
          placeholder="Optional instructions"
          multiline
        />
      </SectionCard>

      <InfoNote icon="bell-ring-outline" tone="blue">
        {managerName || 'Dispatch Manager'} gets notified and loading starts
        from the Material Loading screen.
      </InfoNote>
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.cardColor,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  heroIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroNo: { fontSize: 18, fontWeight: '800', color: colors.TitleColor },
  heroMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: colors.accent,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: colors.white },
  loader: { paddingVertical: 6 },
  qtyRow: { flexDirection: 'row', gap: 10 },
});

export default AssignDispatchScreen;
