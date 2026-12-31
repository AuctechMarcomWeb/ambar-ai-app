// Accounts – Record Invoice (full screen, opened from Billing & Invoice).
// LOADING_COMPLETE → one or more invoice numbers ("+" adds a row) (+ remark)
//   → BILL_GENERATED → Gate "Vehicle Exit". No invoice photo.
//   The Gate types the same numbers from the driver's papers at exit.
// INLOADING (unloaded, already sent to Gate) without an invoice → same form opens
// directly (no Edit needed); saving only records the invoice, the status stays.
// For already billed trips it shows the recorded invoices (read only).
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../../../themes/colors';
import {
  INPUT_HEIGHT,
  INPUT_RADIUS,
  INPUT_FONT_SIZE,
  INPUT_PADDING_H,
  INPUT_PADDING_V,
} from '../../../../themes/metrics';
import { FormScreen } from '../../../../components/FormScreen';
import {
  SectionCard,
  Field,
  PrimaryButton,
} from '../../../../components/Workflow/WorkflowUI';
import { generateTripBill, editTripStep } from '../../../../api/trips';
import TripCorrectionCard from '../../../../components/TripCorrection/TripCorrectionCard';
import PhotoFileList from '../../../../components/PhotoField/PhotoFileList';
import { fmtTime, toast } from '../../../../utils/workflow';
import { isInwardInvoicePending } from '../../../../utils/tripDashboard';

const MAX_INVOICES = 20;
// Same format the server stores: no spaces, upper case
const norm = v => String(v || '').replace(/\s+/g, '').toUpperCase();

