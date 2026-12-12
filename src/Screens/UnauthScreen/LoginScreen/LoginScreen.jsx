import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Keyboard,
  StyleSheet,
  StatusBar,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path, Polygon } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import colors from '../../../themes/colors';
import { FontFamily } from '../../../themes/typography';
import { sendLoginOtp } from '../../../api/auth';

const formatIndianPhone = digits => {
  const limited = digits.slice(0, 10);
  if (limited.length <= 5) return limited;
  return `${limited.slice(0, 5)} ${limited.slice(5)}`;
};

const BrandLogo = () => (
  <Svg width={46} height={38} viewBox="0 0 120 96">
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
);

const LoginScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);

  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [focusedField, setFocusedField] = useState(null);
  const cleanPhone = phoneNumber.replace(/\D/g, '');
  const showBack = Boolean(navigation?.canGoBack?.());

  // Keyboard khulne par button visible rahe
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
    return () => sub.remove();
  }, []);

  const handlePhoneChange = text => {
    setPhoneNumber(formatIndianPhone(text.replace(/\D/g, '')));
    if (error) setError('');
  };

  const handleSendOtp = async () => {
    if (loading) return;
    setError('');

    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    try {
      const response = await sendLoginOtp(cleanPhone);

      if (response.success) {
        navigation.navigate('OtpScreen', {
          phoneNumber,
          challengeId: response.challengeId || '',
          otp: response.otp || '',
        });
      } else {
        setError(response.message || 'Could not send OTP. Please try again.');
      }
    } catch (err) {
      setError('Could not send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          ref={scrollRef}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          {/* Header */}
          <LinearGradient
            colors={colors.gradients.purple}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.header, { paddingTop: insets.top + 12 }]}
          >
            <View style={styles.circleLarge} />
            <View style={styles.circleSmall} />

            <View style={styles.topBar}>
              {showBack && (
                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={() => navigation.goBack()}
                  disabled={loading}
                  accessibilityLabel="Go back"
                >
                  <MaterialCommunityIcons
                    name="arrow-left"
                    size={22}
                    color={colors.white}
                  />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.logoBadge}>
              <BrandLogo />
            </View>
            <Text style={styles.brandName}>Amber AI</Text>
            <Text style={styles.brandTagline}>
              Business operations, in one workspace
            </Text>
          </LinearGradient>

          {/* Form */}
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>
              Sign in with your registered mobile number to continue.
            </Text>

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

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Mobile Number</Text>
              {/* Focus par elevation/shadow nahi: Android keyboard band ho jata hai */}
              <View
                style={[
                  styles.phoneBox,
                  focusedField === 'phone' && styles.boxFocused,
                ]}
              >
                <Text style={styles.dialCode}>+91</Text>
                <View style={styles.divider} />
                <TextInput
                  style={styles.phoneInput}
                  value={phoneNumber}
                  onChangeText={handlePhoneChange}
                  onFocus={() => setFocusedField('phone')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="98765 43210"
                  placeholderTextColor={colors.placeHolderColor}
                  selectionColor={colors.cursorColor}
                  keyboardType="number-pad"
                  maxLength={11}
                  returnKeyType="done"
                  onSubmitEditing={handleSendOtp}
                />
                {cleanPhone.length === 10 && (
                  <MaterialCommunityIcons
                    name="check-circle"
                    size={20}
                    color="#16A34A"
                  />
                )}
              </View>
            </View>

            <TouchableOpacity
              onPress={handleSendOtp}
              disabled={loading}
              activeOpacity={0.88}
              style={[styles.cta, loading && styles.ctaBusy]}
            >
              <LinearGradient
                colors={colors.gradients.purple}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.ctaGradient}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={colors.textInverse} />
                ) : (
                  <Text style={styles.ctaText}>Continue</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.secureRow}>
              <MaterialCommunityIcons
                name="lock-outline"
                size={14}
                color={colors.textSecondary}
              />
              <Text style={styles.secureText}>
                Authorised company users only
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1 },

  header: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 56,
    overflow: 'hidden',
  },
  circleLarge: {
    position: 'absolute',
    top: -70,
    right: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  circleSmall: {
    position: 'absolute',
    bottom: -40,
    left: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  topBar: { alignSelf: 'stretch', height: 40 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBadge: {
    width: 76,
    height: 76,
    borderRadius: 22,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    marginTop: 14,
    fontSize: 28,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.white,
  },
  brandTagline: {
    marginTop: 4,
    fontSize: 13.5,
    fontFamily: FontFamily?.regular,
    color: 'rgba(255,255,255,0.85)',
  },

  sheet: {
    flexGrow: 1,
    marginTop: -28,
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 30,
  },
  title: {
    fontSize: 24,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 22,
    fontSize: 14,
    lineHeight: 21,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerBg,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    fontFamily: FontFamily?.medium,
    color: colors.requiredColor,
  },

  fieldGroup: { marginBottom: 22 },
  fieldLabel: {
    marginBottom: 8,
    fontSize: 13,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.SecondTitleColor,
  },
  phoneBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    backgroundColor: colors.inputBg,
  },
  boxFocused: {
    borderColor: colors.inputBorderFocus,
    backgroundColor: colors.white,
  },
  dialCode: {
    fontSize: 16,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  divider: {
    width: 1,
    height: 24,
    marginHorizontal: 12,
    backgroundColor: colors.inputBorder,
  },
  phoneInput: {
    flex: 1,
    height: '100%',
    padding: 0,
    fontSize: 17,
    fontFamily: FontFamily?.semiBold,
    color: colors.textPrimary,
    letterSpacing: 0.6,
  },

  cta: { borderRadius: 14, overflow: 'hidden' },
  ctaBusy: { opacity: 0.7 },
  ctaGradient: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontSize: 16,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.textInverse,
  },
  secureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  secureText: {
    marginLeft: 6,
    fontSize: 12,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
  },
});

export default LoginScreen;
