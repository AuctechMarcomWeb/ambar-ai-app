import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  StatusBar,
  Alert,
} from 'react-native';
import { useDispatch } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path, Polygon, Rect } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import { loginSuccess } from '../../../redux/slice/userSlice';

const DUMMY_USERS = {
  9876543210: {
    otp: '123456',
    token: 'dummy_token_admin_9876543210',
    user: {
      id: 1,
      phone: '+91 98765 43210',
      name: 'Admin User',
      role: 'Admin',
    },
  },
  9876543211: {
    otp: '123456',
    token: 'dummy_token_transport_9876543211',
    user: {
      id: 2,
      phone: '+91 98765 43211',
      name: 'Transport Manager',
      role: 'TransportManager',
    },
  },
  9876543212: {
    otp: '123456',
    token: 'dummy_token_dispatch_9876543212',
    user: {
      id: 3,
      phone: '+91 98765 43212',
      name: 'Dispatch Manager',
      role: 'DispatchManager',
    },
  },
  9876543213: {
    otp: '123456',
    token: 'dummy_token_gate_9876543213',
    user: {
      id: 4,
      phone: '+91 98765 43213',
      name: 'Gate Security',
      role: 'Gate',
    },
  },
  9876543214: {
    otp: '123456',
    token: 'dummy_token_driver_9876543214',
    user: {
      id: 10,
      phone: '+91 98765 43214',
      name: 'Rajesh Kumar',
      role: 'Driver',
    },
  },
  9876543215: {
    otp: '123456',
    token: 'dummy_token_driver_9876543215',
    user: {
      id: 11,
      phone: '+91 98765 43215',
      name: 'Amit Singh',
      role: 'Driver',
    },
  },
  9876543216: {
    otp: '123456',
    token: 'dummy_token_accounts_9876543216',
    user: {
      id: 5,
      phone: '+91 98765 43216',
      name: 'Neha Singh',
      role: 'Accounts',
    },
  },
};

