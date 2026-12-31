// ----------------------------------------------------
// ROLES (single source of truth for the frontend)
// Values MUST stay in sync with the backend Prisma enum:
// ambar-ai-backend/prisma/models/enums.prisma -> enum Role
// ----------------------------------------------------

export const ROLE = Object.freeze({
  SUPERADMIN: 'SUPERADMIN',
  ADMIN: 'ADMIN',
  HOD: 'HOD',
  DIRECTOR: 'DIRECTOR',
  TRANSPORT_MANAGER: 'TRANSPORT_MANAGER',
  DISPATCH: 'DISPATCH',
  GATE: 'GATE',
  LOADING: 'LOADING',
  ACCOUNT: 'ACCOUNT',
  EMPLOYEE: 'EMPLOYEE',
  DRIVER_TRANSPORTER: 'DRIVER_TRANSPORTER',
  FLEET_CONTROLLER: 'FLEET_CONTROLLER',
});

export const ALL_ROLES = Object.freeze(Object.values(ROLE));

export const ROLE_LABELS = Object.freeze({
  [ROLE.SUPERADMIN]: 'Super Admin',
  [ROLE.ADMIN]: 'Admin',
  [ROLE.HOD]: 'HOD',
  [ROLE.DIRECTOR]: 'Director',
  [ROLE.TRANSPORT_MANAGER]: 'Transport Manager',
  [ROLE.DISPATCH]: 'Dispatch',
  [ROLE.GATE]: 'Gate',
  [ROLE.LOADING]: 'Loading',
  [ROLE.ACCOUNT]: 'Accounts',
  [ROLE.EMPLOYEE]: 'Employee',
  [ROLE.DRIVER_TRANSPORTER]: 'Driver / Transporter',
  [ROLE.FLEET_CONTROLLER]: 'Fleet Controller',
});

// Old frontend names / human-readable names coming from the backend.
// Converts all of them to the canonical enum value.
const ROLE_ALIASES = {
  SUPERADMIN: ROLE.SUPERADMIN,
  SUPER_ADMIN: ROLE.SUPERADMIN,
  'System Administrator': ROLE.SUPERADMIN,
  'System Admin': ROLE.SUPERADMIN,
  ADMIN: ROLE.ADMIN,
  Administrator: ROLE.ADMIN,
  HOD: ROLE.HOD,
  HODs: ROLE.HOD,
  'Department Head': ROLE.HOD,
  ReportingSenior: ROLE.HOD,
  'Reporting Senior': ROLE.HOD,
  DIRECTOR: ROLE.DIRECTOR,
  Director: ROLE.DIRECTOR,
  TRANSPORT_MANAGER: ROLE.TRANSPORT_MANAGER,
  TRANSPORTMANAGER: ROLE.TRANSPORT_MANAGER,
  'Transport Manager': ROLE.TRANSPORT_MANAGER,
  DISPATCH: ROLE.DISPATCH,
  Dispatcher: ROLE.DISPATCH,
  'Dispatch Manager': ROLE.DISPATCH,
  DispatchManager: ROLE.DISPATCH,
  'Dispatch Personnel': ROLE.DISPATCH,
  'Dispatch Staff': ROLE.DISPATCH,
  DispatchPersonnel: ROLE.DISPATCH,
  GATE: ROLE.GATE,
  'Gate Security': ROLE.GATE,
  'Gate Staff': ROLE.GATE,
  'Security Staff': ROLE.GATE,
  'Gate and Security Staff': ROLE.GATE,
  GateSecurityStaff: ROLE.GATE,
  LOADING: ROLE.LOADING,
  'Loading Staff': ROLE.LOADING,
  'Unloading Staff': ROLE.LOADING,
  'Loading and Unloading Staff': ROLE.LOADING,
  LoadingUnloadingStaff: ROLE.LOADING,
  UnloadingManager: ROLE.LOADING,
  ACCOUNT: ROLE.ACCOUNT,
  ACCOUNTS: ROLE.ACCOUNT,
  Account: ROLE.ACCOUNT,
  Accounts: ROLE.ACCOUNT,
  'Accounts Manager': ROLE.ACCOUNT,
  EMPLOYEE: ROLE.EMPLOYEE,
  Employee: ROLE.EMPLOYEE,
  Employees: ROLE.EMPLOYEE,
  Operator: ROLE.EMPLOYEE,
  'Employees and Operators': ROLE.EMPLOYEE,
  DRIVER_TRANSPORTER: ROLE.DRIVER_TRANSPORTER,
  DRIVERTRANSPORTER: ROLE.DRIVER_TRANSPORTER,
  Driver: ROLE.DRIVER_TRANSPORTER,
  Drivers: ROLE.DRIVER_TRANSPORTER,
  Transporter: ROLE.DRIVER_TRANSPORTER,
  'Drivers and Transporters': ROLE.DRIVER_TRANSPORTER,
  FLEET_CONTROLLER: ROLE.FLEET_CONTROLLER,
  'Fleet Controller': ROLE.FLEET_CONTROLLER,
};

