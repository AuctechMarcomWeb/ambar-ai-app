// Dispatch Manager – Loading details (full screen, opened from Material Loading).
// TRIP_ASSIGNED: choose / change the customer (outward) · start loading ·
//   complete with loading photo (+ remark). Material section is removed: the
//   photo is the proof of what was loaded.
//   Customer rule: Own / Rental vehicle → change freely. Private vehicle → an
//   already chosen customer changes only with a remark (why).
// Completed trips: read-only summary (photo / remark can be corrected until the bill).
// Only Dispatch can act. Transport Manager (and others) see the same screen read-only.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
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
import { FormScreen, SelectField } from '../../../../components/FormScreen';
import {
  SectionCard,
  SlaBar,
  Field,
  PrimaryButton,
  GhostButton,
  InfoNote,
  Sheet,
} from '../../../../components/Workflow/WorkflowUI';
import LoadingDelayAckSheet from '../../../../components/Workflow/LoadingDelayAckSheet';
import {
  revertTripLoadingStart,
  startTripLoading,
  completeTripLoading,
  updateDispatchDetails,
  editTripStep,
} from '../../../../api/trips';
import TripCorrectionCard from '../../../../components/TripCorrection/TripCorrectionCard';
import { getCustomers } from '../../../../api/masters';
import QuickAddCustomer from '../../../../components/QuickAdd/QuickAddCustomer';
import PhotoFileList from '../../../../components/PhotoField/PhotoFileList';
import { getTripStatusLabel } from '../../../../utils/trip';
import { hasRole, ROLE } from '../../../../config/roles';
import useMultiPhotoUpload from '../../../../hooks/useMultiPhotoUpload';
import MultiPhotoField, {
  multiPhotoBlocksSubmit,
  multiPhotoButtonLabel,
} from '../../../../components/PhotoField/MultiPhotoField';

const MAX_PHOTOS = 5;

const DONE_STATUSES = [
  'LOADING_COMPLETE',
  'BILL_GENERATED',
  'GATE_OUT_COMPLETE',
];

const customerAddress = c =>
  c?.shippingAddress || c?.billingAddress || [c?.city, c?.state].filter(Boolean).join(', ') || '';

