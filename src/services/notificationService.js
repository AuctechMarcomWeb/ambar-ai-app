/**
 * Firebase Cloud Messaging (push) helpers.
 *
 * Every function is safe to call even if Firebase is not set up on the device
 * (e.g. iOS without GoogleService-Info.plist): it logs and returns a "not available"
 * result instead of crashing the app.
 */
import {
  getMessaging,
  getToken,
  deleteToken,
  requestPermission,
  hasPermission,
  onMessage,
  onTokenRefresh,
  onNotificationOpenedApp,
  getInitialNotification,
  setBackgroundMessageHandler,
  AuthorizationStatus,
} from '@react-native-firebase/messaging';
import { PermissionsAndroid, Platform, Linking } from 'react-native';

import { saveFcmToken } from '../api/notifications';

const noop = () => {};

const messagingOrNull = () => {
  try {
    return getMessaging();
  } catch (error) {
    console.warn('Firebase messaging unavailable:', error?.message);
    return null;
  }
};

const isAuthorized = status =>
  status === AuthorizationStatus.AUTHORIZED ||
  status === AuthorizationStatus.PROVISIONAL;

// Token last confirmed by the backend, so we don't re-send it on every app open
let lastSyncedToken = null;

/**
 * Ask for notification permission (Android 13+ runtime permission, iOS prompt).
 * @returns {Promise<{ granted: boolean, status: string }>}
 */
export const requestNotificationPermission = async () => {
  try {
    if (Platform.OS === 'android') {
      if (Platform.Version >= 33) {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        );
        return {
          granted: result === PermissionsAndroid.RESULTS.GRANTED,
          status: result,
        };
      }
      return { granted: true, status: 'granted' };
    }

    const messaging = messagingOrNull();
    if (!messaging) return { granted: false, status: 'unavailable' };
    const status = await requestPermission(messaging);
    return { granted: isAuthorized(status), status: String(status) };
  } catch (error) {
    console.log('Notification permission error:', error?.message);
    return { granted: false, status: 'error' };
  }
};

/** @returns {Promise<boolean>} */
export const checkNotificationPermission = async () => {
  try {
    if (Platform.OS === 'android') {
      if (Platform.Version >= 33) {
        return await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        );
      }
      return true;
    }
    const messaging = messagingOrNull();
    return messaging ? isAuthorized(await hasPermission(messaging)) : false;
  } catch (error) {
    console.log('Permission check error:', error?.message);
    return false;
  }
};

export const openNotificationSettings = async () => {
  try {
    await Linking.openSettings();
  } catch (error) {
    console.log('Open settings error:', error?.message);
  }
};

/** @returns {Promise<string|null>} this device's FCM token */
export const getFcmToken = async () => {
  const messaging = messagingOrNull();
  if (!messaging) return null;
  try {
    return (await getToken(messaging)) || null;
  } catch (error) {
    console.log('FCM getToken error:', error?.message);
    return null;
  }
};

const syncToken = async (token, force = false) => {
  if (!token || (!force && token === lastSyncedToken)) return;
  const result = await saveFcmToken(token);
  if (result.success) {
    lastSyncedToken = token;
    console.log('FCM token synced with backend');
  } else {
    console.log('FCM token sync failed:', result.message);
  }
};

/**
 * Call after login (and on every app start while logged in):
 * asks permission, gets the token and saves it on the backend.
 * @returns {Promise<string|null>} token, or null if not available/denied
 */
export const registerDeviceForPush = async ({ force = false } = {}) => {
  const { granted, status } = await requestNotificationPermission();
  if (!granted) {
    console.log('Notifications not enabled:', status);
    return null;
  }
  const token = await getFcmToken();
  console.log('FCM TOKEN:', token);
  await syncToken(token, force);
  return token;
};

/**
 * Re-save this device's token on the backend even if it was sent before.
 * The backend can drop it (dead-token cleanup, another login on this phone),
 * so re-sending when the app comes to the foreground keeps pushes working.
 * Throttled to once a minute.
 */
let lastForcedSyncAt = 0;
export const resyncDeviceForPush = async () => {
  const now = Date.now();
  if (now - lastForcedSyncAt < 60 * 1000) return null;
  lastForcedSyncAt = now;
  if (!(await checkNotificationPermission())) return null;
  const token = await getFcmToken();
  await syncToken(token, true);
  return token;
};

/**
 * Call on logout (before the auth token is cleared).
 * Unlinks the device on the backend and deletes the local FCM token so the
 * next user who logs in on this phone gets a fresh one.
 */
export const unregisterDeviceForPush = async () => {
  lastSyncedToken = null;
  try {
    await saveFcmToken(null);
  } catch (_) {}
  const messaging = messagingOrNull();
  if (!messaging) return;
  try {
    await deleteToken(messaging);
  } catch (error) {
    console.log('FCM deleteToken error:', error?.message);
  }
};

/**
 * Listen while logged in. Returns one function that removes every listener.
 * @param {{ onForegroundMessage?: Function, onOpened?: Function }} handlers
 */
export const subscribeToPush = ({ onForegroundMessage = noop, onOpened = noop } = {}) => {
  const messaging = messagingOrNull();
  if (!messaging) return noop;

  const unsubs = [
    // Push arrived while the app is open (OS does not show it on Android)
    onMessage(messaging, async message => onForegroundMessage(message)),
    // User tapped a push while the app was in background
    onNotificationOpenedApp(messaging, message => onOpened(message)),
    // FCM rotated the token → send the new one to the backend
    onTokenRefresh(messaging, token => {
      console.log('FCM TOKEN (refreshed):', token);
      syncToken(token);
    }),
  ];

  return () => unsubs.forEach(unsub => typeof unsub === 'function' && unsub());
};

/** Push that launched the app from a killed state (tap), if any. */
export const getLaunchNotification = async () => {
  const messaging = messagingOrNull();
  if (!messaging) return null;
  try {
    return await getInitialNotification(messaging);
  } catch (error) {
    console.log('getInitialNotification error:', error?.message);
    return null;
  }
};

/**
 * Must run at the top of index.js, outside React.
 * Pushes with a `notification` block are shown by the OS automatically in
 * background/killed state; this handler only has to exist.
 */
export const registerBackgroundHandler = () => {
  const messaging = messagingOrNull();
  if (!messaging) return;
  setBackgroundMessageHandler(messaging, async () => {});
};
