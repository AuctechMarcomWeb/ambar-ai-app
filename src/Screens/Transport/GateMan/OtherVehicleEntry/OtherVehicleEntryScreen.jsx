// Gate: Visitor vehicle that is NOT registered (guest / client / other vehicle).
// Simple entry: POST /gate-visits (GateVisit INSIDE) → Entry Confirmation.
// Private vehicles are NOT saved in the Vehicle master. No trip / gate-in
// modal. Exit is done from Vehicle Exit → Visitor tab (no invoice check).
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextInput,
  KeyboardAvoidingView,
  Alert,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';
import { getGateVehicles } from '../../../../api/masters';
import { createGateVisit } from '../../../../api/gateVisits';

// "UP 32 DK 9088" → "UP32DK9088" (same rule as the backend)
const normRegNo = v =>
  String(v || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

const VEHICLE_TYPES = [
  'Truck',
  'Container',
  'Tempo',
  'Mini Truck',
  'Trailer',
  'Pickup',
  'Van',
  'Car',
  'Bike',
  'Other',
];

const OtherVehicleEntryScreen = ({ navigation }) => {
  const [otherVehicleNumber, setOtherVehicleNumber] = useState('');
  const [otherDriverName, setOtherDriverName] = useState('');
  const [otherMobile, setOtherMobile] = useState('');
  const [otherBusinessName, setOtherBusinessName] = useState('');
  const [otherPurpose, setOtherPurpose] = useState('');
  const [otherVehicleType, setOtherVehicleType] = useState('Truck');
  const [otherCustomVehicleType, setOtherCustomVehicleType] = useState('');

  const [masterVehicles, setMasterVehicles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [errors, setErrors] = useState({});

  // Vehicle master (company) numbers: these must use the trip gate-in
  useFocusEffect(
    useCallback(() => {
      getGateVehicles().then(res => {
        setMasterVehicles(
          res.success && Array.isArray(res.data) ? res.data : [],
        );
      });
    }, []),
  );

  const clearFieldError = field => {
    if (!errors[field]) return;
    setErrors(prev => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmitEntry = async (confirmedRegistered = false) => {
    if (saving) return;
    const number = otherVehicleNumber.trim().toUpperCase();
    const type =
      otherVehicleType === 'Other'
        ? otherCustomVehicleType.trim()
        : otherVehicleType;

    const nextErrors = {};
    if (normRegNo(number).length < 4) {
      nextErrors.otherVehicleNumber = 'Please enter vehicle number.';
    }
    if (!otherDriverName.trim()) {
      nextErrors.otherDriverName = 'Please enter driver or visitor name.';
    }
    if (otherMobile && !/^\d{10}$/.test(otherMobile.trim())) {
      nextErrors.otherMobile = 'Mobile number must be 10 digits.';
    }
    if (!otherBusinessName.trim()) {
      nextErrors.otherBusinessName = 'Please enter company or business name.';
    }
    if (otherVehicleType === 'Other' && !type) {
      nextErrors.otherVehicleType = 'Please enter vehicle type.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    // A registered vehicle may come only as a visitor (no loading / unloading):
    // confirm first. For a trip the gate uses the Registered list (Gate-In).
    const existing = masterVehicles.find(
      v => normRegNo(v.registrationNumber) === normRegNo(number),
    );
    if (existing && !confirmedRegistered) {
      Alert.alert(
        'Registered Vehicle',
        `${existing.registrationNumber} is registered. Enter it as a visitor (no trip)?\n\nFor loading / unloading, open it from the Registered list instead.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Visitor Entry', onPress: () => handleSubmitEntry(true) },
        ],
      );
      return;
    }

    // Private vehicle: simple entry (GateVisit INSIDE), no trip / gate-in modal.
    // It shows in Vehicle Exit → Private until the gate does its exit.
    setSaving(true);
    const res = await createGateVisit({
      vehicleRegNo: number,
      vehicleType: type,
      driverName: otherDriverName.trim(),
      driverMobile: otherMobile.trim() || null,
      businessName: otherBusinessName.trim(),
      purpose: otherPurpose.trim() || null,
    });
    setSaving(false);
    if (!res.success) {
      Alert.alert('Entry Failed', res.message || 'Please try again.');
      return;
    }

    const now = new Date();
    navigation.navigate('EntryConfirmation', {
      vehicle: {
        id: res.data?.id,
        tripNumber: res.data?.visitNumber,
        number: res.data?.vehicleRegNo || number,
        driver: otherDriverName.trim(),
        mobile: otherMobile.trim() || '—',
        business: otherBusinessName.trim(),
        company: otherBusinessName.trim(),
        purpose: otherPurpose.trim() || 'Visitor',
        type,
        status: 'other',
      },
      count: 1,
      entryTime: now.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      entryDate: now.toLocaleDateString([], {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    });
  };

  const renderInputRow = ({
    fieldKey,
    label,
    icon,
    placeholder,
    value,
    onChangeText,
    autoCapitalize = 'none',
    keyboardType = 'default',
    maxLength,
  }) => {
    const isFocused = focusedField === fieldKey;
    const hasError = Boolean(errors[fieldKey]);

    return (
      <View style={styles.fieldBlock}>
        {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
        <View
          style={[
            styles.inputWrap,
            isFocused && styles.inputWrapFocused,
            hasError && styles.inputWrapError,
          ]}
        >
          <MaterialCommunityIcons
            name={icon}
            size={19}
            color={
              hasError
                ? colors.danger
                : isFocused
                ? colors.primary
                : colors.textMuted
            }
          />
          <TextInput
            style={styles.input}
            placeholder={placeholder}
            placeholderTextColor={colors.placeHolderColor}
            selectionColor={colors.cursorColor}
            value={value}
            onChangeText={text => {
              onChangeText(text);
              clearFieldError(fieldKey);
            }}
            onFocus={() => setFocusedField(fieldKey)}
            onBlur={() => setFocusedField(null)}
            autoCapitalize={autoCapitalize}
            keyboardType={keyboardType}
            maxLength={maxLength}
          />
          {value.length > 0 && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                onChangeText('');
                clearFieldError(fieldKey);
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialCommunityIcons
                name="close-circle"
                size={17}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          )}
        </View>
        {hasError && <Text style={styles.errorText}>{errors[fieldKey]}</Text>}
      </View>
    );
  };

  const renderVehicleTypeChips = ({
    fieldKey,
    selectedType,
    onSelectType,
    customValue,
    onChangeCustomValue,
  }) => {
    const isOtherType = selectedType === 'Other';
    const hasError = Boolean(errors[fieldKey]);

    return (
      <View style={styles.typeBlock}>
        <Text style={styles.fieldLabel}>Vehicle Type</Text>
        <View style={styles.typeGrid}>
          {VEHICLE_TYPES.map(type => {
            const active = selectedType === type;
            return (
              <TouchableOpacity
                key={type}
                activeOpacity={0.85}
                onPress={() => {
                  onSelectType(type);
                  if (type !== 'Other') {
                    onChangeCustomValue('');
                  }
                  clearFieldError(fieldKey);
                }}
                style={[styles.typeChip, active && styles.typeChipActive]}
              >
                <Text
                  style={[
                    styles.typeChipText,
                    active && styles.typeChipTextActive,
                  ]}
                >
                  {type}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {isOtherType && (
          <View
            style={[
              styles.inputWrap,
              styles.otherInputSpacing,
              focusedField === `${fieldKey}-other` && styles.inputWrapFocused,
              hasError && styles.inputWrapError,
            ]}
          >
            <MaterialCommunityIcons
              name="pencil-outline"
              size={18}
              color={colors.primary}
            />
            <TextInput
              style={styles.input}
              placeholder="Enter custom vehicle type (e.g. Tractor, Crane)"
              placeholderTextColor={colors.placeHolderColor}
              selectionColor={colors.cursorColor}
              value={customValue}
              onChangeText={text => {
                onChangeCustomValue(text);
                clearFieldError(fieldKey);
              }}
              onFocus={() => setFocusedField(`${fieldKey}-other`)}
              onBlur={() => setFocusedField(null)}
              autoCapitalize="words"
            />
            {customValue.length > 0 && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  onChangeCustomValue('');
                  clearFieldError(fieldKey);
                }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialCommunityIcons
                  name="close-circle"
                  size={17}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            )}
          </View>
        )}

        {hasError && <Text style={styles.errorText}>{errors[fieldKey]}</Text>}
      </View>
    );
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />

        <BackHeader
          navigation={navigation}
          title="Visitor Vehicle"
          onBackPress={() => navigation.goBack()}
        />

        <KeyboardAvoidingView
          style={styles.flexOne}
          // 'padding' on Android too: edge-to-edge window is not resized by the keyboard
        behavior="padding"
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.formCard}>
              <Text style={styles.sectionTitle}>Visitor Vehicle Entry</Text>
              <Text style={styles.sectionSubtitle}>
                Enter details manually for guest, client, or other vehicles.
              </Text>

              {renderInputRow({
                fieldKey: 'otherVehicleNumber',
                label: 'Vehicle Number *',
                icon: 'truck-outline',
                placeholder: 'e.g. UP32 CN 9999',
                value: otherVehicleNumber,
                onChangeText: setOtherVehicleNumber,
                autoCapitalize: 'characters',
              })}

              {renderInputRow({
                fieldKey: 'otherDriverName',
                label: 'Driver / Visitor Name *',
                icon: 'account-outline',
                placeholder: 'Enter full name',
                value: otherDriverName,
                onChangeText: setOtherDriverName,
              })}

              {renderInputRow({
                fieldKey: 'otherMobile',
                label: 'Mobile Number',
                icon: 'phone-outline',
                placeholder: '10-digit mobile number',
                value: otherMobile,
                onChangeText: setOtherMobile,
                keyboardType: 'phone-pad',
                maxLength: 15,
              })}

              {renderInputRow({
                fieldKey: 'otherBusinessName',
                label: 'Company / Business *',
                icon: 'factory',
                placeholder: 'Company or client name',
                value: otherBusinessName,
                onChangeText: setOtherBusinessName,
              })}

              {renderInputRow({
                fieldKey: 'otherPurpose',
                label: 'Visit Purpose',
                icon: 'clipboard-text-outline',
                placeholder: 'e.g. Material pickup, client visit',
                value: otherPurpose,
                onChangeText: setOtherPurpose,
              })}

              {renderVehicleTypeChips({
                fieldKey: 'otherVehicleType',
                selectedType: otherVehicleType,
                onSelectType: setOtherVehicleType,
                customValue: otherCustomVehicleType,
                onChangeCustomValue: setOtherCustomVehicleType,
              })}

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleSubmitEntry()}
                disabled={saving}
                style={[styles.submitBtn, saving && styles.submitDisabled]}
              >
                <View
                  style={[
                    styles.submitGradient,
                    { backgroundColor: colors.primary },
                  ]}
                >
                  <View style={styles.submitBtnContent}>
                    <MaterialCommunityIcons
                      name="check-circle-outline"
                      size={20}
                      color={colors.textInverse}
                    />

                    <Text style={styles.submitBtnText}>
                      {saving ? 'Saving...' : 'Confirm Visitor Entry'}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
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
  flexOne: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 32,
  },
  formCard: {
    backgroundColor: colors.cardColor,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    elevation: 2,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
  },
  sectionTitle: {
    fontSize: FontSize?.lg || 18,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
  },
  sectionSubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: FontSize?.xs || 12.5,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '700',
    color: colors.SecondTitleColor,
    marginBottom: 6,
    marginTop: 4,
  },
  fieldBlock: {
    marginBottom: 8,
  },

  otherInputSpacing: {
    marginTop: 8,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColorLight,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    gap: 8,
  },
  inputWrapFocused: {
    borderColor: colors.primary,
    backgroundColor: colors.white,
  },
  inputWrapError: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerBg,
  },
  input: {
    flex: 1,
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  errorText: {
    fontSize: FontSize?.xs || 11.5,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.danger,
    marginTop: 4,
    marginLeft: 2,
  },
  typeBlock: {
    marginTop: 4,
    marginBottom: 20,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.cardColorLight,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  typeChipActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  typeChipText: {
    fontSize: FontSize?.xs || 12.5,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  typeChipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  submitDisabled: {
    opacity: 0.6,
  },
  submitBtn: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  submitGradient: {
    height: 52,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  submitBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitBtnText: {
    fontSize: FontSize?.md || 16,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.textInverse,
  },
});

export default OtherVehicleEntryScreen;
