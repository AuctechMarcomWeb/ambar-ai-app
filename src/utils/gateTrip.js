// Shared helpers for Gate Man screens (real /trips backend data).
import { Alert, PermissionsAndroid, Platform } from 'react-native';

import { uploadPhoto } from '../api/auth';
import { getGateVisits } from '../api/gateVisits';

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

export const tripVendorName = trip => trip?.vendor?.vendorName || '-';

export const tripPartyName = trip => {
  // For INLOADING show vendor, for OUTLOADING show customer
  if (trip?.movementCategory === 'INLOADING') {
    return tripVendorName(trip);
  }
  return tripCustomerName(trip);
};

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

// Camera photos are 3–5 MB at full size. 1280px / 0.6 → ~150–300 KB: clear
// enough for a bill or number plate, and uploads in a second or two.
export const PHOTO_OPTIONS = {
  mediaType: 'photo',
  quality: 0.6,
  maxWidth: 1280,
  maxHeight: 1280,
  includeBase64: false,
  saveToPhotos: false,
};

const capturePhoto = async type => {
  const picker = require('react-native-image-picker');
  const fn =
    type === 'camera' ? picker?.launchCamera : picker?.launchImageLibrary;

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

  const response = await fn(PHOTO_OPTIONS);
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

// One upload per photo: calling again for the same file (e.g. "start now in
// the background" and later "Confirm") reuses the same request / result.
const uploadCache = new Map();

// Local file → Cloudinary URL (trips folder). Already-remote URLs pass through.
export const uploadGatePhoto = uri => {
  if (!uri) return Promise.resolve(null);
  if (/^https?:\/\//i.test(uri)) return Promise.resolve(uri);
  if (!isImageUri(uri)) return Promise.resolve(null);
  if (uploadCache.has(uri)) return uploadCache.get(uri);

  const job = uploadPhoto(buildPhotoFile(uri), 'trips')
    .then(upload =>
      upload?.success && upload?.imageUrl ? upload.imageUrl : null,
    )
    .catch(() => null)
    .then(url => {
      if (!url) uploadCache.delete(uri); // failed → next call retries
      return url;
    });
  uploadCache.set(uri, job);
  return job;
};

/* ── Private / guest vehicles (GateVisit, no trip) ───────────── */

// Same row shape as trip rows, so lists + details screens work for both.
export const privateVisitRow = v => {
  const exited = v.status === 'EXITED';
  return {
    id: `gv-${v.id}`,
    visit: v,
    isPrivate: true,
    tripNumber: v.visitNumber || '-',
    number: v.vehicleRegNo || '-',
    type: 'Private',
    vehicleType: v.vehicleType || '-',
    driver: v.driverName || '-',
    mobile: v.driverMobile || '',
    company: v.businessName || '-',
    customer: '-',
    location: v.purpose || 'Private visit',
    purpose: v.purpose || '',
    entryTime: formatGateTime(v.entryAt),
    entryDate: formatGateDate(v.entryAt),
    exitTime: exited ? formatGateTime(v.exitAt) : '',
    entryAt: v.entryAt,
    exitAt: v.exitAt,
    status: exited ? 'exited' : 'inside',
  };
};

const visitRows = res =>
  res.success && Array.isArray(res.data) ? res.data : [];

/** Private vehicles that entered today (inside or already exited). */
export const fetchPrivateToday = async () =>
  visitRows(
    await getGateVisits({ dateField: 'entryAt', startDate: startOfTodayISO() }),
  );

/** Private vehicles that exited today. */
export const fetchPrivateExitedToday = async () =>
  visitRows(
    await getGateVisits({
      status: 'EXITED',
      dateField: 'exitAt',
      startDate: startOfTodayISO(),
    }),
  );

/** Private vehicles currently inside. */
export const fetchPrivateInside = async () =>
  visitRows(await getGateVisits({ status: 'INSIDE' }));

/**
 * Exit button rule for gate details screens (Today's Entries / Inside Factory).
 * Private: exit any time while inside. Company trip: only after the bill
 * (BILL_GENERATED). Already exited → no button.
 */
export const gateExitAction = row => {
  if (!row) return { show: false };
  const exited = row.isPrivate
    ? row.visit?.status === 'EXITED'
    : Boolean(row.trip?.gateOutAt) || row.status === 'exited';
  if (exited) return { show: false, statusText: 'Exited' };
  if (row.isPrivate) {
    return { show: true, canExit: true, label: 'Go to Exit', tab: 'private' };
  }
  const ready = row.trip?.status === 'BILL_GENERATED';
  return {
    show: true,
    canExit: ready,
    label: ready ? 'Go to Exit' : 'Exit after bill is generated',
    tab: 'company',
  };
};

// Customer / trip distance is free text ("120", "120 km"): add "km" to a plain number
export const fmtDistance = d => {
  const v = String(d ?? '').trim();
  return /^\d+(\.\d+)?$/.test(v) ? `${v} km` : v;
};

// Distance saved on the trip at gate-in (falls back to the customer master)
export const tripDistance = trip =>
  fmtDistance(trip?.distance || trip?.customer?.distance || '');

// Travel time from the admin TimePicker is "HH:mm" ("04:30" → "4 hr 30 min").
// Older free text: a plain number means hours, anything else shown as is.
export const fmtTravelTime = t => {
  const v = String(t ?? '').trim();
  const m = v.match(/^(\d{1,2}):(\d{2})$/);
  if (m) {
    const h = Number(m[1]);
    const min = Number(m[2]);
    return (
      [h ? `${h} hr` : '', min ? `${min} min` : ''].filter(Boolean).join(' ') ||
      '0 min'
    );
  }
  return /^\d+(\.\d+)?$/.test(v) ? `${v} hr` : v;
};

// Travel time saved on the trip at gate-in (falls back to the customer master)
export const tripTravelTime = trip =>
  fmtTravelTime(trip?.travelTime || trip?.customer?.travelTime || '');

// "Diesel · Shell pump"; just the type when the description is the same
export const expenseLabel = e => {
  const cat = e?.categoryName || '';
  const desc = e?.description || '';
  if (!cat) return desc;
  return !desc || desc === cat ? cat : `${cat} · ${desc}`;
};
