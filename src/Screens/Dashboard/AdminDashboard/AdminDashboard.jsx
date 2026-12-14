// Admin / Director dashboard – same simple layout as Gateman
import React from 'react';
import Colors from '../../../themes/colors';
import RoleDashboard from '../../../components/RoleDashboard/RoleDashboard';

const TILES = [
  { id: 'outward', title: 'Outward', subtitle: '(Loading vehicles)', icon: 'truck-delivery-outline', gradient: Colors.gradients.green, route: 'VehicleWorkflow', params: { cat: 'Outward', filter: 'open' } },
  { id: 'inward', title: 'Inward', subtitle: '(Unloading vehicles)', icon: 'package-down', gradient: Colors.gradients.gold, route: 'VehicleWorkflow', params: { cat: 'Inward', filter: 'open' } },
  { id: 'inside', title: 'Inside Factory', value: '14', icon: 'factory', gradient: [Colors.info, Colors.primary2], route: 'InsideFactory' },
  { id: 'trips', title: 'Live Trips', value: '04', icon: 'map-marker-path', gradient: Colors.gradients.purple, route: 'LiveTrips' },
];

const BARS = [
  { key: 'out', label: 'Outward', count: '18', heightPct: 0.85, icon: 'truck-delivery-outline', colors: Colors.gradients.green },
  { key: 'in', label: 'Inward', count: '09', heightPct: 0.45, icon: 'package-down', colors: Colors.gradients.gold },
  { key: 'late', label: 'SLA Overdue', count: '03', heightPct: 0.2, icon: 'timer-alert-outline', colors: [Colors.danger, '#C62828'] },
];

const ALERTS = [
  { id: 'a1', title: 'UP32 AB 4410 allocation overdue', subtitle: 'Transport Mgr • 41 min', badge: 'SLA', badgeBg: Colors.dangerBg, color: Colors.danger, icon: 'timer-alert-outline', route: 'VehicleWorkflow', params: { filter: 'late' } },
  { id: 'a2', title: 'UP80 CD 1122 waiting at gate', subtitle: 'Driver alert • 26 min', badge: 'Gate', badgeBg: Colors.warningBg, color: Colors.warning, icon: 'gate-alert', route: 'GateDashboard' },
];

const RECENT = [
  { id: 'r1', title: 'HR55 K 9082 loading complete', meta: 'Dispatch • 6 min ago', icon: 'package-variant-closed-check', iconColor: Colors.success, iconBg: Colors.successBg },
  { id: 'r2', title: 'UP78 CT 2231 allocated to Sharma Prints', meta: 'Transport • 20 min ago', icon: 'account-arrow-right-outline', iconColor: Colors.info, iconBg: Colors.infoBg },
  { id: 'r3', title: 'DL01 GB 5520 exited – bill cleared', meta: 'Gate • 32 min ago', icon: 'logout-variant', iconColor: Colors.accent, iconBg: Colors.primaryBg },
];

const AdminDashboard = ({ navigation }) => (
  <RoleDashboard
    navigation={navigation}
    active="Dashboard"
    unreadCount={2}
    tiles={TILES}
    barsTitle="Today's Vehicle Movement"
    bars={BARS}
    alertsTitle="Needs Attention"
    alerts={ALERTS}
    recentTitle="Recent Activity"
    recent={RECENT}
  />
);

export default AdminDashboard;
