import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useMemo,
} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../../../components/common/LinearGradient';
import { useFocusEffect } from '@react-navigation/native';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';
import { getGateVehicles } from '../../../../api/masters';
import { forceEndTrip } from '../../../../api/trips';
import { toast } from '../../../../utils/workflow';

const CATEGORIES = [
  { key: 'registered', label: 'Registered', icon: 'truck-check-outline' },
  {
    key: 'register',
    label: 'Vehicle Registration',
    icon: 'account-plus-outline',
  },
];

// gateState from /trips/gate/vehicles:
//   ARRIVED   → driver marked arrival, gate-in that trip
//   AVAILABLE → no open trip, gate creates the trip (direct entry)
//   ON_TRIP   → already inside / on a trip, entry not allowed
const GATE_STATE = {
  ARRIVED: { label: 'Arrived', color: colors.warning, order: 0 },
  AVAILABLE: { label: 'Available', color: colors.success, order: 1 },
  ON_TRIP: { label: 'On Trip', color: colors.textMuted, order: 2 },
};

const toEntryVehicle = v => ({
  id: v.id,
  vehicleId: v.id,
  gateState: v.gateState,
  trip: v.openTrip,
  tripNumber: v.openTrip?.tripNumber || '',
  tripStatus: v.openTrip?.status || '',
  number: v.registrationNumber || '-',
  type: v.vehicleType || '-',
  // Open trip driver first; else the driver assigned in Driver master
  // (User.assignedVehicle). A busy assigned driver is not pre-selected.
  driverId:
    v.openTrip?.driverId ||
    (v.assignedDriverUser && !v.assignedDriverUser.busyTrip
      ? v.assignedDriverUser.id
      : ''),
  driver:
    v.openTrip?.driverName ||
    v.assignedDriverUser?.name ||
    v.assignedDriver ||
    '-',
  driverBusyTrip: v.openTrip ? '' : v.assignedDriverUser?.busyTrip || '',
  company: v.ownerTransporter || v.ownershipType || '-',
  isPrivate: String(v.ownershipType || '').toLowerCase() === 'private',
  // Private vehicle: customer of its last trip → pre-selected at gate-in
  lastCustomerId: v.lastCustomer?.id || '',
  lastSupplierId: v.lastSupplier?.id || '',
  lastMovement: v.lastMovement || '',
  location: '-',
  movementCategory: '',
});

