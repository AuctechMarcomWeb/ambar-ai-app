import { createSlice } from '@reduxjs/toolkit';
import {
  ROLE,
  ROLE_LABEL,
  FLOWS,
  DRIVER_STATES,
  GATE_WAIT_LIMIT,
  ago,
  fmtDur,
  fmtTime,
  minsSince,
  slaOf,
} from '../../utils/workflow';

// ---------- Seed (demo) data ----------
const mk = (id, cat, no, tr, co, dest, st, m, extra = {}) => ({
  id,
  cat,
  no,
  tr,
  co,
  dest,
  st,
  ts: ago(m),
  cu: null,
  as: '-',
  driver: '-',
  mobile: '',
  employee: '-',
  history: [['Gate reported (Zero Time)', ago(m + 30)]],
  ...extra,
});

const seedVehicles = () => [
  mk('MV-1041', 'Outward', 'UP32 AB 4410', 'Shree Roadlines', 'Press', 'Delhi', 0, 41, { driver: 'Mahesh' }),
  mk('MV-1042', 'Outward', 'UP78 CT 2231', 'Kanpur Carriers', 'Packagers', 'Lucknow', 1, 165, {
    cu: 'Sharma Prints', as: 'Sunil Yadav', driver: 'Suresh', location: 'Aminabad, Lucknow',
    material: 'Corrugated boxes', qty: '1200', unit: 'Pieces', loadingStartedAt: ago(150),
  }),
  mk('MV-1048', 'Outward', 'UP32 MN 7781', 'Shree Roadlines', 'Press', 'Kanpur', 1, 20, {
    cu: 'Lucknow Traders', as: 'Vikas Sharma', driver: 'Ramesh', location: 'Kidwai Nagar, Kanpur',
    material: 'Printed cartons', qty: '800', unit: 'Pieces', remarks: 'Stack carefully',
  }),
  mk('MV-1043', 'Outward', 'HR55 K 9082', 'Om Logistics', 'Press', 'Gurugram', 2, 6, {
    cu: 'Gurugram Foods', as: 'Sunil Yadav', driver: 'Pappu', location: 'Sector 18, Gurugram',
    material: 'Food packaging rolls', qty: '40', unit: 'Bags', loadedQty: '40', loadedAt: ago(6),
  }),
  mk('MV-1044', 'Outward', 'UP32 FT 0718', 'Own Fleet', 'Packagers', 'Agra', 0, 12),
  mk('MV-1045', 'Inward', 'UP80 BT 7765', 'Kanpur Carriers', 'Press', 'Kanpur (paper rolls)', 0, 18),
  mk('MV-1046', 'Inward', 'RJ14 GA 3321', 'Om Logistics', 'Packagers', 'Jaipur (machinery)', 1, 70, { as: 'Mohan Lal' }),
  mk('MV-1047', 'Outward', 'UP32 KL 2210', 'Shree Roadlines', 'Press', 'Kanpur', 3, 8, { cu: 'Lucknow Traders', as: 'Vikas Sharma' }),
];

const mkT = (id, no, tr, co, cat, dest, cu, drv, mob, st, o = {}) => ({
  id, no, tr, co, cat, dest, cu, drv, mob, st,
  vid: null, gt: null, rt: null, ut: null, lt: null, esc: false, log: [],
  ...o,
});

const seedTrips = () => [
  mkT('T-01', 'UP32 GH 5050', 'Own Fleet', 'Press', 'Outward', 'Delhi', 'Sharma Prints', 'Mahesh Singh', '9876500008', 0),
  mkT('T-02', 'UP80 CD 1122', 'Kanpur Carriers', 'Packagers', 'Inward', 'Kanpur (paper rolls)', null, 'Suresh Kumar', '9876500009', 1, {
    gt: ago(26),
    log: [['Reached gate – alert sent to Gate Security', ago(26)]],
  }),
  mkT('T-03', 'UP78 ZX 4040', 'Om Logistics', 'Press', 'Outward', 'Gurugram', 'Gurugram Foods', 'Raju Yadav', '9811100077', 4, { rt: ago(95) }),
  mkT('T-04', 'HR38 PL 6006', 'Own Fleet', 'Packagers', 'Outward', 'Agra', 'Agra Pack Co.', 'Pappu Lal', '9811100078', 3, { lt: ago(50) }),
];