const LoginScreen = ({ navigation }) => {
  const dispatch = useDispatch();

  const [phoneNumber, setPhoneNumber] = useState('98765 43210');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('123456');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [focusedField, setFocusedField] = useState(null);

  const cleanPhone = phoneNumber.replace(/\D/g, '');

  const handleSendOtp = async () => {
    setError('');

    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 900));
      setOtpSent(true);
      setOtp('123456');
      Alert.alert('OTP Sent', 'Demo OTP is 123456');
    } catch (err) {
      setError('Could not send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError('');

    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (otp.trim().length < 4) {
      setError('Please enter the OTP.');
      return;
    }

    setLoading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));

      const matched = DUMMY_USERS[cleanPhone];

      if (matched && otp.trim() === matched.otp) {
        // Direct login — no role selection screen
        const userData = matched.user;

        await AsyncStorage.setItem('authToken', matched.token);
        await AsyncStorage.setItem('userData', JSON.stringify(userData));

        dispatch(
          loginSuccess({
            token: matched.token,
            user: userData,
          }),
        );
      } else if (!matched) {
        setError('User not found. Please use valid demo credentials.');
      } else {
        setError('Invalid OTP. Use demo OTP: 123456');
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBackPress = () => {
    if (otpSent) {
      setOtpSent(false);
      setError('');
      return;
    }
    if (navigation?.canGoBack?.() && navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={colors.white} barStyle="dark-content" />

      <LinearGradient
        colors={['rgba(245, 184, 0, 0.22)', 'rgba(255, 255, 255, 0)']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.topRightGlow}
        pointerEvents="none"
      />

      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.topBar}>
              <TouchableOpacity
                style={styles.backBtn}
                onPress={handleBackPress}
                activeOpacity={colors.opacity.medium}
                accessibilityLabel="Go back"
              >
                <MaterialCommunityIcons
                  name="arrow-left"
                  size={24}
                  color={colors.SecondTitleColor}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.brandSection}>
              <Svg width={78} height={64} viewBox="0 0 120 96">
                <Path
                  d="M58 8 L22 82 L38 82 L61 35 L75 60 L90 52 L66 8 Z"
                  fill={colors.primary2}
                />
                <Path
                  d="M18 84 C38 60, 68 47, 100 52 L94 65 C68 61, 43 70, 25 86 Z"
                  fill={colors.accent}
                />
                <Polygon points="75,66 96,63 102,76 81,76" fill={colors.gold} />
              </Svg>

              <View style={styles.brandTextRow}>
                <Text style={styles.amberText}>Amber </Text>
                <Text style={styles.aiText}>AI</Text>
              </View>
            </View>

            <View style={styles.headingSection}>
              <Text style={styles.signInTitle}>Sign In</Text>
              <Text style={styles.signInSubtitle}>
                Enter your mobile number to receive an OTP and access your account.
              </Text>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={18}
                  color={colors.requiredColor}
                />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View
              style={[
                styles.phoneInputCard,
                focusedField === 'phone' && styles.inputFocused,
              ]}
            >
              <View style={styles.countryCodeBox}>
                <Svg width={24} height={16} viewBox="0 0 24 16">
                  <Rect x="0" y="0" width="24" height="5.33" fill="#FF9933" />
                  <Rect
                    x="0"
                    y="5.33"
                    width="24"
                    height="5.33"
                    fill={colors.white}
                  />
                  <Rect
                    x="0"
                    y="10.66"
                    width="24"
                    height="5.34"
                    fill="#138808"
                  />
                  <Rect
                    x="0"
                    y="0"
                    width="24"
                    height="16"
                    rx="2"
                    fill="none"
                    stroke={colors.inputBorder}
                    strokeWidth="1"
                  />
                </Svg>
                <Text style={styles.dialCode}>+91</Text>
              </View>

              <TextInput
                style={styles.phoneInput}
                value={phoneNumber}
                onChangeText={text => {
                  setPhoneNumber(text);
                  if (otpSent) setOtpSent(false);
                }}
                onFocus={() => setFocusedField('phone')}
                onBlur={() => setFocusedField(null)}
                placeholder="98765 43210"
                placeholderTextColor={colors.placeHolderColor}
                selectionColor={colors.cursorColor}
                keyboardType="phone-pad"
                maxLength={12}
                editable={!loading}
              />
            </View>

            {otpSent && (
              <View
                style={[
                  styles.otpCard,
                  focusedField === 'otp' && styles.inputFocused,
                ]}
              >
                <MaterialCommunityIcons
                  name="message-lock-outline"
                  size={20}
                  color={colors.accent}
                />
                <TextInput
                  style={styles.otpInput}
                  value={otp}
                  onChangeText={setOtp}
                  onFocus={() => setFocusedField('otp')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Enter OTP (123456)"
                  placeholderTextColor={colors.placeHolderColor}
                  selectionColor={colors.cursorColor}
                  keyboardType="number-pad"
                  maxLength={6}
                  editable={!loading}
                />
              </View>
            )}

            <TouchableOpacity
              onPress={otpSent ? handleVerifyOtp : handleSendOtp}
              style={[
                styles.ctaWrapper,
                loading && { opacity: colors.opacity.medium },
              ]}
            >
              <LinearGradient
                colors={colors.gradients.purple}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.ctaButton}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={colors.textInverse} />
                ) : (
                  <View style={styles.ctaInner}>
                    <Text style={styles.ctaText}>
                      {otpSent ? 'Verify & Sign In' : 'Send OTP'}
                    </Text>
                    <MaterialCommunityIcons
                      name="arrow-right"
                      size={22}
                      color={colors.textInverse}
                      style={styles.ctaArrow}
                    />
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.featuresList}>
              <View style={styles.featureRow}>
                <View style={styles.featureIconCircle}>
                  <MaterialCommunityIcons
                    name="shield-check-outline"
                    size={20}
                    color={colors.labelColor}
                  />
                </View>
                <Text style={styles.featureLabel}>
                  Secure & OTP Based Login
                </Text>
              </View>

              <View style={styles.featureRow}>
                <View style={styles.featureIconCircle}>
                  <MaterialCommunityIcons
                    name="account-group-outline"
                    size={20}
                    color={colors.labelColor}
                  />
                </View>
                <Text style={styles.featureLabel}>Role Based Access</Text>
              </View>

              <View style={styles.featureRow}>
                <View style={styles.featureIconCircle}>
                  <MaterialCommunityIcons
                    name="domain"
                    size={20}
                    color={colors.labelColor}
                  />
                </View>
                <Text style={styles.featureLabel}>
                  Company Controlled Access
                </Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  topRightGlow: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 210,
    height: 210,
    borderRadius: 105,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingBottom: 28,
  },
  topBar: {
    paddingTop: 8,
    marginBottom: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  brandSection: {
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 24,
  },
  brandTextRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 6,
  },
  amberText: {
    fontSize: 34,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.primary2,
    letterSpacing: -0.6,
  },
  aiText: {
    fontSize: 34,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.accent,
    letterSpacing: -0.6,
  },
  headingSection: {
    marginBottom: 20,
  },
  signInTitle: {
    fontSize: 30,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
    marginBottom: 8,
  },
  signInSubtitle: {
    fontSize: FontSize?.sm || 15,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.requiredColor,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    color: colors.requiredColor,
  },
  phoneInputCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBg,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 56,
    marginBottom: 18,
  },
  inputFocused: {
    borderColor: colors.inputBorderFocus,
  },
  countryCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 12,
    borderRightWidth: 1,
    borderRightColor: colors.neutral.border,
  },
  dialCode: {
    marginLeft: 8,
    fontSize: 17,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  phoneInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 18,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textPrimary,
    letterSpacing: 0.5,
    paddingVertical: 0,
  },
  otpCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColorLight,
    borderWidth: 1.2,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 18,
  },
  otpInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textPrimary,
    letterSpacing: 3,
    paddingVertical: 0,
  },
  ctaWrapper: {
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 28,
  },
  ctaButton: {
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  ctaInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    position: 'relative',
  },
  ctaText: {
    fontSize: 18,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textInverse,
  },
  ctaArrow: {
    position: 'absolute',
    right: 4,
  },
  featuresList: {
    marginTop: 4,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  featureIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  featureLabel: {
    fontSize: 15,
    fontFamily: FontFamily?.medium || undefined,
    fontWeight: '500',
    color: colors.SecondTitleColor,
  },
});

export default LoginScreen;
