import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  Modal,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { useDispatch, useSelector } from 'react-redux';
import {
  driverArrived,
  driverAction,
} from '../../../redux/slice/workflowSlice';
import { ROLE_LABEL, isOpen, ownerOf, stageOf } from '../../../utils/workflow';

import Colors from '../../../themes/colors';
import DashboardHeader from '../../../components/DashboardHeader/DashboardHeader';
import BottomNav from '../../../components/BottomNav/BottomNav';

const TRIP_DATA = {
  vehicleNumber: 'UP32 CN 4418',
  driverName: 'Rajesh Kumar',
  customerName: 'Acme Construction',
  customerLocation: 'Site A, Industrial Area',
  loadedQuantity: '5000 KG',
  materialName: 'Cement',
};

const STEPS = [
  {
    key: 'factory_arrived',
    label: 'Arrived at Factory',
    sub: 'Confirm arrival at factory gate',
    icon: 'factory',
    doneMsg: 'Factory arrival updated.',
  },
  {
    key: 'maal_loaded',
    label: 'Material Loaded',
    sub: 'Updated by Dispatch Manager',
    icon: 'package-variant-closed',
    auto: true, // no driver button – Dispatch marks loading complete
  },
  {
    key: 'gate_out',
    label: 'Gate Out (Exit)',
    sub: 'Updated by Gate Security',
    icon: 'logout-variant',
    auto: true, // no driver button – Gateman confirms exit
  },
  {
    key: 'reached_customer',
    label: 'Reached Customer',
    sub: 'Confirm arrival at customer site',
    icon: 'map-marker-check-outline',
    doneMsg: 'Customer arrival updated.',
  },
  {
    key: 'unloading_done',
    label: 'Unloading Photo & Done',
    sub: 'Attach unloading photo and mark done',
    icon: 'camera-plus-outline',
    needPhoto: true,
  },
  {
    key: 'left_site',
    label: 'Departed from Site',
    sub: 'Confirm departure from customer site',
    icon: 'truck-fast-outline',
    doneMsg: 'Site departure updated.',
  },
];

const DriverDashboardScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.user || {});
  const { trips, vehicles } = useSelector(state => state.workflow);
  const [photoModal, setPhotoModal] = useState(false);
  const [unloadPhoto, setUnloadPhoto] = useState('');

  // Trip & factory movement for this vehicle (live from store)
  const trip = useMemo(
    () => trips.find(t => t.no === TRIP_DATA.vehicleNumber),
    [trips],
  );
  const factoryV = trip?.vid ? vehicles.find(v => v.id === trip.vid) : null;

  // 0 Arrived • 1 Loaded (Dispatch) • 2 Gate out (Gateman) • 3 Reached • 4 Unloaded • 5 Departed • 6 Done
  const stepIndex =
    !trip || trip.st === 0
      ? 0
      : trip.st <= 2
      ? factoryV && factoryV.st >= 2
        ? 2
        : 1
      : trip.st;

  const isCompleted = stepIndex >= STEPS.length;
  const activeStep = STEPS[Math.min(stepIndex, STEPS.length - 1)];
  const progressPct = Math.round(
    (Math.min(stepIndex, STEPS.length) / STEPS.length) * 100,
  );

  // Message shown while waiting for Dispatch / Gateman (no button)
  const waitingText = (() => {
    if (!activeStep.auto || isCompleted) return '';
    if (trip?.st === 1) {
      return 'Waiting at gate – Gate Security will allow you inside.';
    }
    if (!factoryV) return 'Inside factory.';
    const owner = isOpen(factoryV) ? ROLE_LABEL[ownerOf(factoryV)] : '';
    return stepIndex === 1
      ? `Inside factory • ${stageOf(factoryV)}${
          owner ? ` (${owner})` : ''
        }. Dispatch Manager will mark loading complete.`
      : `Loaded ✔ • ${stageOf(factoryV)}${
          owner ? ` (${owner})` : ''
        }. Gate Security will mark your exit.`;
  })();

  const handleMainButton = () => {
    if (isCompleted || activeStep.auto) return;

    if (activeStep.needPhoto) {
      setPhotoModal(true);
      return;
    }

    // Arrived at Factory → Gate Security dashboard gets the driver in "Arrived at Factory"
    if (activeStep.key === 'factory_arrived') {
      dispatch(
        driverArrived({
          no: TRIP_DATA.vehicleNumber,
          driver: user?.name || TRIP_DATA.driverName,
          mobile: user?.mobile || user?.phone || '',
          cu: TRIP_DATA.customerName,
          dest: TRIP_DATA.customerLocation,
          cat: 'Outward',
        }),
      );
      Alert.alert('Status Updated', 'Factory arrival sent to Gate Security.');
      return;
    }

    // Reached customer / Departed from site → Transport Manager & Director notified
    if (trip) dispatch(driverAction({ id: trip.id, user: user?.name }));
    Alert.alert(
      activeStep.key === 'left_site' ? 'Trip Completed' : 'Status Updated',
      activeStep.doneMsg,
    );
  };

  const pickPhoto = async type => {
    try {
      const picker = require('react-native-image-picker');
      const fn =
        type === 'camera' ? picker.launchCamera : picker.launchImageLibrary;

      if (typeof fn === 'function') {
        fn({ mediaType: 'photo', quality: 0.7 }, res => {
          if (res?.didCancel || res?.errorCode) return;
          const uri = res?.assets?.[0]?.uri;
          if (uri) setUnloadPhoto(uri);
        });
        return;
      }
    } catch (e) {
      // Fallback when image picker is not linked
    }

    setUnloadPhoto(`unload_photo_${Date.now()}.jpg`);
  };

  const confirmUnloading = () => {
    if (!unloadPhoto) {
      Alert.alert(
        'Photo Required',
        'Please capture or select an unloading photo.',
      );
      return;
    }
    setPhotoModal(false);
    if (trip) dispatch(driverAction({ id: trip.id, user: user?.name }));
    Alert.alert('Unloading Saved', 'Unloading photo and status updated.');
  };

  return (
    <View style={styles.screenRoot}>
      <LinearGradient
        colors={Colors.gradients.navy}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.headerWrap}
      >
        <DashboardHeader
          userRole="Driver"
          userName={user?.name || TRIP_DATA.driverName}
          unreadCount={0}
          onMenuPress={() => navigation?.openDrawer?.()}
          onSearchPress={() => navigation?.navigate?.('Search')}
          onNotificationPress={() => navigation?.navigate?.('Notifications')}
          onProfilePress={() => navigation?.navigate?.('ProfileScreen')}
        />
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Vehicle & Trip Banner Card */}
        <LinearGradient
          colors={Colors.gradients.purple}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroTopRow}>
            <View style={styles.vehicleBadge}>
              <MaterialCommunityIcons
                name="truck-outline"
                size={18}
                color={Colors.textInverse}
              />
              <Text style={styles.vehicleText}>{TRIP_DATA.vehicleNumber}</Text>
            </View>
            <View style={styles.loadPill}>
              <MaterialCommunityIcons
                name="weight"
                size={14}
                color={Colors.primary}
              />
              <Text style={styles.loadPillText}>
                {factoryV?.loadedQty
                  ? `${factoryV.loadedQty} ${factoryV.unit || ''}`
                  : TRIP_DATA.loadedQuantity}
              </Text>
            </View>
          </View>

          <View style={styles.heroRow}>
            <MaterialCommunityIcons
              name="package-variant"
              size={16}
              color={Colors.textInverse}
            />
            <Text style={styles.heroMaterial} numberOfLines={1}>
              {factoryV?.loadedMaterial ||
                factoryV?.material ||
                TRIP_DATA.materialName}{' '}
              • {factoryV?.cu || TRIP_DATA.customerName}
            </Text>
          </View>

          <View style={styles.locationRow}>
            <MaterialCommunityIcons
              name="map-marker-outline"
              size={15}
              color={Colors.textInverse}
            />
            <Text style={styles.tripLoc} numberOfLines={1}>
              {TRIP_DATA.customerLocation}
            </Text>
          </View>
        </LinearGradient>

        {/* Active Step Action Card */}
        <View style={styles.actionCard}>
          <View style={styles.actionTopRow}>
            <View style={styles.stepPill}>
              <MaterialCommunityIcons
                name="progress-check"
                size={14}
                color={Colors.primary}
              />
              <Text style={styles.stepCounter}>
                Step {Math.min(stepIndex + 1, STEPS.length)} / {STEPS.length}
              </Text>
            </View>
            <Text style={styles.progressPctText}>{progressPct}% Done</Text>
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
          </View>

          <Text style={styles.currentTitle}>
            {isCompleted ? 'Trip cycle completed' : activeStep.sub}
          </Text>

          {!isCompleted && activeStep.auto && (
            <View style={styles.waitBox}>
              <MaterialCommunityIcons
                name="timer-sand"
                size={20}
                color={Colors.warning}
              />
              <Text style={styles.waitText}>{waitingText}</Text>
            </View>
          )}

          {!isCompleted && !activeStep.auto && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleMainButton}
              style={styles.bigBtnWrap}
            >
              <LinearGradient
                colors={Colors.gradients.green}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.bigBtn}
              >
                <View style={styles.btnIconCircle}>
                  <MaterialCommunityIcons
                    name={activeStep.icon}
                    size={22}
                    color={Colors.textInverse}
                  />
                </View>
                <Text style={styles.bigBtnText}>{activeStep.label}</Text>
                <MaterialCommunityIcons
                  name="arrow-right-circle-outline"
                  size={22}
                  color={Colors.textInverse}
                />
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>

        {/* Trip Steps Checklist Card */}
        <View style={styles.listCard}>
          <View style={styles.listHeaderRow}>
            <MaterialCommunityIcons
              name="format-list-checks"
              size={18}
              color={Colors.primary}
            />
            <Text style={styles.listHeading}>Trip Workflow</Text>
          </View>

          {STEPS.map((item, idx) => {
            const done = idx < stepIndex;
            const current = idx === stepIndex && !isCompleted;

            return (
              <View
                key={item.key}
                style={[
                  styles.stepRow,
                  idx !== STEPS.length - 1 && styles.rowBorder,
                  current && styles.currentRowBg,
                ]}
              >
                <View
                  style={[
                    styles.stepIconBox,
                    done
                      ? styles.iconDone
                      : current
                      ? styles.iconCurrent
                      : styles.iconPending,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={done ? 'check-bold' : item.icon}
                    size={20}
                    color={
                      done
                        ? Colors.success
                        : current
                        ? Colors.primary
                        : Colors.textMuted
                    }
                  />
                </View>

                <View style={styles.stepTextBox}>
                  <Text style={styles.stepTitle}>{item.label}</Text>
                  <Text style={styles.stepStatus}>{item.sub}</Text>
                </View>

                <View
                  style={[
                    styles.statusTag,
                    done
                      ? styles.tagDone
                      : current
                      ? styles.tagCurrent
                      : styles.tagPending,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={
                      done
                        ? 'check-circle-outline'
                        : current
                        ? 'play-circle-outline'
                        : 'clock-outline'
                    }
                    size={12}
                    color={
                      done
                        ? Colors.success
                        : current
                        ? Colors.textInverse
                        : Colors.textMuted
                    }
                  />
                  <Text
                    style={[
                      styles.statusTagText,
                      done
                        ? styles.tagDoneText
                        : current
                        ? styles.tagCurrentText
                        : styles.tagPendingText,
                    ]}
                  >
                    {done
                      ? 'Done'
                      : current
                      ? item.auto
                        ? 'Waiting'
                        : 'Active'
                      : 'Pending'}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Unloading Photo Modal */}
      <Modal
        visible={photoModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setPhotoModal(false)}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeaderRow}>
              <MaterialCommunityIcons
                name="camera-plus-outline"
                size={20}
                color={Colors.primary}
              />
              <Text style={styles.modalTitle}>Unloading Photo Proof</Text>
            </View>

            <View style={styles.photoRow}>
              <TouchableOpacity
                onPress={() => pickPhoto('camera')}
                style={styles.photoPickBtn}
              >
                <MaterialCommunityIcons
                  name="camera-outline"
                  size={20}
                  color={Colors.primary}
                />
                <Text style={styles.photoPickText}>Take Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => pickPhoto('gallery')}
                style={styles.photoPickBtn}
              >
                <MaterialCommunityIcons
                  name="image-outline"
                  size={20}
                  color={Colors.primary}
                />
                <Text style={styles.photoPickText}>Gallery</Text>
              </TouchableOpacity>
            </View>

            {unloadPhoto ? (
              unloadPhoto.startsWith('unload_photo_') ? (
                <View style={styles.photoNameRow}>
                  <MaterialCommunityIcons
                    name="file-image-check-outline"
                    size={18}
                    color={Colors.success}
                  />
                  <Text style={styles.photoName} numberOfLines={1}>
                    {unloadPhoto}
                  </Text>
                </View>
              ) : (
                <Image
                  source={{ uri: unloadPhoto }}
                  style={styles.photoPreview}
                  resizeMode="cover"
                />
              )
            ) : (
              <View style={styles.noPhotoBox}>
                <MaterialCommunityIcons
                  name="image-off-outline"
                  size={22}
                  color={Colors.textMuted}
                />
                <Text style={styles.noPhotoText}>No photo attached yet</Text>
              </View>
            )}

            <TouchableOpacity
              onPress={confirmUnloading}
              style={styles.savePhotoBtn}
            >
              <MaterialCommunityIcons
                name="check-circle-outline"
                size={18}
                color={Colors.textInverse}
              />
              <Text style={styles.savePhotoText}>Complete Unloading</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setPhotoModal(false)}
              style={styles.cancelBtn}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <BottomNav active="DriverDashboard" navigation={navigation} />
    </View>
  );
};

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerWrap: {
    zIndex: 10,
    elevation: 4,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 92,
  },
  heroCard: {
    borderRadius: 18,
    padding: 10,
    marginBottom: 14,
    elevation: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  vehicleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  vehicleText: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  loadPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.white,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  loadPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroMaterial: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 5,
  },
  tripLoc: {
    flex: 1,
    fontSize: 12.5,
    color: Colors.textInverse,
    opacity: 0.9,
  },
  actionCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
  },
  actionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  stepCounter: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
  },
  progressPctText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: Colors.cardColorLight,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: Colors.primary,
  },
  currentTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.TitleColor,
    marginBottom: 14,
  },
  bigBtnWrap: {
    borderRadius: 14,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
  },
  bigBtn: {
    minHeight: 58,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  btnIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigBtnText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  listCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 18,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    marginBottom: 6,
  },
  listHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.TitleColor,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral.border,
  },
  currentRowBg: {
    backgroundColor: Colors.primaryBg,
  },
  stepIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDone: {
    backgroundColor: Colors.successBg,
  },
  iconCurrent: {
    backgroundColor: Colors.primaryLight,
  },
  iconPending: {
    backgroundColor: Colors.cardColorLight,
  },
  stepTextBox: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.TitleColor,
  },
  stepStatus: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tagDone: {
    backgroundColor: Colors.successBg,
  },
  tagCurrent: {
    backgroundColor: Colors.primary,
  },
  tagPending: {
    backgroundColor: Colors.cardColorLight,
  },
  statusTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  tagDoneText: {
    color: Colors.success,
  },
  tagCurrentText: {
    color: Colors.textInverse,
  },
  tagPendingText: {
    color: Colors.textMuted,
  },
  waitBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.warningBg,
    borderRadius: 14,
    padding: 14,
  },
  waitText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.TitleColor,
    lineHeight: 18,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  modalBox: {
    backgroundColor: Colors.cardColor,
    borderRadius: 18,
    padding: 16,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.TitleColor,
  },
  photoRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  photoPickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
  },
  photoPickText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  photoPreview: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    marginBottom: 12,
  },
  photoNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.successBg,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  photoName: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.success,
  },
  noPhotoBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: Colors.cardColorLight,
  },
  noPhotoText: {
    fontSize: 12.5,
    color: Colors.textMuted,
  },
  savePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    marginBottom: 8,
  },
  savePhotoText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  cancelBtn: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});

export default DriverDashboardScreen;