const LoadingDetailsScreen = ({ navigation, route }) => {
  const now = useNow();
  // Loading / unloading actions belong to Dispatch (and the Fleet Controller)
  const canAct = useSelector(s =>
    hasRole(s.user?.user || s.user?.profile, [ROLE.DISPATCH, ROLE.FLEET_CONTROLLER]),
  );
  // Local copy: updated after start / edit so the screen moves to the next step
  const [sel, setSel] = useState(route?.params?.row || {});
  const [submitting, setSubmitting] = useState(false);
  const [remarks, setRemarks] = useState('');

  // 1–5 loading photos are required to complete (each uploads as soon as it is picked)
  const loadPhoto = useMultiPhotoUpload(MAX_PHOTOS);
  const fixPhoto = useMultiPhotoUpload(MAX_PHOTOS);
  // Correct a completed loading (until Accounts makes the bill)
  const [fixing, setFixing] = useState(false);
  const [fixRemark, setFixRemark] = useState('');

  // Customer (outward)
  const [customers, setCustomers] = useState([]);
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [cust, setCust] = useState({ id: '', remark: '' });
  // Private vehicle: popup asks the reason before the customer can be changed
  const [privateAsk, setPrivateAsk] = useState(false);
  const [privateRemark, setPrivateRemark] = useState('');
  // Customer not in the list → add it here
  const [addingCust, setAddingCust] = useState(false);

  const isAssigned = sel.status === 'TRIP_ASSIGNED';
  const isDone = DONE_STATUSES.includes(sel.status);
  const started = isAssigned && !!sel.loadingStartedAt;
  // Late (Loading SLA passed): first acknowledge why, then Start Loading opens
  const late = isAssigned && minsSince(sel.ts, now) > SLA.loading;
  const needAck = late && !started && !sel.ack;
  const [ackOpen, setAckOpen] = useState(false);
  // Start Loading tapped by mistake → revert (reason required)
  const [revertOpen, setRevertOpen] = useState(false);
  const [revertReason, setRevertReason] = useState('');
  // Inward = the vehicle brings material IN: the factory step is unloading
  const isInward = sel.movementCategory === 'INLOADING';
  const customerId = sel.trip?.customerId || '';
  const ownership = String(sel.trip?.vehicle?.ownershipType || '');
  const isPrivate = ownership.toLowerCase() === 'private';
  const needCustomer = !isInward && !customerId;
  const canEditCustomer = canAct && isAssigned && !isInward;

  useEffect(() => {
    if (isInward) return;
    getCustomers().then(res => {
      if (res.success && Array.isArray(res.data)) setCustomers(res.data);
    });
  }, [isInward]);

  const customerOptions = useMemo(
    () =>
      customers.map(c => ({
        id: c.id,
        label: c.partyName || c.partyCode || 'Customer',
        sublabel: [c.partyCode, c.city].filter(Boolean).join(' • '),
      })),
    [customers],
  );
  const pickedCustomer = customers.find(c => c.id === cust.id);
  // Private vehicle: changing an already chosen customer needs a remark
  const remarkNeeded = isPrivate && !!customerId && cust.id && cust.id !== customerId;

  const completeReady = (isInward || !!customerId) && loadPhoto.ready;
  const doneLoadingPhotos = sel.loadingPhotos?.length
    ? sel.loadingPhotos
    : sel.loadingPhoto
    ? [sel.loadingPhoto]
    : [];

  const goBack = useCallback(() => {
    if (submitting) return;
    if (editingCustomer) return setEditingCustomer(false);
    navigation.goBack();
  }, [navigation, submitting, editingCustomer]);

  const openCustomerEdit = (remark = '') => {
    setCust({ id: customerId, remark });
    setAddingCust(false);
    setEditingCustomer(true);
  };

  // Private vehicle with a customer already chosen → reason first (popup)
  const startCustomerEdit = () => {
    if (isPrivate && customerId) {
      setPrivateRemark('');
      setPrivateAsk(true);
      return;
    }
    openCustomerEdit();
  };

  const confirmPrivateChange = () => {
    if (privateRemark.trim().length < 5) {
      return toast('Write the reason (min 5 characters)');
    }
    setPrivateAsk(false);
    openCustomerEdit(privateRemark.trim());
  };


  const saveCustomer = async () => {
    if (submitting) return;
    if (!cust.id) return toast('Select a customer');
    if (cust.id === customerId) {
      setEditingCustomer(false);
      return toast('No changes');
    }
    if (remarkNeeded && cust.remark.trim().length < 5) {
      return toast('Private vehicle: write why the customer is changed');
    }
    setSubmitting(true);
    let res;
    try {
      res = await updateDispatchDetails({
        tripId: sel.id,
        customerId: cust.id,
        ...(cust.remark.trim() ? { remark: cust.remark.trim() } : {}),
      });
    } finally {
      setSubmitting(false);
    }
    if (!res?.success) return toast(res?.message || 'Could not save the customer');
    const t = res.data || {};
    setSel(p => ({
      ...p,
      trip: { ...(p.trip || {}), ...t, vehicle: t.vehicle || p.trip?.vehicle },
      cu: t.customer?.partyName || pickedCustomer?.partyName || p.cu,
      location: t.deliveryLocation || customerAddress(pickedCustomer) || p.location,
    }));
    setEditingCustomer(false);
    toast(res.message || 'Customer saved');
  };

  const onStart = async () => {
    if (submitting) return;
    if (!sel.id) return toast('Trip missing – go back and open it again');
    setSubmitting(true);
    try {
      const res = await startTripLoading({ tripId: sel.id });
      if (!res.success) return toast(res.message || 'Could not start loading');
      toast(`${isInward ? 'Unloading' : 'Loading'} started – ${sel.no}`);
      // Stay here: the complete form shows next
      setSel(p => ({ ...p, loadingStartedAt: Date.now() }));
    } finally {
      setSubmitting(false);
    }
  };

  const onRevert = async () => {
    if (submitting) return;
    if (revertReason.trim().length < 5) return toast('Enter a reason (min 5 characters)');
    setSubmitting(true);
    try {
      const res = await revertTripLoadingStart({ tripId: sel.id, reason: revertReason.trim() });
      if (!res.success) return toast(res.message || 'Could not revert');
      toast(res.message || 'Reverted – back to Waiting');
      setRevertOpen(false);
      setRevertReason('');
      // Back to the Start step (a late trip keeps its acknowledgement)
      setSel(p => ({ ...p, loadingStartedAt: 0 }));
    } finally {
      setSubmitting(false);
    }
  };

  const onComplete = async () => {
    if (submitting) return;
    if (!sel.id) return toast('Trip missing – go back and open it again');
    if (!isInward && !customerId) return toast('Select the customer first');
    if (multiPhotoBlocksSubmit(loadPhoto, true)) {
      return toast(
        loadPhoto.uploading
          ? 'Wait for the photo upload'
          : loadPhoto.failed
          ? 'A photo failed – retry or remove it'
          : 'Add at least one loading photo',
      );
    }
    setSubmitting(true);
    try {
      const res = await completeTripLoading({
        tripId: sel.id,
        loadingPhotos: loadPhoto.urls,
        ...(remarks.trim() ? { loadingRemark: remarks.trim() } : {}),
      });
      if (!res.success)
        return toast(res.message || 'Could not complete loading');

      toast(isInward ? 'Unloading complete – ready for gate exit' : 'Loading complete – sent to Accounts');
      navigation.popTo('MaterialLoading', { tab: 'done', at: Date.now() });
    } finally {
      setSubmitting(false);
    }
  };

  const startFix = () => {
    setFixRemark(sel.trip?.loadingRemark || '');
    // Edit starts with the photos already uploaded: remove / add / keep
    fixPhoto.setExisting(doneLoadingPhotos);
    setFixing(true);
  };

  const saveFix = async () => {
    if (submitting) return;
    const changes = {};
    if (fixRemark.trim() !== (sel.trip?.loadingRemark || '')) {
      changes.loadingRemark = fixRemark.trim();
    }
    if (multiPhotoBlocksSubmit(fixPhoto, false)) {
      return toast('Wait for the photo upload, or remove it');
    }
    // At least one photo must stay
    if (!fixPhoto.count) return toast('Keep at least one loading photo');
    // Photo list changed (removed / added / order) → save the new list
    if (fixPhoto.urls.join('|') !== doneLoadingPhotos.join('|')) {
      changes.loadingPhotos = fixPhoto.urls;
    }

    if (!Object.keys(changes).length) {
      setFixing(false);
      return toast('No changes · कोई बदलाव नहीं');
    }
    setSubmitting(true);
    try {
      const res = await editTripStep({
        tripId: sel.id,
        step: 'LOADING',
        ...changes,
      });
      if (!res.success) return toast(res.message || 'Could not update');
      setSel(p => ({
        ...p,
        loadingPhoto: changes.loadingPhotos?.[0] || p.loadingPhoto,
        loadingPhotos: changes.loadingPhotos || p.loadingPhotos,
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
              : multiPhotoButtonLabel(fixPhoto, true, 'Save changes · सेव')
          }
          icon="content-save-outline"
          onPress={saveFix}
          disabled={submitting || multiPhotoBlocksSubmit(fixPhoto, true)}
          style={styles.flexBig}
        />
      </View>
    );
  } else if (editingCustomer) {
    footer = (
      <View style={styles.footerRow}>
        <GhostButton
          label="Cancel"
          icon="close"
          onPress={() => setEditingCustomer(false)}
          style={styles.cancelBtn}
        />
        <PrimaryButton
          label={submitting ? 'Saving…' : 'Save customer'}
          icon="content-save-outline"
          onPress={saveCustomer}
          disabled={submitting || !cust.id}
          style={styles.flexBig}
        />
      </View>
    );
  } else if (!canAct) {
    footer = null; // view only (Transport Manager etc.)
  } else if (needAck) {
    footer = (
      <PrimaryButton
        tone="red"
        label={`Acknowledge delay to start ${isInward ? 'unloading' : 'loading'}`}
        icon="hand-okay"
        onPress={() => setAckOpen(true)}
        disabled={submitting || !sel.id}
      />
    );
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
            : !isInward && !customerId
            ? 'Select customer first'
            : multiPhotoButtonLabel(
                loadPhoto,
                true,
                isInward ? 'Complete Unloading' : 'Complete & send to Accounts',
              )
        }
        icon="check-circle-outline"
        onPress={onComplete}
        disabled={submitting || !completeReady}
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
            {ownership ? ` · ${ownership}` : ''}
          </Text>
        </View>
      </View>

      {editingCustomer ? (
        <SectionCard
          title={customerId ? 'Change customer' : 'Select customer'}
          icon="account-tie-outline"
        >
          <SelectField
            label="Customer"
            required
            icon="account-tie-outline"
            value={cust.id}
            placeholder="Select customer"
            options={customerOptions}
            emptyText='No customer found. Use "Add customer" below.'
            onSelect={o => setCust(p => ({ ...p, id: o.id }))}
          />
          {!addingCust ? (
            <TouchableOpacity
              style={styles.addBtn}
              activeOpacity={0.8}
              onPress={() => setAddingCust(true)}
            >
              <MaterialCommunityIcons name="plus-circle-outline" size={18} color={colors.primary} />
              <Text style={styles.addText}>Customer not in the list? Add customer</Text>
            </TouchableOpacity>
          ) : (
            <QuickAddCustomer
              onAdded={c => {
                setCustomers(list =>
                  [...list, c].sort((a, b) => String(a.partyName).localeCompare(String(b.partyName))),
                );
                setCust(p => ({ ...p, id: c.id }));
                setAddingCust(false);
              }}
              onCancel={() => setAddingCust(false)}
            />
          )}
          {pickedCustomer ? (
            <Text style={styles.changeNote}>
              {customerAddress(pickedCustomer) || 'No address in Customer master'}
            </Text>
          ) : null}
          <Field
            label={remarkNeeded ? 'Reason for change (Private vehicle)' : 'Remark'}
            required={remarkNeeded}
            value={cust.remark}
            onChangeText={v => setCust(p => ({ ...p, remark: v }))}
            placeholder={remarkNeeded ? 'Why is the customer changed?' : 'Optional'}
            multiline
          />
          {isPrivate && customerId ? (
            <InfoNote icon="shield-alert-outline" tone="gold">
              Private vehicle: the customer can be changed only with a reason.
            </InfoNote>
          ) : null}
        </SectionCard>
      ) : (
        <SectionCard
          title="Trip Details"
          icon="clipboard-text-outline"
          tone="blue"
          actionLabel={canEditCustomer && customerId ? 'Change customer' : undefined}
          onAction={canEditCustomer && customerId ? startCustomerEdit : undefined}
        >
          {[
            ['account-outline', isInward ? 'Supplier' : 'Customer', isInward ? sel.cu : customerId ? sel.cu : 'Not selected'],
            ['map-marker-outline', 'Location', sel.location],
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
          {canEditCustomer && needCustomer ? (
            <PrimaryButton
              small
              tone="purple"
              label="Select customer"
              icon="account-search-outline"
              onPress={startCustomerEdit}
              style={styles.selectBtn}
            />
          ) : null}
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

      {/* Step 2: complete with photo (+ remark) */}
      {canAct && !editingCustomer && started ? (
        <SectionCard
          title={isInward ? 'Unloading photo · माल उतरा' : 'Loading photo'}
          icon="camera-outline"
          tone="green"
        >
          <View style={styles.startedRow}>
            <Text style={[styles.started, styles.flexBig]}>
              {isInward ? 'Unloading' : 'Loading'} started{' '}
              {fmtTime(sel.loadingStartedAt)} ·{' '}
              {fmtDur(minsSince(sel.loadingStartedAt, now))} ago
            </Text>
            <TouchableOpacity
              style={styles.revertBtn}
              activeOpacity={0.8}
              onPress={() => setRevertOpen(true)}
              disabled={submitting}
            >
              <MaterialCommunityIcons name="undo-variant" size={15} color={colors.danger} />
              <Text style={styles.revertText}>Revert</Text>
            </TouchableOpacity>
          </View>
          <MultiPhotoField
            photos={loadPhoto}
            required
            label={isInward ? 'Unloading photos' : 'Loading photos'}
            title={isInward ? 'Unloading Photo' : 'Loading Photo'}
            disabled={submitting}
          />
          <Field
            label={isInward ? 'Unloading remarks' : 'Loading remarks'}
            value={remarks}
            onChangeText={setRemarks}
            placeholder="Optional"
            multiline
          />
          <View style={styles.gap} />
          {isInward ? (
            <InfoNote icon="logout-variant" tone="gold">
              Inward material is not billed here. After unloading, the Gate
              exits the vehicle and the trip closes.
            </InfoNote>
          ) : needCustomer ? (
            <InfoNote icon="account-alert-outline" tone="gold">
              Select the customer above before completing loading.
            </InfoNote>
          ) : (
            <InfoNote icon="file-send-outline" tone="blue">
              Accounts gets notified to enter the invoice ({SLA.billing} min). Gate
              exit is allowed only after that.
            </InfoNote>
          )}
        </SectionCard>
      ) : null}

      {/* Completed – correct the photo / remark (until the bill is made) */}
      {isDone && fixing ? (
        <SectionCard title="Edit loading · लोडिंग बदलें" icon="pencil-outline">
          <Field
            label="Loading remarks"
            value={fixRemark}
            onChangeText={setFixRemark}
            placeholder="Optional"
            multiline
          />
          <MultiPhotoField
            photos={fixPhoto}
            label={isInward ? 'Unloading photos' : 'Loading photos'}
            required
            title="Loading Photo"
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
            {isInward ? 'Unloaded' : 'Loaded'}
            {sel.loadedAt ? ` at ${fmtTime(sel.loadedAt)}` : ''}
            {!isInward && sel.cu ? ` for ${sel.cu}` : ''}. Now:{' '}
            {isInward && sel.status === 'BILL_GENERATED'
              ? 'ready for gate exit'
              : getTripStatusLabel(sel.status)}
            .
          </InfoNote>
          {/* Opened again later: no big previews, only count + file names */}
          <PhotoFileList
            urls={doneLoadingPhotos}
            label={isInward ? 'Unloading' : 'Loading'}
          />
        </>
      ) : null}
      {/* Private vehicle: reason is required before the customer can be changed */}
      <Sheet
        visible={privateAsk}
        onClose={() => setPrivateAsk(false)}
        title="Change customer?"
        subtitle={`${sel.no || ''} · Private vehicle`}
      >
        <InfoNote icon="shield-alert-outline" tone="gold">
          This is a Private vehicle. The customer ({sel.cu || '-'}) can be changed
          only with a reason. It is saved in the trip history.
        </InfoNote>
        <Field
          label="Reason for change"
          required
          value={privateRemark}
          onChangeText={setPrivateRemark}
          placeholder="e.g. Customer cancelled, sent to another party"
          multiline
          maxLength={300}
        />
        <View style={styles.addRow}>
          <GhostButton
            label="Cancel"
            icon="close"
            onPress={() => setPrivateAsk(false)}
            style={styles.flex}
          />
          <PrimaryButton
            small
            label="Continue"
            icon="arrow-right"
            onPress={confirmPrivateChange}
            disabled={privateRemark.trim().length < 5}
            style={styles.flex}
          />
        </View>
      </Sheet>
      {/* Late: acknowledge first, then Start Loading opens */}
      <LoadingDelayAckSheet
        trip={ackOpen ? sel : null}
        inward={isInward}
        mustStart
        onClose={() => setAckOpen(false)}
        onDone={ack => {
          setAckOpen(false);
          setSel(p => ({ ...p, ack }));
        }}
      />

      {/* Start tapped by mistake → back to Waiting */}
      <Sheet
        visible={revertOpen}
        onClose={() => !submitting && setRevertOpen(false)}
        title={`Revert ${isInward ? 'unloading' : 'loading'} start`}
        subtitle={sel.no || ''}
      >
        <InfoNote icon="undo-variant" tone="gold">
          Use this only if Start was tapped by mistake. The vehicle goes back to
          Waiting. The Transport Manager is informed and it shows in the reports.
        </InfoNote>
        <Field
          label="Reason"
          required
          value={revertReason}
          onChangeText={setRevertReason}
          placeholder="e.g. Tapped by mistake, wrong vehicle"
          multiline
          maxLength={500}
        />
        <View style={styles.rowGap}>
          <GhostButton label="Cancel" icon="close" onPress={() => setRevertOpen(false)} disabled={submitting} style={styles.flexBig} />
          <PrimaryButton
            small
            tone="red"
            label={submitting ? 'Reverting…' : 'Revert'}
            icon="undo-variant"
            onPress={onRevert}
            disabled={submitting}
            style={styles.flexBig}
          />
        </View>
      </Sheet>
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  selectBtn: { marginTop: 10 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10 },
  addText: { fontSize: 12.5, fontWeight: '700', color: colors.primary },
  addRow: { flexDirection: 'row', gap: 10, marginTop: 14, alignItems: 'center' },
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
  startedRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  revertBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  revertText: { fontSize: 12, fontWeight: '700', color: colors.danger },
  rowGap: { flexDirection: 'row', gap: 10, marginTop: 12, alignItems: 'center' },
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
