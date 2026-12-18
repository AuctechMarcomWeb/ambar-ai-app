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
import { useFocusEffect } from '@react-navigation/native';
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
    labelHi: 'फैक्ट्री पहुँचे',
    sub: 'Capture arrival photo at factory gate',
    subHi: 'फैक्ट्री गेट पर पहुँचकर फोटो खींचें',
    icon: 'factory',
    needPhoto: true,
    doneMsg: 'Factory arrival updated.',
  },
  {
    key: 'maal_loaded',
    label: 'Material Loaded',
    labelHi: 'माल लोड हुआ',
    sub: 'Updated by Gate-In / Dispatch Manager',
    subHi: 'गेट / डिस्पैच मैनेजर अपडेट करेंगे',
    icon: 'package-variant-closed',
    auto: true,
  },
  {
    key: 'gate_out',
    label: 'Gate Out (Exit)',
    labelHi: 'गेट से बाहर',
    sub: 'Gate exit starts your trip to the customer',
    subHi: 'गेट से निकलते ही कस्टमर की ट्रिप शुरू',
    icon: 'logout-variant',
    auto: true,
  },
  {
    key: 'reached_customer',
    label: 'Reached Customer',
    labelHi: 'कस्टमर के पास पहुँचे',
    sub: 'Confirm arrival at customer site',
    subHi: 'कस्टमर साइट पर पहुँचकर बटन दबाएँ',
    icon: 'map-marker-check-outline',
    driverAction: 'ARRIVED_AT_CUSTOMER',
    doneMsg: 'Customer arrival updated.',
  },
  {
    key: 'unloading_done',
    label: 'Unloading Photo & Done',
    labelHi: 'माल उतारा – फोटो लगाएँ',
    sub: 'Attach unloading photo and mark done',
    subHi: 'माल उतारने की फोटो लगाकर पूरा करें',
    icon: 'camera-plus-outline',
    driverAction: 'UNLOADING_COMPLETE',
    needPhoto: true,
  },
  {
    key: 'return_factory',
    label: 'Returned to Factory',
    labelHi: 'फैक्ट्री वापस आए',
    sub: 'Confirm return arrival at factory',
    subHi: 'फैक्ट्री वापस पहुँचकर बटन दबाएँ',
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

// Short, driver-friendly status for the hero card (English · Hindi)
const TRIP_STATUS_TEXT = {
  ARRIVED_AT_FACTORY: 'Waiting at gate · गेट पर इंतज़ार',
  GATE_IN_COMPLETE: 'Inside factory · फैक्ट्री के अंदर',
  TRIP_ASSIGNED: 'Loading soon · लोडिंग जल्द',
  LOADING_COMPLETE: 'Loaded · माल लोड',
  BILL_GENERATED: 'Bill ready · बिल तैयार',
  GATE_OUT_COMPLETE: 'On the way · रास्ते में',
  IN_TRANSIT: 'On the way · रास्ते में',
  ARRIVED_AT_CUSTOMER: 'At customer · कस्टमर पर',
  UNLOADING_COMPLETE: 'Returning · वापसी',
  RETURN_TO_FACTORY: 'Returning · वापसी',
};

// Auto refresh while the driver is waiting for Gate / TM / Dispatch
const AUTO_REFRESH_MS = 30000;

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

  // silent = background refresh (focus / auto): no spinner, no error popup
  const fetchActiveTrip = useCallback(
    async ({ isRefresh = false, silent = false } = {}) => {
      if (isRefresh) {
        setRefreshing(true);
      } else if (!silent) {
        setLoadingTrip(true);
      }

      const res = await getMyActiveTrip();
      if (res.success) {
        setActiveTrip(res.data || null);
      } else if (!isRefresh && !silent) {
        Alert.alert('Error', res.message || 'Could not load active trip.');
      }

      setLoadingTrip(false);
      setRefreshing(false);
    },
    [],
  );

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

  // Fresh data whenever the dashboard comes back into view
  const firstFocus = React.useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false; // initial load is done by the effect above
        return;
      }
      fetchActiveTrip({ silent: true });
    }, [fetchActiveTrip]),
  );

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

  // Waiting on Gate / TM / Dispatch → poll quietly so the step moves on its own
  const waitingOnOthers =
    !!activeTrip?.id && !!activeStep?.auto && !isCompleted;
  useEffect(() => {
    if (!waitingOnOthers) return undefined;
    const t = setInterval(
      () => fetchActiveTrip({ silent: true }),
      AUTO_REFRESH_MS,
    );
    return () => clearInterval(t);
  }, [waitingOnOthers, fetchActiveTrip]);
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

  // Empty string = not set yet (TM fills material / qty / location on assignment)
  const qtyValue = activeTrip?.actualQuantity ?? activeTrip?.quantity;
  const loadedQuantityText =
    qtyValue !== null && qtyValue !== undefined && qtyValue !== ''
      ? `${qtyValue} ${activeTrip?.unit || ''}`.trim()
      : '';

  const materialText =
    activeTrip?.actualMaterial || activeTrip?.materialDescription || '';

  const customerText = activeTrip?.customer?.partyName || '';

  const locationText = activeTrip?.deliveryLocation || '';

  const statusText = TRIP_STATUS_TEXT[activeTrip?.status] || '';

  // Hero boxes: always Customer + Status; material / qty / location once set
  const tripInfo = [
    ['account-tie-outline', 'Customer · कस्टमर', customerText],
    ['progress-clock', 'Status · स्थिति', statusText],
    ['package-variant', 'Material · माल', materialText],
    ['weight', 'Quantity · मात्रा', loadedQuantityText],
    ['map-marker-outline', 'Location · जगह', locationText],
  ].filter(([, , value]) => value);
  const awaitingAssignment = !!activeTrip?.id && !materialText && !locationText;

  const firstName = String(driverName).trim().split(/\s+/)[0] || 'Driver';
  const todayText = new Date().toLocaleDateString([], {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });

  const waitingText = useMemo(() => {
    if (!activeStep?.auto || isCompleted) return null;
    if (activeTrip?.status === 'ARRIVED_AT_FACTORY') {
      return {
        en: 'Waiting at gate – Gate Security will mark Gate-In.',
        hi: 'गेट पर रुकें – गार्ड गेट-इन करेगा।',
      };
    }
    if (
      activeTrip?.status === 'GATE_IN_COMPLETE' ||
      activeTrip?.status === 'TRIP_ASSIGNED'
    ) {
      return {
        en: 'Inside factory – Dispatch Manager will complete material loading.',
        hi: 'फैक्ट्री के अंदर – डिस्पैच मैनेजर माल लोड करवाएगा।',
      };
    }
    if (
      activeTrip?.status === 'LOADING_COMPLETE' ||
      activeTrip?.status === 'BILL_GENERATED'
    ) {
      return {
        en: 'Loaded ✔ – Waiting for Bill / Gate-Out exit clearance.',
        hi: 'माल लोड ✔ – बिल और गेट-आउट का इंतज़ार करें।',
      };
    }
    return {
      en: 'Waiting for next step clearance.',
      hi: 'अगले स्टेप का इंतज़ार करें।',
    };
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
        {/* Greeting */}
        <View style={styles.greetRow}>
          <View style={styles.flex1}>
            <Text style={styles.greetHi} numberOfLines={1}>
              Namaste, {firstName} 👋
            </Text>
            <Text style={styles.greetSub} numberOfLines={1}>
              नमस्ते · {todayText}
            </Text>
          </View>
          <View
            style={[
              styles.tripStatePill,
              activeTrip?.id ? styles.tripStateOn : styles.tripStateOff,
            ]}
          >
            <View
              style={[
                styles.tripStateDot,
                {
                  backgroundColor: activeTrip?.id
                    ? Colors.success
                    : Colors.textMuted,
                },
              ]}
            />
            <View>
              <Text
                style={[
                  styles.tripStateText,
                  {
                    color: activeTrip?.id
                      ? Colors.success
                      : Colors.textSecondary,
                  },
                ]}
              >
                {activeTrip?.id ? 'On Trip' : 'No Trip'}
              </Text>
              <Text style={styles.tripStateHi}>
                {activeTrip?.id ? 'ट्रिप पर' : 'खाली'}
              </Text>
            </View>
          </View>
        </View>

        {/* Vehicle & Trip hero */}
        <LinearGradient
          colors={Colors.gradients.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroTopRow}>
            <View style={styles.heroTruck}>
              <MaterialCommunityIcons
                name="truck-fast-outline"
                size={26}
                color={Colors.white}
              />
            </View>
            <View style={styles.flex1}>
              <Text style={styles.heroLabel}>My Vehicle · मेरी गाड़ी</Text>
              <Text style={styles.heroVehicle} numberOfLines={1}>
                {vehicleNumber}
              </Text>
              {vehicleMeta ? (
                <Text style={styles.heroMeta} numberOfLines={1}>
                  {vehicleMeta}
                </Text>
              ) : null}
            </View>
            {activeTrip?.tripNumber ? (
              <View style={styles.tripNoPill}>
                <Text style={styles.tripNoText} numberOfLines={1}>
                  {activeTrip.tripNumber}
                </Text>
              </View>
            ) : null}
          </View>

          {activeTrip?.id ? (
            <>
              <View style={styles.infoGrid}>
                {tripInfo.map(([icon, label, value], idx) => (
                  <View
                    key={label}
                    style={[
                      styles.infoBox,
                      // odd last box spans the full row
                      idx === tripInfo.length - 1 &&
                        tripInfo.length % 2 === 1 &&
                        styles.infoBoxFull,
                    ]}
                  >
                    <View style={styles.infoLabelRow}>
                      <MaterialCommunityIcons
                        name={icon}
                        size={13}
                        color="rgba(255,255,255,0.75)"
                      />
                      <Text style={styles.infoLabel} numberOfLines={1}>
                        {label}
                      </Text>
                    </View>
                    <Text style={styles.infoValue} numberOfLines={2}>
                      {value}
                    </Text>
                  </View>
                ))}
              </View>
              {awaitingAssignment ? (
                <View style={styles.pendingNote}>
                  <MaterialCommunityIcons
                    name="clipboard-clock-outline"
                    size={16}
                    color={Colors.gold}
                  />
                  <Text style={styles.pendingNoteText}>
                    Material & location will show once the Transport Manager
                    assigns the trip.{'\n'}
                    <Text style={styles.noTripHi}>
                      ट्रांसपोर्ट मैनेजर असाइन करेगा तब माल और जगह दिखेगी।
                    </Text>
                  </Text>
                </View>
              ) : null}
            </>
          ) : (
            <View style={styles.noTripBox}>
              <MaterialCommunityIcons
                name="information-outline"
                size={18}
                color={Colors.white}
              />
              <Text style={styles.noTripText}>
                No active trip right now. Reach the factory and tap the button
                below.{'\n'}
                <Text style={styles.noTripHi}>
                  अभी कोई ट्रिप नहीं – फैक्ट्री पहुँचकर नीचे बटन दबाएँ।
                </Text>
              </Text>
            </View>
          )}
        </LinearGradient>

        {/* What to do now */}
        <View style={styles.actionCard}>
          <View style={styles.actionTopRow}>
            <Text style={styles.sectionKicker}>
              WHAT TO DO NOW · अभी क्या करें
            </Text>
            <Text style={styles.progressPctText}>{progressPct}%</Text>
          </View>

          {/* Segmented progress: one bar per step */}
          <View style={styles.segRow}>
            {STEPS.map((st, idx) => (
              <View
                key={st.key}
                style={[
                  styles.seg,
                  idx < stepIndex
                    ? styles.segDone
                    : idx === stepIndex && !isCompleted
                    ? styles.segCurrent
                    : null,
                ]}
              />
            ))}
          </View>
          <Text style={styles.stepCounter}>
            Step {Math.min(stepIndex + 1, STEPS.length)} of {STEPS.length} ·
            स्टेप {Math.min(stepIndex + 1, STEPS.length)}/{STEPS.length}
          </Text>

          {loadingTrip ? (
            <View style={styles.loaderRow}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.loaderText}>
                Loading active trip... · ट्रिप लोड हो रही है
              </Text>
            </View>
          ) : isCompleted ? (
            <View style={styles.doneBox}>
              <View style={styles.doneIcon}>
                <MaterialCommunityIcons
                  name="check-decagram"
                  size={34}
                  color={Colors.success}
                />
              </View>
              <Text style={styles.doneTitle}>Trip cycle completed</Text>
              <Text style={styles.doneHi}>ट्रिप पूरी हो गई – शाबाश! 🎉</Text>
            </View>
          ) : (
            <>
              <View style={styles.nowRow}>
                <View
                  style={[
                    styles.nowIcon,
                    activeStep.auto && styles.nowIconWait,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={activeStep.auto ? 'timer-sand' : activeStep.icon}
                    size={28}
                    color={activeStep.auto ? Colors.warning : Colors.primary}
                  />
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.nowTitle}>{activeStep.label}</Text>
                  <Text style={styles.nowTitleHi}>{activeStep.labelHi}</Text>
                </View>
              </View>

              <Text style={styles.currentTitle}>{activeStep.sub}</Text>
              <Text style={styles.currentHi}>{activeStep.subHi}</Text>

              {activeStep.auto ? (
                <View style={styles.waitBox}>
                  <MaterialCommunityIcons
                    name="clock-outline"
                    size={20}
                    color={Colors.warning}
                  />
                  <View style={styles.flex1}>
                    <Text style={styles.waitText}>{waitingText?.en}</Text>
                    <Text style={styles.waitHi}>{waitingText?.hi}</Text>
                  </View>
                </View>
              ) : (
                <>
                  {activeStep.needPhoto ? (
                    <View style={styles.photoChip}>
                      <MaterialCommunityIcons
                        name="camera-outline"
                        size={14}
                        color={Colors.accent}
                      />
                      <Text style={styles.photoChipText}>
                        Photo required · फोटो ज़रूरी
                      </Text>
                    </View>
                  ) : null}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={submitting}
                    onPress={handleMainButton}
                    style={[styles.bigBtnWrap, submitting && styles.dim]}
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
                            size={24}
                            color={Colors.textInverse}
                          />
                        )}
                      </View>
                      <View style={styles.flex1}>
                        <Text style={styles.bigBtnText} numberOfLines={1}>
                          {submitting ? 'Updating...' : activeStep.label}
                        </Text>
                        <Text style={styles.bigBtnHi} numberOfLines={1}>
                          {submitting
                            ? 'अपडेट हो रहा है...'
                            : `${activeStep.labelHi} – यहाँ दबाएँ`}
                        </Text>
                      </View>
                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={28}
                        color={Colors.textInverse}
                      />
                    </LinearGradient>
                  </TouchableOpacity>
                </>
              )}
            </>
          )}
        </View>

        {/* Trip Expenses - visible only after Gate Out (exit) */}
        {activeTrip?.id && stepIndex >= 3 ? (
          <View style={styles.listCard}>
            <View style={styles.expenseHeaderRow}>
              <View style={styles.cardIcon}>
                <MaterialCommunityIcons
                  name="cash-multiple"
                  size={18}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.listHeading}>Trip Expenses · खर्चे</Text>
                <Text style={styles.expenseTotal}>{money(expenseTotal)}</Text>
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
                <Text style={styles.expenseAddText}>Add · जोड़ें</Text>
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
                  <View style={styles.expenseIcon}>
                    <MaterialCommunityIcons
                      name={e.receiptPhoto ? 'receipt' : 'cash'}
                      size={16}
                      color={Colors.textSecondary}
                    />
                  </View>
                  <Text style={styles.expenseDesc} numberOfLines={1}>
                    {e.description}
                  </Text>
                  <Text style={styles.expenseAmt}>{money(e.amount)}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.expenseEmpty}>
                No expenses yet. Add toll, diesel, food, etc.{'\n'}
                अभी कोई खर्चा नहीं – टोल, डीज़ल, खाना आदि जोड़ें।
              </Text>
            )}
          </View>
        ) : null}

        {/* Trip workflow timeline */}
        <View style={styles.listCard}>
          <View style={styles.listHeaderRow}>
            <View style={styles.cardIcon}>
              <MaterialCommunityIcons
                name="map-marker-path"
                size={18}
                color={Colors.primary}
              />
            </View>
            <Text style={styles.listHeading}>
              Trip Workflow · ट्रिप के स्टेप
            </Text>
          </View>

          {STEPS.map((item, idx) => {
            const done = idx < stepIndex;
            const current = idx === stepIndex && !isCompleted;
            const last = idx === STEPS.length - 1;

            return (
              <View key={item.key} style={styles.tlRow}>
                {/* dot + connecting line */}
                <View style={styles.tlCol}>
                  <View
                    style={[
                      styles.tlDot,
                      done
                        ? styles.tlDotDone
                        : current
                        ? styles.tlDotCurrent
                        : styles.tlDotPending,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={done ? 'check-bold' : item.icon}
                      size={done ? 16 : 18}
                      color={
                        done
                          ? Colors.white
                          : current
                          ? Colors.primary
                          : Colors.textMuted
                      }
                    />
                  </View>
                  {!last ? (
                    <View style={[styles.tlLine, done && styles.tlLineDone]} />
                  ) : null}
                </View>

                <View
                  style={[
                    styles.tlBody,
                    current && styles.tlBodyCurrent,
                    last && styles.tlBodyLast,
                  ]}
                >
                  <View style={styles.tlHead}>
                    <View style={styles.flex1}>
                      <Text
                        style={[
                          styles.stepTitle,
                          !done && !current && styles.stepTitlePending,
                        ]}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                      <Text style={styles.stepHi} numberOfLines={1}>
                        {item.labelHi}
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
                          ? 'Done · पूरा'
                          : current
                          ? item.auto
                            ? 'Waiting · रुकें'
                            : 'Now · अभी'
                          : 'Pending · बाकी'}
                      </Text>
                    </View>
                  </View>
                  {current || !done ? (
                    <>
                      <Text style={styles.stepStatus} numberOfLines={2}>
                        {item.sub}
                      </Text>
                      <Text style={styles.stepStatusHi} numberOfLines={2}>
                        {item.subHi}
                      </Text>
                    </>
                  ) : null}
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
  scrollContent: {
    padding: 14,
    paddingBottom: 24,
  },
  scrollContentCompact: {
    padding: 10,
    paddingBottom: 24,
  },
  flex1: { flex: 1 },
  dim: { opacity: 0.7 },

  // greeting
  greetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  greetHi: { fontSize: 19, fontWeight: '800', color: Colors.TitleColor },
  greetSub: { fontSize: 12.5, color: Colors.textSecondary, marginTop: 2 },
  tripStatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  tripStateOn: { backgroundColor: Colors.successBg },
  tripStateOff: {
    backgroundColor: Colors.cardColor,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  tripStateDot: { width: 8, height: 8, borderRadius: 4 },
  tripStateText: { fontSize: 12, fontWeight: '800' },
  tripStateHi: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },

  // hero
  heroCard: {
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
    elevation: 5,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroTruck: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
  },
  heroVehicle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: 0.5,
    marginTop: 1,
  },
  heroMeta: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 1 },
  tripNoPill: {
    maxWidth: 120,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: Colors.gold || '#FBBF24',
  },
  tripNoText: { fontSize: 11.5, fontWeight: '800', color: Colors.TitleColor },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 14,
    rowGap: 8,
  },
  infoBox: {
    width: '48.8%',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  infoBoxFull: { width: '100%' },
  pendingNote: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(251,191,36,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.35)',
  },
  pendingNoteText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.white,
    lineHeight: 18,
  },
  infoLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  infoLabel: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.white,
    marginTop: 4,
  },
  noTripBox: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  noTripText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.white,
    lineHeight: 19,
  },
  noTripHi: { fontWeight: '700', color: Colors.gold || '#FBBF24' },

  // what to do now
  actionCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  actionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionKicker: {
    flexShrink: 1,
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.accent,
    letterSpacing: 0.4,
  },
  progressPctText: { fontSize: 15, fontWeight: '800', color: Colors.primary },
  segRow: { flexDirection: 'row', gap: 5, marginTop: 10 },
  seg: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.neutral.border,
  },
  segDone: { backgroundColor: Colors.success },
  segCurrent: { backgroundColor: Colors.warning },
  stepCounter: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 6,
  },
  loaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 18,
  },
  loaderText: { fontSize: 13, color: Colors.textSecondary },
  nowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
  },
  nowIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nowIconWait: { backgroundColor: Colors.warningBg },
  nowTitle: { fontSize: 18, fontWeight: '800', color: Colors.TitleColor },
  nowTitleHi: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.accent,
    marginTop: 1,
  },
  currentTitle: {
    fontSize: 13.5,
    color: Colors.textSecondary,
    marginTop: 12,
    lineHeight: 19,
  },
  currentHi: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.SecondTitleColor,
    marginTop: 2,
    marginBottom: 14,
    lineHeight: 19,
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
    fontSize: 13,
    fontWeight: '700',
    color: Colors.TitleColor,
    lineHeight: 18,
  },
  waitHi: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.warning,
    marginTop: 2,
  },
  photoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: Colors.primaryBg,
    marginBottom: 10,
  },
  photoChipText: { fontSize: 12, fontWeight: '700', color: Colors.accent },
  bigBtnWrap: {
    borderRadius: 18,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: Colors.success,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  bigBtn: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  btnIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigBtnText: { fontSize: 16, fontWeight: '800', color: Colors.textInverse },
  bigBtnHi: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textInverse,
    opacity: 0.92,
    marginTop: 1,
  },
  doneBox: { alignItems: 'center', paddingVertical: 16 },
  doneIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  doneTitle: { fontSize: 17, fontWeight: '800', color: Colors.TitleColor },
  doneHi: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.success,
    marginTop: 2,
  },

  // cards
  listCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 20,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  cardIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listHeading: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '800',
    color: Colors.TitleColor,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: Colors.neutral.border },

  // expenses
  expenseHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  expenseTotal: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
    marginTop: 1,
  },
  expenseAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: Colors.primary,
  },
  expenseAddText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  expenseIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: Colors.cardColorLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseDesc: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: Colors.TitleColor,
  },
  expenseAmt: { fontSize: 14, fontWeight: '800', color: Colors.TitleColor },
  expenseEmpty: {
    fontSize: 12.5,
    color: Colors.textSecondary,
    lineHeight: 19,
    paddingVertical: 6,
  },

  // timeline
  tlRow: { flexDirection: 'row', gap: 12 },
  tlCol: { alignItems: 'center', width: 36 },
  tlDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  tlDotDone: { backgroundColor: Colors.success, borderColor: Colors.success },
  tlDotCurrent: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  tlDotPending: {
    backgroundColor: Colors.cardColorLight,
    borderColor: Colors.neutral.border,
  },
  tlLine: {
    flex: 1,
    width: 2,
    minHeight: 14,
    backgroundColor: Colors.neutral.border,
    marginVertical: 2,
  },
  tlLineDone: { backgroundColor: Colors.success },
  tlBody: { flex: 1, paddingBottom: 14 },
  tlBodyCurrent: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 14,
    padding: 10,
    marginBottom: 10,
  },
  tlBodyLast: { paddingBottom: 0 },
  tlHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  stepTitle: { fontSize: 14.5, fontWeight: '800', color: Colors.TitleColor },
  stepTitlePending: { color: Colors.textSecondary },
  stepHi: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.accent,
    marginTop: 1,
  },
  stepStatus: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
    lineHeight: 16,
  },
  stepStatusHi: { fontSize: 12, color: Colors.textSecondary, lineHeight: 16 },
  statusTag: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20 },
  tagDone: { backgroundColor: Colors.successBg },
  tagCurrent: { backgroundColor: Colors.primary },
  tagPending: { backgroundColor: Colors.cardColorLight },
  statusTagText: { fontSize: 11, fontWeight: '800' },
  tagDoneText: { color: Colors.success },
  tagCurrentText: { color: Colors.textInverse },
  tagPendingText: { color: Colors.textMuted },
});

export default DriverDashboardScreen;
