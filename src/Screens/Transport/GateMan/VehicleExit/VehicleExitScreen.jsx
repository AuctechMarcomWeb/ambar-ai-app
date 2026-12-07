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

import { useDispatch } from 'react-redux';
import useWorkflow from '../../../../hooks/useWorkflow';
import { advanceVehicle } from '../../../../redux/slice/workflowSlice';
import { ROLE, isOpen, ownerOf, fmtTime, toast } from '../../../../utils/workflow';

// Vehicles cleared for exit: Outward after Accounts bill, Inward after unloading.
const toExitRow = v => ({
  id: v.id,
  number: v.no,
  type: v.cat,
  driver: v.driver || '-',
  company: v.co,
  customer: v.cu,
  invoice: v.invoice,
  amount: v.amount,
  entryTime: fmtTime(v.history[0][1]),
  clearedTime: fmtTime(v.ts),
});

const VehicleExitScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { vehicles: allVehicles, userName } = useWorkflow();
  const [searchText, setSearchText] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [exitModalVisible, setExitModalVisible] = useState(false);

  const insideVehicles = useMemo(
    () =>
      allVehicles
        .filter(v => isOpen(v) && ownerOf(v) === ROLE.GATE)
        .sort((a, b) => a.ts - b.ts)
        .map(toExitRow),
    [allVehicles],
  );
  // Inside but not yet cleared (loading / bill pending) – for info only
  const notCleared = allVehicles.filter(v => isOpen(v) && ownerOf(v) !== ROLE.GATE).length;

  const filteredVehicles = useMemo(() => {
    if (!searchText.trim()) return insideVehicles;
    const q = searchText.toLowerCase();
    return insideVehicles.filter(
      v =>
        v.number.toLowerCase().includes(q) ||
        v.driver.toLowerCase().includes(q) ||
        String(v.company).toLowerCase().includes(q) ||
        String(v.invoice || '').toLowerCase().includes(q),
    );
  }, [insideVehicles, searchText]);

  const handleVehiclePress = vehicle => {
    setSelectedVehicle(vehicle);
    setExitModalVisible(true);
  };

  const handleCloseExitModal = () => {
    setExitModalVisible(false);
    setSelectedVehicle(null);
  };

  const handleConfirmExit = () => {
    if (!selectedVehicle) return;

    const vehicleToExit = selectedVehicle;
    const exitTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const exitDate = new Date().toLocaleDateString([], {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    dispatch(advanceVehicle({ id: vehicleToExit.id, user: userName }));
    toast(`${vehicleToExit.number} exited`);
    setExitModalVisible(false);
    setSelectedVehicle(null);

    navigation?.navigate?.('ExitConfirmation', {
      vehicle: vehicleToExit,
      vehicles: [vehicleToExit],
      count: 1,
      exitTime,
      exitDate,
    });
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />

        <BackHeader
          navigation={navigation}
          title="Vehicle Exit"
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

          {/* Vehicle List */}
          <View style={styles.listSection}>
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>Cleared for Exit</Text>
              <Text style={styles.listSubtitle}>
                {filteredVehicles.length} vehicle(s)
              </Text>
            </View>

            {filteredVehicles.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialCommunityIcons
                  name="truck-trailer-outline"
                  size={48}
                  color={colors.textMuted}
                  style={styles.emptyIcon}
                />
                <Text style={styles.emptyTitle}>No vehicle cleared for exit</Text>
                <Text style={styles.emptySubtitle}>
                  {notCleared
                    ? `${notCleared} vehicle(s) inside are still loading / waiting for bill.`
                    : 'All vehicles have exited the factory premises.'}
                </Text>
              </View>
            ) : (
              filteredVehicles.map(vehicle => (
                <TouchableOpacity
                  key={vehicle.id}
                  activeOpacity={0.85}
                  onPress={() => handleVehiclePress(vehicle)}
                  style={styles.vehicleItem}
                >
                  <View style={styles.vehicleLeft}>
                    <Text style={styles.vehicleNumber}>{vehicle.number}</Text>
                    <Text style={styles.vehicleType}>
                      {vehicle.type} • {vehicle.company}
                    </Text>
                    <Text style={styles.vehicleDriver}>
                      Driver: {vehicle.driver}
                    </Text>
                    <Text style={styles.vehicleEntryTime}>
                      {vehicle.invoice
                        ? `Bill: ${vehicle.invoice} • Cleared ${vehicle.clearedTime}`
                        : `Entry: ${vehicle.entryTime} • Cleared ${vehicle.clearedTime}`}
                    </Text>
                  </View>
                  <View style={styles.vehicleRight}>
                    <MaterialCommunityIcons
                      name="logout-variant"
                      size={20}
                      color={colors.danger}
                    />
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        </ScrollView>
      </View>

      {/* Simple Exit Popup Modal */}
      <Modal
        visible={exitModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={handleCloseExitModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <TouchableOpacity
              onPress={handleCloseExitModal}
              style={styles.modalCloseBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialCommunityIcons
                name="close"
                size={22}
                color={colors.textSecondary}
              />
            </TouchableOpacity>

            <View style={styles.modalIconWrap}>
              <MaterialCommunityIcons
                name="logout-variant"
                size={28}
                color={colors.danger}
              />
            </View>

            <Text style={styles.modalTitle}>Confirm Vehicle Exit</Text>
            <Text style={styles.modalVehicleNumber}>
              {selectedVehicle?.number}
            </Text>

            <View style={styles.detailBox}>
              <Text style={styles.detailLine}>
                Driver: {selectedVehicle?.driver}
              </Text>
              <Text style={styles.detailLine}>
                Company: {selectedVehicle?.company}
              </Text>
              <Text style={styles.detailLine}>
                Movement: {selectedVehicle?.type}
              </Text>
              {selectedVehicle?.customer ? (
                <Text style={styles.detailLine}>
                  Customer: {selectedVehicle.customer}
                </Text>
              ) : null}
              {selectedVehicle?.invoice ? (
                <Text style={styles.detailLine}>
                  Bill: {selectedVehicle.invoice}
                  {selectedVehicle.amount ? ` • ₹${selectedVehicle.amount}` : ''}
                </Text>
              ) : null}
              <Text style={styles.detailLine}>
                Entry Time: {selectedVehicle?.entryTime}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleConfirmExit}
              style={styles.confirmBtn}
            >
              <LinearGradient
                colors={colors.gradients.green}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.confirmGradient}
              >
                <View style={styles.confirmBtnContent}>
                  <MaterialCommunityIcons
                    name="check-circle-outline"
                    size={20}
                    color={colors.textInverse}
                  />

                  <Text style={styles.confirmBtnText}>Confirm Exit</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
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
  infoCard: {
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoTextWrap: {
    flex: 1,
  },
  infoLabel: {
    fontSize: FontSize?.xs || 12,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  infoValue: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
    marginTop: 1,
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
    marginTop: 1,
  },
  vehicleEntryTime: {
    fontSize: FontSize?.xs || 11.5,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textMuted,
    marginTop: 2,
  },
  vehicleRight: {
    alignItems: 'center',
    justifyContent: 'center',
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

  /* Simple Popup Modal Styles */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 350,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    elevation: 10,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  modalCloseBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  modalIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.dangerBg || colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: FontSize?.lg || 18,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
  },
  modalVehicleNumber: {
    fontSize: FontSize?.md || 16,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 2,
    marginBottom: 14,
  },
  detailBox: {
    width: '100%',
    backgroundColor: colors.cardColorLight,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    gap: 4,
  },
  detailLine: {
    fontSize: FontSize?.sm || 13.5,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  confirmBtn: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
  },

  confirmGradient: {
    height: 50,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },

  confirmBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  confirmBtnText: {
    fontSize: FontSize?.md || 16,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.textInverse,
  },
});

export default VehicleExitScreen;
