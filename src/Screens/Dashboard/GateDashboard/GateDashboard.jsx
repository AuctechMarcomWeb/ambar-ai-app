import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

import Colors from '../../../themes/colors';
import DashboardHeader from '../../../components/DashboardHeader/DashboardHeader';
import BottomNav from '../../../components/BottomNav/BottomNav';
import useWorkflow from '../../../hooks/useWorkflow';

const { width } = Dimensions.get('window');

const GATE_TILES = [
  {
    id: 'entry',
    title: 'Vehicle Entry',
    subtitle: '(Scan / Search)',
    icon: 'login-variant',
    gradient: Colors.gradients.green,
    route: 'VehicleEntry',
  },
  {
    id: 'exit',
    title: 'Vehicle Exit',
    subtitle: '(Gate Out)',
    icon: 'logout-variant',
    gradient: Colors.gradients.gold,
    route: 'VehicleExit',
  },

  {
    id: 'today',
    title: "Today's Entries",
    value: '24',
    icon: 'clipboard-check-multiple-outline',
    gradient: [Colors.info, Colors.primary2],
    route: 'TodaysEntries',
  },
  {
    id: 'inside',
    title: 'Inside Factory',
    value: '86',
    icon: 'factory',
    gradient: Colors.gradients.purple,
    route: 'InsideFactory',
  },
];

const GATE_ACTIVITY_BARS = [
  {
    key: 'gate-in',
    label: 'Gate In',
    count: '24',
    heightPct: 0.88,
    icon: 'login-variant',
    colors: Colors.gradients.green,
  },
  {
    key: 'gate-out',
    label: 'Gate Out',
    count: '18',
    heightPct: 0.68,
    icon: 'logout-variant',
    colors: Colors.gradients.gold,
  },

  {
    key: 'pending',
    label: 'Pending Out',
    count: '06',
    heightPct: 0.35,
    icon: 'clock-alert-outline',
    colors: Colors.gradients.purple,
  },
];

const GATE_QUICK_ACTIONS = [
  {
    key: 'scan-qr',
    label: 'Scan Pass\n/ QR',
    icon: 'qrcode-scan',
    bg: Colors.primaryBg,
    color: Colors.accent,
    route: 'VehicleEntry',
    params: { mode: 'qr' },
  },
  {
    key: 'vehicle-search',
    label: 'Search\nVehicle',
    icon: 'magnify',
    bg: Colors.infoBg,
    color: Colors.info,
    route: 'Vehicles',
    params: { focusSearch: true },
  },
  {
    key: 'gate-pass',
    label: 'Gate\nPasses',
    icon: 'card-account-details-outline',
    bg: Colors.successBg,
    color: Colors.success,
    route: 'Vehicles',
    params: { filter: 'passes' },
  },
  {
    key: 'inside-list',
    label: 'Inside\nVehicles',
    icon: 'truck-check-outline',
    bg: Colors.warningBg,
    color: Colors.warning,
    route: 'Vehicles',
    params: { filter: 'inside' },
  },
  {
    key: 'gate-log',
    label: 'Gate\nLogbook',
    icon: 'clipboard-text-clock-outline',
    bg: Colors.primaryLight,
    color: Colors.primary2,
    route: 'Reports',
    params: { type: 'gate_log' },
  },
];

const GATE_ALERTS = [
  {
    id: 'ga1',
    title: 'UP32 CN 4418 exit pass pending',
    subtitle: 'Gate 1 • Awaiting gate out',
    badge: 'Gate Out',
    badgeBg: Colors.warningBg,
    badgeColor: Colors.warning,
    accentColor: Colors.warning,
    icon: 'logout-variant',
    iconColor: Colors.warning,
    route: 'VehicleExit',
  },
  {
    id: 'ga2',
    title: 'MH12 PQ 9021 unverified challan',
    subtitle: 'Gate 2 • Driver check needed',
    badge: 'Verify',
    badgeBg: Colors.dangerBg,
    badgeColor: Colors.danger,
    accentColor: Colors.danger,
    icon: 'alert-circle-outline',
    iconColor: Colors.danger,
    route: 'VehicleEntry',
  },
];

const RECENT_GATE_LOGS = [
  {
    id: 'gl1',
    title: 'UP78 DT 1104 entered via Gate 1',
    meta: 'Entry • 5 min ago',
    icon: 'login-variant',
    iconColor: Colors.success,
    iconBg: Colors.successBg,
  },
  {
    id: 'gl2',
    title: 'DL01 GB 5520 exited after loading',
    meta: 'Exit • 18 min ago',
    icon: 'logout-variant',
    iconColor: Colors.info,
    iconBg: Colors.infoBg,
  },
  {
    id: 'gl3',
    title: 'HR55 AK 7781 QR pass scanned',
    meta: 'QR Scan • 32 min ago',
    icon: 'qrcode-scan',
    iconColor: Colors.accent,
    iconBg: Colors.primaryBg,
  },
];

