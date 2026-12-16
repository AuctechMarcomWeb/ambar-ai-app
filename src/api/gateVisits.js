import { createAxiosInstance } from './apiConfig';

// Backend: ambar-ai-backend/routes/gateVisit.routes.js → /api/v1/gate-visits
// Private / guest vehicles (no trip flow). GATE role only.
const visitApi = createAxiosInstance('gate-visits');

const normalizeResponse = response => {
  const body = response?.data || {};
  return {
    success: body.success !== false,
    data: body.data ?? null,
    message: body.message || '',
    status: response?.status ?? 200,
  };
};

const normalizeError = error => ({
  success: false,
  data: null,
  message:
    error?.response?.data?.message ||
    error?.message ||
    'Something went wrong. Please try again.',
  status: error?.response?.status ?? null,
});

const call = async promise => {
  try {
    return normalizeResponse(await promise);
  } catch (error) {
    return normalizeError(error);
  }
};

/**
 * Private vehicle entry.
 * @param {{ vehicleRegNo: string, vehicleType: string, driverName: string,
 *   driverMobile?: string, businessName: string, purpose?: string }} payload
 */
export const createGateVisit = payload => call(visitApi.post('/', payload));

/**
 * @param {{ status?: 'INSIDE'|'EXITED', dateField?: 'entryAt'|'exitAt',
 *   startDate?: string, endDate?: string, search?: string }} [params]
 */
export const getGateVisits = (params = {}) =>
  call(visitApi.get('/', { params }));

/** Private vehicle exit. */
export const exitGateVisit = (id, note) =>
  call(visitApi.post(`/${id}/exit`, { note: note || null }));

export default { createGateVisit, getGateVisits, exitGateVisit };
