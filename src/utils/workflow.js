// =============================================
// AMBER AI – Vehicle workflow engine (config + helpers)
// Gate → Transport Manager → Dispatch / Unloading → Accounts → Gate exit
// =============================================
import { Alert, Platform, ToastAndroid } from 'react-native';
import Colors from '../themes/colors';
import {
  ROLE as ENUM_ROLE,
  ROLE_LABELS,
  normalizeRole as normalizeEnumRole,
  getPrimaryRole,
} from '../config/roles';

// ---------- Roles ----------
// Values are the backend enum values. TM/DM/UM/AC/DRIVER are only
// short aliases used by the existing workflow screens.
export const ROLE = {
  ...ENUM_ROLE,
  TM: ENUM_ROLE.TRANSPORT_MANAGER,
  DM: ENUM_ROLE.DISPATCH,
  UM: ENUM_ROLE.LOADING,
  AC: ENUM_ROLE.ACCOUNT,
  DRIVER: ENUM_ROLE.DRIVER_TRANSPORTER,
};

export const ROLE_LABEL = {
  ...ROLE_LABELS,
  [ROLE.AC]: 'Accounts',
};

// Backend may send "SUPERADMIN", "GateSecurityStaff", "Transport Manager" ...
// Map all of them to the canonical enum value.
export const normalizeRole = role => normalizeEnumRole(role);

// Admin-level roles (dashboard / full workflow access)
export const ELEVATED_ROLES = [
  ROLE.SUPERADMIN,
  ROLE.ADMIN,
  ROLE.DIRECTOR,
  ROLE.HOD,
  // Fleet Controller can do every Gate / TM / Dispatch / Accounts step
  ROLE.FLEET_CONTROLLER,
];
export const isElevated = role => ELEVATED_ROLES.includes(normalizeRole(role));

// Dashboard route for each role
export const HOME_ROUTE = {
  [ROLE.SUPERADMIN]: 'Dashboard',
  [ROLE.ADMIN]: 'Dashboard',
  [ROLE.DIRECTOR]: 'DirectorDashboard',
  [ROLE.HOD]: 'Dashboard',
  [ROLE.TRANSPORT_MANAGER]: 'TransportManagerDashboard',
  [ROLE.DISPATCH]: 'DispatchManagerDashboard',
  [ROLE.LOADING]: 'VehicleWorkflow',
  [ROLE.EMPLOYEE]: 'Dashboard',
  [ROLE.ACCOUNT]: 'AccountsDashboard',
  [ROLE.GATE]: 'GateDashboard',
  [ROLE.DRIVER_TRANSPORTER]: 'DriverDashboard',
  [ROLE.FLEET_CONTROLLER]: 'FleetDashboard',
};

// ---------- Acknowledgement (SLA) time, minutes ----------
// Defaults only. Real values come from Admin → Masters → Acknowledgement Time
// (GET /sla-times, loaded by utils/slaTimes.js) and are written in place here,
// so FLOWS[..].sla, slaOf() and GATE_WAIT_LIMIT always hold the master values.
export const SLA = { gate: 30, assign: 30, loading: 180, billing: 30, exit: 30 };

const fmtSla = m => (m % 60 === 0 && m >= 60 ? `${m / 60} hr${m > 60 ? 's' : ''}` : `${m} min`);

// ---------- Flows ----------
export const FLOWS = {
  Outward: {
    key: 'Outward',
    icon: 'truck-delivery-outline',
    color: Colors.primary,
    gradient: Colors.gradients.green,
    short: 'Comes to LOAD our goods for a customer',
    get help() {
      return `Gate → Transport Mgr allocates customer (${fmtSla(SLA.assign)}) → Dispatch loads (${fmtSla(SLA.loading)}) → Accounts bill & docs (${fmtSla(SLA.billing)}) → Gate exit → customer journey.`;
    },
    stages: [
      'Awaiting Allocation',
      'Loading',
      'Accounts Clearance',
      'Ready for Exit',
      'Exited',
    ],
    owners: [ROLE.TM, ROLE.DM, ROLE.AC, ROLE.GATE],
    actions: [
      'Allocate vehicle',
      'Loading complete',
      'Clear bill & docs',
      'Final gate exit',
    ],
    icons: [
      'account-arrow-right-outline',
      'package-variant',
      'file-check-outline',
      'logout-variant',
    ],
    sla: [30, 180, 30, 30],
  },
  Inward: {
    key: 'Inward',
    icon: 'package-down',
    color: Colors.info,
    gradient: [Colors.info, Colors.primary2],
    short: 'Brings raw material / machinery to UNLOAD',
    get help() {
      return `Gate → Transport Mgr assigns Unloading Mgr (${fmtSla(SLA.assign)}) → Unloading (${fmtSla(SLA.loading)}) → Gate exit. No billing, no customer journey.`;
    },
    stages: ['Awaiting Assignment', 'Unloading', 'Ready for Exit', 'Exited'],
    owners: [ROLE.TM, ROLE.UM, ROLE.GATE],
    actions: ['Assign Unloading Mgr', 'Unloading complete', 'Final gate exit'],
    icons: [
      'account-arrow-right-outline',
      'package-variant-closed',
      'logout-variant',
    ],
    sla: [30, 180, 30],
  },
};