const GateDashboard = ({ navigation }) => {
  const { trips, myNotifications } = useWorkflow();
  // Drivers who tapped "Arrived at Factory" and are waiting at gate
  const arrivedCount = trips.filter(t => t.st === 1).length;
  const tiles = [
    ...GATE_TILES,
    {
      id: 'arrived',
      title: 'Arrived at Factory',
      value: String(arrivedCount).padStart(2, '0'),
      icon: 'truck-alert-outline',
      gradient: arrivedCount ? [Colors.danger, '#C62828'] : Colors.gradients.green,
      route: 'ArrivedAtFactory',
      full: true,
    },
  ];

  return (
    <View style={styles.screenRoot}>
      <LinearGradient
        colors={Colors.gradients.navy}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.fixedHeaderWrap}
      >
        <DashboardHeader
          userRole="Gateman"
          userName="Gateman"
          unreadCount={myNotifications.length}
          onMenuPress={() => navigation?.openDrawer?.()}
          onSearchPress={() => navigation?.navigate?.('Search')}
          onNotificationPress={() => navigation?.navigate?.('Notifications')}
          onProfilePress={() => navigation?.navigate?.('ProfileScreen')}
        />
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.bodyContainer}>
          {/* Main Gate 2x2 Action & Count Tiles */}
          <View style={styles.gateSectionCard}>
            <View style={styles.gateTilesGrid}>
              {tiles.map(tile => (
                <TouchableOpacity
                  key={tile.id}
                  activeOpacity={0.86}
                  onPress={() =>
                    navigation?.navigate?.(tile.route, { gateAction: tile.id })
                  }
                  style={[styles.gateTileTouch, tile.full && styles.gateTileFull]}
                >
                  <LinearGradient
                    colors={tile.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.gateTileGradient}
                  >
                    <MaterialCommunityIcons
                      name={tile.icon}
                      size={28}
                      color={Colors.textInverse}
                    />
                    <Text style={styles.gateTileTitle} numberOfLines={1}>
                      {tile.title}
                    </Text>
                    {tile.subtitle ? (
                      <Text style={styles.gateTileSub} numberOfLines={1}>
                        {tile.subtitle}
                      </Text>
                    ) : (
                      <Text style={styles.gateTileCount}>{tile.value}</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Today's Gate Activity */}
          <View style={styles.activityCard}>
            <View style={styles.activityHeader}>
              <View style={styles.activityTitleWrap}>
                <MaterialCommunityIcons
                  name="chart-bar"
                  size={16}
                  color={Colors.accent}
                />
                <Text style={styles.miniCardTitle}>
                  Today&apos;s Gate Activity
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => navigation?.navigate?.('ReportsList')}
              >
                <Text style={styles.viewReportLink}>Gate Log →</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.barsRow}>
              {GATE_ACTIVITY_BARS.map(bar => (
                <View key={bar.key} style={styles.barColumn}>
                  <Text style={styles.barCount}>{bar.count}</Text>
                  <View style={styles.barTrack}>
                    <LinearGradient
                      colors={bar.colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={[
                        styles.barFill,
                        { height: `${Math.round(bar.heightPct * 100)}%` },
                      ]}
                    />
                  </View>
                  <MaterialCommunityIcons
                    name={bar.icon}
                    size={14}
                    color={Colors.textSecondary}
                    style={styles.barIcon}
                  />
                  <Text style={styles.barLabel} numberOfLines={1}>
                    {bar.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Gate Alerts + Recent Gate Logs */}
          <View style={styles.bottomSplitRow}>
            <View style={styles.attentionCard}>
              <View style={styles.splitHeader}>
                <View style={styles.splitTitleLeft}>
                  <MaterialCommunityIcons
                    name="bell-ring-outline"
                    size={16}
                    color={Colors.danger}
                  />
                  <Text style={styles.splitTitle}>Gate Checks</Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => navigation?.navigate?.('More')}
                >
                  <Text style={styles.viewAllLink}>All →</Text>
                </TouchableOpacity>
              </View>

              {GATE_ALERTS.map(item => (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.82}
                  onPress={() => navigation?.navigate?.(item.route)}
                  style={[
                    styles.attentionRow,
                    { borderLeftColor: item.accentColor },
                  ]}
                >
                  <View style={styles.attentionIconCol}>
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={18}
                      color={item.iconColor}
                    />
                  </View>
                  <View style={styles.attentionTextCol}>
                    <Text style={styles.attentionTitle} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <Text style={styles.attentionSub} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.attentionBadge,
                      { backgroundColor: item.badgeBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.attentionBadgeText,
                        { color: item.badgeColor },
                      ]}
                    >
                      {item.badge}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.recentCard}>
              <View style={styles.splitHeader}>
                <View style={styles.splitTitleLeft}>
                  <MaterialCommunityIcons
                    name="history"
                    size={16}
                    color={Colors.success}
                  />
                  <Text style={styles.splitTitle}>Recent Gate</Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => navigation?.navigate?.('ReportsList')}
                >
                  <Text style={styles.viewAllLink}>All →</Text>
                </TouchableOpacity>
              </View>

              {RECENT_GATE_LOGS.map((act, idx) => (
                <View key={act.id} style={styles.recentRow}>
                  <View style={styles.timelineCol}>
                    <View
                      style={[
                        styles.recentIconCircle,
                        { backgroundColor: act.iconBg },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={act.icon}
                        size={15}
                        color={act.iconColor}
                      />
                    </View>
                    {idx !== RECENT_GATE_LOGS.length - 1 && (
                      <View style={styles.timelineLine} />
                    )}
                  </View>

                  <View style={styles.recentTextCol}>
                    <Text style={styles.recentTitle} numberOfLines={2}>
                      {act.title}
                    </Text>
                    <Text style={styles.recentMeta} numberOfLines={1}>
                      {act.meta}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      <BottomNav active="GateDashboard" />
    </View>
  );
};

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  fixedHeaderWrap: {
    zIndex: 10,
    elevation: 4,
  },
  scrollContent: {
    paddingBottom: 18,
  },
  bodyContainer: {
    paddingHorizontal: 11,
    marginTop: 12,
  },
  gateSectionCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 18,
    padding: 10,
    marginBottom: 10,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
  },
  gateTilesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gateTileTouch: {
    width: (width - 52) / 2,
    marginBottom: 8,
    borderRadius: 14,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
  gateTileGradient: {
    minHeight: 88,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateTileTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.textInverse,
    marginTop: 4,
    textAlign: 'center',
  },
  gateTileSub: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textInverse,
    marginTop: 1,
    textAlign: 'center',
  },
  gateTileCount: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textInverse,
    marginTop: 1,
  },
  sectionCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.TitleColor,
  },
  opsScroll: {
    gap: 10,
    paddingRight: 4,
  },
  opItem: {
    width: 68,
    alignItems: 'center',
  },
  opIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
  },
  opLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.SecondTitleColor,
    textAlign: 'center',
    lineHeight: 12,
  },
  gateTileFull: {
    width: '100%',
  },
  activityCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 16,
    padding: 10,
    marginBottom: 10,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  miniCardTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.TitleColor,
    flexShrink: 1,
  },
  activityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  activityTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewReportLink: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.accent,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 108,
    paddingTop: 4,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barCount: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.TitleColor,
    marginBottom: 3,
  },
  barTrack: {
    width: 18,
    height: 62,
    borderRadius: 6,
    backgroundColor: Colors.cardColorLight,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 6,
  },
  barIcon: {
    marginTop: 4,
  },
  barLabel: {
    fontSize: 8.5,
    color: Colors.textSecondary,
    fontWeight: '500',
    marginTop: 1,
  },
  bottomSplitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  attentionCard: {
    flex: 1.12,
    backgroundColor: Colors.cardColor,
    borderRadius: 16,
    padding: 10,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  recentCard: {
    flex: 0.98,
    backgroundColor: Colors.cardColor,
    borderRadius: 16,
    padding: 10,
    elevation: 2,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  splitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  splitTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  splitTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.TitleColor,
  },
  viewAllLink: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.accent,
  },
  attentionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardColorLight,
    borderRadius: 10,
    borderLeftWidth: 3,
    paddingVertical: 7,
    paddingHorizontal: 6,
    marginBottom: 6,
  },
  attentionIconCol: {
    marginRight: 5,
  },
  attentionTextCol: {
    flex: 1,
    marginRight: 4,
  },
  attentionTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.TitleColor,
    lineHeight: 13,
  },
  attentionSub: {
    fontSize: 9,
    color: Colors.secondary,
    marginTop: 1,
  },
  attentionBadge: {
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  attentionBadgeText: {
    fontSize: 9,
    fontWeight: '700',
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  timelineCol: {
    alignItems: 'center',
    marginRight: 7,
  },
  recentIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelineLine: {
    width: 1.5,
    height: 20,
    backgroundColor: Colors.neutral.border,
    marginTop: 2,
  },
  recentTextCol: {
    flex: 1,
  },
  recentTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.TitleColor,
    lineHeight: 13,
  },
  recentMeta: {
    fontSize: 9,
    color: Colors.secondary,
    marginTop: 2,
  },
});

export default GateDashboard;
