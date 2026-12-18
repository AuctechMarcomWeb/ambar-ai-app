// Unit Master – Add / Edit unit (full screen form).
// params.unit present → edit mode (save, activate/deactivate, delete).
import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../../../themes/colors';
import { toast } from '../../../../utils/workflow';
import { FormScreen } from '../../../../components/FormScreen';
import {
  SectionCard,
  Field,
  ChipSelect,
  PrimaryButton,
  GhostButton,
  InfoNote,
} from '../../../../components/Workflow/WorkflowUI';
import {
  createUnit,
  updateUnit,
  updateUnitStatus,
  deleteUnit,
} from '../../../../api/units';

// Same categories as the existing DB / web admin units
const CATEGORIES = ['Weight', 'Volume', 'Count', 'Length'];

const UnitFormScreen = ({ navigation, route }) => {
  const editing = route?.params?.unit || null;
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    unitSymbol: editing?.unitSymbol || '',
    unitName: editing?.unitName || '',
    unitCategory: editing?.unitCategory || '',
    description: editing?.description || '',
  });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const goBack = useCallback(() => {
    if (!submitting) navigation.goBack();
  }, [navigation, submitting]);

  // Runs an API call; on success → toast + back to the list (it reloads on focus)
  const run = async (fn, successMsg) => {
    if (submitting) return;
    setSubmitting(true);
    const res = await fn();
    setSubmitting(false);
    if (!res.success) {
      toast(res.message || 'Request failed');
      return;
    }
    toast(successMsg);
    navigation.goBack();
  };

  const onSave = () => {
    const unitSymbol = form.unitSymbol.trim().toUpperCase();
    const unitName = form.unitName.trim();
    const description = form.description.trim();
    const unitCategory = form.unitCategory;
    if (!unitSymbol) return toast('Enter unit symbol (e.g. KG)');
    if (!unitName) return toast('Enter unit name (e.g. Kilogram)');

    if (!editing) {
      return run(
        () =>
          createUnit({
            unitSymbol,
            unitName,
            ...(unitCategory ? { unitCategory } : {}),
            ...(description ? { description } : {}),
          }),
        `Unit ${unitSymbol} created`,
      );
    }

    const changes = {};
    if (unitSymbol !== editing.unitSymbol) changes.unitSymbol = unitSymbol;
    if (unitName !== editing.unitName) changes.unitName = unitName;
    if (unitCategory !== (editing.unitCategory || '')) {
      changes.unitCategory = unitCategory || null;
    }
    if (description !== (editing.description || '')) {
      changes.description = description || null;
    }
    if (!Object.keys(changes).length) {
      toast('No changes');
      return navigation.goBack();
    }
    return run(
      () => updateUnit(editing.id, changes),
      `Unit ${unitSymbol} updated`,
    );
  };

  const onToggleStatus = () => {
    const next = editing.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    run(
      () => updateUnitStatus(editing.id, next),
      `${editing.unitSymbol} ${
        next === 'ACTIVE' ? 'activated' : 'deactivated'
      }`,
    );
  };

  const onDelete = () => {
    Alert.alert(
      'Delete Unit',
      `Delete ${editing.unitSymbol} – ${editing.unitName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            run(() => deleteUnit(editing.id), `${editing.unitSymbol} deleted`),
        },
      ],
    );
  };

  return (
    <FormScreen
      navigation={navigation}
      title={editing ? `Edit ${editing.unitSymbol}` : 'Add Unit'}
      onBack={goBack}
      footer={
        <PrimaryButton
          label={
            submitting ? 'Saving…' : editing ? 'Save changes' : 'Create unit'
          }
          icon="content-save-outline"
          onPress={onSave}
          disabled={submitting}
        />
      }
    >
      <SectionCard
        title={editing ? editing.unitId || 'Unit' : 'New Unit'}
        icon="scale-balance"
        tone="green"
      >
        <Text style={styles.sub}>
          {editing
            ? 'Update the unit used in trip & material dropdowns'
            : 'New unit for trip & material dropdowns'}
        </Text>
        <Field
          label="Unit symbol"
          required
          value={form.unitSymbol}
          onChangeText={v => set('unitSymbol', v.toUpperCase())}
          placeholder="e.g. KG"
          autoCapitalize="characters"
          maxLength={20}
        />
        <Field
          label="Unit name"
          required
          value={form.unitName}
          onChangeText={v => set('unitName', v)}
          placeholder="e.g. Kilogram"
          maxLength={100}
        />
        <ChipSelect
          label="Category"
          options={CATEGORIES}
          value={form.unitCategory}
          // Tap the selected chip again to clear it
          onChange={v => set('unitCategory', v === form.unitCategory ? '' : v)}
        />
        <Field
          label="Description"
          value={form.description}
          onChangeText={v => set('description', v)}
          placeholder="Optional"
          maxLength={500}
          multiline
        />
      </SectionCard>

      {editing ? (
        <SectionCard title="Status" icon="toggle-switch-outline" tone="gold">
          {editing.status === 'INACTIVE' ? (
            <InfoNote icon="eye-off-outline" tone="gold">
              Inactive units will not appear in the Transport Manager / Dispatch
              dropdown.
            </InfoNote>
          ) : null}
          <View style={styles.actions}>
            <GhostButton
              label={editing.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
              icon={
                editing.status === 'ACTIVE'
                  ? 'toggle-switch-off-outline'
                  : 'toggle-switch-outline'
              }
              onPress={onToggleStatus}
              style={styles.toggleBtn}
            />
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onDelete}
              style={styles.deleteBtn}
              disabled={submitting}
            >
              <MaterialCommunityIcons
                name="delete-outline"
                size={18}
                color={colors.danger}
              />
              <Text style={styles.deleteText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </SectionCard>
      ) : null}
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  sub: { fontSize: 12, color: colors.textSecondary },
  actions: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  toggleBtn: { flex: 1, justifyContent: 'center', paddingVertical: 11 },
  deleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.dangerBg,
  },
  deleteText: { fontSize: 13, fontWeight: '800', color: colors.danger },
});

export default UnitFormScreen;
