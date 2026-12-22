// Accounts – Record Invoice (full screen, opened from Billing & Invoice).
// LOADING_COMPLETE → invoice no. + photo (+ remark) → BILL_GENERATED → Gate "Vehicle Exit".
// INLOADING (unloaded, already sent to Gate) without an invoice → same form opens
// directly (no Edit needed); saving only records the invoice, the status stays.
// For already billed trips it shows the recorded invoice (read only).
import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../../../themes/colors';
import { FormScreen } from '../../../../components/FormScreen';
import {
  SectionCard,
  Field,
  PrimaryButton,
} from '../../../../components/Workflow/WorkflowUI';
import { generateTripBill, editTripStep } from '../../../../api/trips';
import TripCorrectionCard from '../../../../components/TripCorrection/TripCorrectionCard';
import usePhotoUpload from '../../../../hooks/usePhotoUpload';
import PhotoField, {
  photoBlocksSubmit,
  photoButtonLabel,
} from '../../../../components/PhotoField/PhotoField';
import { fmtTime, toast } from '../../../../utils/workflow';
import { isInwardInvoicePending } from '../../../../utils/tripDashboard';

const RecordInvoiceScreen = ({ navigation, route }) => {
  const row = route?.params?.row || {};
  const isInward = row.movementCategory === 'INLOADING';
  const isPending =
    row.status === 'LOADING_COMPLETE' ||
    isInwardInvoicePending(row.trip || { ...row, billNumber: row.invoice });
  const backTo = tab =>
    navigation.popTo('BillingInvoice', {
      tab,
      cat: isInward ? 'Inward' : 'Outward',
      at: Date.now(),
    });
  // Correct a recorded bill (until the Gate does Gate-Out)
  const [fixing, setFixing] = useState(false);
  const showForm = isPending || fixing;

  const [form, setForm] = useState({
    billNumber: row.invoice || '',
    remark: '',
  });
  // Uploads as soon as it is picked; Submit waits for it
  const photo = usePhotoUpload();
  const photoRequired = isPending; // new bill needs a photo; edit = only to replace
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const [submitting, setSubmitting] = useState(false);

  const goBack = useCallback(() => {
    if (!submitting) navigation.goBack();
  }, [navigation, submitting]);

  const startFix = () => {
    setForm({ billNumber: row.invoice || '', remark: row.billRemark || '' });
    photo.clear();
    setFixing(true);
  };

  const saveFix = async () => {
    if (!form.billNumber.trim()) return toast('Enter invoice number');
    const changes = {};
    if (form.billNumber.trim() !== (row.invoice || '')) {
      changes.billNumber = form.billNumber.trim();
    }
    if (form.remark.trim() !== (row.billRemark || '')) {
      changes.billRemark = form.remark.trim();
    }
    if (photoBlocksSubmit(photo, false)) return toast('Wait for the photo upload');
    if (photo.ready) changes.billPhoto = photo.url;
    setSubmitting(true);
    try {
      if (!Object.keys(changes).length)
        return toast('No changes · कोई बदलाव नहीं');
      const res = await editTripStep({
        tripId: row.id,
        step: 'BILL',
        ...changes,
      });
      if (!res.success) return toast(res.message || 'Could not update bill');
      toast('Bill updated – Gate notified · बिल बदला गया');
      backTo('done');
    } finally {
      setSubmitting(false);
    }
  };

  const saveInvoice = async () => {
    if (submitting) return;
    if (fixing) return saveFix();
    if (!form.billNumber.trim()) return toast('Enter invoice number');
    if (photoBlocksSubmit(photo, true)) return toast('Invoice photo is required');

    setSubmitting(true);
    try {
      const res = await generateTripBill({
        tripId: row.id,
        billNumber: form.billNumber.trim(),
        billPhoto: photo.url,
        ...(form.remark.trim() ? { billRemark: form.remark.trim() } : {}),
      });
      if (!res.success) return toast(res.message || 'Could not save invoice');

      toast(
        isInward
          ? `Invoice ${form.billNumber.trim()} saved for ${row.no}`
          : `Invoice ${form.billNumber.trim()} saved – ${row.no} sent to Gate`,
      );
      // Back to the list on the "Sent to Gate" tab
      backTo('done');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormScreen
      navigation={navigation}
      title={
        isPending ? 'Record Invoice' : fixing ? 'Edit Bill' : 'Invoice Details'
      }
      onBack={fixing ? () => !submitting && setFixing(false) : goBack}
      footer={
        showForm ? (
          <PrimaryButton
            label={
              submitting
                ? 'Submitting…'
                : photoButtonLabel(
                    photo,
                    photoRequired,
                    fixing
                      ? 'Save changes · सेव करें'
                      : isInward
                      ? 'Save Invoice'
                      : 'Save Invoice & Send to Gate',
                  )
            }
            icon={fixing ? 'content-save-outline' : 'file-send-outline'}
            onPress={saveInvoice}
            disabled={submitting || photoBlocksSubmit(photo, photoRequired)}
          />
        ) : null
      }
    >
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <MaterialCommunityIcons
            name={
              isPending ? 'file-document-edit-outline' : 'file-check-outline'
            }
            size={26}
            color={colors.primary}
          />
        </View>
        <View style={styles.flex}>
          <Text style={styles.heroNo}>{row.no || '-'}</Text>
          <Text style={styles.heroMeta}>{row.tripNumber || '-'}</Text>
        </View>
      </View>

      <SectionCard title="Trip Details" icon="truck-outline" tone="blue">
        {[
          ['Company', row.co],
          [row.movementCategory === 'INLOADING' ? 'Supplier' : 'Customer', row.cu],
          ['Location', row.location],
          ['Material', row.material],
          [isInward ? 'Unloaded Qty' : 'Loaded Qty', `${row.loadedQty || '-'} ${row.unit || ''}`],
          ['Dispatch Mgr', row.as],
          [isInward ? 'Unloaded at' : 'Loaded at', row.loadedAt ? fmtTime(row.loadedAt) : '-'],
        ].map(([l, val]) => (
          <View key={l} style={styles.dRow}>
            <Text style={styles.dLbl}>{l}</Text>
            <Text style={styles.dVal} numberOfLines={2}>
              {val || '-'}
            </Text>
          </View>
        ))}
      </SectionCard>

      {showForm ? (
        <SectionCard title="Invoice" icon="file-document-outline">
          <Field
            label="Invoice number"
            required
            placeholder="e.g. INV-2026-0012"
            value={form.billNumber}
            onChangeText={v => set('billNumber', v)}
            autoCapitalize="characters"
            returnKeyType="next"
          />

          <PhotoField
            photo={photo}
            label={fixing ? 'New invoice photo (only to replace)' : 'Invoice photo'}
            required={photoRequired}
            title="Invoice Photo"
            placeholder="Capture / select invoice photo"
            disabled={submitting}
          />

          <Field
            label="Remark"
            placeholder="Optional (e-way bill no., notes)"
            value={form.remark}
            onChangeText={v => set('remark', v)}
            multiline
          />
        </SectionCard>
      ) : (
        <SectionCard title="Invoice" icon="file-check-outline" tone="green">
          <Text style={styles.invoiceNo}>{row.invoice || '-'}</Text>
          {row.billRemark ? (
            <Text style={styles.invoiceMeta}>{row.billRemark}</Text>
          ) : null}
          <Text style={styles.invoiceMeta}>
            Recorded {row.invoiceAt ? fmtTime(row.invoiceAt) : '-'}
            {row.billBy ? ` by ${row.billBy}` : ''} •{' '}
            {row.status === 'GATE_OUT_COMPLETE'
              ? 'Vehicle exited'
              : 'Waiting at Gate for exit'}
          </Text>
          {row.billPhoto ? (
            <Image source={{ uri: row.billPhoto }} style={styles.preview} />
          ) : null}
        </SectionCard>
      )}

      {!isPending && !fixing ? (
        <TripCorrectionCard
          tripId={row.id}
          step="BILL"
          onEdit={startFix}
          onChanged={() => backTo('pending')}
        />
      ) : null}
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
  heroMeta: { fontSize: 12.5, color: colors.textSecondary, marginTop: 2 },
  dRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  dLbl: { width: 100, fontSize: 12.5, color: colors.textSecondary },
  dVal: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.labelColor,
    marginTop: 12,
    marginBottom: 6,
  },
  req: { color: colors.requiredColor },
  optional: { color: colors.textSecondary, fontWeight: '600' },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.primaryLight || colors.primaryBg,
  },
  photoText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  preview: { width: '100%', height: 170, borderRadius: 12, marginTop: 10 },
  invoiceNo: { fontSize: 20, fontWeight: '800', color: colors.TitleColor },
  invoiceMeta: { fontSize: 12.5, color: colors.textSecondary, marginTop: 4 },
});

export default RecordInvoiceScreen;
