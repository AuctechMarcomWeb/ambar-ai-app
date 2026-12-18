// Accounts – Record Invoice (full screen, opened from Billing & Invoice).
// LOADING_COMPLETE → invoice no. + photo (+ remark) → BILL_GENERATED → Gate "Vehicle Exit".
// For already billed trips it shows the recorded invoice (read only).
import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../../../themes/colors';
import { FormScreen } from '../../../../components/FormScreen';
import {
  SectionCard,
  Field,
  PrimaryButton,
} from '../../../../components/Workflow/WorkflowUI';
import { generateTripBill } from '../../../../api/trips';
import { askForPhoto, uploadGatePhoto } from '../../../../utils/gateTrip';
import { fmtTime, toast } from '../../../../utils/workflow';

const RecordInvoiceScreen = ({ navigation, route }) => {
  const row = route?.params?.row || {};
  const isPending = row.status === 'LOADING_COMPLETE';

  const [form, setForm] = useState({
    billNumber: row.invoice || '',
    photo: '',
    remark: '',
  });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const [submitting, setSubmitting] = useState(false);

  const goBack = useCallback(() => {
    if (!submitting) navigation.goBack();
  }, [navigation, submitting]);

  const pickPhoto = async () => {
    const uri = await askForPhoto('Invoice Photo');
    if (uri) set('photo', uri);
  };

  const saveInvoice = async () => {
    if (submitting) return;
    if (!form.billNumber.trim()) return toast('Enter invoice number');
    if (!form.photo) return toast('Invoice photo is required');

    setSubmitting(true);
    try {
      const photoUrl = await uploadGatePhoto(form.photo);
      if (!photoUrl) return toast('Photo upload failed. Try again.');

      const res = await generateTripBill({
        tripId: row.id,
        billNumber: form.billNumber.trim(),
        billPhoto: photoUrl,
        ...(form.remark.trim() ? { billRemark: form.remark.trim() } : {}),
      });
      if (!res.success) return toast(res.message || 'Could not save invoice');

      toast(`Invoice ${form.billNumber.trim()} saved – ${row.no} sent to Gate`);
      // Back to the list on the "Sent to Gate" tab
      navigation.popTo('BillingInvoice', { tab: 'done', at: Date.now() });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormScreen
      navigation={navigation}
      title={isPending ? 'Record Invoice' : 'Invoice Details'}
      onBack={goBack}
      footer={
        isPending ? (
          <PrimaryButton
            label={submitting ? 'Submitting…' : 'Save Invoice & Send to Gate'}
            icon="file-send-outline"
            onPress={saveInvoice}
            disabled={submitting}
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
          ['Customer', row.cu],
          ['Location', row.location],
          ['Material', row.material],
          ['Loaded Qty', `${row.loadedQty || '-'} ${row.unit || ''}`],
          ['Dispatch Mgr', row.as],
          ['Loaded at', row.loadedAt ? fmtTime(row.loadedAt) : '-'],
        ].map(([l, val]) => (
          <View key={l} style={styles.dRow}>
            <Text style={styles.dLbl}>{l}</Text>
            <Text style={styles.dVal} numberOfLines={2}>
              {val || '-'}
            </Text>
          </View>
        ))}
      </SectionCard>

      {isPending ? (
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

          <Text style={styles.label}>
            Invoice photo <Text style={styles.req}>*</Text>
          </Text>
          <TouchableOpacity
            style={styles.photoBtn}
            onPress={pickPhoto}
            activeOpacity={0.85}
          >
            <MaterialCommunityIcons
              name={form.photo ? 'check-circle' : 'camera-outline'}
              size={18}
              color={colors.primary}
            />
            <Text style={styles.photoText}>
              {form.photo
                ? 'Photo attached (tap to change)'
                : 'Capture / select invoice photo'}
            </Text>
          </TouchableOpacity>
          {form.photo ? (
            <Image source={{ uri: form.photo }} style={styles.preview} />
          ) : null}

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
