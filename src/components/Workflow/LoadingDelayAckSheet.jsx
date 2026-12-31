// Dispatch: "Acknowledge Delay" for a late loading / unloading.
// Reason + by when it will be done. Required before Start Loading on a late
// trip; both go to the Transport Manager and the trip reports.
// Used by Material Loading (list) and Loading Details.
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';

import colors from '../../themes/colors';
import { Sheet, Field, PrimaryButton, InfoNote } from './WorkflowUI';
import { DateTimeField } from '../Formparts';
import { acknowledgeTripDelay } from '../../api/trips';
import { toast } from '../../utils/workflow';

const DAY = 24 * 60 * 60 * 1000;

// Dispatch-stage acknowledgement: the last one given after the trip was assigned
export const loadingAckLog = trip => {
  const from = trip?.assignedAt ? new Date(trip.assignedAt).getTime() : 0;
  return [...(trip?.logs || [])]
    .reverse()
    .find(
      l =>
        l.action === 'ACKNOWLEDGE_DELAY' &&
        new Date(l.performedAt).getTime() >= from,
    );
};

// Expected time saved with the acknowledgement (log metadata)
export const ackExpectedBy = log => {
  try {
    const m = typeof log?.metadata === 'string' ? JSON.parse(log.metadata) : log?.metadata;
    return m?.expectedBy ? new Date(m.expectedBy) : null;
  } catch {
    return null;
  }
};

/**
 * @param {{ trip: { id, no, cu } | null, inward?: boolean, mustStart?: boolean,
 *   onClose: () => void, onDone: (ack: { by, reason, expectedBy }) => void }} props
 */
const LoadingDelayAckSheet = ({ trip, inward = false, mustStart = false, onClose, onDone }) => {
  const [reason, setReason] = useState('');
  const [time, setTime] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!trip) return;
    setReason('');
    setTime(new Date(Date.now() + 30 * 60 * 1000)); // default: in 30 min
  }, [trip]);

  const word = inward ? 'Unloading' : 'Loading';

  const save = async () => {
    if (reason.trim().length < 5) return toast('Enter a reason (min 5 characters)');
    if (!time) return toast('Select the expected date & time');
    if (time.getTime() < Date.now() - 60 * 1000) return toast('Expected time cannot be in the past');
    if (busy) return;
    setBusy(true);
    const res = await acknowledgeTripDelay({
      tripId: trip.id,
      delayReason: reason.trim(),
      expectedBy: time.toISOString(),
    });
    setBusy(false);
    if (!res.success) return toast(res.message || 'Could not acknowledge delay');
    toast(`Delay acknowledged – ${trip.no}`);
    onDone?.({ by: 'You', reason: reason.trim(), expectedBy: time });
  };

  return (
    <Sheet
      visible={!!trip}
      onClose={onClose}
      title="Acknowledge Delay"
      subtitle={trip ? `${trip.no} · ${trip.cu || word}` : ''}
    >
      <InfoNote icon="clock-alert-outline" tone="blue">
        {word} SLA exceeded. Record why it is late
        {mustStart ? ` – then you can start ${word.toLowerCase()}` : ''}. The
        Transport Manager is updated and it shows in the reports.
      </InfoNote>
      <View style={styles.gap} />
      <Field
        label="Reason / loading update"
        required
        value={reason}
        onChangeText={setReason}
        placeholder="e.g. Material short, waiting from supplier"
        multiline
      />
      <Text style={styles.timeLabel}>
        {word} will be done by <Text style={styles.req}>*</Text>
      </Text>
      <DateTimeField
        value={time}
        onChange={setTime}
        minimumDate={new Date()}
        maximumDate={new Date(Date.now() + 7 * DAY)}
      />
      <View style={styles.gapBig} />
      <PrimaryButton
        label={busy ? 'Please wait…' : 'Acknowledge Delay'}
        icon="check-circle-outline"
        onPress={save}
        disabled={busy}
      />
    </Sheet>
  );
};

const styles = StyleSheet.create({
  gap: { height: 10 },
  gapBig: { height: 12 },
  timeLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.labelColor,
    marginTop: 12,
    marginBottom: 6,
  },
  req: { color: colors.requiredColor },
});

export default LoadingDelayAckSheet;
