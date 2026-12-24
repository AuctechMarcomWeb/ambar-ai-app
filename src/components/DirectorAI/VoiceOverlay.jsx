// Full-screen voice mode for Amber AI (Gemini-Live style).
// Dark screen, live words in the middle, a glowing orb + bottom glow that
// breathe with the Director's voice. Stop → question is sent.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, Pressable, StatusBar, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../ScaledText/ScaledText';

export const AI_GRADIENT = ['#4F7BFF', '#8E5CF7', '#E0679B'];

const VoiceOverlay = ({ visible, listening, phase, text, volume, error, onStop, onCancel, onRetry, onKeyboard }) => {
  const insets = useSafeAreaInsets();
  const breathe = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return undefined;
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(breathe, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    const b = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: true }));
    a.start();
    b.start();
    return () => {
      a.stop();
      b.stop();
    };
  }, [visible, breathe, spin]);

  const v = volume || new Animated.Value(0);
  const orbScale = Animated.add(
    breathe.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.04] }),
    v.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] }),
  );
  const haloScale = Animated.add(
    breathe.interpolate({ inputRange: [0, 1], outputRange: [1.05, 1.18] }),
    v.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6] }),
  );
  const glowScale = Animated.add(0.75, v.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6] }));
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  const status = error
    ? error
    : phase === 'starting'
    ? 'Starting mic…'
    : listening
    ? text
      ? 'Listening…'
      : "Go ahead, I'm listening"
    : 'Thinking…';

  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={onCancel} statusBarTranslucent>
      <StatusBar barStyle="light-content" backgroundColor="#05070F" />
      <View style={[s.root, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 18 }]}>
        {/* bottom glow that rises with the voice */}
        <Animated.View pointerEvents="none" style={[s.glowWrap, { transform: [{ scaleY: glowScale }] }]}>
          <LinearGradient colors={['rgba(5,7,15,0)', 'rgba(79,123,255,0.35)', 'rgba(142,92,247,0.55)', 'rgba(224,103,155,0.6)']} style={StyleSheet.absoluteFill} />
        </Animated.View>

        <View style={s.top}>
          <View style={s.livePill}>
            <View style={[s.liveDot, !listening && s.liveDotOff]} />
            <Text style={s.liveText}>Live</Text>
          </View>
          <Pressable onPress={onCancel} hitSlop={12} style={s.topBtn} accessibilityLabel="Close voice">
            <MaterialCommunityIcons name="close" size={22} color="#fff" />
          </Pressable>
        </View>

        <View style={s.center}>
          <View style={s.orbBox}>
            <Animated.View style={[s.halo, { transform: [{ scale: haloScale }] }]} />
            <Animated.View style={[s.orb, { transform: [{ scale: orbScale }, { rotate }] }]}>
              <LinearGradient colors={AI_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.orbFill}>
                <MaterialCommunityIcons name="star-four-points" size={44} color="rgba(255,255,255,0.95)" />
              </LinearGradient>
            </Animated.View>
          </View>

          <Text style={[s.status, error && s.statusErr]}>{status}</Text>
          <Text style={s.transcript} numberOfLines={6}>
            {text || ' '}
          </Text>
        </View>

        <View style={s.controls}>
          <Pressable onPress={onKeyboard} style={s.sideBtn} accessibilityLabel="Type instead">
            <MaterialCommunityIcons name="keyboard-outline" size={24} color="#fff" />
          </Pressable>

          {error ? (
            <Pressable onPress={onRetry} style={s.mainBtn} accessibilityLabel="Try again">
              <LinearGradient colors={AI_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.mainFill}>
                <MaterialCommunityIcons name="microphone" size={30} color="#fff" />
              </LinearGradient>
            </Pressable>
          ) : (
            <Pressable onPress={onStop} disabled={!listening} style={[s.mainBtn, !listening && s.dim]} accessibilityLabel="Stop and send">
              <View style={s.stopFill}>
                <View style={s.stopSquare} />
              </View>
            </Pressable>
          )}

          <Pressable onPress={onCancel} style={[s.sideBtn, s.cancelBtn]} accessibilityLabel="Cancel">
            <MaterialCommunityIcons name="close" size={24} color="#fff" />
          </Pressable>
        </View>
        <Text style={s.hint}>{listening ? 'Tap the middle button when you finish' : ' '}</Text>
      </View>
    </Modal>
  );
};

const ORB = 132;
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#05070F', justifyContent: 'space-between', paddingHorizontal: 20 },
  glowWrap: { position: 'absolute', left: -40, right: -40, bottom: 0, height: '55%', transformOrigin: 'bottom' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF4D6D' },
  liveDotOff: { backgroundColor: '#8A8FA3' },
  liveText: { color: '#fff', fontWeight: '700', fontSize: 14, letterSpacing: 0.5 },
  topBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  orbBox: { width: ORB * 2, height: ORB * 2, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  halo: { position: 'absolute', width: ORB * 1.5, height: ORB * 1.5, borderRadius: ORB, backgroundColor: 'rgba(142,92,247,0.22)' },
  orb: { width: ORB, height: ORB, borderRadius: ORB / 2, overflow: 'hidden' },
  orbFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  status: { color: '#A9AEC2', fontSize: 15, marginBottom: 12, textAlign: 'center' },
  statusErr: { color: '#FF8FA3' },
  transcript: { color: '#fff', fontSize: 25, lineHeight: 34, fontWeight: '600', textAlign: 'center', minHeight: 70 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' },
  sideBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  cancelBtn: { backgroundColor: 'rgba(255,77,109,0.85)' },
  mainBtn: { width: 78, height: 78, borderRadius: 39, overflow: 'hidden' },
  mainFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  stopFill: { flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  stopSquare: { width: 24, height: 24, borderRadius: 6, backgroundColor: '#05070F' },
  dim: { opacity: 0.5 },
  hint: { color: 'rgba(255,255,255,0.55)', fontSize: 12, textAlign: 'center', marginTop: 12 },
});

export default VoiceOverlay;