const initialState = {
  seq: 1048,
  nseq: 10,
  vehicles: seedVehicles(),
  visitors: [
    { id: 'VS-2', no: 'UP32 CD 0001', ty: 'Car', nm: 'Mr. Kapoor', meet: 'Director', co: 'Press', en: ago(95), ex: null },
    { id: 'VS-1', no: 'UP32 Q 5521', ty: 'Bike', nm: 'Vendor – Raju', meet: 'Store Manager', co: 'Packagers', en: ago(210), ex: ago(150) },
  ],
  trips: seedTrips(),
  notifications: [
    { id: 'N-3', text: 'Vehicle UP32 AB 4410 crossed 30-min allocation SLA', kind: 'bad', role: null, at: ago(10) },
    { id: 'N-2', text: 'UP80 CD 1122 (Inward) – driver reached gate. Take vehicle inside.', kind: 'bad', role: ROLE.GATE, at: ago(26) },
    { id: 'N-1', text: 'HR55 K 9082 → Accounts Clearance (Accounts notified)', kind: 'info', role: ROLE.AC, at: ago(6) },
  ],
  audit: [
    { at: ago(5), user: 'Transport Manager', mod: 'Outward vehicle', act: 'Stage change', rec: 'MV-1042', pv: 'Awaiting Allocation', nv: 'Loading' },
  ],
};

// ---------- internal helpers (mutate draft) ----------
const notify = (state, text, kind = 'info', role = null) => {
  state.nseq += 1;
  state.notifications.unshift({ id: `N-${state.nseq}`, text, kind, role, at: Date.now() });
  if (state.notifications.length > 60) state.notifications.length = 60;
};

const log = (state, user, mod, act, rec, pv = '-', nv = '-') => {
  state.audit.unshift({ at: Date.now(), user: user || 'System', mod, act, rec, pv, nv });
  if (state.audit.length > 200) state.audit.length = 200;
};

const openV = v => v.st < FLOWS[v.cat].stages.length - 1;
const hasActive = (state, no) =>
  state.vehicles.some(v => v.no === no && openV(v));

