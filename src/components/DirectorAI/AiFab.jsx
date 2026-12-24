// Floating "Ask AI" button – bottom-right of the Director dashboard.
// Tap → opens the full Amber AI screen.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Colors from '../../themes/colors';
import { Text } from '../ScaledText/ScaledText';
import { AI_GRADIENT } from './VoiceOverlay';

const AiFab = ({ onPress, label = 'Ask AI' }) => {
  // Soft pulse ring so the Director notices it
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1800, easing: Easing.out(Easing.ease), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={s.wrap} pointerEvents="box-none">
      <Animated.View
        pointerEvents="none"
        style={[
          s.ring,
          {
            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) }],
          },
        ]}
      />
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Open Amber AI assistant"
        hitSlop={6}
        style={({ pressed }) => [s.btnShadow, pressed && s.pressed]}
      >
        <LinearGradient colors={AI_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.btn}>
          <MaterialCommunityIcons name="star-four-points" size={24} color={Colors.white} />
          <Text style={s.label} maxFontSizeMultiplier={1.1}>
            {label}
          </Text>
        </LinearGradient>
      </Pressable>
    </View>
  );
};

const SIZE = 58;
const s = StyleSheet.create({
  wrap: { position: 'absolute', right: 16, bottom: 18, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: AI_GRADIENT[1],
  },
  btnShadow: {
    borderRadius: SIZE / 2,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  pressed: { transform: [{ scale: 0.94 }] },
  btn: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  label: { color: Colors.white, fontSize: 9, fontWeight: '800', marginTop: 1 },
});

export default AiFab;
