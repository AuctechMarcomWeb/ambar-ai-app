// Who is doing what on a trip – used by the driver's dashboard card and
// the Trip Timeline screen. Everything is derived from the trip returned by
// /trips/my-active-trip or /trips/:id (populated users + logs).

const hasLog = (trip, action) =>
  (trip?.logs || []).some(l => l.action === action);

const logOf = (trip, action) =>
  (trip?.logs || []).find(l => l.action === action) || null;

const qtyText = (qty, unit) =>
  qty !== null && qty !== undefined && qty !== ''
    ? `${qty} ${unit || ''}`.trim()
    : '';

// state: 'done' | 'active' (working on it now) | 'waiting' (their turn, not started) | 'pending' (later)
export const STATE_TEXT = {
  done: 'Done · पूरा',
  active: 'In progress · चल रहा है',
  waiting: 'Their turn · इनकी बारी',
  pending: 'Later · बाद में',
};

/**
 * Team rows in trip order. Each row:
 * { key, role, roleHi, icon, person, state, at, detail }
 */
export const getTeamStatus = trip => {
  if (!trip) return [];
  const s = trip.status;
  const after = list => !list.includes(s); // status moved past this team

  const loadingStarted = hasLog(trip, 'LOADING_STARTED');
  const startLog = logOf(trip, 'LOADING_STARTED');

  const tmMaterial = [
    trip.materialDescription,
    qtyText(trip.quantity, trip.unit),
  ]
    .filter(Boolean)
    .join(' · ');
  const loaded = [trip.actualMaterial, qtyText(trip.actualQuantity, trip.unit)]
    .filter(Boolean)
    .join(' · ');

  return [
    {
      key: 'gate',
      role: 'Gate Security',
      roleHi: 'गेट गार्ड',
      icon: 'shield-account-outline',
      person: trip.gateInUser?.name || '',
      state: trip.gateInAt
        ? 'done'
        : s === 'ARRIVED_AT_FACTORY'
        ? 'waiting'
        : 'pending',
      at: trip.gateInAt,
      detail: trip.gateInAt ? 'Gate-In done · गेट-इन हो गया' : '',
    },
    {
      key: 'tm',
      role: 'Transport Manager',
      roleHi: 'ट्रांसपोर्ट मैनेजर',
      icon: 'account-tie-outline',
      person: trip.assignedByUser?.name || '',
      state: trip.assignedAt
        ? 'done'
        : s === 'GATE_IN_COMPLETE'
        ? 'waiting'
        : 'pending',
      at: trip.assignedAt,
      detail: trip.assignedAt
        ? [tmMaterial, trip.deliveryLocation].filter(Boolean).join(' → ')
        : '',
    },
    {
      key: 'dm',
      role: 'Dispatch Manager',
      roleHi: 'डिस्पैच मैनेजर',
      icon: 'account-hard-hat-outline',
      person: trip.loadingByUser?.name || trip.dispatchManager?.name || '',
      state: trip.loadingAt
        ? 'done'
        : s === 'TRIP_ASSIGNED'
        ? loadingStarted
          ? 'active'
          : 'waiting'
        : 'pending',
      at: trip.loadingAt || (loadingStarted ? startLog?.performedAt : null),
      detail: trip.loadingAt
        ? loaded || 'Loading complete · माल लोड हो गया'
        : loadingStarted
        ? 'Loading started · लोडिंग शुरू'
        : '',
    },
    {
      key: 'ac',
      role: 'Accounts',
      roleHi: 'अकाउंट्स (बिल)',
      icon: 'file-document-outline',
      person: trip.billGeneratedByUser?.name || '',
      state: trip.billGeneratedAt
        ? 'done'
        : s === 'LOADING_COMPLETE'
        ? 'waiting'
        : 'pending',
      at: trip.billGeneratedAt,
      detail: trip.billNumber ? `Bill ${trip.billNumber}` : '',
    },
    {
      key: 'exit',
      role: 'Gate Exit',
      roleHi: 'गेट से बाहर',
      icon: 'logout-variant',
      person: trip.gateOutByUser?.name || '',
      state:
        trip.gateOutAt ||
        after([
          'ARRIVED_AT_FACTORY',
          'GATE_IN_COMPLETE',
          'TRIP_ASSIGNED',
          'LOADING_COMPLETE',
          'BILL_GENERATED',
        ])
          ? 'done'
          : s === 'BILL_GENERATED'
          ? 'waiting'
          : 'pending',
      at: trip.gateOutAt,
      detail: trip.gateOutAt ? 'Trip to customer started · ट्रिप शुरू' : '',
    },
  ];
};

/** The team the driver is waiting on right now (null when it is the driver's turn). */
export const currentTeam = trip =>
  getTeamStatus(trip).find(
    t => t.state === 'waiting' || t.state === 'active',
  ) || null;

// ---------- full log timeline ----------

// First match wins – Fleet Controller first so their steps are tracked as theirs
const ROLE_NAME = {
  FLEET_CONTROLLER: 'Fleet Controller',
  GATE: 'Gate',
  TRANSPORT_MANAGER: 'Transport Manager',
  DISPATCH: 'Dispatch Manager',
  ACCOUNT: 'Accounts',
  DRIVER_TRANSPORTER: 'Driver',
  ADMIN: 'Admin',
  SUPERADMIN: 'Admin',
  HOD: 'HOD',
};

