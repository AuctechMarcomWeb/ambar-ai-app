import { apiErrorMessage, createAxiosInstance } from './apiConfig';

// Backend: ambar-ai-backend/routes/trip.routes.js → /api/v1/trips
const tripApi = createAxiosInstance('trips');

/**
 * Normalizes a successful Axios response into a predictable shape.
 */
const normalizeResponse = response => {
  const body = response?.data || {};
  return {
    success: body.success !== false,
    data: body.data ?? null,
    message: body.message || '',
    errors: Array.isArray(body.errors) ? body.errors : [],
    pagination: body.meta?.pagination ?? body.pagination ?? null,
    status: response?.status ?? 200,
  };
};

/**
 * Normalizes Axios / network errors into a consistent failure object.
 */
const normalizeError = error => ({
  success: false,
  data: null,
  message: apiErrorMessage(error),
  errors: Array.isArray(error?.response?.data?.errors)
    ? error.response.data.errors
    : [],
  pagination: null,
  status: error?.response?.status ?? null,
});

const post = async (path, payload = {}) => {
  try {
    const response = await tripApi.post(path, payload);
    return normalizeResponse(response);
  } catch (error) {
    return normalizeError(error);
  }
};

const get = async (path, config = {}) => {
  try {
    const response = await tripApi.get(path, config);
    return normalizeResponse(response);
  } catch (error) {
    return normalizeError(error);
  }
};

/* ── Driver (DRIVER_TRANSPORTER) ────────────────── */

/**
 * @param {{ vehicleId: string, arrivedAtFactoryPhoto: string, note?: string }} payload
 */
export const arrivedAtFactory = payload => post('/arrived-at-factory', payload);

/**
 * @param {{
 *   tripId: string,
 *   action: 'IN_TRANSIT' | 'ARRIVED_AT_CUSTOMER' | 'UNLOADING_COMPLETE' | 'RETURN_TO_FACTORY' | 'ARRIVED_AT_FACTORY_FINAL',
 *   photo?: string,
 *   note?: string
 * }} payload
 */
export const updateDriverStatus = payload => post('/driver-status', payload);

/**
 * @param {{
 *   tripId: string,
 *   amount: number,
 *   description: string,
 *   expenseDate: string | Date,
 *   receiptPhoto?: string
 * }} payload
 */
export const addTripExpense = payload => post('/add-expense', payload);

export const getMyActiveTrip = () => get('/my-active-trip');

/* ── Gate Man (GATE / ADMIN / SUPERADMIN) ───────── */

/**
 * @param {{
 *   tripId: string,
 *   companyId: string,
 *   customerId: string,
 *   movementCategory: string,
 *   gateInPhoto: string,
 *   note?: string
 * }} payload
 */
export const gateIn = payload => post('/gate-in', payload);

/**
 * Direct gate-in of a registered vehicle (creates the trip).
 * @param {{ vehicleId: string, driverId: string, companyId: string,
 *   customerId: string, movementCategory: string, gateInPhoto: string, note?: string }} payload
 */
export const gateEntry = payload => post('/gate-entry', payload);

/**
 * Outward: `invoiceNumbers` = every invoice number from the driver's papers.
 * @param {{ tripId: string, note?: string, invoiceNumbers?: string[] }} payload
 */
export const gateOut = payload => post('/gate-out', payload);

/**
 * Gate: check one typed invoice number. Returns { match, total } only –
 * the real invoice numbers are never sent to the gate.
 * @param {{ tripId: string, invoiceNumber: string }} payload
 */
export const verifyTripInvoice = payload => post('/verify-invoice', payload);

/**
 * Force-end a trip (by Gate Man or Admin)
 * @param {{ tripId: string, reason?: string }} payload
 */
export const forceEndTrip = payload => post('/force-end-trip', payload);

/* ── Transport Manager (TRANSPORT_MANAGER / ADMIN / SUPERADMIN) */

/**
 * Dispatch also sends `expectedBy` (ISO date-time: by when loading will be done).
 * @param {{ tripId: string, delayReason: string, expectedBy?: string }} payload
 */
export const acknowledgeTripDelay = payload =>
  post('/acknowledge-delay', payload);

