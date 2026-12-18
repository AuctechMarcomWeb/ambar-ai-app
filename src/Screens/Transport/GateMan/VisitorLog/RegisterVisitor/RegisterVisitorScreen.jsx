// Gate entry – Other / Visitor (full screen form, opened from Visitor Log).
// Only entry & exit time – no SLA workflow.
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useDispatch } from 'react-redux';

import colors from '../../../../../themes/colors';
import useWorkflow from '../../../../../hooks/useWorkflow';
import { registerVisitor } from '../../../../../redux/slice/workflowSlice';
import { COMPANIES, VISITOR_TYPES, toast } from '../../../../../utils/workflow';
import { FormScreen } from '../../../../../components/FormScreen';
import {
  SectionCard,
  Field,
  ChipSelect,
  PrimaryButton,
} from '../../../../../components/Workflow/WorkflowUI';

const RegisterVisitorScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { userName } = useWorkflow();
  const [form, setForm] = useState({
    co: COMPANIES[0],
    ty: VISITOR_TYPES[0],
    no: '',
    nm: '',
    meet: '',
  });
  const set = (k, val) => setForm(p => ({ ...p, [k]: val }));

  const goBack = useCallback(() => navigation.goBack(), [navigation]);

  const submit = () => {
    if (!form.no.trim() || !form.nm.trim()) {
      toast('Vehicle number and visitor name required');
      return;
    }
    dispatch(registerVisitor({ ...form, user: userName }));
    toast('Entry recorded');
    navigation.goBack();
  };

  return (
    <FormScreen
      navigation={navigation}
      title="Visitor Entry"
      onBack={goBack}
      footer={
        <PrimaryButton
          label="Confirm entry"
          icon="account-check-outline"
          tone="purple"
          onPress={submit}
        />
      }
    >
      <SectionCard title="Gate Entry – Other / Visitor" icon="car-side">
        <Text style={styles.sub}>Only entry & exit time – no SLA workflow</Text>
        <ChipSelect
          label="Company"
          options={COMPANIES}
          value={form.co}
          onChange={v => set('co', v)}
        />
        <ChipSelect
          label="Vehicle type"
          options={VISITOR_TYPES}
          value={form.ty}
          onChange={v => set('ty', v)}
        />
        <Field
          label="Vehicle number"
          required
          value={form.no}
          onChangeText={v => set('no', v)}
          autoCapitalize="characters"
          placeholder="UP32 XX 0000"
        />
        <Field
          label="Visitor name"
          required
          value={form.nm}
          onChangeText={v => set('nm', v)}
          placeholder="Visitor name"
        />
        <Field
          label="Person to meet"
          value={form.meet}
          onChangeText={v => set('meet', v)}
          placeholder="Optional"
        />
      </SectionCard>
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  sub: { fontSize: 12, color: colors.textSecondary },
});

export default RegisterVisitorScreen;
