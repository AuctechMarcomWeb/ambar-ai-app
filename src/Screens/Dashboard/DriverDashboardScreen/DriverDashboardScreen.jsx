import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  Modal,
  ActivityIndicator,
  useWindowDimensions,
  AppState,
} from 'react-native';
import { Text } from '../../../components/ScaledText/ScaledText';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../../components/common/LinearGradient';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  arrivedAtFactory,
  updateDriverStatus,
  getMyActiveTrip,
} from '../../../api/trips';
import { getProfile } from '../../../api/auth';
import { setUser } from '../../../redux/slice/userSlice';
import {
  uploadGatePhoto,
  PHOTO_OPTIONS,
  expenseLabel,
} from '../../../utils/gateTrip';
import { toast } from '../../../utils/workflow';
import { fmtWhen, getTeamStatus } from '../../../utils/tripTeamStatus';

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
    key: 'gate_in',
    label: 'Gate-In Done',
    labelHi: 'गेट-इन हुआ',
    sub: 'Gate Security checks the vehicle and lets it inside',
    subHi: 'गेट गार्ड गाड़ी चेक करके अंदर लेंगे',
    icon: 'shield-account-outline',
    auto: true,
    team: 'gate',
    role: 'Gate Security',
    roleHi: 'गेट गार्ड',
    roleIcon: 'shield-account-outline',
  },
  {
    key: 'tm_assigned',
    label: 'Trip Assigned',
    labelHi: 'ट्रिप असाइन हुई',
    sub: 'Transport Manager assigns material & delivery',
    subHi: 'ट्रांसपोर्ट मैनेजर माल और जगह तय करेंगे',
    icon: 'account-tie-outline',
    auto: true,
    team: 'tm',
    role: 'Transport Manager',
    roleHi: 'ट्रांसपोर्ट मैनेजर',
    roleIcon: 'account-tie-outline',
  },
  {
    key: 'maal_loaded',
    label: 'Material Loaded',
    labelHi: 'माल लोड हुआ',
    sub: 'Dispatch Manager loads the material',
    subHi: 'डिस्पैच मैनेजर माल लोड करवाएँगे',
    icon: 'package-variant-closed',
    auto: true,
    team: 'dm',
    role: 'Dispatch Manager',
    roleHi: 'डिस्पैच मैनेजर',
    roleIcon: 'account-hard-hat-outline',
  },
  {
    key: 'bill_done',
    label: 'Bill Generated',
    labelHi: 'बिल बना',
    sub: 'Accounts makes the bill / invoice',
    subHi: 'अकाउंट्स बिल बनाएँगे',
    icon: 'file-document-outline',
    auto: true,
    team: 'ac',
    role: 'Accounts',
    roleHi: 'अकाउंट्स',
    roleIcon: 'calculator-variant-outline',
  },
  {
    key: 'gate_out',
    label: 'Gate Out (Exit)',
    labelHi: 'गेट से बाहर',
    sub: 'Gate exit starts your trip to the customer',
    subHi: 'गेट से निकलते ही कस्टमर की ट्रिप शुरू',
    icon: 'logout-variant',
    auto: true,
    team: 'exit',
    role: 'Gate Security',
    roleHi: 'गेट गार्ड',
    roleIcon: 'shield-account-outline',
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
    key: 'start_return',
    label: 'Start Return to Factory',
    labelHi: 'फैक्ट्री की ओर जाएँ',
    sub: 'Confirm you are returning to the factory',
    subHi: 'पुष्टि करें कि आप फैक्ट्री वापस जा रहे हैं',
    icon: 'home-import-outline',
    driverAction: 'RETURN_TO_FACTORY',
    doneMsg: 'Return journey started.',
  },
  {
    key: 'return_factory',
    label: 'Returned to Factory',
    labelHi: 'फैक्ट्री वापस आए',
    sub: 'Gate photo ends this trip and starts your next trip',
    subHi: 'गेट फोटो से यह ट्रिप पूरी और अगली ट्रिप शुरू',
    icon: 'home-export-outline',
    driverAction: 'ARRIVED_AT_FACTORY_FINAL',
    needPhoto: true,
    doneMsg: 'Trip completed successfully.',
  },
];

const stepAt = key => STEPS.findIndex(st => st.key === key);

