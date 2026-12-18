import AsyncStorage from '@react-native-async-storage/async-storage';

import { clearCachedToken } from '../api/apiConfig';
import { logout } from '../redux/slice/userSlice';
import { resetNotifications } from '../redux/slice/notificationSlice';
import { unregisterDeviceForPush } from './notificationService';

const withTimeout = (promise, ms) =>
  Promise.race([promise, new Promise(resolve => setTimeout(resolve, ms))]);

/**
 * Full logout used by every logout button.
 * Unlinks this phone from push first (needs the auth token), so a logged-out
 * device stops receiving the user's notifications. Never blocks logout for
 * more than a few seconds if the network is down.
 */
export const performLogout = async dispatch => {
  try {
    await withTimeout(unregisterDeviceForPush(), 4000);
  } catch (error) {
    console.log('Push unregister on logout failed:', error?.message);
  }

  // AsyncStorage v3 removed multiRemove → use removeMany.
  // A storage error must never keep the user logged in.
  try {
    await AsyncStorage.removeMany(['authToken', 'userData']);
  } catch (error) {
    console.log('Clearing session storage failed:', error?.message);
    await Promise.allSettled([
      AsyncStorage.removeItem('authToken'),
      AsyncStorage.removeItem('userData'),
    ]);
  }
  clearCachedToken();
  dispatch(resetNotifications());
  dispatch(logout());
};
