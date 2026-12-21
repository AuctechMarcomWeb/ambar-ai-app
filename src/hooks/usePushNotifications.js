import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';

import {
  getLaunchNotification,
  registerDeviceForPush,
  resyncDeviceForPush,
  subscribeToPush,
} from '../services/notificationService';
import {
  fetchNotifications,
  fetchUnreadCount,
  markNotificationRead,
  pushReceived,
  resetNotifications,
} from '../redux/slice/notificationSlice';
import { navigationRef } from '../navigation/navigationRef';
import { getPrimaryRole } from '../config/roles';
import { ROLE, normalizeRole } from '../utils/workflow';

// Pushes already handled (getInitialNotification returns the same one again
// if the hook re-mounts, e.g. logout → login in the same session)
const handledMessageIds = new Set();

// Navigation may not be mounted yet when the app is opened from a push
const navigateWhenReady = (name, params, attempts = 20) => {
  if (navigationRef.isReady()) {
    try {
      navigationRef.navigate(name, params);
    } catch (error) {
      console.warn(`Navigate to ${name} failed:`, error?.message);
    }
    return;
  }
  if (attempts > 0) {
    setTimeout(() => navigateWhenReady(name, params, attempts - 1), 250);
  }
};

/**
 * Keeps push notifications in sync while the user is logged in:
 *  - registers this device's FCM token with the backend (and on token refresh)
 *  - foreground push → top in-app banner + adds it to the list, then syncs with server
 *  - tap on a push → marks it read and opens the Notifications screen
 *  - app returns to foreground → refreshes the unread badge
 */
const usePushNotifications = isAuthenticated => {
  const dispatch = useDispatch();
  // Driver: a trip push opens that trip's timeline (others → Notifications)
  const isDriver = useSelector(
    s =>
      normalizeRole(getPrimaryRole(s.user?.user || s.user?.profile)) ===
      ROLE.DRIVER,
  );
  const isDriverRef = useRef(isDriver);
  isDriverRef.current = isDriver;

  useEffect(() => {
    if (!isAuthenticated) {
      dispatch(resetNotifications());
      return undefined;
    }

    let active = true;

    const openFromPush = message => {
      if (!active || !message) return;
      const key = message.messageId || message.data?.notificationId;
      if (key) {
        if (handledMessageIds.has(key)) return;
        handledMessageIds.add(key);
      }
      const id = message.data?.notificationId;
      if (id) dispatch(markNotificationRead(id));
      dispatch(fetchNotifications());
      const tripId = message.data?.tripId;
      if (isDriverRef.current && tripId) {
        navigateWhenReady('DriverTripTimeline', { tripId });
      } else {
        navigateWhenReady('Notifications');
      }
    };

    const onForegroundMessage = message => {
      if (!active) return;
      const data = message?.data || {};
      // Top banner + instant entry in the Notifications list
      dispatch(
        pushReceived({
          id: data.notificationId || null,
          type: data.type,
          priority: data.priority,
          tripId: data.tripId || null,
          actionUrl: data.actionUrl || null,
          title: message?.notification?.title || '',
          body: message?.notification?.body || '',
        }),
      );
      // Then sync with the server (source of truth)
      dispatch(fetchUnreadCount());
      dispatch(fetchNotifications());
    };

    registerDeviceForPush().catch(error =>
      console.log('Push registration error:', error?.message),
    );
    dispatch(fetchUnreadCount());

    const unsubscribePush = subscribeToPush({
      onForegroundMessage,
      onOpened: openFromPush,
    });

    getLaunchNotification().then(openFromPush);

    const appStateSub = AppState.addEventListener('change', state => {
      if (state !== 'active') return;
      dispatch(fetchUnreadCount());
      // Backend may have dropped this phone's token → save it again
      resyncDeviceForPush().catch(error =>
        console.log('Push re-sync error:', error?.message),
      );
    });

    return () => {
      active = false;
      unsubscribePush();
      appStateSub.remove();
    };
  }, [isAuthenticated, dispatch]);
};

export default usePushNotifications;
