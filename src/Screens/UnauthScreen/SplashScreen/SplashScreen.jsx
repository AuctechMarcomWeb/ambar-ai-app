import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ActivityIndicator,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path, Rect, Polygon, G } from 'react-native-svg';
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from 'react-native-responsive-screen';

import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';

const SplashScreen = ({ navigation }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const loadingAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 45,
        useNativeDriver: true,
      }),
      Animated.timing(loadingAnim, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      if (navigation?.replace) {
        navigation.replace('Login');
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [navigation, fadeAnim, scaleAnim, loadingAnim]);

  return (
    <LinearGradient
      colors={['#07182E', '#0D294D', '#163A66']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.container}
    >
      {/* Top Brand & Tagline Section */}
      <Animated.View
        style={[
          styles.topSection,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Amber "A" Mark */}
        <Svg width={wp('22%')} height={wp('18%')} viewBox="0 0 120 96">
          {/* White Upper/Left A Structure */}
          <Path
            d="M58 8 L20 84 L38 84 L62 34 L76 62 L92 54 L66 8 Z"
            fill="#FFFFFF"
          />
          {/* Orange Sweeping Ribbon */}
          <Path
            d="M16 86 C36 62, 68 48, 102 52 L96 66 C68 62, 42 72, 24 88 Z"
            fill="#FF7A00"
          />
          {/* Soft Gold Accent Tip */}
          <Polygon points="76,68 98,64 104,78 82,78" fill="#FBBF24" />
        </Svg>

        {/* Brand Title: Amber AI */}
        <View style={styles.brandRow}>
          <Text style={styles.brandAmber}>Amber </Text>
          <Text style={styles.brandAI}>AI</Text>
        </View>

        {/* Tagline */}
        <Text style={styles.tagline}>
          Integrated Operations, Monitoring,{'\n'}Alerts and AI Response System
        </Text>
      </Animated.View>

      {/* Middle Warehouse & Logistics Truck Vector Scene */}
      <Animated.View style={[styles.sceneWrapper, { opacity: fadeAnim }]}>
        <Svg
          width="100%"
          height={hp('28%')}
          viewBox="0 0 400 220"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Horizon / Ground */}
          <Rect x="0" y="138" width="400" height="82" fill="#4A5A6A" />
          <Rect x="0" y="138" width="400" height="8" fill="#64748B" />

          {/* Warehouse Main Building (Left/Center) */}
          <Polygon points="65,44 215,24 215,142 65,142" fill="#CBD5E1" />
          {/* Warehouse Side Wall (Right) */}
          <Polygon points="215,24 355,48 355,142 215,142" fill="#E2E8F0" />
          {/* Roof Trim */}
          <Polygon
            points="58,44 215,20 362,48 355,54 215,28 65,50"
            fill="#94A3B8"
          />

          {/* Loading Dock Bays */}
          <G>
            <Rect x="232" y="76" width="24" height="58" fill="#1E293B" />
            <Rect x="266" y="78" width="24" height="56" fill="#1E293B" />
            <Rect x="300" y="80" width="24" height="54" fill="#1E293B" />
          </G>

          {/* Parked Yellow Truck Near Right Dock */}
          <G transform="translate(322, 108)">
            <Rect x="0" y="10" width="28" height="22" rx="3" fill="#F59E0B" />
            <Rect x="4" y="13" width="12" height="8" rx="1" fill="#1E293B" />
            <Rect x="0" y="28" width="32" height="5" fill="#334155" />
          </G>

          {/* Main Logistics Truck (Left-Center) */}
          <G transform="translate(28, 86)">
            {/* White Cargo Container */}
            <Rect x="0" y="4" width="108" height="44" rx="3" fill="#F8FAFC" />
            <Rect x="0" y="44" width="108" height="5" fill="#94A3B8" />
            {/* Orange Cab */}
            <Path
              d="M110 14 L132 14 L140 28 L140 48 L110 48 Z"
              fill="#FF7A00"
            />
            <Polygon points="115,18 129,18 134,28 115,28" fill="#1E293B" />
            {/* Lower Chassis */}
            <Rect x="2" y="48" width="140" height="5" fill="#1E293B" />
            {/* Wheels */}
            <Rect x="18" y="46" width="14" height="14" rx="7" fill="#0F172A" />
            <Rect x="84" y="46" width="14" height="14" rx="7" fill="#0F172A" />
            <Rect x="118" y="46" width="14" height="14" rx="7" fill="#0F172A" />
          </G>

          {/* Small White Vehicle Far Left */}
          <G transform="translate(-8, 106)">
            <Rect x="0" y="6" width="32" height="22" rx="3" fill="#E2E8F0" />
            <Rect x="4" y="26" width="10" height="8" rx="4" fill="#0F172A" />
            <Rect x="20" y="26" width="10" height="8" rx="4" fill="#0F172A" />
          </G>
        </Svg>
      </Animated.View>

      {/* Bottom Curved Dock & Loading Indicator */}
      <Animated.View style={[styles.bottomDock, { opacity: loadingAnim }]}>
        {/* Orange Accent Curve Strip on Bottom-Left */}
        <Svg
          width={wp('100%')}
          height={hp('18%')}
          viewBox="0 0 400 140"
          style={styles.curveSvg}
          preserveAspectRatio="none"
        >
          {/* Orange Accent Arc */}
          <Path d="M0 78 Q90 36 155 18 L155 28 Q92 46 0 92 Z" fill="#FF7A00" />
          {/* Deep Navy Curved Base */}
          <Path d="M0 88 Q200 10 400 88 L400 140 L0 140 Z" fill="#07182E" />
        </Svg>

        <View style={styles.loadingContent}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.loadingText}>Initializing...</Text>
          <Text style={styles.footerText}>
            © Amber Packages India Pvt. Ltd.
          </Text>
        </View>
      </Animated.View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topSection: {
    alignItems: 'center',
    paddingTop: hp('7%'),
    paddingHorizontal: wp('6%'),
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: hp('1%'),
  },
  brandAmber: {
    fontSize: wp('9.5%'),
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: Colors?.white || '#FFFFFF',
    letterSpacing: -0.5,
  },
  brandAI: {
    fontSize: wp('9.5%'),
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: '#FF7A00',
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: FontSize?.sm || wp('3.6%'),
    fontFamily: FontFamily?.regular || undefined,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: hp('2.6%'),
    marginTop: hp('1%'),
  },
  sceneWrapper: {
    width: '100%',
    marginTop: hp('1%'),
  },
  bottomDock: {
    width: '100%',
    height: hp('19%'),
    justifyContent: 'flex-end',
    alignItems: 'center',
    position: 'relative',
  },
  curveSvg: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  loadingContent: {
    alignItems: 'center',
    paddingBottom: hp('2.2%'),
    zIndex: 2,
  },
  loadingText: {
    fontSize: FontSize?.sm || wp('3.6%'),
    fontFamily: FontFamily?.medium || undefined,
    fontWeight: '500',
    color: '#FFFFFF',
    marginTop: hp('1%'),
  },
  footerText: {
    fontSize: FontSize?.xs || wp('2.9%'),
    fontFamily: FontFamily?.regular || undefined,
    color: 'rgba(255, 255, 255, 0.65)',
    marginTop: hp('0.5%'),
  },
});

export default SplashScreen;