export const ACTION_TEXT = {
  ARRIVED_AT_FACTORY: ['Arrived at factory', 'फैक्ट्री पहुँचे', 'factory'],
  GATE_IN: ['Gate-In done', 'गेट-इन हुआ', 'login-variant'],
  TRIP_ASSIGNED: [
    'Trip assigned',
    'ट्रिप असाइन हुई',
    'clipboard-check-outline',
  ],
  DISPATCH_EDIT: ['Trip details updated', 'जानकारी बदली गई', 'pencil-outline'],
  ACKNOWLEDGE_DELAY: ['Delay noted', 'देरी दर्ज हुई', 'clock-alert-outline'],
  LOADING_STARTED: ['Loading started', 'लोडिंग शुरू', 'progress-wrench'],
  LOADING_COMPLETE: [
    'Loading complete',
    'माल लोड हुआ',
    'package-variant-closed',
  ],
  BILL_GENERATED: ['Bill generated', 'बिल बना', 'file-document-outline'],
  GATE_OUT: ['Gate exit', 'गेट से बाहर', 'logout-variant'],
  IN_TRANSIT: ['On the way', 'रास्ते में', 'truck-fast-outline'],
  ARRIVED_AT_CUSTOMER: [
    'Reached customer',
    'कस्टमर के पास पहुँचे',
    'map-marker-check-outline',
  ],
  UNLOADING_COMPLETE: ['Unloading done', 'माल उतारा', 'package-variant'],
  RETURN_TO_FACTORY: [
    'Returning to factory',
    'फैक्ट्री वापसी',
    'home-export-outline',
  ],
  TRIP_COMPLETE: ['Trip complete', 'ट्रिप पूरी', 'flag-checkered'],
  EXPENSE_ADDED: ['Expense added', 'खर्चा जोड़ा', 'cash'],
  CANCELLED: ['Trip cancelled', 'ट्रिप रद्द', 'close-circle-outline'],
};

// Edited / cancelled steps (metadata.step from trip corrections)
const CORRECTION_TEXT = {
  GATE_IN: ['Gate-In', 'गेट-इन'],
  ASSIGN: ['Assignment', 'असाइनमेंट'],
  LOADING: ['Loading', 'लोडिंग'],
  BILL: ['Bill', 'बिल'],
  GATE_OUT: ['Gate-Out', 'गेट-आउट'],
  LOADING_START: ['Loading start', 'लोडिंग शुरू'],
};

const parseMeta = m => {
  if (!m) return null;
  if (typeof m === 'object') return m;
  try {
    return JSON.parse(m);
  } catch (e) {
    return null;
  }
};

/**
 * Trip logs as timeline events (oldest first).
 * { id, title, titleHi, icon, by, byRole, isMe, at, note }
 */
export const getTimelineEvents = (trip, myUserId) =>
  (trip?.logs || []).map(log => {
    const meta = parseMeta(log.metadata);
    const key = meta?.type === 'DISPATCH_EDIT' ? 'DISPATCH_EDIT' : log.action;
    // Corrections: a role edited / cancelled its own step
    const fix = CORRECTION_TEXT[meta?.step];
    const [title, titleHi, icon] =
      fix && meta?.type === 'EDIT'
        ? [`${fix[0]} edited`, `${fix[1]} बदला गया`, 'pencil-outline']
        : meta?.type === 'UNDO' && meta?.step === 'LOADING_START'
        ? [
            meta.movementCategory === 'INLOADING'
              ? 'Unloading start reverted'
              : 'Loading start reverted',
            meta.movementCategory === 'INLOADING'
              ? 'अनलोडिंग शुरू वापस ली'
              : 'लोडिंग शुरू वापस ली',
            'undo-variant',
          ]
        : fix && meta?.type === 'UNDO'
        ? [
            meta.toStatus === 'CANCELLED'
              ? 'Gate entry cancelled'
              : `${fix[0]} cancelled`,
            meta.toStatus === 'CANCELLED'
              ? 'गेट एंट्री रद्द'
              : `${fix[1]} रद्द`,
            'undo-variant',
          ]
        : ACTION_TEXT[key] || [
            String(log.action || '').replace(/_/g, ' '),
            '',
            'circle-small',
          ];
    const roles = log.performer?.roles || [];
    const roleKey = Object.keys(ROLE_NAME).find(r => roles.includes(r));
    const isMe = !!myUserId && log.performedBy === myUserId;
    return {
      id: log.id,
      title,
      titleHi,
      icon,
      by: isMe ? 'You · आप' : log.performer?.name || '',
      byRole: isMe ? '' : ROLE_NAME[roleKey] || '',
      isMe,
      at: log.performedAt,
      note:
        key === 'ACKNOWLEDGE_DELAY'
          ? trip.delayReason || log.note || ''
          : log.note || '',
    };
  });

/** "2:45 PM · 18 Dec" */
export const fmtWhen = value => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const today = new Date().toDateString() === d.toDateString();
  return today
    ? time
    : `${time} · ${d.toLocaleDateString([], {
        day: '2-digit',
        month: 'short',
      })}`;
};
