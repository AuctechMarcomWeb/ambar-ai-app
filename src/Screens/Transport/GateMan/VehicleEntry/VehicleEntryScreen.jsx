import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextInput,
  Modal,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';

const INITIAL_VEHICLES = [
  {
    id: '1',
    number: 'UP32 CN 4418',
    type: 'Truck',
    driver: 'Rajesh Kumar',
    company: 'Printing Press',
    location: 'Kanpur Main Gate - Unit 1',
    movementCategory: 'Inward',
    status: 'inside',
    statusColor: colors.success,
  },
  {
    id: '2',
    number: 'MH12 PQ 9021',
    type: 'Container',
    driver: 'Amit Singh',
    company: 'Construction',
    location: 'Panki Warehouse - Unit 2',
    movementCategory: 'Inward',
    status: 'pending',
    statusColor: colors.warning,
  },
  {
    id: '3',
    number: 'DL01 GB 5520',
    type: 'Tempo',
    driver: 'Suresh Yadav',
    company: 'Packaging',
    location: 'Rania Dispatch Yard - Unit 3',
    movementCategory: 'Outward',
    status: 'inside',
    statusColor: colors.success,
  },
  {
    id: '4',
    number: 'HR55 AK 7781',
    type: 'Mini Truck',
    driver: 'Vikram Raj',
    company: 'Printing Press',
    location: 'Kanpur Main Gate - Unit 1',
    movementCategory: 'Others',
    status: 'pending',
    statusColor: colors.warning,
  },
];

const MASTER_COMPANIES = [
  { id: 'cmp-1', name: 'Printing Press' },
  { id: 'cmp-2', name: 'Construction' },
  { id: 'cmp-3', name: 'Packaging' },
];

const MASTER_LOCATIONS = [
  { id: 'loc-1', name: 'Kanpur Main Gate - Unit 1' },
  { id: 'loc-2', name: 'Panki Warehouse - Unit 2' },
  { id: 'loc-3', name: 'Rania Dispatch Yard - Unit 3' },
  { id: 'loc-4', name: 'Lucknow Hub' },
];

const MOVEMENT_CATEGORIES = [
  { id: 'mov-1', name: 'Inward' },
  { id: 'mov-2', name: 'Outward' },
  { id: 'mov-3', name: 'Others' },
];

const CATEGORIES = [
  { key: 'registered', label: 'Registered', icon: 'truck-check-outline' },
  { key: 'other', label: 'Add Vehicle', icon: 'account-plus-outline' },
];

const VehicleEntryScreen = ({ navigation }) => {
  const [vehicles] = useState(INITIAL_VEHICLES);
  const [searchText, setSearchText] = useState('');
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [activeTab, setActiveTab] = useState('registered');

  // Entry modal states
  const [modalVisible, setModalVisible] = useState(false);
  const [modalVehicle, setModalVehicle] = useState(null);
  const [modalCompany, setModalCompany] = useState('');
  const [modalLocation, setModalLocation] = useState('');
  const [modalMovementCategory, setModalMovementCategory] = useState('');

  // Picker modal for filter company, modal company, master location, and movement category
  const [pickerModal, setPickerModal] = useState({
    visible: false,
    field: null, // 'filterCompany' | 'modalCompany' | 'location' | 'movementCategory'
    title: '',
  });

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
        v.location.toLowerCase().includes(q) ||
        v.movementCategory.toLowerCase().includes(q);

      return matchesCompany && matchesSearch;
    });
  }, [vehicles, searchText, selectedCompanyFilter]);

  const pickerOptions = useMemo(() => {
    if (
      pickerModal.field === 'filterCompany' ||
      pickerModal.field === 'modalCompany'
    ) {
      return MASTER_COMPANIES.map(c => ({
        id: c.id,
        label: c.name,
        sublabel: 'Company',
      }));
    }

    if (pickerModal.field === 'location') {
      return MASTER_LOCATIONS.map(l => ({
        id: l.id,
        label: l.name,
        sublabel: 'Master Location',
      }));
    }

    if (pickerModal.field === 'movementCategory') {
      return MOVEMENT_CATEGORIES.map(m => ({
        id: m.id,
        label: m.name,
        sublabel: 'Movement Category',
      }));
    }

    return [];
  }, [pickerModal.field]);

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
    setModalCompany(vehicle.company || MASTER_COMPANIES[0].name);
    setModalLocation(vehicle.location || MASTER_LOCATIONS[0].name);
    setModalMovementCategory(
      vehicle.movementCategory || MOVEMENT_CATEGORIES[0].name,
    );
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setModalVehicle(null);
    setModalCompany('');
    setModalLocation('');
    setModalMovementCategory('');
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
      setModalCompany(option.label);
    } else if (pickerModal.field === 'location') {
      setModalLocation(option.label);
    } else if (pickerModal.field === 'movementCategory') {
      setModalMovementCategory(option.label);
    }
    closePicker();
  };

  const handleConfirmEntry = () => {
    const targetVehicle = modalVehicle || selectedVehicle;
    if (!targetVehicle) return;

    const updatedVehicle = {
      ...targetVehicle,
      company: modalCompany || targetVehicle.company,
      location: modalLocation || targetVehicle.location,
      movementCategory:
        modalMovementCategory ||
        targetVehicle.movementCategory ||
        MOVEMENT_CATEGORIES[0].name,
    };

    setModalVisible(false);
    setModalVehicle(null);
    setSelectedVehicle(null);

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

            {filteredVehicles.length === 0 ? (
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
                      {vehicle.type} • {vehicle.company}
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

                {/* Location Dropdown from Master */}
                <Text style={styles.fieldLabel}>Location (Master)</Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => openPicker('location', 'Select Location')}
                  style={styles.dropdownRow}
                >
                  <MaterialCommunityIcons
                    name="map-marker-outline"
                    size={18}
                    color={modalLocation ? colors.primary : colors.textMuted}
                  />
                  <Text
                    style={[
                      styles.dropdownText,
                      !modalLocation && styles.dropdownPlaceholder,
                    ]}
                    numberOfLines={1}
                  >
                    {modalLocation || 'Select Location'}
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
                    {modalMovementCategory || 'Select Movement Category'}
                  </Text>
                  <MaterialCommunityIcons
                    name="chevron-down"
                    size={20}
                    color={colors.textSecondary}
                  />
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
                style={styles.modalConfirmBtn}
              >
                <LinearGradient
                  colors={colors.gradients.green}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.modalConfirmGradient}
                >
                  <View style={styles.modalConfirmContent}>
                    <MaterialCommunityIcons
                      name="check-circle-outline"
                      size={20}
                      color={colors.textInverse}
                    />
                    <Text style={styles.modalConfirmText}>Confirm Entry</Text>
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
});

export default VehicleEntryScreen;
