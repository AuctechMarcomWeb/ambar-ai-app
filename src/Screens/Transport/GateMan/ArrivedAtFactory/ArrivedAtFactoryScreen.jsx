// Gate – drivers who tapped "Arrived at Factory" (real /trips API).
// Confirm Entry → gateIn API → vehicle goes inside → Transport Manager gets it for assignment.
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  Modal,
  TouchableOpacity,
  View,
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
  formatGateTime,
  movementLabel,
  tripDriverName,
  tripVehicleNumber,
  uploadGatePhoto,
} from '../../../../utils/gateTrip';
import {
  GATE_WAIT_LIMIT,
  fmtDur,
  minsSince,
  toast,
} from '../../../../utils/workflow';

import { useModalKeyboard } from '../../../../hooks/useKeyboardHeight';
const ArrivedAtFactoryScreen = ({
  navigation,
  title = 'Arrived at Factory',
}) => {
  // Modals: scroll inside + stay above the keyboard
  const modalKb = useModalKeyboard(0.86);
  const [trips, setTrips] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [searchText, setSearchText] = useState('');

  // Modal state
  const [modalTrip, setModalTrip] = useState(null);
  const [companyId, setCompanyId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [movement, setMovement] = useState('');
  const [photo, setPhoto] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [picker, setPicker] = useState(null);

  const loadTrips = useCallback(async () => {
    const result = await getTrips({ status: 'ARRIVED_AT_FACTORY' });
    if (result.success) {
      setTrips(Array.isArray(result.data) ? result.data : []);
    } else {
      Alert.alert('Error', result.message || 'Unable to load trips.');
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  const loadMasters = useCallback(async () => {
    const [companyRes, customerRes] = await Promise.all([
      getCompanies(),
      getCustomers(),
    ]);
    if (companyRes.success) {
      setCompanies(Array.isArray(companyRes.data) ? companyRes.data : []);
    }
    if (customerRes.success) {
      setCustomers(Array.isArray(customerRes.data) ? customerRes.data : []);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTrips();
      loadMasters();
    }, [loadTrips, loadMasters]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadTrips();
    loadMasters();
  };

  const arrived = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return trips
      .filter(
        t =>
          !q ||
          tripVehicleNumber(t).toLowerCase().includes(q) ||
          String(t.tripNumber || '')
            .toLowerCase()
            .includes(q) ||
          tripDriverName(t).toLowerCase().includes(q),
      )
      .sort(
        (a, b) =>
          new Date(a.arrivedAtFactoryAt || a.createdAt || 0).getTime() -
          new Date(b.arrivedAtFactoryAt || b.createdAt || 0).getTime(),
      );
  }, [trips, searchText]);

  const openModal = trip => {
    setModalTrip(trip);
    setCompanyId(trip.company?.id || '');
    setCustomerId(trip.customer?.id || '');
    setMovement(trip.movementCategory || '');
    setPhoto('');
    setPhotoUrl('');
    setPhotoUploading(false);
    setPicker(null);
  };

  const closeModal = () => {
    setModalTrip(null);
    setPicker(null);
  };

  const pickerOptions = useMemo(() => {
    if (picker === 'company') {
      return companies.map(c => ({
        value: c.id,
        label: c.companyName || c.companyCode || 'Company',
        sub: c.companyCode || 'Company',
      }));
    }
    if (picker === 'customer') {
      return customers.map(c => ({
        value: c.id,
        label: c.partyName || c.partyCode || 'Customer',
        sub: c.mobileNumber ? `Mobile ${c.mobileNumber}` : 'Customer',
      }));
    }
    if (picker === 'movement') {
      return MOVEMENT_OPTIONS.map(o => ({
        value: o.value,
        label: o.label,
        sub: 'Movement Category',
      }));
    }
    return [];
  }, [picker, companies, customers]);

  const selectOption = item => {
    if (picker === 'company') setCompanyId(item.value);
    if (picker === 'customer') setCustomerId(item.value);
    if (picker === 'movement') setMovement(item.value);
    setPicker(null);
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
        'Photo selected but upload failed. It will retry when you confirm entry.',
      );
    }
  };

  const handleConfirmEntry = async () => {
    const trip = modalTrip;
    if (!trip || submitting) return;

    if (!companyId) {
      Alert.alert('Company Required', 'Please select a company first.');
      return;
    }
    if (!customerId) {
      Alert.alert('Customer Required', 'Please select a customer first.');
      return;
    }
    if (!movement) {
      Alert.alert('Movement Required', 'Please select a movement category.');
      return;
    }
    if (photoUploading) {
      Alert.alert(
        'Photo Uploading',
        'The photo is still uploading. Please wait a moment.',
      );
      return;
    }

    setSubmitting(true);
    try {
      // Photo is optional: upload only if one was picked
      const gateInPhoto = photo
        ? photoUrl || (await uploadGatePhoto(photo))
        : null;
      if (photo && !gateInPhoto) {
        Alert.alert('Photo Upload Failed', 'Unable to upload the gate photo.');
        return;
      }

      const result = await gateIn({
        tripId: trip.id,
        companyId,
        customerId,
        movementCategory: movement,
        ...(gateInPhoto ? { gateInPhoto } : {}),
      });

      if (!result.success) {
        Alert.alert('Gate-In Failed', result.message || 'Please try again.');
        return;
      }

      const now = new Date();
      const vehicle = {
        id: trip.id,
        number: tripVehicleNumber(trip),
        driver: tripDriverName(trip),
        tripNumber: trip.tripNumber,
        company: companies.find(c => c.id === companyId)?.companyName || '-',
        customer: customers.find(c => c.id === customerId)?.partyName || '-',
        movementCategory: movementLabel(movement),
        type: trip.vehicle?.vehicleType || 'Truck',
      };

      toast(`${vehicle.number} gate-in complete`);
      closeModal();
      loadTrips();

      navigation?.navigate?.('EntryConfirmation', {
        vehicle,
        vehicles: [vehicle],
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
    } finally {
      setSubmitting(false);
    }
  };

  const waitMins = modalTrip
    ? minsSince(
        new Date(
          modalTrip.arrivedAtFactoryAt || modalTrip.createdAt || Date.now(),
        ).getTime(),
      )
    : 0;

  const companyName =
    companies.find(c => c.id === companyId)?.companyName || '';
  const customerName =
    customers.find(c => c.id === customerId)?.partyName || '';

  return (
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />
        <BackHeader navigation={navigation} title={title} />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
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
                placeholder="Search vehicle number, driver or trip..."
                placeholderTextColor={colors.placeHolderColor}
                selectionColor={colors.cursorColor}
                value={searchText}
                onChangeText={setSearchText}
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

          {/* Vehicle List */}
          <View style={styles.listSection}>
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>Arrived Vehicles</Text>
              <Text style={styles.listSubtitle}>
                {arrived.length} vehicle(s)
              </Text>
            </View>

            {loading ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.loadingText}>Loading trips...</Text>
              </View>
            ) : arrived.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialCommunityIcons
                  name="truck-check-outline"
                  size={48}
                  color={colors.textMuted}
                  style={styles.emptyIcon}
                />
                <Text style={styles.emptyTitle}>No driver waiting</Text>
                <Text style={styles.emptySubtitle}>
                  When a driver taps “Arrived at Factory” in the Driver app, the
                  vehicle shows here.
                </Text>
              </View>
            ) : (
              arrived.map(trip => {
                const arrivedAt =
                  trip.arrivedAtFactoryAt || trip.createdAt || Date.now();
                const m = minsSince(new Date(arrivedAt).getTime());
                const late = m > GATE_WAIT_LIMIT;
                return (
                  <TouchableOpacity
                    key={trip.id}
                    activeOpacity={0.85}
                    onPress={() => openModal(trip)}
                    style={styles.vehicleItem}
                  >
                    <View style={styles.vehicleLeft}>
                      <Text style={styles.vehicleNumber}>
                        {tripVehicleNumber(trip)}
                      </Text>
                      <Text style={styles.vehicleType}>
                        {trip.tripNumber || '-'} •{' '}
                        {trip.vehicle?.vehicleType || 'Truck'}
                      </Text>
                      <Text style={styles.vehicleDriver}>
                        Driver: {tripDriverName(trip)}
                      </Text>
                      <Text
                        style={[
                          styles.vehicleWait,
                          late && { color: colors.danger },
                        ]}
                      >
                        Arrived {formatGateTime(arrivedAt)} • Waiting{' '}
                        {fmtDur(m)}
                      </Text>
                    </View>

                    <View style={styles.vehicleRight}>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: late
                              ? colors.danger
                              : colors.warning,
                          },
                        ]}
                      >
                        <Text style={styles.statusText}>
                          {late ? 'Late' : 'Waiting'}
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
                );
              })
            )}
          </View>
        </ScrollView>
      </View>

      {/* Vehicle Details Modal */}
      <Modal
        visible={!!modalTrip}
        animationType="slide"
        transparent
        onRequestClose={closeModal}
      >
        <View style={[styles.modalBackdrop, modalKb.backdropStyle]}>
          <View
            style={[styles.modalContainer, { maxHeight: modalKb.maxHeight }]}
          >
            <TouchableOpacity
              onPress={closeModal}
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
              <Text style={styles.modalSubtitle}>
                {tripVehicleNumber(modalTrip)}
              </Text>

              <View style={styles.modalForm}>
                {[
                  ['company', 'Company', 'factory', companyName],
                  ['customer', 'Customer', 'account-tie-outline', customerName],
                  [
                    'movement',
                    'Movement Category',
                    'swap-horizontal',
                    movementLabel(movement) === '-'
                      ? ''
                      : movementLabel(movement),
                  ],
                ].map(([key, label, icon, value]) => (
                  <View key={key}>
                    <Text style={styles.fieldLabel}>{label}</Text>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => setPicker(key)}
                      style={styles.dropdownRow}
                    >
                      <MaterialCommunityIcons
                        name={icon}
                        size={18}
                        color={value ? colors.primary : colors.textMuted}
                      />
                      <Text
                        style={[
                          styles.dropdownText,
                          !value && styles.dropdownPlaceholder,
                        ]}
                        numberOfLines={1}
                      >
                        {value || `Select ${label}`}
                      </Text>
                      <MaterialCommunityIcons
                        name="chevron-down"
                        size={20}
                        color={colors.textSecondary}
                      />
                    </TouchableOpacity>
                  </View>
                ))}

                <Text style={styles.fieldLabel}>Gate-In Photo (optional)</Text>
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
                    {/* <Text style={styles.photoHint} numberOfLines={1}>
                      {photoUrl
                        ? photoUrl
                        : 'Capture or upload the gate photo'}
                    </Text> */}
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

              {[
                ['account', 'Driver:', tripDriverName(modalTrip)],
                ['identifier', 'Trip No:', modalTrip?.tripNumber || '-'],
                [
                  'map-marker-path',
                  'Customer:',
                  tripCustomerNameFallback(modalTrip, customerName),
                ],
                [
                  'clock-outline',
                  'Arrived:',
                  modalTrip
                    ? `${formatGateTime(
                        modalTrip.arrivedAtFactoryAt || modalTrip.createdAt,
                      )} (${fmtDur(waitMins)} ago)`
                    : '-',
                ],
              ].map(([icon, label, value]) => (
                <View key={label} style={styles.modalDetail}>
                  <MaterialCommunityIcons
                    name={icon}
                    size={18}
                    color={colors.textSecondary}
                    style={styles.modalIconSmall}
                  />
                  <Text style={styles.modalDetailLabel}>{label}</Text>
                  <Text
                    style={[
                      styles.modalDetailValue,
                      label === 'Arrived:' &&
                        waitMins > GATE_WAIT_LIMIT && { color: colors.danger },
                    ]}
                    numberOfLines={1}
                  >
                    {value}
                  </Text>
                </View>
              ))}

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

        {/* Dropdown options (inside the same Modal so it shows on top) */}
        {picker ? (
          <View style={[StyleSheet.absoluteFill, styles.pickerBackdrop]}>
            <View style={styles.pickerCard}>
              <View style={styles.pickerHeader}>
                <Text style={styles.pickerTitle}>
                  {picker === 'company'
                    ? 'Select Company'
                    : picker === 'customer'
                    ? 'Select Customer'
                    : 'Select Movement Category'}
                </Text>
                <TouchableOpacity
                  onPress={() => setPicker(null)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <MaterialCommunityIcons
                    name="close"
                    size={22}
                    color={colors.TitleColor}
                  />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.pickerScroll}>
                {pickerOptions.length === 0 ? (
                  <Text style={styles.pickerEmpty}>No options found.</Text>
                ) : (
                  pickerOptions.map(opt => (
                    <TouchableOpacity
                      key={opt.value}
                      activeOpacity={0.8}
                      onPress={() => selectOption(opt)}
                      style={styles.pickerOptionRow}
                    >
                      <View style={styles.pickerOptionTextWrap}>
                        <Text style={styles.pickerOptionTitle}>
                          {opt.label}
                        </Text>
                        <Text style={styles.pickerOptionSub}>{opt.sub}</Text>
                      </View>
                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={19}
                        color={colors.textMuted}
                      />
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            </View>
          </View>
        ) : null}
      </Modal>
    </AppLayout>
  );
};

// Trip already has a customer after gate-in, otherwise use the selected one.
const tripCustomerNameFallback = (trip, selected) =>
  trip?.customer?.partyName || selected || '-';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 28 },
  searchSection: { marginBottom: 12, marginTop: 12 },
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
  searchIcon: { marginRight: 10 },
  searchInput: {
    flex: 1,
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  clearBtn: { padding: 4, marginLeft: 6 },
  listSection: { marginBottom: 16 },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  listTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold,
    fontWeight: '800',
    color: colors.TitleColor,
  },
  listSubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.primary,
  },
  loadingWrap: { alignItems: 'center', paddingVertical: 48 },
  loadingText: {
    marginTop: 10,
    fontSize: FontSize?.sm || 13,
    color: colors.textSecondary,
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
  vehicleLeft: { flex: 1, marginRight: 12 },
  vehicleNumber: {
    fontSize: FontSize?.md || 16,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  vehicleType: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
    marginTop: 2,
  },
  vehicleDriver: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
    marginTop: 2,
  },
  vehicleWait: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.warning,
    marginTop: 3,
  },
  vehicleRight: { alignItems: 'flex-end' },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignItems: 'center',
  },
  statusText: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.textInverse,
  },
  rightIcon: { marginTop: 6 },
  emptyState: { alignItems: 'center', paddingVertical: 56 },
  emptyIcon: { marginBottom: 12 },
  emptyTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.TitleColor,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 32,
  },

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
  modalClose: { position: 'absolute', top: 12, right: 12, zIndex: 10 },
  modalContent: { padding: 20, alignItems: 'center' },
  modalIcon: { marginBottom: 8 },
  modalTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold,
    fontWeight: '800',
    color: colors.TitleColor,
    marginBottom: 2,
  },
  modalSubtitle: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 14,
  },
  modalForm: { width: '100%', marginBottom: 12 },
  fieldLabel: {
    fontSize: FontSize?.xs || 12,
    fontFamily: FontFamily?.semiBold,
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
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColorLight,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46, // Same as dropdownRow
    gap: 8,
    marginBottom: 8,
  },
  photoThumb: {
    width: 30,
    height: 30,
    borderRadius: 6,
    backgroundColor: colors.background,
  },
  photoInfo: { flex: 1 },
  photoHint: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.regular,
    color: colors.textMuted,
    marginTop: 2,
  },
  dropdownText: {
    flex: 1,
    fontSize: FontSize?.sm || 14,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  dropdownPlaceholder: { color: colors.placeHolderColor, fontWeight: '400' },
  modalIconSmall: { marginRight: 6 },
  modalDetail: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalDetailLabel: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.textSecondary,
    marginRight: 6,
  },
  modalDetailValue: {
    flex: 1,
    fontSize: FontSize?.sm || 13.5,
    fontFamily: FontFamily?.semiBold,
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
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.textInverse,
  },

  pickerBackdrop: {
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  pickerCard: {
    maxHeight: '70%',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  pickerScroll: { maxHeight: 360 },
  pickerEmpty: {
    paddingVertical: 20,
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: FontSize?.sm || 13,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pickerTitle: {
    fontSize: FontSize?.lg || 18,
    fontFamily: FontFamily?.bold,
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
  pickerOptionTextWrap: { flex: 1, marginRight: 8 },
  pickerOptionTitle: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  pickerOptionSub: {
    fontSize: FontSize?.xs || 12,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
    marginTop: 2,
  },
});

export default ArrivedAtFactoryScreen;
