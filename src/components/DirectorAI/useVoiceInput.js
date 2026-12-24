// In-app mic for the Director AI (react-native-speech-recognition-kit).
// Uses the phone's speech recognition in the phone's language (en-IN works
// well for Hinglish). Shows words live while speaking and gives the final
// text when the Director stops.
//
// The native module is loaded on the first mic tap, not at app start, so the
// iOS mic / speech permission prompt appears only when the mic is used.
// If the app was not rebuilt with the module, `available` turns false and
// the caller falls back to the keyboard's mic.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, PermissionsAndroid, Platform } from 'react-native';

let SR = null;
const loadSR = () => {
  if (SR) return SR;
  try {
    const mod = require('react-native-speech-recognition-kit');
    if (!mod?.startListening) return null;
    SR = mod;
  } catch (e) {
    SR = null;
  }
  return SR;
};

// Android error codes that only mean "heard nothing"
const QUIET_CODES = [6, 7]; // SPEECH_TIMEOUT, NO_MATCH
// iOS: mic / speech permission not given yet (first use asks, then tap again)
const PERMISSION_CODES = [-10, -11, -13, 9];

const askMicPermission = async () => {
  if (Platform.OS !== 'android') return true; // iOS asks on its own
  const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
    title: 'Microphone',
    message: 'Amber AI needs the microphone to hear your question.',
    buttonPositive: 'Allow',
    buttonNegative: 'Not now',
  });
  return res === PermissionsAndroid.RESULTS.GRANTED;
};

// Mic loudness → 0..1 (Android sends rmsdB about -2..10, iOS dBFS about -60..0)
const toLevel = v => {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  const x = Platform.OS === 'ios' ? (n + 55) / 50 : (n + 2) / 12;
  return Math.max(0, Math.min(1, x));
};

/**
 * const voice = useVoiceInput({ onPartial: setText, onFinal: text => ask(text) })
 * voice: { listening, available, error, volume (Animated 0..1), start, stop, cancel }
 * start() → 'ok' | 'unavailable' (use the keyboard mic) | 'error' (message in voice.error)
 */
export default function useVoiceInput({ onPartial, onFinal }) {
  const [listening, setListening] = useState(false);
  const [available, setAvailable] = useState(true);
  const [error, setError] = useState('');
  const subs = useRef([]);
  const lastText = useRef('');
  const volume = useRef(new Animated.Value(0)).current;
  const level = useRef(0);
  const handlers = useRef({ onPartial, onFinal });
  handlers.current = { onPartial, onFinal };

  const unsubscribe = useCallback(() => {
    subs.current.forEach(s => s?.remove?.());
    subs.current = [];
    level.current = 0;
    volume.setValue(0);
  }, [volume]);

  const finish = useCallback(text => {
    unsubscribe();
    setListening(false);
    const t = String(text || '').trim();
    lastText.current = '';
    if (t) handlers.current.onFinal?.(t);
  }, [unsubscribe]);

  const start = useCallback(async () => {
    setError('');
    const sr = loadSR();
    if (!sr) {
      setAvailable(false);
      return 'unavailable';
    }
    try {
      if (!(await askMicPermission())) {
        setError('Microphone permission is off. Allow it in Settings → Apps → Permissions.');
        return 'error';
      }
      if (!(await sr.isRecognitionAvailable())) {
        setAvailable(false);
        setError('Voice typing is not available on this phone. Use the mic on your keyboard.');
        return 'unavailable';
      }
      const ev = sr.speechRecogntionEvents;
      unsubscribe();
      lastText.current = '';
      subs.current = [
        sr.addEventListener(ev.VOLUME_CHANGED, e => {
          // smooth it so the glow breathes instead of flickering
          level.current = level.current * 0.6 + toLevel(e?.value) * 0.4;
          volume.setValue(level.current);
        }),
        sr.addEventListener(ev.PARTIAL_RESULTS, e => {
          const v = e?.value || e?.results?.transcriptions?.[0]?.text || '';
          if (v) {
            lastText.current = v;
            handlers.current.onPartial?.(v);
          }
        }),
        sr.addEventListener(ev.RESULTS, e => {
          finish(e?.value || e?.results?.transcriptions?.[0]?.text || lastText.current);
        }),
        sr.addEventListener(ev.ERROR, e => {
          const code = typeof e === 'object' ? e?.code : null;
          const heard = lastText.current;
          unsubscribe();
          setListening(false);
          if (heard) {
            finish(heard); // keep what was heard before the error
            return;
          }
          setError(
            QUIET_CODES.includes(code)
              ? "Didn't catch that. Tap the mic and try again."
              : PERMISSION_CODES.includes(code)
              ? 'Allow microphone / speech permission, then tap the mic again.'
              : "Voice didn't work. Try again or type your question.",
          );
        }),
      ];
      setListening(true);
      await sr.startListening();
      return 'ok';
    } catch (e) {
      unsubscribe();
      setListening(false);
      // Native module missing (app not rebuilt) or recognizer busy
      if (/undefined|null|not a function|NativeEventEmitter/i.test(String(e?.message))) {
        setAvailable(false);
        return 'unavailable';
      }
      setError("Voice didn't work. Try again or type your question.");
      return 'error';
    }
  }, [finish, unsubscribe, volume]);

  const stop = useCallback(async () => {
    const sr = loadSR();
    try {
      await sr?.stopListening?.();
    } catch (e) {
      // ignore
    }
    // Android sends RESULTS after stop; iOS / no-result: use what was heard
    setTimeout(() => {
      if (subs.current.length) finish(lastText.current);
    }, 1200);
  }, [finish]);

  // Stop without sending anything
  const cancel = useCallback(async () => {
    unsubscribe();
    lastText.current = '';
    setListening(false);
    try {
      await loadSR()?.stopListening?.();
    } catch (e) {
      // ignore
    }
  }, [unsubscribe]);

  useEffect(
    () => () => {
      unsubscribe();
      if (SR) SR.stopListening?.().catch?.(() => {});
    },
    [unsubscribe],
  );

  return { listening, available, error, volume, start, stop, cancel, clearError: () => setError('') };
}