// Trip status → the step that is current now
const STATUS_TO_STEP_INDEX = {
  ARRIVED_AT_FACTORY: stepAt('gate_in'),
  GATE_IN_COMPLETE: stepAt('tm_assigned'),
  TRIP_ASSIGNED: stepAt('maal_loaded'),
  LOADING_COMPLETE: stepAt('bill_done'),
  BILL_GENERATED: stepAt('gate_out'),
  GATE_OUT_COMPLETE: stepAt('reached_customer'),
  IN_TRANSIT: stepAt('reached_customer'),
  ARRIVED_AT_CUSTOMER: stepAt('unloading_done'),
  UNLOADING_COMPLETE: stepAt('start_return'),
  RETURN_TO_FACTORY: stepAt('return_factory'),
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

// Colour of the "who · when" line under each workflow step
const OWNER_TONE = {
  done: Colors.success,
  now: Colors.warning,
  pending: Colors.textMuted,
};

// When the driver's own steps happened (trip timestamps)
const DRIVER_STEP_TIME = {
  factory_arrived: 'arrivedAtFactoryAt',
  reached_customer: 'arrivedAtCustomerAt',
  unloading_done: 'unloadingAt',
  start_return: 'returnToFactoryAt',
  return_factory: 'tripCompleteAt',
};

// Auto refresh while the driver is waiting for Gate / TM / Dispatch, and
// while there is no trip (the Gate may start one with a direct gate-in)
const AUTO_REFRESH_MS = 30000;

// "1h 05m" / "12m"
const fmtMins = m => {
  if (!Number.isFinite(m) || m < 0) return '';
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h ? `${h}h ${String(r).padStart(2, '0')}m` : `${r}m`;
};
const minsSinceTs = at => {
  const t = at ? new Date(at).getTime() : NaN;
  return Number.isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 60000)) : NaN;
};

