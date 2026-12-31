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
import { correctionState } from '../../../../utils/tripCorrection';
import { getDispatchManagers, getCompanies } from '../../../../api/masters';
import { FLOWS, fmtTime, toast } from '../../../../utils/workflow';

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
      const companyRes = await getCompanies();
      const comps =
        companyRes.success && Array.isArray(companyRes.data)
          ? companyRes.data
          : [];
      setCompanies(comps);
      setForm(p => ({
        ...p,
        companyId: p.companyId || row.trip?.companyId || row.companyId || comps[0]?.id || '',
      }));
      setMastersLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dispatch Managers of the selected company (company-wise assignment)
  const [managersLoading, setManagersLoading] = useState(false);
  useEffect(() => {
    if (!form.companyId) return;
    let alive = true;
    (async () => {
      setManagersLoading(true);
      const res = await getDispatchManagers(form.companyId);
      if (!alive) return;
      const mgrs = res.success && Array.isArray(res.data) ? res.data : [];
      setManagers(mgrs);
      setForm(p => ({
        ...p,
        managerId: mgrs.some(m => m.id === p.managerId)
          ? p.managerId
          : (mgrs.find(m => m.sameCompany) || mgrs[0])?.id || '',
      }));
      setManagersLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [form.companyId]);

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
    () =>
      managers.map(m => ({
        id: m.id,
        label: m.name,
        sublabel: [
          m.userId,
          m.facilityName,
          m.sameCompany === false ? 'No facility set' : null,
        ]
          .filter(Boolean)
          .join(' • '),
      })),
    [managers],
  );
  const managerName = managers.find(m => m.id === form.managerId)?.name || '';

  const goBack = useCallback(() => {
    if (!submitting) navigation.goBack();
  }, [navigation, submitting]);

  const save = async () => {
    if (submitting) return;
    const manager = managers.find(m => m.id === form.managerId) || null;
    if (!manager) {
      return Alert.alert(
        'Dispatch Manager Missing',
        'Select a dispatch manager. If the list is empty, ask admin to add one for this company.',
      );
    }

    if (isEdit) {
      const current = {
        dispatchManagerId: manager.id,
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
    // Customer and material are no longer given here: Dispatch Manager chooses the
    // customer and uploads loading photos.
    const result = await assignTripToDispatch({
      tripId: row.id,
      dispatchManagerId: manager.id,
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

      <SectionCard title="Assign to Dispatch Manager" icon="account-hard-hat-outline">
        {mastersLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : null}

        <View style={styles.infoRow}>
          <View style={styles.infoPart}>
            <Text style={styles.infoLabel}>Company (Gate)</Text>
            <Text style={styles.infoValue}>{companyDisplay}</Text>
          </View>
          <View style={styles.infoPart}>
            <Text style={styles.infoLabel}>{isInward ? 'Supplier' : 'Customer'}</Text>
            <Text style={styles.infoValue}>
              {isInward ? partyDisplay : partyDisplay !== '-' ? partyDisplay : 'Dispatch Manager selects'}
            </Text>
          </View>
        </View>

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
        {managersLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : (
          <SelectField
            label={isInward ? 'Unloading Manager (Dispatch)' : 'Dispatch Manager'}
            required
            icon="account-hard-hat-outline"
            value={form.managerId}
            placeholder="Select dispatch manager"
            options={managerOptions}
            emptyText="No active dispatch manager for this company."
            onSelect={o => set('managerId', o.id)}
          />
        )}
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
