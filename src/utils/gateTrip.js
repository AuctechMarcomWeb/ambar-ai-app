// Shared helpers for Gate Man screens (real /trips backend data).
import { Alert, PermissionsAndroid, Platform } from 'react-native';

import { uploadPhoto } from '../api/auth';

// Vehicles that are physically inside the factory (gate-in done, gate-out pending).
export const GATE_INSIDE_STATUSES = [
  'GATE_IN_COMPLETE',
  'TRIP_ASSIGNED',
  'LOADING_COMPLETE',
];

// Everything the gate handles in a day (for Today's Entries).
// Includes statuses after gate-out, so a vehicle that entered today still
// counts after it has left / completed. Filter by gateInAt = today.
export const GATE_TODAY_STATUSES = [
  ...GATE_INSIDE_STATUSES,
  'BILL_GENERATED',
  'GATE_OUT_COMPLETE',
  'IN_TRANSIT',
  'ARRIVED_AT_CUSTOMER',
  'UNLOADING_COMPLETE',
  'RETURN_TO_FACTORY',
  'TRIP_COMPLETE',
];

export const MOVEMENT_OPTIONS = [
  { value: 'INLOADING', label: 'Inward (Inloading)' },
  { value: 'OUTLOADING', label: 'Outward (Outloading)' },
];

export const movementLabel = value =>
  MOVEMENT_OPTIONS.find(o => o.value === value)?.label || '-';

export const toTimestamp = value => {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
};

export const formatGateTime = value => {
  const time = toTimestamp(value);
  if (!time) return '--:--';
  return new Date(time).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatGateDate = value => {
  const time = toTimestamp(value);
  if (!time) return '--';
  return new Date(time).toLocaleDateString([], {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const tripVehicleNumber = trip =>
  trip?.vehicleRegNo || trip?.vehicle?.registrationNumber || '-';

export const tripVehicleType = trip => trip?.vehicle?.vehicleType || 'Truck';

export const tripDriverName = trip => trip?.driver?.name || '-';

export const tripCompanyName = trip => trip?.company?.companyName || '-';

export const tripCustomerName = trip => trip?.customer?.partyName || '-';

export const startOfTodayISO = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
};

export const isImageUri = value =>
  typeof value === 'string' &&
  (value.startsWith('file://') ||
    value.startsWith('content://') ||
    value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('data:image'));

export const buildPhotoFile = uri => {
  const rawName = uri.split('/').pop() || '';
  const hasExt = /\.[a-z0-9]+$/i.test(rawName);
  const fileName = hasExt ? rawName : `gate_${Date.now()}.jpg`;
  const ext = fileName.split('.').pop()?.toLowerCase();
  const mimeType =
    ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  return { uri, name: fileName, type: mimeType };
};

const capturePhoto = async type => {
  const picker = require('react-native-image-picker');
  const fn = type === 'camera' ? picker?.launchCamera : picker?.launchImageLibrary;

  if (typeof fn !== 'function') {
    Alert.alert('Photo', 'Image picker is not available.');
    return null;
  }

  if (type === 'camera' && Platform.OS === 'android') {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA,
    );
    if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
      Alert.alert(
        'Camera Permission',
        'Camera permission denied. Please enable it in Settings.',
      );
      return null;
    }
  }

  const response = await fn({ mediaType: 'photo', quality: 0.7 });
  if (response?.didCancel) return null;
  if (response?.errorCode) {
    Alert.alert('Photo', response?.errorMessage || 'Unable to select photo.');
    return null;
  }

  return response?.assets?.[0]?.uri || null;
};

export const askForPhoto = (title = 'Gate Photo') =>
  new Promise(resolve => {
    Alert.alert(title, 'How would you like to add the photo?', [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
      { text: 'Camera', onPress: () => resolve(capturePhoto('camera')) },
      { text: 'Gallery', onPress: () => resolve(capturePhoto('gallery')) },
    ]);
  });

// Local file → Cloudinary URL (trips folder). Already-remote URLs pass through.
export const uploadGatePhoto = async uri => {
  if (!uri) return null;
  if (/^https?:\/\//i.test(uri)) return uri;
  if (!isImageUri(uri)) return null;

  const upload = await uploadPhoto(buildPhotoFile(uri), 'trips');
  if (!upload?.success || !upload?.imageUrl) {
    return null;
  }
  return upload.imageUrl;
};
