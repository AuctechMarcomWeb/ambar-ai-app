// Driver – Add trip expense (full screen; keyboard-safe via FormScreen).
// Opened from the driver dashboard after Gate-Out. params: { tripId, tripNumber }
import React, { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import colors from '../../../../themes/colors';
import { FormScreen } from '../../../../components/FormScreen';
import {
  SectionCard,
  Field,
  ChipSelect,
  PrimaryButton,
} from '../../../../components/Workflow/WorkflowUI';
import { addTripExpense } from '../../../../api/trips';
import usePhotoUpload from '../../../../hooks/usePhotoUpload';
import PhotoField, {
  photoBlocksSubmit,
  photoButtonLabel,
} from '../../../../components/PhotoField/PhotoField';
import { toast } from '../../../../utils/workflow';

// One tap fills the description
const QUICK = ['Toll', 'Diesel', 'Food', 'Parking', 'Repair', 'Other'];

const AddExpenseScreen = ({ navigation, route }) => {
  const { tripId, tripNumber } = route?.params || {};
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const receipt = usePhotoUpload(); // optional, uploads as soon as picked
  const [submitting, setSubmitting] = useState(false);

  const goBack = useCallback(() => {
    if (!submitting) navigation.goBack();
  }, [navigation, submitting]);

  const save = async () => {
    if (submitting || !tripId) return;
    const value = parseFloat(amount);
    if (!(value > 0)) return toast('Enter a valid amount · सही रकम डालें');
    if (!description.trim()) {
      return toast('Enter description (Toll, Diesel…) · विवरण डालें');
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
        description: description.trim(),
        expenseDate: new Date().toISOString(),
        ...(receiptPhoto ? { receiptPhoto } : {}),
      });
      if (!res.success) {
        Alert.alert('Expense', res.message || 'Could not add expense.');
        return;
      }
      toast(`₹${value} added · खर्चा जुड़ गया`);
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

        <ChipSelect
          label="Type · किस चीज़ का"
          options={QUICK}
          value={QUICK.includes(description) ? description : ''}
          onChange={v => setDescription(v)}
        />
        <Field
          label="Description · विवरण"
          required
          value={description}
          onChangeText={setDescription}
          placeholder="e.g. Toll, Diesel, Food"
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

export default AddExpenseScreen;
