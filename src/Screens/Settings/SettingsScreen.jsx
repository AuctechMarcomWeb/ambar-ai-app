import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useDispatch } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { FontFamily, FontSize } from '../../themes/typography';
import colors from '../../themes/colors';
import AppLayout from '../../components/AppLayout/AppLayout';
import BackHeader from '../../components/BackHeader/BackHeader';
import { logout } from '../../redux/slice/userSlice';
import { clearCachedToken } from '../../api/apiConfig';
import { navigateTo } from '../../navigation/navigationRef';

const SettingsScreen = ({ navigation }) => {
  const dispatch = useDispatch();

  const handleLogoutPress = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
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
            console.error('Logout error:', error);
            Alert.alert('Error', 'Failed to logout. Please try again.');
          }
        },
      },
    ]);
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <BackHeader navigation={navigation} title="Settings" />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {/* Main Settings Card */}
          <View style={styles.card}>
            {/* Profile */}
            <TouchableOpacity
              style={styles.row}
              activeOpacity={0.72}
              onPress={() => {
                navigation?.navigate?.('ProfileScreen');
                navigateTo('ProfileScreen');
              }}
            >
              <View style={styles.rowLeft}>
                <View style={styles.purpleIconBox}>
                  <MaterialCommunityIcons
                    name="account-outline"
                    size={20}
                    color={colors.accent}
                  />
                </View>
                <View>
                  <Text style={styles.label}>Profile</Text>
                  <Text style={styles.subLabel}>
                    View & update account details
                  </Text>
                </View>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={20}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* Change Password */}
            <TouchableOpacity
              style={styles.row}
              activeOpacity={0.72}
              onPress={() =>
                Alert.alert('Password', 'Navigate to Change Password')
              }
            >
              <View style={styles.rowLeft}>
                <View style={styles.purpleIconBox}>
                  <MaterialCommunityIcons
                    name="lock-outline"
                    size={20}
                    color={colors.accent}
                  />
                </View>
                <View>
                  <Text style={styles.label}>Change Password</Text>
                  <Text style={styles.subLabel}>Keep your account secure</Text>
                </View>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={20}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* Terms & Privacy */}
            <TouchableOpacity
              style={styles.row}
              activeOpacity={0.72}
              onPress={() =>
                Alert.alert('Terms & Privacy', 'Navigate to Terms & Privacy')
              }
            >
              <View style={styles.rowLeft}>
                <View style={styles.greenIconBox}>
                  <MaterialCommunityIcons
                    name="shield-check-outline"
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <View>
                  <Text style={styles.label}>Terms & Privacy</Text>
                  <Text style={styles.subLabel}>
                    Policy and usage guidelines
                  </Text>
                </View>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={20}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* About */}
            <TouchableOpacity
              style={styles.row}
              activeOpacity={0.72}
              onPress={() => Alert.alert('About', 'App Version 1.0.0')}
            >
              <View style={styles.rowLeft}>
                <View style={styles.greenIconBox}>
                  <MaterialCommunityIcons
                    name="information-outline"
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <View>
                  <Text style={styles.label}>About</Text>
                  <Text style={styles.subLabel}>App information & build</Text>
                </View>
              </View>
              <View style={styles.versionBadge}>
                <Text style={styles.versionText}>v1.0.0</Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Logout Button */}
          <TouchableOpacity
            style={styles.logoutBtn}
            activeOpacity={0.8}
            onPress={handleLogoutPress}
          >
            <MaterialCommunityIcons
              name="logout"
              size={19}
              color={colors.danger}
            />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
  },
  card: {
    backgroundColor: colors.cardColor,
    borderRadius: 16,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  purpleIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greenIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: FontSize.sm || 15,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: colors.TitleColor,
  },
  subLabel: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.regular,
    color: colors.textSecondary,
    marginTop: 1,
  },
  versionBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  versionText: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: colors.primary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.neutral.border,
    marginLeft: 64,
  },
  logoutBtn: {
    marginTop: 18,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    color: colors.danger,
  },
});

export default SettingsScreen;
