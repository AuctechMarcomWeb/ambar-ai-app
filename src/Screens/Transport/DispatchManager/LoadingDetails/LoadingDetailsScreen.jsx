// Dispatch Manager – Loading details (full screen, opened from Material Loading).
// TRIP_ASSIGNED: edit TM details · start loading · complete with actual material/qty/photo.
// Completed trips: read-only summary.
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../../../themes/colors';
import { useNow } from '../../../../hooks/useWorkflow';
import {
  FLOWS,
  minsSince,
  fmtDur,
  fmtTime,
  toast,
} from '../../../../utils/workflow';
import { FormScreen } from '../../../../components/FormScreen';
import {
  SectionCard,
  SlaBar,
  Field,
  ChipSelect,
  PrimaryButton,
  GhostButton,
  InfoNote,
} from '../../../../components/Workflow/WorkflowUI';
import {
  startTripLoading,
  completeTripLoading,
  updateDispatchDetails,
} from '../../../../api/trips';
import { getUnits } from '../../../../api/masters';
import { getTripStatusLabel } from '../../../../utils/trip';
import { askForPhoto, uploadGatePhoto } from '../../../../utils/gateTrip';

const LOAD_SLA = FLOWS.Outward.sla[1];
const DONE_STATUSES = [
  'LOADING_COMPLETE',
  'BILL_GENERATED',
  'GATE_OUT_COMPLETE',
];

