// Backend TripStatus enum ke saath sync (ambar-ai-backend/prisma/models/trip.prisma)

export const TRIP_STATUS = Object.freeze({
  ARRIVED_AT_FACTORY: 'ARRIVED_AT_FACTORY',
  GATE_IN_COMPLETE: 'GATE_IN_COMPLETE',
  TRIP_ASSIGNED: 'TRIP_ASSIGNED',
  LOADING_COMPLETE: 'LOADING_COMPLETE',
  BILL_GENERATED: 'BILL_GENERATED',
  GATE_OUT_COMPLETE: 'GATE_OUT_COMPLETE',
  IN_TRANSIT: 'IN_TRANSIT',
  ARRIVED_AT_CUSTOMER: 'ARRIVED_AT_CUSTOMER',
  UNLOADING_COMPLETE: 'UNLOADING_COMPLETE',
  RETURN_TO_FACTORY: 'RETURN_TO_FACTORY',
  TRIP_COMPLETE: 'TRIP_COMPLETE',
  CANCELLED: 'CANCELLED',
});

export const TRIP_STATUS_LABELS = Object.freeze({
  ARRIVED_AT_FACTORY: 'Arrived at factory',
  GATE_IN_COMPLETE: 'Gate in complete',
  TRIP_ASSIGNED: 'Trip assigned',
  LOADING_COMPLETE: 'Loading complete',
  BILL_GENERATED: 'Bill generated',
  GATE_OUT_COMPLETE: 'Gate out complete',
  IN_TRANSIT: 'In transit',
  ARRIVED_AT_CUSTOMER: 'Arrived at customer',
  UNLOADING_COMPLETE: 'Unloading complete',
  RETURN_TO_FACTORY: 'Returning to factory',
  TRIP_COMPLETE: 'Trip complete',
  CANCELLED: 'Cancelled',
});

// Driver app ka 11-step timeline (backend status ke hisaab se)
export const DRIVER_STEPS = [
  {
    key: 'arrived',
    title: 'Arrived at Factory',
    sub: 'Report arrival at the factory gate',
    icon: 'factory',
  },
  {
    key: 'gate_in',
    title: 'Gate In',
    sub: 'Gate Security will complete gate entry',
    icon: 'login-variant',
    owner: 'Gate Security',
  },
  {
    key: 'assigned',
    title: 'Trip Assigned',
    sub: 'Transport Manager will assign dispatch',
    icon: 'account-arrow-right-outline',
    owner: 'Transport Manager',
  },
  {
    key: 'loading',
    title: 'Material Loaded',
    sub: 'Dispatch Manager will complete loading',
    icon: 'package-variant-closed',
    owner: 'Dispatch Manager',
  },
  {
    key: 'bill',
    title: 'Bill Generated',
    sub: 'Accounts will generate the bill',
    icon: 'file-document-check-outline',
    owner: 'Accounts',
  },
  {
    key: 'gate_out',
    title: 'Gate Out',
    sub: 'Gate Security will complete your exit',
    icon: 'logout-variant',
    owner: 'Gate Security',
  },
  {
    key: 'in_transit',
    title: 'Start Journey',
    sub: 'Tap when you leave the factory',
    icon: 'truck-fast-outline',
    driverAction: 'IN_TRANSIT',
  },
  {
    key: 'reached',
    title: 'Reached Customer',
    sub: 'Confirm arrival at the customer site',
    icon: 'map-marker-check-outline',
    driverAction: 'ARRIVED_AT_CUSTOMER',
  },
  {
    key: 'unloading',
    title: 'Unloading Complete',
    sub: 'Upload unloading proof and mark done',
    icon: 'camera-plus-outline',
    driverAction: 'UNLOADING_COMPLETE',
    needPhoto: true,
  },
  {
    key: 'returning',
    title: 'Return to Factory',
    sub: 'Start your return journey',
    icon: 'sync',
    driverAction: 'RETURN_TO_FACTORY',
  },
  {
    key: 'complete',
    title: 'Reached Factory',
    sub: 'Close the trip after reaching the factory',
    icon: 'factory-marker',
    driverAction: 'ARRIVED_AT_FACTORY_FINAL',
  },
];

// Current pending step index for a backend status.
// 0 = trip start karna hai, 11 = trip complete.
export const TRIP_STATUS_STEP = Object.freeze({
  ARRIVED_AT_FACTORY: 1,
  GATE_IN_COMPLETE: 2,
  TRIP_ASSIGNED: 3,
  LOADING_COMPLETE: 4,
  BILL_GENERATED: 5,
  GATE_OUT_COMPLETE: 6,
  IN_TRANSIT: 7,
  ARRIVED_AT_CUSTOMER: 8,
  UNLOADING_COMPLETE: 9,
  RETURN_TO_FACTORY: 10,
  TRIP_COMPLETE: 11,
  CANCELLED: 11,
});

export const getDriverStepIndex = status =>
  status ? TRIP_STATUS_STEP[status] ?? 0 : 0;

export const isTripFinished = status =>
  status === TRIP_STATUS.TRIP_COMPLETE || status === TRIP_STATUS.CANCELLED;

export const getTripStatusLabel = status =>
  TRIP_STATUS_LABELS[status] || 'No active trip';

export const formatTripTime = value => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
};

export const formatTripDate = value => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};
