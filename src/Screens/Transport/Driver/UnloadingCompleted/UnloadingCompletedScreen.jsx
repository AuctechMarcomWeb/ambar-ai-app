import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../../../components/common/LinearGradient';
import { useFocusEffect } from '@react-navigation/native';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import {
  INPUT_HEIGHT,
  INPUT_RADIUS,
  INPUT_PADDING_H,
  INPUT_PADDING_V,
} from '../../../../themes/metrics';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';
import { getMyActiveTrip, updateDriverStatus } from '../../../../api/trips';
import usePhotoUpload from '../../../../hooks/usePhotoUpload';
import PhotoField, {
  photoBlocksSubmit,
  photoButtonLabel,
} from '../../../../components/PhotoField/PhotoField';

const UnloadingCompletedScreen = ({ navigation }) => {
  const [actualQuantity, setActualQuantity] = useState('');
  const [remarks, setRemarks] = useState('');
  const [customerOTP, setCustomerOTP] = useState('');
  // Required proof photo – uploads as soon as it is picked
  const photo = usePhotoUpload();
  const [loading, setLoading] = useState(false);
  const [trip, setTrip] = useState(null);

  useFocusEffect(
    useCallback(() => {
      getMyActiveTrip().then(res => setTrip(res.success ? res.data : null));
    }, []),
  );

  const handleSubmitUnloading = async () => {
    if (loading) return;
    if (!trip?.id) {
      Alert.alert('No Active Trip', 'No active trip found for unloading.');
      return;
    }
    if (trip.status !== 'ARRIVED_AT_CUSTOMER') {
      Alert.alert(
        'Not Allowed',
        'Mark "Reached Customer" first, then complete unloading.',
      );
      return;
    }
    if (!actualQuantity.trim()) {
      Alert.alert('Error', 'Please enter actual delivered quantity');
      return;
    }
    if (photoBlocksSubmit(photo, true)) {
      Alert.alert(
        'Photo Required',
        photo.uploading
          ? 'Photo is uploading, please wait.'
          : 'Please add the unloading proof photo (wait until it is uploaded).',
      );
      return;
    }
    const photoUrl = photo.url;

    setLoading(true);
    try {
      const note = [
        `Delivered qty: ${actualQuantity.trim()}`,
        remarks.trim(),
        customerOTP.trim() ? `Customer OTP/Sign: ${customerOTP.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | ')
        .slice(0, 500);

      const res = await updateDriverStatus({
        tripId: trip.id,
        action: 'UNLOADING_COMPLETE',
        photo: photoUrl,
        note,
      });
      if (!res.success) {
        Alert.alert(
          'Update Failed',
          res.message || 'Could not update unloading.',
        );
        return;
      }
      Alert.alert(
        'Unloading Completed',
        'Trip status updated. Ready for return journey.',
      );
      navigation?.navigate?.('ReturningToFactory');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />

        <BackHeader
          navigation={navigation}
          title="Unloading Completed"
          onBackPress={() => navigation.goBack()}
        />

        <KeyboardAvoidingView
          style={kavStyle.flex}
          // 'padding' on Android too: edge-to-edge window is not resized by the keyboard
        behavior="padding"
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Header */}
            <View style={styles.headerSection}>
              <Text style={styles.headerTitle}>Unloading Completed</Text>
              <Text style={styles.headerSubtitle}>
                Record delivery proof and update trip status
              </Text>
            </View>

            {/* Form Card */}
            <View style={styles.formCard}>
              {/* Actual Quantity */}
              <View style={styles.inputRow}>
                <MaterialCommunityIcons
                  name="weight"
                  size={18}
                  color={colors.textSecondary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Actual Delivered Quantity (e.g. 4800 KG)"
                  placeholderTextColor={colors.textMuted}
                  value={actualQuantity}
                  onChangeText={setActualQuantity}
                  keyboardType="numeric"
                />
              </View>

              {/* Remarks */}
              <View style={styles.inputRow}>
                <MaterialCommunityIcons
                  name="note-text"
                  size={18}
                  color={colors.textSecondary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.inputMultiline}
                  placeholder="Short remarks about unloading"
                  placeholderTextColor={colors.textMuted}
                  value={remarks}
                  onChangeText={setRemarks}
                  numberOfLines={3}
                />
              </View>

              {/* Customer OTP */}
              <View style={styles.inputRow}>
                <MaterialCommunityIcons
                  name="lock-outline"
                  size={18}
                  color={colors.textSecondary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Customer OTP / Signature"
                  placeholderTextColor={colors.textMuted}
                  value={customerOTP}
                  onChangeText={setCustomerOTP}
                />
              </View>

              {/* Proof photo (required) */}
              <PhotoField
                photo={photo}
                label="Unloading photo"
                required
                title="Unloading Photo"
                placeholder="Upload unloading photo"
                disabled={loading}
              />
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleSubmitUnloading}
              disabled={loading || photoBlocksSubmit(photo, true)}
              style={[
                styles.submitBtn,
                (loading || photoBlocksSubmit(photo, true)) && styles.submitOff,
              ]}
            >
              <LinearGradient
                colors={colors.gradients.green}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.submitGradient}
              >
                <View style={styles.btnContent}>
                  {loading ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.textInverse}
                    />
                  ) : (
                    <>
                      <MaterialCommunityIcons
                        name="truck-check-outline"
                        size={20}
                        color={colors.textInverse}
                      />
                      <Text style={styles.btnText}>
                        {photoButtonLabel(
                          photo,
                          true,
                          'Confirm Unloading Completed',
                        )}
                      </Text>
                    </>
                  )}
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  submitOff: { opacity: 0.5 },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: FontSize?.lg || 20,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
  },
  formCard: {
    backgroundColor: colors.cardColor,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  inputRow: {
    marginBottom: 16,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    backgroundColor: colors.cardColorLight,
    borderRadius: INPUT_RADIUS,
    paddingHorizontal: INPUT_PADDING_H,
    paddingVertical: INPUT_PADDING_V,
    // Same height as the dropdowns on this screen
    minHeight: INPUT_HEIGHT,
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textPrimary,
  },
  inputMultiline: {
    backgroundColor: colors.cardColorLight,
    borderRadius: INPUT_RADIUS,
    paddingHorizontal: INPUT_PADDING_H,
    paddingVertical: INPUT_PADDING_V,
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  photoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  photoText: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.primary,
    marginLeft: 6,
  },
  photoPreview: {
    marginTop: 8,
    alignItems: 'center',
  },
  photoCount: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.primary,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    overflow: 'hidden',
    width: '100%',
  },
  submitGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {
    fontSize: FontSize?.md || 16,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.textInverse,
  },
});

export default UnloadingCompletedScreen;

// Keeps inputs above the keyboard on iOS (Android uses adjustResize)
const kavStyle = StyleSheet.create({ flex: { flex: 1 } });
