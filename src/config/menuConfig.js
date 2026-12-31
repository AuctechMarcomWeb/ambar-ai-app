import { ROLE, normalizeRole } from './roles';

// ----------------------------------------------------
// 1. MENU CONFIGURATION
// ----------------------------------------------------

export const MENU_CONFIG = {
  Dashboard: {
    label: 'Dashboard',
    icon: 'view-dashboard',
    modules: ['dashboard'],
    screenName: 'DashboardScreen',
    section: 'main',
  },

  // M1 - ADMINISTRATION, USERS & SECURITY
  Administration: {
    label: 'Administration & Users',
    icon: 'account-group',
    modules: ['user_management', 'employee_directory', 'role_permissions'],
    subs: [
      {
        key: 'UserManagement',
        label: 'User Management',
        module: 'user_management',
        icon: 'account-cog',
        screenName: 'UserManagementScreen',
      },
      {
        key: 'EmployeeDirectory',
        label: 'Employee Directory',
        module: 'employee_directory',
        icon: 'account-multiple',
        screenName: 'EmployeeDirectoryScreen',
      },
      {
        key: 'RolesPermissions',
        label: 'Roles & Permissions',
        module: 'role_permissions',
        icon: 'shield-lock',
        screenName: 'RolePermissionScreen',
      },
    ],
  },

  // M2 - TRANSPORT & VEHICLE OPERATIONS
  Transport: {
    label: 'Transport & Vehicles',
    icon: 'truck',
    modules: [
      'gate_entry',
      'gate_exit',
      'loading_unloading',
      'order_dispatch',
      'trip_delivery',
      'proof_of_delivery',
      'vehicle_return',
      'transport_expenses',
    ],
    subs: [
      {
        key: 'GateEntry',
        label: 'Gate Entry',
        module: 'gate_entry',
        icon: 'login',
        screenName: 'GateEntryScreen',
      },
      {
        key: 'GateExit',
        label: 'Gate Exit',
        module: 'gate_exit',
        icon: 'logout',
        screenName: 'GateExitScreen',
      },
      {
        key: 'LoadingUnloading',
        label: 'Loading & Unloading',
        module: 'loading_unloading',
        icon: 'package-variant',
        screenName: 'LoadingUnloadingScreen',
      },
      {
        key: 'Dispatch',
        label: 'Orders & Dispatch',
        module: 'order_dispatch',
        icon: 'send',
        screenName: 'DispatchScreen',
      },
      {
        key: 'Trips',
        label: 'Trips & Delivery',
        module: 'trip_delivery',
        icon: 'map-marker-path',
        screenName: 'TripDeliveryScreen',
      },
      {
        key: 'POD',
        label: 'Proof of Delivery',
        module: 'proof_of_delivery',
        icon: 'file-check',
        screenName: 'ProofOfDeliveryScreen',
      },
      {
        key: 'VehicleReturn',
        label: 'Vehicle Return',
        module: 'vehicle_return',
        icon: 'truck-check',
        screenName: 'VehicleReturnScreen',
      },
      {
        key: 'TransportExpenses',
        label: 'Transport Expenses',
        module: 'transport_expenses',
        icon: 'cash',
        screenName: 'TransportExpenseScreen',
      },
    ],
  },

  // M3 - WORK ALLOCATION & PERFORMANCE
  WorkManagement: {
    label: 'Work Management',
    icon: 'clipboard-text',
    modules: [
      'task_creation',
      'my_tasks',
      'team_tasks',
      'task_verification',
      'performance_reports',
    ],
    subs: [
      {
        key: 'TaskAssignment',
        label: 'Task Assignment',
        module: 'task_creation',
        icon: 'clipboard-plus',
        screenName: 'TaskAssignmentScreen',
      },
      {
        key: 'MyTasks',
        label: 'My Tasks',
        module: 'my_tasks',
        icon: 'clipboard-list',
        screenName: 'MyTasksScreen',
      },
      {
        key: 'TeamTasks',
        label: 'Team Tasks',
        module: 'team_tasks',
        icon: 'account-group',
        screenName: 'TeamTasksScreen',
      },
      {
        key: 'TaskVerification',
        label: 'Task Verification',
        module: 'task_verification',
        icon: 'clipboard-check',
        screenName: 'TaskVerificationScreen',
      },
      {
        key: 'PerformanceReports',
        label: 'Performance Reports',
        module: 'performance_reports',
        icon: 'chart-box',
        screenName: 'PerformanceReportScreen',
      },
    ],
  },

  // M4 - COMPLIANCE & DOCUMENTS
  Compliance: {
    label: 'Compliance & Documents',
    icon: 'shield-check',
    modules: [
      'vehicle_documents',
      'factory_licenses',
      'document_renewals',
      'expiry_tracking',
      'compliance_reports',
    ],
    subs: [
      {
        key: 'VehicleDocuments',
        label: 'Vehicle Documents',
        module: 'vehicle_documents',
        icon: 'file-document',
        screenName: 'VehicleDocumentsScreen',
      },
      {
        key: 'FactoryLicenses',
        label: 'Factory Licences',
        module: 'factory_licenses',
        icon: 'certificate',
        screenName: 'FactoryLicenseScreen',
      },
      {
        key: 'Renewals',
        label: 'Document Renewals',
        module: 'document_renewals',
        icon: 'file-refresh',
        screenName: 'DocumentRenewalScreen',
      },
      {
        key: 'ExpiryTracking',
        label: 'Expiry Tracking',
        module: 'expiry_tracking',
        icon: 'calendar-alert',
        screenName: 'ExpiryTrackingScreen',
      },
      {
        key: 'ComplianceReports',
        label: 'Compliance Reports',
        module: 'compliance_reports',
        icon: 'file-chart',
        screenName: 'ComplianceReportScreen',
      },
    ],
  },

  // M5 - ALERTS & ESCALATION
  Monitoring: {
    label: 'Monitoring & Alerts',
    icon: 'bell-ring',
    modules: [
      'all_alerts',
      'critical_alerts',
      'alert_escalations',
      'notification_history',
    ],
    subs: [
      {
        key: 'AllAlerts',
        label: 'All Alerts',
        module: 'all_alerts',
        icon: 'bell',
        screenName: 'AllAlertsScreen',
      },
      {
        key: 'CriticalAlerts',
        label: 'Critical Alerts',
        module: 'critical_alerts',
        icon: 'alert-circle',
        screenName: 'CriticalAlertsScreen',
      },
      {
        key: 'Escalations',
        label: 'Escalations',
        module: 'alert_escalations',
        icon: 'trending-up',
        screenName: 'EscalationScreen',
      },
      {
        key: 'NotificationHistory',
        label: 'Notification History',
        module: 'notification_history',
        icon: 'history',
        screenName: 'NotificationHistoryScreen',
      },
    ],
  },

  // M6 - MAINTENANCE & PURCHASE
  MaintenancePurchase: {
    label: 'Maintenance & Purchase',
    icon: 'wrench',
    modules: [
      'maintenance_requests',
      'purchase_requests',
      'vendor_quotations',
      'purchase_orders',
      'material_receipt',
    ],
    subs: [
      {
        key: 'MaintenanceRequests',
        label: 'Maintenance Requests',
        module: 'maintenance_requests',
        icon: 'tools',
        screenName: 'MaintenanceRequestScreen',
      },
      {
        key: 'PurchaseRequests',
        label: 'Purchase Requests',
        module: 'purchase_requests',
        icon: 'cart-plus',
        screenName: 'PurchaseRequestScreen',
      },
      {
        key: 'VendorQuotations',
        label: 'Vendor Quotations',
        module: 'vendor_quotations',
        icon: 'file-document-multiple',
        screenName: 'VendorQuotationScreen',
      },
      {
        key: 'PurchaseOrders',
        label: 'Purchase Orders',
        module: 'purchase_orders',
        icon: 'clipboard-check',
        screenName: 'PurchaseOrderScreen',
      },
      {
        key: 'MaterialReceipt',
        label: 'Material Receipt',
        module: 'material_receipt',
        icon: 'package-down',
        screenName: 'MaterialReceiptScreen',
      },
    ],
  },

  // M7 - MATERIAL OUTWARD & REWORK
  MaterialOutward: {
    label: 'Material Outward',
    icon: 'package-variant-closed',
    modules: [
      'outward_registration',
      'repair_rework',
      'return_tracking',
      'material_verification',
    ],
    subs: [
      {
        key: 'OutwardRegistration',
        label: 'Outward Registration',
        module: 'outward_registration',
        icon: 'package-up',
        screenName: 'OutwardRegistrationScreen',
      },
      {
        key: 'RepairRework',
        label: 'Repair & Rework',
        module: 'repair_rework',
        icon: 'wrench-clock',
        screenName: 'RepairReworkScreen',
      },
      {
        key: 'ReturnTracking',
        label: 'Return Tracking',
        module: 'return_tracking',
        icon: 'package-down',
        screenName: 'ReturnTrackingScreen',
      },
      {
        key: 'MaterialVerification',
        label: 'Material Verification',
        module: 'material_verification',
        icon: 'clipboard-check',
        screenName: 'MaterialVerificationScreen',
      },
    ],
  },

  // M8 - REPORTS & AI
  ReportsAI: {
    label: 'Reports & AI',
    icon: 'chart-box',
    modules: [
      'management_reports',
      'operations_reports',
      'expense_reports',
      'director_ai_assistant',
    ],
    subs: [
      {
        key: 'ManagementReports',
        label: 'Management Reports',
        module: 'management_reports',
        icon: 'chart-line',
        screenName: 'ManagementReportsScreen',
      },
      {
        key: 'OperationsReports',
        label: 'Operations Reports',
        module: 'operations_reports',
        icon: 'chart-bar',
        screenName: 'OperationsReportsScreen',
      },
      {
        key: 'ExpenseReports',
        label: 'Expense Reports',
        module: 'expense_reports',
        icon: 'cash-multiple',
        screenName: 'ExpenseReportsScreen',
      },
      {
        key: 'DirectorAI',
        label: 'Director AI Assistant',
        module: 'director_ai_assistant',
        icon: 'robot',
        screenName: 'DirectorAIScreen',
        allowedRoles: [ROLE.DIRECTOR, ROLE.SUPERADMIN],
      },
    ],
  },

  // SuperAdmin-only system controls
  SystemSettings: {
    label: 'System Settings',
    icon: 'cog',
    modules: ['system_settings', 'activity_logs', 'audit_history'],
    subs: [
      {
        key: 'Settings',
        label: 'Application Settings',
        module: 'system_settings',
        icon: 'cog-outline',
        screenName: 'SystemSettingsScreen',
      },
      {
        key: 'ActivityLogs',
        label: 'Activity Logs',
        module: 'activity_logs',
        icon: 'history',
        screenName: 'ActivityLogsScreen',
      },
      {
        key: 'AuditHistory',
        label: 'Audit History',
        module: 'audit_history',
        icon: 'file-search',
        screenName: 'AuditHistoryScreen',
      },
    ],
  },
};

