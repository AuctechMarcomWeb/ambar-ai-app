import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';

// Master Data (Replace with API / Redux master data when ready)
const MASTER_VEHICLES = [
  {
    id: 'mv-1',
    number: 'UP32 CN 4418',
    driver: 'Rajesh Kumar',
    mobile: '98390 11223',
    company: 'ABC Logistics',
    type: 'Truck',
  },
  {
    id: 'mv-2',
    number: 'MH12 PQ 9021',
    driver: 'Amit Singh',
    mobile: '98201 44556',
    company: 'XYZ Transport',
    type: 'Container',
  },
  {
    id: 'mv-3',
    number: 'DL01 GB 5520',
    driver: 'Suresh Yadav',
    mobile: '98111 77889',
    company: 'Delhi Goods',
    type: 'Tempo',
  },
  {
    id: 'mv-4',
    number: 'HR55 AK 7781',
    driver: 'Vikram Raj',
    mobile: '98182 33445',
    company: 'Haryana Freight',
    type: 'Mini Truck',
  },
];

const MASTER_DRIVERS = [
  { id: 'md-1', name: 'Rajesh Kumar', mobile: '98390 11223' },
  { id: 'md-2', name: 'Amit Singh', mobile: '98201 44556' },
  { id: 'md-3', name: 'Suresh Yadav', mobile: '98111 77889' },
  { id: 'md-4', name: 'Vikram Raj', mobile: '98182 33445' },
  { id: 'md-5', name: 'Sanjay Yadav', mobile: '98765 43210' },
];

const MASTER_LOCATIONS = [
  { id: 'loc-1', name: 'Kanpur Main Gate - Unit 1' },
  { id: 'loc-2', name: 'Panki Warehouse - Unit 2' },
  { id: 'loc-3', name: 'Rania Dispatch Yard - Unit 3' },
  { id: 'loc-4', name: 'Lucknow Hub' },
];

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

const TABS = [
  { key: 'company', label: 'Company', icon: 'domain' },
  { key: 'other', label: 'Other', icon: 'account-plus-outline' },
];

