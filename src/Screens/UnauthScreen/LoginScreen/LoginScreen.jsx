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
  Image,
  useWindowDimensions,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../../components/common/LinearGradient';
import Svg, {
  Path,
  Rect,
  Circle,
  Defs,
  LinearGradient as SvgGradient,
  Stop,
} from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import colors from '../../../themes/colors';
import { FontFamily } from '../../../themes/typography';
import { sendLoginOtp } from '../../../api/auth';

const formatIndianPhone = digits => {
  const limited = digits.slice(0, 10);
  if (limited.length <= 5) return limited;
  return `${limited.slice(0, 5)} ${limited.slice(5)}`;
};

const LOGO = require('../../../assets/LoginScreenLogo.png');

// Header background drawn with SVG, sized from the header's real layout,
// so it always fills the whole header (iOS + Android, any screen size)
const HeaderBackground = ({ w, h }) =>
  w > 0 && h > 0 ? (
    <Svg style={StyleSheet.absoluteFill} width={w} height={h}>
      <Defs>
        <SvgGradient
          id="loginHeader"
          x1="0"
          y1="0"
          x2={w}
          y2={h}
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopColor={colors.gradients.purple[0]} />
          <Stop offset="1" stopColor={colors.gradients.purple[1]} />
        </SvgGradient>
      </Defs>
      <Rect x="0" y="0" width={w} height={h} fill="url(#loginHeader)" />
    </Svg>
  ) : null;

const LoginScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // smaller logo / spacing on short or narrow phones (iPhone SE, mini)
  const compact = height < 720 || width < 360;
  const badge = compact ? 88 : 112;
  const [headerSize, setHeaderSize] = useState({ w: 0, h: 0 });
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
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
        >
          {/* Header */}
          <View
            onLayout={e => {
              const { width: w, height: h } = e.nativeEvent.layout;
              setHeaderSize(p => (p.w === w && p.h === h ? p : { w, h }));
            }}
            style={[
              styles.header,
              {
                paddingTop: insets.top + (compact ? 4 : 12),
                paddingBottom: compact ? 44 : 56,
              },
            ]}
          >
            <HeaderBackground w={headerSize.w} h={headerSize.h} />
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

            <View
              style={[
                styles.logoBadge,
                { width: badge, height: badge, borderRadius: badge * 0.27 },
              ]}
            >
              <Image
                source={LOGO}
                style={{
                  width: badge * 1.18,
                  height: badge * 1.18,
                  backgroundColor: 'transparent',
                }}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.brandName}>Amber AI</Text>
            <Text style={styles.brandTagline}>
              Business operations, in one workspace
            </Text>
          </View>

          {/* Form */}
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
            {/* Subtle Background Watermark (non-layout-affecting overlay) */}
            <View style={styles.watermarkLayer} pointerEvents="none">
              <Text style={styles.watermarkText}>AMBER AI</Text>
              <Text style={[styles.watermarkText, styles.watermarkOffset]}>
                CORECACE
              </Text>
            </View>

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
              {/* No elevation/shadow on focus: it closes the Android keyboard */}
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
                    color={colors.primary}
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

            <View style={styles.footerSvgWrap}>
              <Svg width={180} height={36} viewBox="0 0 180 36">
                {/* Base Line */}
                <Rect
                  x="16"
                  y="28"
                  width="148"
                  height="2"
                  rx="1"
                  fill={colors.neutral.border}
                />
                {/* Logistics Truck Mini Vector */}
                <Rect
                  x="38"
                  y="11"
                  width="26"
                  height="13"
                  rx="2"
                  fill={colors.primary2}
                />
                <Path
                  d="M65 15 L73 15 L77 20 L77 24 L65 24 Z"
                  fill={colors.gold}
                />
                <Circle cx="45" cy="26" r="3" fill={colors.TitleColor} />
                <Circle cx="71" cy="26" r="3" fill={colors.TitleColor} />

                {/* Accent Nodes */}
                <Circle cx="98" cy="18" r="2.5" fill={colors.accent} />
                <Circle cx="110" cy="18" r="2.5" fill={colors.primary} />
                <Circle cx="122" cy="18" r="2.5" fill={colors.gold} />

                {/* Shield Check Accent */}
                <Path
                  d="M140 9 L148 12.5 V18.5 C148 23.2 144.6 26.8 140 28.5 C135.4 26.8 132 23.2 132 18.5 V12.5 Z"
                  fill={colors.primaryBg}
                  stroke={colors.accent}
                  strokeWidth="1.4"
                />
                <Path
                  d="M136.5 18.8 L139 21.3 L143.8 16.2"
                  fill="none"
                  stroke={colors.primary}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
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
    width: '100%',
    alignItems: 'center',
    backgroundColor: colors.gradients.purple[0],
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
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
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
    textAlign: 'center',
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
    overflow: 'hidden',
    position: 'relative',
  },
  watermarkLayer: {
    position: 'absolute',
    top: 36,
    left: -24,
    right: -24,
    bottom: 24,
    justifyContent: 'space-around',
    alignItems: 'center',
    transform: [{ rotate: '-20deg' }],
    zIndex: 0,
  },
  watermarkText: {
    fontSize: 40,
    fontFamily: FontFamily?.bold,
    fontWeight: '800',
    letterSpacing: 7,
    color: colors.primaryBg,
    opacity: 0.42,
    includeFontPadding: false,
  },
  watermarkOffset: {
    marginLeft: 24,
  },
  title: {
    fontSize: 24,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.TitleColor,
    zIndex: 1,
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 22,
    fontSize: 14,
    lineHeight: 21,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
    zIndex: 1,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerBg,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    zIndex: 1,
  },
  errorText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    fontFamily: FontFamily?.medium,
    color: colors.requiredColor,
  },

  fieldGroup: { marginBottom: 22, zIndex: 1 },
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

  cta: { borderRadius: 14, overflow: 'hidden', zIndex: 1 },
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
  footerSvgWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    zIndex: 1,
  },
});

export default LoginScreen;
