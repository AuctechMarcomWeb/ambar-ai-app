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
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';
import { getMyActiveTrip, updateDriverStatus } from '../../../../api/trips';
import { askForPhoto, uploadGatePhoto } from '../../../../utils/gateTrip';

const UnloadingCompletedScreen = ({ navigation }) => {
  const [actualQuantity, setActualQuantity] = useState('');
  const [remarks, setRemarks] = useState('');
  const [customerOTP, setCustomerOTP] = useState('');
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [trip, setTrip] = useState(null);

  useFocusEffect(
    useCallback(() => {
      getMyActiveTrip().then(res => setTrip(res.success ? res.data : null));
    }, []),
  );

  // Backend stores a single unloading photo – the latest photo is used
  const handlePhotoUpload = async () => {
    const uri = await askForPhoto('Unloading Photo');
    if (uri) setPhotos([uri]);
  };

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
    if (!photos.length) {
      Alert.alert('Photo Required', 'Please upload unloading proof photo');
      return;
    }

    setLoading(true);
    try {
      const photoUrl = await uploadGatePhoto(photos[0]);
      if (!photoUrl) {
        Alert.alert('Upload Failed', 'Could not upload photo. Try again.');
        return;
      }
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

              {/* Photos */}
              <View style={styles.inputRow}>
                <MaterialCommunityIcons
                  name="camera"
                  size={18}
                  color={colors.textSecondary}
                  style={styles.inputIcon}
                />
                <View style={styles.photoSection}>
                  <TouchableOpacity
                    onPress={handlePhotoUpload}
                    style={styles.photoBtn}
                  >
                    <MaterialCommunityIcons
                      name="image-plus"
                      size={20}
                      color={colors.primary}
                    />
                    <Text style={styles.photoText}>Upload Unloading Photo</Text>
                  </TouchableOpacity>
                  {photos.length > 0 && (
                    <View style={styles.photoPreview}>
                      <Text style={styles.photoCount}>
                        {photos.length} photo(s) uploaded
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleSubmitUnloading}
              disabled={loading}
              style={styles.submitBtn}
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
                        Confirm Unloading Completed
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
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textPrimary,
  },
  inputMultiline: {
    backgroundColor: colors.cardColorLight,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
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
