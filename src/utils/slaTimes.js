// Acknowledgement (SLA) time from Admin → Masters → Acknowledgement Time.
// GET /sla-times → [{ key, minutes, ... }] → written into utils/workflow SLA,
// so every timer, "late" check and delay-reason prompt in the app uses it.
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { createAxiosInstance } from '../api/apiConfig';
import { setSlaMinutes } from './workflow';

const slaApi = createAxiosInstance('sla-times');
const MIN_GAP = 60 * 1000; // at most once a minute
const REFRESH = 5 * 60 * 1000; // and every 5 minutes while open
let lastLoad = 0;
let inFlight = null;

export const loadSlaTimes = async ({ force = false } = {}) => {
  if (inFlight) return inFlight;
  if (!force && Date.now() - lastLoad < MIN_GAP) return null;
  inFlight = (async () => {
    try {
      const res = await slaApi.get('/');
      const list = res?.data?.data || [];
      setSlaMinutes(Object.fromEntries(list.map(s => [s.key, s.minutes])));
      lastLoad = Date.now();
    } catch (e) {
      // keep the last known / default values
      console.log('SLA times load failed:', e?.message);
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
};

// Root navigator: load after login, when the app comes back, every 5 min.
export const useSlaTimesSync = enabled => {
  useEffect(() => {
    if (!enabled) return undefined;
    loadSlaTimes({ force: true });
    const sub = AppState.addEventListener('change', st => {
      if (st === 'active') loadSlaTimes();
    });
    const timer = setInterval(() => loadSlaTimes({ force: true }), REFRESH);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [enabled]);
};
