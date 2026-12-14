import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAxiosInstance, setCachedToken } from './apiConfig';

import { getPrimaryRole } from '../config/roles';
import { getMenuForRole } from '../config/menuConfig';

// ==========================================
// COMMON API INSTANCES
// ==========================================

const authApi = createAxiosInstance('auth');
const userApi = createAxiosInstance('users');
const uploadApi = createAxiosInstance('upload', { skipDefaultContentType: true });

// ==========================================
// LOGIN WITH PASSWORD
// ==========================================

export const loginWithPassword = async (userId, password) => {
  try {
    const response = await authApi.post('/loginWithPassword', {
      userId,
      password,
    });

    if (response.data.success && response.data.data) {
      const data = response.data.data;
      const userData = data.user || data;
      const token = data.authToken || data.token;

      if (token) {
        setCachedToken(token);
      }

      return {
        success: true,
        token,
        user: userData,
        role: getPrimaryRole(userData),
        permissions: userData.permissions || [],
        message: response.data.message,
      };
    }

    return {
      success: false,
      message: response.data.message,
    };
  } catch (error) {
    console.error('Login error:', error.response?.data || error.message);

    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

// ==========================================
// SEND LOGIN OTP
// ==========================================

export const sendLoginOtp = async identifier => {
  try {
    const response = await authApi.post('/login/otp/send', {
      identifier,
    });

    if (response.data.success) {
      return {
        success: true,
        challengeId: response.data.data?.challengeId,
        // TEMPORARY (dev): backend returns the raw OTP so we can show it on
        // the OTP screen instead of reading the email/SMS.
        otp: response.data.data?.otp,
        message: response.data.message,
      };
    }

    return {
      success: false,
      message: response.data.message,
    };
  } catch (error) {
    console.error('Send OTP error:', error.response?.data || error.message);

    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

// ==========================================
// RESEND LOGIN OTP
// ==========================================

export const resendLoginOtp = async challengeId => {
  try {
    const response = await authApi.post('/login/otp/resend', {
      challengeId,
    });

    if (response.data.success) {
      return {
        success: true,
        challengeId: response.data.data?.challengeId,
        otp: response.data.data?.otp,
        message: response.data.message,
      };
    }

    return {
      success: false,
      message: response.data.message,
    };
  } catch (error) {
    console.error('Resend OTP error:', error.response?.data || error.message);

    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

// ==========================================
// VERIFY LOGIN OTP
// ==========================================

export const verifyLoginOtp = async (challengeId, otp, fcmToken) => {
  try {
    const response = await authApi.post('/login/otp/verify', {
      challengeId,
      otp,
      fcmToken,
    });

    if (response.data.success && response.data.data) {
      const data = response.data.data;
      const userData = data.user || data;
      const token = data.token || data.authToken;

      if (token) {
        setCachedToken(token);
      }

      return {
        success: true,
        token,
        user: userData,
        role: getPrimaryRole(userData),
        permissions: userData.permissions || [],
        message: response.data.message,
      };
    }

    return {
      success: false,
      message: response.data.message,
    };
  } catch (error) {
    console.error('Verify OTP error:', error.response?.data || error.message);

    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

// ==========================================
// GET USER PROFILE
// ==========================================

export const getProfile = async () => {
  try {
    const response = await authApi.get('/profile');

    const payload = response.data.data;
    const userData = payload?.user || payload;

    if (response.data.success && userData) {
      const permissions = userData.permissions || [];
      const role = getPrimaryRole(userData);

      console.log('Profile loaded:', {
        user: userData.name,
        roles: userData.roles,
        primaryRole: role,
        permissions: permissions.length,
      });

      return {
        success: true,
        user: userData,
        permissions,
        role,
        roles: userData.roles || [role].filter(Boolean),
        menus: getMenuForRole(role),
        message: response.data.message,
      };
    }

    return {
      success: false,
      message: response.data.message || 'Failed to fetch profile',
    };
  } catch (error) {
    console.error('Profile error:', error.response?.data || error.message);

    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

// ==========================================
// LOGOUT
// ==========================================

export const logout = async () => {
  try {
    const response = await authApi.post('/logout');

    return {
      success: true,
      message: response.data.message,
    };
  } catch (error) {
    console.error('Logout error:', error.response?.data || error.message);

    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

// ==========================================
// UPDATE USER
// ==========================================

const EDITABLE_FIELDS = [
  'name',
  'phone',
  'email',
  'gender',
  'roles',
  'status',
  'profilePhoto',
];

const sanitizeUserPayload = data => {
  const payload = {};

  EDITABLE_FIELDS.forEach(key => {
    if (data?.[key] !== undefined) {
      payload[key] = data[key];
    }
  });

  if (payload.phone) {
    payload.phone = String(payload.phone).replace(/[^\d+]/g, '');
  }

  if (payload.email) {
    payload.email = String(payload.email).trim().toLowerCase();
  }

  if (payload.name) {
    payload.name = String(payload.name).trim();
  }

  return payload;
};

export const updateUserById = async (id, userData) => {
  try {
    const targetId = id || userData?.id;

    if (!targetId) {
      return {
        success: false,
        message: 'User ID missing',
      };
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

    return {
      success: false,
      message: response.data.message,
    };
  } catch (error) {
    console.error('Update user error:', error.response?.data || error.message);

    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

// ==========================================
// UPDATE OWN PROFILE
// ==========================================

export const updateProfile = async userData => {
  try {
    let userId = userData?.id;

    if (!userId) {
      const saved = await AsyncStorage.getItem('userData');
      userId = saved ? JSON.parse(saved)?.id : null;
    }

    return await updateUserById(userId, userData);
  } catch (error) {
    console.error('Update profile error:', error.message);

    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

// ==========================================
// UPDATE PASSWORD
// ==========================================

export const updatePassword = async (userId, currentPassword, newPassword) => {
  try {
    const response = await authApi.post('/updatePassword', {
      userId,
      currentPassword,
      newPassword,
    });

    return {
      success: !!response.data.success,
      message: response.data.message,
    };
  } catch (error) {
    console.error(
      'Update password error:',
      error.response?.data || error.message,
    );

    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

// ==========================================
// CREATE PASSWORD
// ==========================================

export const createPassword = async (userId, password) => {
  try {
    const response = await authApi.post('/createPassword', {
      userId,
      password,
    });

    return {
      success: !!response.data.success,
      message: response.data.message,
    };
  } catch (error) {
    console.error(
      'Create password error:',
      error.response?.data || error.message,
    );

    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

// ==========================================
// COMMON FILE UPLOAD FUNCTION
// ==========================================

const uploadFile = async (file, fieldName, endpoint, extraData = {}) => {
  try {
    if (!file?.uri) {
      return {
        success: false,
        message: 'File URI is missing',
      };
    }

    const formData = new FormData();

    formData.append(fieldName, {
      uri: file.uri,
      type: file.type || 'application/octet-stream',
      name: file.name || `upload-${Date.now()}`,
    });

    Object.entries(extraData).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, String(value));
      }
    });

    console.log(`Uploading ${fieldName}:`, file.name || file.uri);

    const response = await uploadApi.post(endpoint, formData, {
      timeout: 120000,
      headers: {
        Accept: 'application/json',
      },
    });

    console.log('Upload response:', response.data);

    if (response.data.success) {
      return {
        success: true,
        data: response.data.data,
        imageUrl:
          response.data.data?.imageUrl ||
          response.data.data?.secure_url ||
          response.data.data?.url ||
          null,
        publicId: response.data.data?.publicId || null,
        message: response.data.message || 'Upload successful',
      };
    }

    return {
      success: false,
      message: response.data.message || 'Upload failed',
    };
  } catch (error) {
    console.error(
      `Upload error (${endpoint}):`,
      error.response?.data || error.message,
    );

    return {
      success: false,
      message:
        error.response?.data?.message || error.message || 'File upload failed',
    };
  }
};

// ==========================================
// UPLOAD IMAGE
// POST /api/v1/upload/uploadImage
// FIELD: image
// ==========================================

export const uploadImage = async file => {
  return uploadFile(file, 'image', '/uploadImage');
};

// ==========================================
// UPLOAD DOCUMENT
// POST /api/v1/upload/uploadDocument
// FIELD: document
// ==========================================

export const uploadDocument = async file => {
  return uploadFile(file, 'document', '/uploadDocument');
};

// ==========================================
// UPLOAD VIDEO
// POST /api/v1/upload/uploadVideo
// FIELD: video
// ==========================================

export const uploadVideo = async file => {
  return uploadFile(file, 'video', '/uploadVideo');
};

// ==========================================
// UPLOAD PHOTO
// POST /api/v1/upload/uploadPhoto
// FIELD: photo
// ==========================================

export const uploadPhoto = async (file, folder = 'trips') => {
  return uploadFile(file, 'photo', '/uploadPhoto', {
    folder,
  });
};

// ==========================================
// DELETE CLOUDINARY FILE
// DELETE /api/v1/upload/:publicId
// ==========================================

export const deleteUploadedFile = async publicId => {
  try {
    if (!publicId) {
      return {
        success: false,
        message: 'Public ID is required',
      };
    }

    const response = await uploadApi.delete(`/${encodeURIComponent(publicId)}`);

    return {
      success: !!response.data.success,
      data: response.data.data,
      message: response.data.message || 'Delete successful',
    };
  } catch (error) {
    console.error('Delete file error:', error.response?.data || error.message);

    return {
      success: false,
      message:
        error.response?.data?.message || error.message || 'Delete failed',
    };
  }
};