// ---------- slice ----------
const workflowSlice = createSlice({
  name: 'workflow',
  initialState,
  reducers: {
    // Gate Security registers an Outward / Inward vehicle → Zero Time
    registerVehicle: (state, { payload }) => {
      const no = String(payload.no || '').trim().toUpperCase();
      if (!no || hasActive(state, no)) return;
      state.seq += 1;
      const id = `MV-${state.seq}`;
      const now = Date.now();
      state.vehicles.unshift({
        id,
        cat: payload.cat,
        no,
        tr: payload.tr || '-',
        co: payload.co || 'Press',
        dest: payload.dest || '-',
        driver: payload.driver || '-',
        mobile: payload.mobile || '',
        employee: payload.employee || '-',
        cu: null,
        as: '-',
        st: 0,
        ts: now,
        history: [['Gate reported (Zero Time)', now]],
      });
      log(state, payload.user, `${payload.cat} vehicle`, 'Create', id, '-', 'Gate reported');
      notify(state, `${no} (${payload.cat}) reported at gate – ${payload.cat === 'Outward' ? 'allocate customer' : 'assign Unloading Manager'}`, 'info', ROLE.TM);
    },

    // Responsible role completes current stage → next owner gets a fresh SLA timer
    advanceVehicle: (state, { payload }) => {
      const v = state.vehicles.find(x => x.id === payload.id);
      if (!v || !openV(v)) return;
      const f = FLOWS[v.cat];
      let label = f.actions[v.st];
      if (v.st === 0) {
        v.as = payload.assignee || '-';
        if (v.cat === 'Outward') v.cu = payload.customer || null;
        label += ` → ${v.as}${v.cu && v.cat === 'Outward' ? ` (${v.cu})` : ''}`;
      }
      if (v.cat === 'Outward' && v.st === 2) {
        v.invoice = payload.invoice;
        label += ` (Bill ${payload.invoice})`;
      }
      if (payload.note) label += ` · ${payload.note}`;
      if (payload.extra) Object.assign(v, payload.extra); // material, qty, loaded details…
      const prev = f.stages[v.st];
      const now = Date.now();
      v.st += 1;
      v.ts = now;
      v.history.push([label, now]);
      log(state, payload.user, `${v.cat} vehicle`, 'Stage change', v.id, prev, f.stages[v.st]);

      if (openV(v)) {
        const owner = f.owners[v.st];
        notify(state, `${v.no} → ${f.stages[v.st]} (${ROLE_LABEL[owner]} notified)`, 'info', owner);
      } else {
        notify(state, `${v.no} exited. ${v.cat === 'Outward' ? 'Customer journey started' : 'Inward movement closed'}`, 'ok');
        // Link with driver trip
        const t = state.trips.find(x => x.vid === v.id);
        if (t) {
          if (v.cat === 'Outward') {
            t.st = 3;
            t.lt = now;
            t.log.push(['Left factory – going to customer', now]);
          } else {
            t.st = 6;
            t.log.push(['Unloaded & exited – trip completed', now]);
          }
        }
      }
    },

    // Dispatch edits details given by Transport Manager (e.g. 500 KG → 300 KG). Audit-logged, TM notified.
    updateVehicleDetails: (state, { payload }) => {
      const v = state.vehicles.find(x => x.id === payload.id);
      if (!v || !openV(v)) return;
      const LABELS = { material: 'Material', qty: 'Qty', unit: 'Unit', location: 'Location', remarks: 'Remarks' };
      const changes = [];
      Object.keys(LABELS).forEach(k => {
        const nv = payload.changes?.[k];
        if (nv === undefined) return;
        const pv = v[k] || '';
        if (String(nv).trim() === String(pv).trim()) return;
        changes.push({ k, pv: pv || '-', nv: String(nv).trim() || '-' });
        v[k] = String(nv).trim();
      });
      if (!changes.length) return;
      const now = Date.now();
      const text = changes.map(c => `${LABELS[c.k]} ${c.pv} → ${c.nv}`).join(', ');
      v.history.push([`Details edited by ${payload.by || 'Dispatch Manager'} – ${text}`, now]);
      changes.forEach(c => log(state, payload.user, `${v.cat} vehicle`, `Edit ${LABELS[c.k]}`, v.id, c.pv, c.nv));
      notify(state, `${v.no}: ${payload.by || 'Dispatch Manager'} changed ${text}`, 'info', ROLE.TM);
    },

    // Dispatch / Unloading Manager starts work (stage stays the same, SLA keeps running)
    startLoading: (state, { payload }) => {
      const v = state.vehicles.find(x => x.id === payload.id);
      if (!v || v.st !== 1 || v.loadingStartedAt) return;
      const now = Date.now();
      v.loadingStartedAt = now;
      v.history.push([v.cat === 'Outward' ? 'Loading started' : 'Unloading started', now]);
      log(state, payload.user, `${v.cat} vehicle`, 'Start', v.id, 'Waiting', 'In progress');
    },

    // Others / visitors – only an entry & exit log
    registerVisitor: (state, { payload }) => {
      const no = String(payload.no || '').trim().toUpperCase();
      if (!no) return;
      state.nseq += 1;
      state.visitors.unshift({
        id: `VS-${state.nseq}`,
        no,
        ty: payload.ty || 'Car',
        nm: payload.nm,
        meet: payload.meet || '-',
        co: payload.co || 'Press',
        en: Date.now(),
        ex: null,
      });
      log(state, payload.user, 'Visitor log', 'Entry', no);
    },
    visitorExit: (state, { payload }) => {
      const x = state.visitors.find(v => v.id === payload.id);
      if (!x || x.ex) return;
      x.ex = Date.now();
      log(state, payload.user, 'Visitor log', 'Exit', x.no);
    },

    // Driver app button
    driverAction: (state, { payload }) => {
      const t = state.trips.find(x => x.id === payload.id);
      if (!t) return;
      const n = Date.now();
      const prev = DRIVER_STATES[t.st];
      const both = msg => [ROLE.TM, ROLE.ADMIN, ROLE.SUPERADMIN, ROLE.DIRECTOR, ROLE.HOD].forEach(r => notify(state, msg, 'ok', r));
      if (t.st === 0) {
        t.st = 1;
        t.gt = n;
        t.log.push(['Reached gate – alert sent to Gate Security', n]);
        notify(state, `🚛 ${t.no} (${t.cat}) – driver ${t.drv} reached gate. Take vehicle inside.`, 'bad', ROLE.GATE);
      } else if (t.st === 3) {
        t.st = 4;
        t.rt = n;
        t.log.push([`Reached ${t.dest}`, n]);
        both(`📍 ${t.no} reached ${t.dest} at ${fmtTime(n)}`);
      } else if (t.st === 4) {
        t.st = 5;
        t.ut = n;
        t.log.push(['Unloaded – leaving for company', n]);
        both(`✅ ${t.no} unloaded at ${t.dest}. Detention ${fmtDur((n - t.rt) / 60000)}`);
      } else if (t.st === 5) {
        t.st = 6;
        t.log.push(['Reached company – trip completed', n]);
      } else {
        return;
      }
      log(state, payload.user || t.drv, 'Driver app', 'Update', t.no, prev, DRIVER_STATES[t.st]);
    },

    // Driver app "Arrived at Factory" → shows on Gate dashboard (waiting at gate)
    driverArrived: (state, { payload }) => {
      const no = String(payload.no || '').trim().toUpperCase();
      if (!no) return;
      const n = Date.now();
      let t = state.trips.find(x => x.no === no && x.st < 6);
      if (t && t.st >= 1) return; // already at gate / inside
      if (!t) {
        state.nseq += 1;
        t = {
          id: `T-${state.nseq}`, no, tr: payload.tr || 'Own Fleet', co: payload.co || 'Press',
          cat: payload.cat || 'Outward', dest: payload.dest || '-', cu: payload.cu || null,
          drv: payload.driver || 'Driver', mob: payload.mobile || '', st: 0,
          vid: null, gt: null, rt: null, ut: null, lt: null, esc: false, log: [],
        };
        state.trips.unshift(t);
      }
      t.st = 1;
      t.gt = n;
      t.esc = false;
      t.log.push(['Arrived at factory – alert sent to Gate Security', n]);
      log(state, t.drv, 'Driver app', 'Arrived at factory', t.no, 'On the way', 'Waiting at gate');
      notify(state, `🚛 ${t.no} – driver ${t.drv} arrived at factory gate. Allow inside.`, 'bad', ROLE.GATE);
    },

    // Gate takes a waiting driver vehicle inside → creates factory movement
    takeInside: (state, { payload }) => {
      const t = state.trips.find(x => x.id === payload.id);
      if (!t || t.st !== 1 || hasActive(state, t.no)) return;
      // Gate may correct company / movement category / location in the entry modal
      if (payload.cat && FLOWS[payload.cat]) t.cat = payload.cat;
      if (payload.co) t.co = payload.co;
      state.seq += 1;
      const vid = `MV-${state.seq}`;
      const n = Date.now();
      state.vehicles.unshift({
        id: vid,
        cat: t.cat,
        no: t.no,
        tr: t.tr,
        co: t.co,
        gateLocation: payload.location || '-',
        dest: t.dest,
        driver: t.drv,
        mobile: t.mob,
        employee: '-',
        cu: t.cu || null,
        as: '-',
        st: 0,
        ts: n,
        history: [['Gate reported (Zero Time) – taken inside', n]],
      });
      t.vid = vid;
      t.st = 2;
      t.log.push(['Gate Security took vehicle inside', n]);
      log(state, payload.user, `${t.cat} vehicle`, 'Create', vid, 'Waiting at gate', 'Inside');
      notify(state, `${t.no} (${t.cat}) is inside – ${t.cat === 'Outward' ? 'allocate customer' : 'assign Unloading Manager'}`, 'info', ROLE.TM);
    },

    // Periodic check – driver waiting at gate for 30+ min → Director alert
    checkEscalations: state => {
      const now = Date.now();
      state.trips
        .filter(t => t.st === 1 && !t.esc && t.gt && (now - t.gt) / 60000 > GATE_WAIT_LIMIT)
        .forEach(t => {
          t.esc = true;
          log(state, 'System', 'Driver app', 'Escalation', t.no, 'Waiting at gate', 'Escalated to Director');
          notify(state, `⚠ ${t.no} (${t.drv}) waiting at gate for 30+ min – not taken inside`, 'bad', ROLE.DIRECTOR);
        });
    },

    // Shared delay acknowledgement for Transport Manager & Dispatch Manager.
    // Only allowed once the current stage has actually crossed its SLA.
    acknowledgeDelay: (state, { payload }) => {
      const v = state.vehicles.find(x => x.id === payload.id);
      if (!v || !openV(v)) return;
      if (minsSince(v.ts) <= slaOf(v)) return;

      const now = Date.now();
      const who = payload.user || 'User';
      const reason = String(payload.reason || '').trim();
      const role = payload.role || ROLE.ADMIN;

      v.ack = { by: who, role, at: now, reason, stage: v.st };
      v.history.push([
        `Delay acknowledged by ${who}${reason ? ` – ${reason}` : ''}`,
        now,
      ]);
      log(
        state,
        who,
        `${v.cat} vehicle`,
        'Acknowledge delay',
        v.id,
        'SLA breached',
        'Acknowledged',
      );
      // Visible to both roles (global notification).
      notify(
        state,
        `${v.no} delay acknowledged by ${who}${reason ? `: ${reason}` : ''}`,
        'info',
      );
    },

    dismissNotification: (state, { payload }) => {
      state.notifications = state.notifications.filter(n => n.id !== payload);
    },
    clearNotifications: (state, { payload: role }) => {
      state.notifications = state.notifications.filter(
        n => n.role && n.role !== role,
      );
    },
    resetWorkflow: () => initialState,
  },
});

export const {
  registerVehicle,
  advanceVehicle,
  startLoading,
  updateVehicleDetails,
  registerVisitor,
  visitorExit,
  driverAction,
  driverArrived,
  takeInside,
  checkEscalations,
  acknowledgeDelay,
  dismissNotification,
  clearNotifications,
  resetWorkflow,
} = workflowSlice.actions;

export default workflowSlice.reducer;
