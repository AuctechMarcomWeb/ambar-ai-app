import { createAxiosInstance } from './apiConfig';

// Backend: ambar-ai-backend/routes/unit.routes.js → /api/v1/units
const unitApi = createAxiosInstance('units');

const ok = response => {
  const body = response?.data || {};
  return {
    success: body.success !== false,
    data: body.data ?? null,
    message: body.message || '',
    pagination: body.meta?.pagination ?? body.pagination ?? null,
  };
};

const fail = error => ({
  success: false,
  data: null,
  message:
    error?.response?.data?.errors?.[0]?.message ||
    error?.response?.data?.message ||
    error?.message ||
    'Something went wrong. Please try again.',
});

const call = async fn => {
  try {
    return ok(await fn());
  } catch (error) {
    return fail(error);
  }
};

/** Admin list (search / status). */
export const listUnits = (params = {}) =>
  call(() => unitApi.get('/', { params: { isPagination: 'false', sortBy: 'unitSymbol', sortOrder: 'asc', ...params } }));

/** ACTIVE units (workflow dropdowns). */
export const getActiveUnitList = () => call(() => unitApi.get('/active'));

/** @param {{ unitSymbol: string, unitName: string, unitCategory?: string, description?: string, status?: 'ACTIVE'|'INACTIVE' }} payload */
export const createUnit = payload => call(() => unitApi.post('/', payload));

/** @param {string} id @param {{ unitSymbol?: string, unitName?: string, unitCategory?: string|null, description?: string|null }} payload */
export const updateUnit = (id, payload) => call(() => unitApi.patch(`/${id}`, payload));

/** @param {string} id @param {'ACTIVE'|'INACTIVE'} status */
export const updateUnitStatus = (id, status) => call(() => unitApi.patch(`/${id}/status`, { status }));

/** Soft delete. */
export const deleteUnit = id => call(() => unitApi.delete(`/${id}`));

export default { listUnits, getActiveUnitList, createUnit, updateUnit, updateUnitStatus, deleteUnit };