const isImageUri = value =>
  typeof value === 'string' &&
  (value.startsWith('file://') ||
    value.startsWith('content://') ||
    value.startsWith('http://') ||
    value.startsWith('https://'));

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
  // Background upload of the picked photo: '' | 'uploading' | 'done' | 'failed'
  const [photoUpload, setPhotoUpload] = useState('');
  const pickedPhotoRef = React.useRef('');

  // silent = background refresh (focus / auto): no spinner, no error popup
  const fetchSeq = React.useRef(0);
  const fetchActiveTrip = useCallback(
    async ({ isRefresh = false, silent = false } = {}) => {
      if (isRefresh) {
        setRefreshing(true);
      } else if (!silent) {
        setLoadingTrip(true);
      }

      const seq = ++fetchSeq.current;
      const res = await getMyActiveTrip();
      if (seq !== fetchSeq.current) {
        return; // a newer request / action already updated the trip
      }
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
        firstFocus.current = false;
        return;
      }
      fetchActiveTrip({ silent: true });
    }, [fetchActiveTrip]),
  );

  // Trip returned by a driver action. Cancels any refresh still in flight
  // (its older data must not overwrite this) and never blanks lists the
  // response left out (older backend returned logs / expenses as []).
  const applyTrip = useCallback(next => {
    fetchSeq.current += 1;
    setActiveTrip(prev => {
      if (!next) return null;
      if (!prev || prev.id !== next.id) return next;
      return {
        ...prev,
        ...next,
        logs: next.logs?.length ? next.logs : prev.logs,
        expenses: next.expenses?.length ? next.expenses : prev.expenses,
      };
    });
  }, []);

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

  // "Returned to Factory" step has two taps: start the return (no photo),
  // then confirm arrival at the gate (photo → finish / start next trip).
  const returnStarted =
    activeTrip?.status === 'RETURN_TO_FACTORY' ||
    activeTrip?.status === 'TRIP_COMPLETE';
  const startReturnFirst = activeStep?.key === 'return_factory' && !returnStarted;
  const mainLabel = startReturnFirst ? 'Start Return to Factory' : activeStep.label;
  const mainLabelHi = startReturnFirst ? 'वापसी शुरू करें' : activeStep.labelHi;
  const mainIcon = startReturnFirst ? 'road-variant' : activeStep.icon;
  const mainNeedsPhoto = activeStep.needPhoto && !startReturnFirst;

  const teamByKey = useMemo(
    () => Object.fromEntries(getTeamStatus(activeTrip).map(t => [t.key, t])),
    [activeTrip],
  );

  const stepOwner = (item, done, current) => {
    if (!activeTrip?.id) return null;
    const tone = done ? 'done' : current ? 'now' : 'pending';
    if (!item.team) {
      const at = activeTrip[DRIVER_STEP_TIME[item.key]];
      if (!done && !current) return null;
      return {
        role: 'You',
        roleHi: 'आप',
        icon: 'steering',
        line: done ? fmtWhen(at) : 'Your turn · आपकी बारी',
        tone,
      };
    }
    const t = teamByKey[item.team] || {};
    const isDone = done || t.state === 'done';
    return {
      role: item.role,
      roleHi: item.roleHi,
      icon: item.roleIcon,
      line: isDone
        ? [t.person, t.at ? fmtWhen(t.at) : ''].filter(Boolean).join(' · ')
        : current
        ? t.person
          ? `${t.person} · working now · काम चल रहा है`
          : 'Working now · काम चल रहा है'
        : '',
      detail: isDone || current ? t.detail : '',
      tone: isDone ? 'done' : tone,
    };
  };

  const waitingOnOthers =
    !!activeTrip?.id && !!activeStep?.auto && !isCompleted;
  // No trip yet: keep checking, the Gate may have started one for this driver
  const shouldPoll = waitingOnOthers || (!loadingTrip && !activeTrip?.id);
  useEffect(() => {
    if (!shouldPoll) return undefined;
    const t = setInterval(
      () => fetchActiveTrip({ silent: true }),
      AUTO_REFRESH_MS,
    );
    return () => clearInterval(t);
  }, [shouldPoll, fetchActiveTrip]);

  // A push arrived while the app is open (e.g. "Gate-In done") → fresh trip
  const pushKey = useSelector(state => state.notifications?.banner?.key);
  useEffect(() => {
    if (pushKey) fetchActiveTrip({ silent: true });
  }, [pushKey, fetchActiveTrip]);

  // Back to the app from background → fresh trip
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') fetchActiveTrip({ silent: true });
    });
    return () => sub.remove();
  }, [fetchActiveTrip]);

  // Return timer: starts when unloading is done, runs until back at factory
  const returnRunning =
    !!activeTrip?.unloadingAt &&
    ['UNLOADING_COMPLETE', 'RETURN_TO_FACTORY'].includes(activeTrip?.status);
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!returnRunning) return undefined;
    const t = setInterval(() => setTick(x => x + 1), 30000);
    return () => clearInterval(t);
  }, [returnRunning]);
  const returnMins = returnRunning ? minsSinceTs(activeTrip.unloadingAt) : NaN;

  // Inward ends at gate exit – the customer journey steps don't apply
  const isInwardTrip = activeTrip?.movementCategory === 'INLOADING';
  const flowSteps = isInwardTrip
    ? STEPS.slice(0, stepAt('gate_out') + 1)
    : STEPS;

  const progressPct = Math.round(
    (Math.min(stepIndex, flowSteps.length) / flowSteps.length) * 100,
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

  const qtyValue = activeTrip?.actualQuantity ?? activeTrip?.quantity;
  const loadedQuantityText =
    qtyValue !== null && qtyValue !== undefined && qtyValue !== ''
      ? `${qtyValue} ${activeTrip?.unit || ''}`.trim()
      : '';

  const materialText =
    activeTrip?.actualMaterial || activeTrip?.materialDescription || '';

  const customerText = activeTrip?.customer?.partyName || '';
  const locationText = activeTrip?.deliveryLocation || '';
  const statusText =
    isInwardTrip && activeTrip?.status === 'BILL_GENERATED'
      ? 'Unloaded – ready for gate exit · माल उतर गया'
      : TRIP_STATUS_TEXT[activeTrip?.status] || '';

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
    if (activeTrip?.status === 'GATE_IN_COMPLETE') {
      return {
        en: 'Gate-In done ✔ – Transport Manager will assign your trip.',
        hi: 'गेट-इन हो गया ✔ – ट्रांसपोर्ट मैनेजर ट्रिप असाइन करेंगे।',
      };
    }
    if (activeTrip?.status === 'TRIP_ASSIGNED') {
      return {
        en: 'Inside factory – Dispatch Manager will complete material loading.',
        hi: 'फैक्ट्री के अंदर – डिस्पैच मैनेजर माल लोड करवाएगा।',
      };
    }
    if (activeTrip?.status === 'LOADING_COMPLETE') {
      return {
        en: 'Loaded ✔ – Accounts is making the bill.',
        hi: 'माल लोड ✔ – अकाउंट्स बिल बना रहे हैं।',
      };
    }
    if (activeTrip?.status === 'BILL_GENERATED') {
      return {
        en: 'Bill ready ✔ – Go to the gate, Gate Security will let you out.',
        hi: 'बिल तैयार ✔ – गेट पर जाएँ, गार्ड बाहर निकालेगा।',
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

      applyTrip(res.data || null);
      // 200 = trip already existed (Gate did Gate-In first) → server says so
      toast(
        res.status === 200
          ? res.message || 'Trip already started by Gate · गेट ने ट्रिप शुरू कर दी'
          : 'Arrival updated – Gate notified · गेट को सूचना गई',
      );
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
      ...(extraPayload.startNextTrip ? { startNextTrip: true } : {}),
    };

    setSubmitting(true);
    try {
      const res = await updateDriverStatus(payload);

      if (!res.success) {
        Alert.alert('Update Failed', res.message || 'Trip update failed.');
        return false;
      }

      if (res.data?.nextTrip) {
        // Same tap ended this trip and started the next one at the gate
        applyTrip(res.data.nextTrip);
      } else if (res.data?.status === 'TRIP_COMPLETE') {
        applyTrip(null);
      } else if (res.data) {
        applyTrip(res.data);
      } else {
        await fetchActiveTrip({ isRefresh: true });
      }

      toast(res.message || 'Trip status updated · अपडेट हो गया');
      return true;
    } finally {
      setSubmitting(false);
    }
  };

  const handleMainButton = async () => {
    if (submitting || isCompleted || activeStep?.auto) return;

    // Unloaded: first tap only starts the return journey
    if (startReturnFirst) {
      await triggerDriverAction('RETURN_TO_FACTORY');
      return;
    }

    if (activeStep.needPhoto) {
      setUnloadPhoto('');
      setPhotoUpload('');
      pickedPhotoRef.current = '';
      setPhotoModal(true);
      return;
    }

    if (activeStep.driverAction) {
      await triggerDriverAction(activeStep.driverAction);
    }
  };

  // Upload starts as soon as the photo is picked (Complete waits for it)
  const startProofUpload = uri => {
    pickedPhotoRef.current = uri;
    setPhotoUpload('uploading');
    uploadGatePhoto(uri).then(url => {
      // ignore if the driver already picked another photo
      if (pickedPhotoRef.current === uri) {
        setPhotoUpload(url ? 'done' : 'failed');
      }
    });
  };

  // Photo must be uploaded before Complete can be tapped
  const proofNotReady = !unloadPhoto || photoUpload !== 'done';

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

      const response = await fn(PHOTO_OPTIONS);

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
        startProofUpload(uri);
      } else {
        Alert.alert('Photo Selection Failed', 'Could not select photo.');
      }
    } catch (error) {
      console.warn('Image picker error:', error?.message);
      Alert.alert('Photo Error', 'Unable to open camera or gallery.');
    }
  };

  // Return without starting a new trip (no photo needed)
  const finishOnly = async () => {
    if (submitting) return;
    setPhotoModal(false);
    const done = await triggerDriverAction('ARRIVED_AT_FACTORY_FINAL', {
      note: 'Returned to factory',
    });
    if (!done) setPhotoModal(true);
  };

  const confirmUnloading = async () => {
    if (submitting) return;

    if (!unloadPhoto) {
      Alert.alert('Photo Required', 'Please capture or select a photo.');
      return;
    }
    if (photoUpload !== 'done') {
      toast(
        photoUpload === 'uploading'
          ? 'Photo is uploading, please wait · फोटो अपलोड हो रही है'
          : 'Photo upload failed – tap Retry · फिर से कोशिश करें',
      );
      return;
    }

    if (!isImageUri(unloadPhoto)) {
      Alert.alert('Invalid Photo', 'Please select a valid image.');
      return;
    }

    setSubmitting(true);

    try {
      // Same request as the background upload (instant if already done)
      const photoUrl = await uploadGatePhoto(unloadPhoto);
      if (!photoUrl) {
        setPhotoUpload('failed');
        Alert.alert(
          'Photo Upload Failed',
          'Could not upload photo. Check internet and tap again.',
        );
        return;
      }
      setPhotoUpload('done');

      if (activeStep?.key === 'factory_arrived') {
        setPhotoModal(false);
        await handleArrivedAtFactory(photoUrl);
        setUnloadPhoto('');
        setPhotoUpload('');
        pickedPhotoRef.current = '';
        return;
      }

      if (activeStep?.key === 'return_factory') {
        setPhotoModal(false);
        const done = await triggerDriverAction('ARRIVED_AT_FACTORY_FINAL', {
          photoUrl,
          note: 'Returned to factory – next trip started',
          startNextTrip: true,
        });
        if (done) {
          setUnloadPhoto('');
          setPhotoUpload('');
          pickedPhotoRef.current = '';
        } else {
          setPhotoModal(true);
        }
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
          setPhotoUpload('');
          pickedPhotoRef.current = '';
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

  // Expense form is its own screen (keyboard-safe); dashboard refreshes on return
  const openExpense = () =>
    navigation?.navigate?.('DriverAddExpense', {
      tripId: activeTrip?.id,
      tripNumber: activeTrip?.tripNumber || '',
    });

  const closePhotoModal = () => {
    setPhotoModal(false);
    setUnloadPhoto('');
    setPhotoUpload('');
    pickedPhotoRef.current = '';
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
                size={24}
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
                      idx === tripInfo.length - 1 &&
                        tripInfo.length % 2 === 1 &&
                        styles.infoBoxFull,
                    ]}
                  >
                    <View style={styles.infoLabelRow}>
                      <MaterialCommunityIcons
                        name={icon}
                        size={12}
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
                    size={15}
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
                size={17}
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

          <View style={styles.segRow}>
            {flowSteps.map((st, idx) => (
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
            Step {Math.min(stepIndex + 1, flowSteps.length)} of{' '}
            {flowSteps.length} · स्टेप {Math.min(stepIndex + 1, flowSteps.length)}
            /{flowSteps.length}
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
                  size={32}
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
                    size={25}
                    color={activeStep.auto ? Colors.warning : Colors.primary}
                  />
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.nowTitle}>{activeStep.label}</Text>
                  <Text style={styles.nowTitleHi}>{activeStep.labelHi}</Text>
                </View>
              </View>

              <Text style={styles.currentTitle}>
                {startReturnFirst
                  ? 'Return journey not started yet'
                  : activeStep.sub}
              </Text>
              <Text style={styles.currentHi}>
                {startReturnFirst
                  ? 'पहले वापसी शुरू करें, फैक्ट्री पहुँचकर ट्रिप पूरी करें'
                  : activeStep.subHi}
              </Text>

              {/* Live return timer (counts from unloading) */}
              {returnRunning && Number.isFinite(returnMins) ? (
                <View style={styles.returnTimer}>
                  <MaterialCommunityIcons
                    name="timer-outline"
                    size={16}
                    color={Colors.primary}
                  />
                  <Text style={styles.returnTimerText}>
                    Return time · वापसी का समय: {fmtMins(returnMins)}
                  </Text>
                </View>
              ) : null}

              {/* When each return step happened */}
              {activeStep?.key === 'return_factory' ? (
                <View style={styles.timeRow}>
                  {[
                    ['Unloaded', activeTrip?.unloadingAt],
                    ['Return started', activeTrip?.returnToFactoryAt],
                    ['Trip ended', activeTrip?.tripCompleteAt],
                  ]
                    .filter(([, at]) => at)
                    .map(([lbl, at]) => (
                      <View key={lbl} style={styles.timeChip}>
                        <MaterialCommunityIcons
                          name="clock-outline"
                          size={11}
                          color={Colors.textSecondary}
                        />
                        <Text style={styles.timeChipText}>
                          {lbl}: {fmtWhen(at)}
                        </Text>
                      </View>
                    ))}
                </View>
              ) : null}

              {activeStep.auto ? (
                <View style={styles.waitBox}>
                  <MaterialCommunityIcons
                    name="clock-outline"
                    size={18}
                    color={Colors.warning}
                  />
                  <View style={styles.flex1}>
                    <Text style={styles.waitText}>{waitingText?.en}</Text>
                    <Text style={styles.waitHi}>{waitingText?.hi}</Text>
                  </View>
                </View>
              ) : (
                <>
                  {mainNeedsPhoto ? (
                    <View style={styles.photoChip}>
                      <MaterialCommunityIcons
                        name="camera-outline"
                        size={13}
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
                            name={mainIcon}
                            size={22}
                            color={Colors.textInverse}
                          />
                        )}
                      </View>
                      <View style={styles.flex1}>
                        <Text style={styles.bigBtnText} numberOfLines={1}>
                          {submitting ? 'Updating...' : mainLabel}
                        </Text>
                        <Text style={styles.bigBtnHi} numberOfLines={1}>
                          {submitting
                            ? 'अपडेट हो रहा है...'
                            : `${mainLabelHi} – यहाँ दबाएँ`}
                        </Text>
                      </View>
                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={26}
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
        {activeTrip?.id && stepIndex > stepAt('gate_out') ? (
          <View style={styles.listCard}>
            <View style={styles.expenseHeaderRow}>
              <View style={styles.cardIcon}>
                <MaterialCommunityIcons
                  name="cash-multiple"
                  size={17}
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
                  size={15}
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
                      size={15}
                      color={Colors.textSecondary}
                    />
                  </View>
                  <Text style={styles.expenseDesc} numberOfLines={1}>
                    {expenseLabel(e)}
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
                size={17}
                color={Colors.primary}
              />
            </View>
            <Text style={styles.listHeading}>
              Trip Workflow · ट्रिप के स्टेप
            </Text>
          </View>

          {flowSteps.map((item, idx) => {
            const done = idx < stepIndex;
            const current = idx === stepIndex && !isCompleted;
            const last = idx === flowSteps.length - 1;

            return (
              <View key={item.key} style={styles.tlRow}>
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
                      size={done ? 14 : 16}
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
                  {(() => {
                    const o = stepOwner(item, done, current);
                    if (!o) return null;
                    const c = OWNER_TONE[o.tone];
                    return (
                      <View style={styles.ownerWrap}>
                        <View style={[styles.roleBadge, { borderColor: c }]}>
                          <MaterialCommunityIcons
                            name={o.icon}
                            size={11}
                            color={c}
                          />
                          <Text
                            style={[styles.roleBadgeText, { color: c }]}
                            numberOfLines={1}
                          >
                            {o.role} · {o.roleHi}
                          </Text>
                        </View>
                        {o.line ? (
                          <Text
                            style={[styles.ownerText, { color: c }]}
                            numberOfLines={1}
                          >
                            {o.line}
                          </Text>
                        ) : null}
                        {o.detail ? (
                          <Text style={styles.ownerDetail} numberOfLines={1}>
                            {o.detail}
                          </Text>
                        ) : null}
                      </View>
                    );
                  })()}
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

          {activeTrip?.id ? (
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.timelineBtn}
              onPress={() =>
                navigation?.navigate?.('DriverTripTimeline', {
                  tripId: activeTrip.id,
                })
              }
            >
              <MaterialCommunityIcons
                name="timeline-clock-outline"
                size={17}
                color={Colors.accent}
              />
              <Text style={styles.timelineBtnText}>
                Full timeline · पूरी टाइमलाइन
              </Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={19}
                color={Colors.accent}
              />
            </TouchableOpacity>
          ) : null}
        </View>
      </ScrollView>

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
                  size={19}
                  color={Colors.primary}
                />
                <Text style={styles.modalTitle}>
                  {activeStep?.key === 'factory_arrived'
                    ? 'Factory Arrival Photo'
                    : activeStep?.key === 'return_factory'
                    ? 'Back at Factory · वापसी फोटो'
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
                    size={19}
                    color={Colors.primary}
                  />
                  <Text style={styles.photoPickText}>Take Photo</Text>
                </TouchableOpacity>

                {activeStep?.key !== 'factory_arrived' &&
                  activeStep?.key !== 'return_factory' && (
                    <TouchableOpacity
                      onPress={() => pickPhoto('gallery')}
                      style={styles.photoPickBtn}
                    >
                      <MaterialCommunityIcons
                        name="image-outline"
                        size={19}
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
                      size={17}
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
                    size={20}
                    color={Colors.textMuted}
                  />
                  <Text style={styles.noPhotoText}>No photo attached yet</Text>
                </View>
              )}

              {unloadPhoto && photoUpload ? (
                <View style={styles.uploadRow}>
                  {photoUpload === 'uploading' ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  ) : (
                    <MaterialCommunityIcons
                      name={
                        photoUpload === 'done'
                          ? 'check-circle'
                          : 'alert-circle-outline'
                      }
                      size={16}
                      color={
                        photoUpload === 'done' ? Colors.success : Colors.danger
                      }
                    />
                  )}
                  <Text
                    style={[
                      styles.uploadText,
                      photoUpload === 'failed' && { color: Colors.danger },
                    ]}
                  >
                    {photoUpload === 'uploading'
                      ? 'Uploading photo… · फोटो अपलोड हो रही है'
                      : photoUpload === 'done'
                      ? 'Photo ready ✓ · फोटो तैयार'
                      : 'Upload failed · अपलोड नहीं हुई'}
                  </Text>
                  {photoUpload === 'failed' ? (
                    <TouchableOpacity
                      onPress={() => startProofUpload(unloadPhoto)}
                      style={styles.retryBtn}
                    >
                      <MaterialCommunityIcons
                        name="refresh"
                        size={14}
                        color={Colors.white}
                      />
                      <Text style={styles.retryText}>Retry</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : null}

              <TouchableOpacity
                onPress={confirmUnloading}
                disabled={submitting || proofNotReady}
                style={[
                  styles.savePhotoBtn,
                  (submitting || proofNotReady) && styles.savePhotoBtnOff,
                ]}
                activeOpacity={0.85}
              >
                <MaterialCommunityIcons
                  name="check-circle-outline"
                  size={17}
                  color={Colors.textInverse}
                />
                <Text style={styles.savePhotoText}>
                  {submitting
                    ? 'Updating...'
                    : !unloadPhoto
                    ? 'Add photo first · पहले फोटो लें'
                    : photoUpload === 'uploading'
                    ? 'Uploading photo… · अपलोड हो रही है'
                    : photoUpload === 'failed'
                    ? 'Photo failed – Retry · दोबारा भेजें'
                    : activeStep?.key === 'factory_arrived'
                    ? 'Complete Arrival'
                    : activeStep?.key === 'return_factory'
                    ? 'Finish & Start Next Trip · नई ट्रिप'
                    : 'Complete Unloading'}
                </Text>
              </TouchableOpacity>

              {/* Back at the factory but no next load (e.g. end of day) */}
              {activeStep?.key === 'return_factory' ? (
                <TouchableOpacity
                  onPress={finishOnly}
                  disabled={submitting}
                  style={styles.finishOnlyBtn}
                  activeOpacity={0.85}
                >
                  <MaterialCommunityIcons
                    name="flag-checkered"
                    size={16}
                    color={Colors.accent}
                  />
                  <Text style={styles.finishOnlyText}>
                    Only finish trip (no next trip) · सिर्फ ट्रिप पूरी
                  </Text>
                </TouchableOpacity>
              ) : null}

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
  returnTimer: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: Colors.primaryBg || '#E8F5EC',
  },
  returnTimerText: {
    marginLeft: 6,
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.primary,
  },
  screenRoot: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerWrap: {
    zIndex: 10,
    elevation: 4,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 14,
  },
  modalScroll: {
    flexGrow: 0,
  },
  modalBox: {
    backgroundColor: Colors.cardColor,
    borderRadius: 16,
    padding: 14,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: Colors.TitleColor,
  },
  photoRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  photoPickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: Colors.primaryLight,
  },
  photoPickText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  photoPreview: {
    width: '100%',
    height: 132,
    borderRadius: 12,
    marginBottom: 10,
  },
  photoNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.successBg,
    padding: 9,
    borderRadius: 10,
    marginBottom: 10,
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
    gap: 4,
    paddingVertical: 11,
    marginBottom: 10,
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
    gap: 7,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 11,
    marginBottom: 4,
  },
  savePhotoBtnOff: { opacity: 0.5 },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: Colors.danger,
  },
  retryText: { fontSize: 12, fontWeight: '800', color: Colors.white },
  finishOnlyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.accent,
    backgroundColor: Colors.primaryBg,
  },
  finishOnlyText: { fontSize: 12.5, fontWeight: '800', color: Colors.accent },
  uploadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  uploadText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.success,
  },
  savePhotoText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  cancelBtn: {
    paddingVertical: 6,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 20,
  },
  scrollContentCompact: {
    padding: 8,
    paddingBottom: 20,
  },
  flex1: { flex: 1 },
  dim: { opacity: 0.7 },

  // greeting
  greetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  greetHi: { fontSize: 18.5, fontWeight: '800', color: Colors.TitleColor },
  greetSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 1 },
  tripStatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  tripStateOn: { backgroundColor: Colors.successBg },
  tripStateOff: {
    backgroundColor: Colors.cardColor,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  tripStateDot: { width: 7, height: 7, borderRadius: 4 },
  tripStateText: { fontSize: 11.5, fontWeight: '800' },
  tripStateHi: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },

  // hero
  heroCard: {
    borderRadius: 18,
    padding: 13,
    marginBottom: 10,
    elevation: 4,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroTruck: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.72)',
  },
  heroVehicle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: 0.4,
  },
  heroMeta: { fontSize: 11.5, color: 'rgba(255,255,255,0.75)' },
  tripNoPill: {
    maxWidth: 116,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
    backgroundColor: Colors.gold || '#FBBF24',
  },
  tripNoText: { fontSize: 11, fontWeight: '800', color: Colors.TitleColor },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 10,
    rowGap: 6,
  },
  infoBox: {
    width: '48.9%',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 8.5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  infoBoxFull: { width: '100%' },
  pendingNote: {
    flexDirection: 'row',
    gap: 7,
    marginTop: 8,
    padding: 9,
    borderRadius: 11,
    backgroundColor: 'rgba(251,191,36,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.35)',
  },
  pendingNoteText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.white,
    lineHeight: 16.5,
  },
  infoLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  infoLabel: {
    flexShrink: 1,
    fontSize: 10.5,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
  },
  infoValue: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.white,
    marginTop: 2,
  },
  noTripBox: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  noTripText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.white,
    lineHeight: 17.5,
  },
  noTripHi: { fontWeight: '700', color: Colors.gold || '#FBBF24' },

  // what to do now
  actionCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  actionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionKicker: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: '800',
    color: Colors.accent,
    letterSpacing: 0.3,
  },
  progressPctText: { fontSize: 14.5, fontWeight: '800', color: Colors.primary },
  segRow: { flexDirection: 'row', gap: 4, marginTop: 8 },
  seg: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.neutral.border,
  },
  segDone: { backgroundColor: Colors.success },
  segCurrent: { backgroundColor: Colors.warning },
  stepCounter: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 5,
  },
  loaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  loaderText: { fontSize: 13, color: Colors.textSecondary },
  nowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  nowIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nowIconWait: { backgroundColor: Colors.warningBg },
  nowTitle: { fontSize: 17, fontWeight: '800', color: Colors.TitleColor },
  nowTitleHi: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.accent,
  },
  currentTitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 8,
    lineHeight: 17.5,
  },
  currentHi: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.SecondTitleColor,
    marginTop: 1,
    marginBottom: 10,
    lineHeight: 17.5,
  },
  waitBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.warningBg,
    borderRadius: 12,
    padding: 11,
  },
  waitText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.TitleColor,
    lineHeight: 16.5,
  },
  waitHi: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.warning,
    marginTop: 1,
  },
  photoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: Colors.primaryBg,
    marginBottom: 8,
  },
  photoChipText: { fontSize: 11.5, fontWeight: '700', color: Colors.accent },
  timeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: Colors.cardColorLight,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  timeChipText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  bigBtnWrap: {
    borderRadius: 15,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: Colors.success,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  bigBtn: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  btnIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigBtnText: { fontSize: 15.5, fontWeight: '800', color: Colors.textInverse },
  bigBtnHi: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textInverse,
    opacity: 0.92,
  },
  doneBox: { alignItems: 'center', paddingVertical: 12 },
  doneIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  doneTitle: { fontSize: 16.5, fontWeight: '800', color: Colors.TitleColor },
  doneHi: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.success,
    marginTop: 1,
  },

  // cards
  listCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 18,
    padding: 13,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 9,
  },
  cardIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listHeading: {
    flexShrink: 1,
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.TitleColor,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: Colors.neutral.border },

  // workflow step owner line
  ownerWrap: { marginTop: 4 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 9,
    borderWidth: 1,
    backgroundColor: Colors.cardColor,
    maxWidth: '100%',
  },
  roleBadgeText: { fontSize: 10.5, fontWeight: '800', flexShrink: 1 },
  ownerText: { fontSize: 12, fontWeight: '700', marginTop: 3 },
  ownerDetail: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  timelineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 8,
    paddingVertical: 9.5,
    borderRadius: 11,
    backgroundColor: Colors.primaryBg,
  },
  timelineBtnText: { fontSize: 13, fontWeight: '800', color: Colors.accent },

  // expenses
  expenseHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  expenseTotal: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.primary,
  },
  expenseAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 6.5,
    borderRadius: 10,
    backgroundColor: Colors.primary,
  },
  expenseAddText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  expenseIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: Colors.cardColorLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseDesc: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.TitleColor,
  },
  expenseAmt: { fontSize: 13.5, fontWeight: '800', color: Colors.TitleColor },
  expenseEmpty: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
    paddingVertical: 4,
  },

  // timeline
  tlRow: { flexDirection: 'row', gap: 10 },
  tlCol: { alignItems: 'center', width: 32 },
  tlDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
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
    minHeight: 10,
    backgroundColor: Colors.neutral.border,
    marginVertical: 2,
  },
  tlLineDone: { backgroundColor: Colors.success },
  tlBody: { flex: 1, paddingBottom: 10 },
  tlBodyCurrent: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 12,
    padding: 8,
    marginBottom: 8,
  },
  tlBodyLast: { paddingBottom: 0 },
  tlHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  stepTitle: { fontSize: 14, fontWeight: '800', color: Colors.TitleColor },
  stepTitlePending: { color: Colors.textSecondary },
  stepHi: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.accent,
  },
  stepStatus: {
    fontSize: 11.5,
    color: Colors.textSecondary,
    marginTop: 2.5,
    lineHeight: 15,
  },
  stepStatusHi: { fontSize: 11.5, color: Colors.textSecondary, lineHeight: 15 },
  statusTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 16 },
  tagDone: { backgroundColor: Colors.successBg },
  tagCurrent: { backgroundColor: Colors.primary },
  tagPending: { backgroundColor: Colors.cardColorLight },
  statusTagText: { fontSize: 10.5, fontWeight: '800' },
  tagDoneText: { color: Colors.success },
  tagCurrentText: { color: Colors.textInverse },
  tagPendingText: { color: Colors.textMuted },
});

export default DriverDashboardScreen;
