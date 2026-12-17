import { apiErrorMessage, createAxiosInstance } from './apiConfig';

// Backend: ambar-ai-backend/routes/notification.routes.js → /api/v1/notifications
const notificationApi = createAxiosInstance('notifications');
// Backend: PATCH /api/v1/auth/fcm-token
const authApi = createAxiosInstance('auth');

const ok = response => ({
  success: response?.data?.success !== false,
  data: response?.data?.data ?? null,
  message: response?.data?.message || '',
});

const fail = error => ({
  success: false,
  data: null,
  status: error?.response?.status ?? null,
  message: apiErrorMessage(error),
});

const call = async request => {
  try {
    return ok(await request());
  } catch (error) {
    return fail(error);
  }
};

/** GET /notifications?page&limit&unreadOnly → { notifications, total, unreadCount, page, totalPages } */
export const getNotifications = ({ page = 1, limit = 20, unreadOnly = false } = {}) =>
  call(() => notificationApi.get('/', { params: { page, limit, unreadOnly } }));

/** GET /notifications/unread-count → { count } */
export const getUnreadCount = () => call(() => notificationApi.get('/unread-count'));

/** PATCH /notifications/:id/read */
export const markNotificationRead = id =>
  call(() => notificationApi.patch(`/${encodeURIComponent(id)}/read`));

/** PATCH /notifications/mark-all-read */
export const markAllNotificationsRead = () =>
  call(() => notificationApi.patch('/mark-all-read'));

/** DELETE /notifications/:id */
export const deleteNotification = id =>
  call(() => notificationApi.delete(`/${encodeURIComponent(id)}`));

/** DELETE /notifications */
export const deleteAllNotifications = () => call(() => notificationApi.delete('/'));

/** PATCH /auth/fcm-token — pass null to unlink this device */
export const saveFcmToken = fcmToken =>
  call(() => authApi.patch('/fcm-token', { fcmToken }));
