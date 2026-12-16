import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
} from 'react-native';

import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';

import colors from '../../themes/colors';
import { FontFamily } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import { logout } from '../../redux/slice/userSlice';
import { clearCachedToken } from '../../api/apiConfig';
import { ROLE_LABELS, getPrimaryRole } from '../../config/roles';
import { homeRouteFor } from '../../utils/workflow';
import { navigateTo } from '../../navigation/navigationRef';
import { getUserAvatarUri } from '../../utils/avatar';

// Profile API sends some fields as objects (department, facility...).
// Extract a readable string before rendering them in Text.
const toDisplayText = value => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value).trim();
  }
  if (typeof value === 'object') {
    const keys = [
      'name',
      'departmentName',
      'facilityName',
      'designationName',
      'shiftName',
      'title',
      'label',
      'code',
      'departmentCode',
    ];
    for (const key of keys) {
      const candidate = value[key];
      if (typeof candidate === 'string' && candidate.trim()) {
        return candidate.trim();
      }
    }
  }
  return '';
};

const ProfileScreen = ({ route }) => {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const storedUser = useSelector(state => state.user?.user);

  // Profile API is not called repeatedly here — data comes from Redux/cache.
  // The API is called once on login/app start (RootNavigation bootstrap),
  // and again after an update when EditProfile saves.
  // Redux user is the live source of truth; route params only seed it.
  const source = {
    ...(route?.params?.user || {}),
    ...(storedUser || {}),
  };

  const user = {
    name: source.name || 'User',
    // Backend sends user.roles[] as an array — show the primary role's label
    role: ROLE_LABELS[getPrimaryRole(source)] || source.role || 'Team Member',
    employeeId:
      source.employeeId || source.userId || source.id || 'Not Available',
    email: source.email || 'Not Available',
    phone: source.phone || 'Not Available',
    department: toDisplayText(source.department) || 'Not Available',
    facility: toDisplayText(source.facility) || 'Not Available',
    shift: toDisplayText(source.shift) || 'Not Available',
    // Backend sends `profilePhoto`; invalid/garbage values are ignored.
    avatar: getUserAvatarUri(source),
  };

  const avatarUri = user.avatar || null;

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate(homeRouteFor(storedUser));
    }
  };

  const handleEditProfile = () => {
    const userToEdit = { ...user };
    try {
      // Local stack navigate + root ref, so the route resolves in nested navigators too.
      navigation?.navigate?.('EditProfile', { user: userToEdit });
      navigateTo('EditProfile', { user: userToEdit });
    } catch (error) {
      console.warn('Edit profile navigation error:', error?.message);
      Alert.alert('Error', 'Could not open the edit profile screen.');
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.removeItem('authToken');
              await AsyncStorage.removeItem('userData');
              clearCachedToken();
              dispatch(logout());
            } catch (error) {
              console.error('Logout error:', error?.message);
              Alert.alert('Error', 'Could not log out. Please try again.');
            }
          },
        },
      ],
    );
  };

  const infoRows = [
    {
      icon: 'badge-account-outline',
      label: 'Employee ID',
      value: user.employeeId,
    },
    {
      icon: 'email-outline',
      label: 'Email Address',
      value: user.email,
    },
    {
      icon: 'phone-outline',
      label: 'Phone Number',
      value: user.phone,
    },
    {
      icon: 'briefcase-outline',
      label: 'Department',
      value: user.department,
    },
    {
      icon: 'factory',
      label: 'Facility / Hub',
      value: user.facility,
    },
    {
      icon: 'clock-outline',
      label: 'Shift Timing',
      value: user.shift,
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

          <Text style={styles.headerTitle}>My Profile</Text>

          <View style={styles.headerPlaceholder} />
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* Profile Card */}
          <View style={styles.profileCard}>
            {/* Profile Image */}
            <View style={styles.avatarWrap}>
              <View style={styles.avatarCircle}>
                {avatarUri ? (
                  <Image
                    source={{ uri: avatarUri }}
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
              </View>
              <TouchableOpacity
                style={styles.avatarEdit}
                activeOpacity={0.8}
                onPress={handleEditProfile}
                accessibilityLabel="Edit profile"
              >
                <Icon name="pencil" size={12} color={colors.white} />
              </TouchableOpacity>
            </View>

            {/* User Information */}
            <View style={styles.profileInfo}>
              <Text style={styles.userName} numberOfLines={1}>
                {user.name}
              </Text>

              <Text style={styles.userRole} numberOfLines={1}>
                {user.role}
              </Text>

              <TouchableOpacity
                style={styles.editButton}
                activeOpacity={0.75}
                onPress={handleEditProfile}
              >
                <Icon
                  name="pencil-outline"
                  size={15}
                  color={colors.primary || '#1E9E3A'}
                />
                <Text style={styles.editText}>Edit Profile</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Account Details */}
          <View style={styles.detailsSection}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionAccent} />
              <Text style={styles.sectionTitle}>Account & Work Details</Text>
            </View>

            {infoRows.map((row, index) => (
              <View
                key={row.label}
                style={[
                  styles.infoRow,
                  index !== infoRows.length - 1 && styles.rowDivider,
                ]}
              >
                <View style={styles.iconBadge}>
                  <Icon
                    name={row.icon}
                    size={19}
                    color={colors.primary || '#1E9E3A'}
                  />
                </View>

                <View style={styles.infoTextWrap}>
                  <Text style={styles.infoLabel}>{row.label}</Text>

                  <Text style={styles.infoValue}>
                    {row.value || 'Not Available'}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* Logout */}
          <TouchableOpacity
            style={styles.logoutBtn}
            activeOpacity={0.8}
            onPress={handleLogout}
          >
            <Icon name="logout" size={19} color={colors.danger || '#E53935'} />

            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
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

  // Profile Card
  profileCard: {
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.neutral?.border || '#E2E8F0',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },

  avatarWrap: {
    marginRight: 15,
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
  },

  avatarEdit: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: colors.accent || '#5B2FC9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.cardColor || '#FFFFFF',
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

  profileInfo: {
    flex: 1,
    justifyContent: 'center',
  },

  userName: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: FontFamily?.bold || undefined,
    color: colors.TitleColor || '#111A3A',
  },

  userRole: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary || '#64748B',
    marginTop: 5,
  },

  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight || '#E6F6E8',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 7,
    marginTop: 10,
    gap: 5,
  },

  editText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary || '#1E9E3A',
  },

  // Details
  detailsSection: {
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.neutral?.border || '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 15,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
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

  infoRow: {
    minHeight: 62,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
  },

  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral?.border || '#E2E8F0',
  },

  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: colors.primaryLight || '#E6F6E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  infoTextWrap: {
    flex: 1,
  },

  infoLabel: {
    fontSize: 11,
    color: colors.textSecondary || '#64748B',
    marginBottom: 3,
  },

  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.TitleColor || '#111A3A',
  },

  // Logout
  logoutBtn: {
    marginTop: 24,
    backgroundColor: colors.dangerBg || '#FDECEC',
    borderWidth: 1,
    borderColor: colors.danger || '#E53935',
    borderRadius: 11,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  logoutText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.danger || '#E53935',
  },
});

export default ProfileScreen;
