// Transport Manager – Assign to Dispatch Manager (full screen form).
// Opened from Vehicle Assignment for a GATE_IN_COMPLETE trip → TRIP_ASSIGNED.
// mode 'edit' (tap an Assigned row): change / cancel the assignment until the
// Dispatch Manager starts loading.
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
import {
  assignTripToDispatch,
  editTripStep,
  getTripById,
} from '../../../../api/trips';
import TripCorrectionCard from '../../../../components/TripCorrection/TripCorrectionCard';
import {
  fmtDistance,
  tripDistance,
  fmtTravelTime,
  tripTravelTime,
} from '../../../../utils/gateTrip';
import { correctionState } from '../../../../utils/tripCorrection';
import {
  getDispatchManagers,
  getCustomers,
  getVendors,
  getCompanies,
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
  const isInward = cat === 'Inward';
  const isEdit = route?.params?.mode === 'edit';
  const t0 = row.trip || {};
  
  // Get party info - for INLOADING show vendor/supplier, for OUTLOADING show customer
  const getPartyDisplay = () => {
    if (isInward) {
      // INLOADING - show supplier name
      return row.vendor?.vendorName || row.supplier || row.vendor?.vendorCode || row.party || '-';
    } else {
      // OUTLOADING - show customer name
      return row.customer?.partyName || row.customer || row.party || '-';
    }
  };
  
  // Build company + party display
  const partyDisplay = getPartyDisplay();
  const companyDisplay = row.company || '-';
  
  // Values as assigned (edit mode) – to send only what changed
  const original = {
    customerId: t0.customerId || row.customerId || '',
    deliveryLocation: t0.deliveryLocation || '',
    dispatchManagerId: t0.dispatchManagerId || '',
    materialDescription: t0.materialDescription || '',
    quantity: t0.quantity ?? '',
    unit: t0.unit || '',
    assignRemark: t0.assignRemark || '',
  };
  const [freshTrip, setFreshTrip] = useState(null);
  useEffect(() => {
    if (!isEdit || !row.id) return;
    getTripById(row.id).then(res => res.success && setFreshTrip(res.data));
  }, [isEdit, row.id]);
  const locked =
    isEdit && !!freshTrip && correctionState(freshTrip, 'ASSIGN') !== 'open';

  const [managers, setManagers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [units, setUnits] = useState([]); // Unit master se – no default
  const [mastersLoading, setMastersLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    companyId: row.trip?.companyId || row.companyId || '',
    customerId: row.customerId || '',
    customerName: row.customer && row.customer !== '-' ? row.customer : '',
    location: isEdit ? original.deliveryLocation : '',
    managerId: isEdit ? original.dispatchManagerId : '',
    material: isEdit ? original.materialDescription : '',
    qty: isEdit ? String(original.quantity) : '',
    unit: isEdit ? original.unit : '',
    remarks: isEdit ? original.assignRemark : '',
  });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  useEffect(() => {
    (async () => {
      // For INLOADING, fetch vendors; for OUTLOADING, fetch customers
      const fetchRes = isInward ? getVendors() : getCustomers();
      
      const [managerRes, partyRes, companyRes, unitRes] = await Promise.all([
        getDispatchManagers(),
        fetchRes,
        getCompanies(),
        getUnits(),
      ]);
      const mgrs =
        managerRes.success && Array.isArray(managerRes.data)
          ? managerRes.data
          : [];
      const parties =
        partyRes.success && Array.isArray(partyRes.data)
          ? partyRes.data
          : [];
      const comps =
        companyRes.success && Array.isArray(companyRes.data)
          ? companyRes.data
          : [];
      setManagers(mgrs);
      setCustomers(parties);
      setCompanies(comps);
      if (unitRes.success && Array.isArray(unitRes.data)) {
        setUnits(unitRes.data);
      }
      
      // Get company ID from trip
      const tripCompanyId = row.trip?.companyId || row.companyId || (comps[0]?.id || '');
      
      // Defaults: first dispatch manager + trip party's address
      let defaultLocation = '';
      if (isInward) {
        // For inward, get supplier's address with company name
        const tripVendor = parties.find(v => v.id === row.vendorId);
        const vendorAddress = tripVendor?.address || '';
        const companyName = row.company || '';
        // Format: "Company Name - Supplier Address" or just company if no address
        defaultLocation = companyName && vendorAddress 
          ? `${companyName} - ${vendorAddress}` 
          : (companyName || vendorAddress);
      } else {
        // For outward, get customer's shipping address
        const tripCustomer = parties.find(c => c.id === row.customerId);
        defaultLocation = customerAddress(tripCustomer);
      }
      
      setForm(p => ({
        ...p,
        companyId: p.companyId || tripCompanyId,
        managerId: p.managerId || mgrs[0]?.id || '',
        location: p.location || defaultLocation,
      }));
      setMastersLoading(false);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row.customerId, row.vendorId, row.company, row.companyId, isInward]);

  const customerOptions = useMemo(() => {
    const list = customers.map(c => {
      if (isInward) {
        // For inward, it's vendors
        return {
          id: c.id,
          label: c.vendorName,
          sublabel: c.vendorCode || c.mobileNumber || '',
          address: c.address || '',
        };
      } else {
        // For outward, it's customers
        return {
          id: c.id,
          label: c.partyName,
          sublabel: c.partyCode || c.mobileNumber || '',
          address: customerAddress(c),
        };
      }
    });
    
    // Keep the trip's existing party as an option even if not in the list
    const partyId = isInward ? row.vendorId : row.customerId;
    const partyName = isInward ? row.vendor : row.customer;
    
    if (partyId && !list.some(o => o.id === partyId)) {
      list.unshift({
        id: partyId,
        label: partyName,
        sublabel: isInward ? 'Current supplier' : 'Current customer',
      });
    }
    return list;
  }, [customers, row.customerId, row.customer, row.vendorId, row.vendor, isInward]);

  const companyOptions = useMemo(
    () =>
      companies.map(c => ({
        id: c.id,
        label: c.companyName,
        sublabel: c.companyCode || '',
      })),
    [companies],
  );

  const managerOptions = useMemo(
    () => {
      // Filter managers for the selected company
      let filtered = managers;
      
      // If a company is selected, we can filter here if needed
      // For now, show all managers but could add companyId filtering
      return filtered.map(m => ({
        id: m.id,
        label: m.name,
        sublabel: m.userId || '',
      }));
    },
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
    if (!form.location.trim()) {
      return toast(isInward ? 'Enter unloading location' : 'Enter delivery location');
    }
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

    if (isEdit) {
      const current = {
        customerId: form.customerId,
        deliveryLocation: form.location.trim(),
        dispatchManagerId: manager.id,
        materialDescription: form.material.trim(),
        quantity: Number(form.qty),
        unit: form.unit,
        assignRemark: form.remarks.trim(),
      };
      const changes = Object.fromEntries(
        Object.entries(current).filter(
          ([k, v]) => String(v ?? '') !== String(original[k] ?? '') && v !== '',
        ),
      );
      if (!Object.keys(changes).length)
        return toast('No changes · कोई बदलाव नहीं');
      setSubmitting(true);
      const res = await editTripStep({
        tripId: row.id,
        step: 'ASSIGN',
        ...changes,
      });
      setSubmitting(false);
      if (!res.success) {
        return Alert.alert('Update Failed', res.message || 'Please try again.');
      }
      toast('Assignment updated · असाइनमेंट बदला गया');
      return navigation.goBack();
    }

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
      title={
        isEdit
          ? 'Edit Assignment'
          : isInward
          ? 'Assign for Unloading'
          : 'Assign to Dispatch'
      }
      onBack={goBack}
      footer={
        locked ? null : (
          <PrimaryButton
            label={
              submitting
                ? isEdit
                  ? 'Saving...'
                  : 'Assigning...'
                : isEdit
                ? 'Save changes · सेव करें'
                : isInward
                ? 'Send for Unloading'
                : 'Send to Dispatch Manager'
            }
            icon={isEdit ? 'content-save-outline' : 'send'}
            disabled={submitting || mastersLoading}
            onPress={save}
          />
        )
      }
    >
      {isEdit ? (
        <TripCorrectionCard
          tripId={row.id}
          step="ASSIGN"
          trip={freshTrip || undefined}
          onChanged={() => navigation.goBack()}
          style={styles.correction}
        />
      ) : null}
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

      <SectionCard
        title={isInward ? 'Party & Unloading' : 'Customer & Delivery'}
        icon="map-marker-outline"
      >
        {mastersLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : null}
        
        {/* Show Company + Party info */}
        <View style={styles.infoRow}>
          <View style={styles.infoPart}>
            <Text style={styles.infoLabel}>Company</Text>
            <Text style={styles.infoValue}>{companyDisplay}</Text>
          </View>
          <View style={styles.infoPart}>
            <Text style={styles.infoLabel}>{isInward ? 'Supplier' : 'Customer'}</Text>
            <Text style={styles.infoValue}>{partyDisplay}</Text>
          </View>
        </View>
        {!isInward ? (
          <View style={styles.infoRow}>
            <View style={styles.infoPart}>
              <Text style={styles.infoLabel}>Distance</Text>
              <Text style={styles.infoValue}>
                {fmtDistance(
                  customers.find(c => c.id === form.customerId)?.distance,
                ) ||
                  tripDistance(row.trip) ||
                  '-'}
              </Text>
            </View>
            <View style={styles.infoPart}>
              <Text style={styles.infoLabel}>Travel Time</Text>
              <Text style={styles.infoValue}>
                {fmtTravelTime(
                  customers.find(c => c.id === form.customerId)?.travelTime,
                ) ||
                  tripTravelTime(row.trip) ||
                  '-'}
              </Text>
            </View>
          </View>
        ) : null}
        
        <SelectField
          label="Company"
          required
          icon="factory"
          value={form.companyId}
          placeholder="Select Company"
          options={companyOptions}
          emptyText="No companies available"
          onSelect={o => set('companyId', o.id)}
        />
        
        <SelectField
          label={isInward ? 'Supplier / Party' : 'Customer'}
          icon="account-tie-outline"
          value={isInward ? row.vendorId : form.customerId}
          displayValue={form.customerName}
          placeholder={isInward ? 'Select supplier / party' : 'Select customer'}
          options={customerOptions}
          onSelect={o => {
            set('customerId', o.id);
            set('customerName', o.label);
            // Auto-fill address (user can edit it)
            if (o.address) set('location', o.address);
          }}
        />
        <Field
          label={isInward ? 'Unloading location' : 'Delivery location'}
          required
          value={form.location}
          onChangeText={v => set('location', v)}
          placeholder={isInward ? 'Warehouse / factory yard' : 'Customer site / city'}
          multiline
        />
        <SelectField
          label={isInward ? 'Unloading Manager (Dispatch)' : 'Dispatch Manager'}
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
          label="Material description"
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
        {managerName || 'Dispatch Manager'} gets notified and{' '}
        {isInward ? 'unloading starts from the Material Unloading' : 'loading starts from the Material Loading'}{' '}
        screen.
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
  correction: { marginTop: 0 },
  infoRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  infoPart: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    color: colors.TitleColor,
    fontWeight: '700',
  },
});

export default AssignDispatchScreen;
