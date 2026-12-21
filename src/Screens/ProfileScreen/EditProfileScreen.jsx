import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';

import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch, useSelector } from 'react-redux';

import colors from '../../themes/colors';
import { INPUT_HEIGHT, INPUT_RADIUS } from '../../themes/metrics';
import { FontFamily } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import { getProfile, updateUserById, uploadImage } from '../../api/auth';
import usePhotoUpload from '../../hooks/usePhotoUpload';

// Profile photo → /upload/uploadImage (not the trips folder).
// Demo logins have no backend: keep the local image instead of uploading
// (a failed upload would block Save and even clear the stored demo token).
const uploadAvatar = async uri => {
  try {
    const token = await AsyncStorage.getItem('authToken');
    if (!token || token.startsWith('dummy_')) return uri;
  } catch (_) {
    return uri;
  }
  const result = await uploadImage({
    uri,
    name: `profile-${Date.now()}.jpg`,
    type: 'image/jpeg',
  });
  return result?.success && result.imageUrl ? result.imageUrl : null;
};
import { setUser } from '../../redux/slice/userSlice';
import { navigateTo } from '../../navigation/navigationRef';
import { getUserAvatarUri } from '../../utils/avatar';

const EditProfileScreen = ({ route, navigation }) => {
  const dispatch = useDispatch();
  const storedUser = useSelector(state => state.user?.user);

  const user = {
    ...(storedUser || {}),
    ...(route?.params?.user || {}),
  };

  const [form, setForm] = useState({
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
  });
  const [photoUri, setPhotoUri] = useState(getUserAvatarUri(user));
  const [photoChanged, setPhotoChanged] = useState(false);
  const [photoModal, setPhotoModal] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [saving, setSaving] = useState(false);
  // Uploads as soon as a new photo is picked; Save waits for it
  const avatar = usePhotoUpload(uploadAvatar);

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const closeEdit = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigateTo('ProfileScreen');
    }
  };

  const handleBack = closeEdit;

  const pickPhoto = async type => {
    setPhotoModal(false);
    try {
      const picker = require('react-native-image-picker');
      const fn =
        type === 'camera' ? picker.launchCamera : picker.launchImageLibrary;

      if (typeof fn !== 'function') {
        Alert.alert('Photo', 'Image picker is not available.');
        return;
      }

      if (type === 'camera') {
        // Manifest declares CAMERA, so request it at runtime before launchCamera
        const { PermissionsAndroid } = require('react-native');
        const granted = await PermissionsAndroid.request('android.permission.CAMERA');
        if (granted !== 'granted') {
          Alert.alert(
            'Camera Permission',
            'Camera permission denied. Please enable it in Settings.',
          );
          return;
        }
      }

      fn(
        {
          mediaType: 'photo',
          quality: 0.7,
          maxWidth: 512,
          maxHeight: 512,
        },
        response => {
          if (response?.didCancel) return;
          if (response?.errorCode) {
            Alert.alert(
              'Photo',
              response.errorMessage || 'Could not select photo.',
            );
            return;
          }
          const uri = response?.assets?.[0]?.uri;
          if (uri) {
            setPhotoUri(uri);
            setPhotoChanged(true);
            avatar.start(uri);
          }
        },
      );
    } catch (error) {
      console.warn('Image picker error:', error?.message);
      Alert.alert('Photo', 'Could not open camera/gallery.');
    }
  };

  const removePhoto = () => {
    setPhotoUri(null);
    setPhotoChanged(true);
    avatar.clear();
    setPhotoModal(false);
  };

  const validateForm = () => {
    if (!form.name.trim()) {
      return 'Please enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (form.phone.replace(/\D/g, '').length < 10) {
      return 'Please enter a valid 10-digit phone number.';
    }
    return null;
  };

  const handleSave = async () => {
    const validationError = validateForm();
    if (validationError) {
      Alert.alert('Check Details', validationError);
      return;
    }

    if (photoChanged && photoUri && avatar.uploading) {
      Alert.alert('Photo Uploading', 'Please wait, the photo is uploading.');
      return;
    }

    setSaving(true);
    try {
      const token = await AsyncStorage.getItem('authToken');
      const isRealAccount = token && !token.startsWith('dummy_');

      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      };

      if (photoChanged) {
        // Real accounts save the uploaded URL (never a local file path)
        if (isRealAccount && photoUri && !avatar.ready) {
          Alert.alert(
            'Photo Not Uploaded',
            'The photo could not be uploaded. Tap Retry or remove the photo.',
          );
          return;
        }
        const photoUrl = photoUri ? (isRealAccount ? avatar.url : photoUri) : null;

        payload.profilePhoto = photoUrl || null;
        payload.avatar = photoUrl;
        payload.profileImage = photoUrl;
      }

      // Sync with server for real accounts; demo logins stay on-device.
      let serverUser = null;
      if (isRealAccount) {
        try {
          // Backend: PATCH /users/:id (user.id = UUID)
          const result = await updateUserById(user.id, payload);
          if (result?.success && result?.user) {
            serverUser = result.user;
            // After update, call the profile API once more — fresh data into Redux
            try {
              const refreshed = await getProfile();
              if (refreshed?.success && refreshed.user) {
                serverUser = refreshed.user;
              }
            } catch (refreshError) {
              console.warn('Profile refresh skipped:', refreshError?.message);
            }
          }
        } catch (apiError) {
          console.warn('Profile sync skipped:', apiError?.message);
        }
      }

      const updatedUser = {
        ...user,
        ...payload,
        ...(serverUser || {}),
      };

      await AsyncStorage.setItem('userData', JSON.stringify(updatedUser));
      dispatch(setUser(updatedUser));

      Alert.alert('Profile Updated', 'Your changes have been saved.', [
        { text: 'OK', onPress: closeEdit },
      ]);
    } catch (error) {
      console.error('Save profile error:', error?.message);
      Alert.alert('Error', 'Could not save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    {
      key: 'name',
      label: 'Full Name',
      icon: 'account-outline',
      placeholder: 'Enter your full name',
      autoCapitalize: 'words',
    },
    {
      key: 'email',
      label: 'Email Address',
      icon: 'email-outline',
      placeholder: 'Enter email address',
      keyboardType: 'email-address',
      autoCapitalize: 'none',
    },
    {
      key: 'phone',
      label: 'Phone Number',
      icon: 'phone-outline',
      placeholder: 'Enter phone number',
      keyboardType: 'phone-pad',
    },
  ];

  return (
    <AppLayout statusBarColor={colors.primary2 || '#0B1F5C'}>
      <View style={styles.screen}>
        <StatusBar
          barStyle="light-content"
          backgroundColor={colors.primary2 || '#0B1F5C'}
        />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={handleBack}
            activeOpacity={0.75}
          >
            <Icon name="arrow-left" size={22} color={colors.white} />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Edit Profile</Text>

          <View style={styles.headerPlaceholder} />
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={styles.content}
            contentContainerStyle={styles.contentContainer}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Profile Photo */}
            <View style={styles.photoCard}>
              <TouchableOpacity
                style={styles.avatarCircle}
                activeOpacity={0.85}
                onPress={() => setPhotoModal(true)}
                accessibilityLabel="Change profile photo"
              >
                {photoUri ? (
                  <Image
                    source={{ uri: photoUri }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <Icon
                    name="account"
                    size={42}
                    color={colors.accent || '#5B2FC9'}
                    style={styles.avatarPlaceholderIcon}
                  />
                )}
                <View style={styles.cameraBadge}>
                  <Icon name="camera" size={14} color={colors.white} />
                </View>
              </TouchableOpacity>

              <View style={styles.photoInfo}>
                <Text style={styles.photoTitle}>Profile Photo</Text>
                <Text style={styles.photoHint}>
                  Tap photo to change using camera or gallery
                </Text>
              </View>
            </View>

            {/* Editable Details */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionAccent} />
                <Text style={styles.sectionTitle}>Personal Information</Text>
              </View>

              {fields.map(field => (
                <View key={field.key} style={styles.formGroup}>
                  <Text style={styles.label}>{field.label}</Text>

                  <View
                    style={[
                      styles.inputWrap,
                      focusedField === field.key && styles.inputWrapFocused,
                    ]}
                  >
                    <Icon
                      name={field.icon}
                      size={19}
                      color={
                        focusedField === field.key
                          ? colors.primary || '#1E9E3A'
                          : colors.textMuted || '#94A3B8'
                      }
                      style={styles.fieldIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder={field.placeholder}
                      placeholderTextColor={
                        colors.placeHolderColor || '#94A3B8'
                      }
                      value={form[field.key]}
                      onChangeText={value => handleChange(field.key, value)}
                      onFocus={() => setFocusedField(field.key)}
                      onBlur={() => setFocusedField(null)}
                      keyboardType={field.keyboardType || 'default'}
                      autoCapitalize={field.autoCapitalize || 'none'}
                      autoCorrect={false}
                    />
                  </View>
                </View>
              ))}
            </View>

            {/* Actions */}
            <TouchableOpacity
              style={[
                styles.saveBtn,
                (saving || avatar.uploading) && styles.saveBtnDisabled,
              ]}
              activeOpacity={0.8}
              onPress={avatar.failed ? avatar.retry : handleSave}
              disabled={saving || avatar.uploading}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Icon
                  name="content-save-outline"
                  size={19}
                  color={colors.white}
                />
              )}
              <Text style={styles.saveText}>
                {saving
                  ? 'Saving...'
                  : avatar.uploading
                  ? 'Uploading photo…'
                  : avatar.failed
                  ? 'Photo failed – tap to Retry'
                  : 'Save Changes'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelBtn}
              activeOpacity={0.75}
              onPress={handleBack}
              disabled={saving}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>

      {/* Photo Options Sheet */}
      <Modal
        visible={photoModal}
        transparent
        animationType="fade"
        onRequestClose={() => setPhotoModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPhotoModal(false)}
        >
          <View
            style={styles.photoSheet}
            onStartShouldSetResponder={() => true}
          >
            <Text style={styles.sheetTitle}>Change Profile Photo</Text>

            <TouchableOpacity
              style={styles.sheetRow}
              activeOpacity={0.75}
              onPress={() => pickPhoto('camera')}
            >
              <Icon name="camera-outline" size={21} color={colors.accent} />
              <Text style={styles.sheetRowText}>Take Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetRow}
              activeOpacity={0.75}
              onPress={() => pickPhoto('gallery')}
            >
              <Icon name="image-outline" size={21} color={colors.primary} />
              <Text style={styles.sheetRowText}>Choose from Gallery</Text>
            </TouchableOpacity>

            {!!photoUri && (
              <TouchableOpacity
                style={styles.sheetRow}
                activeOpacity={0.75}
                onPress={removePhoto}
              >
                <Icon
                  name="trash-can-outline"
                  size={21}
                  color={colors.danger}
                />
                <Text style={[styles.sheetRowText, styles.sheetRemoveText]}>
                  Remove Photo
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.sheetCancel}
              activeOpacity={0.75}
              onPress={() => setPhotoModal(false)}
            >
              <Text style={styles.sheetCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },

  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Header
  header: {
    backgroundColor: colors.primary2 || '#0B1F5C',
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.glass || 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerPlaceholder: {
    width: 36,
    height: 36,
  },

  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: FontFamily?.semiBold || undefined,
    color: colors.white,
  },

  // Content
  content: {
    flex: 1,
  },

  contentContainer: {
    padding: 16,
    paddingBottom: 30,
  },

  // Photo
  photoCard: {
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.neutral?.border || '#E2E8F0',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },

  avatarCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.primaryBg || '#E8E2F7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.accent || '#5B2FC9',
    marginRight: 15,
  },

  avatarImage: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },

  avatarPlaceholderIcon: {
    opacity: 0.85,
  },

  avatarText: {
    fontSize: 25,
    fontWeight: '700',
    color: colors.accent || '#5B2FC9',
  },

  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.accent || '#5B2FC9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.cardColor || '#FFFFFF',
  },

  photoInfo: {
    flex: 1,
  },

  photoTitle: {
    fontSize: 15,
    fontWeight: '700',
    fontFamily: FontFamily?.semiBold || undefined,
    color: colors.TitleColor || '#111A3A',
  },

  photoHint: {
    fontSize: 11,
    color: colors.textSecondary || '#64748B',
    marginTop: 5,
    lineHeight: 16,
  },

  // Form
  section: {
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.neutral?.border || '#E2E8F0',
    padding: 16,
    marginBottom: 16,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },

  sectionAccent: {
    width: 4,
    height: 16,
    borderRadius: 2,
    backgroundColor: colors.primary || '#1E9E3A',
    marginRight: 8,
  },

  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    fontFamily: FontFamily?.semiBold || undefined,
    color: colors.TitleColor || '#111A3A',
  },

  formGroup: {
    marginBottom: 13,
  },

  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.labelColor || '#475569',
    marginBottom: 7,
  },

  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBg || '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.inputBorder || '#CBD5E1',
    borderRadius: INPUT_RADIUS,
    paddingHorizontal: 11,
    // Same height as every other input / dropdown in the app
    minHeight: INPUT_HEIGHT,
  },

  inputWrapFocused: {
    borderColor: colors.primary || '#1E9E3A',
    backgroundColor: colors.cardColorLight || '#F8FAFC',
  },

  fieldIcon: {
    marginRight: 10,
  },

  input: {
    flex: 1,
    fontSize: 13,
    color: colors.TitleColor || '#111A3A',
    paddingVertical: 0,
  },

  // Actions
  saveBtn: {
    backgroundColor: colors.primary || '#1E9E3A',
    borderRadius: 11,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 4,
  },

  saveBtnDisabled: {
    opacity: 0.7,
  },

  saveText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },

  cancelBtn: {
    marginTop: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary || '#64748B',
  },

  // Photo options sheet
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },

  photoSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 18,
    paddingBottom: Platform.OS === 'ios' ? 30 : 18,
  },

  sheetTitle: {
    fontSize: 15,
    fontWeight: '700',
    fontFamily: FontFamily?.semiBold || undefined,
    color: colors.TitleColor || '#111A3A',
    textAlign: 'center',
    marginBottom: 12,
  },

  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 13,
    gap: 14,
  },

  sheetRowText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.TitleColor || '#111A3A',
  },

  sheetRemoveText: {
    color: colors.danger || '#E53935',
  },

  sheetCancel: {
    marginHorizontal: 16,
    marginTop: 8,
    backgroundColor: colors.backgroundSecondary || '#F8FAFC',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },

  sheetCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary || '#64748B',
  },
});

export default EditProfileScreen;
