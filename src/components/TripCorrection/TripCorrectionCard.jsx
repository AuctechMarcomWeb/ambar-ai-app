// "Made a mistake?" card: Edit / Cancel your own trip step until the next
// role acts, then shows it as locked. Loads the fresh trip itself so the
// buttons never act on stale list data. Cancel asks for a reason.
//
// <TripCorrectionCard tripId step="GATE_IN" onEdit={trip => ...} onChanged={trip => ...} />
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';

import colors from '../../themes/colors';
import { getTripById, undoTripStep } from '../../api/trips';
import { toast } from '../../utils/workflow';
import { CORRECTION_STEPS, correctionState } from '../../utils/tripCorrection';
import { useModalKeyboard } from '../../hooks/useKeyboardHeight';

const TripCorrectionCard = ({
  tripId,
  step,
  trip: tripProp, // optional: already-fresh trip (skips the fetch)
  onEdit, // (trip) => void · omit to hide Edit
  onChanged, // (trip) => void · after a cancel
  style,
}) => {
  const cfg = CORRECTION_STEPS[step];
  const [trip, setTrip] = useState(tripProp || null);
  const [askReason, setAskReason] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const modalKb = useModalKeyboard(0.7);

  useFocusEffect(
    useCallback(() => {
      if (tripProp) {
        setTrip(tripProp);
        return;
      }
      if (!tripId) return;
      let alive = true;
      getTripById(tripId).then(res => {
        if (alive && res.success) setTrip(res.data);
      });
      return () => {
        alive = false;
      };
    }, [tripId, tripProp]),
  );

  const state = correctionState(trip, step);
  if (!cfg || state === 'na') return null;

  const doUndo = async () => {
    if (reason.trim().length < 3) {
      return toast('Reason likhein (min 3 letters) · कारण लिखें');
    }
    setBusy(true);
    try {
      const res = await undoTripStep({
        tripId: trip.id,
        step,
        reason: reason.trim(),
      });
      setBusy(false);
      if (!res.success) {
        console.error('Undo failed:', res);
        return toast(res.message || `Could not cancel ${cfg.label}`);
      }
      toast(res.message || `${cfg.label} cancelled`);
      setAskReason(false);
      setReason('');
      setTrip(res.data || trip);
      onChanged?.(res.data);
    } catch (err) {
      setBusy(false);
      console.error('Undo error:', err);
      toast(err?.message || `Error cancelling ${cfg.label}`);
    }
  };

  if (state === 'locked') {
    return (
      <View style={[styles.card, styles.lockedCard, style]}>
        <MaterialCommunityIcons
          name="lock-outline"
          size={18}
          color={colors.textMuted}
        />
        <Text style={styles.lockedText}>
          {cfg.label} is locked – {cfg.next} has already acted.{'\n'}
          <Text style={styles.lockedHi}>
            {cfg.labelHi} अब नहीं बदल सकते – {cfg.nextHi} ने काम शुरू कर दिया।
          </Text>
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.card, style]}>
      <View style={styles.head}>
        <MaterialCommunityIcons
          name="alert-circle-outline"
          size={18}
          color={colors.warning}
        />
        <View style={styles.flex1}>
          <Text style={styles.title}>Made a mistake? · गलती हुई?</Text>
          <Text style={styles.sub}>
            You can {cfg.undoOnly ? 'cancel' : 'edit or cancel'} the{' '}
            {cfg.label.toLowerCase()} until {cfg.next} acts.{'\n'}
            {cfg.nextHi} के काम शुरू करने तक ही बदल सकते हैं।
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        {onEdit && !cfg.undoOnly ? (
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.btn, styles.editBtn]}
            onPress={() => onEdit(trip)}
          >
            <MaterialCommunityIcons
              name="pencil-outline"
              size={16}
              color={colors.accent}
            />
            <Text style={[styles.btnText, { color: colors.accent }]}>
              Edit · बदलें
            </Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.btn, styles.cancelBtn]}
          onPress={() => setAskReason(true)}
        >
          <MaterialCommunityIcons
            name="undo-variant"
            size={16}
            color={colors.danger}
          />
          <Text style={[styles.btnText, { color: colors.danger }]}>
            Cancel {cfg.label} · रद्द करें
          </Text>
        </TouchableOpacity>
      </View>

      {/* Reason (small, one field) */}
      <Modal
        visible={askReason}
        transparent
        animationType="fade"
        onRequestClose={() => !busy && setAskReason(false)}
      >
        <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
          <View style={[styles.modalCard, { maxHeight: modalKb.maxHeight }]}>
            <Text style={styles.modalTitle}>
              Cancel {cfg.label}? · {cfg.labelHi} रद्द करें?
            </Text>
            <Text style={styles.modalSub}>
              The trip goes back one step and everyone involved is notified.
              {'\n'}ट्रिप एक स्टेप पीछे जाएगी और सबको सूचना जाएगी।
            </Text>
            <Text style={styles.label}>
              Reason · कारण <Text style={styles.req}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={reason}
              onChangeText={setReason}
              placeholder="e.g. Wrong customer selected"
              placeholderTextColor={colors.placeHolderColor}
              cursorColor={colors.cursorColor}
              multiline
              autoFocus
              maxLength={500}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.btn, styles.keepBtn]}
                onPress={() => setAskReason(false)}
                disabled={busy}
              >
                <Text style={[styles.btnText, { color: colors.textSecondary }]}>
                  Keep · रहने दें
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.confirmBtn]}
                onPress={doUndo}
                disabled={busy}
              >
                {busy ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={[styles.btnText, { color: colors.white }]}>
                    Yes, cancel · हाँ, रद्द करें
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  card: {
    backgroundColor: colors.cardColor,
    borderRadius: 16,
    padding: 12,
    marginTop: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  lockedCard: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    borderColor: colors.neutral.border,
    backgroundColor: colors.cardColorLight,
  },
  lockedText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.textSecondary,
    lineHeight: 18,
  },
  lockedHi: { fontWeight: '700' },
  head: { flexDirection: 'row', gap: 8 },
  title: { fontSize: 14, fontWeight: '800', color: colors.TitleColor },
  sub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  editBtn: { borderColor: colors.accent, backgroundColor: colors.primaryBg },
  cancelBtn: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerBg || colors.cardColor,
  },
  btnText: { fontSize: 12.5, fontWeight: '800' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalCard: { backgroundColor: colors.white, borderRadius: 16, padding: 16 },
  modalTitle: { fontSize: 16.5, fontWeight: '800', color: colors.TitleColor },
  modalSub: {
    fontSize: 12.5,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.labelColor,
    marginTop: 12,
    marginBottom: 6,
  },
  req: { color: colors.requiredColor },
  input: {
    minHeight: 70,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    padding: 10,
    fontSize: 14,
    color: colors.TitleColor,
    textAlignVertical: 'top',
  },
  modalActions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  keepBtn: { borderColor: colors.neutral.border },
  confirmBtn: { borderColor: colors.danger, backgroundColor: colors.danger },
});

export default TripCorrectionCard;