const LoadingDetailsScreen = ({ navigation, route }) => {
  const now = useNow();
  // Local copy: updated after start / edit so the screen moves to the next step
  const [sel, setSel] = useState(route?.params?.row || {});
  const [units, setUnits] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    material: sel.loadedMaterial || sel.material || '',
    qty: String(sel.loadedQty || sel.qty || ''),
    unit: sel.unit || '',
    remarks: '',
    photo: '',
  });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const [editing, setEditing] = useState(false);
  const [edit, setEdit] = useState({
    material: '',
    qty: '',
    unit: '',
    remarks: '',
  });
  const setE = (k, v) => setEdit(p => ({ ...p, [k]: v }));

  useEffect(() => {
    getUnits().then(res => {
      if (res.success && Array.isArray(res.data)) setUnits(res.data);
    });
  }, []);

  const isAssigned = sel.status === 'TRIP_ASSIGNED';
  const isDone = DONE_STATUSES.includes(sel.status);
  const started = isAssigned && !!sel.loadingStartedAt;

  const unitOptions =
    sel.unit && !units.includes(sel.unit) ? [sel.unit, ...units] : units;
  const shortBy = form.qty && sel.qty && Number(form.qty) < Number(sel.qty);
  const changed =
    form.material.trim() !== (sel.material || '') ||
    String(form.qty) !== String(sel.qty) ||
    form.unit !== sel.unit;

  const goBack = useCallback(() => {
    if (submitting) return;
    if (editing) return setEditing(false);
    navigation.goBack();
  }, [navigation, submitting, editing]);

  // Dispatch edits details given by TM (e.g. 500 KG → 300 KG). Customer & location are locked.
  const startEdit = () => {
    setEdit({
      material: sel.material || '',
      qty: String(sel.qty ?? ''),
      unit: sel.unit || '',
      remarks: '',
    });
    setEditing(true);
  };

  const saveEdit = async () => {
    if (submitting) return;
    const qty = parseFloat(edit.qty);
    if (!edit.material.trim()) return toast('Material cannot be empty');
    if (!(qty > 0)) return toast('Enter a valid quantity');
    if (!edit.unit) return toast('Select unit');

    const payload = { tripId: sel.id };
    if (edit.material.trim() !== (sel.material || '')) {
      payload.materialDescription = edit.material.trim();
    }
    if (qty !== Number(sel.qty)) payload.quantity = qty;
    if (edit.unit !== sel.unit) payload.unit = edit.unit;
    if (Object.keys(payload).length === 1) {
      setEditing(false);
      return toast('No changes');
    }
    if (edit.remarks.trim()) payload.remark = edit.remarks.trim();

    setSubmitting(true);
    const res = await updateDispatchDetails(payload);
    setSubmitting(false);
    if (!res.success) return toast(res.message || 'Could not update details');

    const material = edit.material.trim();
    setSel(p => ({ ...p, material, qty, unit: edit.unit }));
    // keep the "actual loaded" form in sync with the new values
    setForm(p => ({ ...p, material, qty: String(qty), unit: edit.unit }));
    setEditing(false);
    toast('Details updated – Transport Manager notified');
  };

  const onStart = async () => {
    if (submitting) return;
    setSubmitting(true);
    const res = await startTripLoading({ tripId: sel.id });
    setSubmitting(false);
    if (!res.success) return toast(res.message || 'Could not start loading');
    toast(`Loading started – ${sel.no}`);
    // Stay here: the complete-loading form shows next
    setSel(p => ({ ...p, loadingStartedAt: Date.now() }));
  };

  const pickPhoto = async () => {
    const uri = await askForPhoto('Loading Photo');
    if (uri) set('photo', uri);
  };

  const onComplete = async () => {
    if (submitting) return;
    const qty = parseFloat(form.qty);
    if (!form.material.trim()) return toast('Enter actual loaded material');
    if (!(qty > 0)) return toast('Enter actual loaded quantity');
    if (!form.unit) return toast('Select unit');

    setSubmitting(true);
    try {
      // Photo is optional – upload only if attached
      let photoUrl = null;
      if (form.photo) {
        photoUrl = await uploadGatePhoto(form.photo);
        if (!photoUrl) {
          return toast('Photo upload failed. Try again or remove photo.');
        }
      }

      const res = await completeTripLoading({
        tripId: sel.id,
        actualMaterial: form.material.trim(),
        actualQuantity: qty,
        unit: form.unit,
        ...(photoUrl ? { loadingPhoto: photoUrl } : {}),
        ...(form.remarks.trim() ? { loadingRemark: form.remarks.trim() } : {}),
      });
      if (!res.success)
        return toast(res.message || 'Could not complete loading');

      toast('Loading complete – sent to Accounts');
      navigation.popTo('MaterialLoading', { tab: 'done', at: Date.now() });
    } finally {
      setSubmitting(false);
    }
  };

  // Sticky bottom action for the current step
  let footer = null;
  if (editing) {
    footer = (
      <View style={styles.footerRow}>
        <GhostButton
          label="Cancel"
          icon="close"
          onPress={() => setEditing(false)}
          style={styles.cancelBtn}
        />
        <PrimaryButton
          label={submitting ? 'Saving…' : 'Save changes'}
          icon="content-save-outline"
          onPress={saveEdit}
          disabled={submitting}
          style={styles.flexBig}
        />
      </View>
    );
  } else if (isAssigned && !started) {
    footer = (
      <PrimaryButton
        label={submitting ? 'Please wait…' : 'Start loading'}
        icon="play-circle-outline"
        onPress={onStart}
        disabled={submitting}
      />
    );
  } else if (started) {
    footer = (
      <PrimaryButton
        label={submitting ? 'Submitting…' : 'Complete & send to Accounts'}
        icon="check-circle-outline"
        onPress={onComplete}
        disabled={submitting}
      />
    );
  }

  return (
    <FormScreen
      navigation={navigation}
      title={sel.no || 'Loading'}
      onBack={goBack}
      footer={footer}
    >
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <MaterialCommunityIcons
            name="truck-outline"
            size={24}
            color={colors.primary}
          />
        </View>
        <View style={styles.flex}>
          <Text style={styles.heroNo}>{sel.no || '-'}</Text>
          <Text style={styles.heroMeta} numberOfLines={1}>
            {sel.tripNumber} · Driver {sel.driver} · {sel.co}
          </Text>
        </View>
      </View>

      {editing ? (
        <SectionCard
          title="Edit details (from Transport Manager)"
          icon="pencil-outline"
        >
          {/* Locked fields */}
          {[
            ['account-outline', 'Customer', sel.cu],
            ['map-marker-outline', 'Location', sel.location],
          ].map(([ic, l, val]) => (
            <View key={l} style={styles.lockRow}>
              <MaterialCommunityIcons
                name={ic}
                size={15}
                color={colors.textMuted}
              />
              <Text style={styles.dLbl}>{l}</Text>
              <Text style={[styles.dVal, styles.muted]} numberOfLines={1}>
                {val || '-'}
              </Text>
              <MaterialCommunityIcons
                name="lock-outline"
                size={14}
                color={colors.textMuted}
              />
            </View>
          ))}
          <Field
            label="Material"
            required
            value={edit.material}
            onChangeText={v => setE('material', v)}
          />
          <Field
            label="Quantity"
            required
            value={edit.qty}
            onChangeText={v => setE('qty', v.replace(/[^0-9.]/g, ''))}
            keyboardType="numeric"
          />
          {sel.qty !== '' &&
          edit.qty &&
          Number(edit.qty) !== Number(sel.qty) ? (
            <Text style={styles.changeNote}>
              {sel.qty} {sel.unit || ''} → {edit.qty} {edit.unit}
            </Text>
          ) : null}
          <ChipSelect
            label="Unit"
            required
            options={unitOptions}
            value={edit.unit}
            onChange={v => setE('unit', v)}
          />
          <Field
            label="Remarks / reason for change"
            value={edit.remarks}
            onChangeText={v => setE('remarks', v)}
            placeholder="e.g. Only 300 KG ready"
            multiline
          />
        </SectionCard>
      ) : (
        <SectionCard
          title="Trip Details"
          icon="clipboard-text-outline"
          tone="blue"
          actionLabel={isAssigned ? 'Edit' : undefined}
          onAction={isAssigned ? startEdit : undefined}
        >
          {[
            ['account-outline', 'Customer', sel.cu],
            ['map-marker-outline', 'Location', sel.location],
            ['package-variant', 'Material', sel.material],
            [
              'weight',
              'Required',
              sel.qty !== '' ? `${sel.qty} ${sel.unit || ''}` : '-',
            ],
            ['account-tie-outline', 'Dispatch Mgr', sel.as],
            ['note-text-outline', 'Remarks', sel.remarks],
          ].map(([ic, l, val]) => (
            <View key={l} style={styles.dRow}>
              <MaterialCommunityIcons
                name={ic}
                size={15}
                color={colors.textSecondary}
              />
              <Text style={styles.dLbl}>{l}</Text>
              <Text style={styles.dVal} numberOfLines={2}>
                {val || '-'}
              </Text>
            </View>
          ))}
          {isAssigned ? (
            <View style={styles.sla}>
              <SlaBar elapsed={minsSince(sel.ts, now)} limit={LOAD_SLA} />
            </View>
          ) : null}
        </SectionCard>
      )}

      {/* Step 2: complete (actual material / qty / unit can differ from TM's) */}
      {!editing && started ? (
        <SectionCard
          title="Actual Loading"
          icon="package-variant-closed"
          tone="green"
        >
          <Text style={styles.started}>
            Loading started {fmtTime(sel.loadingStartedAt)} ·{' '}
            {fmtDur(minsSince(sel.loadingStartedAt, now))} ago
          </Text>
          <Field
            label="Actual loaded material"
            required
            value={form.material}
            onChangeText={v => set('material', v)}
          />
          <Field
            label="Actual loaded quantity"
            required
            value={form.qty}
            onChangeText={v => set('qty', v.replace(/[^0-9.]/g, ''))}
            keyboardType="numeric"
          />
          <ChipSelect
            label="Unit"
            required
            options={unitOptions}
            value={form.unit}
            onChange={v => set('unit', v)}
          />
          {changed ? (
            <Text style={styles.changeNote}>
              TM: {sel.material || '-'} · {sel.qty} {sel.unit} → Actual:{' '}
              {form.material || '-'} · {form.qty || 0} {form.unit}
            </Text>
          ) : null}
          {shortBy ? (
            <Text style={styles.warn}>
              ⚠ Less than required ({sel.qty}). Add a remark.
            </Text>
          ) : null}
          <Field
            label="Loading remarks"
            value={form.remarks}
            onChangeText={v => set('remarks', v)}
            placeholder="Optional"
            multiline
          />
          <TouchableOpacity style={styles.photoBtn} onPress={pickPhoto}>
            <MaterialCommunityIcons
              name={form.photo ? 'check-circle' : 'camera-outline'}
              size={18}
              color={colors.primary}
            />
            <Text style={styles.photoText}>
              {form.photo
                ? 'Photo attached (tap to change)'
                : 'Loading photo (optional)'}
            </Text>
          </TouchableOpacity>
          {form.photo ? (
            <Image source={{ uri: form.photo }} style={styles.preview} />
          ) : null}
          <View style={styles.gap} />
          <InfoNote icon="file-send-outline" tone="blue">
            Accounts gets notified to enter bill & documents (30 min). Gate exit
            is allowed only after that.
          </InfoNote>
        </SectionCard>
      ) : null}

      {/* Completed */}
      {isDone ? (
        <>
          <InfoNote icon="check-decagram-outline" tone="green">
            Loaded {sel.loadedMaterial || '-'} · {sel.loadedQty || '-'}{' '}
            {sel.unit || ''} {sel.loadedAt ? `at ${fmtTime(sel.loadedAt)}` : ''}
            . Now: {getTripStatusLabel(sel.status)}.
          </InfoNote>
          {sel.loadingPhoto ? (
            <Image source={{ uri: sel.loadingPhoto }} style={styles.preview} />
          ) : null}
        </>
      ) : null}
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexBig: { flex: 1.4 },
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
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroNo: { fontSize: 18, fontWeight: '800', color: colors.TitleColor },
  heroMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  dRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
    opacity: 0.8,
  },
  dLbl: { width: 92, fontSize: 12, color: colors.textSecondary },
  dVal: { flex: 1, fontSize: 13, fontWeight: '700', color: colors.TitleColor },
  muted: { color: colors.textSecondary },
  sla: { marginTop: 10 },
  changeNote: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.warning,
    marginTop: 6,
  },
  started: { fontSize: 12, fontWeight: '700', color: colors.accent },
  warn: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.warning,
    marginTop: 6,
  },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.primaryLight || colors.primaryBg,
  },
  photoText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  preview: { width: '100%', height: 160, borderRadius: 12, marginTop: 10 },
  gap: { height: 12 },
  footerRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  cancelBtn: { flex: 1, alignSelf: 'stretch', justifyContent: 'center' },
});

export default LoadingDetailsScreen;
