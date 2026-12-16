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
  useWindowDimensions,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { useDispatch, useSelector } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  arrivedAtFactory,
  updateDriverStatus,
  getMyActiveTrip,
  addTripExpense,
} from '../../../api/trips';
import { uploadImage, getProfile } from '../../../api/auth';
import { setUser } from '../../../redux/slice/userSlice';
import { askForPhoto, uploadGatePhoto } from '../../../utils/gateTrip';
import {
  Sheet,
  Field,
  PrimaryButton,
} from '../../../components/Workflow/WorkflowUI';

import Colors from '../../../themes/colors';
import DashboardHeader from '../../../components/DashboardHeader/DashboardHeader';
import BottomNav from '../../../components/BottomNav/BottomNav';

import { useModalKeyboard } from '../../../hooks/useKeyboardHeight';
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
    sub: 'Gate exit starts your trip to the customer',
    icon: 'logout-variant',
    auto: true,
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
  // Gate exit = trip to customer started (no Start Transit button)
  GATE_OUT_COMPLETE: 3,
  IN_TRANSIT: 3,
  ARRIVED_AT_CUSTOMER: 4,
  // Unloading done = departed from site (no Departed from Site button)
  UNLOADING_COMPLETE: 5,
  RETURN_TO_FACTORY: 5,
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

function activeTripDriverName(reduxUserState) {
  return (
    reduxUserState?.user?.data?.name ||
    reduxUserState?.user?.name ||
    reduxUserState?.profile?.data?.name ||
    reduxUserState?.profile?.name ||
    ''
  );
}