// High -> low. Backend `roles` is an array, so this picks one primary role.
const ROLE_PRIORITY = [
  ROLE.SUPERADMIN,
  ROLE.ADMIN,
  ROLE.DIRECTOR,
  ROLE.HOD,
  ROLE.TRANSPORT_MANAGER,
  ROLE.DISPATCH,
  ROLE.GATE,
  ROLE.LOADING,
  ROLE.ACCOUNT,
  ROLE.FLEET_CONTROLLER,
  ROLE.DRIVER_TRANSPORTER,
  ROLE.EMPLOYEE,
];

const sortByPriority = roles =>
  [...new Set(roles)].sort(
    (a, b) => ROLE_PRIORITY.indexOf(a) - ROLE_PRIORITY.indexOf(b),
  );

/**
 * Convert any role string/array to the canonical enum value.
 * Returns '' for an unknown role (admin access denied).
 */
export const normalizeRole = role => {
  if (!role) return '';

  // Backend user.roles = Role[]
  if (Array.isArray(role)) {
    return sortByPriority(role.map(normalizeRole).filter(Boolean))[0] || '';
  }

  // Also works when a user object is passed directly
  if (typeof role === 'object') {
    return normalizeRole(role.role || role.roles || role.user?.role);
  }

  const trimmed = String(role).trim();
  const alias = ROLE_ALIASES[trimmed] || ROLE_ALIASES[trimmed.toLowerCase()];
  if (alias) return alias;

  const compact = trimmed.toLowerCase().replace(/[^a-z]/g, '');
  if (!compact) return '';
  if (compact.includes('superadmin')) return ROLE.SUPERADMIN;
  if (compact.includes('administrator')) return ROLE.ADMIN;
  if (compact === 'admin') return ROLE.ADMIN;
  if (compact.includes('director')) return ROLE.DIRECTOR;
  if (compact.includes('fleet')) return ROLE.FLEET_CONTROLLER;
  if (compact === 'hod' || compact.includes('departmenthead')) return ROLE.HOD;
  if (compact.includes('transport')) return ROLE.TRANSPORT_MANAGER;
  if (compact.includes('dispatch')) return ROLE.DISPATCH;
  if (compact.includes('gate') || compact.includes('security'))
    return ROLE.GATE;
  if (compact.includes('loading') || compact.includes('unload'))
    return ROLE.LOADING;
  if (compact.includes('account')) return ROLE.ACCOUNT;
  if (compact.includes('driver') || compact.includes('transporter'))
    return ROLE.DRIVER_TRANSPORTER;
  if (compact.includes('employee') || compact.includes('operator'))
    return ROLE.EMPLOYEE;

  return '';
};

/** User ke saare canonical roles (array ya single role se). */
export const getUserRoles = user => {
  if (!user) return [];
  const raw =
    Array.isArray(user.roles) && user.roles.length
      ? user.roles
      : [user.role || user.user?.role];
  return sortByPriority(raw.map(normalizeRole).filter(Boolean));
};

/** Primary role for dashboard/menu routing. */
export const getPrimaryRole = user => getUserRoles(user)[0] || '';

/** Multi-role support: does the user have any of the given roles? */
export const hasRole = (user, roles) => {
  const expected = (Array.isArray(roles) ? roles : [roles]).map(normalizeRole);
  return getUserRoles(user).some(role => expected.includes(role));
};
