// Can a role still edit / cancel its own step? Mirrors the backend rules in
// controllers/tripCorrection.controller.js (the server always re-checks).

// Trip status order (CANCELLED is outside the flow)
const ORDER = [
  'ARRIVED_AT_FACTORY',
  'GATE_IN_COMPLETE',
  'TRIP_ASSIGNED',
  'LOADING_COMPLETE',
  'BILL_GENERATED',
  'GATE_OUT_COMPLETE',
  'IN_TRANSIT',
  'ARRIVED_AT_CUSTOMER',
  'UNLOADING_COMPLETE',
  'RETURN_TO_FACTORY',
  'TRIP_COMPLETE',
];
const rank = s => ORDER.indexOf(s);

export const CORRECTION_STEPS = {
  GATE_IN: {
    label: 'Gate-In',
    labelHi: 'गेट-इन',
    status: 'GATE_IN_COMPLETE',
    next: 'Transport Manager',
    nextHi: 'ट्रांसपोर्ट मैनेजर',
  },
  ASSIGN: {
    label: 'Assignment',
    labelHi: 'असाइनमेंट',
    status: 'TRIP_ASSIGNED',
    next: 'Dispatch Manager',
    nextHi: 'डिस्पैच मैनेजर',
  },
  LOADING: {
    label: 'Loading',
    labelHi: 'लोडिंग',
    status: 'LOADING_COMPLETE',
    next: 'Accounts',
    nextHi: 'अकाउंट्स',
  },
  BILL: {
    label: 'Bill',
    labelHi: 'बिल',
    status: 'BILL_GENERATED',
    next: 'Gate',
    nextHi: 'गेट',
  },
  GATE_OUT: {
    label: 'Gate-Out',
    labelHi: 'गेट-आउट',
    status: 'IN_TRANSIT',
    next: 'Driver',
    nextHi: 'ड्राइवर',
    undoOnly: true,
  },
};

const loadingStartedAfterAssign = trip =>
  !!trip?.assignedAt &&
  (trip.logs || []).some(
    l =>
      l.action === 'LOADING_STARTED' &&
      new Date(l.performedAt) >= new Date(trip.assignedAt),
  );

/**
 * 'open'    – can edit / cancel now
 * 'locked'  – the next role already acted
 * 'na'      – this step has not happened (or trip cancelled)
 */
export const correctionState = (trip, step) => {
  const cfg = CORRECTION_STEPS[step];
  if (!trip) {
    console.warn(`[correctionState] No trip provided for step ${step}`);
    return 'na';
  }
  if (!cfg) {
    console.warn(`[correctionState] No config for step ${step}`);
    return 'na';
  }
  if (trip.status === 'CANCELLED') {
    console.warn(`[correctionState] Trip is cancelled, step ${step}`);
    return 'na';
  }
  
  const s = trip.status;

  if (step === 'ASSIGN' && s === 'TRIP_ASSIGNED') {
    const isLocked = loadingStartedAfterAssign(trip);
    if (isLocked) {
      console.warn(`[correctionState] ASSIGN is locked - loading already started`);
    }
    return isLocked ? 'locked' : 'open';
  }
  
  if (step === 'GATE_OUT') {
    if (!trip.gateOutAt) {
      console.warn(`[correctionState] GATE_OUT not done yet`);
      return 'na';
    }
    const isOpen = s === 'IN_TRANSIT' && !trip.arrivedAtCustomerAt;
    if (!isOpen) {
      console.warn(`[correctionState] GATE_OUT is locked or na - status: ${s}, arrived: ${trip.arrivedAtCustomerAt}`);
    }
    return isOpen ? 'open' : 'locked';
  }
  
  if (s === cfg.status) {
    console.log(`[correctionState] ${step} is OPEN - status matches cfg.status (${cfg.status})`);
    return 'open';
  }
  
  const r = rank(s);
  const cfgRank = rank(cfg.status);
  const state = r > cfgRank ? 'locked' : 'na';
  console.warn(`[correctionState] ${step}: status ${s} (rank ${r}) vs cfg ${cfg.status} (rank ${cfgRank}) = ${state}`);
  return state;
};