export const OTHERS_INFO = {
  key: 'Others',
  icon: 'car-side',
  gradient: Colors.gradients.purple,
  short: 'Director / company car, visitor, bike – no loading',
  help: 'Only a visitor log with entry & exit time. No SLA workflow.',
};

export const COMPANIES = ['Press', 'Packagers'];
export const VISITOR_TYPES = ['Car', 'Bike', 'Scooter', 'Tempo'];
export const CUSTOMERS = [
  'Sharma Prints',
  'Agra Pack Co.',
  'Gurugram Foods',
  'Lucknow Traders',
];
export const STAFF = {
  [ROLE.DM]: ['Sunil Yadav', 'Vikas Sharma'],
  [ROLE.UM]: ['Mohan Lal', 'Rakesh Tiwari'],
};

export let GATE_WAIT_LIMIT = SLA.gate; // min – driver waiting at gate before alert (master: gate)

// Write master values ({ gate, assign, loading, billing, exit }) into SLA,
// FLOWS[..].sla and GATE_WAIT_LIMIT.
export const setSlaMinutes = (minutes = {}) => {
  Object.keys(SLA).forEach(k => {
    const v = Number(minutes[k]);
    if (Number.isFinite(v) && v > 0) SLA[k] = v;
  });
  FLOWS.Outward.sla.splice(0, FLOWS.Outward.sla.length, SLA.assign, SLA.loading, SLA.billing, SLA.exit);
  FLOWS.Inward.sla.splice(0, FLOWS.Inward.sla.length, SLA.assign, SLA.loading, SLA.exit);
  GATE_WAIT_LIMIT = SLA.gate;
};
export const DETENTION_LIMIT = 60; // min – at customer before flagged

// ---------- Driver trip states ----------
export const DRIVER_STATES = [
  'On the way to factory',
  'Waiting at gate',
  'Inside factory',
  'Going to customer',
  'At customer – unloading',
  'Returning to company',
  'Trip completed',
];

export const DRIVER_ACTIONS = {
  0: {
    hi: 'गेट पर पहुँच गया',
    en: 'Reached Gate',
    icon: 'gate',
  },
  3: {
    hi: 'ग्राहक के स्थान पर पहुँच गया',
    en: 'Reached customer location',
    icon: 'map-marker-check-outline',
  },
  4: {
    hi: 'माल उतर गया – कंपनी के लिए निकल रहा हूँ',
    en: 'Unloaded – leaving for company',
    icon: 'package-variant-closed',
  },
  5: {
    hi: 'कंपनी पहुँच गया',
    en: 'Reached company',
    icon: 'factory',
  },
};

// ---------- Vehicle helpers ----------
export const flowOf = v => FLOWS[v.cat];
export const ownerOf = v => flowOf(v).owners[v.st];
export const stageOf = v => flowOf(v).stages[v.st];
export const slaOf = v => flowOf(v).sla[v.st];
export const actionOf = v => flowOf(v).actions[v.st];
export const isOpen = v => v.st < flowOf(v).stages.length - 1;
export const canAct = (v, me) =>
  isOpen(v) && (isElevated(me) || ownerOf(v) === me);

// ---------- Time helpers ----------
export const minsSince = (ts, now = Date.now()) =>
  Math.max(0, (now - ts) / 60000);
export const fmtDur = mins => {
  const m = Math.max(0, Math.floor(mins));
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
};
export const fmtTime = ts => {
  const d = new Date(ts);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
};
export const isLate = (v, now) => isOpen(v) && minsSince(v.ts, now) > slaOf(v);
export const turnaround = v =>
  (v.history[v.history.length - 1][1] - v.history[0][1]) / 60000;

// Notification visible to role? (no role = everyone, admin-level = everything)
export const visibleFor = (n, me) =>
  !n.role || n.role === me || isElevated(me);

// ---------- Toast ----------
export const toast = msg => {
  if (Platform.OS === 'android') {
    ToastAndroid.show(msg, ToastAndroid.SHORT);
  } else {
    Alert.alert('Amber AI', msg);
  }
};

// ---------- Seed (demo) data ----------
export const ago = min => Date.now() - min * 60000;

// Home dashboard route for a user object (or role string). Used by "back" fallbacks.
export const homeRouteFor = userOrRole =>
  HOME_ROUTE[normalizeRole(getPrimaryRole(userOrRole))] || 'Dashboard';