/**
 * @param {{
 *   tripId: string,
 *   deliveryLocation: string,
 *   dispatchManagerId: string,
 *   materialDescription: string,
 *   quantity: number,
 *   unit: string,
 *   assignRemark?: string,
 *   customerId?: string
 * }} payload
 */
export const assignTripToDispatch = payload =>
  post('/assign-to-dispatch', payload);

/* ── Dispatch Manager (DISPATCH / ADMIN / SUPERADMIN) */

/**
 * @param {{ tripId: string }} payload
 */
export const startTripLoading = payload => post('/start-loading', payload);

/**
 * Dispatch: undo a Start Loading tapped by mistake (back to Waiting).
 * @param {{ tripId: string, reason: string }} payload
 */
export const revertTripLoadingStart = payload =>
  post('/revert-start-loading', payload);

/**
 * Dispatch picks / changes the customer (outward). Private vehicle: changing an
 * already chosen customer needs a remark (min 5 chars).
 * @param {{
 *   tripId: string,
 *   customerId?: string,
 *   materialDescription?: string,
 *   quantity?: number,
 *   unit?: string,
 *   remark?: string
 * }} payload
 */
export const updateDispatchDetails = payload =>
  post('/update-dispatch-details', payload);

/**
 * @param {{
 *   tripId: string,
 *   loadingPhotos: string[],   // 1–5 photo URLs
 *   loadingPhoto?: string,
 *   loadingRemark?: string
 * }} payload
 */
export const completeTripLoading = payload =>
  post('/loading-complete', payload);

/* ── Accounts (HOD / EMPLOYEE / ADMIN / SUPERADMIN) */

/**
 * @param {{
 *   tripId: string,
 *   billNumbers: string[],    // one or more invoice numbers
 *   billRemark?: string
 * }} payload
 */
export const generateTripBill = payload => post('/generate-bill', payload);

/* ── Common ────────────────────────────────────── */

/**
 * @param {Record<string, string | number | boolean | undefined>} [params]
 */
export const getTrips = (params = {}) => get('/', { params });

/**
 * Fetch trips for multiple statuses by calling the API separately for each
 * status (backend `status` query takes a single value).
 *
 * @param {string[]} statuses
 * @param {Record<string, string | number | boolean | undefined>} [params]
 */
export const getTripsByStatus = async (statuses = [], params = {}) => {
  const uniqueStatuses = [...new Set(statuses.filter(Boolean))];
  if (uniqueStatuses.length === 0) {
    return getTrips(params);
  }

  const results = await Promise.all(
    uniqueStatuses.map(status => getTrips({ ...params, status })),
  );

  const failed = results.find(result => !result.success);
  if (failed) return failed;

  const byId = new Map();
  results.forEach(result => {
    (result.data || []).forEach(trip => {
      if (trip?.id && !byId.has(trip.id)) byId.set(trip.id, trip);
    });
  });

  return {
    success: true,
    data: [...byId.values()],
    message: '',
    errors: [],
    pagination: null,
    status: 200,
  };
};

/**
 * @param {string} tripId
 */
export const getTripById = tripId => get(`/${tripId}`);

/* ── Corrections: edit / cancel your own step (before the next role acts) ── */

/**
 * @param {{ tripId: string, step: 'GATE_IN'|'ASSIGN'|'LOADING'|'BILL',
 *   reason?: string, [field: string]: any }} payload  only the changed fields
 */
export const editTripStep = payload => post('/edit-step', payload);

/**
 * @param {{ tripId: string, step: 'GATE_IN'|'ASSIGN'|'LOADING'|'BILL'|'GATE_OUT',
 *   reason: string }} payload
 */
export const undoTripStep = payload => post('/undo-step', payload);

export default {
  arrivedAtFactory,
  updateDriverStatus,
  addTripExpense,
  getMyActiveTrip,
  gateIn,
  gateEntry,
  gateOut,
  verifyTripInvoice,
  forceEndTrip,
  acknowledgeTripDelay,
  assignTripToDispatch,
  startTripLoading,
  revertTripLoadingStart,
  updateDispatchDetails,
  completeTripLoading,
  generateTripBill,
  getTrips,
  getTripsByStatus,
  getTripById,
  editTripStep,
  undoTripStep,
};
