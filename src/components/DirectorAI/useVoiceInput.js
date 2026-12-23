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
import { PermissionsAndroid, Platform } from 'react-native';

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

/**
 * const voice = useVoiceInput({ onPartial: setText, onFinal: text => ask(text) })
 * voice: { listening, available, error, start, stop }
 * start() → 'ok' | 'unavailable' (use the keyboard mic) | 'error' (message in voice.error)
 */
export default function useVoiceInput({ onPartial, onFinal }) {
  const [listening, setListening] = useState(false);
  const [available, setAvailable] = useState(true);
  const [error, setError] = useState('');
  const subs = useRef([]);
  const lastText = useRef('');
  const handlers = useRef({ onPartial, onFinal });
  handlers.current = { onPartial, onFinal };

  const unsubscribe = () => {
    subs.current.forEach(s => s?.remove?.());
    subs.current = [];
  };

  const finish = useCallback(text => {
    unsubscribe();
    setListening(false);
    const t = String(text || '').trim();
    lastText.current = '';
    if (t) handlers.current.onFinal?.(t);
  }, []);

  const start = useCallback(async () => {
    setError('');
    const sr = loadSR();
    if (!sr) {
      setAvailable(false);
      return 'unavailable';
    }
    try {
      if (!(await askMicPermission())) {
        setError('Mic permission nahi mili. Settings → App → Permissions mein Microphone allow karein.');
        return 'error';
      }
      if (!(await sr.isRecognitionAvailable())) {
        setAvailable(false);
        setError('Is phone par voice typing available nahi hai. Keyboard ka mic use karein.');
        return 'unavailable';
      }
      const ev = sr.speechRecogntionEvents;
      unsubscribe();
      lastText.current = '';
      subs.current = [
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
              ? 'Kuch sunai nahi diya. Mic dabakar dobara boliye.'
              : PERMISSION_CODES.includes(code)
              ? 'Mic / speech permission allow karke mic dobara dabaiye.'
              : 'Voice nahi chali. Dobara try karein ya type karein.',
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
      setError('Voice nahi chali. Dobara try karein ya type karein.');
      return 'error';
    }
  }, [finish]);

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

  useEffect(
    () => () => {
      unsubscribe();
      if (SR) SR.stopListening?.().catch?.(() => {});
    },
    [],
  );

  return { listening, available, error, start, stop, clearError: () => setError('') };
}