// ----------------------------------------------------
// 2. MOBILE BOTTOM NAVIGATION
// ----------------------------------------------------

export const BOTTOM_NAVIGATION = [
  {
    key: 'Dashboard',
    label: 'Home',
    icon: 'home',
    screenName: 'DashboardScreen',
  },
  {
    key: 'Transport',
    label: 'Transport',
    icon: 'truck',
    screenName: 'TripDeliveryScreen',
  },
  {
    key: 'WorkManagement',
    label: 'Tasks',
    icon: 'clipboard-check',
    screenName: 'MyTasksScreen',
  },
  {
    key: 'Monitoring',
    label: 'Alerts',
    icon: 'bell',
    screenName: 'AllAlertsScreen',
  },
  {
    key: 'More',
    label: 'More',
    icon: 'grid',
    screenName: 'MoreModulesScreen',
  },
];

// ----------------------------------------------------
// 3. ROLE TO MENU MAPPING
// ----------------------------------------------------

// Keys are the backend enum Role values (see config/roles.js)
export const ROLE_MENUS = {
  [ROLE.SUPERADMIN]: [
    'Dashboard',
    'Administration',
    'Transport',
    'WorkManagement',
    'Compliance',
    'Monitoring',
    'MaintenancePurchase',
    'MaterialOutward',
    'ReportsAI',
    'SystemSettings',
  ],

  [ROLE.ADMIN]: [
    'Dashboard',
    'Administration',
    'Transport',
    'WorkManagement',
    'Compliance',
    'Monitoring',
    'MaintenancePurchase',
    'MaterialOutward',
    'ReportsAI',
  ],

  [ROLE.DIRECTOR]: [
    'Dashboard',
    'Transport',
    'WorkManagement',
    'Compliance',
    'Monitoring',
    'MaintenancePurchase',
    'MaterialOutward',
    'ReportsAI',
  ],

  [ROLE.HOD]: [
    'Dashboard',
    'WorkManagement',
    'Transport',
    'Compliance',
    'Monitoring',
    'MaintenancePurchase',
    'MaterialOutward',
    'ReportsAI',
  ],

  [ROLE.TRANSPORT_MANAGER]: [
    'Dashboard',
    'Transport',
    'WorkManagement',
    'Compliance',
    'Monitoring',
    'ReportsAI',
  ],

  [ROLE.DISPATCH]: ['Dashboard', 'Transport', 'WorkManagement', 'Monitoring'],

  [ROLE.GATE]: ['Dashboard', 'Transport', 'WorkManagement'],

  [ROLE.LOADING]: ['Dashboard', 'Transport', 'WorkManagement'],

  [ROLE.ACCOUNT]: ['Dashboard', 'Transport', 'Monitoring'],

  [ROLE.EMPLOYEE]: ['Dashboard', 'WorkManagement', 'Monitoring'],

  // Driver does not see Work Management (Tasks) — only Dashboard + Transport (Live Trips)
  [ROLE.DRIVER_TRANSPORTER]: ['Dashboard', 'Transport'],

  // Fleet Controller: view only (fleet dashboard, live trips, reports)
  [ROLE.FLEET_CONTROLLER]: ['Dashboard', 'Transport'],
};