const RecordInvoiceScreen = ({ navigation, route }) => {
  const row = route?.params?.row || {};
  const isInward = row.movementCategory === 'INLOADING';
  const recorded = row.invoices?.length
    ? row.invoices
    : String(row.invoice || '')
        .split(',')
        .map(x => x.trim())
        .filter(Boolean);
  const isPending =
    row.status === 'LOADING_COMPLETE' ||
    isInwardInvoicePending(row.trip || { ...row, billNumber: row.invoice });
  const backTo = tab =>
    navigation.popTo('BillingInvoice', {
      tab,
      cat: isInward ? 'Inward' : 'Outward',
      at: Date.now(),
    });
  // Correct recorded invoices (until the Gate does Gate-Out)
  const [fixing, setFixing] = useState(false);
  const showForm = isPending || fixing;

  const [invoices, setInvoices] = useState(recorded.length ? recorded : ['']);
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const setInvoice = (i, v) =>
    setInvoices(list => list.map((x, j) => (j === i ? v : x)));
  const addInvoice = () =>
    setInvoices(list =>
      list.length >= MAX_INVOICES ? list : [...list, ''],
    );
  const removeInvoice = i =>
    setInvoices(list =>
      list.length === 1 ? [''] : list.filter((_, j) => j !== i),
    );

  // Repeated numbers (same after normalizing) are marked
  const normalized = invoices.map(norm);
  const isDup = i =>
    !!normalized[i] && normalized.indexOf(normalized[i]) !== i;
  const filled = [...new Set(normalized.filter(Boolean))];
  const hasDup = invoices.some((_, i) => isDup(i));
  const canSave = filled.length > 0 && !hasDup;

  const goBack = useCallback(() => {
    if (!submitting) navigation.goBack();
  }, [navigation, submitting]);

  const startFix = () => {
    setInvoices(recorded.length ? recorded : ['']);
    setRemark(row.billRemark || '');
    setFixing(true);
  };

  const saveFix = async () => {
    const changes = {};
    const before = recorded.map(norm);
    if (filled.join('|') !== before.join('|')) changes.billNumbers = filled;
    if (remark.trim() !== (row.billRemark || '')) {
      changes.billRemark = remark.trim();
    }
    if (!Object.keys(changes).length) {
      return toast('No changes · कोई बदलाव नहीं');
    }
    setSubmitting(true);
    try {
      const res = await editTripStep({
        tripId: row.id,
        step: 'BILL',
        ...changes,
      });
      if (!res.success) return toast(res.message || 'Could not update invoices');
      toast('Invoices updated – Gate notified · इनवॉइस बदले गए');
      backTo('done');
    } finally {
      setSubmitting(false);
    }
  };

  const saveInvoice = async () => {
    if (submitting) return;
    if (!filled.length) return toast('Enter at least one invoice number');
    if (hasDup) return toast('Same invoice number entered twice');
    if (fixing) return saveFix();

    setSubmitting(true);
    try {
      const res = await generateTripBill({
        tripId: row.id,
        billNumbers: filled,
        ...(remark.trim() ? { billRemark: remark.trim() } : {}),
      });
      if (!res.success) return toast(res.message || 'Could not save invoice');

      const what =
        filled.length > 1 ? `${filled.length} invoices` : `Invoice ${filled[0]}`;
      toast(
        isInward
          ? `${what} saved for ${row.no}`
          : `${what} saved – ${row.no} sent to Gate`,
      );
      // Back to the list on the "Sent to Gate" tab
      backTo('done');
    } finally {
      setSubmitting(false);
    }
  };

  const saveLabel = fixing
    ? 'Save changes · सेव करें'
    : isInward
    ? 'Save Invoice'
    : 'Save Invoice & Send to Gate';

  return (
    <FormScreen
      navigation={navigation}
      title={
        isPending ? 'Record Invoice' : fixing ? 'Edit Invoices' : 'Invoice Details'
      }
      onBack={fixing ? () => !submitting && setFixing(false) : goBack}
      footer={
        showForm ? (
          <PrimaryButton
            label={
              submitting
                ? 'Submitting…'
                : filled.length
                ? saveLabel
                : 'Enter invoice number'
            }
            icon={fixing ? 'content-save-outline' : 'file-send-outline'}
            onPress={saveInvoice}
            disabled={submitting || !canSave}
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
          [isInward ? 'Supplier' : 'Customer', row.cu],
          ['Location', row.location],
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
        <PhotoFileList
          urls={row.loadingPhotos}
          label={isInward ? 'Unloading' : 'Loading'}
        />
      </SectionCard>

      {showForm ? (
        <SectionCard
          title={`Invoice${invoices.length > 1 ? `s (${invoices.length})` : ''}`}
          icon="file-document-outline"
        >
          {invoices.map((value, i) => (
            <View key={i} style={styles.invWrap}>
              <Text style={styles.label}>
                Invoice number {invoices.length > 1 ? i + 1 : ''}
                {i === 0 ? <Text style={styles.req}> *</Text> : null}
              </Text>
              <View style={styles.invRow}>
                <TextInput
                  style={[styles.input, isDup(i) && styles.inputErr]}
                  placeholder="e.g. INV-2026-0012"
                  placeholderTextColor={colors.placeHolderColor}
                  cursorColor={colors.cursorColor}
                  value={value}
                  onChangeText={v => setInvoice(i, v)}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={60}
                  editable={!submitting}
                />
                {invoices.length > 1 || value ? (
                  <TouchableOpacity
                    onPress={() => removeInvoice(i)}
                    style={styles.iconBtn}
                    hitSlop={8}
                    accessibilityLabel={`Remove invoice ${i + 1}`}
                  >
                    <MaterialCommunityIcons
                      name="close-circle-outline"
                      size={22}
                      color={colors.danger}
                    />
                  </TouchableOpacity>
                ) : null}
              </View>
              {isDup(i) ? (
                <Text style={styles.err}>Same invoice number entered twice</Text>
              ) : null}
            </View>
          ))}

          {invoices.length < MAX_INVOICES ? (
            <TouchableOpacity
              onPress={addInvoice}
              style={styles.addBtn}
              disabled={submitting}
              accessibilityLabel="Add another invoice"
            >
              <MaterialCommunityIcons
                name="plus-circle-outline"
                size={20}
                color={colors.primary}
              />
              <Text style={styles.addText}>Add another invoice</Text>
            </TouchableOpacity>
          ) : null}

          <Field
            label="Remark"
            placeholder="Optional (e-way bill no., notes)"
            value={remark}
            onChangeText={setRemark}
            multiline
          />
          {!isInward ? (
            <Text style={styles.hint}>
              The Gate checks these numbers with the driver's invoice papers at exit.
            </Text>
          ) : null}
        </SectionCard>
      ) : (
        <SectionCard
          title={`Invoice${recorded.length > 1 ? `s (${recorded.length})` : ''}`}
          icon="file-check-outline"
          tone="green"
        >
          {recorded.length ? (
            recorded.map(n => (
              <Text key={n} style={styles.invoiceNo}>
                {n}
              </Text>
            ))
          ) : (
            <Text style={styles.invoiceNo}>-</Text>
          )}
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
  invWrap: { marginTop: 10 },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.labelColor,
    marginBottom: 6,
  },
  req: { color: colors.requiredColor },
  invRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    minHeight: INPUT_HEIGHT,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: INPUT_RADIUS,
    paddingHorizontal: INPUT_PADDING_H,
    paddingVertical: INPUT_PADDING_V,
    fontSize: INPUT_FONT_SIZE,
    fontWeight: '700',
    color: colors.TitleColor,
    backgroundColor: colors.inputBg,
  },
  inputErr: { borderColor: colors.danger },
  iconBtn: { padding: 4 },
  err: { fontSize: 12, color: colors.danger, marginTop: 4, fontWeight: '600' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: colors.primaryBg,
  },
  addText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  hint: { fontSize: 12, color: colors.textSecondary, marginTop: 10 },
  preview: { width: '100%', height: 170, borderRadius: 12, marginTop: 10 },
  invoiceNo: { fontSize: 18, fontWeight: '800', color: colors.TitleColor, marginTop: 2 },
  invoiceMeta: { fontSize: 12.5, color: colors.textSecondary, marginTop: 4 },
});

export default RecordInvoiceScreen;
