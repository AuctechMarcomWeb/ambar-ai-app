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

export default { getDashboardReport, getDirectorReport };