// ----------------------------------------------------
// 4. ROLE NORMALIZATION
// ----------------------------------------------------

// normalizeRole now comes from config/roles.js (in sync with the backend enum).
export { normalizeRole } from './roles';

// ----------------------------------------------------
// 5. GET MENUS FOR ROLE
// ----------------------------------------------------

export const getMenuForRole = role => {
  const normalizedRole = normalizeRole(role);
  const menuKeys = ROLE_MENUS[normalizedRole] || [];

  return menuKeys
    .filter(key => MENU_CONFIG[key])
    .map(key => ({
      name: key,
      ...MENU_CONFIG[key],
    }));
};

// ----------------------------------------------------
// 6. GET ALL PERMISSION MODULES FOR A MENU
// ----------------------------------------------------

export const getModulesForMenu = menuKey => {
  return MENU_CONFIG[menuKey]?.modules || [];
};

// ----------------------------------------------------
// 7. CHECK MENU ACCESS
// ----------------------------------------------------

export const hasMenuAccess = (menuKey, userPermissions) => {
  if (!Array.isArray(userPermissions) || userPermissions.length === 0) {
    return false;
  }

  const menuModules = getModulesForMenu(menuKey);

  if (menuModules.length === 0) return false;

  const permissionModules = userPermissions.map(permission =>
    typeof permission === 'string' ? permission : permission?.module,
  );

  return menuModules.some(module => permissionModules.includes(module));
};