const OtherVehicleEntryScreen = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState('company');

  // Company tab states (from Master + optional Other input)
  const [selectedMasterVehicle, setSelectedMasterVehicle] = useState('');
  const [customVehicleNumber, setCustomVehicleNumber] = useState('');

  const [selectedMasterDriver, setSelectedMasterDriver] = useState('');
  const [customDriverName, setCustomDriverName] = useState('');

  const [selectedMasterLocation, setSelectedMasterLocation] = useState('');
  const [customLocation, setCustomLocation] = useState('');

  const [companyMobile, setCompanyMobile] = useState('');
  const [companyPurpose, setCompanyPurpose] = useState('');
  const [companyVehicleType, setCompanyVehicleType] = useState('Truck');
  const [companyCustomVehicleType, setCompanyCustomVehicleType] = useState('');

  // Other tab states (manual inputs, without location)
  const [otherVehicleNumber, setOtherVehicleNumber] = useState('');
  const [otherDriverName, setOtherDriverName] = useState('');
  const [otherMobile, setOtherMobile] = useState('');
  const [otherBusinessName, setOtherBusinessName] = useState('');
  const [otherPurpose, setOtherPurpose] = useState('');
  const [otherVehicleType, setOtherVehicleType] = useState('Truck');
  const [otherCustomVehicleType, setOtherCustomVehicleType] = useState('');

  // Dropdown modal state
  const [dropdownModal, setDropdownModal] = useState({
    visible: false,
    type: null, // 'vehicle' | 'driver' | 'location'
    title: '',
    search: '',
  });

  const [focusedField, setFocusedField] = useState(null);
  const [errors, setErrors] = useState({});

  const clearFieldError = field => {
    if (!errors[field]) return;
    setErrors(prev => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleTabChange = tabKey => {
    setActiveTab(tabKey);
    setErrors({});
    setFocusedField(null);
  };

  const openDropdown = (type, title) => {
    setDropdownModal({
      visible: true,
      type,
      title,
      search: '',
    });
  };

  const closeDropdown = () => {
    setDropdownModal(prev => ({
      ...prev,
      visible: false,
      search: '',
    }));
  };

  const dropdownOptions = useMemo(() => {
    const q = dropdownModal.search.trim().toLowerCase();

    if (dropdownModal.type === 'vehicle') {
      const items = MASTER_VEHICLES.map(v => ({
        id: v.id,
        label: v.number,
        sublabel: `${v.type} • ${v.company} • ${v.driver}`,
        raw: v,
      }));
      const filtered = q
        ? items.filter(
            i =>
              i.label.toLowerCase().includes(q) ||
              i.sublabel.toLowerCase().includes(q),
          )
        : items;
      return [
        ...filtered,
        {
          id: 'other-vehicle',
          label: 'Other',
          sublabel: 'Enter custom vehicle number',
          isOther: true,
        },
      ];
    }

    if (dropdownModal.type === 'driver') {
      const items = MASTER_DRIVERS.map(d => ({
        id: d.id,
        label: d.name,
        sublabel: d.mobile,
        raw: d,
      }));
      const filtered = q
        ? items.filter(
            i =>
              i.label.toLowerCase().includes(q) ||
              i.sublabel.toLowerCase().includes(q),
          )
        : items;
      return [
        ...filtered,
        {
          id: 'other-driver',
          label: 'Other',
          sublabel: 'Enter custom driver name',
          isOther: true,
        },
      ];
    }

    if (dropdownModal.type === 'location') {
      const items = MASTER_LOCATIONS.map(l => ({
        id: l.id,
        label: l.name,
        sublabel: 'Master Location',
        raw: l,
      }));
      const filtered = q
        ? items.filter(i => i.label.toLowerCase().includes(q))
        : items;
      return [
        ...filtered,
        {
          id: 'other-location',
          label: 'Other',
          sublabel: 'Enter custom location',
          isOther: true,
        },
      ];
    }

    return [];
  }, [dropdownModal.type, dropdownModal.search]);

  const handleSelectOption = option => {
    if (dropdownModal.type === 'vehicle') {
      if (option.isOther) {
        setSelectedMasterVehicle('Other');
      } else {
        setSelectedMasterVehicle(option.label);
        setCustomVehicleNumber('');
        if (option.raw?.type && VEHICLE_TYPES.includes(option.raw.type)) {
          setCompanyVehicleType(option.raw.type);
          setCompanyCustomVehicleType('');
        }
        if (option.raw?.driver && !selectedMasterDriver) {
          setSelectedMasterDriver(option.raw.driver);
          setCustomDriverName('');
        }
        if (option.raw?.mobile && !companyMobile) {
          setCompanyMobile(option.raw.mobile);
        }
      }
      clearFieldError('companyVehicle');
    }

    if (dropdownModal.type === 'driver') {
      if (option.isOther) {
        setSelectedMasterDriver('Other');
      } else {
        setSelectedMasterDriver(option.label);
        setCustomDriverName('');
        if (option.raw?.mobile) {
          setCompanyMobile(option.raw.mobile);
        }
      }
      clearFieldError('companyDriver');
    }

    if (dropdownModal.type === 'location') {
      if (option.isOther) {
        setSelectedMasterLocation('Other');
      } else {
        setSelectedMasterLocation(option.label);
        setCustomLocation('');
      }
      clearFieldError('companyLocation');
    }

    closeDropdown();
  };

  const handleSubmitEntry = () => {
    if (activeTab === 'company') {
      const finalVehicleNumber =
        selectedMasterVehicle === 'Other'
          ? customVehicleNumber.trim().toUpperCase()
          : selectedMasterVehicle.trim().toUpperCase();

      const finalDriverName =
        selectedMasterDriver === 'Other'
          ? customDriverName.trim()
          : selectedMasterDriver.trim();

      const finalLocation =
        selectedMasterLocation === 'Other'
          ? customLocation.trim()
          : selectedMasterLocation.trim();

      const finalVehicleType =
        companyVehicleType === 'Other'
          ? companyCustomVehicleType.trim()
          : companyVehicleType;

      const nextErrors = {};
      if (!finalVehicleNumber) {
        nextErrors.companyVehicle =
          selectedMasterVehicle === 'Other'
            ? 'Please enter vehicle number.'
            : 'Please select vehicle number from master.';
      }
      if (!finalDriverName) {
        nextErrors.companyDriver =
          selectedMasterDriver === 'Other'
            ? 'Please enter driver name.'
            : 'Please select driver name from master.';
      }
      if (!finalLocation) {
        nextErrors.companyLocation =
          selectedMasterLocation === 'Other'
            ? 'Please enter location.'
            : 'Please select location from master.';
      }
      if (companyVehicleType === 'Other' && !finalVehicleType) {
        nextErrors.companyVehicleType = 'Please enter vehicle type.';
      }

      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        return;
      }

      const matchedMaster = MASTER_VEHICLES.find(
        v => v.number.toUpperCase() === finalVehicleNumber,
      );

      const entryPayload = {
        id: 'company-' + Date.now(),
        number: finalVehicleNumber,
        driver: finalDriverName,
        mobile: companyMobile.trim() || matchedMaster?.mobile || '—',
        company: matchedMaster?.company || 'Company Fleet',
        business: matchedMaster?.company || 'Company Fleet',
        location: finalLocation,
        purpose: companyPurpose.trim() || 'Company Operations',
        type: finalVehicleType,
        status: 'company',
      };

      navigation?.navigate?.('EntryConfirmation', {
        vehicle: entryPayload,
        count: 1,
      });
      return;
    }

    // Other tab validation & submit (without location)
    const finalOtherVehicleType =
      otherVehicleType === 'Other'
        ? otherCustomVehicleType.trim()
        : otherVehicleType;

    const nextErrors = {};
    if (!otherVehicleNumber.trim()) {
      nextErrors.otherVehicleNumber = 'Please enter vehicle number.';
    }
    if (!otherDriverName.trim()) {
      nextErrors.otherDriverName = 'Please enter driver or visitor name.';
    }
    if (!otherBusinessName.trim()) {
      nextErrors.otherBusinessName = 'Please enter company or business name.';
    }
    if (otherVehicleType === 'Other' && !finalOtherVehicleType) {
      nextErrors.otherVehicleType = 'Please enter vehicle type.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const otherPayload = {
      id: 'other-' + Date.now(),
      number: otherVehicleNumber.trim().toUpperCase(),
      driver: otherDriverName.trim(),
      mobile: otherMobile.trim() || '—',
      business: otherBusinessName.trim(),
      company: otherBusinessName.trim(),
      purpose: otherPurpose.trim() || 'Other / Guest Visit',
      type: finalOtherVehicleType,
      status: 'other',
    };

    navigation?.navigate?.('EntryConfirmation', {
      vehicle: otherPayload,
      count: 1,
    });
  };

  const renderDropdownField = ({
    fieldKey,
    label,
    icon,
    value,
    placeholder,
    onPress,
    customInputPlaceholder,
    customValue,
    onChangeCustomValue,
    autoCapitalize = 'none',
  }) => {
    const hasError = Boolean(errors[fieldKey]);
    const isOtherSelected = value === 'Other';

    return (
      <View style={styles.fieldBlock}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onPress}
          style={[
            styles.dropdownBtn,
            hasError && !isOtherSelected && styles.inputWrapError,
          ]}
        >
          <MaterialCommunityIcons
            name={icon}
            size={19}
            color={value ? colors.primary : colors.textMuted}
          />
          <Text
            style={[
              styles.dropdownValueText,
              !value && styles.dropdownPlaceholderText,
            ]}
            numberOfLines={1}
          >
            {value || placeholder}
          </Text>
          <MaterialCommunityIcons
            name="chevron-down"
            size={20}
            color={colors.textSecondary}
          />
        </TouchableOpacity>

        {isOtherSelected && (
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
              placeholder={customInputPlaceholder}
              placeholderTextColor={colors.placeHolderColor}
              selectionColor={colors.cursorColor}
              value={customValue}
              onChangeText={text => {
                onChangeCustomValue(text);
                clearFieldError(fieldKey);
              }}
              onFocus={() => setFocusedField(`${fieldKey}-other`)}
              onBlur={() => setFocusedField(null)}
              autoCapitalize={autoCapitalize}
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
          title="Vehicle Entry"
          onBackPress={() => navigation.goBack()}
        />

        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            {/* Company & Other Tabs */}
            <View style={styles.tabsRow}>
              {TABS.map(tab => {
                const isActive = activeTab === tab.key;

                return (
                  <TouchableOpacity
                    key={tab.key}
                    activeOpacity={0.85}
                    onPress={() => handleTabChange(tab.key)}
                    style={styles.tabBtn}
                  >
                    {isActive ? (
                      <LinearGradient
                        colors={colors.gradients.purple}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.tabGradient}
                      >
                        <MaterialCommunityIcons
                          name={tab.icon}
                          size={18}
                          color={colors.textInverse}
                        />
                        <Text style={styles.tabBtnTextActive}>{tab.label}</Text>
                      </LinearGradient>
                    ) : (
                      <View style={styles.tabInactive}>
                        <MaterialCommunityIcons
                          name={tab.icon}
                          size={18}
                          color={colors.textSecondary}
                        />
                        <Text style={styles.tabBtnText}>{tab.label}</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
            {activeTab === 'company' ? (
              <View style={styles.formCard}>
                <Text style={styles.sectionTitle}>Company Vehicle Entry</Text>
                <Text style={styles.sectionSubtitle}>
                  Select vehicle number, driver name, and location from master.
                </Text>

                {renderDropdownField({
                  fieldKey: 'companyVehicle',
                  label: 'Vehicle Number (Master) *',
                  icon: 'truck-outline',
                  value: selectedMasterVehicle,
                  placeholder: 'Select vehicle number',
                  onPress: () =>
                    openDropdown('vehicle', 'Select Vehicle Number'),
                  customInputPlaceholder:
                    'Enter vehicle number (e.g. UP32 CN 9999)',
                  customValue: customVehicleNumber,
                  onChangeCustomValue: setCustomVehicleNumber,
                  autoCapitalize: 'characters',
                })}

                {renderDropdownField({
                  fieldKey: 'companyDriver',
                  label: 'Driver Name (Master) *',
                  icon: 'account-outline',
                  value: selectedMasterDriver,
                  placeholder: 'Select driver name',
                  onPress: () => openDropdown('driver', 'Select Driver Name'),
                  customInputPlaceholder: 'Enter driver name',
                  customValue: customDriverName,
                  onChangeCustomValue: setCustomDriverName,
                })}

                {renderDropdownField({
                  fieldKey: 'companyLocation',
                  label: 'Location (Master) *',
                  icon: 'map-marker-outline',
                  value: selectedMasterLocation,
                  placeholder: 'Select location',
                  onPress: () => openDropdown('location', 'Select Location'),
                  customInputPlaceholder: 'Enter location',
                  customValue: customLocation,
                  onChangeCustomValue: setCustomLocation,
                })}

                {renderInputRow({
                  fieldKey: 'companyMobile',
                  label: 'Mobile Number',
                  icon: 'phone-outline',
                  placeholder: '10-digit mobile number',
                  value: companyMobile,
                  onChangeText: setCompanyMobile,
                  keyboardType: 'phone-pad',
                  maxLength: 15,
                })}

                {renderInputRow({
                  fieldKey: 'companyPurpose',
                  label: 'Visit Purpose',
                  icon: 'clipboard-text-outline',
                  placeholder: 'e.g. Loading, unloading, dispatch',
                  value: companyPurpose,
                  onChangeText: setCompanyPurpose,
                })}

                {renderVehicleTypeChips({
                  fieldKey: 'companyVehicleType',
                  selectedType: companyVehicleType,
                  onSelectType: setCompanyVehicleType,
                  customValue: companyCustomVehicleType,
                  onChangeCustomValue: setCompanyCustomVehicleType,
                })}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleSubmitEntry}
                  style={styles.submitBtn}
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
                        Confirm Company Entry
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.formCard}>
                <Text style={styles.sectionTitle}>Other Vehicle Entry</Text>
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
                  onPress={handleSubmitEntry}
                  style={styles.submitBtn}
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
                        Confirm Other Entry
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Master Dropdown Modal */}
        <Modal
          visible={dropdownModal.visible}
          transparent
          animationType="fade"
          onRequestClose={closeDropdown}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{dropdownModal.title}</Text>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={closeDropdown}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <MaterialCommunityIcons
                    name="close"
                    size={22}
                    color={colors.TitleColor}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.modalSearchWrap}>
                <MaterialCommunityIcons
                  name="magnify"
                  size={19}
                  color={colors.textMuted}
                />
                <TextInput
                  style={styles.modalSearchInput}
                  placeholder="Search master list..."
                  placeholderTextColor={colors.placeHolderColor}
                  selectionColor={colors.cursorColor}
                  value={dropdownModal.search}
                  onChangeText={text =>
                    setDropdownModal(prev => ({ ...prev, search: text }))
                  }
                />
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={styles.modalList}
              >
                {dropdownOptions.map(option => (
                  <TouchableOpacity
                    key={option.id}
                    activeOpacity={0.8}
                    onPress={() => handleSelectOption(option)}
                    style={[
                      styles.optionRow,
                      option.isOther && styles.otherOptionRow,
                    ]}
                  >
                    <View style={styles.optionTextWrap}>
                      <Text
                        style={[
                          styles.optionTitle,
                          option.isOther && styles.otherOptionTitle,
                        ]}
                      >
                        {option.label}
                      </Text>
                      {option.sublabel ? (
                        <Text style={styles.optionSub}>{option.sublabel}</Text>
                      ) : null}
                    </View>
                    <MaterialCommunityIcons
                      name={
                        option.isOther ? 'pencil-plus-outline' : 'chevron-right'
                      }
                      size={19}
                      color={option.isOther ? colors.primary : colors.textMuted}
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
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
  tabsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  tabBtn: {
    flex: 1,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    borderRadius: 12,
    gap: 8,
  },
  tabBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabBtnText: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tabBtnTextActive: {
    color: colors.textInverse,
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
  dropdownBtn: {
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

  tabBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },

  tabGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  tabInactive: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  tabsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },

  tabBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },

  tabGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  tabInactive: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  tabBtnText: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.textSecondary,
  },

  tabBtnTextActive: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.textInverse,
  },

  tabBtnText: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.textSecondary,
  },

  tabBtnTextActive: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.textInverse,
  },
  dropdownValueText: {
    flex: 1,
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  dropdownPlaceholderText: {
    color: colors.placeHolderColor,
    fontWeight: '400',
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 26, 58, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  modalCard: {
    backgroundColor: colors.cardColor,
    borderRadius: 16,
    padding: 16,
    maxHeight: '76%',
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: FontSize?.lg || 18,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
  },
  modalSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColorLight,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
    marginBottom: 10,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: FontSize?.sm || 14,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  modalList: {
    maxHeight: 340,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  otherOptionRow: {
    backgroundColor: colors.primaryLight,
    borderRadius: 10,
    borderBottomWidth: 0,
    marginTop: 6,
  },
  optionTextWrap: {
    flex: 1,
    marginRight: 8,
  },
  optionTitle: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  otherOptionTitle: {
    color: colors.primary,
  },
  optionSub: {
    fontSize: FontSize?.xs || 12,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    marginTop: 2,
  },
});

export default OtherVehicleEntryScreen;
