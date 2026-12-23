// Dispatch Manager – Loading details (full screen, opened from Material Loading).
// TRIP_ASSIGNED: edit TM details · start loading · complete with actual material/qty/photo.
// Completed trips: read-only summary.
// Only Dispatch can start / complete / edit. Transport Manager (and others)
// see the same screen read-only.
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';

import colors from '../../../../themes/colors';
import { useNow } from '../../../../hooks/useWorkflow';
import {
  SLA,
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
  editTripStep,
} from '../../../../api/trips';
import TripCorrectionCard from '../../../../components/TripCorrection/TripCorrectionCard';
import { getUnits } from '../../../../api/masters';
import { getTripStatusLabel } from '../../../../utils/trip';
import { hasRole, ROLE } from '../../../../config/roles';
import usePhotoUpload from '../../../../hooks/usePhotoUpload';
import PhotoField, {
  photoBlocksSubmit,
  photoButtonLabel,
} from '../../../../components/PhotoField/PhotoField';

const DONE_STATUSES = [
  'LOADING_COMPLETE',
  'BILL_GENERATED',
  'GATE_OUT_COMPLETE',
];

const LoadingDetailsScreen = ({ navigation, route }) => {
  const now = useNow();
  // Loading / unloading actions belong to Dispatch only
  const canAct = useSelector(s =>
    hasRole(s.user?.user || s.user?.profile, [ROLE.DISPATCH]),
  );
  // Local copy: updated after start / edit so the screen moves to the next step
  const [sel, setSel] = useState(route?.params?.row || {});
  const [units, setUnits] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    material: sel.loadedMaterial || sel.material || '',
    qty: String(sel.loadedQty || sel.qty || ''),
    unit: sel.unit || '',
    remarks: '',
  });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const [editing, setEditing] = useState(false);
  // Optional photos – upload as soon as picked; buttons wait for them
  const loadPhoto = usePhotoUpload();
  const fixPhoto = usePhotoUpload();
  // Correct a completed loading (until Accounts makes the bill)
  const [fixing, setFixing] = useState(false);
  const [fix, setFix] = useState({
    material: '',
    qty: '',
    unit: '',
    remark: '',
  });
  const setF = (k, v) => setFix(p => ({ ...p, [k]: v }));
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
  // Inward = the vehicle brings material IN: the factory step is unloading
  const isInward = sel.movementCategory === 'INLOADING';

  const unitOptions =
    sel.unit && !units.includes(sel.unit) ? [sel.unit, ...units] : units;
  const shortBy = form.qty && sel.qty && Number(form.qty) < Number(sel.qty);
  // Complete only when the backend-required fields are actually filled
  const completeReady =
    !!form.material.trim() && parseFloat(form.qty) > 0 && !!form.unit;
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
    let res;
    try {
      res = await updateDispatchDetails(payload);
    } finally {
      setSubmitting(false);
    }
    if (!res?.success) return toast(res?.message || 'Could not update details');

    const material = edit.material.trim();
    setSel(p => ({ ...p, material, qty, unit: edit.unit }));
    // keep the "actual loaded" form in sync with the new values
    setForm(p => ({ ...p, material, qty: String(qty), unit: edit.unit }));
    setEditing(false);
    toast('Details updated – Transport Manager notified');
  };

  const onStart = async () => {
    if (submitting) return;
    if (!sel.id) return toast('Trip missing – go back and open it again');
    setSubmitting(true);
    try {
      const res = await startTripLoading({ tripId: sel.id });
      if (!res.success) return toast(res.message || 'Could not start loading');
      toast(`Loading started – ${sel.no}`);
      // Stay here: the complete-loading form shows next
      setSel(p => ({ ...p, loadingStartedAt: Date.now() }));
    } finally {
      setSubmitting(false);
    }
  };

  const onComplete = async () => {
    if (submitting) return;
    if (!sel.id) return toast('Trip missing – go back and open it again');
    const qty = parseFloat(form.qty);
    if (!form.material.trim()) return toast('Enter actual loaded material');
    if (!(qty > 0)) return toast('Enter actual loaded quantity');
    if (!form.unit) return toast('Select unit');

    if (photoBlocksSubmit(loadPhoto, false)) {
      return toast('Wait for the photo upload, or remove it');
    }
    const photoUrl = loadPhoto.ready ? loadPhoto.url : null;

    setSubmitting(true);
    try {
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

  const startFix = () => {
    setFix({
      material: sel.loadedMaterial || '',
      qty: String(sel.loadedQty ?? ''),
      unit: sel.unit || '',
      remark: sel.trip?.loadingRemark || '',
    });
    fixPhoto.clear();
    setFixing(true);
  };

  const saveFix = async () => {
    if (submitting) return;
    const qty = parseFloat(fix.qty);
    if (!fix.material.trim()) return toast('Enter loaded material');
    if (!(qty > 0)) return toast('Enter a valid quantity');
    if (!fix.unit) return toast('Select unit');

    const changes = {};
    if (fix.material.trim() !== (sel.loadedMaterial || '')) {
      changes.actualMaterial = fix.material.trim();
    }
    if (qty !== Number(sel.loadedQty)) changes.actualQuantity = qty;
    if (fix.unit !== sel.unit) changes.unit = fix.unit;
    if (fix.remark.trim() !== (sel.trip?.loadingRemark || '')) {
      changes.loadingRemark = fix.remark.trim();
    }

    if (photoBlocksSubmit(fixPhoto, false)) {
      return toast('Wait for the photo upload, or remove it');
    }
    if (fixPhoto.ready) changes.loadingPhoto = fixPhoto.url;

    setSubmitting(true);
    try {
      if (!Object.keys(changes).length) {
        setFixing(false);
        return toast('No changes · कोई बदलाव नहीं');
      }
      const res = await editTripStep({
        tripId: sel.id,
        step: 'LOADING',
        ...changes,
      });
      if (!res.success) return toast(res.message || 'Could not update');
      setSel(p => ({
        ...p,
        loadedMaterial: fix.material.trim(),
        loadedQty: qty,
        unit: fix.unit,
        loadingPhoto: changes.loadingPhoto || p.loadingPhoto,
        trip: res.data || p.trip,
      }));
      setFixing(false);
      toast('Loading updated – Accounts notified · लोडिंग बदली गई');
    } finally {
      setSubmitting(false);
    }
  };

  // Sticky bottom action for the current step
  let footer = null;
  if (fixing) {
    footer = (
      <View style={styles.footerRow}>
        <GhostButton
          label="Cancel"
          icon="close"
          onPress={() => setFixing(false)}
          style={styles.cancelBtn}
        />
        <PrimaryButton
          label={
            submitting
              ? 'Saving…'
              : photoButtonLabel(fixPhoto, false, 'Save changes · सेव')
          }
          icon="content-save-outline"
          onPress={saveFix}
          disabled={submitting || photoBlocksSubmit(fixPhoto, false)}
          style={styles.flexBig}
        />
      </View>
    );
  } else if (editing) {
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
  } else if (!canAct) {
    footer = null; // view only (Transport Manager etc.)
  } else if (isAssigned && !started) {
    footer = (
      <PrimaryButton
        label={
          submitting
            ? 'Starting…'
            : isInward
            ? 'Start unloading'
            : 'Start loading'
        }
        icon="play-circle-outline"
        onPress={onStart}
        disabled={submitting || !sel.id}
      />
    );
  } else if (started) {
    footer = (
      <PrimaryButton
        label={
          submitting
            ? 'Submitting…'
            : photoButtonLabel(
                loadPhoto,
                false,
                completeReady
                  ? isInward
                    ? 'Complete Unloading'
                    : 'Complete & send to Accounts'
                  : 'Fill material, qty & unit',
              )
        }
        icon="check-circle-outline"
        onPress={onComplete}
        disabled={
          submitting || !completeReady || photoBlocksSubmit(loadPhoto, false)
        }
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
          actionLabel={isAssigned && canAct ? 'Edit' : undefined}
          onAction={isAssigned && canAct ? startEdit : undefined}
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
              <SlaBar elapsed={minsSince(sel.ts, now)} limit={SLA.loading} />
            </View>
          ) : null}
        </SectionCard>
      )}

      {!canAct && isAssigned ? (
        <InfoNote icon="eye-outline" tone="blue">
          View only.{' '}
          {started
            ? `${isInward ? 'Unloading' : 'Loading'} in progress`
            : `Waiting for ${isInward ? 'unloading' : 'loading'}`}{' '}
          – the Dispatch Manager will {started ? 'complete' : 'start'} it.
        </InfoNote>
      ) : null}

      {/* Step 2: complete (actual material / qty / unit can differ from TM's) */}
      {canAct && !editing && started ? (
        <SectionCard
          title={isInward ? 'Actual Unloading · माल उतरा' : 'Actual Loading'}
          icon="package-variant-closed"
          tone="green"
        >
          <Text style={styles.started}>
            {isInward ? 'Unloading' : 'Loading'} started{' '}
            {fmtTime(sel.loadingStartedAt)} ·{' '}
            {fmtDur(minsSince(sel.loadingStartedAt, now))} ago
          </Text>
          <Field
            label={
              isInward ? 'Actual unloaded material' : 'Actual loaded material'
            }
            required
            value={form.material}
            onChangeText={v => set('material', v)}
          />
          <Field
            label={
              isInward ? 'Actual unloaded quantity' : 'Actual loaded quantity'
            }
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
          {!unitOptions.length ? (
            <InfoNote icon="alert-circle-outline" tone="gold">
              No units in the Unit master – ask Admin to add units (KG, LTR…)
              before completing.
            </InfoNote>
          ) : null}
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
            label={isInward ? 'Unloading remarks' : 'Loading remarks'}
            value={form.remarks}
            onChangeText={v => set('remarks', v)}
            placeholder="Optional"
            multiline
          />
          <PhotoField
            photo={loadPhoto}
            label={isInward ? 'Unloading photo' : 'Loading photo'}
            title={isInward ? 'Unloading Photo' : 'Loading Photo'}
            placeholder={isInward ? 'Add unloading photo' : 'Add loading photo'}
            disabled={submitting}
          />
          <View style={styles.gap} />
          {isInward ? (
            <InfoNote icon="logout-variant" tone="gold">
              Inward material is not billed here. After unloading, the Gate
              exits the vehicle and the trip closes.
            </InfoNote>
          ) : (
            <InfoNote icon="file-send-outline" tone="blue">
              Accounts gets notified to enter bill & documents ({SLA.billing} min). Gate
              exit is allowed only after that.
            </InfoNote>
          )}
        </SectionCard>
      ) : null}

      {/* Completed – correct a wrong loading entry (until the bill is made) */}
      {isDone && fixing ? (
        <SectionCard title="Edit loading · लोडिंग बदलें" icon="pencil-outline">
          <Field
            label="Loaded material"
            required
            value={fix.material}
            onChangeText={v => setF('material', v)}
          />
          <Field
            label="Loaded quantity"
            required
            value={fix.qty}
            onChangeText={v => setF('qty', v.replace(/[^0-9.]/g, ''))}
            keyboardType="numeric"
          />
          <ChipSelect
            label="Unit"
            required
            options={unitOptions}
            value={fix.unit}
            onChange={v => setF('unit', v)}
          />
          <Field
            label="Loading remarks"
            value={fix.remark}
            onChangeText={v => setF('remark', v)}
            placeholder="Optional"
            multiline
          />
          <PhotoField
            photo={fixPhoto}
            label="New loading photo (only to replace)"
            title="Loading Photo"
            placeholder="Replace loading photo"
            disabled={submitting}
          />
        </SectionCard>
      ) : null}

      {canAct && isDone && !fixing ? (
        <TripCorrectionCard
          tripId={sel.id}
          step="LOADING"
          onEdit={startFix}
          onChanged={() =>
            navigation.popTo('MaterialLoading', {
              tab: 'loading',
              at: Date.now(),
            })
          }
        />
      ) : null}

      {/* Completed */}
      {isDone && !fixing ? (
        <>
          <InfoNote icon="check-decagram-outline" tone="green">
            {isInward ? 'Unloaded' : 'Loaded'} {sel.loadedMaterial || '-'} ·{' '}
            {sel.loadedQty || '-'} {sel.unit || ''}{' '}
            {sel.loadedAt ? `at ${fmtTime(sel.loadedAt)}` : ''}. Now:{' '}
            {isInward && sel.status === 'BILL_GENERATED'
              ? 'ready for gate exit'
              : getTripStatusLabel(sel.status)}
            .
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
