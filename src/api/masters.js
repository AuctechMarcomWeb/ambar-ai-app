import { apiErrorMessage, createAxiosInstance } from './apiConfig';

// Backend: ambar-ai-backend/routes/company.routes.js → /api/v1/companies
const companyApi = createAxiosInstance('companies');
// Backend: ambar-ai-backend/routes/customer.routes.js → /api/v1/customers
const customerApi = createAxiosInstance('customers');
// Backend: ambar-ai-backend/routes/vendor.routes.js → /api/v1/vendors
const vendorApi = createAxiosInstance('vendors');
// Backend: ambar-ai-backend/routes/user.routes.js → /api/v1/users
const userApi = createAxiosInstance('users');
// Backend: ambar-ai-backend/routes/unit.routes.js → /api/v1/units
const unitApi = createAxiosInstance('units');
// Backend: routes/vehicle.routes.js → /api/v1/vehicles
const vehicleApi = createAxiosInstance('vehicles');
// Backend: routes/driver.routes.js → /api/v1/drivers
const driverApi = createAxiosInstance('drivers');
// Backend: routes/location.routes.js → /api/v1/locations
const locationApi = createAxiosInstance('locations');
// Backend: routes/expenseCategory.routes.js → /api/v1/expense-categories
const expenseCategoryApi = createAxiosInstance('expense-categories');

const normalizeResponse = response => {
  const body = response?.data || {};
  return {
    success: body.success !== false,
    data: body.data ?? null,
    message: body.message || '',
    pagination: body.meta?.pagination ?? body.pagination ?? null,
    status: response?.status ?? 200,
  };
};

const normalizeError = error => ({
  success: false,
  data: null,
  message: apiErrorMessage(error),
  status: error?.response?.status ?? null,
});

const get = async (api, path, config = {}) => {
  try {
    const response = await api.get(path, config);
    return normalizeResponse(response);
  } catch (error) {
    return normalizeError(error);
  }
};

const post = async (api, path, body) => {
  try {
    const response = await api.post(path, body);
    return normalizeResponse(response);
  } catch (error) {
    return normalizeError(error);
  }
};

/**
 * Companies (facilities) list.
 * @param {Record<string, string | number | undefined>} [params]
 */
export const getCompanies = (params = {}) =>
  get(companyApi, '/', {
    params: { isPagination: 'false', status: 'ACTIVE', ...params },
  });

/**
 * Customers (parties) list.
 * @param {Record<string, string | number | undefined>} [params]
 */
export const getCustomers = (params = {}) =>
  get(customerApi, '/', {
    params: { isPagination: 'false', status: 'ACTIVE', ...params },
  });

/**
 * Dispatch Manager: add a customer that is not in the list.
 * @param {{ partyName: string, mobileNumber: string,
 *   city?: string, shippingAddress?: string, contactPerson?: string }} payload
 */
export const addCustomerQuick = payload => post(customerApi, '/quick', payload);

/**
 * Gate: add a supplier that is not in the list (inward gate-in).
 * @param {{ vendorName: string, mobileNumber: string, vendorType?: string,
 *   contactPerson?: string, address?: string }} payload
 */
export const addVendorQuick = payload => post(vendorApi, '/quick', payload);

/**
 * Vendors/Suppliers list (for Inward trips).
 * @param {Record<string, string | number | undefined>} [params]
 */
export const getVendors = (params = {}) =>
  get(vendorApi, '/', {
    params: { isPagination: 'false', status: 'ACTIVE', ...params },
  });

/**
 * Active Dispatch Managers list (Transport Manager assign flow).
 */
// companyId → that company's managers first (sameCompany: true), then those with no facility set
export const getDispatchManagers = (companyId) =>
  get(userApi, '/dispatch-managers', companyId ? { params: { companyId } } : undefined);

/**
 * Units list from Unit master (/units/active). No hardcoded defaults.
 */
export const getUnits = async () => {
  // Unit master (ACTIVE only). Screens need unitSymbol strings: ['KG', 'TON', ...]
  const res = await get(unitApi, '/active');
  if (res.success && Array.isArray(res.data)) {
    res.data = res.data.map(u => u.unitSymbol).filter(Boolean);
  }
  return res;
};

/**
 * Gate entry: registered vehicles with gateState ARRIVED | ON_TRIP | AVAILABLE.
 */
export const getGateVehicles = () => get(vehicleApi, '/gate');

/**
 * Gate entry: active drivers (busyTrip set when already on a trip).
 */
export const getGateDrivers = () => get(driverApi, '/gate');

/**
 * Locations master (ACTIVE). Admin + Gate.
 */
export const getLocations = (params = {}) =>
  get(locationApi, '/', {
    params: { isPagination: 'false', status: 'ACTIVE', ...params },
  });

/**
 * Expense Category master (ACTIVE). Driver picks the expense type from it.
 */
export const getExpenseCategories = (params = {}) =>
  get(expenseCategoryApi, '/', {
    params: { isPagination: 'false', status: 'ACTIVE', sortBy: 'categoryName', sortOrder: 'asc', ...params },
  });

export default {
  getCompanies,
  getCustomers,
  getVendors,
  getDispatchManagers,
  getUnits,
  getGateVehicles,
  getGateDrivers,
  getLocations,
  getExpenseCategories,
};
