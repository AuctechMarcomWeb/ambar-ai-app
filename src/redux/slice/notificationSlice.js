import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as api from '../../api/notifications';

const PAGE_SIZE = 20;

const initialState = {
  items: [],
  unreadCount: 0,
  page: 0,
  totalPages: 0,
  loading: false,
  loadingMore: false,
  error: null,
  // In-app top banner for a push received while the app is open
  banner: null,
};

const unwrap = (result, rejectWithValue) =>
  result.success ? result.data : rejectWithValue(result.message);

// Load first page (refresh) or the next page (loadMore)
export const fetchNotifications = createAsyncThunk(
  'notifications/fetch',
  async ({ loadMore = false } = {}, { getState, rejectWithValue }) => {
    const { page } = getState().notifications;
    const nextPage = loadMore ? page + 1 : 1;
    const result = await api.getNotifications({ page: nextPage, limit: PAGE_SIZE });
    return { ...unwrap(result, rejectWithValue), loadMore };
  },
  {
    // Don't stack the same request while one is in flight
    condition: ({ loadMore = false } = {}, { getState }) => {
      const s = getState().notifications;
      if (s.loading || s.loadingMore) return false;
      if (loadMore && s.page >= s.totalPages) return false;
      return true;
    },
  },
);

export const fetchUnreadCount = createAsyncThunk(
  'notifications/unreadCount',
  async (_, { rejectWithValue }) => unwrap(await api.getUnreadCount(), rejectWithValue),
);

export const markNotificationRead = createAsyncThunk(
  'notifications/markRead',
  async (id, { rejectWithValue }) => {
    const result = await api.markNotificationRead(id);
    return result.success ? id : rejectWithValue(result.message);
  },
);

export const markAllNotificationsRead = createAsyncThunk(
  'notifications/markAllRead',
  async (_, { rejectWithValue }) => unwrap(await api.markAllNotificationsRead(), rejectWithValue),
);

export const deleteNotification = createAsyncThunk(
  'notifications/delete',
  async (id, { rejectWithValue }) => {
    const result = await api.deleteNotification(id);
    return result.success ? id : rejectWithValue(result.message);
  },
);

export const deleteAllNotifications = createAsyncThunk(
  'notifications/deleteAll',
  async (_, { rejectWithValue }) => unwrap(await api.deleteAllNotifications(), rejectWithValue),
);

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    resetNotifications: () => initialState,

    // Foreground push: show it in the list right away (server fetch syncs after)
    pushReceived: (state, { payload }) => {
      const id = payload?.id;
      if (id && !state.items.some(n => n.id === id)) {
        state.items.unshift({
          id,
          type: payload.type || 'SYSTEM_ALERT',
          title: payload.title || '',
          message: payload.body || '',
          priority: payload.priority || 'MEDIUM',
          tripId: payload.tripId || null,
          actionUrl: payload.actionUrl || null,
          isRead: false,
          createdAt: new Date().toISOString(),
        });
        state.unreadCount += 1;
      }
      if (payload?.title || payload?.body) {
        state.banner = { ...payload, key: `${id || 'push'}-${Date.now()}` };
      }
    },

    hideBanner: state => {
      state.banner = null;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchNotifications.pending, (state, { meta }) => {
        if (meta.arg?.loadMore) state.loadingMore = true;
        else state.loading = true;
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, { payload }) => {
        const incoming = payload.notifications || [];
        if (payload.loadMore) {
          const seen = new Set(state.items.map(n => n.id));
          state.items.push(...incoming.filter(n => !seen.has(n.id)));
        } else {
          state.items = incoming;
        }
        state.page = payload.page || 1;
        state.totalPages = payload.totalPages || 0;
        state.unreadCount = payload.unreadCount ?? state.unreadCount;
        state.loading = false;
        state.loadingMore = false;
      })
      .addCase(fetchNotifications.rejected, (state, { payload, error }) => {
        state.loading = false;
        state.loadingMore = false;
        state.error = payload || error?.message || null;
      })

      .addCase(fetchUnreadCount.fulfilled, (state, { payload }) => {
        state.unreadCount = payload?.count ?? state.unreadCount;
      })

      // Optimistic read: update UI immediately, roll back if the API fails
      .addCase(markNotificationRead.pending, (state, { meta }) => {
        const n = state.items.find(i => i.id === meta.arg);
        if (n && !n.isRead) {
          n.isRead = true;
          n._optimistic = true;
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      })
      .addCase(markNotificationRead.fulfilled, (state, { payload: id }) => {
        const n = state.items.find(i => i.id === id);
        if (n) delete n._optimistic;
      })
      .addCase(markNotificationRead.rejected, (state, { meta }) => {
        const n = state.items.find(i => i.id === meta.arg);
        if (n?._optimistic) {
          n.isRead = false;
          delete n._optimistic;
          state.unreadCount += 1;
        }
      })

      .addCase(markAllNotificationsRead.fulfilled, state => {
        state.items.forEach(n => {
          n.isRead = true;
        });
        state.unreadCount = 0;
      })

      .addCase(deleteNotification.fulfilled, (state, { payload: id }) => {
        const n = state.items.find(i => i.id === id);
        if (n && !n.isRead) state.unreadCount = Math.max(0, state.unreadCount - 1);
        state.items = state.items.filter(i => i.id !== id);
      })

      .addCase(deleteAllNotifications.fulfilled, state => {
        state.items = [];
        state.unreadCount = 0;
        state.page = 0;
        state.totalPages = 0;
      });
  },
});

export const { resetNotifications, pushReceived, hideBanner } = notificationSlice.actions;
export default notificationSlice.reducer;
