import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Keyboard,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { useDispatch } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../../components/common/LinearGradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import colors from '../../../themes/colors';
import { FontFamily } from '../../../themes/typography';
import { loginSuccess } from '../../../redux/slice/userSlice';
import { resendLoginOtp, verifyLoginOtp } from '../../../api/auth';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;

const OtpScreen = ({ navigation, route }) => {
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const submittingRef = useRef(false);
  const otpInputRef = useRef(null);

  const phoneNumber = route?.params?.phoneNumber || '';
  const [otp, setOtp] = useState('');
  const [challengeId, setChallengeId] = useState(
    route?.params?.challengeId || '',
  );
  const [resendLoading, setResendLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [focused, setFocused] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [devOtp, setDevOtp] = useState(route?.params?.otp || '');

  const isBusy = loading || resendLoading;

  // Screen khulte hi keyboard open
  useEffect(() => {
    const timer = setTimeout(() => otpInputRef.current?.focus(), 400);
    return () => clearTimeout(timer);
  }, []);

  // Resend countdown
  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setTimeout(() => setSecondsLeft(s => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  // Android: the input stays "focused" even after the keyboard hides,
  // so we blur first and then focus again
  const openKeyboard = () => {
    const input = otpInputRef.current;
    if (!input) return;
    if (input.isFocused() && !Keyboard.isVisible?.()) {
      input.blur();
      setTimeout(() => input.focus(), 50);
    } else {
      input.focus();
    }
  };

  const handleResendOtp = async () => {
    if (isBusy) return;
    setError('');
    setNotice('');

    if (!challengeId) {
      setError('Session expired. Please request a new OTP.');
      return;
    }

    setResendLoading(true);
    try {
      const response = await resendLoginOtp(challengeId);

      if (response.success) {
        setChallengeId(response.challengeId || challengeId);
        setOtp('');
        setDevOtp(response.otp || '');
        setNotice('A new code has been sent to your mobile number.');
        setSecondsLeft(RESEND_SECONDS);
        openKeyboard();
      } else {
        setError(response.message || 'Could not resend OTP. Please try again.');
      }
    } catch (err) {
      setError('Could not resend OTP. Please try again.');
    } finally {
      setResendLoading(false);
    }
  };

  const handleVerifyOtp = async (code = otp) => {
    if (submittingRef.current || resendLoading) return;
    setError('');
    setNotice('');

    if (!challengeId) {
      setError('Session expired. Please request a new OTP.');
      return;
    }

    if (code.length !== OTP_LENGTH) {
      setError(`Please enter the complete ${OTP_LENGTH}-digit code.`);
      openKeyboard();
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const response = await verifyLoginOtp(challengeId, code);

      if (response.success) {
        Keyboard.dismiss();
        await AsyncStorage.setItem('authToken', response.token);
        await AsyncStorage.setItem('userData', JSON.stringify(response.user));
        dispatch(loginSuccess({ token: response.token, user: response.user }));
      } else {
        setOtp('');
        setError(response.message || 'Invalid OTP. Please try again.');
        openKeyboard();
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const handleOtpChange = text => {
    if (submittingRef.current) return;
    const code = text.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setOtp(code);
    if (error) setError('');
    // Auto verify as soon as the 6th digit is entered
    if (code.length === OTP_LENGTH && code !== otp) handleVerifyOtp(code);
  };

  const goBack = () => navigation.goBack();

  return (
    <View style={styles.container}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />

      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20 },
          ]}
        >
          <TouchableOpacity
            style={styles.backBtn}
            onPress={goBack}
            disabled={isBusy}
            accessibilityLabel="Go back"
          >
            <MaterialCommunityIcons
              name="arrow-left"
              size={22}
              color={colors.SecondTitleColor}
            />
          </TouchableOpacity>

          <LinearGradient
            colors={colors.gradients.purple}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconBadge}
          >
            <MaterialCommunityIcons
              name="message-lock-outline"
              size={32}
              color={colors.white}
            />
          </LinearGradient>

          <Text style={styles.title}>Verify your number</Text>
          <Text style={styles.subtitle}>
            Enter the {OTP_LENGTH}-digit code sent to
          </Text>
          <View style={styles.numberRow}>
            <Text style={styles.numberText}>+91 {phoneNumber}</Text>
            <TouchableOpacity onPress={goBack} disabled={isBusy} hitSlop={10}>
              <Text style={styles.link}>Change</Text>
            </TouchableOpacity>
          </View>

          {devOtp ? (
            <View style={styles.devOtpBox}>
              <Text style={styles.devOtpLabel}>Dev OTP</Text>
              <Text style={styles.devOtpValue}>{devOtp}</Text>
            </View>
          ) : null}

          <Pressable
            style={styles.otpRow}
            onPress={openKeyboard}
            accessibilityLabel="Enter one-time password"
          >
            {Array.from({ length: OTP_LENGTH }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.otpBox,
                  otp[i] && styles.otpBoxFilled,
                  focused &&
                    i === Math.min(otp.length, OTP_LENGTH - 1) &&
                    styles.otpBoxActive,
                  error && styles.otpBoxError,
                ]}
              >
                <Text style={styles.otpDigit}>{otp[i] || ''}</Text>
              </View>
            ))}
          </Pressable>

          <TextInput
            ref={otpInputRef}
            style={styles.hiddenInput}
            value={otp}
            onChangeText={handleOtpChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            maxLength={OTP_LENGTH}
            caretHidden
            blurOnSubmit={false}
            onSubmitEditing={() => handleVerifyOtp()}
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          {notice ? <Text style={styles.notice}>{notice}</Text> : null}

          <TouchableOpacity
            onPress={() => handleVerifyOtp()}
            disabled={isBusy}
            activeOpacity={0.88}
            style={[
              styles.cta,
              (isBusy || otp.length !== OTP_LENGTH) && styles.ctaDimmed,
            ]}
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
                <Text style={styles.ctaText}>Verify & Sign In</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.resendRow}>
            <Text style={styles.resendLabel}>
              Didn&apos;t receive the code?{' '}
            </Text>
            {resendLoading ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : secondsLeft > 0 ? (
              <Text style={styles.timer}>Resend in {secondsLeft}s</Text>
            ) : (
              <TouchableOpacity
                onPress={handleResendOtp}
                disabled={isBusy}
                hitSlop={10}
              >
                <Text style={styles.link}>Resend OTP</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 22 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.backgroundSecondary || '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadge: {
    alignSelf: 'center',
    width: 68,
    height: 68,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    marginBottom: 18,
  },
  title: {
    textAlign: 'center',
    fontSize: 24,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  subtitle: {
    textAlign: 'center',
    marginTop: 8,
    fontSize: 14,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
  },
  numberRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 26,
  },
  numberText: {
    marginRight: 10,
    fontSize: 16,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  link: {
    fontSize: 13.5,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.accent,
  },
  devOtpBox: {
    alignSelf: 'center',
    marginTop: 16,
    marginBottom: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    flexDirection: 'row',
    alignItems: 'center',
  },
  devOtpLabel: {
    fontSize: 12,
    fontFamily: FontFamily?.medium,
    color: '#92400E',
    marginRight: 8,
  },
  devOtpValue: {
    fontSize: 16,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: '#92400E',
    letterSpacing: 2,
  },
  otpRow: { flexDirection: 'row', justifyContent: 'center' },
  otpBox: {
    flex: 1,
    maxWidth: 52,
    height: 56,
    marginHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    backgroundColor: colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBoxFilled: { backgroundColor: colors.white },
  otpBoxActive: {
    borderColor: colors.inputBorderFocus,
    backgroundColor: colors.white,
  },
  otpBoxError: { borderColor: colors.requiredColor },
  otpDigit: {
    fontSize: 22,
    fontFamily: FontFamily?.bold,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0.01,
  },
  errorText: {
    textAlign: 'center',
    marginTop: 12,
    fontSize: 13,
    fontFamily: FontFamily?.medium,
    color: colors.requiredColor,
  },
  notice: {
    textAlign: 'center',
    marginTop: 12,
    fontSize: 13,
    fontFamily: FontFamily?.medium,
    color: '#16A34A',
  },
  cta: { marginTop: 24, borderRadius: 14, overflow: 'hidden' },
  ctaDimmed: { opacity: 0.6 },
  ctaGradient: {
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontSize: 16,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '600',
    color: colors.textInverse,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  resendLabel: {
    fontSize: 13,
    fontFamily: FontFamily?.regular,
    color: colors.textSecondary,
  },
  timer: {
    fontSize: 13,
    fontFamily: FontFamily?.medium,
    color: colors.textSecondary,
  },
});

export default OtpScreen;
