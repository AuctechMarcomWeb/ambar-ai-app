import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// const BASE_URL = 'https://ambar-ai-backend.onrender.com/api/v1';
// const BASE_URL = 'http://4axbx2e2qhbdzqt6suih5yea.185.185.126.205.sslip.io/api/v1';
export const BASE_URL = 'http://192.168.1.25:9004/api/v1';

// const BASE_URL = 'https://amberapis.auctech.in/api/v1';
let _cachedToken = null;

export const setCachedToken = token => {
  _cachedToken = token;
};

export const clearCachedToken = () => {
  _cachedToken = null;
};

// Pre-warm token on app start (call this in App.js)
export const preloadToken = async () => {
  try {
    const token = await AsyncStorage.getItem('authToken');
    _cachedToken = token;
  } catch (_) {}
};

export const createAxiosInstance = (endpoint = '', options = {}) => {
  const instance = axios.create({
    baseURL: `${BASE_URL}/${endpoint}`,
    timeout: 15000,
    headers: options.skipDefaultContentType
      ? {}
      : {
          'Content-Type': 'application/json',
        },
  });

  // Attach token
  instance.interceptors.request.use(
    async config => {
      try {
        if (!_cachedToken) {
          _cachedToken = await AsyncStorage.getItem('authToken');
        }
        if (_cachedToken) {
          config.headers.Authorization = `Bearer ${_cachedToken}`;
        }
      } catch (err) {
        console.log('Token fetch error:', err);
      }
      return config;
    },
    error => Promise.reject(error),
  );

  // Handle 401
  instance.interceptors.response.use(
    response => response,
    async error => {
      if (error.response?.status === 401) {
        clearCachedToken();
        await AsyncStorage.removeItem('authToken');
        await AsyncStorage.removeItem('userData');
      }
      return Promise.reject(error);
    },
  );

  return instance;
};

/**
 * Readable API error text. For 422 validation errors it shows the field
 * messages (e.g. "Gate-in photo required") instead of only "Validation failed."
 */
export const apiErrorMessage = error => {
  const body = error?.response?.data;
  const fieldErrors = Array.isArray(body?.errors)
    ? body.errors.map(e => e?.message).filter(Boolean)
    : [];
  if (fieldErrors.length) return [...new Set(fieldErrors)].join('\n');
  return (
    body?.message || error?.message || 'Something went wrong. Please try again.'
  );
};

