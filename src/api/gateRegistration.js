import { apiErrorMessage, createAxiosInstance } from './apiConfig';

// Backend: ambar-ai-backend/routes/gateRegistration.routes.js → /api/v1/gate-registration
// Gate registers a new vehicle + driver (same required fields as admin masters). GATE role only.
const regApi = createAxiosInstance('gate-registration');

const call = async promise => {
  try {
    const response = await promise;
    const body = response?.data || {};
    return {
      success: body.success !== false,
      data: body.data ?? null,
      message: body.message || '',
      status: response?.status ?? 200,
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message: apiErrorMessage(error),
      status: error?.response?.status ?? null,
    };
  }
};

/** Lists for the form: transporter types, vehicle types, availability, status, genders */
export const getRegistrationOptions = () => call(regApi.get('/options'));

/** Transporters of one type (Own / Rental / Private) */
export const getGateTransporters = (type, search) =>
  call(regApi.get('/transporters', { params: { ...(type ? { type } : {}), ...(search ? { search } : {}) } }));

/** Add a transporter that is not in the list */
export const addGateTransporter = payload => call(regApi.post('/transporters', payload));

/** Vehicle + driver (new or existing), assigned to each other */
export const registerVehicleAndDriver = payload => call(regApi.post('/', payload));
