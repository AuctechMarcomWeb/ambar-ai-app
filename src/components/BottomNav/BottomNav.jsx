import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from '../ScaledText/ScaledText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';

import colors from '../../themes/colors';
import { FontFamily } from '../../themes/typography';
import { ROLE, normalizeRole } from '../../utils/workflow';
import { getPrimaryRole } from '../../config/roles';

const TAB = {
  FleetDashboard: {
    label: 'Home',
    icon: 'home-variant-outline',
    activeIcon: 'home-variant',
    route: 'FleetDashboard',
  },
  DirectorDashboard: {
    label: 'Home',
    icon: 'home-variant-outline',
    activeIcon: 'home-variant',
    route: 'DirectorDashboard',
  },
  Dashboard: {
    label: 'Home',
    icon: 'home-variant-outline',
    activeIcon: 'home-variant',
    route: 'Dashboard',
  },
  TransportManagerDashboard: {
    label: 'Home',
    icon: 'home-variant-outline',
    activeIcon: 'home-variant',
    route: 'TransportManagerDashboard',
  },
  DispatchManagerDashboard: {
    label: 'Home',
    icon: 'home-variant-outline',
    activeIcon: 'home-variant',
    route: 'DispatchManagerDashboard',
  },
  AccountsDashboard: {
    label: 'Home',
    icon: 'home-variant-outline',
    activeIcon: 'home-variant',
    route: 'AccountsDashboard',
  },
  GateDashboard: {
    label: 'Gate',
    icon: 'gate-arrow-right',
    activeIcon: 'gate',
    route: 'GateDashboard',
  },
  VehicleEntry: {
    label: 'Entry',
    icon: 'login-variant',
    activeIcon: 'login',
    route: 'VehicleEntry',
  },
  VehicleExit: {
    label: 'Exit',
    icon: 'logout-variant',
    activeIcon: 'logout',
    route: 'VehicleExit',
  },
  DriverDashboard: {
    label: 'My Trip',
    icon: 'steering',
    activeIcon: 'steering',
    route: 'DriverDashboard',
  },
  BillingInvoice: {
    label: 'Billing',
    icon: 'file-document-edit-outline',
    activeIcon: 'file-document-edit',
    route: 'BillingInvoice',
  },
  VehicleWorkflow: {
    label: 'Workflow',
    icon: 'transit-connection-variant',
    activeIcon: 'transit-connection-variant',
    route: 'VehicleWorkflow',
  },
  VisitorLog: {
    label: 'Visitors',
    icon: 'car-side',
    activeIcon: 'car-side',
    route: 'VisitorLog',
  },
  LiveTrips: {
    label: 'Live Trips',
    icon: 'map-marker-path',
    activeIcon: 'map-marker-path',
    route: 'LiveTrips',
  },
  Reports: {
    label: 'Reports',
    icon: 'chart-bar',
    activeIcon: 'chart-bar',
    route: 'ReportsList',
  },
  More: {
    label: 'More',
    icon: 'view-grid-outline',
    activeIcon: 'view-grid',
    route: 'More',
  },
};

const ADMIN_TABS = [
  'Dashboard',
  'VehicleWorkflow',
  'GateDashboard',
  'LiveTrips',
  'More',
];

const ROLE_TABS = {
  [ROLE.SUPERADMIN]: ADMIN_TABS,
  [ROLE.ADMIN]: ADMIN_TABS,
  [ROLE.DIRECTOR]: [
    'DirectorDashboard',
    'VehicleWorkflow',
    'LiveTrips',
    'Reports',
    'More',
  ],
  [ROLE.HOD]: ADMIN_TABS,
  // Reports only for Admin / Director / HOD (ADMIN_TABS)
  [ROLE.TM]: [
    'TransportManagerDashboard',
    'VehicleWorkflow',
    'LiveTrips',
    'More',
  ],
  [ROLE.DM]: ['DispatchManagerDashboard', 'VehicleWorkflow', 'More'],
  [ROLE.UM]: ['VehicleWorkflow', 'More'],
  [ROLE.AC]: ['AccountsDashboard', 'BillingInvoice', 'More'],
  [ROLE.EMPLOYEE]: ['Dashboard', 'More'],
  [ROLE.GATE]: ['GateDashboard', 'VehicleEntry', 'VehicleExit', 'More'],
  [ROLE.DRIVER]: ['DriverDashboard', 'More'],
  // View only: fleet position, live trips, reports
  [ROLE.FLEET_CONTROLLER]: ['FleetDashboard', 'LiveTrips', 'Reports', 'More'],
};

const BottomNav = ({ active: activeProp }) => {
  const navigation = useNavigation();
  // Android is edge-to-edge: keep the tabs above the system nav bar / home indicator
  const insets = useSafeAreaInsets();
  const role = useSelector(s =>
    normalizeRole(getPrimaryRole(s.user?.user || s.user?.profile)),
  );
  const navState = navigation.getState?.();
  const current = navState?.routes?.[navState?.index]?.name;
  const activeTab = activeProp || current || 'Dashboard';
  const keys = ROLE_TABS[role] || ROLE_TABS[ROLE.ADMIN];

  const go = key => {
    try {
      navigation?.navigate?.(TAB[key].route);
    } catch (err) {
      console.warn('Navigation error:', err.message);
    }
  };

  return (
    <View
      style={[styles.container, { paddingBottom: Math.max(insets.bottom, 6) }]}
    >
      {keys.map(key => {
        const tab = TAB[key];
        const isActive = key === activeTab || tab.route === activeTab;
        return (
          <TouchableOpacity
            key={key}
            style={styles.tabWrapper}
            activeOpacity={0.75}
            onPress={() => go(key)}
          >
            <View style={[styles.tab, isActive && styles.tabActive]}>
              <Icon
                name={isActive ? tab.activeIcon : tab.icon}
                size={21}
                color={isActive ? colors.white : '#94A3B8'}
              />
              <Text
                style={[styles.label, isActive && styles.labelActive]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryDark,
    paddingHorizontal: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  tabWrapper: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tab: {
    width: '94%',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 4,
  },
  tabActive: { backgroundColor: colors.primary },
  label: {
    fontSize: 10.5,
    fontFamily: FontFamily?.medium,
    color: '#94A3B8',
    marginTop: 2,
  },
  labelActive: {
    color: colors.white,
    fontFamily: FontFamily?.semiBold,
    fontWeight: '700',
  },
});

export default BottomNav;
