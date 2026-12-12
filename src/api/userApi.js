import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAxiosInstance } from './apiConfig';

const BASE_URL = 'http://192.168.1.6:9004/api/v1';

let _cachedToken = null;

const setCachedToken = (token) => {
  _cachedToken = token;
};

/**
 * Upload vehicle images for driver profile
 * Uploads images with FormData (multipart)
 */
export const uploadVehicleImages = async (vehicleImages) => {
  try {
    if (!_cachedToken) {
      _cachedToken = await AsyncStorage.getItem('authToken');
    }

    const formData = new FormData();

    // Add multiple images
    if (Array.isArray(vehicleImages)) {
      vehicleImages.forEach((image, index) => {
        if (image.uri) {
          formData.append('vehicleImages', {
            uri: image.uri,
            type: image.type || 'image/jpeg',
            name: image.name || `vehicle-${index}-${Date.now()}.jpg`,
          });
        }
      });
    }

    const response = await axios.post(
      `${BASE_URL}/users/upload-vehicle-images`,
      formData,
      {
        headers: {
          Authorization: `Bearer ${_cachedToken}`,
          'Content-Type': 'multipart/form-data',
        },
        timeout: 30000,
      }
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

/**
 * Update user profile
 */
export const updateUserProfile = async (userId, profileData) => {
  try {
    const api = createAxiosInstance('users');
    const response = await api.patch(`/${userId}`, profileData);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

/**
 * Get user by ID
 */
export const getUserById = async (userId) => {
  try {
    const api = createAxiosInstance('users');
    const response = await api.get(`/${userId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

/**
 * Get user by user ID
 */
export const getUserByUserId = async (userId) => {
  try {
    const api = createAxiosInstance('users');
    const response = await api.get(`/by-user-id/${userId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

/**
 * Update user status
 */
export const updateUserStatus = async (userId, status) => {
  try {
    const api = createAxiosInstance('users');
    const response = await api.patch(`/${userId}/status`, { status });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};
