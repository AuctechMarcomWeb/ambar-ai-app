// Amber AI reads its answers aloud (@mhpdev/react-native-speech, phone's own TTS).
// Romanised Hinglish sounds best with the Indian-English voice; Devanagari text
// uses the Hindi voice. The native module is loaded on first use, so a build
// without it just hides the speaker instead of crashing.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

let Speech = null;
let tried = false;
const loadSpeech = () => {
  if (tried) return Speech;
  tried = true;
  try {
    const mod = require('@mhpdev/react-native-speech');
    Speech = mod?.default || null;
  } catch (e) {
    Speech = null;
  }
  return Speech;
};

// Make the text pleasant to hear
const forSpeech = text =>
  String(text || '')
    .replace(/[*_#`>|]/g, ' ')
    .replace(/₹\s?([\d,]+(?:\.\d+)?)/g, '$1 rupees')
    .replace(/\s*[•·]\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * const speaker = useSpeaker()
 * speaker.speak(id, text) – reads text (stops anything playing first)
 * speaker.stop()
 * speaker.speakingId – id being read now, or null
 * speaker.available – false when the app was built without the module
 */
export default function useSpeaker() {
  const [speakingId, setSpeakingId] = useState(null);
  const [available, setAvailable] = useState(true);
  const current = useRef(null);
  const utterance = useRef(null); // native utterance id now playing
  const subs = useRef([]);

  const attach = useCallback(sp => {
    if (subs.current.length) return;
    // ignore events from an earlier utterance that was just stopped
    const done = e => {
      if (e?.id && utterance.current && e.id !== utterance.current) return;
      utterance.current = null;
      current.current = null;
      setSpeakingId(null);
    };
    subs.current = [sp.onFinish(done), sp.onStopped(done), sp.onError(done)];
  }, []);

  const stop = useCallback(async () => {
    utterance.current = null;
    current.current = null;
    setSpeakingId(null);
    try {
      await Speech?.stop();
    } catch (e) {
      // ignore
    }
  }, []);

  const speak = useCallback(
    async (id, text) => {
      const sp = loadSpeech();
      if (!sp) {
        setAvailable(false);
        return false;
      }
      const say = forSpeech(text).slice(0, Math.min(sp.maxInputLength || 3900, 3900));
      if (!say) return false;
      try {
        attach(sp);
        await sp.stop();
        current.current = id;
        setSpeakingId(id);
        utterance.current = 'pending';
        utterance.current = await sp.speakWithOptions(say, {
          language: /[\u0900-\u097F]/.test(say) ? 'hi-IN' : 'en-IN',
          rate: Platform.OS === 'ios' ? 0.52 : 1.0,
          pitch: 1.0,
          volume: 1.0,
          ducking: true,
        });
        return true;
      } catch (e) {
        utterance.current = null;
        current.current = null;
        setSpeakingId(null);
        return false;
      }
    },
    [attach],
  );

  useEffect(
    () => () => {
      subs.current.forEach(s => s?.remove?.());
      subs.current = [];
      Speech?.stop()?.catch?.(() => {});
    },
    [],
  );

  return { speak, stop, speakingId, available };
}
