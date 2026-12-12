import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  Modal,
  ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { useSelector } from 'react-redux';
import {
  arrivedAtFactory,
  updateDriverStatus,
  getMyActiveTrip,
} from '../../../api/trips';
import { uploadImage } from '../../../api/auth';

import Colors from '../../../themes/colors';
import DashboardHeader from '../../../components/DashboardHeader/DashboardHeader';
import BottomNav from '../../../components/BottomNav/BottomNav';

const FALLBACK_TRIP = {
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
    sub: 'Capture arrival photo at factory gate',
    icon: 'factory',
    needPhoto: true,
    doneMsg: 'Factory arrival updated.',
  },
  {
    key: 'maal_loaded',
    label: 'Material Loaded',
    sub: 'Updated by Gate-In / Dispatch Manager',
    icon: 'package-variant-closed',
    auto: true,
  },
  {
    key: 'gate_out',
    label: 'Gate Out (Exit)',
    sub: 'Updated after Bill & Gate Security exit',
    icon: 'logout-variant',
    auto: true,
  },
  {
    key: 'in_transit',
    label: 'Start Transit',
    sub: 'Confirm trip started toward customer',
    icon: 'truck-delivery-outline',
    driverAction: 'IN_TRANSIT',
    doneMsg: 'You are now in transit.',
  },
  {
    key: 'reached_customer',
    label: 'Reached Customer',
    sub: 'Confirm arrival at customer site',
    icon: 'map-marker-check-outline',
    driverAction: 'ARRIVED_AT_CUSTOMER',
    doneMsg: 'Customer arrival updated.',
  },
  {
    key: 'unloading_done',
    label: 'Unloading Photo & Done',
    sub: 'Attach unloading photo and mark done',
    icon: 'camera-plus-outline',
    driverAction: 'UNLOADING_COMPLETE',
    needPhoto: true,
  },
  {
    key: 'left_site',
    label: 'Departed from Site',
    sub: 'Confirm departure from customer site',
    icon: 'truck-fast-outline',
    driverAction: 'RETURN_TO_FACTORY',
    doneMsg: 'Return to factory started.',
  },
  {
    key: 'return_factory',
    label: 'Returned to Factory',
    sub: 'Confirm return arrival at factory',
    icon: 'home-export-outline',
    driverAction: 'ARRIVED_AT_FACTORY_FINAL',
    doneMsg: 'Trip completed successfully.',
  },
];

const STATUS_TO_STEP_INDEX = {
  ARRIVED_AT_FACTORY: 1,
  GATE_IN_COMPLETE: 1,
  TRIP_ASSIGNED: 1,
  LOADING_COMPLETE: 2,
  BILL_GENERATED: 2,
  GATE_OUT_COMPLETE: 3,
  IN_TRANSIT: 4,
  ARRIVED_AT_CUSTOMER: 5,
  UNLOADING_COMPLETE: 6,
  RETURN_TO_FACTORY: 7,
  TRIP_COMPLETE: STEPS.length,
};

const isImageUri = value =>
  typeof value === 'string' &&
  (value.startsWith('file://') ||
    value.startsWith('content://') ||
    value.startsWith('http://') ||
    value.startsWith('https://'));

const buildPhotoFile = uri => {
  const fileName = uri.split('/').pop() || `unload_${Date.now()}.jpg`;
  const ext = fileName.split('.').pop()?.toLowerCase();
  const mimeType =
    ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';

  return {
    uri,
    name: fileName,
    type: mimeType,
  };
};

