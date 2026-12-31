// Gate exit – the gate types every invoice number from the driver's papers.
// Each number is checked on the server while typing ("Invoice galat hai" if it
// is not on this trip). The real invoice numbers are never sent to the gate:
// the server only answers match / no match and how many invoices the trip has.
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../../../themes/colors';
import { verifyTripInvoice } from '../../../../api/trips';

const norm = v => String(v || '').replace(/\s+/g, '').toUpperCase();
const CHECK_DELAY = 450; // ms after the last key press

/**
 * @param {{ tripId: string, total: number, disabled?: boolean,
 *   onChange: (s: { numbers: string[], ready: boolean }) => void }} props
 */
const InvoiceCheck = ({ tripId, total, disabled, onChange }) => {
  const [rows, setRows] = useState([{ value: '', state: 'empty' }]);
  const timers = useRef({});
  // Ignore answers to an older value of the same row
  const latest = useRef({});

  useEffect(() => {
    const t = timers.current;
    return () => Object.values(t).forEach(clearTimeout);
  }, []);

  // Tell the parent what can be sent + whether exit is allowed
  useEffect(() => {
    const ok = rows.filter(r => r.state === 'ok').map(r => norm(r.value));
    const unique = [...new Set(ok)];
    const bad = rows.some(r => r.state === 'bad' || r.state === 'dup');
    const checking = rows.some(r => r.state === 'checking');
    onChange({
      numbers: unique,
      ready: !bad && !checking && total > 0 && unique.length >= total,
    });
  }, [rows, total, onChange]);

  const setRow = (i, patch) =>
    setRows(list => list.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const check = async (i, value) => {
    latest.current[i] = value;
    let res;
    try {
      res = await verifyTripInvoice({ tripId, invoiceNumber: value });
    } catch {
      res = null;
    }
    if (latest.current[i] !== value) return; // typed again meanwhile
    if (!res?.success) return setRow(i, { state: 'error' });
    setRow(i, { state: res.data?.match ? 'ok' : 'bad' });
  };

  const onType = (i, value) => {
    clearTimeout(timers.current[i]);
    const n = norm(value);
    if (!n) {
      latest.current[i] = '';
      return setRow(i, { value, state: 'empty' });
    }
    // Same number in another box
    const dup = rows.some((r, j) => j !== i && norm(r.value) === n);
    if (dup) {
      latest.current[i] = '';
      return setRow(i, { value, state: 'dup' });
    }
    setRow(i, { value, state: 'checking' });
    timers.current[i] = setTimeout(() => check(i, value), CHECK_DELAY);
  };

  const add = () =>
    setRows(list =>
      list.length >= Math.max(total, 1) ? list : [...list, { value: '', state: 'empty' }],
    );
  const remove = i => {
    // Row indexes shift: drop pending checks so no answer lands on the wrong row
    Object.values(timers.current).forEach(clearTimeout);
    timers.current = {};
    latest.current = {};
    const next =
      rows.length === 1
        ? [{ value: '', state: 'empty' }]
        : rows.filter((_, j) => j !== i);
    setRows(next);
    // Rows that were still waiting are checked again
    next.forEach((r, j) => {
      if (r.state === 'checking') {
        timers.current[j] = setTimeout(() => check(j, r.value), CHECK_DELAY);
      }
    });
  };

  const okCount = rows.filter(r => r.state === 'ok').length;

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>
        Invoice number{total > 1 ? 's' : ''} from driver
        <Text style={styles.req}> *</Text>
      </Text>
      <Text style={styles.sub}>
        {total > 1
          ? `This trip has ${total} invoices – enter all of them.`
          : 'Type the invoice number from the driver’s papers.'}
      </Text>

      {rows.map((r, i) => (
        <View key={i} style={styles.rowWrap}>
          <View style={styles.row}>
            <TextInput
              style={[
                styles.input,
                r.state === 'ok' && styles.inputOk,
                (r.state === 'bad' || r.state === 'dup') && styles.inputBad,
              ]}
              value={r.value}
              onChangeText={v => onType(i, v)}
              placeholder={total > 1 ? `Invoice ${i + 1}` : 'Invoice number'}
              placeholderTextColor={colors.placeHolderColor}
              cursorColor={colors.cursorColor}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={60}
              editable={!disabled}
            />
            <View style={styles.stateIcon}>
              {r.state === 'checking' ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : r.state === 'ok' ? (
                <MaterialCommunityIcons name="check-circle" size={22} color={colors.success} />
              ) : r.state === 'bad' || r.state === 'dup' ? (
                <MaterialCommunityIcons name="alert-circle" size={22} color={colors.danger} />
              ) : null}
            </View>
            {rows.length > 1 ? (
              <TouchableOpacity
                onPress={() => remove(i)}
                hitSlop={8}
                disabled={disabled}
                accessibilityLabel={`Remove invoice ${i + 1}`}
              >
                <MaterialCommunityIcons name="close" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            ) : null}
          </View>
          {r.state === 'bad' ? (
            <Text style={styles.bad}>Invoice galat hai · यह इनवॉइस इस ट्रिप का नहीं है</Text>
          ) : r.state === 'dup' ? (
            <Text style={styles.bad}>Already entered above</Text>
          ) : r.state === 'error' ? (
            <Text style={styles.bad}>Could not check – try again</Text>
          ) : null}
        </View>
      ))}

      {rows.length < total ? (
        <TouchableOpacity
          onPress={add}
          style={styles.addBtn}
          disabled={disabled}
          accessibilityLabel="Add another invoice"
        >
          <MaterialCommunityIcons name="plus-circle-outline" size={20} color={colors.primary} />
          <Text style={styles.addText}>Add invoice</Text>
        </TouchableOpacity>
      ) : null}

      {total > 1 ? (
        <Text style={[styles.count, okCount >= total && styles.countOk]}>
          {okCount} of {total} matched
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { width: '100%', marginBottom: 16 },
  title: { fontSize: 13, fontWeight: '700', color: colors.labelColor },
  req: { color: colors.requiredColor },
  sub: { fontSize: 12, color: colors.textSecondary, marginTop: 2, marginBottom: 4 },
  rowWrap: { marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: '700',
    color: colors.TitleColor,
    backgroundColor: colors.inputBg,
  },
  inputOk: { borderColor: colors.success },
  inputBad: { borderColor: colors.danger },
  stateIcon: { width: 24, alignItems: 'center' },
  bad: { fontSize: 12, fontWeight: '700', color: colors.danger, marginTop: 4 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: colors.primaryBg,
  },
  addText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  count: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginTop: 8 },
  countOk: { color: colors.success },
});

export default InvoiceCheck;
