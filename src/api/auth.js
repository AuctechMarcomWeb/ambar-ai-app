import axios from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAxiosInstance, setCachedToken } from './apiConfig';
import { getPrimaryRole } from '../config/roles';
import { getMenuForRole } from '../config/menuConfig';

const authApi = createAxiosInstance('auth');
const userApi = createAxiosInstance('users');

/**
 * Login with userId and password
 * Returns: { success, token, user, message }
 */
export const loginWithPassword = async (userId, password) => {
  try {
    const response = await authApi.post('/loginWithPassword', {
      userId,
      password,
    });

    if (response.data.success && response.data.data) {
      const data = response.data.data;
      const token = data.authToken || data.token;

      // Cache token for subsequent requests
      setCachedToken(token);

      return {
        success: true,
        token: token,
        user: data.user || data,
        role: data.user ? getPrimaryRole(data.user) : getPrimaryRole(data),
        permissions: (data.user || data).permissions || [],
        message: response.data.message,
      };
    }
    return { success: false, message: response.data.message };
  } catch (error) {
    console.error('Login error:', error);
    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

/**
 * Send login OTP
 * @param {string} identifier - userId, email or phone number
 * Returns: { success, challengeId, message }
 */
export const sendLoginOtp = async identifier => {
  try {
    const response = await authApi.post('/login/otp/send', { identifier });
    if (response.data.success) {
      return {
        success: true,
        challengeId: response.data.data?.challengeId,
        otp: response.data.data?.otp,
        message: response.data.message,
      };
    }
    return { success: false, message: response.data.message };
  } catch (error) {
    console.error('Send OTP error:', error);
    return {
      success: false,
      message: error.response?.data?.message || error.message || 'Could not send OTP.',
    };
  }
};

/**
 * Resend login OTP
 * @param {string} challengeId
 * Returns: { success, challengeId, message }
 */
export const resendLoginOtp = async challengeId => {
  try {
    const response = await authApi.post('/login/otp/resend', { challengeId });
    if (response.data.success) {
      return {
        success: true,
        challengeId: response.data.data?.challengeId,
        otp: response.data.data?.otp,
        message: response.data.message,
      };
    }
    return { success: false, message: response.data.message };
  } catch (error) {
    console.error('Resend OTP error:', error);
    return {
      success: false,
      message: error.response?.data?.message || error.message || 'Could not resend OTP.',
    };
  }
};

/**
 * Verify login OTP and complete sign-in
 * @param {string} challengeId
 * @param {string} otp - 6 digit OTP
 * @param {string} fcmToken - optional push token
 * Returns: { success, token, user, message }
 */
export const verifyLoginOtp = async (challengeId, otp, fcmToken) => {
  try {
    const response = await authApi.post('/login/otp/verify', { challengeId, otp, fcmToken });
    if (response.data.success && response.data.data) {
      const data = response.data.data;
      const userData = data.user || data;
      const token = data.token || data.authToken;
      setCachedToken(token);
      return {
        success: true,
        token: token,
        user: userData,
        role: getPrimaryRole(userData),
        permissions: userData.permissions || [],
        message: response.data.message,
      };
    }
    return { success: false, message: response.data.message };
  } catch (error) {
    console.error('Verify OTP error:', error);
    return {
      success: false,
      message: error.response?.data?.message || error.message || 'Invalid OTP.',
    };
  }
};

/**
 * Get user profile with permissions
 * Returns: { success, user, permissions, role, message }
 */
export const getProfile = async () => {
  try {
    // authApi will automatically use cached token from interceptor
    const response = await authApi.get('/profile');

    // Backend /profile -> data = user object (kabhi-kabhi { user } bhi)
    const payload = response.data.data;
    const userData = payload?.user || payload;

    if (response.data.success && userData) {
      const permissions = userData.permissions || [];
      const role = getPrimaryRole(userData);

      console.log('✅ Profile API Response:');
      console.log('   - User:', userData.name);
      console.log('   - Roles:', userData.roles);
      console.log('   - Primary Role:', role);
      console.log('   - Total Permissions:', permissions.length);

      return {
        success: true,
        user: userData,
        permissions: permissions,
        role,
        roles: userData.roles || [role].filter(Boolean),
        // Role ke hisaab se menu access (backend permissions nahi bhejta)
        menus: getMenuForRole(role),
        message: response.data.message,
      };
    }

    console.warn('Profile API error:', response.data.message);
    return {
      success: false,
      message: response.data.message || 'Failed to fetch profile',
    };
  } catch (error) {
    console.error('Profile error:', error.message);
    console.error('Profile error response:', error.response?.data);
    return {
      success: false,
      message:
        error.response?.data?.message || error.message || 'Network error',
    };
  }
};

/**
 * Logout
 * Returns: { success, message }
 */
export const logout = async () => {
  try {
    const response = await authApi.post('/logout');
    return {
      success: true,
      message: response.data.message,
    };
  } catch (error) {
    console.error('Logout error:', error);
    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

// Backend PATCH /users/:id sirf ye fields leta hai (updateUserSchema).
// Baaki fields (avatar etc.) yahin hata do, warna validation fail hoga.
const EDITABLE_FIELDS = ['name', 'phone', 'email', 'gender', 'roles', 'status'];
const sanitizeUserPayload = data => {
  const payload = {};
  EDITABLE_FIELDS.forEach(key => {
    if (data?.[key] !== undefined) payload[key] = data[key];
  });
  if (payload.phone) {
    payload.phone = String(payload.phone).replace(/[^\d+]/g, '');
  }
  if (payload.email) payload.email = String(payload.email).trim().toLowerCase();
  if (payload.name) payload.name = String(payload.name).trim();
  return payload;
};

/**
 * Update user — backend: PATCH /api/v1/users/:id (UUID)
 * @param {string} id - User UUID (user.id)
 * @param {object} userData - { name, phone, email, gender, roles, status }
 * Returns: { success, user, message }
 */
export const updateUserById = async (id, userData) => {
  try {
    const targetId = id || userData?.id;
    if (!targetId) {
      return { success: false, message: 'User id missing hai — pehle login/profile load karo.' };
    }
    const response = await userApi.patch(
      `/${targetId}`,
      sanitizeUserPayload(userData),
    );

    if (response.data.success) {
      return {
        success: true,
        user: response.data.data,
        role: getPrimaryRole(response.data.data),
        message: response.data.message,
      };
    }
    return { success: false, message: response.data.message };
  } catch (error) {
    console.error('Update user error:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || error.message || 'Update failed',
    };
  }
};

/**
 * Update own profile — stored user ka UUID nikaal ke PATCH /users/:id call karta hai.
 * Returns: { success, user, message }
 */
export const updateProfile = async userData => {
  try {
    let userId = userData?.id;
    if (!userId) {
      const saved = await AsyncStorage.getItem('userData');
      userId = saved ? JSON.parse(saved)?.id : null;
    }
    return await updateUserById(userId, userData);
  } catch (error) {
    console.error('Update profile error:', error);
    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

/**
 * Update Password
 * @param {string} userId - User ID
 * @param {string} currentPassword - Current password
 * @param {string} newPassword - New password
 * Returns: { success, message }
 */
export const updatePassword = async (userId, currentPassword, newPassword) => {
  try {
    const response = await authApi.post('/updatePassword', {
      userId,
      currentPassword,
      newPassword,
    });

    if (response.data.success) {
      return {
        success: true,
        message: response.data.message || 'Password updated successfully',
      };
    }
    return { success: false, message: response.data.message };
  } catch (error) {
    console.error('Update password error:', error);
    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

/**
 * Create Password (for users without password)
 * @param {string} userId - User ID
 * @param {string} password - New password
 * Returns: { success, message }
 */
export const createPassword = async (userId, password) => {
  try {
    const response = await authApi.post('/createPassword', {
      userId,
      password,
    });

    if (response.data.success) {
      return {
        success: true,
        message: response.data.message || 'Password created successfully',
      };
    }
    return { success: false, message: response.data.message };
  } catch (error) {
    console.error('Create password error:', error);
    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

/**
 * Upload Image to Cloudinary
 * @param {object} file - File object with uri, type, name
 * Returns: { success, imageUrl, message }
 */
export const uploadImage = async file => {
  try {
    // For React Native, we need to be careful with FormData
    const formData = new FormData();

    // Append file with proper structure for React Native
    formData.append('file', {
      uri: file.uri,
      type: file.type || 'image/jpeg',
      name: file.name || `image-${Date.now()}.jpg`,
    });

    console.log('📤 Starting upload:', {
      name: file.name,
      type: file.type,
      uri: file.uri.substring(0, 50) + '...',
    });

    // Create a special instance for upload
    const uploadInstance = axios.create({
      baseURL:
        Platform.OS === 'android'
          ? 'http://10.0.2.2:9001/api/v1'
          : 'http://192.168.1.6:9001/api/v1',
      timeout: 30000,
    });

    // Add auth token to upload request
    uploadInstance.interceptors.request.use(
      async config => {
        try {
          const token = await AsyncStorage.getItem('authToken');
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        } catch (err) {
          console.log('Token fetch error:', err);
        }
        return config;
      },
      error => Promise.reject(error),
    );

    // Don't manually set Content-Type for FormData - let axios handle it
    const response = await uploadInstance.post('/upload/uploadImage', formData);

    console.log('📤 Upload response:', response.data);

    if (response.data.success && response.data.data?.imageUrl) {
      return {
        success: true,
        imageUrl: response.data.data.imageUrl,
        message: response.data.message || 'Image uploaded successfully',
      };
    }
    return {
      success: false,
      message: response.data.message || 'Upload failed',
    };
  } catch (error) {
    console.error('❌ Upload error - Message:', error.message);
    if (error.response) {
      console.error('   Response data:', error.response.data);
      console.error('   Response status:', error.response.status);
    } else if (error.request) {
      console.error('   No response received - Network error');
      console.error('   Request URL:', error.config?.url);
      console.error('   Request method:', error.config?.method);
    }

    return {
      success: false,
      message:
        error.response?.data?.message || error.message || 'Upload failed',
    };
  }
};