const DriverDashboardScreen = ({ navigation }) => {
  // Modals: scroll inside + stay above the keyboard
  const modalKb = useModalKeyboard(0.86);
  const { width } = useWindowDimensions();
  const isCompact = width < 365;
  const dispatch = useDispatch();

  const reduxUserState = useSelector(state => state.user || {});
  const storeUser =
    reduxUserState?.user?.data ||
    reduxUserState?.user ||
    reduxUserState?.profile?.data ||
    reduxUserState?.profile ||
    {};

  const [profileData, setProfileData] = useState(null);
  const user = profileData || storeUser || {};
  const driverName =
    user?.name || activeTripDriverName(reduxUserState) || 'Driver';

  const [activeTrip, setActiveTrip] = useState(null);
  const [loadingTrip, setLoadingTrip] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [photoModal, setPhotoModal] = useState(false);
  const [unloadPhoto, setUnloadPhoto] = useState('');
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [expense, setExpense] = useState({
    amount: '',
    description: '',
    photo: '',
  });
  const setExp = (k, v) => setExpense(p => ({ ...p, [k]: v }));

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

  const fetchProfile = useCallback(async () => {
    const res = await getProfile();
    const rawProfile = res?.data?.id
      ? res.data
      : res?.data?.data?.id
      ? res.data.data
      : res?.user?.id
      ? res.user
      : null;

    if (!res?.success || !rawProfile) return;

    setProfileData(rawProfile);

    const fresh = {
      ...rawProfile,
      permissions: res.permissions || [],
      role: res.role || rawProfile?.roles?.[0],
    };
    dispatch(setUser(fresh));
    AsyncStorage.setItem('userData', JSON.stringify(rawProfile)).catch(
      () => {},
    );
  }, [dispatch]);

  useEffect(() => {
    fetchProfile();
    fetchActiveTrip();
  }, [fetchProfile, fetchActiveTrip]);

  const onRefresh = useCallback(() => {
    fetchProfile();
    fetchActiveTrip({ isRefresh: true });
  }, [fetchProfile, fetchActiveTrip]);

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
    user?.assignedVehicleDetails?.registrationNumber ||
    (typeof user?.assignedVehicle === 'string' ? user.assignedVehicle : '') ||
    '-';

  const vehicleMeta = [
    user?.assignedVehicleDetails?.vehicleType,
    user?.assignedVehicleDetails?.make,
  ]
    .filter(Boolean)
    .join(' • ');

  const driverDetailRows = [
    { icon: 'account', label: 'Driver Name', value: user?.name },
    {
      icon: 'badge-account-outline',
      label: 'Employee ID',
      value: user?.userId,
    },
    { icon: 'email-outline', label: 'Email Address', value: user?.email },
    { icon: 'phone-outline', label: 'Phone Number', value: user?.phone },
    {
      icon: 'card-account-details-outline',
      label: 'Driving Licence',
      value: user?.drivingLicenceNumber,
    },
    {
      icon: 'human-male-female',
      label: 'Gender',
      value: user?.gender,
    },
    {
      icon: 'shield-check',
      label: 'Account Status',
      value: user?.status,
    },
  ].filter(row => row.value);

  const loadedQuantityText = activeTrip?.actualQuantity
    ? `${activeTrip.actualQuantity} ${activeTrip.unit || ''}`.trim()
    : activeTrip?.quantity
    ? `${activeTrip.quantity} ${activeTrip.unit || ''}`.trim()
    : '-';

  const materialText =
    activeTrip?.actualMaterial || activeTrip?.materialDescription || '-';

  const customerText = activeTrip?.customer?.partyName || '-';

  const locationText =
    activeTrip?.deliveryLocation || 'No active trip assigned yet';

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
        'No vehicle assigned to your account. Please contact the transport manager.',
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
        Alert.alert('Photo Picker Unavailable', 'Unable to open image picker.');
        return;
      }

      if (type === 'camera') {
        const { PermissionsAndroid } = require('react-native');
        const granted = await PermissionsAndroid.request(
          'android.permission.CAMERA',
        );
        if (granted !== 'granted') {
          Alert.alert(
            'Camera Permission',
            'Camera permission was denied. Please enable it in Settings.',
          );
          return;
        }
      }

      const response = await fn({ mediaType: 'photo', quality: 0.7 });

      if (response?.didCancel) return;
      if (response?.errorCode) {
        Alert.alert(
          'Photo Selection Failed',
          response?.errorMessage || 'Could not select photo.',
        );
        return;
      }

      const uri = response?.assets?.[0]?.uri;
      if (uri) {
        setUnloadPhoto(uri);
      } else {
        Alert.alert('Photo Selection Failed', 'Could not select photo.');
      }
    } catch (error) {
      console.warn('Image picker error:', error?.message);
      Alert.alert('Photo Error', 'Unable to open camera or gallery.');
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
      }

      if (activeStep?.key === 'factory_arrived') {
        setPhotoModal(false);
        await handleArrivedAtFactory(photoUrl);
        setUnloadPhoto('');
        return;
      }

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

  const expenses = activeTrip?.expenses || [];
  const expenseTotal = expenses.reduce(
    (sum, e) => sum + (Number(e.amount) || 0),
    0,
  );
  const money = n =>
    `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

  const openExpense = () => {
    setExpense({ amount: '', description: '', photo: '' });
    setExpenseOpen(true);
  };

  const pickReceipt = async () => {
    const uri = await askForPhoto('Receipt Photo');
    if (uri) setExp('photo', uri);
  };

  const saveExpense = async () => {
    if (submitting || !activeTrip?.id) return;
    const amount = parseFloat(expense.amount);
    if (!(amount > 0)) {
      Alert.alert('Expense', 'Enter a valid amount.');
      return;
    }
    if (!expense.description.trim()) {
      Alert.alert(
        'Expense',
        'Enter expense description (e.g. Toll, Diesel, Food).',
      );
      return;
    }

    setSubmitting(true);
    try {
      let receiptPhoto = null;
      if (expense.photo) {
        receiptPhoto = await uploadGatePhoto(expense.photo);
        if (!receiptPhoto) {
          Alert.alert('Upload Failed', 'Could not upload receipt photo.');
          return;
        }
      }
      const res = await addTripExpense({
        tripId: activeTrip.id,
        amount,
        description: expense.description.trim(),
        expenseDate: new Date().toISOString(),
        ...(receiptPhoto ? { receiptPhoto } : {}),
      });
      if (!res.success) {
        Alert.alert('Expense', res.message || 'Could not add expense.');
        return;
      }
      setExpenseOpen(false);
      Alert.alert('Expense Added', res.message || 'Expense added.');
      await fetchActiveTrip({ isRefresh: true });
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
          userName={driverName}
          name={driverName}
          driverName={driverName}
          user={{ ...user, name: driverName }}
          profilePhoto={user?.profilePhoto}
          unreadCount={0}
          onMenuPress={() => navigation?.openDrawer?.()}
          onNotificationPress={() => navigation?.navigate?.('Notifications')}
          onProfilePress={() => navigation?.navigate?.('ProfileScreen')}
        />
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          isCompact && styles.scrollContentCompact,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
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
              <Text style={styles.vehicleText} numberOfLines={1}>
                {vehicleNumber}
              </Text>
            </View>
            {activeTrip?.id ? (
              <View style={styles.loadPill}>
                <MaterialCommunityIcons
                  name="weight"
                  size={14}
                  color={Colors.primary}
                />
                <Text style={styles.loadPillText} numberOfLines={1}>
                  {loadedQuantityText}
                </Text>
              </View>
            ) : null}
          </View>

          {vehicleMeta ? (
            <View style={[styles.heroRow, styles.vehicleMetaRow]}>
              <MaterialCommunityIcons
                name="truck"
                size={16}
                color={Colors.textInverse}
              />
              <Text style={styles.heroMaterial} numberOfLines={1}>
                {vehicleMeta}
              </Text>
            </View>
          ) : null}

          {activeTrip?.id ? (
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
          ) : null}

          {activeTrip?.id ? (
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
          ) : null}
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
                    <Text style={styles.bigBtnText} numberOfLines={1}>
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

        {/* Trip Expenses Card - visible only after Gate Out (exit) */}
        {activeTrip?.id && stepIndex >= 3 ? (
          <View style={styles.listCard}>
            <View style={styles.expenseHeaderRow}>
              <View style={styles.expenseTitleGroup}>
                <MaterialCommunityIcons
                  name="cash-multiple"
                  size={18}
                  color={Colors.primary}
                />
                <Text style={styles.listHeading} numberOfLines={1}>
                  Trip Expenses · {money(expenseTotal)}
                </Text>
              </View>
              <TouchableOpacity
                onPress={openExpense}
                activeOpacity={0.85}
                style={styles.expenseAddBtn}
              >
                <MaterialCommunityIcons
                  name="plus"
                  size={16}
                  color={Colors.textInverse}
                />
                <Text style={styles.expenseAddText}>Add</Text>
              </TouchableOpacity>
            </View>
            {expenses.length ? (
              expenses.map((e, idx) => (
                <View
                  key={e.id}
                  style={[
                    styles.expenseRow,
                    idx !== expenses.length - 1 && styles.rowBorder,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={e.receiptPhoto ? 'receipt' : 'cash'}
                    size={18}
                    color={Colors.textSecondary}
                  />
                  <Text style={styles.expenseDesc} numberOfLines={1}>
                    {e.description}
                  </Text>
                  <Text style={styles.expenseAmt}>{money(e.amount)}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.expenseEmpty}>
                No expenses yet. Add toll, diesel, food, etc.
              </Text>
            )}
          </View>
        ) : null}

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
                  <Text style={styles.stepTitle} numberOfLines={1}>
                    {item.label}
                  </Text>
                  <Text style={styles.stepStatus} numberOfLines={2}>
                    {item.sub}
                  </Text>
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

      {/* Add Expense Sheet */}
      <Sheet
        visible={expenseOpen}
        onClose={() => setExpenseOpen(false)}
        title="Add Expense"
        subtitle={activeTrip?.tripNumber || ''}
      >
        <Field
          label="Amount (₹)"
          required
          value={expense.amount}
          onChangeText={v => setExp('amount', v.replace(/[^0-9.]/g, ''))}
          keyboardType="numeric"
          placeholder="0.00"
        />
        <Field
          label="Description"
          required
          value={expense.description}
          onChangeText={v => setExp('description', v)}
          placeholder="e.g. Toll, Diesel, Food"
        />
        <TouchableOpacity
          onPress={pickReceipt}
          activeOpacity={0.85}
          style={styles.receiptBtn}
        >
          <MaterialCommunityIcons
            name={expense.photo ? 'check-circle' : 'camera-outline'}
            size={18}
            color={Colors.primary}
          />
          <Text style={styles.receiptText}>
            {expense.photo
              ? 'Receipt attached (tap to change)'
              : 'Receipt photo (optional)'}
          </Text>
        </TouchableOpacity>
        {expense.photo ? (
          <Image
            source={{ uri: expense.photo }}
            style={styles.receiptPreview}
          />
        ) : null}
        <View style={{ height: 12 }} />
        <PrimaryButton
          label={submitting ? 'Saving…' : 'Save Expense'}
          icon="content-save-outline"
          onPress={saveExpense}
          disabled={submitting}
        />
      </Sheet>

      {/* Photo Modal */}
      <Modal
        visible={photoModal}
        transparent={true}
        animationType="slide"
        onRequestClose={closePhotoModal}
      >
        <View style={[styles.modalBg, modalKb.backdropStyle]}>
          <View style={[styles.modalBox, { maxHeight: modalKb.maxHeight }]}>
            <ScrollView
              style={styles.modalScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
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
                      name="file-image-outline"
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
            </ScrollView>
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
    paddingBottom: 96,
  },
  scrollContentCompact: {
    padding: 11,
    paddingBottom: 96,
  },
  heroCard: {
    borderRadius: 18,
    padding: 14,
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
    gap: 8,
    marginBottom: 8,
  },
  vehicleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  vehicleText: {
    fontSize: 16.5,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  loadPill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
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
  vehicleMetaRow: {
    marginBottom: 6,
  },
  heroMaterial: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  tripLoc: {
    flex: 1,
    fontSize: 12.5,
    color: Colors.textInverse,
    opacity: 0.92,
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
    gap: 8,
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
    fontSize: 14.5,
    fontWeight: '700',
    color: Colors.TitleColor,
    marginBottom: 14,
    lineHeight: 20,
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
    minHeight: 56,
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
    flexShrink: 0,
  },
  bigBtnText: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  listCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 18,
    paddingVertical: 12,
    marginBottom: 14,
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
  expenseHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 14,
    marginBottom: 6,
  },
  expenseTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  listHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.TitleColor,
    flexShrink: 1,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 11,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 11,
  },
  detailIconBox: {
    backgroundColor: Colors.primaryBg,
  },
  detailLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0.3,
  },
  detailValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.TitleColor,
    marginTop: 2,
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
    flexShrink: 0,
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
    lineHeight: 16,
  },
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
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
  expenseAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 4,
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  expenseAddText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  expenseDesc: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.TitleColor,
  },
  expenseAmt: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
    flexShrink: 0,
  },
  expenseEmpty: {
    fontSize: 12,
    color: Colors.textSecondary,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  receiptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
  },
  receiptText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
    flex: 1,
  },
  receiptPreview: {
    width: '100%',
    height: 140,
    borderRadius: 12,
    marginTop: 10,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  modalScroll: {
    flexGrow: 0,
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
