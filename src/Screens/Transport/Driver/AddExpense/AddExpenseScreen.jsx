// Driver – Add trip expense (full screen; keyboard-safe via FormScreen).
// Opened from the driver dashboard after Gate-Out. params: { tripId, tripNumber }
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, ActivityIndicator, StyleSheet } from 'react-native';

import colors from '../../../../themes/colors';
import { FormScreen, SelectField } from '../../../../components/FormScreen';
import {
  SectionCard,
  Field,
  PrimaryButton,
} from '../../../../components/Workflow/WorkflowUI';
import { addTripExpense } from '../../../../api/trips';
import { getExpenseCategories } from '../../../../api/masters';
import usePhotoUpload from '../../../../hooks/usePhotoUpload';
import PhotoField, {
  photoBlocksSubmit,
  photoButtonLabel,
} from '../../../../components/PhotoField/PhotoField';
import { toast } from '../../../../utils/workflow';

const AddExpenseScreen = ({ navigation, route }) => {
  const { tripId, tripNumber } = route?.params || {};
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  // Expense type = Expense Category master (Admin → Masters → Expense Category)
  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(true);
  const [categoryId, setCategoryId] = useState('');

  useEffect(() => {
    let alive = true;
    getExpenseCategories().then(res => {
      if (!alive) return;
      if (res.success && Array.isArray(res.data)) setCategories(res.data);
      else toast(res.message || 'Could not load expense types');
      setCatLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const categoryOptions = useMemo(
    () =>
      categories.map(c => ({
        id: c.id,
        label: c.categoryName,
        sublabel: c.description || c.categoryCode || '',
      })),
    [categories],
  );
  const categoryName =
    categoryOptions.find(c => c.id === categoryId)?.label || '';
  const receipt = usePhotoUpload(); // optional, uploads as soon as picked
  const [submitting, setSubmitting] = useState(false);

  const goBack = useCallback(() => {
    if (!submitting) navigation.goBack();
  }, [navigation, submitting]);

  const save = async () => {
    if (submitting || !tripId) return;
    const value = parseFloat(amount);
    if (!(value > 0)) return toast('Enter a valid amount · सही रकम डालें');
    if (!categoryId) {
      return toast('Select expense type · खर्चे का प्रकार चुनें');
    }

    if (photoBlocksSubmit(receipt, false)) {
      return toast('Wait for the receipt upload, or remove it');
    }
    const receiptPhoto = receipt.ready ? receipt.url : null;

    setSubmitting(true);
    try {
      const res = await addTripExpense({
        tripId,
        amount: value,
        expenseCategoryId: categoryId,
        // Description is optional for the driver: the type name is enough
        description: description.trim() || categoryName,
        expenseDate: new Date().toISOString(),
        ...(receiptPhoto ? { receiptPhoto } : {}),
      });
      if (!res.success) {
        Alert.alert('Expense', res.message || 'Could not add expense.');
        return;
      }
      toast(`${categoryName} ₹${value} added · खर्चा जुड़ गया`);
      navigation.goBack(); // dashboard refreshes on focus
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormScreen
      navigation={navigation}
      title="Add Expense"
      onBack={goBack}
      footer={
        <PrimaryButton
          label={
            submitting
              ? 'Saving…'
              : photoButtonLabel(receipt, false, 'Save Expense · सेव करें')
          }
          icon="content-save-outline"
          onPress={save}
          disabled={submitting || photoBlocksSubmit(receipt, false)}
        />
      }
    >
      <SectionCard
        title={`Trip Expense · खर्चा${tripNumber ? ` · ${tripNumber}` : ''}`}
        icon="cash-multiple"
        tone="green"
      >
        <Field
          label="Amount (₹) · रकम"
          required
          value={amount}
          onChangeText={v => setAmount(v.replace(/[^0-9.]/g, ''))}
          keyboardType="numeric"
          placeholder="0.00"
          autoFocus
        />

        <SelectField
          label="Expense type · खर्चे का प्रकार"
          required
          icon="tag-outline"
          value={categoryId}
          placeholder={catLoading ? 'Loading…' : 'Select expense type'}
          options={categoryOptions}
          emptyText="No expense types. Ask Admin to add them in Expense Category."
          onSelect={o => setCategoryId(o.id)}
          disabled={catLoading}
        />
        {catLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : null}
        <Field
          label="Description · विवरण (optional)"
          value={description}
          onChangeText={setDescription}
          placeholder="e.g. Toll plaza name, pump name"
        />

        <PhotoField
          photo={receipt}
          label="Receipt photo · रसीद"
          title="Receipt Photo"
          placeholder="Add receipt photo"
          disabled={submitting}
        />
      </SectionCard>
    </FormScreen>
  );
};

const styles = StyleSheet.create({ loader: { marginVertical: 6 } });

export default AddExpenseScreen;
