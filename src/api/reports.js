import { createAxiosInstance } from './apiConfig';

// Backend: ambar-ai-backend/routes/report.routes.js → /api/v1/reports
// SUPERADMIN / ADMIN / DIRECTOR / HOD only (/director: DIRECTOR / SUPERADMIN).
const reportApi = createAxiosInstance('reports');

/**
 * @param {'today'|'7d'|'30d'} [range]
 * @param {{ recentLimit?: number, slaLimit?: number }} [extra]
 * @returns {Promise<{ success: boolean, data: any, message: string, status: number|null }>}
 */
export const getDashboardReport = async (range = 'today', extra = {}) => {
  try {
    // extra: { recentLimit?: number, slaLimit?: number } (max 100) – "View all" screens
    const response = await reportApi.get('/dashboard', { params: { range, ...extra } });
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
      message:
        error?.response?.data?.message ||
        error?.message ||
        'Could not load report.',
      status: error?.response?.status ?? null,
    };
  }
};

/**
 * Director overview: stage performance, top customers, people activity,
 * delay reasons, expenses, masters. DIRECTOR / SUPERADMIN only.
 * @param {'today'|'7d'|'30d'} [range]
 */
export const getDirectorReport = async (range = 'today') => {
  try {
    const response = await reportApi.get('/director', { params: { range } });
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
      message: error?.response?.data?.message || error?.message || 'Could not load report.',
      status: error?.response?.status ?? null,
    };
  }
};

/**
 * Fleet Controller dashboard (live, view only): every vehicle's position
 * (at gate / inside / on road / returning / free / maintenance), late list,
 * drivers free / busy, today's gate-in / gate-out / completed.
 */
export const getFleetDashboard = async () => {
  try {
    const response = await reportApi.get('/fleet');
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
      message: error?.response?.data?.message || error?.message || 'Could not load fleet dashboard.',
      status: error?.response?.status ?? null,
    };
  }
};

/* ── Trip reports (Director / Admin) ─────────────────────────
 * Dates: startDate / endDate = YYYY-MM-DD (IST day). Default: current month.
 * Returns the whole body: { success, data, summary, pagination, drivers, ... }
 */
const getReport = async (path, params = {}) => {
  try {
    const response = await reportApi.get(path, { params });
    const body = response?.data || {};
    return { ...body, success: body.success !== false, status: response?.status ?? 200 };
  } catch (error) {
    return {
      success: false,
      data: null,
      message: error?.response?.data?.message || error?.message || 'Could not load report.',
      status: error?.response?.status ?? null,
    };
  }
};

/** Driver expenses: date, driver, vehicle, amount, type, distance, planned / actual time */
export const getExpenseReport = (params = {}) => getReport('/expenses', params);

/** Day × expense type for one month. @param {string} month YYYY-MM, filters { driverId, vehicleId, expenseType, companyId } */
export const getMonthlyExpenseReport = (month, filters = {}) =>
  getReport('/expenses/monthly', { ...(month ? { month } : {}), ...filters });

/** Lists for the report filter dropdowns: { drivers, vehicles, expenseTypes, companies } of { value, label, sub? } */
export const getReportFilters = () => getReport('/filters');

/** Late trips (stage SLA, road time over plan, delay reason) */
export const getDelayedTripsReport = (params = {}) => getReport('/delayed-trips', params);

/** Stage times, on-time %, driver-wise */
export const getTripPerformanceReport = (params = {}) => getReport('/trip-performance', params);

export default {
  getDashboardReport,
  getDirectorReport,
  getExpenseReport,
  getMonthlyExpenseReport,
  getDelayedTripsReport,
  getTripPerformanceReport,
};
