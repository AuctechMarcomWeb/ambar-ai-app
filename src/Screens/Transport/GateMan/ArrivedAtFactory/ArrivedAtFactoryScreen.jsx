// Gate – drivers who tapped "Arrived at Factory". Same list + modal as Vehicle Entry.
// Confirm Entry → vehicle goes inside → Transport Manager gets it for assignment.
import React, { useMemo, useState } from 'react';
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
import { useDispatch } from 'react-redux';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';
import useWorkflow, { useNow } from '../../../../hooks/useWorkflow';
import { takeInside } from '../../../../redux/slice/workflowSlice';
import {
  COMPANIES,
  GATE_WAIT_LIMIT,
  isOpen,
  minsSince,
  fmtDur,
  fmtTime,
  toast,
} from '../../../../utils/workflow';

const LOCATIONS = [
  'Kanpur Main Gate - Unit 1',
  'Panki Warehouse - Unit 2',
  'Rania Dispatch Yard - Unit 3',
  'Lucknow Hub',
];
const MOVEMENT_CATEGORIES = ['Outward', 'Inward'];

const PICKER = {
  company: { title: 'Select Company', sub: 'Company', options: COMPANIES },
  location: { title: 'Select Location', sub: 'Location', options: LOCATIONS },
  movement: { title: 'Select Movement Category', sub: 'Movement Category', options: MOVEMENT_CATEGORIES },
};

const ArrivedAtFactoryScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { trips, vehicles, userName } = useWorkflow();
  const now = useNow(10000);
  const [searchText, setSearchText] = useState('');

  // Modal state (same as Vehicle Entry)
  const [modalTrip, setModalTrip] = useState(null);
  const [modalCompany, setModalCompany] = useState('');
  const [modalLocation, setModalLocation] = useState('');
  const [modalMovement, setModalMovement] = useState('');
  const [picker, setPicker] = useState(null); // 'company' | 'location' | 'movement'

  const arrived = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return trips
      .filter(t => t.st === 1)
      .filter(
        t =>
          !q ||
          t.no.toLowerCase().includes(q) ||
          t.drv.toLowerCase().includes(q) ||
          String(t.co).toLowerCase().includes(q),
      )
      .sort((a, b) => a.gt - b.gt);
  }, [trips, searchText]);

  const openModal = t => {
    setModalTrip(t);
    setModalCompany(t.co || COMPANIES[0]);
    setModalLocation(LOCATIONS[0]);
    setModalMovement(t.cat || MOVEMENT_CATEGORIES[0]);
  };

  const closeModal = () => setModalTrip(null);

  const selectOption = val => {
    if (picker === 'company') setModalCompany(val);
    if (picker === 'location') setModalLocation(val);
    if (picker === 'movement') setModalMovement(val);
    setPicker(null);
  };

  const handleConfirmEntry = () => {
    const t = modalTrip;
    if (!t) return;
    if (vehicles.some(v => v.no === t.no && isOpen(v))) {
      toast('Vehicle already inside – duplicate entry blocked');
      return;
    }
    dispatch(
      takeInside({
        id: t.id,
        cat: modalMovement,
        co: modalCompany,
        location: modalLocation,
        user: userName,
      }),
    );
    setModalTrip(null);

    const d = new Date();
    const vehicle = {
      id: t.id,
      number: t.no,
      driver: t.drv,
      company: modalCompany,
      location: modalLocation,
      movementCategory: modalMovement,
      type: 'Truck',
    };
    navigation?.navigate?.('EntryConfirmation', {
      vehicle,
      vehicles: [vehicle],
      count: 1,
      entryTime: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      entryDate: d.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' }),
    });
  };

  const waitMins = modalTrip ? minsSince(modalTrip.gt, now) : 0;

  return (
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />
        <BackHeader navigation={navigation} title="Arrived at Factory" />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Search Section */}
          <View style={styles.searchSection}>
            <View style={styles.searchCard}>
              <MaterialCommunityIcons name="magnify" size={20} color={colors.textMuted} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search vehicle number, driver or company..."
                placeholderTextColor={colors.placeHolderColor}
                selectionColor={colors.cursorColor}
                value={searchText}
                onChangeText={setSearchText}
                autoCapitalize="characters"
              />
              {searchText.length > 0 && (
                <TouchableOpacity onPress={() => setSearchText('')} style={styles.clearBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <MaterialCommunityIcons name="close-circle" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Vehicle List */}
          <View style={styles.listSection}>
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>Arrived Vehicles</Text>
              <Text style={styles.listSubtitle}>{arrived.length} vehicle(s)</Text>
            </View>

            {arrived.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialCommunityIcons name="truck-check-outline" size={48} color={colors.textMuted} style={styles.emptyIcon} />
                <Text style={styles.emptyTitle}>No driver waiting</Text>
                <Text style={styles.emptySubtitle}>
                  When a driver taps “Arrived at Factory” in the Driver app, the vehicle shows here.
                </Text>
              </View>
            ) : (
              arrived.map(t => {
                const m = minsSince(t.gt, now);
                const late = m > GATE_WAIT_LIMIT;
                return (
                  <TouchableOpacity key={t.id} activeOpacity={0.85} onPress={() => openModal(t)} style={styles.vehicleItem}>
                    <View style={styles.vehicleLeft}>
                      <Text style={styles.vehicleNumber}>{t.no}</Text>
                      <Text style={styles.vehicleType}>
                        {t.cat} • {t.co}
                      </Text>
                      <Text style={styles.vehicleDriver}>Driver: {t.drv}</Text>
                      <Text style={[styles.vehicleWait, late && { color: colors.danger }]}>
                        Arrived {fmtTime(t.gt)} • Waiting {fmtDur(m)}
                      </Text>
                    </View>

                    <View style={styles.vehicleRight}>
                      <View style={[styles.statusBadge, { backgroundColor: late ? colors.danger : colors.warning }]}>
                        <Text style={styles.statusText}>{late ? 'Late' : 'Waiting'}</Text>
                      </View>
                      <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textMuted} style={styles.rightIcon} />
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </ScrollView>
      </View>

      {/* Vehicle Details Modal */}
      <Modal visible={!!modalTrip} animationType="slide" transparent onRequestClose={closeModal}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContainer}>
            <TouchableOpacity onPress={closeModal} style={styles.modalClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <MaterialCommunityIcons name="close" size={22} color={colors.textSecondary} />
            </TouchableOpacity>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.modalContent}>
              <MaterialCommunityIcons name="truck-outline" size={44} color={colors.primary} style={styles.modalIcon} />
              <Text style={styles.modalTitle}>Vehicle Details</Text>
              <Text style={styles.modalSubtitle}>{modalTrip?.no}</Text>

              <View style={styles.modalForm}>
                {[
                  ['company', 'Company', 'factory', modalCompany],
                  ['location', 'Location', 'map-marker-outline', modalLocation],
                  ['movement', 'Movement Category', 'swap-horizontal', modalMovement],
                ].map(([key, label, icon, value]) => (
                  <View key={key}>
                    <Text style={styles.fieldLabel}>{label}</Text>
                    <TouchableOpacity activeOpacity={0.85} onPress={() => setPicker(key)} style={styles.dropdownRow}>
                      <MaterialCommunityIcons name={icon} size={18} color={value ? colors.primary : colors.textMuted} />
                      <Text style={[styles.dropdownText, !value && styles.dropdownPlaceholder]} numberOfLines={1}>
                        {value || PICKER[key].title}
                      </Text>
                      <MaterialCommunityIcons name="chevron-down" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>

              {[
                ['account', 'Driver:', modalTrip?.drv],
                ['phone', 'Mobile:', modalTrip?.mob || '-'],
                ['map-marker-path', 'Customer:', modalTrip?.cu || modalTrip?.dest || '-'],
                ['clock-outline', 'Arrived:', modalTrip ? `${fmtTime(modalTrip.gt)} (${fmtDur(waitMins)} ago)` : '-'],
              ].map(([icon, label, value]) => (
                <View key={label} style={styles.modalDetail}>
                  <MaterialCommunityIcons name={icon} size={18} color={colors.textSecondary} style={styles.modalIconSmall} />
                  <Text style={styles.modalDetailLabel}>{label}</Text>
                  <Text style={[styles.modalDetailValue, label === 'Arrived:' && waitMins > GATE_WAIT_LIMIT && { color: colors.danger }]} numberOfLines={1}>
                    {value}
                  </Text>
                </View>
              ))}

              <TouchableOpacity activeOpacity={0.85} onPress={handleConfirmEntry} style={styles.modalConfirmBtn}>
                <LinearGradient colors={colors.gradients.green} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.modalConfirmGradient}>
                  <View style={styles.modalConfirmContent}>
                    <MaterialCommunityIcons name="check-circle-outline" size={20} color={colors.textInverse} />
                    <Text style={styles.modalConfirmText}>Confirm Entry</Text>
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
                <Text style={styles.pickerTitle}>{PICKER[picker].title}</Text>
                <TouchableOpacity onPress={() => setPicker(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <MaterialCommunityIcons name="close" size={22} color={colors.TitleColor} />
                </TouchableOpacity>
              </View>
              {PICKER[picker].options.map(opt => (
                <TouchableOpacity key={opt} activeOpacity={0.8} onPress={() => selectOption(opt)} style={styles.pickerOptionRow}>
                  <View style={styles.pickerOptionTextWrap}>
                    <Text style={styles.pickerOptionTitle}>{opt}</Text>
                    <Text style={styles.pickerOptionSub}>{PICKER[picker].sub}</Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={19} color={colors.textMuted} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : null}
      </Modal>
    </AppLayout>
  );
};

// Styles copied from Vehicle Entry so both screens look the same
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 28 },
  searchSection: { marginBottom: 12, marginTop: 12 },
  searchCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardColor, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 12, paddingHorizontal: 14, height: 54 },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: FontSize?.md || 15, fontFamily: FontFamily?.semiBold, fontWeight: '600', color: colors.textPrimary, paddingVertical: 0 },
  clearBtn: { padding: 4, marginLeft: 6 },
  listSection: { marginBottom: 16 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  listTitle: { fontSize: FontSize?.lg || 19, fontFamily: FontFamily?.bold, fontWeight: '800', color: colors.TitleColor },
  listSubtitle: { fontSize: FontSize?.sm || 13, fontFamily: FontFamily?.semiBold, fontWeight: '600', color: colors.primary },
  vehicleItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.cardColor, borderWidth: 1, borderColor: colors.neutral.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 8 },
  vehicleLeft: { flex: 1, marginRight: 12 },
  vehicleNumber: { fontSize: FontSize?.md || 16, fontFamily: FontFamily?.bold, fontWeight: '700', color: colors.TitleColor },
  vehicleType: { fontSize: FontSize?.sm || 13, fontFamily: FontFamily?.regular, color: colors.textSecondary, marginTop: 2 },
  vehicleDriver: { fontSize: FontSize?.sm || 13, fontFamily: FontFamily?.regular, color: colors.textSecondary, marginTop: 2 },
  vehicleWait: { fontSize: FontSize?.xs || 11, fontFamily: FontFamily?.semiBold, fontWeight: '600', color: colors.warning, marginTop: 3 },
  vehicleRight: { alignItems: 'flex-end' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, alignItems: 'center' },
  statusText: { fontSize: FontSize?.xs || 11, fontFamily: FontFamily?.semiBold, fontWeight: '600', color: colors.textInverse },
  rightIcon: { marginTop: 6 },
  emptyState: { alignItems: 'center', paddingVertical: 56 },
  emptyIcon: { marginBottom: 12 },
  emptyTitle: { fontSize: FontSize?.lg || 19, fontFamily: FontFamily?.bold, fontWeight: '700', color: colors.TitleColor, marginBottom: 6 },
  emptySubtitle: { fontSize: FontSize?.sm || 13, fontFamily: FontFamily?.regular, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: 32 },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  modalContainer: { width: '100%', maxWidth: 360, maxHeight: '86%', backgroundColor: colors.white, borderRadius: 16, overflow: 'hidden', elevation: 10, shadowColor: colors.black, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
  modalClose: { position: 'absolute', top: 12, right: 12, zIndex: 10 },
  modalContent: { padding: 20, alignItems: 'center' },
  modalIcon: { marginBottom: 8 },
  modalTitle: { fontSize: FontSize?.lg || 19, fontFamily: FontFamily?.bold, fontWeight: '800', color: colors.TitleColor, marginBottom: 2 },
  modalSubtitle: { fontSize: FontSize?.md || 15, fontFamily: FontFamily?.semiBold, fontWeight: '700', color: colors.primary, marginBottom: 14 },
  modalForm: { width: '100%', marginBottom: 12 },
  fieldLabel: { fontSize: FontSize?.xs || 12, fontFamily: FontFamily?.semiBold, fontWeight: '700', color: colors.SecondTitleColor, marginBottom: 6, marginTop: 4 },
  dropdownRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardColorLight, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 10, paddingHorizontal: 12, height: 46, gap: 8, marginBottom: 8 },
  dropdownText: { flex: 1, fontSize: FontSize?.sm || 14, fontFamily: FontFamily?.semiBold, fontWeight: '600', color: colors.textPrimary },
  dropdownPlaceholder: { color: colors.placeHolderColor, fontWeight: '400' },
  modalIconSmall: { marginRight: 6 },
  modalDetail: { width: '100%', flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  modalDetailLabel: { fontSize: FontSize?.sm || 13, fontFamily: FontFamily?.semiBold, fontWeight: '600', color: colors.textSecondary, marginRight: 6 },
  modalDetailValue: { flex: 1, fontSize: FontSize?.sm || 13.5, fontFamily: FontFamily?.semiBold, fontWeight: '600', color: colors.textPrimary },
  modalConfirmBtn: { width: '100%', borderRadius: 12, overflow: 'hidden', marginTop: 12 },
  modalConfirmGradient: { height: 52, width: '100%', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  modalConfirmContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  modalConfirmText: { fontSize: FontSize?.md || 16, fontFamily: FontFamily?.bold, fontWeight: '700', color: colors.textInverse },

  pickerBackdrop: { backgroundColor: 'rgba(0, 0, 0, 0.55)', justifyContent: 'center', paddingHorizontal: 20 },
  pickerCard: { backgroundColor: colors.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.neutral.border },
  pickerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  pickerTitle: { fontSize: FontSize?.lg || 18, fontFamily: FontFamily?.bold, fontWeight: '800', color: colors.TitleColor },
  pickerOptionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 11, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: colors.neutral.border },
  pickerOptionTextWrap: { flex: 1, marginRight: 8 },
  pickerOptionTitle: { fontSize: FontSize?.md || 15, fontFamily: FontFamily?.bold, fontWeight: '700', color: colors.TitleColor },
  pickerOptionSub: { fontSize: FontSize?.xs || 12, fontFamily: FontFamily?.regular, color: colors.textSecondary, marginTop: 2 },
});

export default ArrivedAtFactoryScreen;