const VehicleEntryScreen = ({ navigation, route }) => {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [activeTab, setActiveTab] = useState('registered');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    const vehicleRes = await getGateVehicles();

    if (vehicleRes.success) {
      const list = (Array.isArray(vehicleRes.data) ? vehicleRes.data : [])
        .map(toEntryVehicle)
        .sort(
          (a, b) =>
            (GATE_STATE[a.gateState]?.order ?? 9) -
              (GATE_STATE[b.gateState]?.order ?? 9) ||
            a.number.localeCompare(b.number),
        );
      setVehicles(list);
    } else {
      Alert.alert('Error', vehicleRes.message || 'Could not load vehicles.');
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
    return vehicles.filter(
      v =>
        !q ||
        v.number.toLowerCase().includes(q) ||
        v.driver.toLowerCase().includes(q) ||
        v.company.toLowerCase().includes(q) ||
        v.tripNumber.toLowerCase().includes(q),
    );
  }, [vehicles, searchText]);

  const handleTabPress = key => {
    if (key === 'register') {
      navigation?.navigate?.('VehicleRegistration');
      return;
    }
    setActiveTab('registered');
  };

  // Back from registration → show the new vehicle in the list
  useEffect(() => {
    if (route?.params?.search) setSearchText(String(route.params.search));
  }, [route?.params?.search, route?.params?.at]);

  // Opens the Gate-In form screen.
  // override = driver picked on the Add Vehicle screen (direct entry only)
  const handleVehiclePress = (vehicle, override = null) => {
    if (vehicle.gateState === 'ON_TRIP') {
      const statusText = String(vehicle.tripStatus).replace(/_/g, ' ');

      // End Trip is offered only after the bill is generated
      if (vehicle.tripStatus !== 'BILL_GENERATED') {
        Alert.alert(
          'Vehicle On Trip',
          `${vehicle.number} is on trip ${vehicle.tripNumber} (${statusText}). The trip can be ended only after the bill is generated.`,
          [{ text: 'OK', onPress: () => setSelectedVehicle(null) }],
        );
        return;
      }

      const endTrip = async () => {
        setSubmitting(true);
        try {
          const result = await forceEndTrip({
            tripId: vehicle.trip.id,
            reason: 'Force ended by Gate Man from Vehicle Entry',
          });
          if (!result.success) {
            Alert.alert('Error', result.message || 'Could not end trip');
            return;
          }
          // Show it as Available right away, then sync with the server
          setVehicles(prev =>
            prev
              .map(v =>
                v.id === vehicle.id
                  ? {
                      ...v,
                      gateState: 'AVAILABLE',
                      trip: null,
                      tripNumber: '',
                      tripStatus: '',
                    }
                  : v,
              )
              .sort(
                (a, b) =>
                  (GATE_STATE[a.gateState]?.order ?? 9) -
                    (GATE_STATE[b.gateState]?.order ?? 9) ||
                  a.number.localeCompare(b.number),
              ),
          );
          toast(`${vehicle.number} trip ended – vehicle is Available`);
          await loadData();
        } finally {
          setSubmitting(false);
        }
      };

      Alert.alert(
        'Bill Generated',
        `${vehicle.number} (trip ${vehicle.tripNumber}) has its bill generated. Do gate-out from Vehicle Exit, or end this trip.`,
        [
          {
            text: 'Cancel',
            onPress: () => setSelectedVehicle(null),
            style: 'cancel',
          },
          {
            text: 'Go to Vehicle Exit',
            onPress: () => {
              setSelectedVehicle(null);
              navigation.navigate('VehicleExit', {
                search: vehicle.number,
                at: Date.now(),
              });
            },
          },
          {
            text: 'End Trip',
            style: 'destructive',
            onPress: () => {
              setSelectedVehicle(null);
              // Second step: confirm before ending
              Alert.alert(
                'Confirm End Trip',
                `Are you sure you want to end trip ${vehicle.tripNumber} of ${vehicle.number}? This cannot be undone.`,
                [
                  { text: 'No', style: 'cancel' },
                  {
                    text: 'Yes, End Trip',
                    style: 'destructive',
                    onPress: endTrip,
                  },
                ],
              );
            },
          },
        ],
      );
      return;
    }
    setSelectedVehicle(vehicle);

    const isArrived = vehicle.gateState === 'ARRIVED';
    const useOverride = override?.driverId && !isArrived;
    const driverId = useOverride ? override.driverId : vehicle.driverId || '';
    // Private: customer / supplier picked at registration, else the vehicle's
    // saved customer / last trip's supplier. Movement: registration tab, else last trip.
    const fromReg = !!(override?.customerId || override?.vendorId);
    const presetCustomerId = vehicle.isPrivate
      ? fromReg ? override.customerId || '' : vehicle.lastCustomerId || ''
      : '';
    const presetVendorId = vehicle.isPrivate
      ? fromReg ? override.vendorId || '' : vehicle.lastSupplierId || ''
      : '';
    const presetMovement = !vehicle.isPrivate
      ? ''
      : (fromReg && override.movement) ||
        (vehicle.lastMovement === 'INLOADING' && presetVendorId ? 'INLOADING' : '') ||
        (vehicle.lastMovement === 'OUTLOADING' && presetCustomerId ? 'OUTLOADING' : '') ||
        (presetCustomerId ? 'OUTLOADING' : presetVendorId ? 'INLOADING' : '');
    const driverName = useOverride
      ? override.driverName
      : vehicle.driverId || isArrived
      ? vehicle.driver
      : '';

    const openForm = () =>
      navigation.navigate('GateInForm', {
        mode: isArrived ? 'arrived' : 'direct',
        tripId: vehicle.trip?.id || '',
        vehicleId: vehicle.vehicleId,
        number: vehicle.number,
        type: vehicle.type,
        company: vehicle.company,
        tripNumber: vehicle.tripNumber,
        driverId,
        driverName: driverName === '-' ? '' : driverName,
        isPrivate: !!vehicle.isPrivate,
        ...(presetCustomerId ? { customerId: presetCustomerId } : {}),
        ...(presetVendorId ? { vendorId: presetVendorId } : {}),
        ...(presetMovement ? { movement: presetMovement } : {}),
        arrivedAt: isArrived
          ? vehicle.trip?.arrivedAtFactoryAt || vehicle.trip?.createdAt || ''
          : '',
      });

    if (!useOverride && vehicle.driverBusyTrip) {
      Alert.alert(
        'Assigned Driver Busy',
        `${vehicle.driver} is on trip ${vehicle.driverBusyTrip}. Select another driver.`,
        [{ text: 'OK', onPress: openForm }],
        { cancelable: false },
      );
      return;
    }
    openForm();
  };

  // Back from Add Vehicle → open the gate-in form for that vehicle
  const handledOpenRef = useRef(null);
  const openReq = route?.params;
  useEffect(() => {
    if (!openReq?.openVehicleId || handledOpenRef.current === openReq.at) {
      return;
    }
    const v = vehicles.find(x => x.id === openReq.openVehicleId);
    if (!v) return; // list still reloading
    handledOpenRef.current = openReq.at;
    setActiveTab('registered');
    handleVehiclePress(v, {
      driverId: openReq.driverId,
      driverName: openReq.driverName,
      customerId: openReq.customerId,
      vendorId: openReq.vendorId,
      movement: openReq.movement,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicles, openReq?.at]);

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

          {/* Visitor vehicle that is not in the master: simple entry, no trip */}
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.visitorLink}
            onPress={() => navigation?.navigate?.('OtherVehicleEntry')}
          >
            <MaterialCommunityIcons
              name="account-clock-outline"
              size={18}
              color={colors.primary}
            />
            <Text style={styles.visitorLinkText}>
              Visitor vehicle (not registered)? Visitor Entry
            </Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={18}
              color={colors.primary}
            />
          </TouchableOpacity>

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
                  name="truck-remove"
                  size={48}
                  color={colors.textMuted}
                  style={styles.emptyIcon}
                />
                <Text style={styles.emptyTitle}>No vehicles found</Text>
                <Text style={styles.emptySubtitle}>
                  {vehicles.length === 0
                    ? 'No registered vehicle yet. Use Vehicle / Driver Registration to add one.'
                    : 'Try a different vehicle number, driver or trip number.'}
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
                      {vehicle.tripNumber
                        ? `${vehicle.tripNumber} • ${vehicle.type}`
                        : vehicle.type}
                    </Text>
                    <Text style={styles.vehicleDriver}>
                      Driver: {vehicle.driver}
                    </Text>
                  </View>

                  <View style={styles.vehicleRight}>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor:
                            GATE_STATE[vehicle.gateState]?.color ||
                            colors.textMuted,
                        },
                      ]}
                    >
                      <Text style={styles.statusText}>
                        {GATE_STATE[vehicle.gateState]?.label || '-'}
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
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  visitorLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.primaryBg,
  },
  visitorLinkText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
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
    height: 48,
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