const DriverDashboardScreen = ({ navigation }) => {
  const { user } = useSelector(state => state.user || {});
  const [activeTrip, setActiveTrip] = useState(null);
  const [loadingTrip, setLoadingTrip] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [photoModal, setPhotoModal] = useState(false);
  const [unloadPhoto, setUnloadPhoto] = useState('');

  const fetchActiveTrip = useCallback(async ({ isRefresh = false } = {}) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoadingTrip(true);
    }

    const res = await getMyActiveTrip();
    if (res.success) {
      setActiveTrip(res.data || null);
    } else if (!isRefresh) {
      Alert.alert('Error', res.message || 'Could not load active trip.');
    }

    setLoadingTrip(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchActiveTrip();
  }, [fetchActiveTrip]);

  const stepIndex = useMemo(() => {
    if (!activeTrip || !activeTrip.status) return 0;
    const mapped = STATUS_TO_STEP_INDEX[activeTrip.status];
    return typeof mapped === 'number' ? mapped : 0;
  }, [activeTrip]);

  const isCompleted = stepIndex >= STEPS.length;
  const activeStep = STEPS[Math.min(stepIndex, STEPS.length - 1)];
  const progressPct = Math.round(
    (Math.min(stepIndex, STEPS.length) / STEPS.length) * 100,
  );

  const vehicleNumber =
    activeTrip?.vehicleRegNo ||
    activeTrip?.vehicle?.registrationNumber ||
    FALLBACK_TRIP.vehicleNumber;

  const loadedQuantityText = activeTrip?.actualQuantity
    ? `${activeTrip.actualQuantity} ${activeTrip.unit || ''}`.trim()
    : activeTrip?.quantity
    ? `${activeTrip.quantity} ${activeTrip.unit || ''}`.trim()
    : FALLBACK_TRIP.loadedQuantity;

  const materialText =
    activeTrip?.actualMaterial ||
    activeTrip?.materialDescription ||
    FALLBACK_TRIP.materialName;

  const customerText =
    activeTrip?.customer?.partyName || FALLBACK_TRIP.customerName;

  const locationText =
    activeTrip?.deliveryLocation || FALLBACK_TRIP.customerLocation;

  const waitingText = useMemo(() => {
    if (!activeStep?.auto || isCompleted) return '';
    if (activeTrip?.status === 'ARRIVED_AT_FACTORY') {
      return 'Waiting at gate – Gate Security will mark Gate-In.';
    }
    if (
      activeTrip?.status === 'GATE_IN_COMPLETE' ||
      activeTrip?.status === 'TRIP_ASSIGNED'
    ) {
      return 'Inside factory – Dispatch Manager will complete material loading.';
    }
    if (
      activeTrip?.status === 'LOADING_COMPLETE' ||
      activeTrip?.status === 'BILL_GENERATED'
    ) {
      return 'Loaded ✔ – Waiting for Bill / Gate-Out exit clearance.';
    }
    return 'Waiting for next step clearance.';
  }, [activeStep, isCompleted, activeTrip?.status]);

  const handleArrivedAtFactory = async (photoUrl = null) => {
    const vehicleId =
      activeTrip?.vehicleId ||
      user?.assignedVehicleDetails?.id ||
      user?.assignedVehicleId ||
      user?.vehicleId ||
      null;

    if (!vehicleId) {
      Alert.alert(
        'Vehicle Missing',
        'No vehicle assigned to your account. Please contact transport manager.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await arrivedAtFactory({
        vehicleId,
        ...(photoUrl ? { arrivedAtFactoryPhoto: photoUrl } : {}),
        note: 'Arrived at factory gate',
      });

      if (!res.success) {
        Alert.alert(
          'Update Failed',
          res.message || 'Could not update factory arrival.',
        );
        return;
      }

      setActiveTrip(res.data || null);
      Alert.alert('Status Updated', res.message || 'Factory arrival updated.');
    } finally {
      setSubmitting(false);
    }
  };

  const triggerDriverAction = async (action, extraPayload = {}) => {
    if (!activeTrip?.id) {
      Alert.alert('No Active Trip', 'Start a trip first.');
      return false;
    }

    const photoUrl = extraPayload.photoUrl || extraPayload.photo || null;

    const payload = {
      tripId: activeTrip.id,
      action,
      ...(photoUrl ? { photo: photoUrl } : {}),
      ...(extraPayload.note ? { note: extraPayload.note } : {}),
    };

    setSubmitting(true);
    try {
      const res = await updateDriverStatus(payload);

      if (!res.success) {
        Alert.alert('Update Failed', res.message || 'Trip update failed.');
        return false;
      }

      if (res.data?.status === 'TRIP_COMPLETE') {
        setActiveTrip(null);
      } else if (res.data) {
        setActiveTrip(res.data);
      } else {
        await fetchActiveTrip({ isRefresh: true });
      }

      Alert.alert('Status Updated', res.message || 'Trip status updated.');
      return true;
    } finally {
      setSubmitting(false);
    }
  };

  const handleMainButton = async () => {
    if (submitting || isCompleted || activeStep?.auto) return;

    if (activeStep.needPhoto) {
      setUnloadPhoto('');
      setPhotoModal(true);
      return;
    }

    if (activeStep.driverAction) {
      await triggerDriverAction(activeStep.driverAction);
    }
  };

  const pickPhoto = async type => {
    try {
      const picker = require('react-native-image-picker');
      const fn =
        type === 'camera' ? picker?.launchCamera : picker?.launchImageLibrary;

      if (typeof fn !== 'function') {
        Alert.alert('Photo', 'Image picker available nahi hai.');
        return;
      }

      if (type === 'camera') {
        // Manifest declares CAMERA, so request it at runtime before launchCamera
        const { PermissionsAndroid } = require('react-native');
        const granted = await PermissionsAndroid.request(
          'android.permission.CAMERA',
        );
        if (granted !== 'granted') {
          Alert.alert(
            'Camera Permission',
            'Camera permission denied. Please enable it in Settings.',
          );
          return;
        }
      }

      const response = await fn({ mediaType: 'photo', quality: 0.7 });

      if (response?.didCancel) return;
      if (response?.errorCode) {
        Alert.alert(
          'Photo',
          response?.errorMessage || 'Photo select nahi ho paya.',
        );
        return;
      }

      const uri = response?.assets?.[0]?.uri;
      if (uri) {
        setUnloadPhoto(uri);
      } else {
        Alert.alert('Photo', 'Photo select nahi ho paya.');
      }
    } catch (error) {
      console.warn('Image picker error:', error?.message);
      Alert.alert('Photo', 'Camera/Gallery open nahi ho paya.');
    }
  };

  const confirmUnloading = async () => {
    if (submitting) return;

    if (!unloadPhoto) {
      Alert.alert('Photo Required', 'Please capture or select a photo.');
      return;
    }

    if (!isImageUri(unloadPhoto)) {
      Alert.alert('Invalid Photo', 'Please select a valid image.');
      return;
    }

    setSubmitting(true);

    try {
      let photoUrl = unloadPhoto;

      // Local image ko Cloudinary par upload karo
      if (!/^https?:\/\//i.test(unloadPhoto)) {
        const file = buildPhotoFile(unloadPhoto);

        const upload = await uploadImage(file);

        if (!upload?.success || !upload?.imageUrl) {
          Alert.alert(
            'Photo Upload Failed',
            upload?.message || 'Could not upload photo.',
          );
          return;
        }

        photoUrl = upload.imageUrl;

        console.log('Cloudinary Image URL:', photoUrl);
      }

      // Factory Arrival
      if (activeStep?.key === 'factory_arrived') {
        setPhotoModal(false);

        await handleArrivedAtFactory(photoUrl);

        setUnloadPhoto('');
        return;
      }

      // Unloading Complete
      if (activeStep?.key === 'unloading_done') {
        setPhotoModal(false);

        const completed = await triggerDriverAction('UNLOADING_COMPLETE', {
          photoUrl,
          note: 'Unloading completed',
        });

        if (completed) {
          setUnloadPhoto('');
        } else {
          setPhotoModal(true);
        }

        return;
      }

      Alert.alert(
        'Invalid Step',
        'Photo upload is not available for this trip step.',
      );
    } catch (error) {
      console.error('Confirm unloading error:', error);

      Alert.alert('Upload Failed', error?.message || 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const closePhotoModal = () => {
    setPhotoModal(false);
    setUnloadPhoto('');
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
          userName={user?.name || FALLBACK_TRIP.driverName}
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchActiveTrip({ isRefresh: true })}
            colors={[Colors.primary]}
          />
        }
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
              <Text style={styles.vehicleText}>{vehicleNumber}</Text>
            </View>
            <View style={styles.loadPill}>
              <MaterialCommunityIcons
                name="weight"
                size={14}
                color={Colors.primary}
              />
              <Text style={styles.loadPillText}>{loadedQuantityText}</Text>
            </View>
          </View>

          <View style={styles.heroRow}>
            <MaterialCommunityIcons
              name="package-variant"
              size={16}
              color={Colors.textInverse}
            />
            <Text style={styles.heroMaterial} numberOfLines={1}>
              {materialText} • {customerText}
            </Text>
          </View>

          <View style={styles.locationRow}>
            <MaterialCommunityIcons
              name="map-marker-outline"
              size={15}
              color={Colors.textInverse}
            />
            <Text style={styles.tripLoc} numberOfLines={1}>
              {activeTrip?.tripNumber ? `${activeTrip.tripNumber} • ` : ''}
              {locationText}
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

          {loadingTrip ? (
            <View style={styles.loaderRow}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.loaderText}>Loading active trip...</Text>
            </View>
          ) : (
            <>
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
                  disabled={submitting}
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
                      {submitting ? (
                        <ActivityIndicator
                          size="small"
                          color={Colors.textInverse}
                        />
                      ) : (
                        <MaterialCommunityIcons
                          name={activeStep.icon}
                          size={22}
                          color={Colors.textInverse}
                        />
                      )}
                    </View>
                    <Text style={styles.bigBtnText}>
                      {submitting ? 'Updating...' : activeStep.label}
                    </Text>
                    <MaterialCommunityIcons
                      name="arrow-right-circle-outline"
                      size={22}
                      color={Colors.textInverse}
                    />
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </>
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

      {/* Photo Modal */}
      <Modal
        visible={photoModal}
        transparent={true}
        animationType="slide"
        onRequestClose={closePhotoModal}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeaderRow}>
              <MaterialCommunityIcons
                name="camera-plus-outline"
                size={20}
                color={Colors.primary}
              />
              <Text style={styles.modalTitle}>
                {activeStep?.key === 'factory_arrived'
                  ? 'Factory Arrival Photo'
                  : 'Unloading Photo Proof'}
              </Text>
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

              {activeStep?.key !== 'factory_arrived' && (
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
              )}
            </View>

            {unloadPhoto ? (
              isImageUri(unloadPhoto) ? (
                <Image
                  source={{ uri: unloadPhoto }}
                  style={styles.photoPreview}
                  resizeMode="cover"
                />
              ) : (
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
              disabled={submitting}
              style={styles.savePhotoBtn}
              activeOpacity={0.85}
            >
              <MaterialCommunityIcons
                name="check-circle-outline"
                size={18}
                color={Colors.textInverse}
              />
              <Text style={styles.savePhotoText}>
                {submitting
                  ? 'Updating...'
                  : activeStep?.key === 'factory_arrived'
                  ? 'Complete Arrival'
                  : 'Complete Unloading'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={closePhotoModal}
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
  loaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  loaderText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Colors.textSecondary,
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
