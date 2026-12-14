import React, { useCallback, useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';
import { getTrips, gateIn } from '../../../../api/trips';
import { getCompanies, getCustomers } from '../../../../api/masters';
import {
  MOVEMENT_OPTIONS,
  askForPhoto,
  movementLabel,
  tripCompanyName,
  tripCustomerName,
  tripDriverName,
  tripVehicleNumber,
  tripVehicleType,
  uploadGatePhoto,
} from '../../../../utils/gateTrip';

const CATEGORIES = [
  { key: 'registered', label: 'Registered', icon: 'truck-check-outline' },
  { key: 'other', label: 'Add Vehicle', icon: 'account-plus-outline' },
];

const MOVEMENT_CATEGORIES = MOVEMENT_OPTIONS;

const toEntryVehicle = trip => ({
  id: trip.id,
  trip,
  tripNumber: trip.tripNumber || '-',
  number: tripVehicleNumber(trip),
  type: tripVehicleType(trip),
  driver: tripDriverName(trip),
  company: tripCompanyName(trip),
  location: tripCustomerName(trip),
  movementCategory: trip.movementCategory || '',
  status: 'pending',
  statusColor: colors.warning,
});

const VehicleEntryScreen = ({ navigation }) => {
  const [vehicles, setVehicles] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [activeTab, setActiveTab] = useState('registered');

  // Entry modal states
  const [modalVisible, setModalVisible] = useState(false);
  const [modalVehicle, setModalVehicle] = useState(null);
  const [modalCompanyId, setModalCompanyId] = useState('');
  const [modalCompany, setModalCompany] = useState('');
  const [modalCustomerId, setModalCustomerId] = useState('');
  const [modalCustomer, setModalCustomer] = useState('');
  const [modalMovementCategory, setModalMovementCategory] = useState('');
  const [photo, setPhoto] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoUploading, setPhotoUploading] = useState(false);

  // Picker modal for filter company, modal company, customer, and movement category
  const [pickerModal, setPickerModal] = useState({
    visible: false,
    field: null, // 'filterCompany' | 'modalCompany' | 'customer' | 'movementCategory'
    title: '',
  });

  const loadData = useCallback(async () => {
    const [tripRes, companyRes, customerRes] = await Promise.all([
      getTrips({ status: 'ARRIVED_AT_FACTORY' }),
      getCompanies(),
      getCustomers(),
    ]);

    if (tripRes.success) {
      setVehicles(
        (Array.isArray(tripRes.data) ? tripRes.data : []).map(toEntryVehicle),
      );
    } else {
      Alert.alert('Error', tripRes.message || 'Vehicles load nahi ho paye.');
    }
    if (companyRes.success) {
      setCompanies(Array.isArray(companyRes.data) ? companyRes.data : []);
    }
    if (customerRes.success) {
      setCustomers(Array.isArray(customerRes.data) ? customerRes.data : []);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const filteredVehicles = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return vehicles.filter(v => {
      const matchesCompany =
        !selectedCompanyFilter ||
        v.company.toLowerCase() === selectedCompanyFilter.toLowerCase();

      const matchesSearch =
        !q ||
        v.number.toLowerCase().includes(q) ||
        v.driver.toLowerCase().includes(q) ||
        v.company.toLowerCase().includes(q) ||
        v.tripNumber.toLowerCase().includes(q);

      return matchesCompany && matchesSearch;
    });
  }, [vehicles, searchText, selectedCompanyFilter]);

  const pickerOptions = useMemo(() => {
    if (pickerModal.field === 'filterCompany') {
      return companies.map(c => ({
        id: c.companyName,
        label: c.companyName,
        sublabel: 'Company',
      }));
    }

    if (pickerModal.field === 'modalCompany') {
      return companies.map(c => ({
        id: c.id,
        label: c.companyName,
        sublabel: c.companyCode || 'Company',
      }));
    }

    if (pickerModal.field === 'customer') {
      return customers.map(c => ({
        id: c.id,
        label: c.partyName,
        sublabel: c.mobileNumber ? `Mobile ${c.mobileNumber}` : 'Customer',
      }));
    }

    if (pickerModal.field === 'movementCategory') {
      return MOVEMENT_CATEGORIES.map(m => ({
        id: m.value,
        label: m.label,
        sublabel: 'Movement Category',
      }));
    }

    return [];
  }, [pickerModal.field, companies, customers]);

  const handleTabPress = key => {
    if (key === 'other') {
      navigation?.navigate?.('OtherVehicleEntry');
      return;
    }
    setActiveTab('registered');
  };

  const handleVehiclePress = vehicle => {
    setSelectedVehicle(vehicle);
    setModalVehicle(vehicle);
    setModalCompanyId(vehicle.trip?.company?.id || '');
    setModalCompany(vehicle.company === '-' ? '' : vehicle.company);
    setModalCustomerId(vehicle.trip?.customer?.id || '');
    setModalCustomer(vehicle.location === '-' ? '' : vehicle.location);
    setModalMovementCategory(vehicle.movementCategory || '');
    setPhoto('');
    setPhotoUrl('');
    setPhotoUploading(false);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    if (submitting) return;
    setModalVisible(false);
    setModalVehicle(null);
    setModalCompanyId('');
    setModalCompany('');
    setModalCustomerId('');
    setModalCustomer('');
    setModalMovementCategory('');
    setPhoto('');
    setPhotoUrl('');
    setPhotoUploading(false);
  };

  const openPicker = (field, title) => {
    setPickerModal({
      visible: true,
      field,
      title,
    });
  };

  const closePicker = () => {
    setPickerModal(prev => ({
      ...prev,
      visible: false,
    }));
  };

  const handleSelectPickerOption = option => {
    if (pickerModal.field === 'filterCompany') {
      setSelectedCompanyFilter(option.label);
    } else if (pickerModal.field === 'modalCompany') {
      setModalCompanyId(option.id);
      setModalCompany(option.label);
    } else if (pickerModal.field === 'customer') {
      setModalCustomerId(option.id);
      setModalCustomer(option.label);
    } else if (pickerModal.field === 'movementCategory') {
      setModalMovementCategory(option.id);
    }
    closePicker();
  };

  const handlePickPhoto = async () => {
    const uri = await askForPhoto();
    if (!uri) return;

    setPhoto(uri);
    setPhotoUrl('');
    setPhotoUploading(true);

    const url = await uploadGatePhoto(uri);
    setPhotoUploading(false);

    if (url) {
      setPhotoUrl(url);
    } else {
      Alert.alert(
        'Photo Upload Failed',
        'Photo select ho gayi hai lekin upload nahi hui. Confirm Entry par dobara try hoga.',
      );
    }
  };

  const handleConfirmEntry = async () => {
    const targetVehicle = modalVehicle || selectedVehicle;
    if (!targetVehicle || submitting) return;

    if (!modalCompanyId) {
      Alert.alert('Company Required', 'Please select a company first.');
      return;
    }
    if (!modalCustomerId) {
      Alert.alert('Customer Required', 'Please select a customer first.');
      return;
    }
    if (!modalMovementCategory) {
      Alert.alert('Movement Required', 'Please select a movement category.');
      return;
    }
    if (!photo) {
      Alert.alert('Photo Required', 'Gate-in photo required hai.');
      return;
    }
    if (photoUploading) {
      Alert.alert('Photo Uploading', 'Photo upload ho rahi hai, thoda wait karein.');
      return;
    }

    setSubmitting(true);
    try {
      const gateInPhoto = photoUrl || (await uploadGatePhoto(photo));
      if (!gateInPhoto) {
        Alert.alert('Photo Upload Failed', 'Gate photo upload nahi ho payi.');
        return;
      }

      const result = await gateIn({
        tripId: targetVehicle.id,
        companyId: modalCompanyId,
        customerId: modalCustomerId,
        movementCategory: modalMovementCategory,
        gateInPhoto,
      });

      if (!result.success) {
        Alert.alert('Gate-In Failed', result.message || 'Please try again.');
        return;
      }

      const updatedVehicle = {
        ...targetVehicle,
        company: modalCompany,
        customer: modalCustomer,
        location: modalCustomer,
        movementCategory: modalMovementCategory,
        movementLabel: movementLabel(modalMovementCategory),
      };

      setModalVisible(false);
      setModalVehicle(null);
      setSelectedVehicle(null);
      loadData();

      const entryTime = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const entryDate = new Date().toLocaleDateString([], {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      navigation?.navigate?.('EntryConfirmation', {
        vehicle: updatedVehicle,
        vehicles: [updatedVehicle],
        count: 1,
        entryTime,
        entryDate,
      });
    } finally {
      setSubmitting(false);
    }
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

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadData();
              }}
            />
          }
        >
          {/* Search Section */}
          <View style={styles.searchSection}>
            <View style={styles.searchCard}>
              <MaterialCommunityIcons
                name="magnify"
                size={20}
                color={colors.textMuted}
                style={styles.searchIcon}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search vehicle number, driver or company..."
                placeholderTextColor={colors.placeHolderColor}
                selectionColor={colors.cursorColor}
                value={searchText}
                onChangeText={setSearchText}
                keyboardType="default"
                autoCapitalize="characters"
              />
              {searchText.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchText('')}
                  style={styles.clearBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <MaterialCommunityIcons
                    name="close-circle"
                    size={18}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Registered & Add Vehicle Tabs */}
          <View style={styles.tabsSection}>
            {CATEGORIES.map(cat => {
              const active = activeTab === cat.key;

              return (
                <TouchableOpacity
                  key={cat.key}
                  activeOpacity={0.85}
                  onPress={() => handleTabPress(cat.key)}
                  style={styles.tabBtn}
                >
                  {active ? (
                    <LinearGradient
                      colors={colors.gradients.purple}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.tabGradient}
                    >
                      <MaterialCommunityIcons
                        name={cat.icon}
                        size={18}
                        color={colors.textInverse}
                      />

                      <Text style={styles.tabTextActive}>{cat.label}</Text>
                    </LinearGradient>
                  ) : (
                    <View style={styles.tabInactive}>
                      <MaterialCommunityIcons
                        name={cat.icon}
                        size={18}
                        color={colors.textSecondary}
                      />

                      <Text style={styles.tabText}>{cat.label}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Vehicle List */}
          <View style={styles.listSection}>
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>Registered Vehicles</Text>
              <Text style={styles.listSubtitle}>
                {filteredVehicles.length} vehicle(s)
              </Text>
            </View>

            {loading ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.loadingText}>Loading vehicles...</Text>
              </View>
            ) : filteredVehicles.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialCommunityIcons
                  name="truck-off-outline"
                  size={48}
                  color={colors.textMuted}
                  style={styles.emptyIcon}
                />
                <Text style={styles.emptyTitle}>No vehicles found</Text>
                <Text style={styles.emptySubtitle}>
                  Try searching with a different vehicle number, driver or
                  company.
                </Text>
              </View>
            ) : (
              filteredVehicles.map(vehicle => (
                <TouchableOpacity
                  key={vehicle.id}
                  onPress={() => handleVehiclePress(vehicle)}
                  style={[
                    styles.vehicleItem,
                    selectedVehicle?.id === vehicle.id &&
                      styles.vehicleItemSelected,
                  ]}
                >
                  <View style={styles.vehicleLeft}>
                    <Text style={styles.vehicleNumber}>{vehicle.number}</Text>
                    <Text style={styles.vehicleType}>
                      {vehicle.tripNumber} • {vehicle.type}
                    </Text>
                    <Text style={styles.vehicleDriver}>
                      Driver: {vehicle.driver}
                    </Text>
                  </View>

                  <View style={styles.vehicleRight}>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: vehicle.statusColor },
                      ]}
                    >
                      <Text style={styles.statusText}>
                        {vehicle.status === 'inside' ? 'Inside' : 'Pending'}
                      </Text>
                    </View>
                    <MaterialCommunityIcons
                      name="chevron-right"
                      size={20}
                      color={colors.textMuted}
                      style={styles.rightIcon}
                    />
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        </ScrollView>
      </View>

      {/* Vehicle Details Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContainer}>
            <TouchableOpacity
              onPress={handleCloseModal}
              style={styles.modalClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialCommunityIcons
                name="close"
                size={22}
                color={colors.textSecondary}
              />
            </TouchableOpacity>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalContent}
            >
              <MaterialCommunityIcons
                name="truck-outline"
                size={44}
                color={colors.primary}
                style={styles.modalIcon}
              />
              <Text style={styles.modalTitle}>Vehicle Details</Text>
              <Text style={styles.modalSubtitle}>{modalVehicle?.number}</Text>

              <View style={styles.modalForm}>
                {/* Company Dropdown */}
                <Text style={styles.fieldLabel}>Company</Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => openPicker('modalCompany', 'Select Company')}
                  style={styles.dropdownRow}
                >
                  <MaterialCommunityIcons
                    name="factory"
                    size={18}
                    color={modalCompany ? colors.primary : colors.textMuted}
                  />
                  <Text
                    style={[
                      styles.dropdownText,
                      !modalCompany && styles.dropdownPlaceholder,
                    ]}
                    numberOfLines={1}
                  >
                    {modalCompany || 'Select Company'}
                  </Text>
                  <MaterialCommunityIcons
                    name="chevron-down"
                    size={20}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>

                {/* Customer Dropdown */}
                <Text style={styles.fieldLabel}>Customer</Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => openPicker('customer', 'Select Customer')}
                  style={styles.dropdownRow}
                >
                  <MaterialCommunityIcons
                    name="account-tie-outline"
                    size={18}
                    color={modalCustomer ? colors.primary : colors.textMuted}
                  />
                  <Text
                    style={[
                      styles.dropdownText,
                      !modalCustomer && styles.dropdownPlaceholder,
                    ]}
                    numberOfLines={1}
                  >
                    {modalCustomer || 'Select Customer'}
                  </Text>
                  <MaterialCommunityIcons
                    name="chevron-down"
                    size={20}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>

                {/* Movement Category Dropdown */}
                <Text style={styles.fieldLabel}>Movement Category</Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() =>
                    openPicker('movementCategory', 'Select Movement Category')
                  }
                  style={styles.dropdownRow}
                >
                  <MaterialCommunityIcons
                    name="swap-horizontal"
                    size={18}
                    color={
                      modalMovementCategory ? colors.primary : colors.textMuted
                    }
                  />
                  <Text
                    style={[
                      styles.dropdownText,
                      !modalMovementCategory && styles.dropdownPlaceholder,
                    ]}
                    numberOfLines={1}
                  >
                    {movementLabel(modalMovementCategory) === '-'
                      ? 'Select Movement Category'
                      : movementLabel(modalMovementCategory)}
                  </Text>
                  <MaterialCommunityIcons
                    name="chevron-down"
                    size={20}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>

                {/* Gate-In Photo */}
                <Text style={styles.fieldLabel}>Gate-In Photo</Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handlePickPhoto}
                  style={styles.photoRow}
                >
                  {photo ? (
                    <Image source={{ uri: photo }} style={styles.photoThumb} />
                  ) : (
                    <MaterialCommunityIcons
                      name="camera-plus-outline"
                      size={22}
                      color={colors.textMuted}
                    />
                  )}
                  <View style={styles.photoInfo}>
                    <Text
                      style={[
                        styles.dropdownText,
                        !photo && styles.dropdownPlaceholder,
                      ]}
                      numberOfLines={1}
                    >
                      {photo
                        ? photoUploading
                          ? 'Uploading photo...'
                          : photoUrl
                            ? 'Photo uploaded ✓'
                            : 'Photo selected'
                        : 'Capture / upload gate photo'}
                    </Text>
                    <Text style={styles.photoHint} numberOfLines={1}>
                      {photoUrl
                        ? photoUrl
                        : 'Camera ya gallery se photo chunein'}
                    </Text>
                  </View>
                  {photoUploading ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <MaterialCommunityIcons
                      name={photo ? 'check-circle-outline' : 'chevron-right'}
                      size={20}
                      color={photo ? colors.success : colors.textSecondary}
                    />
                  )}
                </TouchableOpacity>
              </View>

              <View style={styles.modalDetail}>
                <MaterialCommunityIcons
                  name="account"
                  size={18}
                  color={colors.textSecondary}
                  style={styles.modalIconSmall}
                />
                <Text style={styles.modalDetailLabel}>Driver:</Text>
                <Text style={styles.modalDetailValue}>
                  {modalVehicle?.driver}
                </Text>
              </View>

              <View style={styles.modalDetail}>
                <MaterialCommunityIcons
                  name="identifier"
                  size={18}
                  color={colors.textSecondary}
                  style={styles.modalIconSmall}
                />
                <Text style={styles.modalDetailLabel}>Trip No:</Text>
                <Text style={styles.modalDetailValue}>
                  {modalVehicle?.tripNumber}
                </Text>
              </View>

              <View style={styles.modalDetail}>
                <MaterialCommunityIcons
                  name="truck"
                  size={18}
                  color={colors.textSecondary}
                  style={styles.modalIconSmall}
                />
                <Text style={styles.modalDetailLabel}>Vehicle Type:</Text>
                <Text style={styles.modalDetailValue}>
                  {modalVehicle?.type}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleConfirmEntry}
                disabled={submitting}
                style={[styles.modalConfirmBtn, submitting && { opacity: 0.7 }]}
              >
                <LinearGradient
                  colors={colors.gradients.green}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.modalConfirmGradient}
                >
                  <View style={styles.modalConfirmContent}>
                    {submitting ? (
                      <ActivityIndicator
                        size="small"
                        color={colors.textInverse}
                      />
                    ) : (
                      <MaterialCommunityIcons
                        name="check-circle-outline"
                        size={20}
                        color={colors.textInverse}
                      />
                    )}
                    <Text style={styles.modalConfirmText}>
                      {submitting ? 'Saving...' : 'Confirm Entry'}
                    </Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Dropdown Options Modal (Company, Master Location & Movement Category) */}
      <Modal
        visible={pickerModal.visible}
        animationType="fade"
        transparent={true}
        onRequestClose={closePicker}
      >
        <View style={styles.pickerBackdrop}>
          <View style={styles.pickerCard}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>{pickerModal.title}</Text>
              <TouchableOpacity
                onPress={closePicker}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={22}
                  color={colors.TitleColor}
                />
              </TouchableOpacity>
            </View>

            {pickerOptions.map(option => (
              <TouchableOpacity
                key={option.id}
                activeOpacity={0.8}
                onPress={() => handleSelectPickerOption(option)}
                style={styles.pickerOptionRow}
              >
                <View style={styles.pickerOptionTextWrap}>
                  <Text style={styles.pickerOptionTitle}>{option.label}</Text>
                  <Text style={styles.pickerOptionSub}>{option.sublabel}</Text>
                </View>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={19}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  searchSection: {
    marginBottom: 12,
    marginTop: 12,
  },
  searchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 54,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
    marginLeft: 6,
  },
  tabsSection: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    height: 44,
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
    gap: 6,
    paddingHorizontal: 10,
  },
  tabInactive: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  tabText: {
    fontSize: FontSize?.sm || 13.5,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tabTextActive: {
    fontSize: FontSize?.sm || 13.5,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '700',
    color: colors.textInverse,
  },
  listSection: {
    marginBottom: 16,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  listTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
  },
  listSubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.primary,
  },
  vehicleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  vehicleItemSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.primaryBg,
  },
  vehicleLeft: {
    flex: 1,
    marginRight: 12,
  },
  vehicleNumber: {
    fontSize: FontSize?.md || 16,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  vehicleType: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    marginTop: 2,
  },
  vehicleDriver: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    marginTop: 2,
  },
  vehicleRight: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignItems: 'center',
  },
  statusText: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textInverse,
  },
  rightIcon: {
    marginTop: 6,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 56,
  },
  emptyIcon: {
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 32,
  },

  /* Vehicle Modal Styles */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 360,
    maxHeight: '86%',
    backgroundColor: colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 10,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  modalClose: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 10,
  },
  modalContent: {
    padding: 20,
    alignItems: 'center',
  },
  modalIcon: {
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
    marginBottom: 2,
  },
  modalSubtitle: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 14,
  },
  modalForm: {
    width: '100%',
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: FontSize?.xs || 12,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '700',
    color: colors.SecondTitleColor,
    marginBottom: 6,
    marginTop: 4,
  },
  dropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColorLight,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
    marginBottom: 8,
  },
  dropdownText: {
    flex: 1,
    fontSize: FontSize?.sm || 14,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  dropdownPlaceholder: {
    color: colors.placeHolderColor,
    fontWeight: '400',
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColorLight,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 58,
    gap: 10,
    marginBottom: 8,
  },
  photoThumb: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: colors.background,
  },
  photoInfo: {
    flex: 1,
  },
  photoHint: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textMuted,
    marginTop: 2,
  },
  modalIconSmall: {
    marginRight: 6,
  },
  modalDetail: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalDetailLabel: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textSecondary,
    marginRight: 6,
  },
  modalDetailValue: {
    fontSize: FontSize?.sm || 13.5,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  modalConfirmBtn: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 12,
  },
  modalConfirmGradient: {
    height: 52,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  modalConfirmContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  modalConfirmText: {
    fontSize: FontSize?.md || 16,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.textInverse,
  },

  /* Picker Modal Styles */
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  pickerCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pickerTitle: {
    fontSize: FontSize?.lg || 18,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
  },
  pickerOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  pickerOptionTextWrap: {
    flex: 1,
    marginRight: 8,
  },
  pickerOptionTitle: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  pickerOptionSub: {
    fontSize: FontSize?.xs || 12,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    marginTop: 2,
  },
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  loadingText: {
    marginTop: 10,
    fontSize: FontSize?.sm || 13,
    color: colors.textSecondary,
  },
});

export default VehicleEntryScreen;