// ----------------------------------------------------
// 8. GET ROLE + BACKEND PERMISSION FILTERED MENUS
// ----------------------------------------------------

export const getVisibleMenus = (role, userPermissions = []) => {
  const roleMenus = getMenuForRole(role);

  // When backend permissions are not supplied,
  // use role-based fallback menus.
  if (!Array.isArray(userPermissions) || userPermissions.length === 0) {
    return roleMenus;
  }

  return roleMenus
    .map(menu => {
      if (!menu.subs?.length) {
        return hasMenuAccess(menu.name, userPermissions) ? menu : null;
      }

      const allowedSubs = menu.subs.filter(sub =>
        userPermissions.some(permission => {
          const module =
            typeof permission === 'string' ? permission : permission?.module;

          return module === sub.module;
        }),
      );

      if (allowedSubs.length === 0) return null;

      return {
        ...menu,
        subs: allowedSubs,
      };
    })
    .filter(Boolean);
};

// ----------------------------------------------------
// 9. GET BOTTOM NAVIGATION FOR ROLE
// ----------------------------------------------------

export const getBottomNavigation = (role, userPermissions = []) => {
  const normalizedRole = normalizeRole(role);
  const roleMenuKeys = ROLE_MENUS[normalizedRole] || [];

  return BOTTOM_NAVIGATION.filter(item => {
    if (!roleMenuKeys.includes(item.key)) return false;

    // Keep the More item if the user has other accessible modules.
    if (item.key === 'More') return true;

    if (!userPermissions?.length) return true;

    if (item.key === 'Dashboard') {
      return hasMenuAccess('Dashboard', userPermissions);
    }

    return hasMenuAccess(item.key, userPermissions);
  });
};

// ----------------------------------------------------
// 10. GET SCREEN DETAILS
// ----------------------------------------------------

export const getScreenForSubMenu = (menuKey, subMenuKey) => {
  const menu = MENU_CONFIG[menuKey];

  if (!menu) return null;

  const subMenu = menu.subs?.find(item => item.key === subMenuKey);

  return subMenu?.screenName || null;
};

// ----------------------------------------------------
// 11. CHECK SUBMENU ACCESS
// ----------------------------------------------------

export const hasSubMenuAccess = (
  menuKey,
  subMenuKey,
  userPermissions = [],
  role,
) => {
  const menu = MENU_CONFIG[menuKey];

  if (!menu?.subs) return false;

  const subMenu = menu.subs.find(item => item.key === subMenuKey);

  if (!subMenu) return false;

  if (
    subMenu.allowedRoles &&
    !subMenu.allowedRoles.includes(normalizeRole(role))
  ) {
    return false;
  }

  if (!Array.isArray(userPermissions) || userPermissions.length === 0) {
    return (ROLE_MENUS[normalizeRole(role)] || []).includes(menuKey);
  }

  return userPermissions.some(permission => {
    const module =
      typeof permission === 'string' ? permission : permission?.module;

    return module === subMenu.module;
  });
};
